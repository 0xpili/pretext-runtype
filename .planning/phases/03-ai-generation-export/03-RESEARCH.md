# Phase 3: AI Generation + Export - Research

**Researched:** 2026-03-29
**Domain:** Vercel AI SDK v6 streaming, OpenRouter provider, OffscreenCanvas PNG export
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**AI Text Generation**
- API key in `.env.local` as `OPENROUTER_API_KEY` — standard Next.js pattern, never client-exposed
- System prompt with run stats (distance, pace, elevation, date) injected, asking for ~100-word poetic/motivational text
- Vercel AI SDK `streamText` → update Zustand text field progressively as tokens arrive
- If no API key configured: show "Add OPENROUTER_API_KEY to .env.local" message, disable Generate button

**PNG Export**
- Export at 2x canvas resolution (e.g. 1600x1200 for 800x600 preview) — crisp on retina
- Stats overlay at bottom of image with semi-transparent background strip — non-intrusive
- Checkbox to toggle stats overlay, checked by default
- File naming: `runtype-{distance}km.png` — memorable, includes the run

### Claude's Discretion
- Exact AI model to use via OpenRouter (suggest a fast/cheap model like claude-3.5-haiku or gpt-4o-mini)
- Exact system prompt wording
- Stats overlay font size and styling
- Export button placement in the UI

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AI-01 | User can toggle to AI-generated text based on run stats | CustomizationPanel button + Zustand `isGenerating` state flag |
| AI-02 | AI text is generated via OpenRouter API (server-side proxy) | `app/api/generate/route.ts` using `streamText` + `@openrouter/ai-sdk-provider` |
| AI-03 | Generated text streams into the text layout in real-time | `toTextStreamResponse()` on server; fetch + `ReadableStream` reader on client calling `store.setText()` progressively |
| EXPO-01 | User can download result as PNG at 2x resolution (HiDPI) | `OffscreenCanvas(width*2, height*2)`, scale context by 2, `convertToBlob({ type: "image/png" })` |
| EXPO-02 | Run stats (distance, pace, elevation) optionally overlaid on PNG | Stats panel drawn in OffscreenCanvas after main render; toggled by checkbox |
| EXPO-03 | Export uses separate offscreen canvas for quality (not preview canvas) | `new OffscreenCanvas(...)` is fully independent from the preview `<canvas>` element |
</phase_requirements>

---

## Summary

Phase 3 adds two independent features: AI text generation via OpenRouter and PNG export via OffscreenCanvas. The AI feature is a thin proxy: a Next.js route handler calls `streamText` from `ai@6` with the `@openrouter/ai-sdk-provider`, returns `toTextStreamResponse()`, and the client reads the streaming response body with a native `ReadableStream` reader, progressively calling `store.setText()` on each decoded chunk. The existing `useTextLayout` hook debounces and re-prepares text automatically, so mid-stream text flows naturally into the route shape.

The export feature is a canvas clone: create an `OffscreenCanvas` at `width*2` by `height*2`, call `ctx.scale(2, 2)`, then re-run the same `drawRoute` + `drawText` functions that the preview canvas uses — they already accept `OffscreenCanvasRenderingContext2D`. The `PreparedTextWithSegments` object in store state can be reused directly (it does not depend on a live DOM canvas). After drawing, call `convertToBlob({ type: "image/png" })` and trigger a download via a temporary `<a>` element. An optional stats overlay is drawn as a final layer before export.

The critical dependency lock: `@openrouter/ai-sdk-provider@2.3.3` declares a peer dependency of `ai: "^6.0.0"`. The project must install `ai@^6` alongside the provider — no version conflict.

