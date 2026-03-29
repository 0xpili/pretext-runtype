# Phase 1: GPX Pipeline + Route Rendering — Research

**Researched:** 2026-03-29
**Domain:** GPX parsing, Web Mercator coordinate projection, Canvas 2D route rendering, silhouette extraction via pixel scan, scanline width computation
**Confidence:** HIGH (stack verified against npm registry; GPX API gap discovered and documented; projection math is standard)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**GPX File Handling**
- Drag-and-drop zone with file picker fallback — standard UX, works on mobile
- Render each track segment separately with gaps — matches GPS reality, avoids phantom lines from pauses
- Use @we-gold/gpxjs for GPX parsing — modern TS-native, maintained
- Inline error banner below drop zone for invalid files — non-blocking, dismissible

**Coordinate Projection & Rendering**
- Simple Web Mercator projection (~15 lines of math) — no mapping library needed
- Fixed aspect ratio from GPS bounds, max 800px wide — predictable, responsive
- Thick stroke (8-12px) to create fillable silhouette — the shape needs width for text to flow into
- Flip Y during projection (latitude increases up, canvas Y increases down) — research flagged as #1 pitfall

**Silhouette & Scanline Generation**
- Pixel-scan approach: render route on offscreen canvas, scan rows for filled pixels — most reliable for arbitrary shapes
- 1 scanline per line-height row — matches pretext's per-line needs exactly
- Small metadata panel below canvas for run stats — non-intrusive, always visible after upload
- Douglas-Peucker simplification with conservative epsilon (~0.5px) — reduces points without visible loss

### Claude's Discretion
- Next.js project scaffolding (app router structure, Tailwind config, etc.)
- Component file organization and naming
- State management approach for this phase (local state vs Zustand)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| GPX-01 | User can upload a GPX file via drag-and-drop or file picker | HTML drag-and-drop API + `<input type="file">` fallback; File API for reading; @we-gold/gpxjs for parsing |
| GPX-02 | System validates GPX format and shows clear error on invalid files | parseGPX returns `[parsedFile, error]` tuple; check `error !== null`; also check file.type or extension before reading |
| GPX-03 | System parses GPS coordinates, handling track segment gaps correctly | CRITICAL: @we-gold/gpxjs FLATTENS segments — use DOMParser on raw XML to get per-segment point arrays |
| GPX-04 | System extracts run stats from GPX (distance, pace, elevation, date) | parsedFile.tracks[0].distance.total, .elevation.positive, .duration.movingDuration, .duration.startTime |
| REND-01 | GPS coordinates are projected to 2D canvas space with correct aspect ratio | Equirectangular projection with cosine(centerLat) X-correction; Y flip (`maxLat - lat`); normalize to canvas |
| REND-02 | Route silhouette/outline is computed and rendered visibly on canvas | Draw per-segment polylines on visible canvas with thick stroke (8-12px lineWidth); moveTo at each segment start |
| REND-03 | Silhouette produces per-line variable widths for pretext layout | Pixel-scan offscreen canvas: stroke thick route, read ImageData row by row to find xLeft/xRight per y row |
</phase_requirements>

---

## Summary

Phase 1 establishes the complete coordinate pipeline from raw GPX file to a rendered route silhouette on canvas, with scanline widths ready for Phase 2's text layout. The stack decisions are all locked. The research confirms each decision and surfaces one material finding: **@we-gold/gpxjs flattens track segments into a single `points[]` array with no segment boundary information**. The locked decision to "render each track segment separately with gaps" requires supplementing @we-gold/gpxjs with direct DOMParser XML access to extract per-segment point arrays. This is a one-time extraction step, not a library replacement.

The coordinate pipeline has four locked operations: (1) parse GPX text to per-segment lat/lon arrays, (2) project via equirectangular with cosine correction and Y-flip to canvas pixels, (3) optionally simplify with Douglas-Peucker at ~0.5px epsilon in pixel space, and (4) render per-segment polylines with thick stroke. Run stats (distance, pace, elevation, date) come from the @we-gold/gpxjs parsed output — the library computes these correctly even though it flattens the point array. The scanline extraction for REND-03 is an offscreen canvas pixel-scan, separate from the visible render.

