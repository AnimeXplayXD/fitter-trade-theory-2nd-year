# Implementation Plan: Fitter Trade Theory (2nd Year) Learning Site

## 1. Brief
- **Repo:** https://github.com/AnimeXplayXD/fitter-trade-theory-2nd-year (deployed on GitHub Pages directly from **`main`**)
- **Git workflow:** Commit and push all updates directly to **`main`**. Do not create side branches.
- **Users:** ITI Fitter trainees, many likely on phones
- **Goal:** turn text pages into an interactive, animated, accessible study site
- **Scope now:** interactive 8-module home menu with expanding transition, completely background-transparent floating rotary wheel overlay, separate standalone HTML file per animated topic connected via `index.html`, and Module 1 (Assembly – 1) Sine bar topic
- **Source of truth:** `Fitter - 2nd Year - TT (2022) (1).pdf` (*Fitter 2nd Year Trade Theory, NSQF Level 4, revised 2022*, NIMI), already present in the repository root. Use it as the factual source for all topics and verify the flagged source errors below before publishing values. Write explanations in original words and draw original SVGs.

## 2. Current state
- Legacy pages `module1_assembly.html`–`module8_erection.html` remain in place and reachable so no existing links break.
- `index.html` is the main app shell connecting the 8-module home menu, expanding chapter transition, transparent overlay topic wheel, and individual topic `.html` pages.
- `Fitter - 2nd Year - TT (2022) (1).pdf` is stored at the repo root for syllabus verification.

## 3. Experience
1. **Home (`index.html`, `#/`):** interactive, visually appealing menu of all 8 modules in syllabus order with lesson ranges. Every module card features an animated engineering SVG mechanism that reacts to hover, focus, or tap. Unfinished modules (2–8) show a **Coming soon** badge while keeping their legacy pages directly reachable.
2. **Transition:** clicking a module card expands that card smoothly across the screen into the chapter view (respecting `prefers-reduced-motion`). **Back** returns to the module menu.
3. **Chapter view:** the selected topic's standalone `.html` file fills the full viewport inside a connected `<iframe>` host. A **completely background-transparent rotary wheel** floats as an overlay on the left edge, listing that chapter's topics in syllabus order from **first to last** (`01` → last).
4. **Topic page (separate `.html` file):** interactive visual first, then black dot-grid handwritten calculation panel (where math applies), short exam notes, key values table, and an accessible quiz. Works both embedded in `index.html` and opened directly.

