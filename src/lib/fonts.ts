import {
  Inter,
  Playfair_Display,
  Oswald,
  Space_Mono,
  Permanent_Marker,
} from 'next/font/google'

export const interFont = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const playfairDisplayFont = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  weight: ['400', '700'],
})

export const oswaldFont = Oswald({
  subsets: ['latin'],
  variable: '--font-oswald',
  weight: ['400', '700'],
})

export const spaceMonoFont = Space_Mono({
  subsets: ['latin'],
  variable: '--font-space-mono',
  weight: ['400', '700'],
})

export const permanentMarkerFont = Permanent_Marker({
  subsets: ['latin'],
  variable: '--font-permanent-marker',
  weight: '400',
})

export type FontOption = { label: string; value: string }

export const FONT_OPTIONS: FontOption[] = [
  { label: 'Inter', value: interFont.style.fontFamily },
  { label: 'Playfair Display', value: playfairDisplayFont.style.fontFamily },
  { label: 'Oswald', value: oswaldFont.style.fontFamily },
  { label: 'Space Mono', value: spaceMonoFont.style.fontFamily },
  { label: 'Permanent Marker', value: permanentMarkerFont.style.fontFamily },
]
