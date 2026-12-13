'use client'

import { useState } from 'react'

import LibraryPanel from '@/components/admin/art-artist/LibraryPanel'
import PairingsPanel from '@/components/admin/art-artist/PairingsPanel'
import { PageHead, Tabs } from '@/components/admin/ui'

const TABS = [
  { key: 'display', label: 'On display' },
  { key: 'artisans', label: 'Artisans' },
  { key: 'carpets', label: 'Carpets' },
] as const
type Tab = (typeof TABS)[number]['key']

export default function AdminArtArtistPage() {
  const [tab, setTab] = useState<Tab>('display')

  return (
    <>
      <PageHead section="art" title="Art & The Artist">Pair a carpet with the person who wove it. The page shows one pairing at a time.</PageHead>
      <div className="max-w-5xl space-y-5">
        <Tabs label="Art & The Artist sections" tabs={TABS} value={tab} onChange={setTab} />
        {tab === 'display' && <PairingsPanel />}
        {tab === 'artisans' && <LibraryPanel key="artisans" kind="artisans" />}
        {tab === 'carpets' && <LibraryPanel key="carpets" kind="carpets" />}
      </div>
    </>
  )
}
