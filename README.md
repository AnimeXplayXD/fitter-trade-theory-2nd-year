# Fitter Trade Theory — 2nd Year (Interactive Workshop)

An interactive, motion-based learning site transforming the complete **NIMI Fitter Trade Theory (NSQF Level 4, 2nd Year, Revised 2022)** syllabus PDF into fluid, visual, mobile-friendly study pages — built with pure HTML, CSS, and vanilla ES modules with zero build step and deployed directly from `main` to GitHub Pages.

## Project Philosophy
- **Complete PDF Fidelity:** Every topic aims to transfer **everything** from the corresponding PDF lesson (`Fitter - 2nd Year - TT (2022) (1).pdf`) — facts, objectives, diagrams/pictures, charts, tables, numerical examples, practice exercises, and workshop precautions — reorganized cleanly without dropping content.
- **Motion & 3D-First Learning:** Static textbook pages become operable engineering visuals, high-quality 3D-modeled/shaded illustrations, and live interactive instruments.
- **Zero-Shutter Fluid Navigation:** Each topic is its own standalone HTML file organized inside its module folder. `index.html` connects them through a preloaded warm `<iframe>` pool with smooth crossfades so switching topics feels instantaneous with no blank flash or pause.
- **No Topic Quizzes (for now):** Individual topic pages focus cleanly on visual explanation, reference tables, and worked calculations rather than Q&A quizzes.

## Key Features

The course pairs midnight blue and silver with a light theme. Each live lesson opens with a 3D model that supports keyboard inspection and adapts to browser and pinch zoom. When WebGL is unavailable, a shaded illustration replaces the model and the diagrams and calculators remain available.
- **Course modules** — Eight engineering mechanisms respond to pointer movement and activation. The selected mechanism moves in place while the lesson loads, then the page fades into the lesson. Returning restores the card position and keyboard focus.
- **Bounded Morphing Half-Circle Dialer:**
  - Starts minimized as a compact **miniature half-circle nub** flush against the left edge (no rectangular arrow button, no page cutoff line).
  - Opens immediately on `pointerdown` and expands fluidly into a machined **bounded** semicircular dialer (exact count of topics in the module, starting on Topic `01`, rubber-band ends).
  - The topic number at the hub opens and closes the wheel. A feathered blur separates the labels from lesson text while leaving the rest of the page clear.
  - Extended hit zone lets users drag, hold, or scroll directly over the floating topic names—not just the wheel rim.
  - Auto-collapses cleanly back into the miniature half-circle whenever you interact with the main topic page.
  - **Mobile-only haptic ticks** (`navigator.vibrate(10)` where supported on coarse-pointer devices). **No audio / no sound toggle**; desktop stays silent without vibration.
- **Photorealistic Smooth Axis-Locked 3D (`js/studio3d.js`):** Offline-safe vendored Three.js r170 WebGL PBR renderer (brushed & lathe-turned steel, diamond knurling, continuous helical threads, filleted bevels, studio softbox reflections, ACES tone mapping, zero faceted edges). Warm-pooled iframes pause rendering via `fitter:visibility` when offscreen.
- **Top-Bar Legacy Icon:** Legacy HTML pages remain reachable through a compact history icon in the top bar (not cluttered inline across cards or topic sheets).
- **Handwritten calculations** — On a plain black panel, each SVG stroke stays hidden until its turn. Controls include play, pause, replay, speed and show all. Calculations include a MathML alternative and appear immediately for reduced motion.
- **Midnight and light themes** — The shell, lessons and archive share the same theme preference and respect reduced motion.

