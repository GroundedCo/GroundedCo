import { Anek_Malayalam } from 'next/font/google'

const anekMalayalam = Anek_Malayalam({
  subsets: ['malayalam'],
  axes: ['wdth'],
  display: 'swap',
  preload: false,
})

/** Malayalam at its widest, round like the letters are written. */
export const MALAYALAM = `${anekMalayalam.className} font-stretch-125% font-medium`
