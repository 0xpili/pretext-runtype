# Architecture Research

**Domain:** GPS typography web app (client-side processing pipeline)
**Researched:** 2026-03-29
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Browser (Client)                           │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  UI Layer    │  │  AI Text     │  │  Export      │              │
│  │  (React)     │  │  Panel       │  │  Button      │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                 │                 │                       │
│  ┌──────▼─────────────────▼─────────────────▼───────┐              │
│  │                  App State (useReducer)           │              │
│  │  gpxPoints | projectedPoints | silhouette |       │              │
│  │  layoutLines | text | styleOptions               │              │
│  └──────────────────────────┬────────────────────────┘             │
│                             │                                       │
│  ┌──────────────────────────▼────────────────────────┐             │
│  │               Processing Pipeline                  │             │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────┐ │             │
│  │  │  GPX     │ │ Project  │ │Silhouette│ │Pretext│ │             │
│  │  │  Parser  │→│  to 2D   │→│Extractor │→│Layout │ │             │
│  │  └──────────┘ └──────────┘ └──────────┘ └───┬───┘ │             │
│  └────────────────────────────────────────────┼───────┘             │
│                                               │                     │
│  ┌────────────────────────────────────────────▼───────┐             │
│  │                  Canvas Renderer                    │             │
│  │              (visible + offscreen)                  │             │
│  └─────────────────────────────────────────────────────┘             │
├─────────────────────────────────────────────────────────────────────┤
│                     Next.js API Routes (Server)                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  /api/generate-text  (OpenRouter proxy, hides API key)       │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **GPX Parser** | Reads uploaded `.gpx` XML file, extracts ordered `[lat, lng, ele?]` track points | App State |
| **Coordinate Projector** | Converts WGS84 lat/lng to normalized 2D `[x, y]` pixel coordinates scaled to canvas dimensions | App State |
| **Silhouette Extractor** | Takes projected polyline, expands stroke into an outline polygon, yields per-scanline `[xLeft, xRight]` spans | App State, Pretext Layout |
| **Pretext Layout Engine** | Calls `layoutNextLine` in a loop; per line, queries silhouette for available width at that Y offset | Canvas Renderer |
| **Canvas Renderer** | Draws route outline and positioned text glyphs onto `<canvas>`; also drives an `OffscreenCanvas` for PNG export | UI Layer |
| **App State** | Single `useReducer` store; holds raw points, projected points, silhouette data, layout lines, text, style config | All components |
| **AI Text Panel** | Calls `/api/generate-text`; injects result into App State text field | App State, API Route |
| **API Route `/api/generate-text`** | Server-side proxy: reads `OPENROUTER_API_KEY` from env, forwards request, streams response back | AI Text Panel |

---

## Recommended Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Single-page app shell (Server Component wrapper)
│   ├── layout.tsx                # Root layout, fonts, metadata
│   └── api/
│       └── generate-text/
│           └── route.ts          # OpenRouter proxy (server-side key)
│
├── components/
│   ├── CanvasView.tsx             # "use client" — mounts canvas, drives render loop
│   ├── GpxUploader.tsx            # "use client" — file input, calls parseGpx
│   ├── TextEditor.tsx             # "use client" — textarea + AI toggle
│   ├── StyleControls.tsx          # "use client" — font size, color, background
│   └── ExportButton.tsx           # "use client" — triggers OffscreenCanvas PNG export
│
├── pipeline/
│   ├── parseGpx.ts                # GPX XML → RawPoint[]
│   ├── projectCoords.ts           # RawPoint[] → CanvasPoint[] (Mercator-normalized)
│   ├── extractSilhouette.ts       # CanvasPoint[] → SilhouettePolygon + scanline spans
│   └── layoutText.ts              # pretext layoutNextLine loop → PositionedLine[]
│
├── renderer/
│   ├── drawRoute.ts               # Draws outline polygon onto ctx
│   ├── drawText.ts                # Draws PositionedLine[] onto ctx
│   └── exportPng.ts               # OffscreenCanvas → PNG Blob → download
│
├── state/
│   ├── appReducer.ts              # useReducer actions + reducer
│   └── types.ts                   # Shared TypeScript types across pipeline
│
└── hooks/
    ├── useGpxPipeline.ts          # Orchestrates parse → project → silhouette on gpx change
    └── useTextLayout.ts           # Re-runs layoutText when text/silhouette/style changes
