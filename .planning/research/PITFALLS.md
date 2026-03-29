# Pitfalls Research

**Domain:** GPS typography web app (GPX parsing, route projection, silhouette extraction, pretext text layout, canvas rendering, PNG export)
**Researched:** 2026-03-29
**Confidence:** MEDIUM — core pitfalls are well-documented; pretext-specific pitfalls rely on library source inspection and partial documentation

---

## Critical Pitfalls

### Pitfall 1: Latitude Y-Axis Inversion on Canvas

**What goes wrong:**
Canvas has its origin at top-left with Y increasing downward. Geographic coordinates have latitude increasing upward (north). A naive mapping of lat/lon to canvas x/y produces a route that is vertically flipped — the route renders upside-down.

**Why it happens:**
Developers map longitude → x (correct) and latitude → y (wrong direction) without negating latitude. The route visually looks plausible (it's still a recognizable shape) so the bug isn't always obvious until someone recognizes the landmark or shape.

**How to avoid:**
When normalizing to canvas space, negate latitude: `y = (maxLat - lat) / latRange * height`. Alternatively, apply a canvas transform `translate(0, height); scale(1, -1)` — but be aware this flips all subsequent text rendering too, requiring a counter-transform before drawing text.

**Warning signs:**
- Routes that look "vaguely right" but landmarks appear in wrong positions
- Loop routes that should be symmetric appear asymmetric
- Running routes with a known "out and back" shape appear inverted

**Phase to address:**
GPX parsing + projection phase (Phase 1 / foundation). Fix this before any silhouette or text work is layered on top.

---

### Pitfall 2: GPX Track Segment Gaps Drawn as Connected Lines

**What goes wrong:**
A GPX file can contain multiple `<trkseg>` elements within one `<trk>`, representing GPS signal loss or paused recording. If you flatten all `trkpt` elements into a single array, you connect the last point of one segment to the first point of the next — drawing a straight line across a gap that shouldn't exist. For a running route this produces phantom lines that corrupt the silhouette shape.

**Why it happens:**
The most common parsing approach is `querySelectorAll('trkpt')` or equivalent, which ignores segment structure. Strava's own GPX importer reportedly makes this mistake.

**How to avoid:**
Parse `<trkseg>` elements individually. Represent the route as an array-of-arrays: `trkpt[][]`. When rendering, use `moveTo` at the start of each segment and `lineTo` within a segment. Never `lineTo` across a segment boundary.

**Warning signs:**
- Routes with pause/resume events show diagonal slashes
- Indoor-to-outdoor transition routes have straight lines through buildings
- Total path length is significantly longer than expected

**Phase to address:**
Phase 1 (GPX parsing). This is a structural data model decision — change it after silhouette work begins and it causes cascading refactors.

---

### Pitfall 3: GPX Namespace Prefix Assumption Breaking Parser

**What goes wrong:**
GPX files from different devices include extension data (heart rate, cadence, power) under custom namespaces like `<gpxtpx:TrackPointExtension>` or `<ns3:TrackPointExtension>`. Parsers that match the prefix string directly break when a different app uses a different prefix for the same namespace URI. More subtly, parsers using `getElementsByTagName` without namespace awareness may match or skip elements incorrectly depending on browser.

**Why it happens:**
Developers look at a sample GPX file, see `<gpxtpx:ele>` and write a parser for that prefix. They don't realize the prefix is arbitrary — only the namespace URI matters.

**How to avoid:**
Use a proper XML parser with namespace support (`DOMParser` in the browser works correctly). Access elements via their local name or via `getElementsByTagNameNS`. Never pattern-match on prefix strings like `garmin:` or `gpxtpx:`. Test against GPX files from at least: Strava, Garmin Connect, Apple Watch Health, and Wahoo.

**Warning signs:**
- Parser works on test file but fails on user-uploaded files from different devices
- Extension elements silently missing for some device exports
- `NaN` values in elevation or heart rate data

**Phase to address:**
Phase 1 (GPX parsing). Add multi-device test fixtures immediately.

---

### Pitfall 4: Route Shape Too Thin to Contain Readable Text

**What goes wrong:**
Short runs, out-and-back routes, or highly linear routes produce silhouettes that are only a few character-widths wide at their narrowest point. When text is flowed into the shape, lines become 1–2 characters wide — unreadable, visually broken, or producing empty lines where no word fits.

**Why it happens:**
The "magic moment" demo uses a photogenic loop run. Real users have out-and-back 5K routes, straight highway runs, or figure-eight shapes with narrow crossings. The silhouette algorithm produces a valid shape but pretext's `layoutNextLine` returns a width near zero for the narrow sections, causing words to be skipped entirely or single characters per line.

**How to avoid:**
- Compute minimum silhouette width after projection. If it falls below a threshold (e.g., 2× font size), warn the user before they spend time editing text.
- Provide a "stroke width" control — thickening the route stroke before computing the silhouette trades geographic fidelity for text readability.
- Allow fallback to a "stroke text along path" mode for very thin routes.
- Display a preview immediately so users see the layout before investing in text.

**Warning signs:**
- Demo only tested with loop runs
- No minimum-width validation in silhouette computation
- Users reporting "no text appears" for their route

**Phase to address:**
Phase 2 (silhouette + text layout integration). Must be caught before any user testing.

---

### Pitfall 5: pretext Font Mismatch Between CSS and Canvas Context

**What goes wrong:**
pretext measures text using `canvas.measureText()` but derives measurements from the font string set on the canvas context. If the font string passed to pretext doesn't exactly match the font loaded in the browser (size, weight, style, family in the correct CSS shorthand order), measurements are wrong. Text overflows its computed bounds or leaves large gaps. On macOS specifically, `system-ui` resolves to different fonts between canvas and DOM, so measurements diverge.

**Why it happens:**
Developers set font via CSS class on a DOM element and assume they can pass the same family name to pretext. But canvas uses the CSS font shorthand (`"16px Inter"`) not just the family name. Weight or style omissions cause the browser to use a different variant than intended.

**How to avoid:**
- Always construct the pretext font string in the format `"[style] [weight] [size]px [family]"` — e.g., `"normal 400 18px Inter"`.
- Use the CSS Font Loading API (`document.fonts.load(fontString)`) and await it before initializing pretext. Never render text before fonts are confirmed loaded.
- Log `ctx.font` after setting it and compare to what pretext receives to catch mismatches during development.
- Avoid `system-ui` — use explicit family names.

**Warning signs:**
- Text wraps unexpectedly or line breaks appear in wrong places
- Text appears blurry or renders in the wrong weight/style
- Measurements work in Chrome but fail in Safari

**Phase to address:**
Phase 2 (text layout). Font loading must be gated before any pretext layout call.

---

### Pitfall 6: Web Fonts Not Loaded Before Canvas measureText

**What goes wrong:**
The canvas `fillText` / `measureText` calls execute before the web font has downloaded and been decoded. The browser silently falls back to a system font, producing incorrect measurements. pretext computes all line widths from these measurements, so the entire layout is wrong — typically causing text overflow or large empty areas. The bug is invisible in development if the font is already cached.

**Why it happens:**
Web fonts are loaded asynchronously. If the canvas renders on page load or immediately after a file upload, the font may not be ready. Development always hits the cache; production on first visit doesn't.

**How to avoid:**
Gate all canvas initialization behind `await document.fonts.ready` or `await document.fonts.load("16px YourFont")`. In Next.js, use the `next/font` loader which provides a CSS variable — but still wait for `document.fonts.ready` before first canvas draw.

**Warning signs:**
- Layout looks correct after page refresh but broken on hard reload
- Works in localhost development but breaks in production on first load
- Text measurements differ between runs (race condition symptom)

**Phase to address:**
Phase 2 (text layout + canvas rendering). Implement font loading gate in the earliest canvas rendering code.

---

### Pitfall 7: PNG Export Blurry on Retina / HiDPI Screens

**What goes wrong:**
`canvas.toDataURL()` exports at the canvas's backing pixel resolution, which is the logical CSS size (e.g., 800×600) not the physical pixel size. On a 2× Retina display, this produces a 800×600 PNG that looks blurry when viewed at native resolution. Conversely, failing to account for `devicePixelRatio` during canvas setup causes the live preview to appear blurry even before export.

**Why it happens:**
Canvas sizing has two independent dimensions: the HTML `width`/`height` attributes (backing buffer size) and the CSS `width`/`height` properties (display size). When they match 1:1 on a HiDPI screen, the browser upscales the buffer, causing blurriness. Most tutorials don't demonstrate HiDPI handling.

**How to avoid:**
On canvas creation: set `canvas.width = cssWidth * devicePixelRatio`, `canvas.height = cssHeight * devicePixelRatio`, then `ctx.scale(devicePixelRatio, devicePixelRatio)`. For export, offer a multiplier control (1×, 2×, 3×) separate from the display canvas — render to an offscreen canvas at the target export resolution. Use `canvas.toBlob()` (returns a Promise, avoids URL length limits) over `canvas.toDataURL()`.

**Warning signs:**
- Export screenshots look sharp in browser but blurry when shared on social media
- Text in export appears less crisp than the live preview
- File sizes are unexpectedly small for the resolution

**Phase to address:**
Phase 3 (PNG export). Handle separately from the live preview canvas, which only needs to match display resolution.

---

### Pitfall 8: Mercator Distortion Warping Route Aspect Ratio

**What goes wrong:**
A direct linear mapping of longitude → x, latitude → y without projection correction distorts route shapes at higher latitudes. At 50° latitude, a run that feels square will appear stretched vertically by roughly 50% — circles become ellipses, and the overall shape looks wrong to a runner who recognizes it.

**Why it happens:**
Linear coordinate mapping ignores that longitude degrees are shorter in distance than latitude degrees at non-equatorial latitudes. The correct conversion requires scaling by `cos(latitude)`.

**How to avoid:**
Apply a simple equirectangular projection with latitude correction:
```
x = (lon - minLon) * cos(centerLat * PI/180)
y = maxLat - lat
```
Then normalize both axes to fit the canvas while preserving the corrected aspect ratio. This is sufficient for small-area routes (a single run) — full Mercator is overkill and introduces other complexity.

**Warning signs:**
- Circular-ish loop routes appear as tall ovals
- Routes look recognizable but "wrong" to the runner
- Routes from higher-latitude cities (London, Stockholm, Seattle) look more distorted than routes from lower-latitude cities

**Phase to address:**
Phase 1 (coordinate projection). Simple cosine correction costs 2 lines of code — no reason to defer.

---

### Pitfall 9: Silhouette Computed from Route Centerline Instead of Filled Shape

**What goes wrong:**
Computing the silhouette as the 1-pixel-wide centerline of the path and then stroking it with a thick line produces a visually correct preview but a geometrically incorrect shape for text layout. The pretext scanline intersection algorithm requires a closed, filled polygon. A stroked path has different geometric properties than a filled area — especially at self-intersections and sharp corners.

**Why it happens:**
The natural canvas API call is `stroke()` which renders well visually. The transition to computing scanline widths requires computing the actual offset polygon (a Minkowski sum of the path with a circle/square), which is non-trivial and not built into the Canvas API.

**How to avoid:**
Use an offscreen canvas to compute the silhouette: draw the route with a thick `lineWidth` (e.g., 20–40px) and `stroke()` it. Then read pixel data row by row to find the leftmost and rightmost filled pixel per scanline — this is the width available for text on that line. This approach correctly handles overlapping segments and arbitrary route shapes without computing a formal offset polygon.

**Warning signs:**
- Text layout looks correct in simple test cases but breaks at route self-intersections
- Text overflows the visible route area at corners
- Layout produces different widths than the visual appearance suggests

**Phase to address:**
Phase 2 (silhouette extraction). The pixel-scan approach should be established before any text layout work.

---

### Pitfall 10: Real-Time Reflow on Every Keystroke Blocking Main Thread

**What goes wrong:**
pretext's `layoutNextLine` is fast but laying out thousands of words into a complex shape on every keypress can still block the main thread if the text is long or the font is large. Users experience input lag — typing feels sluggish. The problem worsens as text grows.

**Why it happens:**
The temptation is to re-run the full layout on every input event. This is fine for short text but running 5,000 words through a full scanline layout on every keystroke causes frame drops.

**How to avoid:**
- Debounce layout recomputation to ~150ms after last keystroke.
- Only recompute from the changed line downward, not the full layout — pretext's line-stepping model supports incremental layout.
- Separate the "typing preview" (show text as-is in a DOM textarea) from the "canvas render" (debounced full layout).
- Use `requestAnimationFrame` to batch canvas redraws.

**Warning signs:**
- Input feels sluggish with longer text
- Frame rate drops below 30fps when typing
- Performance degrades as text content grows

**Phase to address:**
Phase 2 (text layout + canvas rendering). Debouncing must be built in from the start — retrofitting it into an event-driven architecture is painful.

---

### Pitfall 11: Douglas-Peucker Epsilon Destroying Route Character

**What goes wrong:**
Applying path simplification (Douglas-Peucker) with too aggressive an epsilon reduces a route's distinctive shape to a coarse polygon. The silhouette loses the curves, zigzags, and character that make the route recognizable. Users won't recognize their own run.

**Why it happens:**
Simplification is often added as a performance optimization after the fact, with epsilon tuned for speed rather than visual fidelity. The algorithm's epsilon is in coordinate space, and without normalizing to pixel space, the same epsilon value produces dramatically different results on a 1km sprint vs. a 50km ultra.

**How to avoid:**
Apply simplification in projected pixel space, not coordinate space. Use a visual-fidelity threshold: no point should be dropped if it moves any line segment by more than 1–2 pixels in the final rendered canvas. Test with both short sprint routes (few points, must preserve all) and long marathon routes (many redundant points, safe to reduce).

**Warning signs:**
- Simplified route looks like a hexagon when the original had smooth curves
- Routes from long runs look fine but short runs look wrong
- Epsilon was tuned once and never revisited when canvas size changed

**Phase to address:**
Phase 1 (route processing). Simplification lives in the coordinate transformation pipeline — establish correct epsilon calibration before the silhouette algorithm depends on the output.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Flatten all trkpt into single array | Simpler parsing code | Phantom lines across GPS gaps, broken silhouettes | Never — costs 3 lines to do correctly |
| Skip font loading gate, assume loaded | Simpler initialization | Race condition in production; wrong measurements | Never in production code |
| Direct lat/lon to x/y without cosine correction | Saves 1 line | Routes look wrong at latitudes above 45° | Never — 1-line fix |
| Use canvas.toDataURL() instead of toBlob() | Simpler synchronous API | URL length overflow for large exports, no quality control | MVP only if export sizes are small |
| Single canvas for both preview and export | Simpler architecture | HiDPI blurry exports, can't tune export resolution independently | MVP only if target is screen resolution |
| Run full layout on every keypress | Simpler event handling | Main thread blocking, input lag at longer text lengths | Never beyond prototype stage |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| pretext `layoutNextLine` | Passing CSS class name as font parameter | Pass full CSS font shorthand string: `"normal 400 18px Inter"` |
| pretext + web fonts | Calling `layoutNextLine` before font is ready | Await `document.fonts.load(fontString)` before first layout call |
| Canvas + devicePixelRatio | Setting canvas width to CSS pixels | Multiply width/height by `devicePixelRatio`, then `ctx.scale(dpr, dpr)` |
| GPX + DOMParser | Using `getElementsByTagName` with namespace prefixes | Use `getElementsByTagNameNS` or access `localName` property |
| OpenRouter API | Passing API key in client-side code | Proxy through Next.js API route; never expose key to browser |
| Canvas `toBlob` in Next.js SSR | Calling canvas API during server-side render | Gate all canvas calls behind `typeof window !== 'undefined'` or use dynamic import with `ssr: false` |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Full layout recompute on keypress | Input lag, jank while typing | Debounce 150ms + incremental layout from changed line | Text > ~500 words |
| Reading pixel data every frame for scanlines | 60fps drops to 10fps | Compute scanlines once on route load, cache result | Routes > 500 points after simplification |
| Synchronous PNG encode on main thread | UI freezes on export | Use `canvas.toBlob()` (async) or OffscreenCanvas in worker | Export canvas > 2000×2000px |
| Re-creating canvas context on every render | Excessive GC pressure | Keep a single persistent canvas context reference | Any sustained interaction |
| Measuring text inside layout loop | Redundant work if font/size unchanged | pretext's internal grapheme cache handles this — don't call `measureText` manually in the same loop | N/A if using pretext correctly |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Exposing OpenRouter API key in client bundle | Key scraped, quota stolen | Proxy all AI calls through a Next.js API route; read key from env vars server-side only |
| Parsing GPX without size limit | Malicious upload of 500MB XML crashes browser tab | Check `file.size` before parsing; reject files > 10MB; stream-parse if possible |
| Accepting arbitrary XML from GPX with XXE | XML External Entity attack if using server-side parser | Browser DOMParser is not vulnerable to XXE; flag this if server-side parsing is ever added |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No feedback while GPX is being parsed/projected | User thinks app is broken | Show immediate loading state; parse is fast but projection + silhouette may take 200ms |
| Text layout completes with no visible text (narrow route) | Confusion — did it work? | Detect empty layout result, show explicit "route too narrow" message with suggestion to increase stroke width |
| Export starts rendering before font is confirmed loaded | Exported PNG has wrong font | Disable export button until fonts confirmed loaded via `document.fonts.ready` |
| Canvas renders with blurry text on Retina | First impression is "this looks bad" | Apply devicePixelRatio scaling on canvas initialization, before first render |
| AI text generation is a black box | User doesn't know what to expect | Show run stats (distance, pace, elevation) that were sent to the AI, alongside the generated text |

---

## "Looks Done But Isn't" Checklist

- [ ] **GPX parsing:** Works on your test file — verify with Garmin export, Apple Watch export, and Wahoo export (namespace variations)
- [ ] **Segment gaps:** Route renders correctly on a run where GPS was paused mid-run (multiple `trkseg` present)
- [ ] **Y-axis:** Routes from northern hemisphere cities (London, Oslo) render with north at top, not inverted
- [ ] **Aspect ratio:** A route that looks square on Strava looks square in the app, not stretched
- [ ] **Font loading:** Hard-reload the page in an incognito window — verify text renders with the correct font on first load
- [ ] **Text layout with narrow route:** Upload a straight out-and-back route — verify graceful handling, not silent failure
- [ ] **Export on Retina:** Screenshot the exported PNG at 100% zoom — verify it is not blurry
- [ ] **Canvas in Next.js:** Verify no SSR errors in `next build` — canvas must be client-only

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Y-axis inversion discovered late | LOW | Single-line fix in coordinate transform; no downstream changes needed |
| Segment gap rendering discovered after silhouette work | MEDIUM | Refactor data model from flat array to array-of-arrays; update all rendering callers |
| Font mismatch in pretext discovered in production | LOW | Update font string format; add font loading gate |
| Silhouette algorithm built on stroke instead of pixel scan | HIGH | Full rewrite of silhouette extraction module; all text layout results invalidated |
| Douglas-Peucker epsilon wrong | LOW | Recalibrate epsilon in pixel space; re-test route library |
| PNG export blurry discovered post-launch | LOW-MEDIUM | Add offscreen export canvas; add resolution multiplier control |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Y-axis inversion | Phase 1 (coordinate projection) | Render a known route and visually compare north/south orientation |
| Track segment gaps | Phase 1 (GPX parsing) | Parse a GPX with multiple `trkseg`; verify no phantom lines |
| Namespace prefix assumption | Phase 1 (GPX parsing) | Test with GPX files from 4 different device/app sources |
| Font mismatch in pretext | Phase 2 (text layout) | Log `ctx.font` and compare to pretext font parameter |
| Font not loaded race condition | Phase 2 (text layout) | Hard-reload in incognito; verify correct font on first render |
| Route too narrow for text | Phase 2 (silhouette + layout) | Test with out-and-back route; verify graceful error state |
| Silhouette from strokepath vs. filled area | Phase 2 (silhouette extraction) | Test text layout at route self-intersections; verify no overflow |
| Real-time reflow blocking main thread | Phase 2 (canvas rendering) | Measure frame rate while typing 1000-word text block |
| Mercator aspect ratio distortion | Phase 1 (coordinate projection) | Verify a loop run looks symmetric at 55°N latitude |
| Douglas-Peucker epsilon | Phase 1 (route processing) | Compare simplified vs. original route shape at multiple zoom levels |
| PNG export blurry on Retina | Phase 3 (PNG export) | Export on MacBook Retina and view at 100% in Preview |

---

## Sources

- [Developing GPX Applications — Topografix](https://www.topografix.com/gpx_for_developers.asp)
- [GPX Format — OpenStreetMap Wiki](https://wiki.openstreetmap.org/wiki/GPX)
- [GPX track segment gap handling — Strava Community Issue](https://communityhub.strava.com/developers-api-7/gpx-import-ignores-trkseg-xml-tags-thus-violating-gpx-specification-and-counting-wrong-distance-1679)
- [chenglou/pretext — GitHub](https://github.com/chenglou/pretext)
- [pretext DeepWiki](https://deepwiki.com/chenglou/pretext)
- [Optimizing canvas — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [Canvas High-Quality Export — Konva docs](https://konvajs.org/docs/data_and_serialization/High-Quality-Export.html)
- [HTMLCanvasElement toDataURL and CSS scaling bug — WHATWG](https://github.com/whatwg/html/issues/5387)
- [Canvas text rendering performance — Mirko Sertic](https://www.mirkosertic.de/blog/2015/03/tuning-html5-canvas-filltext/)
- [CSS Font Loading API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API)
- [Ramer-Douglas-Peucker algorithm — Wikipedia](https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm)
- [Canvas Y-axis inversion — UsefulAngle](https://usefulangle.com/post/18/javascript-html5-canvas-solving-problem-of-inverted-text-when-y-axis-flipped)
- [OffscreenCanvas — web.dev](https://web.dev/articles/offscreen-canvas)
- [GPS Exchange Format — Wikipedia](https://en.wikipedia.org/wiki/GPS_Exchange_Format)

---

*Pitfalls research for: GPS typography web app (RunType / pretext showcase)*
*Researched: 2026-03-29*
