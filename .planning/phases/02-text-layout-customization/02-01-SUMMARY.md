---
phase: 02-text-layout-customization
plan: "01"
subsystem: state
tags: [types, zustand, fonts, next-font, google-fonts]
dependency_graph:
  requires: []
  provides:
    - TextStyle type contract for downstream components
    - FONT_OPTIONS array with canvas-safe fontFamily values
    - Extended Zustand store with text/style slices
  affects:
    - src/app/layout.tsx (will import font objects for CSS variable application)
    - src/components/CustomizationPanel.tsx (will import FONT_OPTIONS for dropdown)
    - src/renderer/drawText.ts (will use fontFamily from store)
    - src/hooks/useTextLayout.ts (will use text, fontSize, fontFamily from store)
tech_stack:
  added:
    - next/font/google (5 fonts: Inter, Playfair Display, Oswald, Space Mono, Permanent Marker)
  patterns:
    - fontObject.style.fontFamily for canvas-usable next/font family name extraction
    - Zustand slice extension pattern (non-destructive append)
    - TDD with TypeScript compile-time type tests
key_files:
  created:
    - src/lib/fonts.ts
    - src/__tests__/types.test.ts
  modified:
    - src/state/types.ts
    - src/state/store.ts
decisions:
  - "FONT_OPTIONS values use fontObject.style.fontFamily not raw string names — ensures canvas measures correct glyph widths after next/font self-hosting"
  - "src/lib/fonts.ts is a shared module (not layout.tsx) so both server (layout.tsx className) and client (store default, dropdown) can import it"
  - "isTooNarrow added to store in this plan alongside other style slices — consumed by CustomizationPanel warning banner in Plan 03"
metrics:
  duration: "~8 minutes"
  completed: "2026-03-29"
  tasks: 3
  files: 4
requirements_satisfied:
  - CUST-01
  - CUST-02
  - CUST-03
---

# Phase 02 Plan 01: Types, Fonts, and Store Foundation Summary

**One-liner:** TextStyle type + 5 next/font/google fonts with canvas-safe FONT_OPTIONS + Zustand store extended with text/style/isTooNarrow slices, all with zero TypeScript errors.

## What Was Built

This plan establishes all type contracts and shared modules needed by Plans 02 and 03.

**src/state/types.ts** — `TextStyle` type appended:
- `text: string`, `fontSize: number`, `fontFamily: string`, `textColor: string`, `bgColor: string`
- All 7 original Phase 1 types unchanged

**src/lib/fonts.ts** — Shared fonts module:
- 5 `next/font/google` font objects exported: `interFont`, `playfairDisplayFont`, `oswaldFont`, `spaceMonoFont`, `permanentMarkerFont`
- `FontOption` type exported
- `FONT_OPTIONS` array exported with `{ label, value }` entries where `value = fontObject.style.fontFamily` (canvas-usable family name, not raw string)

**src/state/store.ts** — Zustand store extended with 6 new fields:
- `text` (string, default `''`)
- `fontSize` (number, default `20`)
- `fontFamily` (string, default `FONT_OPTIONS[0]!.value` — Inter's next/font name)
- `textColor` (string, default `'#ffffff'`)
- `bgColor` (string, default `'#1a1a2e'`)
- `isTooNarrow` (boolean, default `false`) — set by drawText, consumed by CustomizationPanel warning
- All 6 matching setters added

## Commits

| Hash | Message |
|------|---------|
| dac460f | test(02-01): add failing test for TextStyle type export |
| 1b0834f | feat(02-01): add TextStyle type to types.ts |
| 437a9db | feat(02-01): create src/lib/fonts.ts with FONT_OPTIONS |
| bf1e0d0 | feat(02-01): extend Zustand store with text/style slices |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — this plan is pure type/state infrastructure with no UI rendering or data flow. No stub values flow to any UI component at this point.

## Self-Check

- [x] `src/state/types.ts` exists and contains `export type TextStyle`
- [x] `src/lib/fonts.ts` exists and exports `FONT_OPTIONS` with 5 entries using `style.fontFamily`
- [x] `src/state/store.ts` has all 6 new fields and setters, FONT_OPTIONS import, all Phase 1 fields intact
- [x] `npx tsc --noEmit` exits 0
- [x] All commits exist in git log
