# Feature Research

**Domain:** GPS route art / typographic visualization web app
**Researched:** 2026-03-29
**Confidence:** MEDIUM (ecosystem surveyed via WebSearch + WebFetch; no direct user testing data found; conclusions drawn from competitor analysis and analogous tool categories)

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing = product feels incomplete or broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| GPX file upload | Entry point to the experience; every competitor accepts GPX | LOW | Parse coordinates from XML; handle malformed files gracefully |
| Route rendered as visible shape | The core "aha" moment; without it, nothing works | MEDIUM | Project lat/lon to 2D, normalize to canvas bounds, draw outline |
| Custom text input | Users want their own words (name, race motto, finish time) | LOW | Simple textarea; anything less feels like a toy demo |
| Text flowing inside route shape | The differentiating mechanic but also now expected in this niche | HIGH | This is pretext's layoutNextLine with variable widths per line |
| Real-time reflow as user types | Users won't tolerate a "generate" button; word cloud tools set this expectation | MEDIUM | Debounce ~100ms; pretext handles the heavy computation |
| Download as PNG | Non-negotiable; users came here to share something | LOW | Canvas.toBlob() or toDataURL(); reasonable resolution (1200x1200+) |
| Basic color controls | Background color + text color; every comparable tool has this | LOW | Two color pickers; set sane defaults (white text on dark bg) |
| Font size control | Text that's too small or too large to read looks broken | LOW | Slider or preset sizes; auto-scale as fallback |
| Mobile-responsive layout | Runners often browse on phones after a run; non-responsive = immediate exit | MEDIUM | UI around the canvas; canvas itself can be desktop-sized |
| Route stats display option | Distance, time, date — runners attach identity to these numbers | LOW | Parse from GPX `<trk>`, `<time>`, `<ele>` elements; display below/beside art |
| Error feedback on bad file | Users will upload wrong file types; silent failure is confusing | LOW | File type check + parse error message |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required by convention, but create perceived magic.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| AI-generated text from run stats | Zero-effort personalization; text that "knows" about the run feels uncanny | MEDIUM | Send distance/pace/elevation/date to OpenRouter; stream response into pretext layout |
| pretext variable-width line layout | Tighter, more faithful fill than word-cloud scatter approaches; text respects the shape's silhouette precisely | HIGH | The core technical differentiator; must look visibly better than Wordificator/WordArt.com |
| Instant no-login experience | No OAuth friction (vs. Strava API integrations); works with any GPS device output | LOW | Stateless; GPX is universal. Competing tools often require Strava login |
| Run-stat annotations in output | Distance, pace, elevation overlaid elegantly on the PNG — commemorative feel | LOW | Canvas text overlay at defined positions; users can toggle on/off |
| "Bring your own text" mode | Poem, race dedication, lyrics, manifesto — user writes whatever | LOW | Text area with character count; complements AI mode |
| Font selection (curated set) | Different mood per font choice; running community responds to bold/athletic type | LOW | 3–5 Google Fonts loaded via @font-face before canvas render; avoid font-loading jank |
| AI text tone selector | "Motivational" vs "reflective" vs "funny" — same stats, different voice | LOW | System prompt variant; adds personality without complexity |
| High-res export (2x or 3x) | Social sharing needs pixel-dense images; 1x looks soft on retina screens | LOW | Scale canvas before drawing; double resolution for download |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems — explicitly out of scope.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Strava OAuth integration | "Just connect my Strava account" feels more seamless | OAuth consent screens, token refresh, API rate limits, Strava ToS compliance, scope maintenance — weeks of complexity for marginal UX gain | GPX export from Strava takes 15 seconds; just ask users to export |
| User accounts / save history | "I want to come back to my designs" | Database, auth, sessions, GDPR, email flows — turns a 2-week tool into a 3-month product | Stateless session state in browser localStorage; "download to save" is sufficient at launch |
| Animated video/GIF export | "Can it animate the text flowing in?" | FFmpeg-in-browser (heavy), server-side rendering, output file sizes, format compatibility — massive scope | Screenshot is the use case; defer to v2 if viral traction justifies it |
| SVG export | "I want to edit in Illustrator" | Embedding pretext canvas output as clean SVG is non-trivial; font rendering differs; masks are complex | PNG at 2x resolution covers 99% of sharing/printing use cases |
| Print ordering / fulfillment | "I want a physical poster" | Inventory, fulfillment partners, shipping, customer support — different business entirely | Partner link to printmaps.net or similar; out-of-scope for this product |
| Multi-route collage / heatmap | "Show all my runs this year" | Multi-file parsing, layout algorithms for arbitrary route counts, performance — week+ of work | Single-route focus; one magical moment per session |
| Route planning / drawing | "Let me draw a new route" | Different product (RouteDoodle, gpx.studio); distraction from the art-generation core value | Link to RouteDoodle for planning; accept output GPX |
| Color gradient fills on text | "Can the text be rainbow?" | Complex; pretext works per-glyph; gradient mapping to arbitrary shaped layouts is non-trivial | Solid color with multiple preset themes covers aesthetic needs |
| Social login (Google/Twitter) | "Sign in with Google" | No backend persistence means auth has no purpose at launch | No login needed; zero friction is a feature |