### Transparent overlay rotary topic wheel
- Holds the **topics of the open chapter** in order from first to last (`01` → `18` for Module 1).
- **Completely background transparent overlay:** no solid rectangular sidebar box, no opaque backing rectangle, and no page-shifting side margin. The wheel and upright floating labels sit directly over the open screen using crisp hollow reticle geometry and subtle text halo contrast so both dark and light themes stay readable. Empty areas pass clicks and scrolling straight through to the topic page.
- Large circular dial on the left edge with only its right half visible. Retractable by dragging or tapping its floating handle tab, and reachable by keyboard.
- Fixed pointer (straight horizontal line at 3 o'clock) marks the active selection.
- Rotates by dragging on touch/mouse, mouse wheel (only over the wheel hit zone, so the topic page scrolls normally), and Arrow keys.
- **No click or button selects a topic.** When the dial settles, it snaps to the nearest detent and loads that topic's `.html` file after a ~250 ms delay so passing topics do not load.
- Endless rotation; with 18 topics, detents are 20° apart. Labels stay upright.
- Every detent gives a tick: a small visual pointer flick and **mobile-only haptic vibration** (`navigator.vibrate(10)` gated on coarse pointer + active user gesture; unsupported on iOS Safari). **No sound, no Web Audio click, and no sound toggle.** Desktop devices stay without vibration.
- Listbox ARIA semantics (`role="listbox"`, `aria-activedescendant`, live announcements) and a visible focus ring.
- On phones (`< 960 px`), starts retracted and automatically retracts after a newly selected topic loads.

## 4. Technical approach
- Static HTML, CSS, and vanilla ES modules with no build step, deployed straight from `main` to GitHub Pages.
- SVG for diagrams and animated mechanism icons.
- **Separate HTML file per animated topic**, connected through `index.html` via an embedded full-viewport `<iframe>` (with `postMessage` theme sync and direct standalone fallback header).
- Hash routes: `#/` (8-module home menu), `#/assembly` (Module 1 starting at Topic 01), `#/assembly/sine-bar` (deep-link to a specific topic). Keep all legacy `module*.html` URLs working.

```
index.html                              (8-module home menu + transition + transparent wheel overlay + iframe host)
css/
  tokens.css                            (dark drafting + light vellum tokens + always-black dot-grid calc tokens)
  layout.css                            (home cards, mechanisms, expand transition, transparent wheel, topic styles)
js/
  router.js                             (hash router for #/, #/<chapter>, #/<chapter>/<topic>)
  app.js                                (home menu, expand transition, dial-to-iframe bridge, theme sync)
  dial.js                               (transparent overlay rotary wheel, mobile-only haptic ticks)
  handwriter.js                         (reusable single-line SVG stroke handwriting engine)
  quiz.js                               (keyboard-accessible fieldset quiz renderer)
chapters/assembly/
  manifest.js                           (18 topics in syllabus order, lesson ranges, HTML paths, legacy anchors)
  topic-pending.html                    (shared view for Module 1 topics queued for Phase 3)
  topics/
    sine-bar.html                       (standalone HTML topic with interactive SVG, M112 stack, DTI, calc, notes, quiz)
    <next-topic>.html                   (one standalone HTML file per animated topic in Phase 3)
```

Each animated topic HTML page imports shared `css/tokens.css`, `css/layout.css`, `js/handwriter.js`, and `js/quiz.js`, renders cleanly both standalone and embedded (`?embed=1` or `window.self !== window.top`), and listens for theme sync messages from `index.html`.

## 5. Visual and motion rules
- Workshop engineering drawing look: dark drafting surface, steel-grey machined parts, and one amber accent, plus a light drafting-vellum theme toggle.
- Every topic has a moving, operable visual. Play a short demo on open, then respond to user input. Avoid unrelated looping motion behind text.
- Respect `prefers-reduced-motion`: show step-by-step controls / finished calculations with the same information.
- Every control works by touch and keyboard. Never rely on colour alone; include text descriptions and MathML mirrors.
- Label parts and units. Keep geometry and relationships mathematically accurate.

## 6. Module 1 topics (18 dial positions, ordered first to last)

| # | Lesson | Topic | HTML file | Interaction | Must teach |
|---|---|---|---|---|---|
| 01 | 2.1.115 | Screws and fasteners | `screws-fasteners.html` | Drive a screw and see clamping | Machine, cap, set, self-tapping and stud types; set-screw points; engagement >= 1.5 × d; property classes |
| 02 | 2.1.116–118 | Screwdrivers, spanners, power tools | `screwdrivers-spanners.html` | Match tool; pull torque wrench | Tool types and sizes, T = F × d, care |
| 03 | 2.1.119 | Locking devices | `locking-devices.html` | Vibrate joints with/without locks | Lock, sawn, self-locking, slotted, castle and grooved nuts; plates and washers |
| 04 | 2.1.120 | Keys and splines | `keys-splines.html` | Insert a key and drive a hub | Types, proportions, 1:100 taper, key puller |
| 05 | 2.1.121–122 | Special files | `special-files.html` | Choose a file for a shape | Each special file and its use |
| 06 | 2.1.123 | Templates and gauges | `templates-gauges.html` | Overlay and measure | Template, screw pitch, radius, feeler and hole gauges |
| 07 | 2.1.124 | Slip gauges | `slip-gauges.html` | Wring a stack to target size | Grades 00, 0, I, II; M112, M103, M46 sets; care |
| 08 | 2.1.125 | Slip gauge applications | `slip-gauge-apps.html` | Assemble accessories | Internal and external sizes, height, scribing, hole centres |
| 09 | 2.1.126 | Sine bar | **`sine-bar.html` (ready)** | Change stack and watch angle; sweep DTI | sin θ = h / L; 45° limit; dial indicator check |
| 10 | 2.1.127 | Specification and quality | `specification-quality.html` | Accept or reject parts | Procedure and listed ISO standards |
| 11 | 2.1.128 | Lapping | `lapping.html` | Charge a lap and move work | Lap materials, abrasives, vehicles, wet and dry |
| 12 | 2.1.129 | Surface finish | `surface-finish.html` | Morph a profile and read Ra | Roughness, waviness, N1–N12, instruments |
| 13 | 2.1.130 | Honing | `honing.html` | Rotate and stroke cross-hatch | Stones, stroking methods, cutting fluid |
| 14 | 2.1.131 | Frosting | `frosting.html` | Scrape a pattern | Purpose (oil retention) and steps |
| 15 | 2.1.132–133 | Heat treatment | `heat-treatment.html` | Heat, soak and cool steel | Structures; hardening, tempering colours, annealing, normalising |
| 16 | 2.1.134–135 | Surface hardening | `surface-hardening.html` | Watch carbon penetrate | Pack, liquid and gas carburising; case-hardening stages |
| 17 | 2.1.136 | Tapers, keys, cotters | `tapers-cotters.html` | Drive a cotter and see wedge | Key 1:100, pin 1:50, cotter 1:48 to 1:24, tool tapers |
| 18 | 2.1.137–138 | Protective coatings | `protective-coatings.html` | Expose coated and bare parts | Non-metallic coatings, cladding, spraying, electroplating, galvanising |

### Test values for calculators
- Sine bar, 200 mm at 25°: stack **84.52 mm**.
- Slip stack 44.8725 mm (M112): **1.0005 + 1.002 + 1.37 + 16.5 + 25**.
- Property class 5.8: tensile **500 N/mm²**, yield **400 N/mm²**.

### Source errors in PDF to verify, not copy blindly
- Torque table gives M4 as 270 Nm (clearly erroneous; likely 2.70 Nm).
- Tempering is defined as below 400 °C, while the table extends to 450–700 °C for toughening.
- Hardening temperature appears as both 30–50 °C and 30–60 °C above critical.
- Enamel baking at 80–100 °C is far too low for glass-based enamel.

Check these against standard references and flag unresolved values when authoring those topics.

## 7. Calculation areas (every chapter)
- **Background:** solid black (`#000000`) with faint white dots in an evenly spaced, symmetrical 24 px centred grid (`radial-gradient`, `background-position: center`). Stays black in light theme too.
- **Handwriting:** single-line SVG paths drawn stroke-by-stroke via `stroke-dashoffset` in natural pen order (`js/handwriter.js`), slight human speed/baseline/spacing variation, longer pause before the boxed/underlined result, Play/Pause, Replay, speed selector, Show all, instant finished working under reduced motion, and MathML/text screen-reader mirror.
- Module 1 coverage: property class, torque, key proportions, slip-gauge build-up, and sine bar.

## 8. Build order

| Phase | Deliverable | Status |
|---|---|---|
| 1 | Shell, router, haptic-only rotary dial, handwriting writer & dot-grid panel, sine bar | Done; updated to standalone `sine-bar.html` + transparent overlay wheel |
| 2 | Interactive 8-module home page, animated mechanism cards, expanding card-to-chapter transition | Building now on `main` |
| 3 | Remaining 17 Module 1 standalone topic `.html` files, checked against the repo PDF, in batches of 4–5 | Next |
| 4 | Accessibility and performance pass | Queued |

## 9. Rules for the implementer
- Commit and push directly to **`main`** (no feature branches).
- Use `Fitter - 2nd Year - TT (2022) (1).pdf` in the repo root as the factual source (rewritten in original words with original SVGs).
- Keep every animated topic in its own separate `.html` file connected through `index.html`.
- Keep the rotary wheel completely background transparent as an overlay with mobile-only haptic vibration (no sound).
- Do not start Modules 2–8 until Module 1 is reviewed and approved.
- Report anything that could not be verified or tested.