All five Phase 1 pitfalls (Y-axis inversion, track segment gaps, Mercator distortion, namespace prefix assumption, Douglas-Peucker epsilon) have documented fixes that are cheap to apply correctly from the start but expensive to retrofit.

**Primary recommendation:** Build the pipeline as pure functions in `src/pipeline/` with no React imports. This makes them independently testable with real GPX files before any UI wiring.

---

## Standard Stack

### Core (Phase 1 relevant)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @we-gold/gpxjs | 1.1.0 | GPX XML parsing, stat extraction | Only modern TypeScript-native GPX parser; replaces unmaintained gpxparser; provides distance/elevation/duration computed from track points |
| Next.js | 16.2.1 | App framework, scaffolding | Stack decision; App Router; Turbopack default; deploys to Vercel |
| TypeScript | 5.x | Type safety | Required by Next.js 16; all libraries have first-class TS support |
| React | 19.2 | UI layer | Pulled in by Next.js 16; React Compiler (stable in 16) |
| tailwindcss | 4.2.2 | UI styling | Stack decision; CSS-first, no config file |
| zustand | 5.0.12 | Client-side state | Stack decision; manages GPX data and canvas state across components |
| Native Canvas 2D API | Browser | Route rendering, pixel scanning | No abstraction layer; browser-native; no dependencies |

**Version verification (confirmed against npm registry 2026-03-29):**
- `@we-gold/gpxjs`: 1.1.0 (published 2024-12-31)
- `next`: 16.2.1
- `zustand`: 5.0.12
- `tailwindcss`: 4.2.2
- `@chenglou/pretext`: 0.0.3 (Phase 2, but pin from day one)

### Not Used in Phase 1

| Avoid | Why |
|-------|-----|
| Leaflet / MapLibre / Mapbox GL | 150-400 KB for features not needed; coordinate projection is ~15 lines |
| turf.js full bundle | ~500 KB; polygon operations are wrong abstraction for this use case |
| gpxparser (Luuka) | Unmaintained since 2022; no TypeScript |
| Douglas-Peucker npm packages | Too many epsilon abstraction layers; implement directly in pixel space |

### Installation

```bash
npx create-next-app@latest runtype --typescript --tailwind --app
cd runtype
npm install @we-gold/gpxjs zustand @chenglou/pretext
```

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Single-page app shell (Server Component wrapper)
│   ├── layout.tsx                # Root layout, fonts, metadata
│   └── api/
│       └── generate-text/
│           └── route.ts          # OpenRouter proxy (Phase 3 — scaffold now, implement later)
│
├── components/
│   ├── GpxUploader.tsx            # "use client" — drag-and-drop, file picker, error banner
│   ├── CanvasView.tsx             # "use client" — mounts canvas, drives render
│   └── RunStats.tsx               # "use client" — metadata panel below canvas
│
├── pipeline/
│   ├── parseGpx.ts                # GPX XML → ParsedGpx (segments + stats)
│   ├── projectCoords.ts           # RawSegments → ProjectedSegments (canvas pixels)
│   ├── simplifyPath.ts            # ProjectedSegments → simplified (Douglas-Peucker)
│   └── extractSilhouette.ts       # ProjectedSegments → ScanlineSpan[] (offscreen pixel scan)
│
├── renderer/
│   └── drawRoute.ts               # Draws route polyline onto ctx
│
├── state/
│   ├── store.ts                   # Zustand store (Phase 1 slice: gpxData, canvasDimensions, silhouette)
│   └── types.ts                   # Shared TypeScript types
│
└── hooks/
    └── useGpxPipeline.ts          # Orchestrates parse → project → simplify → silhouette on file change
```

### Pattern 1: Segment-Aware GPX Parsing

**What:** Use @we-gold/gpxjs for computed stats (distance, elevation, duration), but also run DOMParser on the raw XML string to extract per-segment lat/lon arrays for rendering.

**Why necessary:** @we-gold/gpxjs flattens all `<trkseg>` track segments into a single `points[]` array (confirmed from library source — `Track.points: Point[]`, no `segments` property). The raw XML must be parsed separately to preserve segment boundaries for correct gap rendering.

**When to use:** Always. A single-segment file produces one segment array; multi-segment files produce multiple. The rendering loop always iterates over segments.

```typescript
// Source: @we-gold/gpxjs README + DOMParser MDN
// pipeline/parseGpx.ts

