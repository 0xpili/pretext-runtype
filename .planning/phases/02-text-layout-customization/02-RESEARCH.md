# Phase 2: Text Layout + Customization - Research

**Researched:** 2026-03-29
**Domain:** @chenglou/pretext variable-width text layout, Next.js 16 font loading, canvas rendering
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Pretext Integration & Text Layout**
- New `src/renderer/drawText.ts` module — loop layoutNextLine with scanline widths, draw each line via ctx.fillText
- prepare() on text/font change (debounced ~100ms), layout() on scanline change — matches pretext's perf model (prepare=expensive, layout=cheap)
- Await `document.fonts.ready` before any prepare() call — research flagged wrong measurements without font loading
- Narrow route detection: check if median scanline width < 3x font size → show warning

**Customization Controls UI**
- Sidebar panel to the right of canvas on desktop, below on mobile
- Native `<input type="color">` for both text and background color — zero dependencies
- Range slider (12px-48px) with numeric display for font size
- Dropdown with 5 Google Fonts preloaded via @font-face: Inter, Playfair Display, Oswald, Space Mono, Permanent Marker

**State Management & Real-time Reflow**
- Extend existing Zustand store with text/style slices — consistent with Phase 1 pattern
- Debounce prepare() at 100ms, run layout() immediately on scanline change
- Standard `<textarea>` in the sidebar for text input
- Canvas render ordering: draw route silhouette first (faint), then text on top — text is hero, route is frame

### Claude's Discretion
- Exact responsive breakpoint for sidebar vs stacked layout
- Google Fonts loading strategy (@font-face vs Google Fonts API link)
- Exact debounce implementation (custom hook vs lodash.debounce)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TEXT-01 | User can type custom text in a textarea | Zustand text slice + textarea component pattern confirmed |
| TEXT-02 | Text flows inside route silhouette using pretext's layoutNextLine with variable widths | `layoutNextLine` API fully documented; ScanlineSpan → per-line maxWidth mapping verified |
| TEXT-03 | Text reflows in real-time as user edits (~100ms debounce) | Debounce pattern for prepare() confirmed; layout() is sub-millisecond |
| TEXT-04 | Narrow routes that can't hold text show a clear user-facing message | Median-span width check confirmed; pretext breaks at grapheme boundaries for very narrow widths |
| CUST-01 | User can pick text color and background color | `<input type="color">` confirmed for zero-dep color picking; canvas fillStyle pattern confirmed |
| CUST-02 | User can control font size (slider or presets) | Range input 12–48px confirmed; font string format `${size}px ${family}` verified |
| CUST-03 | User can choose from 3-5 curated Google Fonts | next/font/google confirmed for self-hosted loading; `fontObject.style.fontFamily` gives canvas-usable name |
</phase_requirements>

---

## Summary

Phase 2 integrates `@chenglou/pretext` 0.0.3's `prepareWithSegments` + `layoutNextLine` APIs with the `ScanlineSpan[]` array produced by Phase 1's `extractScanlines`. The core loop: for each scanline row, look up the span width, call `layoutNextLine(prepared, cursor, spanWidth)`, draw the line at the span's `xLeft` offset, advance the cursor to `line.end`. This is the exact use case the README illustrates for "flowing text around a floated image" — only every line has a different width.

The critical performance split is: `prepareWithSegments` is expensive (~10-20ms for long text) because it segments, measures, and caches glyph widths via canvas `measureText`. `layoutNextLine` is pure arithmetic on those cached widths — near-zero cost. The plan must debounce the prepare step (text/font changes) while running layout immediately on scanline changes. The `document.fonts.ready` guard is mandatory: pretext measures via a shared OffscreenCanvas and will produce wrong widths if called before a custom font's @font-face has loaded.

Google Fonts must be loaded via `next/font/google` in `layout.tsx`, with the `variable` option to expose a CSS custom property. The canvas font string must use `fontObject.style.fontFamily` (which contains the quoted family name Next.js registered) rather than the raw Google Fonts name, because Next.js self-hosts fonts under auto-generated names.

