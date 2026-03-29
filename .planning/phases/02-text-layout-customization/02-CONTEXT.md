# Phase 2: Text Layout + Customization - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can type text that flows inside their route shape in real-time, with controls for font size, color, and font choice. This phase integrates pretext's layoutNextLine with the scanline spans from Phase 1, adds a textarea for text input, and builds customization controls (colors, font size, font selection). The core magic moment: text visibly filling the route silhouette.

</domain>

<decisions>
## Implementation Decisions

### Pretext Integration & Text Layout
- New `src/renderer/drawText.ts` module — loop layoutNextLine with scanline widths, draw each line via ctx.fillText
- prepare() on text/font change (debounced ~100ms), layout() on scanline change — matches pretext's perf model (prepare=expensive, layout=cheap)
- Await `document.fonts.ready` before any prepare() call — research flagged wrong measurements without font loading
- Narrow route detection: check if median scanline width < 3x font size → show warning

### Customization Controls UI
- Sidebar panel to the right of canvas on desktop, below on mobile
- Native `<input type="color">` for both text and background color — zero dependencies
- Range slider (12px-48px) with numeric display for font size
- Dropdown with 5 Google Fonts preloaded via @font-face: Inter, Playfair Display, Oswald, Space Mono, Permanent Marker

### State Management & Real-time Reflow
- Extend existing Zustand store with text/style slices — consistent with Phase 1 pattern
- Debounce prepare() at 100ms, run layout() immediately on scanline change
- Standard `<textarea>` in the sidebar for text input
- Canvas render ordering: draw route silhouette first (faint), then text on top — text is hero, route is frame

### Claude's Discretion
- Exact responsive breakpoint for sidebar vs stacked layout
- Google Fonts loading strategy (@font-face vs Google Fonts API link)
- Exact debounce implementation (custom hook vs lodash.debounce)

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/state/store.ts` — Zustand store with gpxData, projectedSegments, scanlineSpans, canvasDimensions
- `src/state/types.ts` — ScanlineSpan, ProjectedSegment, ParsedGpx, RunStats types
- `src/renderer/drawRoute.ts` — Canvas route drawing (per-segment moveTo/lineTo pattern)
- `src/pipeline/extractSilhouette.ts` — Produces ScanlineSpan[] consumed by this phase
- `src/components/CanvasView.tsx` — Existing canvas component to extend with text rendering
- `src/components/ClientLayout.tsx` — Client wrapper for SSR-safe dynamic imports

### Established Patterns
- "use client" directive on all components touching canvas/browser APIs
- next/dynamic with ssr: false via ClientLayout wrapper
- Zustand selectors for reactive state (useAppStore(s => s.field))
- Pipeline modules as pure functions in src/pipeline/
- Renderer modules in src/renderer/

### Integration Points
- CanvasView.tsx needs to call drawText() after drawRoute()
- Zustand store needs new slices: text, fontSize, fontFamily, textColor, bgColor
- ClientLayout.tsx needs new dynamic imports for controls panel
- pretext's prepareWithSegments + layoutNextLine are the core APIs

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. The 5 fonts chosen cover: sans-serif (Inter), serif (Playfair Display), condensed (Oswald), monospace (Space Mono), handwritten (Permanent Marker).

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>
