import type { ProjectedSegment } from "../state/types"

export function drawRoute(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  segments: ProjectedSegment[],
  options: { strokeWidth: number; color: string }
): void {
  ctx.beginPath()
  ctx.strokeStyle = options.color
  ctx.lineWidth = options.strokeWidth
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  for (const segment of segments) {
    if (segment.length === 0) continue
    ctx.moveTo(segment[0].x, segment[0].y)
    for (let i = 1; i < segment.length; i++) {
      ctx.lineTo(segment[i].x, segment[i].y)
    }
  }

  ctx.stroke()
}
