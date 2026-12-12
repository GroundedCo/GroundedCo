'use client'

import { useState } from 'react'

import LibraryPanel from '@/components/admin/art-artist/LibraryPanel'
import PairingsPanel from '@/components/admin/art-artist/PairingsPanel'

const TABS = [
  { key: 'display', label: 'On display' },
  { key: 'artisans', label: 'Artisans' },
  { key: 'carpets', label: 'Carpets' },
] as const
type Tab = (typeof TABS)[number]['key']

export default function AdminArtArtistPage() {
  const [tab, setTab] = useState<Tab>('display')

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-4xl uppercase tracking-tighter text-forest">Art &amp; The Artist</h1>
        <p className="mt-1 max-w-2xl font-sans text-sm leading-relaxed text-forest/70">
          Save your artisans and carpets, then pair one of each to show on the page. One pairing is shown at a time.
        </p>
      </div>

      <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-olive p-1" role="tablist" aria-label="Art & The Artist sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 font-sans text-xs font-bold uppercase tracking-[0.15em] transition-colors sm:px-5 ${
              tab === t.key ? 'bg-forest text-cream' : 'text-forest/70 hover:text-forest'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'display' && <PairingsPanel />}
      {tab === 'artisans' && <LibraryPanel key="artisans" kind="artisans" />}
      {tab === 'carpets' && <LibraryPanel key="carpets" kind="carpets" />}
    </div>
  )
}
