# Implementation Plan: Fitter Trade Theory (2nd Year) Interactive Learning Site

## 1. Philosophy & Core Directives
- **Repo:** https://github.com/AnimeXplayXD/fitter-trade-theory-2nd-year (deployed on GitHub Pages directly from **`main`**)
- **Git workflow:** Commit and push every update directly to **`main`**. Never create side branches.
- **Users:** ITI Fitter trainees, primarily on mobile phones as well as desktop browsers.
- **Mission:** Completely transform the official NIMI textbook PDF (`Fitter - 2nd Year - TT (2022) (1).pdf`, located in the repo root) into a fluid, motion-based interactive web experience.
- **Zero content loss:** Every topic must transfer **everything** present in the PDF for that lesson—all facts, objectives, definitions, pictures/diagrams, charts, tables, numerical examples, practice assignments, notes, and safety precautions. Extra related explanation is welcome; cutting or omitting source content is not. Content may be reorganized for clearer learning, and static textbook images should be replaced with interactive SVG animations and high-quality 3D-modeled/shaded visuals wherever appropriate.
- **No Q&A / quizzes per topic for now:** Individual topic HTML files do **not** include self-check quizzes or question-answer blocks at this stage.
- **Source verification:** Verify numerical values and tables carefully against engineering standards (flagging obvious printing errors in the PDF rather than blindly copying them).

## 2. Experience & Navigation Rules
1. **Home page (`index.html`, `#/`):** Visually appealing, interactive menu of all 8 modules in syllabus order with lesson ranges. Every module card includes a custom engineering SVG mechanism that responds to pointer movement, click, tap and keyboard activation. Unfinished modules (02–08) are marked **Coming soon** while keeping their legacy `module*.html` pages directly reachable.
2. **Opening a module** — Keep the selected mechanism in place while it moves and the next page loads. Reveal the lesson after its model paints. Restore the original card position and focus on return. Respect reduced motion.
3. **Full-width symmetric topic canvas:** Topic pages span cleanly edge-to-edge with symmetric left and right padding—**no** reserved vertical gutter, **no** straight vertical cutoff line, and **no** side margin stolen by the dialer.
4. **Fluid, zero-shutter topic switching:** Each animated topic is its own standalone `.html` file, connected through `index.html` using a **warm LRU `<iframe>` pool** (preloading adjacent topics in the background) and GPU-composited opacity crossfading. Switching from Topic 1 → Topic 2 must show **zero flicker, blank flash, shutter, or pause**.

