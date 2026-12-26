# Implementation Plan: Fitter Trade Theory (2nd Year) Learning Site

## 1. Brief
- **Repo:** https://github.com/AnimeXplayXD/fitter-trade-theory-2nd-year (deployed on GitHub Pages and working)
- **Users:** ITI Fitter trainees, many likely on phones
- **Goal:** turn text pages into an interactive, animated, accessible study site
- **Scope now:** home page, the shared chapter layout, and Module 1 (Assembly) only
- **Source of truth:** *Fitter 2nd Year Trade Theory, NSQF Level 4, revised 2022* (NIMI), Module 1, printed pages 1–64. The PDF is not in the repo, so ask the owner for it. Do not commit it or copy its text or figures. Write in your own words and draw new SVGs.

## 2. Current state (check the code before changing it)
- `index.html` has 8 chapter cards. Each chapter is one long scrolling HTML page with its own CSS.
- There are no diagrams, images or canvas visuals.
- Module 1 covers screws, screwdrivers, spanners, keys, finishing and heat treatment. Several syllabus lessons are missing or barely covered.
- Quiz options are not keyboard accessible, and there is no reduced-motion handling.

## 3. Experience
1. **Home:** all 8 chapters in syllabus order with lesson ranges. Each card has a small mechanism that reacts to hover, focus or tap.
2. **Transition:** the chosen card expands into the chapter view. Back reverses it.
3. **Chapter view:** the rotary topic dial on the left, selected topic in the main area.
4. **Topic:** interactive visual first, then short exam notes, key values and a quiz.