import { parseGPX } from "@we-gold/gpxjs"

export type RawPoint = { lat: number; lon: number; ele?: number; time?: Date }
export type RawSegment = RawPoint[]

export type ParsedGpx = {
  segments: RawSegment[]        // preserved from <trkseg> elements
  stats: {
    distanceMeters: number      // total distance
    elevationGainMeters: number // cumulative positive elevation gain
    movingDurationSecs: number  // moving time (excludes pauses)
    startTime: Date | null      // first point timestamp
  }
}

export function parseGpxFile(xmlString: string): ParsedGpx {
  // 1. Use @we-gold/gpxjs for computed stats
  const [parsed, error] = parseGPX(xmlString)
  if (error) throw new Error(`Invalid GPX: ${error.message}`)

  const track = parsed.tracks[0]
  if (!track) throw new Error("GPX file contains no tracks")

  const stats = {
    distanceMeters: track.distance.total,
    elevationGainMeters: track.elevation.positive ?? 0,
    movingDurationSecs: track.duration.movingDuration ?? 0,
    startTime: track.duration.startTime ?? null,
  }

  // 2. Use DOMParser to extract segment boundaries
  const dom = new DOMParser().parseFromString(xmlString, "text/xml")
  const parseError = dom.querySelector("parsererror")
  if (parseError) throw new Error("Invalid XML in GPX file")

  const segments: RawSegment[] = Array.from(dom.querySelectorAll("trkseg")).map(
    (seg) =>
      Array.from(seg.querySelectorAll("trkpt")).map((pt) => ({
        lat: parseFloat(pt.getAttribute("lat")!),
        lon: parseFloat(pt.getAttribute("lon")!),
        ele: pt.querySelector("ele") ? parseFloat(pt.querySelector("ele")!.textContent!) : undefined,
        time: pt.querySelector("time") ? new Date(pt.querySelector("time")!.textContent!) : undefined,
      }))
  )

  return { segments, stats }
}
```

**Key:** `querySelectorAll("trkpt")` on a `<trkseg>` element respects the hierarchy and is namespace-safe — it matches on `localName`, not prefix.

### Pattern 2: Equirectangular Projection with Latitude Correction

**What:** Project GPS lat/lon to canvas pixels using the equirectangular approximation with cosine correction for the X axis and Y-flip for the canvas coordinate system.

**When to use:** Always for this app. Web Mercator is overkill for a single run (small area); equirectangular with cosine correction gives correct aspect ratios with zero dependencies.

```typescript
// pipeline/projectCoords.ts

export type CanvasPoint = { x: number; y: number }
export type ProjectedSegment = CanvasPoint[]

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
      y: (maxLat - pt.lat) * scale + offsetY,   // Y flip: maxLat - lat
    }))
  )
}
```

**Critical:** The `(maxLat - pt.lat)` Y formula is the Y-axis inversion fix. Without it, the route renders upside-down. This is Pitfall 1 and is addressed here.

### Pattern 3: Per-Segment Route Rendering

**What:** Render each segment as a separate canvas path with `moveTo` at segment start, `lineTo` for subsequent points. Never draw across segment boundaries.

**When to use:** Always. Prevents phantom lines from GPS pauses (Pitfall 2).

```typescript
// renderer/drawRoute.ts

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
```

### Pattern 4: Pixel-Scan Silhouette Extraction

**What:** Draw the route with a thick stroke onto an offscreen canvas (same dimensions as visible canvas), then read the ImageData row by row to find the leftmost and rightmost filled pixel per Y row. This produces `ScanlineSpan[]` for Phase 2's pretext layout.

**When to use:** Every time the GPX file changes or canvas is resized.

**Why this approach:** The pixel-scan is correct by construction at self-intersections and complex corners — it doesn't require a geometric offset polygon. The CONTEXT.md locks this approach.

```typescript
// pipeline/extractSilhouette.ts