```

### Structure Rationale

- **pipeline/**: Pure functions with no React dependency. Each stage is independently testable. Easy to run in a Web Worker later if needed.
- **renderer/**: Separated from pipeline so canvas context injection is isolated. `drawRoute` and `drawText` both accept a `ctx` argument — same function can target visible canvas or OffscreenCanvas.
- **state/**: Single source of truth. All pipeline outputs live here. Components never call pipeline functions directly — they dispatch actions and read state.
- **hooks/**: Side-effect orchestration. Watches state changes and dispatches pipeline results back, keeping components dumb.
- **app/api/**: Only server code lives here. No pipeline modules imported — keeps the server bundle minimal.

---

## Architectural Patterns

### Pattern 1: Linear Pipeline with Explicit Stage Outputs

**What:** Each pipeline stage (parse → project → silhouette → layout) produces a typed, serializable output that is stored in app state before the next stage reads it.

**When to use:** Always. This is the core pattern for this app.

**Trade-offs:** Slight memory overhead from storing intermediate representations, but gains debuggability (inspect any stage), reusability (re-run layout without re-projecting), and testability (each stage is a pure function).

**Example:**
```typescript
// types.ts
export type RawPoint = { lat: number; lng: number; ele?: number }
export type CanvasPoint = { x: number; y: number }
export type ScanlineSpan = { y: number; xLeft: number; xRight: number }
export type SilhouetteData = {
  polygon: CanvasPoint[]
  spans: ScanlineSpan[]     // pre-computed per integer Y row
}
export type PositionedLine = {
  text: string
  x: number
  y: number
}
```

### Pattern 2: Scanline Span Pre-computation for Pretext Width Queries

**What:** When the silhouette polygon is extracted, immediately pre-compute a `ScanlineSpan[]` array: for each integer Y row that intersects the shape, record `xLeft` and `xRight`. The pretext layout loop then does an O(1) lookup per line rather than a geometric intersection per line.

**When to use:** Every time the silhouette changes (new GPX or canvas resize).

**Trade-offs:** One-time O(n) scan cost at silhouette build time; eliminates repeated geometry queries during fast layout loop. Pretext's layout phase runs at ~0.09ms per call — the span lookup must not be the bottleneck.

**Example:**
```typescript
// extractSilhouette.ts
export function buildScanlineSpans(polygon: CanvasPoint[], height: number): ScanlineSpan[] {
  const spans: ScanlineSpan[] = []
  for (let y = 0; y < height; y++) {
    const intersections = scanlineIntersect(polygon, y)
    if (intersections.length >= 2) {
      spans.push({ y, xLeft: intersections[0], xRight: intersections[1] })
    }
  }
  return spans
}
```

### Pattern 3: Dual-Canvas Architecture (Visible + Offscreen)

**What:** The visible `<canvas>` renders at display resolution for real-time preview. Export uses an `OffscreenCanvas` at 2x or fixed export resolution (e.g. 2400×2400). Both canvas targets share the same `drawRoute` / `drawText` renderer functions.

**When to use:** PNG export. Separates "live preview" from "export quality" without duplicating rendering logic.

**Trade-offs:** Minor added complexity; avoids the alternative of temporarily resizing the visible canvas (which causes flash).

**Example:**
```typescript
// exportPng.ts
export async function exportToPng(state: AppState, exportWidth = 2400): Promise<void> {
  const scale = exportWidth / state.canvasWidth
  const offscreen = new OffscreenCanvas(exportWidth, state.canvasHeight * scale)
  const ctx = offscreen.getContext('2d')!
  drawRoute(ctx, state.silhouette, scale)
  drawText(ctx, state.lines, state.style, scale)
  const blob = await offscreen.convertToBlob({ type: 'image/png' })
  const url = URL.createObjectURL(blob)
  // trigger <a download> ...
}
```

### Pattern 4: Server-Side OpenRouter Proxy

**What:** The AI text generation request never touches the client bundle's environment variables. The Next.js Route Handler reads `process.env.OPENROUTER_API_KEY` server-side and proxies to `https://openrouter.ai/api/v1/chat/completions`.

**When to use:** Always — exposing API keys in client bundles is a security anti-pattern.

**Trade-offs:** Adds one network hop (client → Next.js → OpenRouter). Acceptable; this is a non-hot-path AI call, not a real-time render.

---

## Data Flow

### Primary Flow: GPX Upload → Canvas Render