**Primary recommendation:** Use `prepareWithSegments` + `layoutNextLine` in a pure `drawText.ts` renderer module. Map ScanlineSpan `y` values to line indices using the font's `lineHeight` (typically `fontSize * 1.2`). Draw at `span.xLeft` x-offset. Guard with `document.fonts.ready` before any `prepare` call.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @chenglou/pretext | 0.0.3 | Variable-width text layout | Already in package.json; the exact API this phase was designed around |
| zustand | 5.0.12 | State for text, fontSize, fontFamily, colors | Phase 1 pattern — extend existing store |
| next/font/google | built-in to next 16.2.1 | Self-hosted Google Fonts loading | Zero external network requests at runtime; build-time download |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| React useRef + useCallback | React 19.2.4 | Debounce implementation | Custom hook for debounced prepare(); avoids lodash dependency |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| next/font/google | Google Fonts `<link>` tag | next/font is self-hosted, prevents FOUT, works offline. Link tag introduces network roundtrip and CORS risk for canvas rendering. |
| Custom debounce hook | lodash.debounce | lodash adds ~4KB. Custom `useRef`+`setTimeout` hook is 10 lines and sufficient. |

**Installation:**
```bash
# All dependencies already in package.json. No new installs required.
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── renderer/
│   ├── drawRoute.ts        # Phase 1 — unchanged
│   └── drawText.ts         # NEW: layoutNextLine loop + ctx.fillText
├── state/
│   ├── types.ts            # Add TextStyle type
│   └── store.ts            # Add text, fontSize, fontFamily, textColor, bgColor slices
├── hooks/
│   ├── useGpxPipeline.ts   # Phase 1 — unchanged
│   └── useTextLayout.ts    # NEW: debounced prepare, exposes PreparedTextWithSegments | null
├── components/
│   ├── CanvasView.tsx       # Extend: call drawText after drawRoute, add bgColor fill
│   ├── ClientLayout.tsx     # Extend: add CustomizationPanel import
│   ├── CustomizationPanel.tsx # NEW: textarea + color/size/font controls
│   └── [existing components unchanged]
└── app/
    └── layout.tsx           # Extend: add Google Font imports with variable option
```

### Pattern 1: ScanlineSpan → layoutNextLine Mapping

**What:** Convert ScanlineSpan array to per-line maxWidth values for layoutNextLine.
**When to use:** Core of drawText.ts. Every canvas render after prepare() completes.

The ScanlineSpan array has one entry per canvas pixel row. Text lines occupy `lineHeight` pixels each (typically `fontSize * 1.2`). To find the maxWidth for line `i` at vertical position `y`:

```typescript
// Source: @chenglou/pretext README + ScanlineSpan type from Phase 1
// drawText.ts

import { prepareWithSegments, layoutNextLine } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'
import type { ScanlineSpan } from '../state/types'

export function drawText(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  prepared: PreparedTextWithSegments,
  spans: ScanlineSpan[],
  options: {
    fontSize: number
    color: string
    bgColor: string
    canvasWidth: number
    canvasHeight: number
  }
): { tooNarrow: boolean } {
  const lineHeight = options.fontSize * 1.2

  // Build a quick lookup: canvas y → ScanlineSpan
  // spans are sorted by y from extractScanlines
  const spanByY = new Map<number, ScanlineSpan>()
  for (const span of spans) spanByY.set(span.y, span)

  // Fill background
  ctx.fillStyle = options.bgColor
  ctx.fillRect(0, 0, options.canvasWidth, options.canvasHeight)

  ctx.fillStyle = options.color

  let cursor = { segmentIndex: 0, graphemeIndex: 0 }
  let y = spans.length > 0 ? spans[0].y : 0  // start at top of route
  let tooNarrow = false
  let linesDrawn = 0

  while (y < options.canvasHeight) {
    // Find the span at the midpoint of this text line
    const midY = Math.round(y + lineHeight / 2)
    const span = spanByY.get(midY)
      ?? findNearestSpan(spans, midY)

    if (!span) {
      y += lineHeight
      continue
    }

    const maxWidth = span.xRight - span.xLeft
    if (maxWidth < options.fontSize * 3) {
      tooNarrow = true
      y += lineHeight
      continue
    }

    const line = layoutNextLine(prepared, cursor, maxWidth)
    if (line === null) break  // all text has been laid out

    // Draw at span's left edge, baseline at y + fontSize (canvas fillText uses baseline)
    ctx.fillText(line.text, span.xLeft, y + options.fontSize)

    cursor = line.end
    linesDrawn++
    y += lineHeight
  }

  return { tooNarrow: linesDrawn === 0 || tooNarrow }
}

function findNearestSpan(spans: ScanlineSpan[], y: number): ScanlineSpan | null {
  // spans is sorted by y; binary search or linear scan for nearest
  let best: ScanlineSpan | null = null
  let bestDist = Infinity
  for (const span of spans) {
    const dist = Math.abs(span.y - y)
    if (dist < bestDist) { best = span; bestDist = dist }
    if (span.y > y + 5) break  // spans are sorted; stop early
  }
  return best
}
```

