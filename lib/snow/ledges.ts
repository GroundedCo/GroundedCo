import { COLUMN } from './pile.ts'

/** The buttons and big letters on screen, which snow lies on and the weather touches. They are only ever measured. */

const MAX_LEDGES = 24

/** Big letters, which have an outline of their own */
export const LETTERS = '[data-snow-word] .font-display'
const CANDIDATES = LETTERS + ', a[href], button, [role="button"], [data-snow-ledge]'

/** How solid a computed colour is, from 0 to 1. */
function solidity(colour: string) {
  if (colour === 'transparent') return 0
  const alpha = colour.match(/\/\s*([\d.]+)(%?)\s*\)$/) ?? colour.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)(%?)\)$/)
  return alpha ? Number(alpha[1]) / (alpha[2] ? 100 : 1) : 1
}

/** A button by its looks: filled or outlined, and button-sized. Text links, icons and photo cards are not. */
function looksLikeButton(el: HTMLElement, box: DOMRect) {
  if (box.width < 72 || box.width > 760 || box.height < 26 || box.height > 100) return false
  if (el.hasAttribute('data-snow-ledge')) return true
  if (el.closest('[data-site-dock]')) return false // the menu's pill holds the snow, not each item in it
  const style = getComputedStyle(el)
  if (solidity(style.backgroundColor) > 0.35) return true
  return parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0 && solidity(style.borderTopColor) > 0.2
}

/** Buttons and letters in this part of the window that nothing is covering. */
export function findLedges(root: Document | HTMLElement, area: { left: number; top: number; width: number; height: number }) {
  const found: { el: HTMLElement; box: DOMRect }[] = []
  for (const el of root.querySelectorAll<HTMLElement>(CANDIDATES)) {
    if (found.length >= MAX_LEDGES) break
    const box = el.getBoundingClientRect()
    const x = box.left - area.left
    const y = box.top - area.top
    if (y < 4 || y > area.height || x + box.width < 0 || x > area.width) continue
    if (el.matches(LETTERS) ? !box.width || document.fonts.status !== 'loaded' : !looksLikeButton(el, box)) continue
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const over = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(8, box.height / 2))
    if (!over || !(el.contains(over) || over.contains(el))) continue
    found.push({ el, box })
  }
  return found
}

/** How far down a letter's ink begins and ends, column by column, read from the letter as it is really drawn. Infinity where there is none. */
export function letterShape(el: HTMLElement, box: DOMRect) {
  const SCALE = 2
  const drawn = document.createElement('canvas')
  drawn.width = Math.ceil(box.width * SCALE)
  drawn.height = Math.ceil(box.height * SCALE)
  const c = drawn.getContext('2d', { willReadFrequently: true })!
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(el)
  c.scale(SCALE, SCALE)
  c.font = `${fontWeight} ${fontSize} ${fontFamily}`
  const letter = el.textContent?.trim()[0] ?? ''
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText(letter)
  c.fillText(letter, 0, (box.height - up - down) / 2 + up)
  const { data, width, height } = c.getImageData(0, 0, drawn.width, drawn.height)
  const top: number[] = []
  const bottom: number[] = []
  for (let i = 0; i < Math.ceil(box.width / COLUMN); i++) {
    const x = Math.min(width - 1, Math.round((i + 0.5) * COLUMN * SCALE))
    const ink = (y: number) => data[(y * width + x) * 4 + 3] > 127
    let first = 0
    while (first < height && !ink(first)) first++
    let last = height - 1
    while (last > first && !ink(last)) last--
    top.push(first < height ? first / SCALE : Infinity)
    bottom.push(first < height ? last / SCALE : Infinity)
  }
  return { top, bottom }
}
