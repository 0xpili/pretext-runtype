---
phase: 01-gpx-pipeline-route-rendering
verified: 2026-03-29T20:36:00Z
status: human_needed
score: 14/14 must-haves verified
human_verification:
  - test: "Upload a real multi-segment GPX file and confirm route renders on canvas"
    expected: "Route silhouette appears on canvas as a thick dark stroke with correct geographic shape; loop routes appear as loops, not distorted ovals; GPS pause gaps produce visible breaks, not phantom diagonal lines"
    why_human: "CanvasView rendering is visual — correctness of projection geometry, Y-flip fidelity, and segment gap appearance cannot be verified programmatically without a browser"
  - test: "Confirm run stats appear below canvas after upload"
    expected: "Distance (e.g. '5.23 km'), pace (e.g. '5:42 /km'), elevation gain (e.g. '87 m'), and date (e.g. '29 Mar 2026') are visible below the canvas"
    why_human: "RunStats content is formatted via Intl.DateTimeFormat and runtime state — correctness of formatting and locale display requires human eyes"
  - test: "Upload a non-GPX file (e.g. a .txt or .jpg) and confirm error banner appears"
    expected: "A red error banner appears below the drop zone with message 'Please upload a .gpx file'; the × button dismisses it"
    why_human: "Error flow and dismissal interaction require a browser with drag-and-drop"
---

# Phase 01: GPX Pipeline and Route Rendering Verification Report

**Phase Goal:** Users can upload a GPX file and see their running route rendered correctly as a filled silhouette on canvas
**Verified:** 2026-03-29T20:36:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | All pipeline functions exist as pure TypeScript modules with no React imports | VERIFIED | `grep -rn "import React" src/pipeline/ src/renderer/` returns empty; no "use client" in any pipeline/renderer file |
| 2 | ParsedGpx type preserves segment boundaries as RawSegment[] arrays | VERIFIED | `types.ts` line 9-12: `ParsedGpx { segments: RawSegment[] ... }`; `parseGpx.ts` uses `querySelectorAll("trkseg")` to extract per-segment boundaries; 2-segment test confirms `segments.length === 2` |
| 3 | Zustand store holds gpxData, projectedSegments, scanlineSpans, and canvasDimensions | VERIFIED | `store.ts` lines 5-8 declare all four fields; initial values are null/[]/[]/`{width:800,height:600}` |
| 4 | parseGpxFile does dual-parse: @we-gold/gpxjs for stats, DOMParser for segments | VERIFIED | `parseGpx.ts` line 1: `import { parseGPX }` from `@we-gold/gpxjs`; line 20: `new DOMParser().parseFromString(...)`; both paths verified in file |
| 5 | projectSegments applies cosine(centerLat) X-correction and Y-flip (maxLat - lat) | VERIFIED | `projectCoords.ts` line 17: `Math.cos(centerLat * (Math.PI / 180))`; line 30: `y = (maxLat - pt.lat) * scale + offsetY` |
| 6 | simplifySegments applies Douglas-Peucker in pixel space with epsilon=0.5 | VERIFIED | `simplifyPath.ts` line 35: `export function simplifySegments(segments, epsilon = 0.5)`; `douglasPeucker` exported and wired internally |
| 7 | extractScanlines uses OffscreenCanvas pixel-scan to produce ScanlineSpan[] | VERIFIED | `extractSilhouette.ts` line 11: `new OffscreenCanvas(...)`; line 24: `data[(y * width + x) * 4 + 3]`; pixel-alpha scan loop confirmed |
| 8 | drawRoute renders per-segment polylines with moveTo at each segment start | VERIFIED | `drawRoute.ts` line 16: `ctx.moveTo(segment[0].x, segment[0].y)` called at each segment start; lineTo for subsequent points |
| 9 | User can drag-and-drop or file-pick a .gpx file | VERIFIED | `GpxUploader.tsx` has `onDragOver`, `onDragLeave`, `onDrop` handlers + hidden `<input type="file" accept=".gpx">` with Browse button trigger |
| 10 | Invalid files show an error banner | VERIFIED | `useGpxPipeline.ts` line 27-30: size guard; line 32-34: extension guard; `GpxUploader.tsx` lines 105-117: red banner rendered when `showError` |
| 11 | Pipeline hook orchestrates parse → project → simplify → silhouette on file change | VERIFIED | `useGpxPipeline.ts` lines 49-66: sequential calls to `parseGpxFile → projectSegments → simplifySegments → extractScanlines`; all Zustand setters called |
| 12 | CanvasView renders route silhouette on canvas using drawRoute | VERIFIED | `CanvasView.tsx` line 18: `drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: "#1a1a2e" })` inside `useEffect`; `canvasRef` wired to `<canvas>` element |
| 13 | Run stats are visible below the canvas | VERIFIED (code) | `RunStats.tsx` formats distance, pace (with zero-padded seconds), elevation, date; `gpxData.stats` destructured from store; visual rendering requires human |
| 14 | ScanlineSpan[] stored in Zustand, available for Phase 2 | VERIFIED | `useGpxPipeline.ts` line 66: `setScanlineSpans(spans)` called; `store.ts` exposes `scanlineSpans: ScanlineSpan[]` |