## Repository Structure
```text
.
├── index.html                                  # 8-module hub, transitions, dialer & warm iframe pool
├── Fitter - 2nd Year - TT (2022) (1).pdf       # Complete NIMI 2022 syllabus PDF (source of truth)
├── IMPLEMENTATION_PLAN.md                      # Detailed architecture, rules & topic-by-topic phases
├── PROGRESS.md                                 # Completed work, past issues & fixes, future watch-list
├── README.md                                   # Project overview & roadmap
├── css/
│   ├── tokens.css                              # Theme, drafting, dialer & always-black calc tokens
│   └── layout.css                              # Home grid, morphing dialer, crossfade pool & topic styles
├── js/
│   ├── router.js                               # Hash routing (#/, #/01-assembly, #/01-assembly/<topic>)
│   ├── app.js                                  # Home menu, card expansion, warm iframe pool, theme sync
│   ├── dial.js                                 # Bounded zero-glitch morphing half-circle dialer
│   ├── handwriter.js                           # Reusable single-line SVG handwriting engine
│   ├── studio3d.js                             # Photorealistic smooth WebGL studio 3D engine (Three.js r170)
│   ├── gauge-models.js                         # Folding gauges, disc template and small-hole gauge
│   ├── vendor/                                 # Local Three.js r170 + RoomEnvironment + MIT license
│   ├── mini3d.js                               # Legacy Canvas 2D 3D fallback
│   └── quiz.js                                 # Retained in repo (currently paused/unused)
├── chapters/
│   ├── 01-assembly/                            # Module 01: Assembly – 1 (Lessons 2.1.115 – 2.1.138)
│   │   ├── assets/                             # Studio 3D CAD renders for Module 01 topics
│   │   ├── manifest.js                         # 18 ordered topics & metadata
│   │   ├── topic-pending.html                  # Shared view for topics queued for build
│   │   ├── 01-screws-and-fasteners.html        # Phase 1 with six fasteners and five set-screw points in 3D
│   │   ├── 02-screwdrivers-spanners-power-tools.html  # Phase 2 (done — smooth studio 3D)
│   │   ├── 03-locking-devices.html             # Phase 3 (done — smooth studio 3D)
│   │   ├── 04-keys-and-splines.html            # Phase 4 (done — smooth studio 3D)
│   │   ├── 05-special-files.html               # Phase 5 (done — smooth studio 3D)
│   │   ├── 06-templates-and-gauges.html        # Phase 6 with gauges.js and gauges.css
│   │   ├── 09-sine-bar.html                    # Early interactive preview (quiz removed)
│   │   └── ... (07–18 added sequentially)
│   ├── 02-gauges/                              # Planned after Module 01
│   ├── 03-pipes-and-fittings/                  # Planned after Module 02
│   ├── 04-drill-jig/                           # Planned after Module 03
│   ├── 05-repairing-technique/                 # Planned after Module 04
│   ├── 06-hydraulics-and-pneumatics/           # Planned after Module 05
│   ├── 07-preventive-maintenance/              # Planned after Module 06
│   └── 08-erection-and-testing/                # Planned after Module 07
└── module1_assembly.html … module8_erection.html  # Legacy single-page modules (preserved)
```

## Module 01 Build Sequence (One Topic per Phase)
Work advances strictly in syllabus order from Topic 01 to Topic 18. (`09-sine-bar.html` was authored early as a prototype and remains accessible for preview until Phase 9.)

| Phase | Lesson | Topic | Status |
|---|---|---|---|
| Phase 1 | 2.1.115 | Screws and fasteners | **Done** · rotatable 3D models |
| Phase 2 | 2.1.116–118 | Screwdrivers, spanners, power tools | **Done** *(smooth studio 3D)* |
| Phase 3 | 2.1.119 | Locking devices | **Done** *(smooth studio 3D)* |
| Phase 4 | 2.1.120 | Keys and splines | **Done** *(smooth studio 3D)* |
| Phase 5 | 2.1.121–122 | Special files | **Done** *(smooth studio 3D)* |
| Phase 6 | 2.1.123 | [Templates and gauges](https://animexplayxd.github.io/fitter-trade-theory-2nd-year/#/01-assembly/06-templates-and-gauges) | **Done** · 5 models and 6 interactive diagrams |
| Phase 7 | 2.1.124 | Slip gauges | **Next** |
| Phase 8 | 2.1.125 | Slip gauge applications | Queued |
| Phase 9 | 2.1.126 | Sine bar | Early preview (quiz removed) |
| Phase 10 | 2.1.127 | Specification and quality | Queued |
| Phase 11 | 2.1.128 | Lapping | Queued |
| Phase 12 | 2.1.129 | Surface finish | Queued |
| Phase 13 | 2.1.130 | Honing | Queued |
| Phase 14 | 2.1.131 | Frosting | Queued |
| Phase 15 | 2.1.132–133 | Heat treatment | Queued |
| Phase 16 | 2.1.134–135 | Surface hardening | Queued |
| Phase 17 | 2.1.136 | Tapers, keys, cotters | Queued |
| Phase 18 | 2.1.137–138 | Protective coatings | Queued |

## Reviewing Phases 1–5

Choose a model, select **End view** to inspect its profile and move **Motion** to step through the demonstration. **View textbook** opens the relevant page. Use the page selector to browse the lesson, **Enlarge** for tables or **Open PDF** for the original document.

The source previews in `assets/nimi/` cover printed pages 1–25 (PDF pages 17–41). They are loaded on demand. Model dimensions and motion illustrate the principles. Check an approved specification for machining and torque settings.

## Local Preview
Because the site uses native ES modules, open it over HTTP rather than `file://`:
```bash
python3 -m http.server 3000
```
Then visit `http://localhost:3000/`.

### Browser checks

With the server running, use Python with Playwright and Chromium installed to run `python3 tests/lesson_review.py http://localhost:3000`. The script tests WebGL motion, the small-screen fallback, page links and the Phase 6 gauge picker. The site itself needs no Python dependencies.

## Source Attribution
Factual content and syllabus structure derive from **NIMI — Fitter Trade Theory, 2nd Year (NSQF Level 4, Revised July 2022)**, Directorate General of Training, Ministry of Skill Development & Entrepreneurship, Government of India.
