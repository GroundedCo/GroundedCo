/**
 * The rooms drawn on the Spatial Partners page, in centimetres, and what a rug does in each.
 * Every room shares one shell so the drawing keeps its scale when the room changes.
 */

export const ROOM_W = 560
export const ROOM_D = 440

export type Unit = 'ft' | 'mm'
export type RoomId = 'living' | 'dining' | 'bedroom'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

const INCH = 2.54
const FOOT = INCH * 12
const MIN_SIDE = 90
/** The least floor kept between the rug and the walls */
const EDGE = 10

const centred = (cx: number, cy: number, w: number, h: number): Box => ({ x: cx - w / 2, y: cy - h / 2, w, h })

export const SOFA: Box = { x: 160, y: 10, w: 240, h: 92 }
export const ARMCHAIRS: Box[] = [
  { x: 172, y: 296, w: 80, h: 78 },
  { x: 308, y: 296, w: 80, h: 78 },
]
export const DINING_TABLE: Box = { x: 170, y: 150, w: 220, h: 100 }
export const BED: Box = { x: 190, y: 10, w: 180, h: 206 }

export const ROOMS: Record<RoomId, { label: string; rug: Box }> = {
  living: { label: 'Living room', rug: centred(280, 200, FOOT * 10, FOOT * 8) },
  dining: { label: 'Dining room', rug: centred(280, 200, FOOT * 12, FOOT * 8) },
  bedroom: { label: 'Bedroom', rug: centred(280, 190, FOOT * 10, FOOT * 8) },
}

/** The way the length would be written on a drawing: 10′ 0″, or 3050 in millimetres. */
export function formatLength(cm: number, unit: Unit) {
  if (unit === 'mm') return String(Math.round(cm) * 10)
  const inches = Math.round(cm / INCH)
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`
}

export function formatSize(box: Box, unit: Unit) {
  const [long, short] = box.w >= box.h ? [box.w, box.h] : [box.h, box.w]
  return `${formatLength(long, unit)} × ${formatLength(short, unit)}${unit === 'mm' ? ' mm' : ''}`
}

const snap = (cm: number, step: number) => Math.round(cm / step) * step

/** Sizes land on 3 inches, or 50 mm. */
export const dragStep = (unit: Unit) => (unit === 'ft' ? INCH * 3 : 5)
/** The + and − buttons move by 6 inches, or 100 mm. */
export const buttonStep = (unit: Unit) => (unit === 'ft' ? INCH * 6 : 10)

function fitSide(wanted: number, room: number, step: number) {
  const most = Math.floor((room + 0.01) / step) * step
  return Math.min(Math.max(snap(wanted, step), Math.ceil(MIN_SIDE / step) * step), most)
}

const within = (value: number, size: number, room: number) =>
  Math.min(Math.max(value, EDGE), room - EDGE - size)

export function moveRug(rug: Box, dx: number, dy: number): Box {
  return { ...rug, x: within(rug.x + dx, rug.w, ROOM_W), y: within(rug.y + dy, rug.h, ROOM_D) }
}

/** Pull one corner to a point while the opposite corner stays where it is. */
export function pullCorner(rug: Box, corner: { right: boolean; bottom: boolean }, x: number, y: number, unit: Unit): Box {
  const step = dragStep(unit)
  const fixedX = corner.right ? rug.x : rug.x + rug.w
  const fixedY = corner.bottom ? rug.y : rug.y + rug.h
  const w = fitSide(corner.right ? x - fixedX : fixedX - x, corner.right ? ROOM_W - EDGE - fixedX : fixedX - EDGE, step)
  const h = fitSide(corner.bottom ? y - fixedY : fixedY - y, corner.bottom ? ROOM_D - EDGE - fixedY : fixedY - EDGE, step)
  return { x: corner.right ? fixedX : fixedX - w, y: corner.bottom ? fixedY : fixedY - h, w, h }
}

/** Grow or shrink one side about the rug's middle, staying inside the walls. */
export function resizeRug(rug: Box, side: 'w' | 'h', direction: 1 | -1, unit: Unit): Box {
  const step = buttonStep(unit)
  const room = side === 'w' ? ROOM_W : ROOM_D
  const size = fitSide(rug[side] + direction * step, room - EDGE * 2, step)
  const at = side === 'w' ? 'x' : 'y'
  return { ...rug, [side]: size, [at]: within(rug[at] + (rug[side] - size) / 2, size, room) }
}

const overlap = (a: Box, b: Box) => ({
  x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
  y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y),
})

/** Enough of the piece rests on the rug for its nearest legs to stand on it. */
const legsOn = (rug: Box, piece: Box) => {
  const o = overlap(rug, piece)
  return o.x > piece.w * 0.75 && o.y >= 10
}

const contains = (rug: Box, piece: Box) =>
  rug.x <= piece.x && rug.y <= piece.y && rug.x + rug.w >= piece.x + piece.w && rug.y + rug.h >= piece.y + piece.h

/** What a designer would check first at this size and position. */
export function roomNote(room: RoomId, rug: Box, unit: Unit) {
  const len = (cm: number) => formatLength(cm, unit) + (unit === 'mm' ? ' mm' : '')

  if (room === 'living') {
    const chairs = ARMCHAIRS.filter((c) => legsOn(rug, c)).length
    const sofa = legsOn(rug, SOFA)
    if ([SOFA, ...ARMCHAIRS].every((p) => contains(rug, p))) return 'All of the seating stands fully on the rug.'
    if (sofa && ARMCHAIRS.every((c) => contains(rug, c))) return 'Both armchairs stand fully on the rug, and the sofa has its front legs on it.'
    if (sofa && chairs === 2) return 'The sofa and both armchairs have their front legs on the rug.'
    if (sofa && chairs === 1) return 'The sofa and one armchair reach the rug. The other armchair stands off it.'
    if (sofa) return 'Only the sofa reaches the rug. Both armchairs stand off it.'
    if (chairs > 0) return `${chairs === 2 ? 'Both armchairs reach' : 'One armchair reaches'} the rug. The sofa stands off it.`
    return 'The rug floats between the seating, with no legs on it.'
  }

  if (room === 'dining') {
    const t = DINING_TABLE
    const past = Math.min(t.x - rug.x, t.y - rug.y, rug.x + rug.w - t.x - t.w, rug.y + rug.h - t.y - t.h)
    if (past < 0) return 'The table stands partly off the rug.'
    return past >= 60
      ? `${len(past)} past the table at the closest edge, so chairs stay on the rug when pulled out.`
      : `Only ${len(past)} past the table at the closest edge. Chairs will catch it when pulled out.`
  }

  const left = BED.x - rug.x
  const right = rug.x + rug.w - BED.x - BED.w
  const beside = overlap(rug, BED).y > 60
  if (!beside) return 'The rug sits at the foot of the bed.'
  if (Math.min(left, right) < 15) return 'There is bare floor on at least one side of the bed.'
  return Math.abs(left - right) < 1
    ? `${len(left)} of rug to step onto on each side of the bed.`
    : `${len(left)} of rug on one side of the bed and ${len(right)} on the other.`
}
