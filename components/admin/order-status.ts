import type { Tone } from './ui'

export const ORDER_STATUS = {
  paid: { label: 'Paid', tone: 'done' },
  pending: { label: 'Pending', tone: 'waiting' },
  failed: { label: 'Failed', tone: 'lost' },
  refunded: { label: 'Refunded', tone: 'quiet' },
} as const satisfies Record<string, { label: string; tone: Tone }>

export type OrderStatus = keyof typeof ORDER_STATUS