### Bounded Morphing Half-Circle Dialer
- **Finite, module-sized range (NOT infinite):** Bounded strictly from Topic `01` to Topic `N` with uniform angular spacing (`18°` per step for Module 01's 18 topics), rubber-band resistance at both ends, and visible start/end stop pins.
- **First topic selected by default:** Opening any module always starts on Topic `01` (first to last).
- **Label contrast** — Feather the blur behind the topic labels and keep the rest of the lesson clear.
- **Numbered hub** — A single topic number toggles the dial in both states. Omit the close icon, total count and label underline.
- **Top-bar Legacy icon:** Legacy single-page module links do not appear inline inside module cards or topic pages; they live solely as a compact history icon button in the top bar (dynamically linking to the active module's legacy HTML page).
- **Miniature half-circle morph animation (NO rectangular arrow button):** When closed, a compact miniature half-circle nub sits flush on the left edge showing the current topic number. Tapping it opens immediately on `pointerdown` (zero click delay) and fluidly expands (`scale` morph from `0% 50%`) into the full half-circle dialer and shrinks cleanly back down when minimized.
- **Extended label hit zone** — Support drag, hold and mouse wheel input across the topic names and the wheel.
- **Auto-collapse on main screen interaction:** Touching, clicking, scrolling, or focusing anywhere on the main page (including inside the embedded topic HTML iframe) automatically collapses the dialer back to its miniature half-circle.
- **Zero-glitch rendering:** Drag, inertia and snap share one `requestAnimationFrame` loop. Labels hold their dimensions across stops, the pointer stays still, and only the settled topic updates the route.
- **Interaction & haptic feedback:** Drag (touch/mouse) with light inertia, mouse wheel (only over the dialer surface), and Arrow keys (`role="listbox"`, `aria-activedescendant`, live region announcements). **No click-to-select on labels.** Waits ~250 ms after settling before switching topics. **Mobile-only haptic vibration** (`navigator.vibrate(10)` gated on coarse pointer + active user gesture; unsupported on iOS Safari). **No sound, no Web Audio click, and no sound toggle.** Desktop stays without vibration.

## 3. Repository Folder Tree Organization
Every module (chapter) gets its own numbered folder under `chapters/`. Every individual animated topic HTML file lives directly inside its module folder in syllabus order:

```
index.html                              (8-module home menu, expand transition, dialer, warm iframe pool)
Fitter - 2nd Year - TT (2022) (1).pdf   (complete NIMI 2022 syllabus PDF — factual source of truth)
README.md                               (project overview, folder structure, roadmap)
IMPLEMENTATION_PLAN.md                  (this plan & architectural rules)
PROGRESS.md                             (completed work, solved issues, future watch-list)
css/
  tokens.css                            (midnight and light themes, dialer disc, black calculation panels)
  layout.css                            (home cards, morphing dialer, zero-shutter pool, topic layout)
js/
  router.js                             (hash router: #/, #/01-assembly, #/01-assembly/<topic-id>)
  app.js                                (home menu, expand transition, warm iframe pool, theme sync)
  dial.js                               (bounded zero-glitch morphing half-circle dialer)
  handwriter.js                         (reusable single-line SVG stroke handwriting engine)
  studio3d.js                             (photorealistic smooth WebGL studio 3D engine — Three.js r170 local)
  vendor/                                 (vendored Three.js r170 ES modules + RoomEnvironment + MIT license)
  mini3d.js                               (legacy Canvas 2D 3D fallback kept in repo)
  quiz.js                               (kept in repo, currently unused — quizzes removed per directive)
chapters/
  01-assembly/
    assets/                             (original Phase 1 comparison renders)
    manifest.js                         (18 ordered topics, metadata, HTML paths, legacy anchors)
    topic-pending.html                  (shared placeholder for topics not yet built)
    01-screws-and-fasteners.html        (Phase 1 — six fasteners and five point types in 3D)
    02-screwdrivers-spanners-power-tools.html (Phase 2 — done, upgraded to smooth studio WebGL 3D)
    03-locking-devices.html             (Phase 3 — done, smooth studio WebGL 3D)
    04-keys-and-splines.html            (Phase 4 — done, smooth studio WebGL 3D)
    05-special-files.html               (Phase 5 — done, smooth studio WebGL 3D)
    06-templates-and-gauges.html        (Phase 6 — done, gauges.js and gauges.css)
    07-slip-gauges.html                 (Phase 7 — next)
    ...
    09-sine-bar.html                    (preview with a synchronized 3D apparatus)
    ...
    18-protective-coatings.html         (Phase 18)
  02-gauges/                            (planned after Module 01)
  03-pipes-and-fittings/                (planned after Module 02)
  04-drill-jig/                         (planned after Module 03)
  05-repairing-technique/               (planned after Module 04)
  06-hydraulics-and-pneumatics/         (planned after Module 05)
  07-preventive-maintenance/            (planned after Module 06)
  08-erection-and-testing/              (planned after Module 07)
module1_assembly.html ... module8_erection.html   (legacy content with shared theme)
```

## 4. Visual, 3D & Calculation Rules
- **Visual design** — Use midnight blue, silver, cool highlights and locally hosted Manrope across interactive and legacy pages. Keep the light theme available.
- **Lesson opening** — Place the 3D model beside the title or directly below it on phones, ahead of objectives and diagrams. Adapt drawing resolution to display density and pinch zoom, capped at five million pixels per stage.
- **True interactive 3D & motion media:** Transfer every textbook picture into an interactive motion visual or **real rotatable axis-locked 3D model** (`js/studio3d.js` smooth photorealistic WebGL PBR with brushed/knurled steel, continuous helical threads, beveled fillets & fixed-axis rotation; zero faceted edges) where applicable, keeping labels, parts, units, and proportions accurate. Use the original diagrams and a labeled shaded projection when WebGL is unavailable. Only visible models render. Prefer short instructional motions with a manual trigger and a still result for reduced motion.
- **Calculation panels (every chapter):**
  - Keep the writing surface plain black in both themes. Hide each stroke until its start time, including after replay.
  - Handwriting: single-line vector SVG paths drawn stroke-by-stroke via `stroke-dashoffset` (`js/handwriter.js`), subtle human speed/baseline/spacing variance, pause before the boxed/underlined result, Play/Pause, Replay, Speed (`0.75×`–`2×`), Show all, instant finished state under `prefers-reduced-motion`, and MathML/text screen-reader mirror.
- **Test values for calculators:**
  - Sine bar, 200 mm at 25°: **84.52 mm**.
  - Slip stack 44.8725 mm (M112): **1.0005 + 1.002 + 1.37 + 16.5 + 25**.
  - Property class 5.8: tensile **500 N/mm²**, yield **400 N/mm²**.
- **Known PDF printing errors to verify (do not copy blindly):**
  - The M4 torque entry on printed p. 11 reads 270 Nm. Flag this value and avoid inferring a replacement without an authoritative specification.
  - Tempering defined below 400 °C while table goes to 450–700 °C (toughening).
  - Hardening temperature appears as both 30–50 °C and 30–60 °C above critical.
  - Enamel baking temperature listed at 80–100 °C (far too low for glass-based enamel).

### Textbook comparison in Phases 1–5

`js/lesson-inspector.js` maps each model to its printed page in the 2022 NIMI edition. Update these mappings when changing a model picker. Verify end views, motion, the PDF page offset and the mobile illustration with `tests/lesson_review.py`.

## 5. Topic-by-Topic Phase Plan — Module 01: Assembly – 1
From now on, **every phase builds ONE single topic in strict order from Topic 01 to Topic 18** (no skipping ahead).

> Note: `09-sine-bar.html` was created earlier out of order. It is preserved inside `chapters/01-assembly/` (with its quiz removed) as a preview; full PDF-complete build order begins cleanly at **Phase 1: Topic 01 — Screws and fasteners**.

| Phase | Lesson | File in `chapters/01-assembly/` | Core Interactive Focus | Status |
|---|---|---|---|---|
| Phase 1 | 2.1.115 | `01-screws-and-fasteners.html` | Drive screws, clamping, all fastener/head/point types, `>= 1.5 × d`, property classes + eleven rotatable 3D models and linked clamping and shaft-locking views | **Done** |
| Phase 2 | 2.1.116–118 | `02-screwdrivers-spanners-power-tools.html` | 12 rotatable 3D tools (`studio3d.js`), screwdriver fit, spanner sets, adjustable pull-direction, power tools, `T = F × L` black panel calc, torque table (M4 warning), care checklist | **Done** |
| Phase 3 | 2.1.119 | `03-locking-devices.html` | 11 photorealistic smooth studio 3D locking devices, vibration loosening simulator, split-pin designation/Fig 6 apps, full table | **Done** |
| Phase 4 | 2.1.120 | `04-keys-and-splines.html` | 12 interactive models of keys, splines and serrations, proportions calc + black panel handwriting, Fig 3 fits, 5-step key puller, all 4 IS tables (errata flagged) | **Done** |
| Phase 5 | 2.1.121–122 | `05-special-files.html` | 11 smooth studio 3D special files, 11 linked workpiece profiles, rasp/abrasive notes & comparison table | **Done** |
| Phase 6 | 2.1.123 | `06-templates-and-gauges.html` | 5 inspection tools in 3D, profile and duct layouts, pitch and radius checks, BIS No. 4 feeler stack with handwriting, two-point bore transfer | **Done** |
| Phase 7 | 2.1.124 | `07-slip-gauges.html` | M112/M103/M46 wringing builder, grades 00/0/I/II, care & calc | **Next** |
| Phase 8 | 2.1.125 | `08-slip-gauge-applications.html` | Accessories assembly for internal/external sizes, height, scribing, hole centres | Queued |
| Phase 9 | 2.1.126 | `09-sine-bar.html` | Complete PDF review/3D polish of early Sine bar prototype (currently previewed, quiz removed) | Early preview |
| Phase 10 | 2.1.127 | `10-specification-and-quality.html` | Spec verification workflow & complete listed ISO quality standards | Queued |
| Phase 11 | 2.1.128 | `11-lapping.html` | Lap charging, abrasives, vehicles, wet/dry motion & tables | Queued |
| Phase 12 | 2.1.129 | `12-surface-finish.html` | Profile morphing, Ra, waviness, N1–N12 symbols & instruments | Queued |
| Phase 13 | 2.1.130 | `13-honing.html` | Stone rotation + reciprocation cross-hatch bore animation & fluids | Queued |
| Phase 14 | 2.1.131 | `14-frosting.html` | Hand-scraping oil-retention pattern steps & purpose | Queued |
| Phase 15 | 2.1.132–133 | `15-heat-treatment.html` | Structures, hardening, tempering colours, annealing & normalising cycles | Queued |
| Phase 16 | 2.1.134–135 | `16-surface-hardening.html` | Pack/liquid/gas carburising carbon diffusion & case-hardening stages | Queued |
| Phase 17 | 2.1.136 | `17-tapers-keys-cotters.html` | Cotter wedge action, key 1:100, pin 1:50, cotter 1:48–1:24 & tool tapers | Queued |
| Phase 18 | 2.1.137–138 | `18-protective-coatings.html` | Non-metallic coatings, cladding, spraying, electroplating & galvanising | Queued |

## 6. Modules 02–08
Modules 02–08 use the updated visual system for their pending and legacy pages. Their interactive lessons remain queued until Module 01 finishes.
