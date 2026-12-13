'use client'

import { useState } from 'react'

import ColorsPanel from '@/components/admin/studio/ColorsPanel'
import EnquiriesPanel from '@/components/admin/studio/EnquiriesPanel'
import TemplatesPanel from '@/components/admin/studio/TemplatesPanel'
import { PageHead, Tabs } from '@/components/admin/ui'

const TABS = [
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'colors', label: 'Colours' },
  { key: 'templates', label: 'Patterns' },
] as const
type Tab = (typeof TABS)[number]['key']

export default function AdminStudioPage() {
  const [tab, setTab] = useState<Tab>('enquiries')

  return (
    <>
      <PageHead section="studio" title="The Studio">Rugs customers have designed, and the yarns and patterns they choose from.</PageHead>
      <div className="space-y-5">
        <Tabs label="Studio sections" tabs={TABS} value={tab} onChange={setTab} />
        {tab === 'enquiries' && <EnquiriesPanel />}
        {tab === 'colors' && <ColorsPanel />}
        {tab === 'templates' && <TemplatesPanel />}
      </div>
    </>
  )
}