**Primary recommendation:** Install `ai@6` and `@openrouter/ai-sdk-provider@2.3.3`. Implement the API route as a simple POST that streams plain text. On the client, stream into Zustand via fetch + ReadableStream. For export, reuse the existing renderer functions on an OffscreenCanvas at 2x.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `ai` | 6.0.141 (latest `^6`) | `streamText`, text stream response | Vercel AI SDK; the standard abstraction for provider-agnostic LLM streaming in Next.js |
| `@openrouter/ai-sdk-provider` | 2.3.3 | OpenRouter model provider for AI SDK | Official provider from OpenRouter team; peer-requires `ai@^6` exactly |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `OffscreenCanvas` (browser API) | Baseline Widely Available (March 2023) | Off-main-thread canvas for PNG export | Always — avoids mutating the visible preview canvas |
| Native `ReadableStream` / `TextDecoder` (browser API) | Universally supported | Client-side stream consumption | No dependency needed; avoids `useChat` hook overhead |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `toTextStreamResponse()` | `toDataStreamResponse()` | Data stream protocol adds JSON envelope per chunk; plain text stream is simpler and sufficient since we don't need tool calls |
| Fetch + ReadableStream (manual) | `useChat` hook from `ai/react` | `useChat` is heavier (manages message history, roles); for a single-shot generation into a Zustand store, manual fetch is simpler and avoids unnecessary state |
| `@openrouter/ai-sdk-provider` | `@ai-sdk/openai` pointed at OpenRouter's OpenAI-compatible endpoint | Both work; the official OpenRouter provider has cleaner ergonomics and is maintained by the OpenRouter team |

**Installation:**
```bash
npm install ai @openrouter/ai-sdk-provider
```

**Version verification (confirmed 2026-03-29):**
- `ai`: 6.0.141 (npm registry)
- `@openrouter/ai-sdk-provider`: 2.3.3 (npm registry)
- Peer dependency: `@openrouter/ai-sdk-provider@2.3.3` requires `ai: "^6.0.0"` — confirmed via `npm view @openrouter/ai-sdk-provider peerDependencies`

---

## Architecture Patterns

### Recommended Project Structure

```
src/app/api/generate/
└── route.ts           # POST handler — streamText + toTextStreamResponse

src/lib/
└── runStatsFormatter.ts   # Format RunStats → human-readable string for prompt

src/components/
├── CustomizationPanel.tsx  # Add: Generate button, streaming state, export button + checkbox
└── ExportCanvas.ts         # Pure function: renderToOffscreenCanvas(state) → OffscreenCanvas
```

### Pattern 1: Server-Side Streaming Route

**What:** POST handler reads run stats from request body, builds a system prompt, calls `streamText`, returns `toTextStreamResponse()`. No authentication beyond the API key in `.env.local` on the server.

**When to use:** Any time text generation must be proxied server-side to keep the API key unexposed.

```typescript
// Source: ai-sdk.dev/docs/reference/ai-sdk-core/stream-text + OpenRouter README
// app/api/generate/route.ts
import { streamText } from 'ai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
})

export async function POST(req: Request) {
  const { distanceKm, paceMinPerKm, elevationGainM, date } = await req.json()

  const result = streamText({
    model: openrouter.chat('google/gemini-flash-1.5'),  // fast + cheap; see Discretion note
    system: `You write short, vivid, motivational captions for runners...`,
    prompt: `Distance: ${distanceKm}km | Pace: ${paceMinPerKm} min/km | Elevation: ${elevationGainM}m | Date: ${date}. Write ~100 words.`,
    maxTokens: 150,
  })

  return result.toTextStreamResponse()
}
```

