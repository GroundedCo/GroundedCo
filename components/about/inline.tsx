import { Fragment, type ReactNode } from 'react'

import { paragraphs, readRuns, STAGES, type Mark } from '@/lib/about-doc'

/** Marked text: bold as <strong>, and the words each stage of the rug lights as it reaches them. */
export function renderInline(text: string): ReactNode {
  return readRuns(text).map(({ text: words, mark }, i) => {
    if (mark === 'bold') return <strong key={i} className="font-bold">{words}</strong>
    const stage = mark ? STAGES.indexOf(mark) : -1
    if (stage >= 0) return <span key={i} className="story-stage" data-stage={stage}>{words}</span>
    return <Fragment key={i}>{words}</Fragment>
  })
}

export const Paragraphs = ({ text }: { text: string }) =>
  paragraphs(text).map((para, i) => <p key={i}>{renderInline(para)}</p>)

/** What the admin editor puts in place of the page's words, and over its photographs. */
export interface AboutEdit {
  text: (field: { path: string; value: string; label: string; multi?: boolean; marks?: Mark[] }) => ReactNode
  photo: (field: { path: string; label: string; aspect: number; reset: string; className?: string }) => ReactNode
  addPoint: (path: string) => ReactNode
  removePoint: (path: string, index: number) => ReactNode
}
