import { layoutNextLine } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'
import type { ScanlineSpan } from '../state/types'

export type DrawTextOptions = {
  fontSize: number
  fontFamily: string
  color: string
  canvasWidth: number
  canvasHeight: number
}

export type DrawTextResult = { tooNarrow: boolean }

export function drawText(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  prepared: PreparedTextWithSegments,
  spans: ScanlineSpan[],
  options: DrawTextOptions
): DrawTextResult {
  const { fontSize, fontFamily, color, canvasHeight } = options
  const lineHeight = fontSize * 1.2

  if (spans.length === 0) return { tooNarrow: true }

  // Build O(1) lookup: integer canvas y → ScanlineSpan
  const spanByY = new Map<number, ScanlineSpan>()
  for (const span of spans) spanByY.set(span.y, span)

  // Set canvas font to exactly match what was passed to prepareWithSegments
  ctx.font = `${fontSize}px ${fontFamily}`
  ctx.fillStyle = color

  let cursor = { segmentIndex: 0, graphemeIndex: 0 }
  let y = spans[0]!.y  // start at top of route bounding box
  let tooNarrow = false
  let linesDrawn = 0

  while (y < canvasHeight) {
    const midY = Math.round(y + lineHeight / 2)
    const span = spanByY.get(midY) ?? findNearestSpan(spans, midY)

    if (!span) {
      y += lineHeight
      continue
    }

    const maxWidth = span.xRight - span.xLeft
    if (maxWidth < fontSize * 3) {
      tooNarrow = true
      y += lineHeight
      continue
    }

    const line = layoutNextLine(prepared, cursor, maxWidth)
    if (line === null) break  // all text exhausted

    // fillText uses baseline; baseline = y_lineTop + fontSize
    ctx.fillText(line.text, span.xLeft, y + fontSize)

    cursor = line.end  // REQUIRED: advance cursor or infinite loop
    linesDrawn++
    y += lineHeight
  }

  return { tooNarrow: linesDrawn === 0 || tooNarrow }
}

function findNearestSpan(spans: ScanlineSpan[], targetY: number): ScanlineSpan | null {
  let best: ScanlineSpan | null = null
  let bestDist = Infinity
  for (const span of spans) {
    const dist = Math.abs(span.y - targetY)
    if (dist < bestDist) {
      best = span
      bestDist = dist
    }
    if (span.y > targetY + 10) break  // spans sorted by y; stop searching early
  }
  return best
}
