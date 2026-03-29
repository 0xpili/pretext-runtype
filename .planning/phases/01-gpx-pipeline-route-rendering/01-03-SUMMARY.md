---
phase: 01-gpx-pipeline-route-rendering
plan: "03"
subsystem: canvas-rendering-ui
tags: [nextjs, typescript, react, zustand, tailwind, canvas, rendering]

# Dependency graph
requires:
  - "01-01 (pipeline pure functions, drawRoute, useAppStore, shared types)"
  - "01-02 (useGpxPipeline hook, GpxUploader component, projectedSegments in Zustand)"
provides:
  - "src/components/CanvasView.tsx: Canvas element rendering route silhouette via drawRoute"
  - "src/components/RunStats.tsx: Run stats panel displaying distance, pace, elevation, date"
  - "src/components/ClientLayout.tsx: Client wrapper for ssr:false dynamic imports"
  - "src/app/page.tsx: Full page layout composing all components"
affects:
  - "Phase 2: scanlineSpans already in Zustand store, ready for text layout"

# Tech tracking
tech-stack:
  added:
    - "ClientLayout pattern: client component wrapping ssr:false dynamic imports (Next.js 16 requirement)"
  patterns:
    - "CanvasView: useRef + useEffect + drawRoute for canvas rendering"
    - "RunStats: destructure gpxData.stats, format with Intl.DateTimeFormat"
    - "ClientLayout: 'use client' wrapper to host ssr:false dynamic imports in Next.js 16+"

key-files:
  created:
    - "src/components/CanvasView.tsx"
    - "src/components/RunStats.tsx"
    - "src/components/ClientLayout.tsx"
  modified:
    - "src/app/page.tsx"

key-decisions:
  - "ClientLayout pattern required by Next.js 16: ssr:false dynamic imports must live inside a 'use client' component, not a Server Component"
  - "CanvasView shows placeholder div (same canvasDimensions) when gpxData is null, RunStats renders null — layout is naturally compact before upload"

# Metrics
duration: 1min
completed: 2026-03-29
---

# Phase 01 Plan 03: CanvasView, RunStats, and Page Layout Summary

**CanvasView renders route silhouette on HTMLCanvasElement via drawRoute (10px stroke, #1a1a2e), RunStats formats distance/pace/elevation/date from Zustand store, wired into full page layout via ClientLayout client wrapper**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-03-29T23:31:40Z
- **Completed:** 2026-03-29T23:32:45Z
- **Tasks:** 2 auto + 1 checkpoint (auto-approved)
- **Files modified:** 4

## Accomplishments

- `CanvasView.tsx`: reads `projectedSegments` and `canvasDimensions` from Zustand, calls `drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: "#1a1a2e" })` in useEffect, shows placeholder div when `gpxData === null`
- `RunStats.tsx`: reads `gpxData.stats` from Zustand, formats distance (X.XX km), pace (M:SS /km with zero-padded seconds), elevation (N m), date (via Intl.DateTimeFormat en-GB), returns null when no data
- `ClientLayout.tsx`: "use client" wrapper hosting all three dynamic imports with `ssr: false` — required by Next.js 16 which disallows `ssr: false` in Server Components
- `page.tsx`: clean Server Component mounting `<ClientLayout />` with RunType title and tagline
- TypeScript compilation clean, `npm run build` exits 0

## Task Commits

1. **Task 1: Build CanvasView and RunStats components** - `3cd8137` (feat)
2. **Task 2: Complete page layout and wire all components** - `a4f24cd` (feat)

## Files Created/Modified

- `src/components/CanvasView.tsx` — Canvas route renderer with useRef, useEffect, drawRoute
- `src/components/RunStats.tsx` — Stats panel with distance, pace, elevation, date formatting
- `src/components/ClientLayout.tsx` — Client component wrapping all three ssr:false dynamic imports
- `src/app/page.tsx` — Server Component composing ClientLayout with page title/tagline

## Decisions Made

- **ClientLayout pattern:** Next.js 16 enforces that `ssr: false` with `next/dynamic` must be used inside a `"use client"` component. The previous plan's `page.tsx` with a single dynamic import was silently broken too. Fix: introduce `ClientLayout.tsx` as a client wrapper.
- **CanvasView null state:** When `gpxData === null`, renders a placeholder div using the same `canvasDimensions` to maintain layout stability and guide the user.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Next.js 16 disallows `ssr: false` in Server Components**
- **Found during:** Task 2 (npm run build)
- **Issue:** Next.js 16 throws a build error when `next/dynamic` with `ssr: false` is used in a Server Component. The plan specified placing all three dynamic imports directly in `page.tsx` (a Server Component).
- **Fix:** Introduced `src/components/ClientLayout.tsx` as a `"use client"` component that hosts all three `ssr: false` dynamic imports. `page.tsx` imports `ClientLayout` and remains a pure Server Component.
- **Files modified:** `src/components/ClientLayout.tsx` (created), `src/app/page.tsx` (updated)
- **Commit:** `a4f24cd`

## Known Stubs

None — all data flows are wired: GPX upload → pipeline → Zustand store → CanvasView renders → RunStats displays. Phase 1 is fully complete end-to-end.

## Self-Check: PASSED

Files confirmed present:
- `src/components/CanvasView.tsx` — FOUND
- `src/components/RunStats.tsx` — FOUND
- `src/components/ClientLayout.tsx` — FOUND
- `src/app/page.tsx` — FOUND

Commits confirmed:
- `3cd8137` — FOUND (feat(01-03): build CanvasView and RunStats components)
- `a4f24cd` — FOUND (feat(01-03): complete page layout and wire all components)

All 6 plan verification checks pass:
1. tsc --noEmit exits 0
2. npm run build exits 0 with no errors
3. `drawRoute(ctx` found in CanvasView.tsx
4. `projectedSegments` found in CanvasView.tsx
5. `gpxData.stats` found in RunStats.tsx (via destructuring)
6. 3x `ssr: false` found in ClientLayout.tsx

---
*Phase: 01-gpx-pipeline-route-rendering*
*Completed: 2026-03-29*
