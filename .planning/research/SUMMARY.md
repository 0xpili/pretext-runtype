# Project Research Summary

**Project:** RunType — GPS Route Typography Art Generator
**Domain:** Client-side GPS visualization + typographic art tool (GPX parsing, coordinate projection, canvas text layout, AI text generation, PNG export)
**Researched:** 2026-03-29
**Confidence:** MEDIUM-HIGH

## Executive Summary

RunType is a stateless, client-side web app that takes a user's GPX running file, projects it into a visible route silhouette, and fills that silhouette with text — either user-written or AI-generated from the run's stats. The core technical premise depends entirely on `@chenglou/pretext`, a zero-dependency canvas text layout library that uses a `layoutNextLine(cursor, maxWidth)` iterator to flow text at variable widths per line — exactly the API needed to fill an irregular shape like a GPS route. No competitor currently combines GPX-aware route silhouette generation with flowing prose text layout, making this a genuinely novel product at the intersection of running culture and typographic art.

The recommended build approach is Next.js 16 (App Router, TypeScript, Tailwind v4) with a client-side processing pipeline: `@we-gold/gpxjs` for GPX parsing, Web Mercator projection math for coordinate normalization, a pixel-scan approach for silhouette extraction, pretext for text layout, and native Canvas API for rendering and PNG export. An AI text generation feature (OpenRouter via Vercel AI SDK 6) is a core v1 differentiator — the key design constraint is that the OpenRouter API key must live server-side in a Next.js Route Handler, never in the client bundle. The entire pipeline — parse, project, silhouette, layout, render — runs in the browser with no backend except the AI proxy route.

The primary risks are concentrated in Phase 2 (silhouette extraction and text layout): the silhouette must be computed via pixel scanning of a thick-stroked offscreen canvas, not from a geometric polygon offset (which fails at self-intersections); fonts must be explicitly awaited via the CSS Font Loading API before any pretext call; and real-time reflow must be debounced from the start to avoid main-thread blocking. An additional Phase 1 risk is the cluster of GPX coordinate correctness pitfalls — Y-axis inversion, track segment gaps, Mercator aspect ratio correction, and namespace-aware XML parsing — all of which are 1–5 line fixes but must be addressed before silhouette work begins or they cause cascading refactors.

## Key Findings

### Recommended Stack

The project is a lean client-side tool with a single server concern (API key proxy). The stack is intentionally minimal: Next.js 16 handles the full-stack surface (UI, API route, deployment), Zustand 5 manages shared client state across the pipeline, and Tailwind v4 handles styling. No database, no auth, no mapping library, no canvas abstraction layer — all of these are explicitly out of scope and would add weight without benefit.

The critical version constraints are: Next.js 16 requires Node 20.9+; `@chenglou/pretext` is pre-1.0 and must be pinned to `0.0.3`; AI SDK v6 should be verified for compatibility with `@openrouter/ai-sdk-provider` v2.3.3. The most important "do not use" ruling is full mapping libraries (Leaflet, MapLibre, Mapbox) — coordinate projection for a single GPS route is ~15 lines of Web Mercator math and zero dependencies.

**Core technologies:**
- `@chenglou/pretext 0.0.3`: variable-width canvas text layout — the project's entire raison d'etre, pin exact version
- `Next.js 16 / React 19.2`: app framework with App Router, API routes for server-side AI proxy, Turbopack by default
- `@we-gold/gpxjs 1.1.0`: GPX parsing — only modern TypeScript-native GPX parser; replaces unmaintained `gpxparser`
- `ai (Vercel AI SDK) 6.x + @openrouter/ai-sdk-provider 2.3.3`: LLM abstraction, non-streaming `generateText()` for AI route
- `zustand 5.0.12`: client-side state — manages GPX data, silhouette, text, layout lines, and style options across components
- `tailwindcss 4.x`: CSS-first styling, no config file, 3-10x faster builds vs v3
- Native `Canvas API` + `OffscreenCanvas`: rendering and PNG export — no abstraction layer needed

