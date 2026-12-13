import Image from 'next/image'

import { Monogram } from './cloth'

export interface RugImage { id: string; name: string; image: string | null }

/** The rug's photo, by its id, or by name for orders and bids whose rug was since removed and added again. */
export const findPhoto = (rugs: RugImage[], id: string | null | undefined, name: string) =>
  (rugs.find((r) => r.id === id)?.image || rugs.find((r) => r.name === name && r.image)?.image) ?? null

/** A rug's photo, or a small woven one drawn from its name when there is none. */
export function RugPhoto({ src, name, className = 'h-12 w-12 sm:w-16' }: { src: string | null; name: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-sm bg-forest/10 ${className}`}>
      {src
        ? <Image src={src} alt="" fill sizes="96px" className="object-cover" />
        : <Monogram of={name} className="size-full" />}
    </span>
  )
}