---

## Feature Dependencies

```
[GPX file upload]
    └──requires──> [Route shape computation (lat/lon projection)]
                       └──requires──> [Canvas rendering context]
                                          └──enables──> [Text layout inside shape (pretext)]
                                                            ├──requires──> [Variable-width line computation]
                                                            └──enables──> [Real-time reflow on text change]

[AI text generation]
    └──requires──> [GPX stats parsed (distance, pace, elevation, date)]
    └──enhances──> [Text layout inside shape]

[PNG download]
    └──requires──> [Canvas rendering context]
    └──enhanced by──> [High-res export scaling]

[Route stat annotations]
    └──requires──> [GPX stats parsed]
    └──requires──> [Canvas rendering context]

[Font selection]
    └──requires──> [Font preloaded before canvas render]
    └──conflicts with──> [Real-time reflow] (font load is async; must resolve before layout)

[Color controls]
    └──requires──> [Canvas rendering context]
    └──triggers──> [Real-time re-render]
```

### Dependency Notes

- **Route shape computation requires GPX parse:** The projection pipeline (parse XML → extract lat/lon → project to 2D → normalize → compute outline polygon) must complete before any text layout can start.
- **pretext layout requires variable-width inputs:** The per-line width array is derived from the route silhouette polygon. Silhouette computation must precede every layout call.
- **AI text generation requires parsed stats:** The LLM prompt is constructed from GPX metadata (distance, pace, elevation gain, date). Stats parse is a prerequisite.
- **Font selection conflicts with real-time reflow:** Font files must be fully loaded (FontFace API `load()`) before passing to pretext/canvas. Changing fonts triggers an async reload — handle this with loading state, not instant reflow.
- **High-res export enhances PNG download:** Implemented by scaling the canvas 2x before the download draw call. Does not change the live preview canvas.

---

## MVP Definition

### Launch With (v1)

Minimum viable product — validates the core premise ("text flowing inside my route shape is magical").

- [ ] GPX file upload with parse error feedback — required; nothing works without it
- [ ] Route silhouette rendered on canvas — the visual hook that makes people stay
- [ ] Custom text fills route shape in real-time — the core magic moment
- [ ] AI-generated text from run stats (OpenRouter) — the differentiator that makes it shareable
- [ ] Font size + text/background color controls — enough customization to feel personal
- [ ] PNG download at 2x resolution — the reason users came here

### Add After Validation (v1.x)

Features to add once the core loop is proven.