### Expected Features

RunType occupies an uncontested niche: existing GPS art tools (Map Medal, TrackStar, printmaps) put static labels over routes; word cloud tools (WordArt, Wordificator) fill shapes with word scatter, not prose. RunType's flowing paragraph text inside a GPS silhouette is genuinely novel. The MVP must deliver the "magic moment" (text flows into my run shape) within the first session.

**Must have (table stakes):**
- GPX file upload with parse error feedback — without it nothing works
- Route rendered as visible silhouette on canvas — the visual hook that makes users stay
- Custom text flows inside route shape in real-time — the core magic moment
- AI-generated text from run stats (distance, pace, elevation) — the primary differentiator
- Basic color controls (background + text color) — every comparable tool has this
- PNG download at 2x resolution — the reason users came; non-negotiable
- Font size control — text too small or too large breaks the visual
- Error feedback on bad file upload — silent failure is confusing

**Should have (competitive):**
- Font selection (3–5 curated presets) — adds personality; add after core loop is stable
- Route stat annotations in PNG (distance, time, pace) — commemorative feel runners respond to
- AI tone selector (motivational / reflective / funny) — low cost, adds replayability
- Mobile-responsive UI polish — runners browse on phones post-run; add after desktop is stable
- High-res export (2x/3x multiplier) — explicit control beyond the default 2x

**Defer (v2+):**
- Strava OAuth — massive complexity for marginal gain; GPX export from Strava takes 15 seconds
- User accounts / saved designs — validate that users return before building save infrastructure
- Animated video/GIF export — needs viral evidence to justify FFmpeg complexity
- Multi-route collage / heatmap — different product vision; defer indefinitely

### Architecture Approach

The architecture is a linear client-side processing pipeline with four pure-function stages stored in a single Zustand state store: GPX parse → coordinate projection → silhouette extraction → pretext layout. Components are "dumb" — they dispatch actions and read state; they never call pipeline functions directly. Custom hooks (`useGpxPipeline`, `useTextLayout`) orchestrate side effects and watch state changes. The canvas renderer is imperative and isolated in a `renderer/` module; the same `drawRoute` and `drawText` functions target both the visible preview canvas and an OffscreenCanvas for high-resolution export. The only server-side code is the OpenRouter proxy Route Handler at `app/api/generate-text/route.ts`.

