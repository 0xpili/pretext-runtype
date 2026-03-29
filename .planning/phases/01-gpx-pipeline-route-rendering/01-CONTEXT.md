# Phase 1: GPX Pipeline + Route Rendering - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can upload a GPX file and see their running route rendered correctly as a filled silhouette on canvas. This phase establishes the entire coordinate pipeline: GPX parsing → GPS projection → canvas rendering → silhouette extraction → scanline width computation. No text layout in this phase — that's Phase 2.

</domain>

<decisions>
## Implementation Decisions

### GPX File Handling
- Drag-and-drop zone with file picker fallback — standard UX, works on mobile
- Render each track segment separately with gaps — matches GPS reality, avoids phantom lines from pauses
- Use @we-gold/gpxjs for GPX parsing — modern TS-native, maintained
- Inline error banner below drop zone for invalid files — non-blocking, dismissible

### Coordinate Projection & Rendering
- Simple Web Mercator projection (~15 lines of math) — no mapping library needed
- Fixed aspect ratio from GPS bounds, max 800px wide — predictable, responsive
- Thick stroke (8-12px) to create fillable silhouette — the shape needs width for text to flow into
- Flip Y during projection (latitude increases up, canvas Y increases down) — research flagged as #1 pitfall

### Silhouette & Scanline Generation
- Pixel-scan approach: render route on offscreen canvas, scan rows for filled pixels — most reliable for arbitrary shapes
- 1 scanline per line-height row — matches pretext's per-line needs exactly
- Small metadata panel below canvas for run stats — non-intrusive, always visible after upload
- Douglas-Peucker simplification with conservative epsilon (~0.5px) — reduces points without visible loss

### Claude's Discretion
- Next.js project scaffolding (app router structure, Tailwind config, etc.)
- Component file organization and naming
- State management approach for this phase (local state vs Zustand)

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — greenfield project, first phase

### Established Patterns
- None yet — this phase establishes the patterns

### Integration Points
- Next.js app router will be the entry point
- Canvas element will be the primary rendering target

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. Research validated stack choices (@we-gold/gpxjs, Web Mercator math, pixel-scan silhouette).

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>
