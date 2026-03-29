import { create } from "zustand"
import type { ParsedGpx, ProjectedSegment, ScanlineSpan } from "./types"

type AppStore = {
  gpxData: ParsedGpx | null
  projectedSegments: ProjectedSegment[]
  scanlineSpans: ScanlineSpan[]
  canvasDimensions: { width: number; height: number }
  setGpxData: (data: ParsedGpx) => void
  setProjectedSegments: (segs: ProjectedSegment[]) => void
  setScanlineSpans: (spans: ScanlineSpan[]) => void
  setCanvasDimensions: (w: number, h: number) => void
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
}))