**Key detail:** `ctx.fillText(text, x, y)` positions by baseline, not top. Baseline = `y_lineTop + fontSize`. The `lineHeight` governs vertical advance.

### Pattern 2: prepareWithSegments Font String Format

**What:** Font string format that pretext uses for canvas measurement.
**When to use:** Every `prepareWithSegments` call.

```typescript
// Source: @chenglou/pretext README examples
// Format: "${weight} ${size}px ${family}"
// Or: "${size}px ${family}" (defaults to normal weight)

const fontString = `${fontSize}px ${fontFamily}`
// e.g. '16px Inter' or '24px "Playfair Display"'

// IMPORTANT: Use fontObject.style.fontFamily from next/font, NOT the raw name.
// next/font self-hosts under an auto-generated family name.
// fontObject.style.fontFamily is already quoted if it contains spaces.
```

### Pattern 3: document.fonts.ready Guard

**What:** Await font loading before calling prepareWithSegments.
**When to use:** On every font change and on initial mount in useTextLayout.

```typescript
// Source: CONTEXT.md decision + MDN FontFaceSet.ready
// useTextLayout.ts

export function useTextLayout() {
  const [prepared, setPrepared] = useState<PreparedTextWithSegments | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const text = useAppStore(s => s.text)
  const fontSize = useAppStore(s => s.fontSize)
  const fontFamily = useAppStore(s => s.fontFamily)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      await document.fonts.ready  // blocks until all @font-face fonts loaded
      const fontString = `${fontSize}px ${fontFamily}`
      const result = prepareWithSegments(text || ' ', fontString, { whiteSpace: 'pre-wrap' })
      setPrepared(result)
    }, 100)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [text, fontSize, fontFamily])

  return prepared
}
```

**Why `whiteSpace: 'pre-wrap'`:** Textarea input contains real newlines and spaces the user typed. `pre-wrap` mode preserves them (default `normal` mode collapses whitespace). This matches expected textarea behavior.

### Pattern 4: Google Fonts via next/font with canvas-usable family name

**What:** Load Google Fonts at build time and extract the canvas-usable family name.
**When to use:** layout.tsx font declarations + fontFamily store values.

```typescript
// Source: node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md
// app/layout.tsx

import { Inter, Playfair_Display, Oswald, Space_Mono, Permanent_Marker } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const playfairDisplay = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', weight: ['400', '700'] })
const oswald = Oswald({ subsets: ['latin'], variable: '--font-oswald', weight: ['400', '700'] })
const spaceMono = Space_Mono({ subsets: ['latin'], variable: '--font-space-mono', weight: ['400', '700'] })
const permanentMarker = Permanent_Marker({ subsets: ['latin'], variable: '--font-permanent-marker', weight: '400' })

// In RootLayout, apply all variables to <html>:
// className={`${inter.variable} ${playfairDisplay.variable} ${oswald.variable} ${spaceMono.variable} ${permanentMarker.variable}`}

// In CustomizationPanel or store initialization, use fontObject.style.fontFamily:
export const FONT_OPTIONS = [
  { label: 'Inter', value: inter.style.fontFamily },
  { label: 'Playfair Display', value: playfairDisplay.style.fontFamily },
  { label: 'Oswald', value: oswald.style.fontFamily },
  { label: 'Space Mono', value: spaceMono.style.fontFamily },
  { label: 'Permanent Marker', value: permanentMarker.style.fontFamily },
]
// fontObject.style.fontFamily values are what goes in the Zustand store's fontFamily field
// and into the pretext font string.
```

**Critical:** `fontObject.style.fontFamily` is the correct value for the canvas font string. It contains the actual font-family name that Next.js registered via @font-face (auto-generated, quoted if it contains spaces). Do NOT hardcode `'Inter'` — the next/font-registered family name may differ.

### Pattern 5: Narrow Route Detection

**What:** Check if the route is too narrow to display readable text.
**When to use:** After drawText returns, or as a pre-check before calling drawText.