export type ScanlineSpan = { y: number; xLeft: number; xRight: number }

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
```

**Note:** For REND-03, the phase only requires producing the scanline data. The actual pretext layout loop that consumes it is Phase 2.

### Pattern 5: Douglas-Peucker in Pixel Space

**What:** Apply path simplification after projection (not before), using epsilon calibrated in canvas pixels.

**Why after projection:** The epsilon must be in the same coordinate space as the rendered output. Pre-projection epsilon in lat/lon space gives inconsistent results across different canvas sizes and latitudes.

**Epsilon calibration:** 0.5px epsilon in canvas pixel space — per the locked decision. At 800px canvas width, this preserves all visually meaningful detail while reducing redundant points from high-frequency GPS noise.

```typescript
// pipeline/simplifyPath.ts — Ramer-Douglas-Peucker in pixel space

function perpendicularDistance(pt: CanvasPoint, lineStart: CanvasPoint, lineEnd: CanvasPoint): number {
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
    if (d > maxDist) { maxDist = d; maxIdx = i }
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
```

### Anti-Patterns to Avoid

- **Flatten @we-gold/gpxjs `points[]` directly:** The library discards segment boundaries. Always use DOMParser on raw XML for segment-aware rendering, and use gpxjs only for pre-computed stats.
- **Apply simplification to lat/lon coordinates:** Apply Douglas-Peucker to projected pixel coordinates only. Pre-projection epsilon values don't translate predictably to visual results.
- **Use a mapping library for projection:** Leaflet/MapLibre add 150-400 KB and solve the wrong problem. The ~15-line equirectangular projection is sufficient for single-run routes.
- **Read pixel data on every render frame:** Compute `ScanlineSpan[]` once when the GPX file changes; cache in state. Pixel-reading is O(width * height) — not free.
- **Skip the Y-axis flip:** `y = (maxLat - lat) / latRange * height`. Without it, all routes render upside-down.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| GPX XML parsing + stat computation | Custom XML parser, manual distance/elevation math | @we-gold/gpxjs | Handles GPX schema quirks; computes distance/pace/elevation correctly including moving duration; TypeScript types |
| Path simplification | Custom RDP or visual approximation | The 20-line Ramer-Douglas-Peucker in ARCHITECTURE.md (Pattern 5) | This IS the don't-hand-roll solution — RDP is ~20 lines and well-understood. Don't bring in a library for this. |
| Canvas context management | Hook libraries, Fabric.js, Konva.js | `useRef<HTMLCanvasElement>` + `useEffect` | Canvas here is write-only; abstraction adds indirection with no benefit |
| GPS coordinate projection | Mapping library (Leaflet etc.) | 15-line equirectangular math | Mapping libraries project to tiles, not canvas pixels; this is a well-understood math formula |

**Key insight:** The "don't hand-roll" wins in this phase are about stats computation (use gpxjs) and segment-gap rendering (use DOMParser directly, not a custom XML stack). The projection and simplification math is simple enough to implement directly — that IS the standard approach.

---

## Common Pitfalls

### Pitfall 1: @we-gold/gpxjs Discards Track Segment Boundaries
**What goes wrong:** Developer calls `parsedFile.tracks[0].points` and uses the flat array for rendering. Segments from GPS pauses are connected with phantom straight lines.
**Why it happens:** The library's `Track` type has `points: Point[]` — no `segments` property. This is confirmed from the library source.
**How to avoid:** Use DOMParser on the raw XML string alongside gpxjs. `querySelectorAll("trkseg")` → `querySelectorAll("trkpt")` per segment. Use gpxjs ONLY for the pre-computed stats (distance, elevation, duration).
**Warning signs:** Routes with pause events show diagonal slashes across the canvas. Total path length significantly longer than actual run.

### Pitfall 2: Y-Axis Inversion
**What goes wrong:** Latitude increases northward; canvas Y increases downward. Naively mapping lat → y renders the route upside-down.
**Why it happens:** Developers map `y = (lat - minLat) / latRange * height` instead of `y = (maxLat - lat) / latRange * height`.
**How to avoid:** Always use `maxLat - lat` in the Y formula. Apply the fix in `projectCoords.ts` before any downstream work.
**Warning signs:** A route that goes north looks like it goes south; loop routes appear flipped.

### Pitfall 3: Mercator Aspect Ratio Distortion
**What goes wrong:** Linear lat/lon-to-canvas mapping without longitude correction makes routes appear vertically stretched at latitudes above 45° (London, Stockholm, Seattle, most of Europe).
**Why it happens:** One degree of longitude is shorter in distance than one degree of latitude at non-equatorial latitudes. The correction factor is `cos(centerLat)`.
**How to avoid:** Scale the longitude span by `cos(centerLat * PI / 180)` before computing the aspect ratio. See Pattern 2 above.
**Warning signs:** Loop runs that GPS apps show as roughly circular appear as tall ovals.

### Pitfall 4: GPX Namespace Prefix Assumption
**What goes wrong:** Custom parsers matching on `gpxtpx:` or `garmin:` prefixes break when different devices use different namespace prefixes for the same URI.
**Why it happens:** Developers read one example file and hardcode the prefix.
**How to avoid:** Use `querySelector("ele")` / `querySelector("time")` on trkpt elements (which match localName without prefix) rather than matching on prefixed names. DOMParser + CSS selectors are namespace-safe for the standard GPX elements we need.
**Warning signs:** Parser works on your test GPX but silently produces NaN elevation or wrong timestamps for Garmin vs Wahoo vs Apple Watch exports.

### Pitfall 5: Douglas-Peucker Epsilon Calibrated in Wrong Coordinate Space
**What goes wrong:** Applying RDP with epsilon in lat/lon degrees destroys route detail for short runs (few points) while being too permissive for long runs on large canvases.
**Why it happens:** Simplification is bolted on after projection without converting epsilon to pixel space.
**How to avoid:** Apply RDP AFTER `projectCoords` — in canvas pixel space. Locked epsilon of 0.5px means no point is dropped if it moves any segment by more than 0.5 canvas pixels. Calibrate once; works across all run lengths and canvas sizes.
**Warning signs:** Simplified route looks like a coarse polygon; short sprints lose all curve detail.

---

## Code Examples

### File Drop Handler

```typescript
// components/GpxUploader.tsx (relevant handler)
// Source: MDN — File API, DragEvent

function handleDrop(e: React.DragEvent<HTMLDivElement>) {
  e.preventDefault()
  const file = e.dataTransfer.files[0]
  if (!file) return
  processFile(file)
}

function processFile(file: File) {
  if (file.size > 10 * 1024 * 1024) {
    setError("File too large (max 10 MB)")
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const xml = e.target!.result as string
      const parsed = parseGpxFile(xml)   // throws on invalid GPX
      store.setGpxData(parsed)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid GPX file")
    }
  }
  reader.readAsText(file)
}
```

### Run Stats Extraction

```typescript
// pipeline/parseGpx.ts — stats from @we-gold/gpxjs
// Source: github.com/We-Gold/gpxjs README

