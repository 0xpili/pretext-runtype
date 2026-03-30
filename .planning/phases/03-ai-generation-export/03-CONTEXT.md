# Phase 3: AI Generation + Export - Context

**Gathered:** 2026-03-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can generate AI-written text from their run stats and download a crisp PNG suitable for social sharing. This phase adds an OpenRouter API route for AI text generation, streaming into the existing text layout, and a PNG export pipeline using OffscreenCanvas at 2x resolution with optional stats overlay.

</domain>

<decisions>
## Implementation Decisions

### AI Text Generation
- API key in `.env.local` as `OPENROUTER_API_KEY` — standard Next.js pattern, never client-exposed
- System prompt with run stats (distance, pace, elevation, date) injected, asking for ~100-word poetic/motivational text
- Vercel AI SDK `streamText` → update Zustand text field progressively as tokens arrive
- If no API key configured: show "Add OPENROUTER_API_KEY to .env.local" message, disable Generate button

### PNG Export
- Export at 2x canvas resolution (e.g. 1600x1200 for 800x600 preview) — crisp on retina
- Stats overlay at bottom of image with semi-transparent background strip — non-intrusive
- Checkbox to toggle stats overlay, checked by default
- File naming: `runtype-{distance}km.png` — memorable, includes the run

### Claude's Discretion
- Exact AI model to use via OpenRouter (suggest a fast/cheap model like claude-3.5-haiku or gpt-4o-mini)
- Exact system prompt wording
- Stats overlay font size and styling
- Export button placement in the UI

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/state/store.ts` — Zustand store with setText setter (AI streaming writes here)
- `src/state/types.ts` — RunStats type with distance, pace, elevation, date
- `src/renderer/drawRoute.ts` — Canvas route drawing
- `src/renderer/drawText.ts` — Canvas text rendering with layoutNextLine
- `src/hooks/useTextLayout.ts` — Debounced prepare hook
- `src/components/CanvasView.tsx` — Canvas component (render pipeline to replicate for export)
- `src/components/CustomizationPanel.tsx` — Sidebar controls (add AI + export buttons here)

### Established Patterns
- "use client" on browser-touching components
- Zustand selectors for reactive state
- next/dynamic with ssr: false via ClientLayout
- Pure functions in src/pipeline/ and src/renderer/

### Integration Points
- New Next.js API route at app/api/generate/route.ts for OpenRouter proxy
- CustomizationPanel gets "Generate with AI" button and "Download PNG" button
- AI streaming updates store.setText() → triggers reflow via existing useTextLayout
- Export reuses drawRoute + drawText on an OffscreenCanvas

</code_context>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>
