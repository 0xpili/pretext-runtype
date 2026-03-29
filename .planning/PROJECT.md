# RunType — Strava Typography

## What This Is

A web app that turns GPS running routes into typographic art. Users upload a GPX file, type or AI-generate text, and the text flows inside the silhouette of their running route using pretext's variable-width line layout. The result is a downloadable PNG image — personal, beautiful, and shareable.

## Core Value

**A runner uploads a GPX route and instantly sees their text flowing inside its shape.** If this moment doesn't feel magical, nothing else matters.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can upload a GPX file and see their route rendered
- [ ] Route silhouette is computed from GPS coordinates (projected to 2D, outline extracted)
- [ ] User can type custom text that fills the route shape using pretext
- [ ] Text reflows in real-time as user edits (pretext's layoutNextLine with variable widths)
- [ ] User can toggle to AI-generated text based on run stats (distance, pace, elevation)
- [ ] AI text generation via OpenRouter API
- [ ] User can download the result as a PNG image
- [ ] Responsive web UI that works on desktop and mobile
- [ ] Basic styling controls (font size, color, background)

### Out of Scope

- Strava OAuth integration — GPX upload is simpler and works with any GPS app
- Animated video export — PNG first, animation is a stretch goal
- SVG export — PNG covers the social sharing use case
- User accounts / saving — stateless tool, no backend persistence
- Mobile native app — web-first

## Context

- **pretext** (`@chenglou/pretext`) is a 10K-star library by chenglou for fast text measurement & layout without DOM. Its key API `layoutNextLine` supports variable widths per line — perfect for flowing text into arbitrary shapes.
- The goal is to create a compelling, viral showcase of pretext that intersects with the builder's interests in AI, crypto, and running.
- Target audience: runners who share on social media, web developers curious about pretext, fitness/tech Twitter.
- GPX is a standard XML format exported by Strava, Garmin, Apple Watch, and most GPS devices.

## Constraints

- **Tech stack**: Next.js + TypeScript + pretext + Canvas API
- **AI provider**: OpenRouter API (user provides their own key, or we provide a demo key with rate limits)
- **Rendering**: Canvas-based (pretext's sweet spot) — no DOM text measurement
- **Deploy**: Vercel (natural fit for Next.js)
- **Bundle size**: Keep lean — pretext is small, avoid heavy dependencies

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| GPX upload over Strava API | No OAuth complexity, works with any GPS app, ships faster | — Pending |
| Canvas rendering over SVG | pretext is optimized for canvas, better performance for real-time reflow | — Pending |
| OpenRouter over single provider | Flexibility to use any model, user brings their own key | — Pending |
| Next.js over vanilla | API routes for AI proxy, SSR for SEO/sharing, production-ready | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? -> Move to Out of Scope with reason
2. Requirements validated? -> Move to Validated with phase reference
3. New requirements emerged? -> Add to Active
4. Decisions to log? -> Add to Key Decisions
5. "What This Is" still accurate? -> Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-29 after initialization*
