---
phase: 02-text-layout-customization
plan: "03"
subsystem: ui/integration
tags: [canvas, customization, sidebar, next-font, react, zustand, text-layout]
dependency_graph:
  requires:
    - 02-01 (FONT_OPTIONS, store slices, fonts.ts)
    - 02-02 (drawText renderer, useTextLayout hook)
  provides:
    - CustomizationPanel component with all 5 style controls
    - CanvasView three-layer render (bgColor fill, faint route, text on top)
    - Responsive sidebar layout in ClientLayout
    - Font CSS variables registered on html element
  affects:
    - src/app/layout.tsx (5 new font CSS variables applied to html)
    - src/components/CanvasView.tsx (drawText wired with setIsTooNarrow)
    - src/components/CustomizationPanel.tsx (new file)
    - src/components/ClientLayout.tsx (two-column responsive layout)
tech_stack:
  added: []
  patterns:
    - Three-layer canvas render: bgColor fill -> faint route silhouette -> text on top
    - next/dynamic with ssr:false for client-only CustomizationPanel
    - Primitive Zustand selectors (one field per selector) to avoid re-render churn
    - Responsive lg:flex-row layout: canvas left, sidebar right
key_files:
  created:
    - src/components/CustomizationPanel.tsx
  modified:
    - src/app/layout.tsx
    - src/components/CanvasView.tsx
    - src/components/ClientLayout.tsx
decisions:
  - "lg:flex-row breakpoint chosen for canvas+sidebar responsive layout — canvas takes flex-1 min-w-0, sidebar has min-w-[220px] from its own className"
  - "CustomizationPanel dynamically imported with ssr:false in ClientLayout — uses browser-only Zustand selectors"
  - "Faint route color #1a1a2e33 (10% alpha) keeps route visible as structural frame while text remains hero per CONTEXT.md"
  - "Canvas useEffect dependency array includes setIsTooNarrow — stable Zustand action reference, no extra renders"
metrics:
  duration: "~8 minutes"
  completed: "2026-03-30"
  tasks: 2
  files: 4
requirements_satisfied:
  - TEXT-01
  - TEXT-02
  - TEXT-03
  - TEXT-04
  - CUST-01
  - CUST-02
  - CUST-03
---

# Phase 02 Plan 03: UI Integration Summary

**One-liner:** Font CSS variables wired to html element, CustomizationPanel sidebar (textarea + 5 style controls + narrow-route warning), CanvasView three-layer render (bgColor fill, faint route silhouette, text on top), and responsive lg:flex-row layout.

## What Was Built

**src/app/layout.tsx** — Extended with 5 Google Font CSS variables:
- Imports `interFont`, `playfairDisplayFont`, `oswaldFont`, `spaceMonoFont`, `permanentMarkerFont` from `src/lib/fonts.ts`
- All 5 `.variable` classNames added to `<html>` element alongside existing Geist variables
- Required for next/font fonts to be accessible in the browser (CSS custom property pattern)

**src/components/CustomizationPanel.tsx** — New sidebar component:
- Amber warning banner when `isTooNarrow === true`: "Route too narrow — increase font size or try a different route"
- Textarea: 4 rows, `value=text`, `onChange=setText`, placeholder "Type your run story..."
- Font size range slider: min=12, max=48, shows `{fontSize}px` label
- Font family select: maps `FONT_OPTIONS` (5 entries) to `<option>` elements
- Text color picker: `type="color"`, value=textColor
- Background color picker: `type="color"`, value=bgColor
- All selectors use primitive one-field-per-selector pattern (Pitfall 6 prevention)
- Outer container: `flex flex-col gap-4 p-4 bg-white rounded-lg shadow-md min-w-[220px]`

**src/components/CanvasView.tsx** — Extended with three-layer render:
- Imports `useTextLayout` and `drawText`
- New selectors: `scanlineSpans`, `textColor`, `bgColor`, `fontSize`, `fontFamily`, `setIsTooNarrow`
- `const prepared = useTextLayout()` call
- useEffect now renders three layers:
  1. `ctx.fillRect` with `bgColor` (background fill)
  2. `drawRoute` with faint color `#1a1a2e33` (route silhouette as structural frame)
  3. `drawText` when `prepared !== null && scanlineSpans.length > 0`, calls `setIsTooNarrow(tooNarrow)`
- Dependency array: `[projectedSegments, scanlineSpans, prepared, textColor, bgColor, fontSize, fontFamily, canvasDimensions, setIsTooNarrow]`

**src/components/ClientLayout.tsx** — Responsive two-column layout:
- Dynamic import of `CustomizationPanel` with `ssr: false`
- `<div className="flex flex-col lg:flex-row gap-4 items-start">` wraps canvas and sidebar
- Canvas in `<div className="flex-1 min-w-0">`, sidebar as `<CustomizationPanel />`
- `max-w-5xl` (was `max-w-2xl`) to accommodate side-by-side layout

## Commits

| Hash | Message |
|------|---------|
| 5e83f16 | feat(02-03): add font variables to layout.tsx and create CustomizationPanel |
| b2d367d | feat(02-03): wire drawText into CanvasView and add sidebar layout in ClientLayout |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — all controls wire directly to Zustand store state which flows to canvas rendering. No placeholder data, hardcoded values, or unconnected props.

## Self-Check: PASSED

- [x] `src/app/layout.tsx` exists and contains `interFont.variable`
- [x] `src/components/CustomizationPanel.tsx` exists and exports `CustomizationPanel`
- [x] `src/components/CanvasView.tsx` contains `drawText` and `useTextLayout` imports
- [x] `src/components/ClientLayout.tsx` contains `CustomizationPanel` and `lg:flex-row`
- [x] `npx tsc --noEmit` exits 0
- [x] `npm run build` exits 0
- [x] Commit 5e83f16 exists
- [x] Commit b2d367d exists