```
User uploads .gpx file
    ↓
GpxUploader reads File as text (FileReader API)
    ↓
parseGpx(xmlString) → RawPoint[]
    ↓  dispatch({ type: 'SET_RAW_POINTS', points })
App State updated
    ↓  useGpxPipeline hook reacts
projectCoords(rawPoints, canvasWidth, canvasHeight) → CanvasPoint[]
    ↓
extractSilhouette(canvasPoints) → SilhouetteData { polygon, spans }
    ↓  dispatch({ type: 'SET_SILHOUETTE', data })
App State updated
    ↓  useTextLayout hook reacts
layoutText(preparedText, spans, lineHeight) → PositionedLine[]
    ↓  dispatch({ type: 'SET_LINES', lines })
App State updated
    ↓
Canvas Renderer reads silhouette + lines from state → ctx.fillText(...)
```

### Secondary Flow: Text Edit → Real-time Reflow

```
User types in TextEditor
    ↓  dispatch({ type: 'SET_TEXT', text })
App State updated (text changed, silhouette unchanged)
    ↓  useTextLayout reacts (pretext prepare phase)
pretext.prepare(text) → PreparedText   ← expensive once, ~19ms for 500 chars
    ↓  (pretext layout phase, run per silhouette row)
layoutNextLine loop with spans[y].xRight - spans[y].xLeft as maxWidth
    ↓
PositionedLine[] → dispatch({ type: 'SET_LINES', lines })
    ↓
Canvas Renderer redraws
```

### Secondary Flow: AI Text Generation

```
User clicks "Generate with AI"
    ↓  AI Text Panel reads run stats from App State (distance, duration, elevation)
POST /api/generate-text { stats, userKey? }
    ↓  Next.js Route Handler
Reads OPENROUTER_API_KEY from process.env
POST https://openrouter.ai/api/v1/chat/completions
    ↓  streams response back
AI Text Panel receives text → dispatch({ type: 'SET_TEXT', text })
    ↓  triggers standard text reflow path above
```

### Secondary Flow: PNG Export

```
User clicks Export
    ↓  ExportButton calls exportToPng(state)
OffscreenCanvas created at export resolution
drawRoute + drawText render at export scale
offscreen.convertToBlob() → PNG Blob
URL.createObjectURL(blob) → programmatic <a download> click
```

### State Management

```
AppState (useReducer)
  ├── rawPoints: RawPoint[]           ← set after GPX parse
  ├── projectedPoints: CanvasPoint[]  ← set after coordinate projection
  ├── silhouette: SilhouetteData      ← set after silhouette extraction
  ├── text: string                    ← set by user or AI
  ├── preparedText: PreparedText      ← set after pretext.prepare()
  ├── lines: PositionedLine[]         ← set after layoutNextLine loop
  └── style: StyleOptions             ← font size, colors, background
```

---

## Suggested Build Order

Dependencies between components dictate this order:

1. **Types and state shape** (`state/types.ts`, `state/appReducer.ts`) — everything else depends on shared types.
2. **GPX Parser** (`pipeline/parseGpx.ts`) — no dependencies, immediately testable with a real .gpx file.
3. **Coordinate Projector** (`pipeline/projectCoords.ts`) — depends only on `RawPoint` type; can be unit-tested with known lat/lng.
4. **Silhouette Extractor** (`pipeline/extractSilhouette.ts`) — depends on `CanvasPoint[]`; most algorithmically complex stage.
5. **Canvas Renderer — route drawing** (`renderer/drawRoute.ts`) — lets you visually verify the silhouette before text layout.
6. **Pretext Layout** (`pipeline/layoutText.ts`) — depends on silhouette spans; verify pretext `layoutNextLine` API first.
7. **Canvas Renderer — text drawing** (`renderer/drawText.ts`) — depends on `PositionedLine[]`.
8. **React wiring** (components + hooks) — integrates all pipeline stages into the UI.
9. **PNG Export** (`renderer/exportPng.ts`) — depends on renderer being stable.
10. **AI Text API Route** (`app/api/generate-text/route.ts`) — independent of pipeline; can be built in parallel with steps 5-8.

---

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| OpenRouter API | Server-side proxy via Next.js Route Handler | Key never sent to client; use streaming response for long AI outputs |
| Browser File API | `FileReader.readAsText()` for GPX file | Client-only; wrap in `"use client"` component |
| Browser Canvas API | `HTMLCanvasElement` for preview, `OffscreenCanvas` for export | Both share renderer functions |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| pipeline → state | Pure functions return data; hooks dispatch to `useReducer` | Pipeline functions never import React |
| state → renderer | Canvas renderer reads state snapshot on each render | Renderer is imperative; React calls it via `useEffect`/`useRef` |
| AI panel → API route | Fetch POST with run stats; streaming text response | Run stats are derived from `rawPoints` in state |
| silhouette → pretext layout | `ScanlineSpan[]` array with per-Y `xLeft`/`xRight` | Pretext receives `maxWidth = xRight - xLeft` for each `layoutNextLine` call |