### Rotary topic dial
- It holds the **topics of the open chapter**, not the chapters.
- A large circular dial on the left edge with only its right half visible. It is retractable by dragging or tapping its handle, and reachable by keyboard.
- A fixed pointer (a straight line at 3 o'clock) marks the selection.
- The user rotates it by dragging on touch or mouse, or with the mouse wheel. Arrow keys also work.
- **No click or button selects a topic.** When the dial settles, it snaps to the nearest detent and that topic loads. Wait about 250 ms so passing topics do not load.
- It rotates endlessly. With 18 topics, the detents are 20° apart. Keep labels upright.
- Every detent gives a tick: a small pointer flick, a click sound, and vibration where supported (`navigator.vibrate` is missing on iOS).
- Browsers block audio until a tap or key press, and scrolling does not count. Provide a sound toggle and never rely on sound alone.
- Wheel input rotates the dial only while the pointer is over it, so the page still scrolls normally.
- Use listbox semantics and a visible focus ring.
- On phones it stays a half dial on the left and retracts after a topic loads.

## 4. Technical approach
- Static HTML, CSS and vanilla ES modules with no build step, so it stays on GitHub Pages.
- SVG for diagrams. Add GSAP from a pinned CDN version only if CSS and `requestAnimationFrame` become unwieldy.
- Hash routes such as `#/assembly/sine-bar`. Keep old module URLs working or redirect them.

```
index.html
css/   tokens.css, layout.css
js/    router.js, dial.js, handwriter.js, quiz.js
chapters/assembly/
       manifest.js        (topic order, titles, icons, lessons)
       topics/<id>.js     (one per topic)
```

Each topic module exports `id`, `title`, `lessons`, `notes`, `quiz` and `mount(container, {reducedMotion})`. `mount` returns a cleanup function that stops all timers and listeners. A new chapter should need only a new folder.

## 5. Visual and motion rules
- Proposed look: a workshop engineering drawing, with a dark drafting surface, steel-grey parts and one amber accent. Offer a light theme too.
- Every topic has a moving, operable visual. A static picture does not count.
- Play a short demo on open, then respond to the user's input. Avoid unrelated looping motion behind text.
- Respect `prefers-reduced-motion`: show steps the user advances, with the same information.
- Every control works by touch and keyboard. Never rely on colour alone, and give each visual a text description.
- Label parts and units. Keep geometry and relationships correct.

## 6. Module 1 topics (18 dial positions)

| Lesson | Topic | Interaction | Must teach |
|---|---|---|---|
| 115 | Screws and fasteners | Drive a screw and see clamping | Machine, cap, set, self-tapping and stud types; set-screw points; engagement at least 1.5 × diameter; property classes |
| 116–118 | Screwdrivers, spanners, power tools | Match the tool; pull a torque wrench | Tool types and sizes, T = F × d, care |
| 119 | Locking devices | Vibrate joints with and without locks | Lock, sawn, self-locking, slotted, castle and grooved nuts; plates and washers |
| 120 | Keys and splines | Insert a key and drive a hub | Types, proportions, 1:100 taper, key puller |
| 121–122 | Special files | Choose a file for a shape | Each special file and its use |
| 123 | Templates and gauges | Overlay and measure | Template, screw pitch, radius, feeler and hole gauges |
| 124 | Slip gauges | Wring a stack to a target size | Grades 00, 0, I, II; M112, M103, M46 sets; care |
| 125 | Slip gauge applications | Assemble the accessories | Internal and external sizes, height, scribing, hole centres |
| 126 | Sine bar | Change the stack and watch the angle | sin θ = h / L; dial indicator check |
| 127 | Specification and quality | Accept or reject parts | Procedure and listed ISO standards |
| 128 | Lapping | Charge a lap and move the work | Lap materials, abrasives, vehicles, wet and dry |
| 129 | Surface finish | Morph a profile and read Ra | Roughness, waviness, N1–N12, instruments |
| 130 | Honing | Rotate and stroke to form cross-hatch | Stones, stroking methods, cutting fluid |
| 131 | Frosting | Scrape a pattern | Purpose (oil retention) and steps |
| 132–133 | Heat treatment | Heat, soak and cool steel | Structures; hardening, tempering colours, annealing, normalising |
| 134–135 | Surface hardening | Watch carbon penetrate | Pack, liquid and gas carburising; case-hardening stages |
| 136 | Tapers, keys, cotters | Drive a cotter and see the wedge | Key 1:100, pin 1:50, cotter 1:48 to 1:24, tool tapers |
| 137–138 | Protective coatings | Expose coated and bare parts | Non-metallic coatings, cladding, spraying, electroplating, galvanising |

Lesson numbers carry the prefix 2.1.

### Test values for calculators
- Sine bar, 200 mm at 25°: stack **84.52 mm**.
- Slip stack 44.8725 mm (M112): **1.0005 + 1.002 + 1.37 + 16.5 + 25**.
- Property class 5.8: tensile **500 N/mm²**, yield **400 N/mm²**.

### Source errors to verify, not copy
- The torque table gives M4 as 270 Nm, which is clearly wrong (likely 2.70 Nm).
- Tempering is defined as below 400 °C, but the table goes to 450–700 °C for toughening.
- The hardening temperature is given as both 30–50 °C and 30–60 °C above critical.
- Enamel baking at 80–100 °C is far too low for the glass-based enamel described.

Check these against a standard reference, and flag any unresolved value to the owner.

## 7. Calculation areas (every chapter)
Any section with mathematical calculation gets its own panel.

**Background:** solid black with white dots in an evenly spaced, symmetrical grid, centred in the panel. For example, `radial-gradient` dots with a 24 px pitch and `background-position: center`. Keep the dots faint enough that writing stays readable. It stays black in the light theme too.

**Handwriting:** calculations appear as if a person is writing them.
- Draw every letter, digit and symbol (=, ×, ÷, √, θ, fraction bars) stroke by stroke in natural order, using single-line SVG paths animated with `stroke-dashoffset`. A handwriting font that fades or wipes in does not count, and ordinary font outlines would only trace each letter's border.
- Vary stroke speed, baseline, spacing and pauses slightly. Pause longer before a result, then underline or box it.
- Build one reusable writer (`js/handwriter.js`) with a hand-drawn glyph set, so inputs that change still produce written working.
- Offer pause, replay, speed and "show all". With reduced motion, show the finished working.
- Put the same working in real text or MathML for screen readers.

In Module 1 this covers property class, torque, key proportions, slip-gauge build-up and sine bar.

## 8. Build order

| Phase | Deliverable | Done when |
|---|---|---|
| 1 | Shell, router, rotary dial, handwriting writer and dot-grid panel, sine bar topic | Works by mouse, touch and keyboard at 360 px and desktop. **Stop for owner review.** |
| 2 | Home page and chapter transition | All 8 chapters shown; unfinished ones marked "coming soon" but their existing pages stay reachable |
| 3 | Remaining 17 topics, in batches of 4–5 | Each has a visual, notes and quiz checked against the book |
| 4 | Accessibility and performance pass | No console errors, smooth on a mid-range phone, reduced motion verified |

## 9. Instructions for the implementer
- Work on a branch. Do not break the live site.
- Finish Phase 1 and get approval before building more.
- Do not start Modules 2–8.
- Report anything you could not verify or test.
