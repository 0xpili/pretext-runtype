import type { RawSegment, ProjectedSegment } from "../state/types"

export function projectSegments(
  segments: RawSegment[],
  canvasWidth: number,
  canvasHeight: number
): ProjectedSegment[] {
  // Find bounds across all segments
  const allPts = segments.flat()
  const minLat = Math.min(...allPts.map((p) => p.lat))
  const maxLat = Math.max(...allPts.map((p) => p.lat))
  const minLon = Math.min(...allPts.map((p) => p.lon))
  const maxLon = Math.max(...allPts.map((p) => p.lon))

  // Equirectangular correction: scale lon by cos(centerLat) to fix aspect ratio
  const centerLat = (minLat + maxLat) / 2
  const cosLat = Math.cos(centerLat * (Math.PI / 180))

  const lonRange = (maxLon - minLon) * cosLat
  const latRange = maxLat - minLat

  // Preserve aspect ratio — fit within canvas dimensions
  const scale = Math.min(canvasWidth / lonRange, canvasHeight / latRange)
  const offsetX = (canvasWidth - lonRange * scale) / 2
  const offsetY = (canvasHeight - latRange * scale) / 2

  return segments.map((seg) =>
    seg.map((pt) => ({
      x: (pt.lon - minLon) * cosLat * scale + offsetX,
      y: (maxLat - pt.lat) * scale + offsetY, // Y flip: maxLat - lat
    }))
  )
}
