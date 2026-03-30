# Roadmap: RunType

## Overview

RunType is built in three coarse phases that follow the strict pipeline dependency chain: first get GPS data onto canvas correctly, then make text flow inside the route shape in real-time, then add AI generation and export so users can share the result. Each phase delivers a complete, demonstrable capability that gates the next.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: GPX Pipeline + Route Rendering** - User uploads a GPX file and sees their route rendered correctly as a silhouette on canvas (completed 2026-03-29)
- [x] **Phase 2: Text Layout + Customization** - User types text that flows inside the route shape in real-time with basic style controls (completed 2026-03-30)
- [ ] **Phase 3: AI Generation + Export** - User generates AI text from run stats and downloads the result as a PNG

## Phase Details

### Phase 1: GPX Pipeline + Route Rendering
**Goal**: Users can upload a GPX file and see their running route rendered correctly as a filled silhouette on canvas
**Depends on**: Nothing (first phase)
**Requirements**: GPX-01, GPX-02, GPX-03, GPX-04, REND-01, REND-02, REND-03
**Success Criteria** (what must be TRUE):
  1. User can drag-and-drop or pick a GPX file and see their route appear on screen
  2. Invalid or non-GPX files show a clear error message instead of silently failing
  3. The rendered route silhouette has correct aspect ratio and no phantom lines from GPS pauses
  4. Run stats (distance, pace, elevation, date) are extracted from the file and visible in the UI
  5. The silhouette produces scanline width data suitable for variable-width text layout
**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md — Scaffold Next.js project + all pipeline pure functions (types, store, parseGpx, projectCoords, simplifyPath, extractSilhouette, drawRoute)
- [x] 01-02-PLAN.md — GPX upload UI: useGpxPipeline hook + GpxUploader component + app shell
- [x] 01-03-PLAN.md — Canvas rendering + run stats panel + final page layout + human verification

### Phase 2: Text Layout + Customization
**Goal**: Users can type text that flows inside their route shape in real-time, with controls for font size, color, and font choice
**Depends on**: Phase 1
**Requirements**: TEXT-01, TEXT-02, TEXT-03, TEXT-04, CUST-01, CUST-02, CUST-03
**Success Criteria** (what must be TRUE):
  1. User can type in a text area and see text reflow inside the route silhouette within ~150ms
  2. Text visibly fills the route shape using pretext's variable-width layout (not a simple rectangle)
  3. User can change text color, background color, font size, and font choice and see the canvas update
  4. Routes too narrow to hold readable text display a clear warning message
**Plans**: 3 plans

Plans:
- [x] 02-01-PLAN.md — Types + store extension + fonts module (TextStyle type, 6 store slices, FONT_OPTIONS with next/font objects)
- [x] 02-02-PLAN.md — Text engine: drawText.ts renderer (layoutNextLine loop) + useTextLayout.ts hook (debounced prepare)
- [x] 02-03-PLAN.md — UI integration: CustomizationPanel + CanvasView extension + ClientLayout sidebar layout + human verification

### Phase 3: AI Generation + Export
**Goal**: Users can generate AI-written text from their run stats and download a crisp PNG suitable for social sharing
**Depends on**: Phase 2
**Requirements**: AI-01, AI-02, AI-03, EXPO-01, EXPO-02, EXPO-03
**Success Criteria** (what must be TRUE):
  1. User can click "Generate with AI" and receive text based on their run's distance, pace, and elevation
  2. Generated text streams into the layout and fills the route shape just like manually typed text
  3. User can download a PNG at 2x resolution that matches what they see in the preview
  4. Downloaded PNG optionally includes run stat annotations (distance, pace, elevation) overlaid on the image
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. GPX Pipeline + Route Rendering | 3/3 | Complete   | 2026-03-29 |
| 2. Text Layout + Customization | 3/3 | Complete   | 2026-03-30 |
| 3. AI Generation + Export | 0/? | Not started | - |
