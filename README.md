# Fitter Trade Theory — 2nd Year (Interactive Workshop)

An interactive, motion-based learning site transforming the complete **NIMI Fitter Trade Theory (NSQF Level 4, 2nd Year, Revised 2022)** syllabus PDF into fluid, visual, mobile-friendly study pages — built with pure HTML, CSS, and vanilla ES modules with zero build step and deployed directly from `main` to GitHub Pages.

## Project Philosophy
- **Complete PDF Fidelity:** Every topic aims to transfer **everything** from the corresponding PDF lesson (`Fitter - 2nd Year - TT (2022) (1).pdf`) — facts, objectives, diagrams/pictures, charts, tables, numerical examples, practice exercises, and workshop precautions — reorganized cleanly without dropping content.
- **Motion & 3D-First Learning:** Static textbook pages become operable engineering visuals, high-quality 3D-modeled/shaded illustrations, and live interactive instruments.
- **Zero-Shutter Fluid Navigation:** Each topic is its own standalone HTML file organized inside its module folder. `index.html` connects them through a preloaded warm `<iframe>` pool with smooth crossfades so switching topics feels instantaneous with no blank flash or pause.
- **No Topic Quizzes (for now):** Individual topic pages focus cleanly on visual explanation, reference tables, and worked calculations rather than Q&A quizzes.

## Key Features

The course uses a graphite workshop theme with a warm paper alternative. The live lessons support axis-locked 3D and keyboard inspection. When WebGL is unavailable, each selected part has a shaded illustration and the lesson’s diagrams and calculators remain usable.
- **Interactive 8-Module Home Menu (`#/`):** All 8 syllabus modules with custom engineering SVG mechanisms that react to hover, focus, or tap, plus smooth expanding card-to-chapter transitions.
- **Bounded Morphing Half-Circle Dialer:**
  - Starts minimized as a compact **miniature half-circle nub** flush against the left edge (no rectangular arrow button, no page cutoff line).
  - Opens immediately on `pointerdown` and expands fluidly into a machined **bounded** semicircular dialer (exact count of topics in the module, starting on Topic `01`, rubber-band ends).
  - Inner rotating wheel disc carries its own machined background, while **topic names have zero background fill** and there is **no** dimming, blur, or backdrop curtain over the page behind it.
  - Extended hit zone lets users drag, hold, or scroll directly over the floating topic names—not just the wheel rim.
  - Auto-collapses cleanly back into the miniature half-circle whenever you interact with the main topic page.
  - **Mobile-only haptic ticks** (`navigator.vibrate(10)` where supported on coarse-pointer devices). **No audio / no sound toggle**; desktop stays silent without vibration.
- **Photorealistic Smooth Axis-Locked 3D (`js/studio3d.js`):** Offline-safe vendored Three.js r170 WebGL PBR renderer (brushed & lathe-turned steel, diamond knurling, continuous helical threads, filleted bevels, studio softbox reflections, ACES tone mapping, zero faceted edges). Warm-pooled iframes pause rendering via `fitter:visibility` when offscreen.
- **Top-Bar Legacy Icon:** Legacy HTML pages remain reachable through a compact history icon in the top bar (not cluttered inline across cards or topic sheets).
- **Black Dot-Grid Handwriting Calculation Panels:** Single-line SVG vector strokes drawn stroke-by-stroke (`js/handwriter.js`) over a centred 24 px solid-black white dot grid (stays black in both dark and light themes), complete with Play/Pause, Replay, Speed selector, Show all, reduced-motion instant mode, and MathML accessibility mirror.
- **Dark Drafting & Light Vellum Themes:** Toggle cleanly across the shell and embedded topic pages; full `prefers-reduced-motion` support throughout.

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
│   │   ├── 09-sine-bar.html                    # Early interactive preview (quiz removed)
│   │   └── ... (06–18 added sequentially)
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
| Phase 6 | 2.1.123 | Templates and gauges | **Next** |
| Phase 7 | 2.1.124 | Slip gauges | Queued |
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

## Local Preview
Because the site uses native ES modules, open it over HTTP rather than `file://`:
```bash
python3 -m http.server 3000
```
Then visit `http://localhost:3000/`.

## Source Attribution
Factual content and syllabus structure derive from **NIMI — Fitter Trade Theory, 2nd Year (NSQF Level 4, Revised July 2022)**, Directorate General of Training, Ministry of Skill Development & Entrepreneurship, Government of India.
