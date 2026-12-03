import { randomUUID } from 'node:crypto'

import { after } from 'next/server'

import { getClientIp, hashClientIp } from '@/lib/client-ip'
import { sendStudioAlertEmail } from '@/lib/email'
import {
  FALLBACK_COLORS,
  FALLBACK_TEMPLATES,
  MATERIALS,
  RUG_SHAPES,
  isHex,
  type RugShape,
  type StudioColor,
} from '@/lib/studio/shared'
import { serializeTemplate } from '@/lib/studio/template'
import { createServerClient } from '@/lib/supabase/server'
import { notifyStudioEnquiryOnTelegram } from '@/lib/telegram'

export const runtime = 'nodejs'

const MAX_PREVIEW_BYTES = 4 * 1024 * 1024
// A design traced from the customer's photo also carries its pattern and the photo
const PHOTO_TEMPLATE_ID = 'photo'
const PHOTO_TEMPLATE_NAME = 'Traced from photo'
const MAX_TEMPLATE_BYTES = 1.5 * 1024 * 1024
const MAX_PHOTO_BYTES = 3 * 1024 * 1024
const MAX_BODY_BYTES = MAX_PREVIEW_BYTES + MAX_TEMPLATE_BYTES + MAX_PHOTO_BYTES + 400_000
const MAX_FILLS = 5000
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const LIMITS = { perIpPerHour: 4, perIpPerDay: 10, perEmailPerDay: 5, sitewidePerHour: 60 } as const

const GENERIC_ERROR = 'We could not send your design. Please try again.'
const TOO_MANY = 'Too many designs sent. Please try again later.'
const bad = (error: string) => Response.json({ error }, { status: 400 })

const text = (body: Record<string, unknown>, key: string) => {
  const value = body[key]
  return typeof value === 'string' ? value.trim() : ''
}

function isPng(bytes: Buffer) {
  return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
}

function isJpeg(bytes: Buffer) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}

/**
 * Rebuilds a traced pattern from its plain path data only, in the exact form the
 * Studio writes it. Anything else in the upload (scripts, links, styles) is dropped.
 */
function cleanTracedSvg(svg: string) {
  const box = svg.match(/viewBox="0 0 (\d{1,5}(?:\.\d+)?) (\d{1,5}(?:\.\d+)?)"/)
  if (!box) return null
  const outline = [...svg.matchAll(/<path data-part="outline" fill="#[0-9a-f]{6}" d="([MLZ0-9.\s-]*)"\/>/gi)].map(m => m[1]).join('')
  const regions = [...svg.matchAll(/<path id="(r\d{1,5})" data-sym="([0-9a-z-]{0,24})" data-shape="([0-9a-z-]{0,24})" fill="#[0-9a-f]{6}" d="([MLZ0-9.\s-]+)"\/>/gi)]
    .map(m => ({ id: m[1], sym: m[2], shape: m[3], d: m[4] }))
  if (!outline || !regions.length || regions.length > MAX_FILLS) return null
  return {
    ids: new Set(regions.map(r => r.id)),
    svg: serializeTemplate({ width: Number(box[1]), height: Number(box[2]), outline, regions }),
  }
}

