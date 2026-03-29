import type { ProjectedSegment, ScanlineSpan } from "../state/types"
import { drawRoute } from "../renderer/drawRoute"

export function extractScanlines(
  segments: ProjectedSegment[],
  canvasWidth: number,
  canvasHeight: number,
  strokeWidth: number
): ScanlineSpan[] {
  // Draw route on offscreen canvas with thick stroke
  const offscreen = new OffscreenCanvas(canvasWidth, canvasHeight)
  const ctx = offscreen.getContext("2d")!
  drawRoute(ctx, segments, { strokeWidth, color: "#000000" })

  // Read pixel data and find filled spans per row
  const imageData = ctx.getImageData(0, 0, canvasWidth, canvasHeight)
  const { data, width } = imageData
  const spans: ScanlineSpan[] = []

  for (let y = 0; y < canvasHeight; y++) {
    let xLeft = -1
    let xRight = -1
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3]
      if (alpha > 0) {
        if (xLeft === -1) xLeft = x
        xRight = x
      }
    }
    if (xLeft !== -1) {
      spans.push({ y, xLeft, xRight })
    }
  }

  return spans
}
