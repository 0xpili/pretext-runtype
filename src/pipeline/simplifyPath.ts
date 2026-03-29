import type { CanvasPoint, ProjectedSegment } from "../state/types"

function perpendicularDistance(
  pt: CanvasPoint,
  lineStart: CanvasPoint,
  lineEnd: CanvasPoint
): number {
  const dx = lineEnd.x - lineStart.x
  const dy = lineEnd.y - lineStart.y
  const mag = Math.sqrt(dx * dx + dy * dy)
  if (mag === 0) return Math.sqrt((pt.x - lineStart.x) ** 2 + (pt.y - lineStart.y) ** 2)
  return Math.abs(dy * pt.x - dx * pt.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x) / mag
}

export function douglasPeucker(points: CanvasPoint[], epsilon: number): CanvasPoint[] {
  if (points.length <= 2) return points
  let maxDist = 0
  let maxIdx = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], points[0], points[points.length - 1])
    if (d > maxDist) {
      maxDist = d
      maxIdx = i
    }
  }
  if (maxDist > epsilon) {
    return [
      ...douglasPeucker(points.slice(0, maxIdx + 1), epsilon).slice(0, -1),
      ...douglasPeucker(points.slice(maxIdx), epsilon),
    ]
  }
  return [points[0], points[points.length - 1]]
}

export function simplifySegments(segments: ProjectedSegment[], epsilon = 0.5): ProjectedSegment[] {
  return segments.map((seg) => douglasPeucker(seg, epsilon))
}