**Major components:**
1. **pipeline/** (`parseGpx`, `projectCoords`, `extractSilhouette`, `layoutText`) — pure functions, no React imports, independently testable, extractable to Web Worker if needed
2. **renderer/** (`drawRoute`, `drawText`, `exportPng`) — imperative canvas code isolated from React; accepts `ctx` argument so it targets both preview and OffscreenCanvas
3. **state/** (`appReducer`, `types`) — single source of truth; all pipeline outputs live here; components never hold pipeline data locally
4. **hooks/** (`useGpxPipeline`, `useTextLayout`) — watch state, call pipeline, dispatch results; keep components dumb
5. **app/api/generate-text/route.ts** — server-side only; reads `OPENROUTER_API_KEY` from env, proxies to OpenRouter, returns generated text to client

### Critical Pitfalls

1. **Latitude Y-axis inversion** — Canvas Y increases downward; latitude increases upward. Fix in Phase 1 with `y = (maxLat - lat) / latRange * height`. If caught late it looks plausible but wrong; fix before any silhouette work starts.

2. **Track segment gaps drawn as connected lines** — Flattening all `trkpt` into one array connects GPS-pause gaps with phantom straight lines that corrupt the silhouette. Model route as `trkpt[][]` (array-of-arrays per `trkseg`) from day one; retrofitting this after silhouette work is a medium-cost refactor.

3. **Silhouette from stroke path instead of pixel scan** — Computing scanline widths from a geometric offset polygon fails at self-intersections and sharp corners. The correct approach is to draw the route with thick `lineWidth` on an offscreen canvas and read pixel data row-by-row to find `xLeft`/`xRight` per scanline. This must be the chosen approach before text layout is built on top of it; the alternative is a full silhouette module rewrite.

4. **Font not loaded before pretext layout call** — Canvas silently falls back to a system font if the web font hasn't loaded, producing wrong measurements and broken layout. Gate all pretext calls behind `await document.fonts.load(fontString)`. This race condition is invisible in development (font cached) and breaks on first production load in incognito.

5. **Real-time reflow blocking main thread** — Running full `layoutNextLine` on every keystroke causes input lag at longer text lengths. Debounce to 150ms from the start; retrofitting debounce into an event-driven architecture is painful. Use `requestAnimationFrame` for canvas redraws.

6. **Mercator aspect ratio distortion** — Linear lat/lon mapping without cosine correction distorts routes at latitudes above 45° (UK, Scandinavia, Pacific Northwest). Two-line fix: `x = (lon - minLon) * cos(centerLat * PI/180)`. No excuse to defer — costs nothing to implement correctly from the start.

## Implications for Roadmap

Based on research, the architecture's sequential pipeline dependencies dictate phase structure. Phase 1 must establish a correct coordinate pipeline before Phase 2 can build silhouette and text layout on top of it. Phase 3 adds the AI and polish features that make the product shareable. The dependency chain is strict: text layout cannot be built until the silhouette is correct; the silhouette cannot be correct until coordinates are correct.

### Phase 1: GPX Pipeline and Route Rendering Foundation

**Rationale:** All downstream work depends on correct GPS data and canvas rendering. The Y-axis, segment gap, Mercator correction, and namespace pitfalls are all cheap to fix here but expensive to fix later. This phase has no external dependencies and is entirely testable with real GPX files.
**Delivers:** Working canvas that displays a user's GPS route correctly as a filled silhouette, with coordinate pipeline verified against multi-device GPX inputs.
**Addresses:** GPX upload, route shape rendering (table stakes from FEATURES.md)
**Avoids:** Y-axis inversion, track segment gaps, namespace prefix assumption, Mercator distortion, Douglas-Peucker epsilon (all PITFALLS Phase 1 items)
**Stack:** `@we-gold/gpxjs`, Web Mercator math (~15 lines), Canvas API, Zustand state shape, TypeScript types

### Phase 2: Text Layout and Real-Time Reflow

**Rationale:** This is the technically hardest phase and the core product differentiator. Silhouette extraction (pixel-scan approach), pretext integration, font loading gate, and debounced reflow must all be established together. Building them sequentially in the order dictated by the architecture (silhouette → spans → pretext layout → canvas render → reflow) prevents rework.
**Delivers:** Text flowing inside the route shape in real-time as user types. The magic moment.
**Addresses:** Text flows inside route shape, real-time reflow, font size control, basic color controls (FEATURES.md P1 items)
**Avoids:** Silhouette from stroke instead of pixel scan, font mismatch, font loading race condition, reflow blocking main thread, route too narrow for text (all PITFALLS Phase 2 items)
**Stack:** `@chenglou/pretext 0.0.3`, Canvas API (offscreen silhouette + visible render), Zustand, `useTextLayout` hook, debounce
**Architecture:** `pipeline/extractSilhouette.ts` (pixel scan + scanline spans), `pipeline/layoutText.ts` (pretext loop), `renderer/drawText.ts`, `hooks/useTextLayout.ts`

### Phase 3: AI Text Generation

**Rationale:** AI text generation is a P1 differentiator but has no pipeline dependencies — it feeds into the text state that Phase 2 already consumes. Building it after Phase 2 means AI output flows directly into the proven layout engine. The API route can be built in parallel with late Phase 2 work.
**Delivers:** "Generate with AI" button that constructs a run-stats prompt and returns motivational/reflective text pre-filled into the layout.
**Addresses:** AI text from run stats (FEATURES.md P1 differentiator)
**Avoids:** OpenRouter API key exposed client-side (PITFALLS security item)
**Stack:** `ai` (Vercel AI SDK 6), `@openrouter/ai-sdk-provider 2.3.3`, Next.js Route Handler

### Phase 4: PNG Export and Polish

**Rationale:** Export is the delivery mechanism — it's what users came to get. Building it after the layout engine is stable ensures the OffscreenCanvas renders exactly what users see in the preview. The HiDPI export pitfall must be addressed here.
**Delivers:** Download button that produces a crisp, correctly-sized PNG at 2x resolution, suitable for social sharing.
**Addresses:** PNG download at 2x resolution, high-res export (FEATURES.md P1 + P2)
**Avoids:** PNG export blurry on Retina (PITFALLS Phase 3 item), canvas SSR errors in Next.js
**Stack:** `OffscreenCanvas`, `canvas.toBlob()`, `URL.createObjectURL()`

### Phase 5: v1.x Polish and Secondary Features

**Rationale:** Once the core loop (upload → silhouette → text layout → AI → download) is validated with real users, add the features that increase perceived quality and replayability. Font selection, route stat annotations, and mobile polish are table stakes once the core magic is proven.
**Delivers:** Font selection (3–5 presets), route stat annotations in PNG, AI tone selector, mobile-responsive UI.
**Addresses:** Font selection, stat annotations, AI tone selector, mobile-responsive polish (FEATURES.md P2 items)
**Avoids:** Font loading conflicts with real-time reflow (font change must trigger async reload with loading state, not instant reflow)

### Phase Ordering Rationale

- **Pipeline stages are strictly sequential:** pretext layout requires silhouette spans, which require projected canvas points, which require parsed GPX. Each phase produces typed outputs that gate the next phase.
- **Pitfalls cluster by phase:** The 11 documented pitfalls map cleanly to Phase 1 (coordinate correctness — 5 pitfalls) and Phase 2 (text layout correctness — 5 pitfalls) with one in Phase 3 (export blurriness). Addressing them in phase order prevents cascading rework.
- **AI is independent but positioned at Phase 3** because it feeds existing state rather than requiring new pipeline stages. The API route can be parallelized with late Phase 2 work.
- **Export is last** because it depends on the rendering pipeline being stable and correct at the display canvas level before being replicated for the OffscreenCanvas export.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (silhouette extraction):** The pixel-scan approach for computing scanline spans is the recommended method, but the exact implementation (offscreen canvas size, lineWidth tuning, pixel data parsing) warrants a focused spike. The alternative geometric offset approach was considered and rejected — confirm the pixel-scan approach handles self-intersecting routes and sharp corners before committing to it.
- **Phase 2 (pretext integration):** `@chenglou/pretext` is pre-1.0 with sparse documentation. The `layoutNextLine` API surface is understood, but edge cases (cursor reset, empty spans, variable font sizes mid-layout) may need direct library source inspection during implementation.
- **Phase 3 (AI route handler):** `@openrouter/ai-sdk-provider` v2.3.3 was published 12 days before research date — verify compatibility with AI SDK v6 in the provider changelog before implementation.

Phases with standard patterns (skip research-phase):
- **Phase 1 (GPX parsing and projection):** `@we-gold/gpxjs` is well-documented, the Web Mercator projection math is standard, and the pitfalls are fully documented with specific fixes. No ambiguity.
- **Phase 4 (PNG export):** `OffscreenCanvas` + `canvas.toBlob()` is a well-documented browser pattern with no novel integration challenges. The HiDPI pattern is established and fully specified in PITFALLS.md.
- **Phase 5 (font selection):** Font loading via CSS Font Loading API + `next/font` is a standard Next.js pattern. No research needed.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Core stack (Next.js 16, Zustand 5, Tailwind v4, gpxjs) verified from official sources. Single gap: AI SDK v6 + openrouter provider compatibility not fully verified. |
| Features | MEDIUM | Competitor analysis via WebSearch; no direct user testing data. MVP feature set is well-reasoned from analogous tools (word cloud generators, GPS art poster services). |
| Architecture | HIGH | Linear pipeline pattern is well-established for this class of app. Scanline span approach and dual-canvas export pattern are documented with working code examples. |
| Pitfalls | MEDIUM | Core pitfalls (Y-axis, segment gaps, font loading) are well-documented in multiple sources. pretext-specific pitfalls (font string format, cursor API edge cases) rely on library source inspection. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **pretext API edge cases:** The library is pre-1.0 with limited external documentation. Cursor reset behavior, handling of spans with zero width, and behavior with very long words that exceed `maxWidth` are not fully documented. Address with a focused implementation spike in Phase 2 before building the full layout loop.
- **AI SDK v6 + OpenRouter provider compatibility:** Provider v2.3.3 was very recently published. Verify the `generateText()` call signature against AI SDK v6 before writing the API route — there may be breaking changes in the SDK 6 upgrade path. Check the provider's CHANGELOG.
- **Narrow route UX:** The research identifies out-and-back and linear routes as producing silhouettes too narrow for readable text, but the specific UX solution (warn user, show stroke width control) is not prototyped. This needs a design decision before Phase 2 work begins.
- **Route simplification threshold:** Douglas-Peucker epsilon must be calibrated in projected pixel space. The correct threshold is defined ("no point dropped if it moves any line segment more than 1–2px") but the specific epsilon value depends on canvas dimensions and will need empirical tuning during Phase 1.

## Sources

### Primary (HIGH confidence)
- [github.com/chenglou/pretext](https://github.com/chenglou/pretext) — pretext v0.0.3 API, `layoutNextLine` iterator, canvas-first design
- [nextjs.org/blog/next-16](https://nextjs.org/blog/next-16) — Next.js 16 stable, React 19.2 requirement, breaking changes
- [vercel.com/blog/ai-sdk-6](https://vercel.com/blog/ai-sdk-6) — AI SDK 6, `generateText` / `streamText` API
- [tailwindcss.com/blog/tailwindcss-v4](https://tailwindcss.com/blog/tailwindcss-v4) — CSS-first config, PostCSS setup
- [github.com/pmndrs/zustand/releases](https://github.com/pmndrs/zustand/releases) — Zustand 5.0.12 stable
- [MDN — HTMLCanvasElement.toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) — PNG export
- [MDN — OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas) — HiDPI export pattern
- [MDN — CSS Font Loading API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API) — font loading gate
- [openrouter.ai/docs/api/reference/authentication](https://openrouter.ai/docs/api/reference/authentication) — API key security

### Secondary (MEDIUM confidence)
- [github.com/We-Gold/gpxjs](https://github.com/We-Gold/gpxjs) — @we-gold/gpxjs 1.1.0, TypeScript GPX parser
- [npmjs.com/@openrouter/ai-sdk-provider](https://www.npmjs.com/package/@openrouter/ai-sdk-provider) — v2.3.3, published March 2026
- [deepwiki.com/chenglou/pretext](https://deepwiki.com/chenglou/pretext) — pretext API documentation
- [communityhub.strava.com](https://communityhub.strava.com/developers-api-7/gpx-import-ignores-trkseg-xml-tags-thus-violating-gpx-specification-and-counting-wrong-distance-1679) — GPX segment gap handling
- [wiki.openstreetmap.org/wiki/GPX](https://wiki.openstreetmap.org/wiki/GPX) — GPX format spec
- WebSearch: competitor analysis (Map Medal, printmaps, WordArt, Wordificator, strav.art) — feature baseline

### Tertiary (LOW confidence)
- WebSearch: GPS typography market research — no direct user testing data; feature priorities inferred from analogous tool categories

---
*Research completed: 2026-03-29*
*Ready for roadmap: yes*
