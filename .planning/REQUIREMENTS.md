# Requirements: RunType

**Defined:** 2026-03-29
**Core Value:** A runner uploads a GPX route and instantly sees their text flowing inside its shape.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### GPX Pipeline

- [x] **GPX-01**: User can upload a GPX file via drag-and-drop or file picker
- [x] **GPX-02**: System validates GPX format and shows clear error on invalid files
- [x] **GPX-03**: System parses GPS coordinates, handling track segment gaps correctly
- [x] **GPX-04**: System extracts run stats from GPX (distance, pace, elevation, date)

### Route Rendering

- [x] **REND-01**: GPS coordinates are projected to 2D canvas space with correct aspect ratio
- [x] **REND-02**: Route silhouette/outline is computed and rendered visibly on canvas
- [x] **REND-03**: Silhouette produces per-line variable widths for pretext layout

### Text Layout

- [x] **TEXT-01**: User can type custom text in a textarea
- [x] **TEXT-02**: Text flows inside route silhouette using pretext's layoutNextLine with variable widths
- [x] **TEXT-03**: Text reflows in real-time as user edits (~100ms debounce)
- [x] **TEXT-04**: Narrow routes that can't hold text show a clear user-facing message

### AI Generation

- [ ] **AI-01**: User can toggle to AI-generated text based on run stats
- [ ] **AI-02**: AI text is generated via OpenRouter API (server-side proxy)
- [ ] **AI-03**: Generated text streams into the text layout in real-time

### Customization

- [x] **CUST-01**: User can pick text color and background color
- [x] **CUST-02**: User can control font size (slider or presets)
- [x] **CUST-03**: User can choose from 3-5 curated Google Fonts

### Export

- [ ] **EXPO-01**: User can download result as PNG at 2x resolution (HiDPI)
- [ ] **EXPO-02**: Run stats (distance, pace, elevation) are optionally overlaid on the PNG
- [ ] **EXPO-03**: Export uses separate offscreen canvas for quality (not the preview canvas)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Polish

- **POL-01**: AI tone selector (motivational / reflective / funny)
- **POL-02**: Mobile-responsive layout polish pass
- **POL-03**: Preset color themes (dark, light, neon, earth)

### Advanced

- **ADV-01**: Animated text-flow export (video/GIF)
- **ADV-02**: Multi-route collage view
- **ADV-03**: LocalStorage save/resume for designs

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Strava OAuth integration | Weeks of complexity for marginal UX gain; GPX export takes 15 seconds |
| User accounts / persistence | Turns a 2-week tool into a 3-month product; stateless is a feature |
| SVG export | PNG at 2x covers 99% of sharing/printing use cases |
| Print ordering / fulfillment | Different business entirely |
| Route planning / drawing | Different product; link to RouteDoodle instead |
| Color gradient fills on text | Complex per-glyph rendering; solid color with themes covers aesthetic needs |
| Social login | No backend = no purpose for auth |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| GPX-01 | Phase 1 | Complete |
| GPX-02 | Phase 1 | Complete |
| GPX-03 | Phase 1 | Complete |
| GPX-04 | Phase 1 | Complete |
| REND-01 | Phase 1 | Complete |
| REND-02 | Phase 1 | Complete |
| REND-03 | Phase 1 | Complete |
| TEXT-01 | Phase 2 | Complete |
| TEXT-02 | Phase 2 | Complete |
| TEXT-03 | Phase 2 | Complete |
| TEXT-04 | Phase 2 | Complete |
| AI-01 | Phase 3 | Pending |
| AI-02 | Phase 3 | Pending |
| AI-03 | Phase 3 | Pending |
| CUST-01 | Phase 2 | Complete |
| CUST-02 | Phase 2 | Complete |
| CUST-03 | Phase 2 | Complete |
| EXPO-01 | Phase 3 | Pending |
| EXPO-02 | Phase 3 | Pending |
| EXPO-03 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 20 total
- Mapped to phases: 20
- Unmapped: 0

---
*Requirements defined: 2026-03-29*
*Last updated: 2026-03-29 after roadmap creation*
