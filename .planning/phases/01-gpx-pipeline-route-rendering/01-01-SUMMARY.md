---
phase: 01-gpx-pipeline-route-rendering
plan: "01"
subsystem: pipeline
tags: [nextjs, typescript, gpxjs, zustand, canvas, douglas-peucker, offscreencanvas, vitest]

# Dependency graph
requires: []
provides:
  - "Next.js 16 project scaffold with App Router and src/ layout"
  - "src/state/types.ts with 7 shared pipeline types"
  - "src/state/store.ts with Zustand Phase 1 state slice (useAppStore)"
  - "src/pipeline/parseGpx.ts: GPX XML to ParsedGpx with segment boundary preservation"
  - "src/pipeline/projectCoords.ts: equirectangular projection with Y-flip and cosine correction"
  - "src/pipeline/simplifyPath.ts: Douglas-Peucker in pixel space (epsilon=0.5)"
  - "src/pipeline/extractSilhouette.ts: OffscreenCanvas pixel-scan to ScanlineSpan[]"
  - "src/renderer/drawRoute.ts: per-segment polyline rendering with moveTo gaps"
affects:
  - "01-02 (UI components importing from pipeline)"
  - "01-03 (pretext text layout consuming ScanlineSpan[])"

# Tech tracking
tech-stack:
  added:
    - "next@16.2.1"
    - "@we-gold/gpxjs@1.1.0"
    - "zustand@5.0.12"
    - "@chenglou/pretext@0.0.3"
    - "vitest@3.x (dev)"
    - "jsdom@27.x (dev)"
  patterns:
    - "Dual-parse GPX: @we-gold/gpxjs for stats, DOMParser for segment boundaries"
    - "Pure function pipeline in src/pipeline/ with no React imports"
    - "TDD with Vitest jsdom environment for browser-API-dependent code"
    - "Equirectangular projection with cosine(centerLat) correction and maxLat-lat Y-flip"
    - "OffscreenCanvas pixel-scan for silhouette extraction"

key-files:
  created:
    - "src/state/types.ts"
    - "src/state/store.ts"
    - "src/pipeline/parseGpx.ts"
    - "src/pipeline/projectCoords.ts"
    - "src/pipeline/simplifyPath.ts"
    - "src/pipeline/extractSilhouette.ts"
    - "src/renderer/drawRoute.ts"
    - "src/__tests__/pipeline.test.ts"
    - "vitest.config.ts"
  modified:
    - "package.json"

key-decisions:
  - "Used Vitest with jsdom environment to run browser-API tests (DOMParser, OffscreenCanvas)"
  - "Scaffolded in temp dir and rsynced to avoid create-next-app conflict detection"
  - "Installed vitest+jsdom as devDependencies to enable TDD for browser-context pipeline functions"

patterns-established:
  - "Pipeline pattern: src/pipeline/ files are pure functions with no React/client imports"
  - "Dual-parse pattern: always use both @we-gold/gpxjs (stats) and DOMParser (segments) in parseGpxFile"
  - "Y-flip formula: y = (maxLat - pt.lat) * scale + offsetY"

requirements-completed: [GPX-01, GPX-02, GPX-03, GPX-04, REND-01, REND-02, REND-03]

# Metrics
duration: 6min
completed: 2026-03-29
---

# Phase 01 Plan 01: GPX Pipeline and Pipeline Functions Summary

**Next.js 16 project with dual-parse GPX pipeline, equirectangular projection with Y-flip, Douglas-Peucker simplification, OffscreenCanvas pixel-scan silhouette extraction, and per-segment route renderer — all as pure TypeScript functions with no React coupling**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-03-29T23:20:09Z
- **Completed:** 2026-03-29T23:26:18Z
- **Tasks:** 3 (+ TDD RED/GREEN sub-phases)
- **Files modified:** 11

## Accomplishments

- Next.js 16 project scaffolded at `/Users/pili/pretext-exxperiment` with @we-gold/gpxjs@1.1.0, zustand@5.0.12, @chenglou/pretext@0.0.3 at exact pinned versions; Tailwind v4 CSS-first (no tailwind.config.js)
- All 7 shared TypeScript types in `src/state/types.ts` and Zustand store slice in `src/state/store.ts` with Phase 1 state shape
- Five pipeline/renderer modules implemented as pure functions with full test coverage (11 tests, all passing); TypeScript compilation exits 0

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold Next.js project and install dependencies** - `106423d` (feat)
2. **Task 2: Create shared types and Zustand store** - `505e72e` (feat)
3. **Task 3 RED: Add failing tests for pipeline functions** - `7db5a85` (test)
4. **Task 3 GREEN: Implement all pipeline pure functions** - `20c0606` (feat)

