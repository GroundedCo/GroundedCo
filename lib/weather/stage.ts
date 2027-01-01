/** What every effect is given to draw on and work from. Sizes are in CSS pixels. */
export interface Stage {
  c: CanvasRenderingContext2D
  width: number
  height: number
  /** Seconds since the effect began */
  time: number
  things: Thing[]
  /** Where the mouse is and how far it went since the last frame; null before it moves, or on a touch screen */
  pointer: { x: number; y: number; dx: number; moved: boolean } | null
}

/** A button or big letter on screen. `over` and `under` are how far down its outline begins and ends, column by column. */
export interface Thing { el: HTMLElement; letter: boolean; x: number; y: number; w: number; h: number; over: number[]; under: number[] }

/** Draws one frame. */
export type Effect = (stage: Stage, dt: number) => void

export const rand = (from: number, to: number) => from + Math.random() * (to - from)
export const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)]

export function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  return canvas
}