export async function POST(request: Request) {
  try {
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
      return Response.json({ error: 'Your design is too large to send.' }, { status: 413 })
    }
    const form = await request.formData()
    const rawPayload = form.get('payload')
    if (typeof rawPayload !== 'string' || rawPayload.length > 300_000) return bad('Invalid submission.')

    let parsed: unknown
    try { parsed = JSON.parse(rawPayload) } catch { return bad('Invalid submission.') }
    if (!parsed || typeof parsed !== 'object') return bad('Invalid submission.')
    const body = parsed as Record<string, unknown>

    // Honeypot
    if (text(body, 'website')) return Response.json({ ok: true }, { status: 201 })

    const templateId = text(body, 'templateId')
    const size = text(body, 'size')
    const material = text(body, 'material')
    const notes = text(body, 'notes')
    const project = text(body, 'project')
    const name = text(body, 'name')
    const email = text(body, 'email').toLowerCase()
    const phone = text(body, 'phone')
    const outline = text(body, 'outline').toLowerCase()
    const fillsRaw = body.fills

    if (!size || size.length > 60) return bad('Please tell us the approximate dimensions.')
    if (!(material in MATERIALS)) return bad('Please choose a material.')
    if (notes.length > 2000) return bad('Notes must be 2,000 characters or fewer.')
    if (project.length > 200) return bad('Project context must be 200 characters or fewer.')
    if (!name || name.length > 120) return bad('Please enter your name.')
    if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return bad('Please enter a valid email address.')
    // Phone is optional, but if given it must look like a real number.
    const phoneDigits = phone.replace(/\D/g, '')
    if (phone && (phoneDigits.length < 10 || phoneDigits.length > 15 || phone.length > 20)) {
      return bad('Please enter a valid phone or WhatsApp number, or leave it blank.')
    }
    if (!isHex(outline)) return bad('Invalid design colours.')
    if (!fillsRaw || typeof fillsRaw !== 'object' || Array.isArray(fillsRaw)) return bad('Invalid design colours.')
    const fills: Record<string, string> = {}
    const entries = Object.entries(fillsRaw as Record<string, unknown>)
    if (entries.length === 0) return bad('Please colour your design before sending it.')
    if (entries.length > MAX_FILLS) return bad('Invalid design colours.')
    for (const [key, value] of entries) {
      if (!/^r\d{1,5}$/.test(key) || typeof value !== 'string' || !isHex(value)) return bad('Invalid design colours.')
      fills[key] = value.toLowerCase()
    }

    const preview = form.get('preview')
    let previewBytes: Buffer | null = null
    if (preview instanceof File && preview.size > 0) {
      if (preview.size > MAX_PREVIEW_BYTES) return bad('Your design preview is too large.')
      previewBytes = Buffer.from(await preview.arrayBuffer())
      if (!isPng(previewBytes)) return bad('Invalid design preview.')
    }

    // A design traced from the customer's photo brings its own pattern (and the photo)
    const fromPhoto = templateId === PHOTO_TEMPLATE_ID
    let tracedSvg: string | null = null
    let photoBytes: Buffer | null = null
    let shape: RugShape = 'rect'
    if (fromPhoto) {
      const sentShape = form.get('shape')
      if (typeof sentShape === 'string' && (RUG_SHAPES as readonly string[]).includes(sentShape)) shape = sentShape as RugShape
      const file = form.get('template')
      if (!(file instanceof File) || file.size === 0 || file.size > MAX_TEMPLATE_BYTES) return bad('Your traced design could not be read. Please trace it again.')
      const cleaned = cleanTracedSvg(await file.text())
      if (!cleaned || Object.keys(fills).some(id => !cleaned.ids.has(id))) return bad('Your traced design could not be read. Please trace it again.')
      tracedSvg = cleaned.svg
      const photo = form.get('photo')
      if (photo instanceof File && photo.size > 0) {
        if (photo.size > MAX_PHOTO_BYTES) return bad('Your rug photo is too large.')
        photoBytes = Buffer.from(await photo.arrayBuffer())
        if (!isJpeg(photoBytes)) return bad('Invalid rug photo.')
      }
    }

    const supabase = createServerClient()

    // Template must be one we offer; palette is used to label the colours
    let template = fromPhoto
      ? { id: PHOTO_TEMPLATE_ID, name: PHOTO_TEMPLATE_NAME, svg_url: '', description: null, region_count: 0 }
      : FALLBACK_TEMPLATES.find(t => t.id === templateId) ?? null
    let palette: StudioColor[] = FALLBACK_COLORS
    if (!template) {
      const { data, error } = await supabase
        .from('studio_templates')
        .select('id, name, svg_url')
        .eq('id', templateId)
        .eq('is_active', true)
        .maybeSingle()
      if (error) console.error('Studio template lookup failed:', error)
      if (!data) return bad('That pattern is no longer available. Please choose another.')
      template = { ...data, description: null, region_count: 0 }
    }
    const { data: colorRows } = await supabase.from('studio_colors').select('id, name, hex, c, m, y, k, yarn_code')
    if (colorRows?.length) palette = colorRows as StudioColor[]

    const used = new Map<string, number>()
    for (const hex of [outline, ...Object.values(fills)]) used.set(hex, (used.get(hex) ?? 0) + 1)
    const colors = [...used.keys()].map(hex => {
      const match = palette.find(p => p.hex.toLowerCase() === hex)
      return match
        ? { hex, name: match.name, c: match.c, m: match.m, y: match.y, k: match.k, yarn_code: match.yarn_code ?? null }
        : { hex, name: 'Custom', c: null, m: null, y: null, k: null, yarn_code: null }
    })

    const ipHash = (() => {
      const ip = getClientIp(request)
      return ip ? hashClientIp(ip) : null
    })()
    const since = (ms: number) => new Date(Date.now() - ms).toISOString()
    const count = async (windowMs: number, column?: 'ip_hash' | 'email', value?: string) => {
      let query = supabase.from('studio_submissions').select('id', { count: 'exact', head: true }).gte('created_at', since(windowMs))
      if (column && value) query = query.eq(column, value)
      const { count: n, error } = await query
      if (error) throw error
      return n ?? 0
    }
    try {
      const [siteHour, emailDay, ipHour, ipDay] = await Promise.all([
        count(HOUR),
        count(DAY, 'email', email),
        ipHash ? count(HOUR, 'ip_hash', ipHash) : 0,
        ipHash ? count(DAY, 'ip_hash', ipHash) : 0,
      ])
      if (siteHour >= LIMITS.sitewidePerHour || emailDay >= LIMITS.perEmailPerDay ||
          ipHour >= LIMITS.perIpPerHour || ipDay >= LIMITS.perIpPerDay) {
        return Response.json({ error: TOO_MANY }, { status: 429, headers: { 'Retry-After': '3600' } })
      }
    } catch (rateError) {
      console.error('Studio rate-limit check failed:', rateError)
      return Response.json({ error: GENERIC_ERROR }, { status: 500 })
    }

    // Private files for this enquiry (a failed upload is logged, not fatal)
    const base = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}`
    const store = async (bytes: Buffer | string | null, path: string, contentType: string, what: string) => {
      if (!bytes) return null
      const { error: uploadError } = await supabase.storage
        .from('studio-previews')
        .upload(path, typeof bytes === 'string' ? Buffer.from(bytes) : bytes, { contentType, upsert: false })
      if (uploadError) {
        console.error(`Studio ${what} upload failed:`, uploadError)
        return null
      }
      return path
    }
    const [previewPath, templatePath, photoPath] = await Promise.all([
      store(previewBytes, `${base}.png`, 'image/png', 'preview'),
      store(tracedSvg, `${base}-design.svg`, 'image/svg+xml', 'traced design'),
      store(photoBytes, `${base}-photo.jpg`, 'image/jpeg', 'photo'),
    ])
    const uploaded = [previewPath, templatePath, photoPath].filter((p): p is string => Boolean(p))

    const { error: insertError } = await supabase.from('studio_submissions').insert({
      template_id: fromPhoto || template.id.startsWith('fallback-') ? null : template.id,
      template_name: template.name,
      template_url: fromPhoto ? '' : template.svg_url,
      design: fromPhoto
        ? { fills, outline, colors, source: 'photo', shape, template_path: templatePath, photo_path: photoPath }
        : { fills, outline, colors },
      preview_path: previewPath,
      size,
      material,
      notes: notes || null,
      project_context: project || null,
      name,
      email,
      phone: phone || null,
      ip_hash: ipHash,
    })
    if (insertError) {
      if (uploaded.length) await supabase.storage.from('studio-previews').remove(uploaded)
      console.error('Studio submission insert failed:', insertError)
      return Response.json({ error: GENERIC_ERROR }, { status: 500 })
    }

    const adminUrl = `${new URL(request.url).origin}/admin/studio`
    const materialLabel = MATERIALS[material as keyof typeof MATERIALS]
    after(async () => {
      const results = await Promise.allSettled([
        sendStudioAlertEmail({
          templateName: template.name,
          size,
          material: materialLabel,
          colors: colors.map(c => ({ ...c, isLines: c.hex === outline })),
          name, email, phone: phone || null, notes: notes || null, project: project || null, adminUrl,
          preview: previewBytes ?? undefined,
        }),
        notifyStudioEnquiryOnTelegram({
          name, phone: phone || null, email, notes: notes || null, project: project || null, adminUrl,
          templateName: template.name,
          size,
          material: materialLabel,
          colors: colors.map(c => c.name === 'Custom' ? c.hex : c.name).join(', '),
          preview: previewBytes ?? undefined,
        }),
      ])
      results.forEach((r, i) => {
        if (r.status === 'rejected') console.error(`Studio ${i === 0 ? 'email' : 'Telegram'} alert failed:`, r.reason)
      })
    })

    return Response.json({ ok: true }, { status: 201 })
  } catch (error) {
    console.error('Studio enquiry failed:', error)
    return Response.json({ error: GENERIC_ERROR }, { status: 500 })
  }
}