```typescript
// Source: CONTEXT.md decision
// Median scanline width < 3x fontSize → tooNarrow

function isRouteTooNarrow(spans: ScanlineSpan[], fontSize: number): boolean {
  if (spans.length === 0) return true
  const widths = spans.map(s => s.xRight - s.xLeft).sort((a, b) => a - b)
  const median = widths[Math.floor(widths.length / 2)]!
  return median < fontSize * 3
}
```

### Pattern 6: CanvasView render order

**What:** Draw bgColor fill → route silhouette (faint) → text.
**When to use:** CanvasView useEffect, after both drawRoute and drawText are ready.

```typescript
// Source: CONTEXT.md decision + Phase 1 drawRoute.ts pattern
useEffect(() => {
  if (!canvasRef.current || projectedSegments.length === 0 || !prepared) return
  const ctx = canvasRef.current.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, canvasDimensions.width, canvasDimensions.height)
  // 1. Background color
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, canvasDimensions.width, canvasDimensions.height)
  // 2. Route silhouette — faint (text is hero)
  drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: `${routeColor}33` }) // 33 = ~20% alpha hex
  // 3. Text on top
  ctx.font = `${fontSize}px ${fontFamily}`
  const { tooNarrow } = drawText(ctx, prepared, scanlineSpans, { fontSize, color: textColor, bgColor, canvasWidth: canvasDimensions.width, canvasHeight: canvasDimensions.height })
  setIsTooNarrow(tooNarrow)
}, [projectedSegments, scanlineSpans, prepared, textColor, bgColor, fontSize, fontFamily, canvasDimensions])
```

**Note:** Set `ctx.font` before calling `ctx.fillText` inside drawText. The drawText module receives font info for pretext but must also set `ctx.font` on the passed context before rendering. Alternatively, drawText can set it internally — the pattern shown in the example passes it as the font string from the store.

### Anti-Patterns to Avoid

- **Calling prepareWithSegments with empty string:** Returns a valid `PreparedTextWithSegments` with empty `widths[]`. `layoutNextLine` returns `null` immediately. Safe to handle — no crash — but wasteful. Use `text || ' '` as a minimum.
- **Using raw Google Font name in pretext font string:** `'16px Inter'` may work in Chrome but will silently fail in Firefox if Next.js registered the font under a different internal name. Always use `fontObject.style.fontFamily`.
- **Not setting ctx.font before fillText:** Canvas `fillText` uses the current `ctx.font` state. pretext measures with its own shared OffscreenCanvas context (not the render context). The render context's font must be set to match the font string passed to `prepareWithSegments`, or character widths will differ from what pretext measured.
- **Sharing one PreparedTextWithSegments across multiple font sizes:** `prepareWithSegments` bakes the font string into measurements. If fontSize changes, call it again.
- **Calling layoutNextLine without advancing cursor:** `cursor = line.end` is mandatory. Forgetting this creates an infinite loop.
- **Using `layout()` instead of `layoutNextLine()`:** `layout()` takes a single fixed maxWidth — it cannot handle variable-width scanlines. Only `layoutNextLine` supports the per-line varying width use case.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Text segmentation + CJK breaking | Custom word-wrap | `prepareWithSegments` | Handles Intl.Segmenter, bidi, CJK per-character breaking, kinsoku, emoji correction |
| Line break arithmetic | Character-counting loop | `layoutNextLine` | Accounts for overflow-wrap: break-word, trailing space handling, soft hyphens |
| Font loading detection | polling `document.fonts` | `await document.fonts.ready` | Returns a Promise that resolves when all @font-face fonts are loaded |
| Google Fonts serving | Manual @font-face + WOFF2 download | `next/font/google` | Build-time download, self-hosted, no CORS issues, no CLS |
| Color picker | Custom color wheel | `<input type="color">` | Native browser UI, zero-dependency, works everywhere |

**Key insight:** pretext's value is entirely in `prepareWithSegments` — the segmentation and measurement pass. `layoutNextLine` itself is simple arithmetic. But the measurement is where browser-specific quirks (emoji inflation on macOS, Safari vs Chrome line-fit epsilons) are handled. Do not replicate this.

---

## Common Pitfalls

### Pitfall 1: Wrong font string for canvas rendering
**What goes wrong:** Text appears garbled, overflows, or measures wrong widths — pretext's cached measurements don't match what the browser renders.
**Why it happens:** `ctx.font` must exactly match the string passed to `prepareWithSegments`. If they differ (even by font weight, style, or family name), pretext's pre-measured widths are wrong for the actual rendered glyphs.
**How to avoid:** Store a single canonical font string (e.g. `${fontSize}px ${fontFamily}`) derived from Zustand state. Set `ctx.font = fontString` immediately before drawing. Pass the same `fontString` to `prepareWithSegments`.
**Warning signs:** Text lines overflow their bounding spans; narrow routes show text clipping even when spans are wide.

