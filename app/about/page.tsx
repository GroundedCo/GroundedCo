import AboutView from '@/components/about/AboutView'
import PageBar from '@/components/PageBar'
import SubFooter from '@/components/SubFooter'
import { withoutBlanks } from '@/lib/about-doc'
import { getAboutDoc, getCollectionPhotos } from '@/lib/about-page'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata(
  'About Us — Grounded',
  'The story behind Grounded: rugs woven from heritage, designed for you.',
  '/about',
)

export default async function AboutPage() {
  const [doc, photos] = await Promise.all([getAboutDoc(), getCollectionPhotos()])
  return <AboutView doc={withoutBlanks(doc)} photos={photos} top={<PageBar />} foot={<SubFooter />} />
}
