export type RawPoint = { lat: number; lon: number; ele?: number; time?: Date }
export type RawSegment = RawPoint[]
export type RunStats = {
  distanceMeters: number
  elevationGainMeters: number
  movingDurationSecs: number
  startTime: Date | null
}
export type ParsedGpx = {
  segments: RawSegment[]
  stats: RunStats
}
export type CanvasPoint = { x: number; y: number }
export type ProjectedSegment = CanvasPoint[]
export type ScanlineSpan = { y: number; xLeft: number; xRight: number }

export type TextStyle = {
  text: string
  fontSize: number
  fontFamily: string
  textColor: string
  bgColor: string
}