_TDD task: separate test (RED) and implementation (GREEN) commits_

## Files Created/Modified

- `src/state/types.ts` - 7 shared pipeline types (RawPoint, RawSegment, RunStats, ParsedGpx, CanvasPoint, ProjectedSegment, ScanlineSpan)
- `src/state/store.ts` - Zustand AppStore with Phase 1 slice, useAppStore export
- `src/pipeline/parseGpx.ts` - Dual-parse: @we-gold/gpxjs for stats, DOMParser for trkseg segment boundaries
- `src/pipeline/projectCoords.ts` - Equirectangular projection with cosine correction and Y-flip (maxLat - lat)
- `src/pipeline/simplifyPath.ts` - Douglas-Peucker algorithm with default epsilon=0.5 pixels
- `src/pipeline/extractSilhouette.ts` - OffscreenCanvas pixel-scan producing ScanlineSpan[] per row
- `src/renderer/drawRoute.ts` - Per-segment polylines with moveTo gaps, accepts both CanvasRenderingContext2D and OffscreenCanvasRenderingContext2D
- `src/__tests__/pipeline.test.ts` - 11 behavior tests covering all pipeline functions
- `vitest.config.ts` - Vitest config with jsdom environment for browser API tests
- `package.json` - Added domain libraries, vitest, jsdom devDependencies; test script

## Decisions Made

- **Vitest with jsdom environment:** `@we-gold/gpxjs`'s `parseGPX` calls `window.DOMParser` internally — Node.js test environment lacks this. Added `jsdom` as devDependency and configured Vitest with `environment: "jsdom"` to provide browser APIs in tests without a browser.
- **Scaffolded in temp dir:** `create-next-app` detects conflicting files and refuses to scaffold over an existing directory with `.planning/`. Scaffolded in `/tmp/next-scaffold2` with correct `--src-dir` flag, then rsynced files to project (excluding `.git` and `.planning`).
- **Exact version pinning for domain libraries:** Used `--save-exact` to pin @we-gold/gpxjs, zustand, and @chenglou/pretext without caret, matching the plan's requirement for exact versions.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Configured jsdom environment for browser-API test compatibility**
- **Found during:** Task 3 (pipeline tests)
- **Issue:** `@we-gold/gpxjs`'s `parseGPX` internally calls `window.DOMParser` which doesn't exist in Node.js. All parseGpxFile tests failed with "Provided parsing method failed" error.
- **Fix:** Installed `jsdom` and `@types/jsdom` as devDependencies; created `vitest.config.ts` with `environment: "jsdom"`.
- **Files modified:** `package.json`, `package-lock.json`, `vitest.config.ts`
- **Verification:** All 11 tests pass after fix.
- **Committed in:** `20c0606` (Task 3 GREEN commit)

**2. [Rule 3 - Blocking] Scaffolded in temp dir to bypass create-next-app conflict detection**
- **Found during:** Task 1 (scaffold)
- **Issue:** `create-next-app` refuses to scaffold in directory with existing files (`.planning/`, `CLAUDE.md`). First attempt also produced `app/` instead of `src/app/` due to missing `--src-dir` flag.
- **Fix:** Scaffolded in `/tmp/next-scaffold2` with `--src-dir` flag, then rsynced to project directory preserving `.planning/` and `CLAUDE.md`.
- **Files modified:** All scaffolded Next.js files
- **Verification:** `src/app/page.tsx` and `src/app/layout.tsx` confirmed present.
- **Committed in:** `106423d` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 bug fix, 1 blocking workaround)
**Impact on plan:** Both fixes necessary for test functionality and scaffolding. No scope creep. All plan acceptance criteria met.

## Issues Encountered

- `create-next-app@latest` conflict detection required temp-dir workaround (see deviation 2 above)
- `@we-gold/gpxjs` uses `window.DOMParser` internally — requires jsdom in test environment (see deviation 1 above)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All 5 pipeline modules are pure functions importable without React context
- `useAppStore` ready for Phase 2 UI components (`GpxUploader`, `CanvasView`)
- `ScanlineSpan[]` type and `extractScanlines` function ready for Phase 3 pretext layout
- No blockers for Plan 02 (UI components)

---
*Phase: 01-gpx-pipeline-route-rendering*
*Completed: 2026-03-29*