- [ ] Font selection (3–5 presets) — add when users ask "can I change the font?" in feedback
- [ ] Route stat annotations in exported PNG — add if users mention wanting to include their time/distance in the output
- [ ] AI tone selector (motivational / reflective / funny) — add if AI text adoption is high
- [ ] Mobile-responsive polish pass — add after desktop experience is stable

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Animated text-flow export — defer; massive complexity, needs viral evidence to justify
- [ ] Multi-route or heatmap view — defer; different product vision
- [ ] Strava OAuth — defer; only if stateless GPX flow proves to be a meaningful drop-off point
- [ ] User-saved designs (localStorage) — defer; validate that users return before building save

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| GPX upload + route shape render | HIGH | MEDIUM | P1 |
| Text flows inside shape (pretext) | HIGH | HIGH | P1 |
| Real-time reflow | HIGH | MEDIUM | P1 |
| PNG download | HIGH | LOW | P1 |
| AI text from run stats | HIGH | MEDIUM | P1 |
| Basic color controls | MEDIUM | LOW | P1 |
| Font size slider | MEDIUM | LOW | P1 |
| High-res export (2x) | MEDIUM | LOW | P1 |
| Route stat annotations | MEDIUM | LOW | P2 |
| Font selection (presets) | MEDIUM | LOW | P2 |
| AI tone selector | LOW | LOW | P2 |
| Mobile-responsive UI | MEDIUM | MEDIUM | P2 |
| Animated export | LOW | HIGH | P3 |
| Multi-route collage | LOW | HIGH | P3 |
| Strava OAuth | LOW | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

---

## Competitor Feature Analysis

| Feature | GPS Art / Poster Tools (Map Medal, printmaps, TrackStar) | Word Cloud Shape Tools (Wordificator, WordArt.com) | RunType (this project) |
|---------|----------------------------------------------------------|-----------------------------------------------------|------------------------|
| Input format | GPX / Strava OAuth / manual entry | Arbitrary shape image upload / preset shapes | GPX upload |
| Text source | User-supplied static labels | User-supplied word list | User text OR AI-generated |
| Text layout | Title/subtitle text overlay, not fill | Scatter/random fill inside shape | Flowing paragraphs via pretext variable-width layout |
| Real-time preview | Some (slow, server-side) | Yes (client-side JS) | Yes (pretext is client-side canvas) |
| Run stats in output | Yes (distance, time, pace, elevation) | No | Yes (parsed from GPX) |
| Export | Print order / high-res PNG | PNG download | PNG download (client-side) |
| Login required | Often (Strava OAuth) | No | No |
| Font control | Limited (fixed design templates) | Extensive (90+ fonts) | Curated (3–5 fonts) |
| Color control | Fixed themes or designer-controlled | Extensive | Minimal (bg + text color) |
| AI features | None found | None found | Core differentiator |
| Price | Free preview, paid print order | Freemium | Free (demo key) / user brings key |

**Observation:** No competitor combines GPX-aware route shape fill with flowing prose text. Map Medal / TrackStar put static labels over a route. Word cloud tools fill shapes with word scatter, not prose. RunType is genuinely novel in the intersection.

---

## Sources

- [strav.art](https://www.strav.art/) — GPS art gallery/community; no generation features
- [Map Medal](https://mapmedal.com/) — customizable race poster service; shows table-stakes stat fields
- [printmaps.net Strava prints](https://www.printmaps.net/strava-route-prints/) — 300dpi print service, GPX/KML/GeoJSON input
- [WordArt.com](https://wordart.com/) — word cloud shape tool; sets expectation for font/color depth
- [Wordificator](https://www.wordificator.com/) — pixel-level shape word art; closest analogue to this project's rendering
- [GPSArtify](https://gpsartify.com/) — AI route planning for GPS art (route creation, not art generation)
- [RouteDoodle](https://www.routedoodle.com/) — GPS art route maker; shows silhouette wireframe approach
- [Strava Apps: Prints](https://www.strava.com/apps/prints) — ecosystem of print partners
- [GPS drawing — Wikipedia](https://en.wikipedia.org/wiki/GPS_drawing) — domain context
- [Mark Your Moment marathon prints](https://mrkyourmoment.com/en-us/collections/marathon-prints) — stat fields users expect in commemorative posters
- [Research.com: Best Word Cloud Generators 2026](https://research.com/software/best-word-cloud-generators) — feature baseline for shape-fill tools

---

*Feature research for: GPS route typography art (RunType)*
*Researched: 2026-03-29*
