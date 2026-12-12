/**
 * The About page is written as plain text in /admin/pages. This works out its
 * shape so the page can lay it out: an opening line, an introduction, then
 * sections holding entries (heading + text) or points ("Name: text").
 *
 * A heading is a short block with no full stop at the end. Two headings in a
 * row mean a section title and its first entry.
 */

export interface AboutPoint {
  name: string
  text: string
}

export interface AboutEntry {
  title: string
  body: string[]
}

export interface AboutSection {
  title: string
  body: string[]
  entries: AboutEntry[]
  points: AboutPoint[]
}

export interface AboutContent {
  /** The opening line, one sentence each; empty when the text opens with a full paragraph */
  opening: string[]
  intro: string[]
  sections: AboutSection[]
}

type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'point'; point: AboutPoint }
  | { kind: 'text'; text: string }

const OPENING_MAX = 80
const HEADING_MAX = 90

function readBlock(text: string): Block {
  const point = text.match(/^(?:[*•–-]\s+)?(?:\*\*)?([^:.!?*\n]{2,40}):(?:\*\*)?\s+([\s\S]+)$/)
  if (point) return { kind: 'point', point: { name: point[1].trim(), text: point[2].trim() } }
  if (text.length <= HEADING_MAX && !text.includes('\n') && !/[.!?:;,…]$/.test(text)) {
    return { kind: 'heading', text: text.replace(/^#+\s*/, '').replace(/\*\*/g, '') }
  }
  return { kind: 'text', text }
}

export function parseAbout(content: string): AboutContent {
  const paragraphs = content
    // Invisible characters that come along when text is pasted in
    .replace(/[​-‍﻿]/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  let opening: string[] = []
  if (paragraphs[0] && paragraphs[0].length <= OPENING_MAX && !paragraphs[0].includes('\n')) {
    opening = (paragraphs.shift()!.replace(/\*\*/g, '').match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter(Boolean)
  }

  const blocks = paragraphs.map(readBlock)
  const intro: string[] = []
  const sections: AboutSection[] = []
  let section: AboutSection | undefined
  let entry: AboutEntry | undefined

  blocks.forEach((block, i) => {
    if (block.kind === 'heading') {
      const next = blocks[i + 1]?.kind
      if (section && next === 'text' && !section.points.length && !section.body.length) {
        entry = { title: block.text, body: [] }
        section.entries.push(entry)
      } else {
        section = { title: block.text, body: [], entries: [], points: [] }
        entry = undefined
        sections.push(section)
      }
    } else if (block.kind === 'point' && section) {
      section.points.push(block.point)
    } else {
      const text = block.kind === 'point' ? `${block.point.name}: ${block.point.text}` : block.text
      ;(entry?.body ?? section?.body ?? intro).push(...text.split(/\n+/).map((l) => l.trim()).filter(Boolean))
    }
  })

  return { opening, intro, sections }
}

/** "One of 1 — Sculptural Hand-Tufted Art" → ["One of 1", "Sculptural Hand-Tufted Art"] */
export function splitTitle(title: string): [string, string | undefined] {
  const [name, ...rest] = title.split(/\s+[-–—]\s+/)
  return [name, rest.join(' – ') || undefined]
}