**Score:** 14/14 truths verified (3 additionally flagged for human visual confirmation)

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/state/types.ts` | 7 shared pipeline types | VERIFIED | Exports: RawPoint, RawSegment, RunStats, ParsedGpx, CanvasPoint, ProjectedSegment, ScanlineSpan — all present (16 lines, non-stub) |
| `src/state/store.ts` | Zustand AppStore with Phase 1 slice | VERIFIED | Exports `useAppStore`; all 4 state fields + 4 setters present; initial `canvasDimensions: { width: 800, height: 600 }` |
| `src/pipeline/parseGpx.ts` | GPX XML to ParsedGpx | VERIFIED | Exports `parseGpxFile`; dual-parse pattern confirmed; 35 lines, substantive implementation |
| `src/pipeline/projectCoords.ts` | RawSegments to ProjectedSegments | VERIFIED | Exports `projectSegments`; cosine correction + Y-flip formula present; 33 lines |
| `src/pipeline/simplifyPath.ts` | Douglas-Peucker simplification | VERIFIED | Exports `douglasPeucker` and `simplifySegments`; full recursive DP algorithm; 37 lines |
| `src/pipeline/extractSilhouette.ts` | ScanlineSpan[] via offscreen pixel-scan | VERIFIED | Exports `extractScanlines`; OffscreenCanvas + pixel-alpha scan loop; 36 lines |
| `src/renderer/drawRoute.ts` | Per-segment polyline renderer | VERIFIED | Exports `drawRoute`; moveTo/lineTo per-segment loop; accepts both ctx types; 23 lines |
| `src/hooks/useGpxPipeline.ts` | Pipeline orchestration hook | VERIFIED | Exports `useGpxPipeline`; full pipeline wired; file guards present; 80 lines |
| `src/components/GpxUploader.tsx` | Drag-and-drop upload component | VERIFIED | onDragOver, onDrop, accept=".gpx", error banner, dismiss pattern; 120 lines |
| `src/components/CanvasView.tsx` | Canvas route renderer | VERIFIED | useRef, useEffect, drawRoute call, projectedSegments from store; 40 lines |
| `src/components/RunStats.tsx` | Run stats panel | VERIFIED | distance, pace (padStart zero-pad), elevation, date via Intl.DateTimeFormat; 53 lines |
| `src/components/ClientLayout.tsx` | ssr:false wrapper for client components | VERIFIED | "use client"; 3x ssr:false dynamic imports for GpxUploader, CanvasView, RunStats |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `extractSilhouette.ts` | `drawRoute.ts` | `drawRoute(ctx, ...)` call | WIRED | Line 13: `drawRoute(ctx, segments, { strokeWidth, color: "#000000" })` |
| `parseGpx.ts` | `@we-gold/gpxjs` | `parseGPX(xmlString)` | WIRED | Line 1 import + line 6: `const [parsed, error] = parseGPX(xmlString)` |
| `parseGpx.ts` | DOMParser | `new DOMParser()` | WIRED | Line 20: `new DOMParser().parseFromString(xmlString, "text/xml")` |
| `GpxUploader.tsx` | `useGpxPipeline.ts` | `processFile(file)` call | WIRED | Lines 28, 35: two call sites (drop + input change) |
| `useGpxPipeline.ts` | `parseGpx.ts` | `parseGpxFile(xml)` | WIRED | Line 49: inside FileReader.onload try block |
| `useGpxPipeline.ts` | `store.ts` | `setGpxData/setProjectedSegments/setScanlineSpans` | WIRED | Lines 50, 58, 66: all three setters called sequentially after pipeline stages |
| `CanvasView.tsx` | `drawRoute.ts` | `drawRoute(ctx, ...)` in useEffect | WIRED | Line 18: `drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: "#1a1a2e" })` |
| `CanvasView.tsx` | `store.ts` | `projectedSegments` selector | WIRED | Line 9: `useAppStore((s) => s.projectedSegments)` read and passed to drawRoute |
| `RunStats.tsx` | `store.ts` | `gpxData.stats` selector | WIRED | Lines 6, 10-11: `useAppStore((s) => s.gpxData)` then destructure `gpxData.stats` |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| `CanvasView.tsx` | `projectedSegments` | `useAppStore` → set by `useGpxPipeline` via `setProjectedSegments(simplified)` after `projectSegments + simplifySegments` calls | Yes — pipeline computes from real GPS coords | FLOWING |
| `RunStats.tsx` | `gpxData.stats` | `useAppStore` → set by `useGpxPipeline` via `setGpxData(parsed)` after `parseGpxFile(xml)` | Yes — stats extracted from real GPX by @we-gold/gpxjs | FLOWING |
| `GpxUploader.tsx` | `error`, `isLoading` | `useGpxPipeline` hook local state | Yes — set from actual FileReader events and pipeline errors | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| TypeScript compiles without errors | `npx tsc --noEmit` | Exit 0, no output | PASS |
| All pipeline tests pass | `npm test` | 11/11 tests pass in 19ms | PASS |
| Next.js production build succeeds | `npm run build` | Exit 0, static pages generated, no SSR errors | PASS |
| No React imports in pipeline/renderer | `grep -rn "import React" src/pipeline/ src/renderer/` | No matches | PASS |
| No "use client" in pipeline/renderer | `grep -rn "use client" src/pipeline/ src/renderer/` | No matches | PASS |
| All 12 required source files exist | Node fs.existsSync checks | 12/12 EXIST | PASS |
| Route renders in browser with correct geometry | Manual browser test with real GPX | Not yet verified | SKIP (human needed) |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| GPX-01 | 01-02 | User can upload GPX via drag-and-drop or file picker | SATISFIED | `GpxUploader.tsx`: onDrop, onDragOver, `<input accept=".gpx">`, Browse button |
| GPX-02 | 01-02 | System validates GPX format and shows clear error on invalid files | SATISFIED | `useGpxPipeline.ts`: size guard, extension guard, parseGpxFile error catch; `GpxUploader.tsx`: red error banner with dismiss |
| GPX-03 | 01-01, 01-02 | System parses GPS coordinates, handling track segment gaps correctly | SATISFIED | `parseGpx.ts`: `querySelectorAll("trkseg")` preserves segment boundaries; `drawRoute.ts`: `moveTo` at each segment start creates visual gaps |
| GPX-04 | 01-01, 01-02 | System extracts run stats from GPX (distance, pace, elevation, date) | SATISFIED | `parseGpx.ts`: extracts `distanceMeters`, `elevationGainMeters`, `movingDurationSecs`, `startTime`; `RunStats.tsx`: formats and displays all four |
| REND-01 | 01-01, 01-03 | GPS coordinates projected to 2D canvas with correct aspect ratio | SATISFIED | `projectCoords.ts`: equirectangular projection with `cosLat` correction + `Math.min(canvasWidth/lonRange, canvasHeight/latRange)` aspect-preserving scale |
| REND-02 | 01-03 | Route silhouette/outline computed and rendered visibly on canvas | SATISFIED (code) | `CanvasView.tsx`: `drawRoute` called in useEffect with 10px stroke; visual confirmation pending human test |
| REND-03 | 01-01, 01-03 | Silhouette produces per-line variable widths for pretext layout | SATISFIED | `extractSilhouette.ts`: produces `ScanlineSpan[]` with `xLeft`/`xRight` per row; `useGpxPipeline.ts`: `setScanlineSpans(spans)` stores to Zustand for Phase 2 consumption |

No orphaned requirements — all 7 Phase 1 requirements (GPX-01 through GPX-04, REND-01 through REND-03) appear in plan frontmatters. REQUIREMENTS.md traceability table marks all 7 as Phase 1 / Complete.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None | — | — | — | — |

No TODO/FIXME comments, placeholder text, empty implementations, or hardcoded empty data found across all source files. `return null` in `RunStats.tsx` (line 8) is intentional guard, not a stub — component renders nothing when `gpxData` is not yet loaded.

---

### Human Verification Required

#### 1. Route renders correctly in browser

**Test:** Run `npm run dev`, open http://localhost:3000, drag a real GPX file (ideally a loop run with GPS pause gaps) onto the drop zone.

**Expected:** Route appears as a thick dark silhouette stroke on canvas. Loop routes appear as closed loops, not distorted ovals or mirrored shapes. If the route has GPS pauses, no phantom diagonal lines cross between segment endpoints.

**Why human:** Projection geometry correctness (aspect ratio, Y-flip, cosine correction) cannot be verified from code alone — a subtle off-by-one in the formula would produce a visually wrong route that TypeScript cannot catch.

#### 2. Run stats are correctly formatted after upload

**Test:** After uploading a GPX file, read the stats panel below the canvas.

**Expected:** Distance shown as decimal km (e.g. "5.23 km"), pace in "M:SS /km" format (e.g. "5:42 /km" with zero-padded seconds), elevation as rounded meters (e.g. "87 m"), date in "29 Mar 2026" format (en-GB locale).

**Why human:** `Intl.DateTimeFormat` locale output and pace zero-padding correctness are runtime-dependent; confirming the formatted values match expectations requires a browser run.

#### 3. Error banner appears and is dismissible

**Test:** Drop a `.txt` or `.jpg` file onto the upload zone. Then click the × button on the error banner. Then upload a valid GPX file.

**Expected:** (1) Red error banner appears with message "Please upload a .gpx file". (2) × click makes banner disappear. (3) Uploading a valid GPX after dismissal shows no stale error.

**Why human:** The `dismissedError` local-state pattern and drag-and-drop interaction cannot be exercised without a browser.

---

### Gaps Summary

No gaps. All 14 must-have truths verified. All 12 required artifacts exist, are substantive (non-stub), wired, and have confirmed data-flow. All 9 key links are wired. All 7 requirement IDs are satisfied with code evidence. TypeScript compiles clean, 11/11 tests pass, production build exits 0.

The only outstanding items are visual/interactive behaviors that require a browser run to confirm — this is expected for a UI phase and does not block the assessment of code correctness.

---

_Verified: 2026-03-29T20:36:00Z_
_Verifier: Claude (gsd-verifier)_