const [parsed, error] = parseGPX(xmlString)
if (error) throw new Error(`GPX parse failed: ${error.message}`)

const track = parsed.tracks[0]
const stats = {
  distanceKm: track.distance.total / 1000,
  elevationGainM: track.elevation.positive ?? 0,
  movingDurationSecs: track.duration.movingDuration ?? 0,
  startTime: track.duration.startTime ?? null,
}

// Derive pace (min/km) from movingDuration and distance
const paceSecPerKm = stats.movingDurationSecs / stats.distanceKm
const paceMin = Math.floor(paceSecPerKm / 60)
const paceSec = Math.round(paceSecPerKm % 60)
```

### Zustand Store Slice (Phase 1)

```typescript
// state/store.ts
// Source: github.com/pmndrs/zustand docs

import { create } from "zustand"
import type { ParsedGpx, ProjectedSegment, ScanlineSpan } from "./types"

type AppStore = {
  gpxData: ParsedGpx | null
  projectedSegments: ProjectedSegment[]
  scanlineSpans: ScanlineSpan[]
  canvasDimensions: { width: number; height: number }
  setGpxData: (data: ParsedGpx) => void
  setProjectedSegments: (segs: ProjectedSegment[]) => void
  setScanlineSpans: (spans: ScanlineSpan[]) => void
  setCanvasDimensions: (w: number, h: number) => void
}