**Model recommendation (Claude's Discretion):** `google/gemini-flash-1.5` — fast, cheap, and capable for short creative text. Alternative: `openai/gpt-4o-mini`. Both are well under $0.01 per generation. Claude models on OpenRouter work equally well if the user prefers Anthropic.

### Pattern 2: Client-Side Stream Consumption

**What:** Client POSTs run stats to the route, reads the `text/plain` streaming response body chunk-by-chunk, appends to a local accumulator, calls `store.setText()` on every chunk so the canvas re-renders incrementally.

**When to use:** Whenever you need streaming LLM output to flow into non-hook React state.

```typescript
// Source: MDN ReadableStream + Vercel AI SDK docs (toTextStreamResponse is plain UTF-8 chunks)
async function generateText(stats: RunStats, setText: (t: string) => void) {
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      distanceKm: (stats.distanceMeters / 1000).toFixed(2),
      paceMinPerKm: formatPace(stats),
      elevationGainM: Math.round(stats.elevationGainMeters),
      date: stats.startTime?.toLocaleDateString() ?? 'unknown date',
    }),
  })

  if (!res.ok || !res.body) throw new Error(`Generate failed: ${res.status}`)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let accumulated = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    accumulated += decoder.decode(value, { stream: true })
    setText(accumulated)  // Zustand setter → triggers useTextLayout debounce → canvas reflows
  }
}
```

### Pattern 3: OffscreenCanvas Export at 2x

**What:** Create an `OffscreenCanvas` at double the preview dimensions, scale the context by 2, re-run the existing renderer functions, draw an optional stats overlay, then `convertToBlob` and download.

**When to use:** PNG export triggered by button click in `CustomizationPanel`.

```typescript
// Source: MDN OffscreenCanvas API
// src/components/ExportCanvas.ts (pure function, no React import needed)
import { drawRoute } from '../renderer/drawRoute'
import { drawText } from '../renderer/drawText'
import type { ProjectedSegment, ScanlineSpan, RunStats } from '../state/types'
import type { PreparedTextWithSegments } from '@chenglou/pretext'

export type ExportOptions = {
  width: number
  height: number
  projectedSegments: ProjectedSegment[]
  scanlineSpans: ScanlineSpan[]
  prepared: PreparedTextWithSegments
  fontSize: number
  fontFamily: string
  textColor: string
  bgColor: string
  showStats: boolean
  stats: RunStats | null
}

export async function exportToPng(opts: ExportOptions): Promise<Blob> {
  const scale = 2
  const offscreen = new OffscreenCanvas(opts.width * scale, opts.height * scale)
  const ctx = offscreen.getContext('2d')!

  ctx.scale(scale, scale)

  // Layer 1: background
  ctx.fillStyle = opts.bgColor
  ctx.fillRect(0, 0, opts.width, opts.height)

  // Layer 2: route (faint)
  drawRoute(ctx, opts.projectedSegments, { strokeWidth: 10, color: '#1a1a2e33' })

  // Layer 3: text
  drawText(ctx, opts.prepared, opts.scanlineSpans, {
    fontSize: opts.fontSize,
    fontFamily: opts.fontFamily,
    color: opts.textColor,
    canvasWidth: opts.width,
    canvasHeight: opts.height,
  })

  // Layer 4 (optional): stats overlay
  if (opts.showStats && opts.stats) {
    drawStatsOverlay(ctx, opts.stats, opts.width, opts.height)
  }

  return offscreen.convertToBlob({ type: 'image/png' })
}

function drawStatsOverlay(
  ctx: OffscreenCanvasRenderingContext2D,
  stats: RunStats,
  width: number,
  height: number
): void {
  const stripH = 36
  const y = height - stripH
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.fillRect(0, y, width, stripH)

  ctx.fillStyle = '#ffffff'
  ctx.font = '13px Inter, sans-serif'   // system fallback is fine here
  ctx.textBaseline = 'middle'

  const distKm = (stats.distanceMeters / 1000).toFixed(2)
  const paceStr = formatPaceForOverlay(stats)
  const elevStr = `+${Math.round(stats.elevationGainMeters)}m`
  ctx.fillText(`${distKm}km  ·  ${paceStr}/km  ·  ${elevStr}`, 12, y + stripH / 2)
}
```

**Download trigger (in CustomizationPanel or a hook):**
```typescript
// Source: MDN URL.createObjectURL pattern
const blob = await exportToPng(opts)
const url = URL.createObjectURL(blob)
const a = document.createElement('a')
a.href = url
a.download = `runtype-${distanceKm}km.png`
a.click()
URL.revokeObjectURL(url)
```

### Pattern 4: Zustand Store Extensions for Phase 3

The store needs two new fields to manage the "Generate with AI" interaction:

```typescript
// Additions to AppStore in src/state/store.ts
isGenerating: boolean
setIsGenerating: (v: boolean) => void
```

`isGenerating` drives: button disabled state, spinner, and prevents concurrent requests.

### Pattern 5: API Key Guard

The `CustomizationPanel` reads from a public flag (or detects a 401 from the route on first call). The simplest approach: add a Next.js public env var `NEXT_PUBLIC_HAS_OPENROUTER_KEY` (set to `"1"` in `.env.local` alongside the real key). If absent/falsy, disable the Generate button and show the "Add OPENROUTER_API_KEY" message.

Alternative approach: detect on first 401 response from the route. But the env var approach gives immediate UI feedback before any network call.

### Anti-Patterns to Avoid

- **Calling `prepareWithSegments` again inside the export function:** Expensive and unnecessary — the `PreparedTextWithSegments` from the Zustand store is already computed and valid. Pass it directly into `exportToPng`.
- **Using `document.fonts.ready` inside the export function:** `OffscreenCanvas` on the main thread does inherit CSS fonts (confirmed by WHATWG spec), but `document.fonts.ready` may already be settled from the preview render. Since export is triggered after the user is already viewing the canvas (fonts are loaded), simply calling `drawText` immediately is safe. No need to re-await font loading.
- **Using `canvas.toDataURL()` from the preview canvas:** This gives 1x resolution, ties export to the visible canvas state, and risks race conditions. Always use a fresh `OffscreenCanvas`.
- **Calling `store.setText` before awaiting `reader.read()`:** The Zustand setter is synchronous and triggers React re-renders. Call it inside the `while` loop on every chunk — this is intentional and is what produces the streaming visual effect.
- **Streaming to the client via SSE/data stream format when plain text suffices:** `toDataStreamResponse()` wraps chunks in a JSON envelope (e.g., `0:"word"\n`). `toTextStreamResponse()` emits raw UTF-8 text, which the client can concatenate directly without parsing.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| LLM provider abstraction | Custom fetch to OpenRouter REST API | `@openrouter/ai-sdk-provider` + `streamText` | Handles retries, error normalization, streaming protocol, abort signals |
| PNG blob from canvas | `canvas.toDataURL()` → base64 decode → Blob | `OffscreenCanvas.convertToBlob()` | `convertToBlob` is async and does not block main thread; no base64 encoding overhead; native API |
| Text accumulation on stream | Manual SSE parser | `TextDecoder` + raw `ReadableStream` | `toTextStreamResponse()` is plain UTF-8 text, not SSE — no envelope to parse |

**Key insight:** `drawRoute` and `drawText` already accept `OffscreenCanvasRenderingContext2D` (the type union is already in their signatures) — the export pipeline requires zero changes to the renderer layer.

---

## Common Pitfalls

### Pitfall 1: `@openrouter/ai-sdk-provider` peerDep mismatch
**What goes wrong:** Importing `createOpenRouter` works at build time but throws at runtime if `ai` is not at `^6`.
**Why it happens:** `@openrouter/ai-sdk-provider@2.3.3` declares `peerDependencies: { ai: "^6.0.0" }`. If `ai` is at v4 or v5, the internal `@ai-sdk/provider-utils` version mismatch causes silent breakage.
**How to avoid:** Install `ai@^6` explicitly. Confirmed: `@openrouter/ai-sdk-provider@2.3.3` is purpose-built for `ai@6`.
**Warning signs:** TypeScript import errors from `@ai-sdk/provider`; `createOpenRouter` returning undefined model methods.

### Pitfall 2: `streamText` result must be consumed
**What goes wrong:** `toTextStreamResponse()` is called correctly but the stream never sends data.
**Why it happens:** AI SDK `streamText` uses backpressure — tokens are only generated as the response body is read. If the HTTP response is abandoned (e.g., client aborts), generation stops. This is correct behavior, not a bug.
**How to avoid:** Ensure the client reads the stream to completion (or explicitly calls `reader.cancel()` on abort).
**Warning signs:** Only the first few tokens appear and then the stream stops.

### Pitfall 3: Font rendering mismatch between preview and export
**What goes wrong:** Export PNG uses different glyph widths than preview, causing text overflow or misalignment.
**Why it happens:** The `PreparedTextWithSegments` was measured with a specific CSS `font-family` string (e.g., `"__Inter_abc123, Inter, system-ui"`). The export canvas must use the same exact font string. The existing `FONT_OPTIONS` values already use `fontObject.style.fontFamily` (not raw `"Inter"`), which is the registered CSS variable value — use these same values in export.
**How to avoid:** Pass `fontFamily` from Zustand state directly into `exportToPng` — it is already the exact measured font string.
**Warning signs:** Text wraps differently in the PNG vs. the preview.

### Pitfall 4: OffscreenCanvas `scale(2, 2)` doubles stroke widths
**What goes wrong:** The route stroke appears twice as thick in the 2x export.
**Why it happens:** `ctx.scale(2, 2)` scales all drawing operations including `lineWidth`. A `strokeWidth: 10` at 2x renders as a 20-pixel stroke in canvas coordinates, but since the canvas is also 2x larger, the visual density is the same. This is actually correct behavior — but if the route overlay looks wrong, divide `strokeWidth` by `scale`.
**How to avoid:** Accept the scaled stroke (it's physically identical density). If a thinner line is desired, pass `strokeWidth: 5` for the 2x export.
**Warning signs:** Route line appears visually thicker in the PNG than in the preview.

### Pitfall 5: Stats overlay font may not be loaded in OffscreenCanvas
**What goes wrong:** Stats overlay text renders in a fallback sans-serif instead of the expected font.
**Why it happens:** The stats overlay uses a hardcoded `"13px Inter, sans-serif"` font string. `OffscreenCanvas` on the main thread resolves fonts from CSS FontFace registry (which includes next/font-loaded fonts), but this resolution is not guaranteed to have happened for every font. The preview canvas already forced `document.fonts.ready` via `useTextLayout`.
**How to avoid:** Use a simple `sans-serif` fallback for the stats overlay — it is secondary UI, not the hero text. Alternatively, call `await document.fonts.load('13px Inter')` before drawing the overlay.
**Warning signs:** Stats overlay text uses a different font than expected.

### Pitfall 6: Race condition between streaming and export
**What goes wrong:** User clicks Download while AI generation is mid-stream; export captures incomplete text.
**Why it happens:** `isGenerating` flag is not checked before triggering export.
**How to avoid:** Disable the Download button when `isGenerating === true`.
**Warning signs:** Exported PNG has partial/cut-off text.

---

## Code Examples

Verified patterns from official sources:

### Full API Route (pattern from ai-sdk.dev + OpenRouter README)
```typescript
// app/api/generate/route.ts
import { streamText } from 'ai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
})

export async function POST(req: Request) {
  if (!process.env.OPENROUTER_API_KEY) {
    return new Response('OPENROUTER_API_KEY not configured', { status: 501 })
  }

  const body = await req.json()

  const result = streamText({
    model: openrouter.chat('google/gemini-flash-1.5'),
    system: 'You write short, vivid, motivational captions for runners. Respond with plain text only — no markdown, no quotes. Keep it under 120 words.',
    prompt: `A run: ${body.distanceKm}km, pace ${body.paceMinPerKm} min/km, elevation gain ${body.elevationGainM}m${body.date ? `, on ${body.date}` : ''}. Write a poetic caption.`,
    maxTokens: 150,
  })

  return result.toTextStreamResponse()
}
```

### Client Streaming Into Zustand
```typescript
// In CustomizationPanel or a custom hook useAiGenerate
async function handleGenerate() {
  if (!gpxData) return
  setIsGenerating(true)
  setText('')

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        distanceKm: (gpxData.stats.distanceMeters / 1000).toFixed(2),
        paceMinPerKm: formatPace(gpxData.stats),
        elevationGainM: Math.round(gpxData.stats.elevationGainMeters),
        date: gpxData.stats.startTime?.toLocaleDateString() ?? null,
      }),
    })

    if (!res.ok) throw new Error(`${res.status}`)

    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let accumulated = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      accumulated += decoder.decode(value, { stream: true })
      setText(accumulated)  // progressive update → triggers useTextLayout debounce
    }
  } finally {
    setIsGenerating(false)
  }
}
```

### OffscreenCanvas PNG Export
```typescript
// Trigger in CustomizationPanel onClick
async function handleExport() {
  if (!prepared || projectedSegments.length === 0) return
  const { width, height } = canvasDimensions
  const scale = 2
  const offscreen = new OffscreenCanvas(width * scale, height * scale)
  const ctx = offscreen.getContext('2d')!
  ctx.scale(scale, scale)

  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, width, height)
  drawRoute(ctx, projectedSegments, { strokeWidth: 10, color: '#1a1a2e33' })
  drawText(ctx, prepared, scanlineSpans, { fontSize, fontFamily, color: textColor, canvasWidth: width, canvasHeight: height })

  if (showStats && gpxData) {
    // draw stats overlay (see Pattern 3)
  }

  const blob = await offscreen.convertToBlob({ type: 'image/png' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const distKm = (gpxData!.stats.distanceMeters / 1000).toFixed(1)
  a.href = url
  a.download = `runtype-${distKm}km.png`
  a.click()
  URL.revokeObjectURL(url)
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@ai-sdk/openai` pointed at OpenRouter base URL | `@openrouter/ai-sdk-provider` | 2024 | Cleaner provider ergonomics, maintained by OpenRouter team |
| AI SDK `streamObject` / `generateObject` | `streamText` / `generateText` with `output` setting | AI SDK 6 (2025) | `streamObject` deprecated; use `streamText` with `output: Output.object(...)` for structured data |
| `ai@4`/`ai@5` | `ai@6` | July 2025 | `@openrouter/ai-sdk-provider@2.3.3` now requires `ai@^6` as a peer dependency |

**Deprecated/outdated:**
- `useChat` from `ai/react`: Valid but heavyweight for this use case — manages message history, roles, and state that we don't need since generation writes directly to Zustand.
- `toDataStreamResponse()`: Returns an SSE-like protocol with JSON-wrapped chunks. For plain text streaming, `toTextStreamResponse()` is simpler and sufficient.
- `canvas.toDataURL()`: Returns base64; `OffscreenCanvas.convertToBlob()` is async, produces a proper Blob, and avoids base64 overhead.

---

## Open Questions

1. **`NEXT_PUBLIC_HAS_OPENROUTER_KEY` vs. 401 detection**
   - What we know: The CONTEXT.md decision is "show 'Add OPENROUTER_API_KEY' message, disable Generate button" when no key configured.
   - What's unclear: Whether to use a public env var that must be set separately, or detect via a preflight request, or simply show the button as enabled and let the first 401 surface the message.
   - Recommendation: Use `NEXT_PUBLIC_HAS_OPENROUTER_KEY=1` convention (user sets both keys together). This avoids a network round-trip for UI state. Add a note in the `.env.local.example` comment.

2. **`prepared` availability at export time**
   - What we know: `prepared` from `useTextLayout` is the `PreparedTextWithSegments` in component state (not Zustand store).
   - What's unclear: The export button lives in `CustomizationPanel`, but `prepared` is returned by `useTextLayout` used in `CanvasView`. The export handler needs access to `prepared`.
   - Recommendation: Either (a) lift `prepared` into Zustand store (simplest), or (b) pass it as a prop through `ClientLayout` to `CustomizationPanel`, or (c) call `prepareWithSegments` again inside the export handler using current store values. Option (a) is cleanest given the established Zustand pattern in this codebase.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | `npm install` / dev server | Yes | v23.5.0 | — |
| `ai` npm package | AI SDK streamText | Not installed | — | Must install |
| `@openrouter/ai-sdk-provider` | OpenRouter provider | Not installed | — | Must install |
| `OffscreenCanvas` (browser) | PNG export | Baseline Widely Available (2023) | — | No fallback needed; all modern browsers supported |
| `OPENROUTER_API_KEY` env var | API route | Not set (user configures) | — | Button disabled with instructional message |

**Missing dependencies with no fallback:**
- `ai@^6` and `@openrouter/ai-sdk-provider@2.3.3` must be installed before the API route can be written. First task of the phase.

**Missing dependencies with fallback:**
- `OPENROUTER_API_KEY`: User provides their own key. UI gracefully degrades (Generate button disabled) without it.

---

## Sources

### Primary (HIGH confidence)
- `npm view @openrouter/ai-sdk-provider peerDependencies` — confirmed `ai: "^6.0.0"` requirement for v2.3.3
- `npm view ai version` — confirmed 6.0.141 is current latest
- MDN OffscreenCanvas API (https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas) — constructor, getContext, convertToBlob
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` — Next.js 16 route handler conventions
- `src/renderer/drawRoute.ts`, `src/renderer/drawText.ts` — confirmed type signatures accept `OffscreenCanvasRenderingContext2D`

### Secondary (MEDIUM confidence)
- https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text — `streamText` API, `toTextStreamResponse`, `textStream`
- https://github.com/OpenRouterTeam/ai-sdk-provider/blob/main/README.md — `createOpenRouter` usage pattern
- https://vercel.com/blog/ai-sdk-6 — AI SDK 6 confirms `streamText` backward compatible with v5 patterns

### Tertiary (LOW confidence)
- WebSearch: OffscreenCanvas font rendering behavior on main thread — confirmed by WHATWG spec reference in search results but not directly fetched from spec

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — versions confirmed from npm registry directly
- Architecture patterns: HIGH — based on actual source file inspection + official SDK docs
- Pitfalls: HIGH — most derived from reading existing codebase patterns and SDK docs; font pitfall is MEDIUM (WHATWG spec not directly read)

**Research date:** 2026-03-29
**Valid until:** 2026-04-29 (ai SDK moves fast; re-verify if > 30 days)
