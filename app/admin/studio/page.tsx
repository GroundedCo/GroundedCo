'use client'

import { useState } from 'react'

import ColorsPanel from '@/components/admin/studio/ColorsPanel'
import EnquiriesPanel from '@/components/admin/studio/EnquiriesPanel'
import TemplatesPanel from '@/components/admin/studio/TemplatesPanel'

const TABS = [
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'colors', label: 'Colours' },
  { key: 'templates', label: 'Patterns' },
] as const
type Tab = (typeof TABS)[number]['key']

export default function AdminStudioPage() {
  const [tab, setTab] = useState<Tab>('enquiries')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl uppercase tracking-tighter text-forest">The Grounded Studio</h1>
        <p className="mt-1 font-sans text-sm text-forest/50">Custom rug designs, the yarn palette and colouring patterns.</p>
      </div>

      <div className="flex w-fit gap-1 rounded-full bg-olive p-1" role="tablist" aria-label="Studio sections">
        {TABS.map(t => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-5 py-2 font-sans text-xs font-bold uppercase tracking-[0.15em] transition-colors ${
              tab === t.key ? 'bg-forest text-cream' : 'text-forest/60 hover:text-forest'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'enquiries' && <EnquiriesPanel />}
      {tab === 'colors' && <ColorsPanel />}
      {tab === 'templates' && <TemplatesPanel />}
    </div>
  )
}
