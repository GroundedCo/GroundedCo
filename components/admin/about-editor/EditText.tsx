'use client'

import { memo, useLayoutEffect, useRef } from 'react'

import { readRuns, writeRuns, type Mark, type Run } from '@/lib/about-doc'

/**
 * Words on the page that can be typed over where they stand. React leaves the inside alone: it is
 * drawn here from the marked text (see readRuns), and read back from the page as it is typed.
 */

function draw(el: HTMLElement, value: string) {
  el.replaceChildren(
    ...readRuns(value).map(({ text, mark }) => {
      if (!mark) return document.createTextNode(text)
      const span = document.createElement('span')
      span.dataset.mark = mark
      if (mark === 'seam') span.dataset.sewn = ''
      span.textContent = text
      return span
    }),
  )
}

/** Every piece of text inside, in order. A <br> counts as the line break it shows. */
function pieces(el: HTMLElement) {
  const found: { node: Node; text: string; mark?: Mark }[] = []
  const walk = (node: Node, mark?: Mark) => {
    if (node.nodeType === Node.TEXT_NODE) found.push({ node, text: node.textContent ?? '', mark })
    else if (node.nodeName === 'BR') found.push({ node, text: '\n', mark })
    else {
      const own = (node as HTMLElement).dataset?.mark as Mark | undefined
      node.childNodes.forEach((child) => walk(child, own ?? mark))
    }
  }
  el.childNodes.forEach((child) => walk(child))
  return found
}

function read(el: HTMLElement, multi: boolean) {
  const runs: Run[] = pieces(el).map(({ text, mark }) => ({ text: text.replace(/ /g, ' ').replace(/\n/g, multi ? '\n' : ' '), mark }))
  const value = writeRuns(runs)
  return value.trim() ? value : ''
}

/** Where a point in the page falls, counted in letters from the start of the words. */
function letterAt(el: HTMLElement, node: Node, offset: number) {
  const point = document.createRange()
  point.setStart(node, offset)
  let letters = 0
  for (const piece of pieces(el)) {
    if (piece.node === node) return letters + offset
    if (point.comparePoint(piece.node, 0) >= 0) return letters
    letters += piece.text.length
  }
  return letters
}

/** The letters selected inside this field, or null when the selection is elsewhere. */
export function selectedLetters(el: HTMLElement): [number, number] | null {
  const selection = window.getSelection()
  if (!selection?.rangeCount) return null
  const range = selection.getRangeAt(0)
  if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return null
  return [letterAt(el, range.startContainer, range.startOffset), letterAt(el, range.endContainer, range.endOffset)]
}

export function selectLetters(el: HTMLElement, from: number, to: number) {
  const all = pieces(el)
  const find = (letter: number) => {
    let at = 0
    for (const { node, text } of all) {
      if (letter <= at + text.length) return { node, offset: node.nodeType === Node.TEXT_NODE ? letter - at : 0 }
      at += text.length
    }
    return { node: el as Node, offset: el.childNodes.length }
  }
  const start = find(from)
  const end = find(to)
  el.focus({ preventScroll: true })
  window.getSelection()?.setBaseAndExtent(start.node, start.offset, end.node, end.offset)
}

export interface Field { path: string; label: string; multi: boolean; marks: Mark[] }

const EditText = memo(function EditText({ field, value, onChange, onFocus, onBlur }: {
  field: Field
  value: string
  onChange: (path: string, value: string) => void
  onFocus: (field: Field, el: HTMLElement) => void
  onBlur: () => void
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef<string>(undefined)

  // Only when it was changed from outside (undo, a highlight), so the cursor is never disturbed
  useLayoutEffect(() => {
    if (!ref.current || shown.current === value) return
    draw(ref.current, value)
    shown.current = value
  }, [value])

  return (
    <span
      ref={ref}
      role="textbox"
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      aria-label={field.label}
      aria-multiline={field.multi}
      data-field={field.path}
      data-empty={value ? undefined : field.label}
      className="edit-text"
      onFocus={(e) => onFocus(field, e.currentTarget)}
      onBlur={onBlur}
      onInput={(e) => {
        const next = read(e.currentTarget, field.multi)
        // An emptied field keeps a stray line break, which would push the hint down
        if (!next) e.currentTarget.replaceChildren()
        shown.current = next
        onChange(field.path, next)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || (e.key === 'Enter' && !field.multi && !e.nativeEvent.isComposing)) {
          e.preventDefault()
          e.currentTarget.blur()
        }
      }}
    />
  )
}, (a, b) => a.value === b.value && a.field.path === b.field.path && a.field.label === b.field.label && a.onChange === b.onChange && a.onFocus === b.onFocus && a.onBlur === b.onBlur)

export default EditText