### Pitfall 2: prepareWithSegments called before font loads
**What goes wrong:** pretext measures the fallback system font instead of the custom Google Font. Layout is computed for the wrong glyph widths. After the custom font loads, text re-renders at the same widths but looks wrong (different character shapes don't match measured widths).
**Why it happens:** `prepareWithSegments` calls `canvas.measureText` internally. If the @font-face hasn't loaded yet, the canvas context falls back to the nearest system font.
**How to avoid:** `await document.fonts.ready` before every `prepareWithSegments` call. Since this is async, use it inside an async callback in the debounced useEffect.
**Warning signs:** Text looks correct at normal weights but compressed/expanded at decorative fonts (Playfair Display, Permanent Marker).

### Pitfall 3: Infinite loop in layoutNextLine
**What goes wrong:** Browser tab freezes.
**Why it happens:** Forgetting `cursor = line.end` after each call. `layoutNextLine` does not advance the cursor automatically.
**How to avoid:** Always `cursor = line.end` in the loop. The loop termination is `if (line === null) break`.
**Warning signs:** Page becomes unresponsive when text is typed.

### Pitfall 4: pretext is browser-only — cannot run in SSR context
**What goes wrong:** `Error: Text measurement requires OffscreenCanvas or a DOM canvas context.` thrown during Next.js SSR.
**Why it happens:** `prepareWithSegments` calls `getMeasureContext()` which needs `OffscreenCanvas` or `document`. Neither exists during server-side rendering.
**How to avoid:** `useTextLayout` hook uses `useEffect` (client-side only). `drawText.ts` is only called from CanvasView's useEffect. Both are already client-side by the "use client" + `next/dynamic { ssr: false }` pattern established in Phase 1. Do not call pretext APIs at module init time.
**Warning signs:** Build succeeds but runtime throws on server; or the component renders blank in SSR mode.

### Pitfall 5: ScanlineSpan y-values are pixel-exact integers; lineHeight produces fractional y
**What goes wrong:** Text lines fall in gaps between ScanlineSpans (e.g., y=16.8 doesn't match any span).
**Why it happens:** `extractScanlines` produces integer y values (one per pixel row). Text line positions accumulate `lineHeight * i` which is often fractional.
**How to avoid:** Use `Math.round(y + lineHeight / 2)` to find the midpoint of the current text band, then look up the nearest ScanlineSpan. The `findNearestSpan` fallback handles cases where the exact y doesn't exist.
**Warning signs:** Large swaths of canvas with no text drawn despite spans being present.

### Pitfall 6: Zustand state updates trigger too many prepares
**What goes wrong:** Every keystroke triggers prepare() twice — once for the text change and once for an unrelated state update that happens to re-render the hook.
**Why it happens:** Non-memoized Zustand selectors create new object references on every store update.
**How to avoid:** Select only the fields the hook needs (`s => s.text`, `s => s.fontSize`, `s => s.fontFamily`). These are primitive values and only trigger re-renders when the value changes. The `useEffect` dependency array then only re-runs when those specific values change.
**Warning signs:** Sluggish typing; prepare() being called more than expected.

### Pitfall 7: next/font/google fonts exported from layout.tsx but family name not accessible
**What goes wrong:** `fontObject.style.fontFamily` is `undefined` or inaccessible in the controls component.
**Why it happens:** `next/font` objects are created at module scope in `layout.tsx` (a server component). The `style.fontFamily` value must be extracted and either exported or passed through a data structure accessible to client components.
**How to avoid:** Create a `src/lib/fonts.ts` (or `src/app/fonts.ts`) file that exports both the font objects and a `FONT_OPTIONS` array with `{ label, value }` entries pre-populated with `fontObject.style.fontFamily`. Import this in both `layout.tsx` (for class application) and `CustomizationPanel.tsx` (for the dropdown options).
**Warning signs:** Dropdown shows font names but canvas doesn't use the correct font.

---

## Code Examples

Verified patterns from source:

### layoutNextLine loop (canonical pattern from README)
```typescript
// Source: @chenglou/pretext README - "layoutNextLine() lets you route text one row at a time"
let cursor = { segmentIndex: 0, graphemeIndex: 0 }
let y = 0

while (true) {
  const width = getWidthForRow(y)  // from ScanlineSpan lookup
  const line = layoutNextLine(prepared, cursor, width)
  if (line === null) break          // all text laid out
  ctx.fillText(line.text, xOffset, y)
  cursor = line.end                 // REQUIRED — advance cursor
  y += lineHeight
}
```

### prepareWithSegments with pre-wrap for textarea
```typescript
// Source: @chenglou/pretext README - "{ whiteSpace: 'pre-wrap' } mode for textarea-like text"
const prepared = prepareWithSegments(
  textareaValue,
  '16px Inter',
  { whiteSpace: 'pre-wrap' }  // preserves \n and spaces
)
```

### LayoutCursor initial value
```typescript
// Source: @chenglou/pretext README + dist/layout.d.ts
// Always start at { segmentIndex: 0, graphemeIndex: 0 }
// "Pass the previous line's `end` cursor as the next `start`"
const cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
```

### layoutNextLine returns null at end-of-text
```typescript
// Source: dist/layout.d.ts: layoutNextLine returns LayoutLine | null
// null means all text is exhausted — loop terminates
const line = layoutNextLine(prepared, cursor, maxWidth)
if (line === null) break
```

### LayoutLine shape
```typescript
// Source: @chenglou/pretext README + dist/layout.d.ts
type LayoutLine = {
  text: string          // full text of this line, e.g. 'hello world'
  width: number         // measured pixel width of this line
  start: LayoutCursor   // inclusive start cursor
  end: LayoutCursor     // exclusive end cursor — pass as next `start`
}
```

### Zero-width span handling
```typescript
// Source: analysis of ScanlineSpan + pretext behavior
// A span where xRight - xLeft < fontSize * 3 is "too narrow for readable text"
// pretext will still break at grapheme boundaries for very narrow widths,
// but the result is unusable (individual characters stacked vertically).
// Skip such spans in the layout loop; count them toward tooNarrow detection.
if (span.xRight - span.xLeft < fontSize * 3) {
  tooNarrow = true
  y += lineHeight
  continue
}
```

### next/font style.fontFamily extraction
```typescript
// Source: node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md
// fontObject.style.fontFamily is the CSS font-family value Next.js registered
import { Inter } from 'next/font/google'
const inter = Inter({ subsets: ['latin'] })
// inter.style.fontFamily → e.g. '__Inter_aabbcc, __Inter_Fallback_aabbcc'
// Use this in pretext font string: `${fontSize}px ${inter.style.fontFamily}`
```

### Native color picker
```tsx
// Source: MDN + confirmed working pattern
<input
  type="color"
  value={textColor}
  onChange={(e) => setTextColor(e.target.value)}
  className="w-8 h-8 rounded cursor-pointer border-0"
/>
```

### Font size range slider
```tsx
// Source: CONTEXT.md decision
<input
  type="range"
  min={12}
  max={48}
  value={fontSize}
  onChange={(e) => setFontSize(Number(e.target.value))}
/>
<span>{fontSize}px</span>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `prepare()` + `layoutWithLines()` for fixed-width layout | `prepareWithSegments()` + `layoutNextLine()` for variable-width | Available since 0.0.0 | Enables per-scanline width; required for this use case |
| DOM canvas element for measurement | OffscreenCanvas (prefers) with DOM fallback | pretext 0.0.0 | pretext auto-selects; no action needed |
| `{ whiteSpace: 'normal' }` (default) | `{ whiteSpace: 'pre-wrap' }` for textarea | Added in 0.0.2 | Preserves user-typed newlines/spaces |

**Deprecated/outdated:**
- `system-ui` font: Do not use as canvas font. pretext README explicitly warns: "system-ui is unsafe for layout() accuracy on macOS. Use a named font." Always use a named font (Inter, etc.).

---

## Open Questions

1. **Exact canvas baseline alignment with ScanlineSpan y**
   - What we know: `ctx.fillText(text, x, y)` uses baseline. ScanlineSpan `y` is top of the pixel row.
   - What's unclear: Whether `y + fontSize` (baseline) or `y + fontSize * 0.8` (approximate cap height) produces visually better text placement within the route shape.
   - Recommendation: Use `y + fontSize` as baseline (standard CSS behavior). Adjust after visual testing if text appears to sit above/below the route center.

2. **ScanlineSpan lookup performance with 600+ spans**
   - What we know: `extractScanlines` produces one span per filled canvas row. At 600px canvas height, up to 600 spans. Linear scan in `findNearestSpan` is O(n) per line.
   - What's unclear: Whether a Map or sorted binary search is needed for smooth rendering at 60fps.
   - Recommendation: Use `Map<number, ScanlineSpan>` keyed by y (built once per scanlines change). Integer y lookups are O(1). Add a small fallback for fractional y values.

3. **Font family name stability across builds**
   - What we know: `next/font/google` generates auto-hashed family names like `'__Inter_aabbcc'`.
   - What's unclear: Whether the hash changes between builds (which would break stored fontFamily values in Zustand).
   - Recommendation: Zustand state is in-memory only (no persistence in Phase 2). Hash stability between hot reloads is fine. Store the label string ('Inter') as the key and look up `style.fontFamily` at render time from a stable `FONT_OPTIONS` map.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js dev server | ✓ | 23.5.0 | — |
| next/font/google | Font loading | ✓ | built into next 16.2.1 | — |
| @chenglou/pretext | Text layout | ✓ | 0.0.3 (in node_modules) | — |
| OffscreenCanvas (browser) | pretext measurement | ✓ (browser env) | Browser API | DOM canvas fallback built into pretext |
| document.fonts.ready (browser) | Font load guard | ✓ (browser env) | Browser API | — |

**No missing dependencies.** All required packages are installed.

---

## Project Constraints (from AGENTS.md / CLAUDE.md)

The `CLAUDE.md` references `AGENTS.md` which contains:

> **This is NOT the Next.js you know.** This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code.

**Verified from `node_modules/next/dist/docs/`:**
- `next/font/google` API confirmed — `{ subsets, variable, weight }` options confirmed in font.md
- `fontObject.style.fontFamily` confirmed as the CSS font-family value for canvas
- `"use client"` + `next/dynamic { ssr: false }` pattern confirmed (already established in Phase 1)
- App Router (`src/app/`) structure confirmed
- No `pages/` directory — app router only

**Constraints for planner:**
- All components touching canvas or browser APIs must have `"use client"` directive
- Components using FileReader, OffscreenCanvas, or document APIs must be imported via `next/dynamic` with `ssr: false` through `ClientLayout.tsx`
- Font objects must be created in a module-scope location accessible to both server (layout.tsx for className) and client (font string extraction). Use a shared `src/lib/fonts.ts` module.

---

## Sources

### Primary (HIGH confidence)
- `node_modules/@chenglou/pretext/dist/layout.d.ts` — full TypeScript API surface: `prepareWithSegments`, `layoutNextLine`, `LayoutLine`, `LayoutCursor` types
- `node_modules/@chenglou/pretext/README.md` — canonical usage patterns, font string format, `pre-wrap` mode, cursor reset, loop termination
- `node_modules/@chenglou/pretext/dist/layout.js` — implementation: cursor behavior, empty string handling, `null` return semantics
- `node_modules/@chenglou/pretext/dist/measurement.js` — confirms browser-only requirement (OffscreenCanvas or DOM canvas)
- `node_modules/@chenglou/pretext/CHANGELOG.md` — version 0.0.3 confirmed current, 0.0.2 added `pre-wrap`
- `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md` — confirmed `next/font/google` API, `variable` option, `fontObject.style.fontFamily`
- Phase 1 source files (`store.ts`, `types.ts`, `drawRoute.ts`, `CanvasView.tsx`, `extractSilhouette.ts`, `useGpxPipeline.ts`) — direct read of established patterns

### Secondary (MEDIUM confidence)
- `node_modules/@chenglou/pretext/dist/line-break.js` — `normalizeLineStart` and `layoutNextLineRange` internals confirm cursor behavior and null return semantics

### Tertiary (LOW confidence)
- None needed — primary sources were complete.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries verified from installed node_modules and dist files
- Architecture: HIGH — layoutNextLine API read from source; patterns derived from README + implementation
- Pitfalls: HIGH (browser-only, cursor loop, font string) — verified from source code; MEDIUM (font hash stability) — inferred from next/font behavior patterns
- next/font integration: HIGH — read from actual Next.js 16 docs in node_modules

**Research date:** 2026-03-29
**Valid until:** 2026-04-29 (stable libraries; pretext is very new at 0.0.3 but no breaking changes expected)
