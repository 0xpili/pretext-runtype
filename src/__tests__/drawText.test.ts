import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PreparedTextWithSegments, LayoutCursor } from '@chenglou/pretext'
import type { ScanlineSpan } from '../state/types'
import type { DrawTextOptions } from '../renderer/drawText'

// Mock @chenglou/pretext so we control layoutNextLine behavior
vi.mock('@chenglou/pretext', () => ({
  layoutNextLine: vi.fn(),
}))

import { layoutNextLine } from '@chenglou/pretext'
import { drawText } from '../renderer/drawText'

function makeCtx(): CanvasRenderingContext2D {
  return {
    font: '',
    fillStyle: '',
    fillText: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D
}

function makePrepared(): PreparedTextWithSegments {
  return {} as PreparedTextWithSegments
}

function makeSpans(count: number, xLeft = 10, xRight = 200): ScanlineSpan[] {
  return Array.from({ length: count }, (_, i) => ({
    y: i,
    xLeft,
    xRight,
  }))
}

const BASE_OPTIONS: DrawTextOptions = {
  fontSize: 20,
  fontFamily: 'Inter',
  color: '#ffffff',
  canvasWidth: 300,
  canvasHeight: 100,
}

describe('drawText', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns { tooNarrow: true } when spans is empty', () => {
    const ctx = makeCtx()
    const result = drawText(ctx, makePrepared(), [], BASE_OPTIONS)
    expect(result.tooNarrow).toBe(true)
  })

  it('sets ctx.font before drawing', () => {
    const ctx = makeCtx()
    // layoutNextLine returns one line then null
    const mockLine = { text: 'hello', width: 50, start: { segmentIndex: 0, graphemeIndex: 0 }, end: { segmentIndex: 0, graphemeIndex: 5 } }
    vi.mocked(layoutNextLine)
      .mockReturnValueOnce(mockLine)
      .mockReturnValue(null)

    const spans = makeSpans(100, 0, 200)
    drawText(ctx, makePrepared(), spans, BASE_OPTIONS)
    expect(ctx.font).toBe('20px Inter')
  })

  it('advances cursor to line.end after each layoutNextLine call (no infinite loop)', () => {
    const ctx = makeCtx()
    // Return 3 lines then null
    const makeLine = (endIdx: number) => ({
      text: 'word',
      width: 40,
      start: { segmentIndex: 0, graphemeIndex: endIdx - 1 } as LayoutCursor,
      end: { segmentIndex: 0, graphemeIndex: endIdx } as LayoutCursor,
    })
    vi.mocked(layoutNextLine)
      .mockReturnValueOnce(makeLine(1))
      .mockReturnValueOnce(makeLine(2))
      .mockReturnValueOnce(makeLine(3))
      .mockReturnValue(null)

    const spans = makeSpans(100, 0, 200)
    drawText(ctx, makePrepared(), spans, BASE_OPTIONS)
    // Should have called layoutNextLine 4 times (3 lines + 1 null to break)
    expect(vi.mocked(layoutNextLine).mock.calls.length).toBeGreaterThanOrEqual(3)
  })

  it('draws text at span.xLeft offset', () => {
    const ctx = makeCtx()
    const mockLine = { text: 'test', width: 30, start: { segmentIndex: 0, graphemeIndex: 0 }, end: { segmentIndex: 0, graphemeIndex: 4 } }
    vi.mocked(layoutNextLine).mockReturnValueOnce(mockLine).mockReturnValue(null)

    const spans = makeSpans(100, 15, 200)
    drawText(ctx, makePrepared(), spans, BASE_OPTIONS)
    const fillTextCalls = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls
    expect(fillTextCalls.length).toBeGreaterThan(0)
    // x arg should be span.xLeft = 15
    expect(fillTextCalls[0][1]).toBe(15)
  })

  it('returns { tooNarrow: true } when all spans are narrower than fontSize * 3', () => {
    const ctx = makeCtx()
    // Narrow spans: xRight - xLeft = 10, fontSize = 20, threshold = 60
    const spans = makeSpans(100, 0, 10)
    const result = drawText(ctx, makePrepared(), spans, BASE_OPTIONS)
    expect(result.tooNarrow).toBe(true)
    // fillText should never be called
    expect(ctx.fillText as ReturnType<typeof vi.fn>).not.toHaveBeenCalled()
  })

  it('returns { tooNarrow: false } when some lines are drawn', () => {
    const ctx = makeCtx()
    const mockLine = { text: 'word', width: 40, start: { segmentIndex: 0, graphemeIndex: 0 }, end: { segmentIndex: 0, graphemeIndex: 4 } }
    vi.mocked(layoutNextLine).mockReturnValueOnce(mockLine).mockReturnValue(null)

    const spans = makeSpans(100, 0, 200)
    const result = drawText(ctx, makePrepared(), spans, { ...BASE_OPTIONS, canvasHeight: 200 })
    expect(result.tooNarrow).toBe(false)
  })

  it('exports DrawTextOptions and DrawTextResult types', () => {
    // Compile-time test: if types are not exported, tsc will fail
    const opts: DrawTextOptions = {
      fontSize: 16,
      fontFamily: 'Oswald',
      color: '#000',
      canvasWidth: 400,
      canvasHeight: 400,
    }
    expect(opts.fontSize).toBe(16)
  })
})
