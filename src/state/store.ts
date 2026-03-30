import { create } from "zustand"
import type { ParsedGpx, ProjectedSegment, ScanlineSpan } from "./types"
import { FONT_OPTIONS } from '../lib/fonts'

type AppStore = {
  gpxData: ParsedGpx | null
  projectedSegments: ProjectedSegment[]
  scanlineSpans: ScanlineSpan[]
  canvasDimensions: { width: number; height: number }
  setGpxData: (data: ParsedGpx) => void
  setProjectedSegments: (segs: ProjectedSegment[]) => void
  setScanlineSpans: (spans: ScanlineSpan[]) => void
  setCanvasDimensions: (w: number, h: number) => void

  // Text content
  text: string
  setText: (text: string) => void

  // Style
  fontSize: number
  setFontSize: (size: number) => void
  fontFamily: string
  setFontFamily: (family: string) => void
  textColor: string
  setTextColor: (color: string) => void
  bgColor: string
  setBgColor: (color: string) => void

  // Narrow route state
  isTooNarrow: boolean
  setIsTooNarrow: (v: boolean) => void
}

export const useAppStore = create<AppStore>((set) => ({
  gpxData: null,
  projectedSegments: [],
  scanlineSpans: [],
  canvasDimensions: { width: 800, height: 600 },
  setGpxData: (gpxData) => set({ gpxData }),
  setProjectedSegments: (projectedSegments) => set({ projectedSegments }),
  setScanlineSpans: (scanlineSpans) => set({ scanlineSpans }),
  setCanvasDimensions: (width, height) => set({ canvasDimensions: { width, height } }),

  text: '',
  fontSize: 20,
  fontFamily: FONT_OPTIONS[0]!.value,
  textColor: '#ffffff',
  bgColor: '#1a1a2e',
  isTooNarrow: false,

  setText: (text) => set({ text }),
  setFontSize: (fontSize) => set({ fontSize }),
  setFontFamily: (fontFamily) => set({ fontFamily }),
  setTextColor: (textColor) => set({ textColor }),
  setBgColor: (bgColor) => set({ bgColor }),
  setIsTooNarrow: (isTooNarrow) => set({ isTooNarrow }),
}))
