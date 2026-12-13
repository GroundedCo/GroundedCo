'use client'

import { useState, useEffect } from 'react'
import { Check, ChevronDown, Printer } from 'lucide-react'
import { buttonClass, dangerClass, headingClass, hintClass, inputClass, labelClass, LoadingRows, PageHead, panelClass, rugPrimaryClass } from '@/components/admin/ui'
import { createClient } from '@/lib/supabase/client'

const DEFAULT_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Invoice {{order_ref}} — {{business_name}}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', sans-serif; color: #1a1714; background: #fff; padding: 48px; max-width: 800px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 48px; border-bottom: 2px solid #01472e; padding-bottom: 32px; }
  .brand { font-size: 28px; font-weight: 700; color: #01472e; letter-spacing: -0.04em; text-transform: uppercase; }
  .brand-sub { font-size: 11px; color: #7d5a3c; text-transform: uppercase; letter-spacing: 0.2em; margin-top: 4px; }
  .invoice-meta { text-align: right; }
  .invoice-title { font-size: 13px; font-weight: 700; color: #01472e; text-transform: uppercase; letter-spacing: 0.15em; }
  .invoice-ref { font-size: 22px; font-weight: 700; color: #1a1714; margin-top: 4px; }
  .invoice-date { font-size: 12px; color: #7d5a3c; margin-top: 4px; }
  .section { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
  .box-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.2em; color: #7d5a3c; margin-bottom: 12px; }
  .box-content p { font-size: 13px; line-height: 1.7; color: #1a1714; }
  .items-table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
  .items-table th { text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: #7d5a3c; padding: 12px 16px; border-bottom: 1px solid #e9edc9; }
  .items-table td { padding: 16px; font-size: 13px; border-bottom: 1px solid #f7f3ec; }
  .total-row td { font-weight: 700; font-size: 15px; color: #01472e; border-top: 2px solid #01472e; border-bottom: none; padding-top: 20px; }
  .footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid #e9edc9; text-align: center; font-size: 12px; color: #7d5a3c; }
  @media print { body { padding: 24px; } @page { margin: 16mm; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">{{business_name}}</div>
      <div class="brand-sub">Tax Invoice</div>
      {{#gstin}}<div style="font-size:11px;color:#7d5a3c;margin-top:4px;">GSTIN: {{gstin}}</div>{{/gstin}}
    </div>
    <div class="invoice-meta">
      <div class="invoice-title">Invoice</div>
      <div class="invoice-ref">{{order_ref}}</div>
      <div class="invoice-date">{{date}}</div>
    </div>
  </div>
  <div class="section">
    <div class="box-content">
      <div class="box-label">Billed To</div>
      <p><strong>{{customer_name}}</strong></p>
      <p>{{customer_email}}</p>
      <p>{{customer_phone}}</p>
    </div>
    <div class="box-content">
      <div class="box-label">Shipping Address</div>
      <p>{{address}}</p>
    </div>
  </div>
  <table class="items-table">
    <thead>
      <tr>
        <th style="width:50%">Item</th>
        <th style="text-align:center">Qty</th>
        <th style="text-align:right">Unit Price</th>
        <th style="text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{{product_name}}</td>
        <td style="text-align:center">{{quantity}}</td>
        <td style="text-align:right">{{unit_price}}</td>
        <td style="text-align:right">{{amount}}</td>
      </tr>
    </tbody>
    <tfoot>
      <tr class="total-row">
        <td colspan="3">Amount Paid</td>
        <td style="text-align:right">{{amount}}</td>
      </tr>
    </tfoot>
  </table>
  <div class="footer">
    <p>{{footer_note}}</p>
    {{#business_address}}<p style="margin-top:8px;font-size:11px;">{{business_address}}</p>{{/business_address}}
  </div>
</body>
</html>`

const SAMPLE_DATA: Record<string, string> = {
  order_ref: 'GRD-K4X7MN',
  date: '6 April 2025',
  customer_name: 'Arjun Kumar',
  customer_email: 'arjun@example.com',
  customer_phone: '+91 98765 43210',
  address: '12, MG Road, Kozhikode, Kerala — 673001',
  product_name: 'Atlas Hand-Knotted Rug',
  quantity: '1',
  unit_price: '₹24,999',
  amount: '₹24,999',
}

function renderPreview(template: string, settings: { business_name: string; business_address: string; gstin: string; footer_note: string }) {
  const vars = { ...SAMPLE_DATA, ...settings }
  let result = template
  for (const [k, v] of Object.entries(vars)) {
    result = result.replaceAll(`{{${k}}}`, v)
  }
  result = result.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, key, inner) => vars[key as keyof typeof vars] ? inner : '')
  return result
}

const TOKEN_LIST = [
  '{{order_ref}}','{{date}}','{{customer_name}}','{{customer_email}}','{{customer_phone}}',
  '{{address}}','{{product_name}}','{{quantity}}','{{unit_price}}','{{amount}}',
  '{{business_name}}','{{business_address}}','{{gstin}}','{{footer_note}}',
  '{{#gstin}}…{{/gstin}}','{{#business_address}}…{{/business_address}}',
]

export default function AdminInvoicesPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settingsId, setSettingsId] = useState<string | null>(null)
  const [templateHtml, setTemplateHtml] = useState(DEFAULT_TEMPLATE)
  const [businessName, setBusinessName] = useState('Grounded')
  const [businessAddress, setBusinessAddress] = useState('')
  const [gstin, setGstin] = useState('')
  const [footerNote, setFooterNote] = useState('Thank you for your purchase.')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data } = await supabase.from('invoice_settings').select('*').limit(1).single()
      if (data) {
        setSettingsId(data.id)
        if (data.template_html) setTemplateHtml(data.template_html)
        if (data.business_name) setBusinessName(data.business_name)
        if (data.business_address) setBusinessAddress(data.business_address)
        if (data.gstin) setGstin(data.gstin)
        if (data.footer_note) setFooterNote(data.footer_note)
      }
      setLoading(false)
    }
    load()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const payload = {
      template_html: templateHtml,
      business_name: businessName,
      business_address: businessAddress,
      gstin,
      footer_note: footerNote,
    }
    if (settingsId) {
      await supabase.from('invoice_settings').update(payload).eq('id', settingsId)
    } else {
      const { data } = await supabase.from('invoice_settings').insert(payload).select('id').single()
      if (data) setSettingsId(data.id)
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const previewHtml = renderPreview(templateHtml, { business_name: businessName, business_address: businessAddress, gstin, footer_note: footerNote })

  const printSample = () => {
    const win = window.open('', '_blank')
    if (win) { win.document.write(previewHtml); win.document.close(); win.print() }
  }

  const fields = [
    { label: 'Business name', value: businessName, set: setBusinessName, placeholder: 'Grounded' },
    { label: 'Business address', value: businessAddress, set: setBusinessAddress, placeholder: 'Street, city, state, pincode' },
    { label: 'GSTIN (optional)', value: gstin, set: setGstin, placeholder: '29AABCU9603R1ZM' },
    { label: 'Footer note', value: footerNote, set: setFooterNote, placeholder: 'Thank you for your purchase.' },
  ]

  return (
    <>
      <PageHead
        section="invoices"
        title="Invoices"
        actions={
          <button type="button" onClick={handleSave} disabled={saving || loading} className={rugPrimaryClass}>
            {saved && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
            {saving ? 'Saving…' : saved ? 'Saved' : 'Save invoice'}
          </button>
        }
      >
        What customers get with their rug. The sheet below updates as you type.
      </PageHead>

      {loading ? (
        <LoadingRows label="Loading the invoice" />
      ) : (
        <div className="space-y-5">
          <div className="grid items-start grid-cols-1 gap-5 xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
            <section className={`${panelClass} space-y-4 p-5 sm:p-6 xl:sticky xl:top-5`}>
              <h2 className={headingClass}>Your business</h2>
              {fields.map((f) => (
                <label key={f.label} className="block">
                  <span className={labelClass}>{f.label}</span>
                  <input value={f.value} onChange={(e) => f.set(e.target.value)} placeholder={f.placeholder} className={inputClass} />
                </label>
              ))}
              <p className={hintClass}>Shown on every invoice, including ones for past orders when they are opened again.</p>
            </section>

            <section aria-labelledby="sheet-title">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 id="sheet-title" className={headingClass}>The sheet</h2>
                <button type="button" onClick={printSample} className={buttonClass}>
                  <Printer className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  Print a sample
                </button>
              </div>
              {/* A pinned sheet of paper; the order on it is made up */}
              <div className="bg-white">
                <iframe srcDoc={previewHtml} className="block h-[46rem] w-full border-0" title="Invoice with a sample order" />
              </div>
              <p className={`${hintClass} mt-2`}>The order shown is a sample, not a real customer.</p>
            </section>
          </div>

          <details className={`${panelClass} group p-5 sm:p-6`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <span>
                <span className={`${headingClass} block`}>Edit the HTML</span>
                <span className={`${hintClass} mt-1 block`}>For changing the layout itself. Most people never need this.</span>
              </span>
              <ChevronDown className="size-6 shrink-0 text-forest transition-transform duration-200 group-open:rotate-180" strokeWidth={1.75} aria-hidden="true" />
            </summary>
            <p className="mt-5 max-w-[70ch] font-sans text-[15px] leading-relaxed text-forest">
              These words in double braces are swapped for the real order when an invoice opens. Parts between # and / only show when there is something to fill them.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TOKEN_LIST.map((t) => (
                <code key={t} className="rounded-md bg-olive px-2 py-1 font-mono text-[13px] text-forest">{t}</code>
              ))}
            </div>
            <textarea
              value={templateHtml}
              onChange={(e) => setTemplateHtml(e.target.value)}
              rows={26}
              aria-label="Invoice HTML"
              className="mt-4 block w-full resize-y rounded-xl bg-deep-obsidian p-4 font-mono text-[13px] leading-relaxed text-sage caret-cream"
              spellCheck={false}
            />
            <button type="button" onClick={() => setTemplateHtml(DEFAULT_TEMPLATE)} className={`${dangerClass} mt-4`}>Go back to the original layout</button>
          </details>
        </div>
      )}
    </>
  )
}
