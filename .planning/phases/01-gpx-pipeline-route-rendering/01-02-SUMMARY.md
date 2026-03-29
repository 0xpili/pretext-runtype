---
phase: 01-gpx-pipeline-route-rendering
plan: "02"
subsystem: ui-pipeline-hook
tags: [nextjs, typescript, react, zustand, tailwind, drag-and-drop, file-api]

# Dependency graph
requires:
  - "01-01 (pipeline pure functions, useAppStore, shared types)"
provides:
  - "src/hooks/useGpxPipeline.ts: React hook orchestrating full parse->project->simplify->scanlines pipeline"
  - "src/components/GpxUploader.tsx: Drag-and-drop GPX file upload with dismissible error banner"
  - "src/app/page.tsx: App shell with GpxUploader mounted via next/dynamic ssr:false"
  - "src/app/layout.tsx: Updated metadata (title: RunType)"
affects:
  - "01-03 (CanvasView will consume projectedSegments and scanlineSpans from Zustand store)"

# Tech tracking
tech-stack:
  added:
    - "next/dynamic with ssr:false pattern for canvas-safe client components"
  patterns:
    - "useGpxPipeline hook: file guard -> FileReader -> full pipeline -> Zustand setters"
    - "Dismissible error banner with local dismissedError state tracking"
    - "Dynamic import with ssr:false for all components using browser-only APIs"

key-files:
  created:
    - "src/hooks/useGpxPipeline.ts"
    - "src/components/GpxUploader.tsx"
  modified:
    - "src/app/page.tsx"
    - "src/app/layout.tsx"

key-decisions:
  - "GpxUploader reads error from hook but tracks dismissedError locally — avoids needing to expose a clearError setter on the hook"
  - "page.tsx uses next/dynamic with ssr:false because useGpxPipeline calls FileReader and OffscreenCanvas (browser-only APIs)"

# Metrics
duration: 2min
completed: 2026-03-29
---

# Phase 01 Plan 02: GPX Upload UI and Pipeline Orchestration Hook Summary

**useGpxPipeline hook orchestrating full parse->project->simplify->scanlines pipeline with GpxUploader drag-and-drop component, dismissible error banner, and canvas-safe dynamic import in app shell**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-03-29T23:28:23Z
- **Completed:** 2026-03-29T23:29:58Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- `useGpxPipeline` hook wires the full pipeline: file size guard (10 MB), extension guard (.gpx), FileReader, parse -> project -> simplify -> scanlines, all Zustand setters called, error/isLoading state returned
- `GpxUploader` component: drag-and-drop zone with onDragOver/onDrop/onDragLeave, file picker with hidden input + Browse button, dismissible inline error banner (local dismissedError pattern), Parsing... loading indicator
- `page.tsx` replaced with clean app shell: GpxUploader mounted via `next/dynamic` with `ssr: false` for canvas safety; RunType title and tagline
- `layout.tsx` metadata updated to "RunType" / "Turn your running route into typographic art"
- TypeScript compilation clean (tsc --noEmit exits 0)

## Task Commits

Each task was committed atomically:

1. **Task 1: Build useGpxPipeline hook** - `d9ab78f` (feat)
2. **Task 2: Build GpxUploader component and wire app shell** - `00968fb` (feat)

## Files Created/Modified

- `src/hooks/useGpxPipeline.ts` - Full pipeline orchestration hook with file guards, FileReader, all pipeline stages, Zustand setters
- `src/components/GpxUploader.tsx` - Drag-and-drop + file picker with dismissible error banner and loading state
- `src/app/page.tsx` - App shell with dynamic GpxUploader import (ssr: false)
- `src/app/layout.tsx` - Metadata title/description updated to RunType

## Decisions Made

- **Dismissible error uses local state pattern:** `error` comes from the hook read-only; `dismissedError` is a local `useState` that tracks the last error the user dismissed. Banner shows only when `error !== null && error !== dismissedError`. This avoids needing a `clearError` setter on the hook.
- **ssr: false via next/dynamic:** `useGpxPipeline` calls `FileReader` (browser API) and the pipeline calls `OffscreenCanvas` — both unavailable in Node.js SSR. Dynamic import with `ssr: false` is the correct Next.js pattern.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None — all data flows are wired: file drop/pick -> processFile -> Zustand store. Canvas rendering is in Plan 03 (CanvasView).

## Self-Check: PASSED

Files confirmed present:
- `src/hooks/useGpxPipeline.ts` - FOUND
- `src/components/GpxUploader.tsx` - FOUND
- `src/app/page.tsx` - FOUND (contains GpxUploader and ssr: false)
- `src/app/layout.tsx` - FOUND (contains "RunType")

Commits confirmed:
- `d9ab78f` - FOUND (feat(01-02): build useGpxPipeline hook)
- `00968fb` - FOUND (feat(01-02): build GpxUploader component and wire app shell)

All 6 plan verification checks pass:
1. tsc --noEmit exits 0
2. useGpxPipeline referenced in GpxUploader.tsx
3. processFile defined in useGpxPipeline.ts
4. setScanlineSpans called in useGpxPipeline.ts
5. ssr: false in page.tsx
6. "use client" in both GpxUploader.tsx and useGpxPipeline.ts

---
*Phase: 01-gpx-pipeline-route-rendering*
*Completed: 2026-03-29*
