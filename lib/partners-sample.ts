import { EMPTY_PARTNER, type Partner } from './partners-doc'

/** Stand-ins for a developer's own computer, until the first real partner is saved. Never on the live site (see getPartners). */

const PHOTOS = {
  a: 'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1785579811729-fm8f20xpl4b.jpeg',
  b: 'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1795766946893-sfbymge5hvb.jpeg',
  c: 'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1785581076744-gqwz2e98ta8.jpeg',
  d: '/images/hero-pasture-lounge-wide.jpg',
  e: 'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1795766892776-t4r96ijlw0i.jpeg',
  f: 'https://grounded-api.app.vazhemadom.com/storage/v1/object/public/product-images/featured/1785579566312-48aj34ihf0u.jpeg',
}
type Photo = keyof typeof PHOTOS

const sample = (letter: string, practice: string, main: Photo, work: Photo[], made: boolean): Partner => ({
  ...EMPTY_PARTNER,
  id: `sample-${letter}`,
  slug: `partner-${letter.toLowerCase()}`,
  shown: true,
  name: `Partner ${letter}`,
  practice,
  city: 'City',
  about: 'Two or three sentences from the studio go here: who they are, the kind of spaces they plan, and what they care about most.',
  photo: PHOTOS[main],
  phone: '+91 00000 00000',
  email: 'studio@example.com',
  instagram: 'samplestudio',
  website: 'example.com',
  work: work.map((w) => ({ photo: PHOTOS[w], name: 'Project name', place: 'City, year' })),
  made: made
    ? { photo: PHOTOS.c, video: '', text: 'A line or two about the room and the rug we wove for it.', rug: 'Rug name', size: 'Width × length', material: 'Fibre' }
    : EMPTY_PARTNER.made,
})

export const SAMPLE_PARTNERS: Partner[] = [
  sample('A', 'Residential interiors', 'a', ['b', 'f', 'd', 'e'], true),
  sample('B', 'Architecture', 'b', ['f', 'a', 'd', 'e'], true),
  sample('C', 'Homes and hospitality', 'c', ['a', 'b', 'f', 'e'], true),
  sample('D', 'Landscape and outdoor rooms', 'd', ['b', 'a', 'c', 'e'], false),
]
