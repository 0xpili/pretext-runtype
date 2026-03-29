<!-- GSD:project-start source:PROJECT.md -->
## Project

**RunType — Strava Typography**

A web app that turns GPS running routes into typographic art. Users upload a GPX file, type or AI-generate text, and the text flows inside the silhouette of their running route using pretext's variable-width line layout. The result is a downloadable PNG image — personal, beautiful, and shareable.

**Core Value:** **A runner uploads a GPX route and instantly sees their text flowing inside its shape.** If this moment doesn't feel magical, nothing else matters.

### Constraints

- **Tech stack**: Next.js + TypeScript + pretext + Canvas API
- **AI provider**: OpenRouter API (user provides their own key, or we provide a demo key with rate limits)
- **Rendering**: Canvas-based (pretext's sweet spot) — no DOM text measurement
- **Deploy**: Vercel (natural fit for Next.js)
- **Bundle size**: Keep lean — pretext is small, avoid heavy dependencies
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 16.x | App framework, API routes, SSR | Latest stable (Oct 2025). Turbopack default, React 19.2, stable React Compiler. App Router is the standard path. API routes handle OpenRouter proxy without a separate server. Deploys to Vercel with zero config. |
| TypeScript | 5.x (min 5.1) | Type safety | Required by Next.js 16. Pretext ships `.d.ts` types. All recommended libraries have first-class TS support. |
| React | 19.2 | UI layer | Pulled in by Next.js 16. React Compiler (stable in 16) eliminates manual `useMemo`/`useCallback` — important for real-time canvas reflow on every keystroke. |
| @chenglou/pretext | 0.0.3 | Text measurement and layout | The whole project's reason for existing. `layoutNextLine(cursor, maxWidth)` iterator API is purpose-built for variable-width line layout — exactly what filling a GPS silhouette requires. Zero dependencies, 15 KB. No DOM reflow. |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @we-gold/gpxjs | 1.1.0 | GPX file parsing | Always — this is the only modern TypeScript-native GPX parser. Parses XML, exposes `gpx.tracks[0].points` as typed `{lat, lon, ele, time}` arrays, and provides `toGeoJSON()`. Use `parseGPX(xmlString)` after `FileReader` reads the upload. |
| @openrouter/ai-sdk-provider | 2.3.3 | OpenRouter model access | Always — official OpenRouter adapter for Vercel AI SDK. Use with `generateText()` in the Next.js API route that proxies AI calls. Supports 300+ models, user-provided keys. |
| ai (Vercel AI SDK) | 6.x | LLM abstraction layer | Always, paired with the OpenRouter provider. `generateText()` for non-streaming route text generation. `streamText()` if adding streaming UX later. Handles provider normalization, error recovery. |
| zustand | 5.0.12 | Client-side state | Always — manages the shared app state: uploaded GPX data, projected points, silhouette polygon, user text, AI text, font/color settings, canvas ref. Minimal API, no providers, pairs cleanly with React 19. |
| tailwindcss | 4.x | UI styling | Always. v4 is CSS-first (no `tailwind.config.js`), 3-10x faster builds, ships January 2025. Use with `@tailwindcss/postcss`. Keeps bundle lean — no runtime CSS-in-JS. |
### Development Tools
| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint (flat config) | Linting | Next.js 16 defaults to ESLint flat config format. `next lint` removed from the framework; run ESLint directly via `eslint .`. |
| Turbopack | Bundler | Default in Next.js 16. No configuration needed. 2-5x faster builds than webpack. If you need webpack (e.g., unusual loader), opt out with `next build --webpack`. |
| `create-next-app` | Project scaffolding | `npx create-next-app@latest` — now includes App Router, TypeScript, Tailwind v4, and ESLint by default. |
## Installation
# Scaffold
# Core domain libraries
# AI
# State
# Tailwind v4 (if not pre-installed by create-next-app)
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| @we-gold/gpxjs | gpxparser (Luuka) | Never for new projects — gpxparser is unmaintained. @we-gold/gpxjs is its actively maintained TypeScript successor. |
| @we-gold/gpxjs | DOMParser + manual XML | Only if GPX parsing needs are extremely minimal (just lat/lon from single track). Adds maintenance burden with no benefit. |
| @openrouter/ai-sdk-provider + ai | @openrouter/sdk (raw REST) | If you need fine-grained control over request construction or are not using the Vercel AI SDK. More boilerplate. |
| Canvas API (native) | Konva.js / Fabric.js | Only if building an interactive drawing tool. For this app, pretext drives layout and canvas is write-only — no interactivity abstraction needed. |
| Canvas API (native) | SVG rendering | Pretext is explicitly optimized for canvas, not SVG. SVG text wrapping is much harder to control at variable widths. |
| zustand | React context + useReducer | Only for trivially small state. This app's state crosses many components (upload, canvas, controls, export) — zustand eliminates prop drilling without provider nesting. |
| Next.js App Router | Pages Router | App Router is the current standard and required for Server Components + React 19 features. Pages Router is legacy. |
| Tailwind v4 | CSS Modules | Either works; Tailwind v4 is faster to iterate on for a visually-focused app with many style variants. |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Leaflet / MapLibre / Mapbox GL | Full mapping libraries. This app doesn't need a map — it needs raw coordinate arrays projected to a canvas. These add 150-400 KB for features not needed. | Manual Web Mercator projection (10 lines of math) or `@turf/projection` for the coordinate transform only |
| turf.js (full bundle `@turf/turf`) | The full Turf package is ~500 KB. The buffer/offset math for route silhouettes is custom logic anyway — Turf's polygon buffer operates on geographic units and returns GeoJSON, not canvas pixel polygons. | Write custom silhouette extraction: normalize lat/lon to [0,1] canvas space, stroke path with `lineWidth` to create thickness, then use canvas `clip()` for the text region |
| gpxparser (Luuka) | Unmaintained since 2022. No TypeScript. @we-gold/gpxjs supersedes it. | @we-gold/gpxjs |
| Three.js / WebGL | No 3D rendering in this app. Heavy dependency with significant learning curve. | Canvas 2D API — sufficient for all requirements |
| next-auth | No user accounts in scope. Stateless tool. | Not needed |
| Prisma / database | No persistence in scope. | Not needed |
| react-canvas-typescript npm packages | The available canvas hook libraries add indirection without meaningful benefit. Canvas manipulation here is custom (pretext integration, silhouette clipping). | `useRef<HTMLCanvasElement>` + `useEffect` directly — two lines of standard React |
| canvas npm package (node-canvas) | Server-side canvas. This app renders client-side in the browser; server rendering the canvas would break pretext's font measurement which requires the browser's font engine. | Browser Canvas API only |
## Stack Patterns by Variant
- Do NOT use a mapping library
- Use direct Web Mercator math: `x = lon * (π/180)`, `y = ln(tan(π/4 + lat * π/360))`
- Then normalize to canvas bounds: `(x - minX) / (maxX - minX) * canvasWidth`
- This is ~15 lines, zero dependencies, and executes in microseconds
- Draw the GPS polyline on a hidden canvas with `lineWidth = strokeThickness` (e.g., 80px)
- Use `ctx.isPointInStroke()` queries OR convert to filled polygon via canvas path offsetting
- Alternative: draw the thick stroke, call `ctx.clip()` before rendering pretext lines
- Do NOT attempt polygon offset libraries — they solve a different problem
- Call `pretext.prepare(text, font)` once when text or font changes
- On each render frame, iterate `layoutNextLine(cursor, maxWidth)` where `maxWidth` is the horizontal chord length of the silhouette at each scan-line y position
- Compute available widths by querying the silhouette polygon per scan-line row
- Keep the OpenRouter API key server-side in the API route — never expose it to the client
- `app/api/generate/route.ts` calls `generateText()` with the openrouter provider
- Client POSTs run stats (distance, pace, elevation) to the route, receives generated text
## Version Compatibility
| Package | Compatible With | Notes |
|---------|-----------------|-------|
| next@16 | react@19.2, node@20.9+ | Node 18 dropped in Next.js 16. Verify your deployment environment. |
| ai@6 | @openrouter/ai-sdk-provider@2.3.3 | OpenRouter provider targets AI SDK v4+ API surface; check for AI SDK 6 compatibility in provider changelog if issues arise. The community provider (2.3.3 published 12 days ago as of research date) is actively maintained against current AI SDK. |
| @we-gold/gpxjs@1.1.0 | TypeScript 5.x | Uses TS 5.0.2+ internally. No known peer dependency conflicts. |
| tailwindcss@4 | @tailwindcss/postcss | v4 drops `tailwind.config.js`; configure entirely in CSS. No `postcss.config.js` replacement for this — use `postcss.config.mjs`. |
| @chenglou/pretext@0.0.3 | Browser Canvas API | No formal releases published on GitHub; 0.0.3 is the npm-published version. Pre-1.0 — API may change. Pin to exact version. |
## Sources
- [github.com/chenglou/pretext](https://github.com/chenglou/pretext) — version 0.0.3, API surface, canvas-first design (HIGH confidence — official repo)
- [nextjs.org/blog/next-16](https://nextjs.org/blog/next-16) — Next.js 16 stable, Oct 2025, breaking changes, React 19.2 requirement (HIGH confidence — official)
- [github.com/We-Gold/gpxjs](https://github.com/We-Gold/gpxjs) — @we-gold/gpxjs 1.1.0, TypeScript support, parseGPX API (MEDIUM confidence — official repo, version from WebSearch)
- [npmjs.com — @openrouter/ai-sdk-provider](https://www.npmjs.com/package/@openrouter/ai-sdk-provider) — version 2.3.3, published 12 days before research date (HIGH confidence — npm registry)
- [vercel.com/blog/ai-sdk-6](https://vercel.com/blog/ai-sdk-6) — AI SDK 6 released Dec 22 2025 (HIGH confidence — official)
- [tailwindcss.com/blog/tailwindcss-v4](https://tailwindcss.com/blog/tailwindcss-v4) — Tailwind v4 CSS-first config, Jan 2025 (HIGH confidence — official)
- [github.com/pmndrs/zustand/releases](https://github.com/pmndrs/zustand/releases) — v5.0.12 stable (HIGH confidence — official repo)
- [MDN — HTMLCanvasElement.toBlob()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) — native PNG export (HIGH confidence — MDN)
- WebSearch: GPX parser ecosystem comparison — MEDIUM confidence (multiple sources agree on @we-gold/gpxjs as modern choice)
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