---

## Anti-Patterns

### Anti-Pattern 1: Computing Silhouette Width Inside the Pretext Loop

**What people do:** Instead of pre-computing `ScanlineSpan[]`, call a polygon intersection function for every `layoutNextLine` iteration.

**Why it's wrong:** Pretext's layout phase is ~0.09ms per line — it's designed to be blazing fast. Doing a geometric computation (O(edges) ray casting) inside the loop destroys that advantage and causes perceptible lag on text edits.

**Do this instead:** Pre-compute `ScanlineSpan[]` once when the silhouette changes. The layout loop is then pure array lookups.

### Anti-Pattern 2: Re-projecting Coordinates on Every Render

**What people do:** Call `projectCoords` inside a React render or animation frame loop.

**Why it's wrong:** Coordinate projection only needs to happen when the GPX file changes or the canvas is resized. Doing it on every frame wastes CPU and causes unnecessary downstream recalculations.

**Do this instead:** Trigger projection only via the `useGpxPipeline` hook on state changes to `rawPoints` or canvas dimensions.

### Anti-Pattern 3: Rendering Text with DOM Instead of Canvas

**What people do:** Use HTML elements / CSS to position text over a canvas route image because it's easier to style.

**Why it's wrong:** pretext is specifically designed for canvas rendering — it bypasses DOM layout reflow entirely. Mixing DOM and canvas layers also makes PNG export dramatically harder (requires `html2canvas` hacks that are brittle and slow).

**Do this instead:** Render everything on canvas. Use pretext's canvas rendering path. Export via `OffscreenCanvas.convertToBlob()`.

### Anti-Pattern 4: Exposing the OpenRouter API Key Client-Side

**What people do:** Put `NEXT_PUBLIC_OPENROUTER_API_KEY` in environment variables so the client component can call OpenRouter directly.

**Why it's wrong:** `NEXT_PUBLIC_` variables are embedded in the client bundle and visible to anyone who inspects the page source. OpenRouter actively scans GitHub for exposed keys.

**Do this instead:** Use a Next.js Route Handler (`app/api/generate-text/route.ts`) that reads `process.env.OPENROUTER_API_KEY` (no `NEXT_PUBLIC_` prefix) server-side.

---

## Scaling Considerations

This is a stateless client-side tool. "Scaling" primarily means handling canvas performance and avoiding main-thread jank.

| Scale | Architecture Adjustments |
|-------|--------------------------|
| MVP (single page, all on main thread) | Current architecture is sufficient. Pipeline runs fast enough on main thread for typical GPX files (< 10k points). |
| Slow devices or very large GPX files | Move `parseGpx` + `projectCoords` + `extractSilhouette` to a Web Worker. Pipeline functions are already pure — no React imports — so this is a straightforward refactor. |
| High export resolution demand | OffscreenCanvas in a Worker with `transferControlToOffscreen()` prevents export blocking the UI thread. |
| Many concurrent AI users | Add rate limiting in the Route Handler (`/api/generate-text`). OpenRouter itself handles LLM load. |

---

## Sources

- pretext GitHub: https://github.com/chenglou/pretext
- pretext DeepWiki (API docs): https://deepwiki.com/chenglou/pretext
- GPXParser.js: https://github.com/Luuka/gpx-parser
- gpxjs (modern TypeScript GPX parser): https://github.com/We-Gold/gpxjs
- concaveman (fast 2D concave hull): https://github.com/mapbox/concaveman
- polygon-offset (polyline stroke expansion): https://github.com/w8r/polygon-offset
- js-angusj-clipper (Clipper port for polygon offsetting): https://github.com/xaviergonz/js-angusj-clipper
- OffscreenCanvas MDN: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas
- Next.js Server and Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- OpenRouter authentication docs: https://openrouter.ai/docs/api/reference/authentication
- Scan-line polygon fill algorithm: https://www.tutorialspoint.com/computer_graphics/computer_graphics_scan_line_algorithm.htm

---
*Architecture research for: GPS typography web app (RunType)*
*Researched: 2026-03-29*