export const useAppStore = create<AppStore>((set) => ({
  gpxData: null,
  projectedSegments: [],
  scanlineSpans: [],
  canvasDimensions: { width: 800, height: 600 },
  setGpxData: (gpxData) => set({ gpxData }),
  setProjectedSegments: (projectedSegments) => set({ projectedSegments }),
  setScanlineSpans: (scanlineSpans) => set({ scanlineSpans }),
  setCanvasDimensions: (width, height) => set({ canvasDimensions: { width, height } }),
}))
```

---

## Runtime State Inventory

> Phase 1 is a greenfield project build. No runtime state exists yet — this is a new Next.js project. All state is ephemeral in-browser memory.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — greenfield, no database or persistent storage | None |
| Live service config | None — project not yet deployed | None |
| OS-registered state | None | None |
| Secrets/env vars | None yet — Phase 1 has no API keys (AI proxy is Phase 3) | None |
| Build artifacts | None — project not yet scaffolded | None |

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js 16 (requires 20.9+) | ✓ | v23.5.0 | — |
| npm | Package install | ✓ | 11.4.2 | — |
| Browser Canvas API | Route rendering, pixel scan | ✓ | Native (all modern browsers) | — |
| OffscreenCanvas | Pixel scan silhouette extraction | ✓ | Native (Chrome 69+, Firefox 105+, Safari 16.4+) | Visible canvas with temporary clear+redraw |
| DOMParser | GPX XML segment parsing | ✓ | Native (all browsers) | — |

**Missing dependencies with no fallback:** None — all required dependencies are available.

**Node version note:** Node 23.5.0 satisfies Next.js 16's Node 20.9+ minimum requirement.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| gpxparser (Luuka) | @we-gold/gpxjs | 2022 (Luuka abandoned) | TypeScript support, active maintenance |
| Mapping library for GPS → canvas | ~15-line equirectangular math | Always correct for single-run scope | 150-400 KB bundle savings |
| `canvas.toDataURL()` for export | `canvas.toBlob()` + `URL.createObjectURL()` | Current standard | Avoids base64 string overhead for large canvases |
| Tailwind config.js | CSS-first `@import "tailwindcss"` (v4) | Jan 2025 | No tailwind.config.js file needed |
| Next.js `next lint` | `eslint .` (ESLint flat config) | Next.js 16 | `next lint` removed from framework |

**Deprecated/outdated:**
- `tailwind.config.js`: replaced by CSS-first config in Tailwind v4; do not create this file
- `postcss.config.js`: use `postcss.config.mjs` for Tailwind v4
- `next lint` command: removed in Next.js 16; run `eslint .` directly
- `gpxparser` (Luuka): unmaintained; use @we-gold/gpxjs

---

## Open Questions

1. **Does @we-gold/gpxjs expose segment boundaries anywhere?**
   - What we know: `Track.points` is flat; confirmed from library types source. Library README confirms no segment property.
   - What's unclear: There may be an undocumented `parsedFile.xml` property for raw DOM access that would avoid a second DOMParser parse.
   - Recommendation: The DOMParser dual-parse approach (see Pattern 1) is safe and confirmed correct. If `parsedFile.xml` exists, it would be an optimization (single parse). Check during implementation by inspecting the parsed object in DevTools.

2. **Optimal stroke width for silhouette readability vs. geographic fidelity**
   - What we know: Locked decision is 8-12px thick stroke. CONTEXT.md notes "the shape needs width for text to flow into."
   - What's unclear: The right default within the 8-12px range depends on typical route complexity. A 12px stroke on a dense marathon route may merge too many parallel segments.
   - Recommendation: Default to 10px; test with a dense route (marathon, ~42km) and a sparse route (5km sprint) to confirm. Make it configurable in state for future Phase 2 polish.

---

## Project Constraints (from CLAUDE.md)

| Directive | Applies To | Constraint |
|-----------|------------|------------|
| Tech stack: Next.js + TypeScript + pretext + Canvas API | All phases | Do not introduce React Native, Vue, or alternative frameworks |
| Rendering: Canvas-based only | All phases | No DOM text measurement; no SVG text; pretext requires canvas |
| Bundle size: Keep lean | All phases | Avoid heavy dependencies; no mapping libraries, no turf full bundle |
| Deploy: Vercel | Project | No Docker, no self-hosted infra assumptions |
| AI provider: OpenRouter (user brings key) | Phase 3 | No hardcoded OpenAI/Anthropic API keys |
| Do not use `react-canvas-typescript` npm packages | All phases | Use `useRef<HTMLCanvasElement>` + `useEffect` directly |
| Do not use `canvas` npm package (node-canvas) | All phases | Browser Canvas API only — server-side canvas breaks pretext font measurement |
| Canvas must be client-only | Next.js | Gate all canvas calls behind `"use client"` or `typeof window !== "undefined"` |
| `next lint` removed in Next.js 16 | Dev tooling | Run `eslint .` directly |
| Tailwind v4 CSS-first config | Styling | No `tailwind.config.js`; configure in CSS with `@import "tailwindcss"` |
| Pin `@chenglou/pretext` to exact version `0.0.3` | Phase 2+ | Pre-1.0 library; API may change between versions |

---

## Sources

### Primary (HIGH confidence)
- [github.com/We-Gold/gpxjs](https://github.com/We-Gold/gpxjs) — @we-gold/gpxjs 1.1.0 API, `parseGPX` return tuple, Track types; **confirmed Track has flat `points[]` with no segment property**
- npm registry — `@we-gold/gpxjs@1.1.0` (published 2024-12-31), `next@16.2.1`, `zustand@5.0.12`, `tailwindcss@4.2.2`, `@chenglou/pretext@0.0.3` — all versions verified 2026-03-29
- [MDN — DOMParser](https://developer.mozilla.org/en-US/docs/Web/API/DOMParser) — namespace-safe XML parsing for GPX segment extraction
- [MDN — OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas) — pixel-scan silhouette approach
- [MDN — ImageData](https://developer.mozilla.org/en-US/docs/Web/API/ImageData) — pixel-scan loop via `getImageData`
- [MDN — File API](https://developer.mozilla.org/en-US/docs/Web/API/FileReader) — FileReader.readAsText for GPX file handling
- [.planning/research/STACK.md] — stack decisions with sources; versions cross-checked against npm 2026-03-29
- [.planning/research/ARCHITECTURE.md] — pipeline structure, scanline span pattern, anti-patterns
- [.planning/research/PITFALLS.md] — all 11 pitfalls with phase assignments and fixes

### Secondary (MEDIUM confidence)
- [github.com/We-Gold/gpxjs lib/types.ts](https://github.com/We-Gold/gpxjs/blob/main/lib/types.ts) — Track type definition confirming flat `points[]` only (fetched directly 2026-03-29)
- [wiki.openstreetmap.org/wiki/GPX](https://wiki.openstreetmap.org/wiki/GPX) — GPX format spec: `trkseg` boundaries semantics
- [topografix.com/gpx_for_developers.asp](https://www.topografix.com/gpx_for_developers.asp) — GPX spec: multiple trkseg per trk

### Tertiary (LOW confidence)
- None for Phase 1 — all critical claims verified from primary or secondary sources.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified against npm registry 2026-03-29
- Architecture: HIGH — pipeline pattern from ARCHITECTURE.md, confirmed by direct library API inspection
- GPX segment handling: HIGH — confirmed from gpxjs type source; DOMParser approach is MDN-documented
- Projection math: HIGH — standard equirectangular formula, well-documented
- Pitfalls: HIGH for Phase 1 pitfalls (Y-axis, segments, Mercator, namespace, epsilon); all have verified fixes

**Critical research finding:** @we-gold/gpxjs does NOT preserve `<trkseg>` segment boundaries in its output (`Track.points` is a flat array). The locked decision to "render each track segment separately with gaps" requires a DOMParser dual-parse strategy. This is a concrete, actionable constraint for the planner — the `parseGpx.ts` pipeline function must do TWO parses: one with gpxjs (for stats) and one with DOMParser (for segments).

**Research date:** 2026-03-29
**Valid until:** 2026-06-29 (stack is stable; @we-gold/gpxjs unlikely to add segment support without a major version bump)
