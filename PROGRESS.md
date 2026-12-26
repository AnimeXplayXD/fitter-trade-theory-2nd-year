# Project Progress & Issue Log — Fitter Trade Theory (2nd Year)

This file tracks **what is completed**, **what comes next**, **issues we encountered and solved**, and **potential future issues to keep in mind** (logged for awareness only—not proactively patched ahead of schedule).

---

## Current Status
- **Active branch:** `main` only (all commits & pushes go directly to `main`, deploying automatically to GitHub Pages).
- **Architecture:** 8-module interactive Home menu (`index.html`) → expanding card transition → warm LRU `<iframe>` crossfade pool + bounded morphing half-circle dialer (`js/dial.js`) → numbered folder tree (`chapters/01-assembly/*.html`).
- **Completed:**
  - Shell, hash router (`js/router.js`), Dark drafting / Light vellum theme sync, inline SVG favicon.
  - Black dot-grid single-line SVG handwriting calculation engine (`js/handwriter.js`) with playback controls and MathML mirror.
  - Interactive 8-module Home menu with hover/focus/tap SVG mechanisms + expanding transition.
  - Bounded morphing half-circle dialer expanding from a miniature left-edge orb (`30×60 px`), mobile-only haptic vibration (`navigator.vibrate(10)`, zero audio/sound toggle), auto-collapse on main screen interaction, **no background behind topic names**, **no full-screen blur/dim**.
  - Top-bar **Legacy icon button** (replaces inline legacy links/buttons on cards and topic pages).
  - Zero-shutter warm `<iframe>` pool (up to 6 preloaded frames with GPU opacity crossfade).
  - `chapters/01-assembly/09-sine-bar.html` (early interactive preview built out of order; quiz removed).
  - **Phase 1 — `chapters/01-assembly/01-screws-and-fasteners.html`** (Lesson 2.1.115 — complete PDF pages 1–4 transfer with 2 studio 3D renders in `chapters/01-assembly/assets/`, clamping/head/point/special-screw simulators, designation decoder, black dot-grid IS:1367 property class calculator, full chemical composition & nut mating tables, and zero quiz).
- **Next Up:**
  - **Phase 2:** `chapters/01-assembly/02-screwdrivers-spanners-power-tools.html` (Lessons 2.1.116–118 — full PDF transfer including torque table verification, tool types, power tools, care, and black dot-grid `T = F × d` calculations).
  - Followed strictly in order by Phases 3–18 (one topic per phase).

---

## Issues Encountered Earlier & How They Were Solved

| Area | Issue | Root Cause | Solution Applied |
|---|---|---|---|
| Rotary dial labels | Topic labels appeared ~340 px too high and clipped behind header. | `.dial-labels` used `top: 0` instead of `top: 50%` (unlike rotor/pointer). | Set `.dial-labels` to `top: 50%` so labels share the exact wheel vertical center. |
| Mobile open handle | At `360px`, handle extended under the 15 px vertical scrollbar. | Rail width used `100vw` (which includes classic scrollbars). | Switched to percentage sizing and compact semicircular dimensions inside client width. |
| Dialer glitching & reflow | Dragging/spinning stuttered and jittered mid-frame. | Forced reflow (`void el.offsetWidth`), changing `font-size`/`padding`/`border` on `.is-active`, unbatched DOM/ARIA writes. | Coalesced updates via `requestAnimationFrame`, froze label box metrics, switched flick to WAAPI (`element.animate`), guarded ARIA updates on index change only. |
| Dialer background behind names | Large dark semicircle extended behind all topic text names. | Outer housing SVG filled the full `outerR` semicircle instead of only the rotating wheel disc. | Removed outer filled housing disc; kept machined disc background strictly on the inner rotating wheel (`wheelR`), letting topic names float with zero background fill and a subtle text-shadow halo. |
| Left vertical cutoff line | Straight empty vertical strip cut along the left side of topic pages. | `.topic-page-main` had asymmetric `padding-left: 32px/40px` reserved for the old handle. | Restored symmetric padding (`20px` desktop, `12px` mobile) so topic cards span cleanly edge-to-edge. |
| Solve-mode input stuck visible | Switching `Find angle θ` → `Find stack h` left the numeric height input visible. | `.control-group { display: flex }` overrode browser default `[hidden] { display: none }`. | Added global `[hidden] { display: none !important; }`. |
| Topic switch stutter | Swapping `<iframe src>` tore down the old page and flashed blank while loading. | Single iframe destroyed previous frame before next finished painting. | Built a warm LRU pool (up to 6 stacked iframes) preloading neighbors and crossfading `opacity` only after `load` + double `rAF`. |
| Console 404 error | Browser logged 404 for `/favicon.ico`. | No favicon declared in `index.html`. | Embedded an inline SVG data-URI drafting icon favicon. |
| Sine bar SVG overlaps | `L = 200 mm` overlapped `θ = 25°`, `WORKPIECE` overlapped DTI stem, `Roller A` hit bar overhang. | Labels anchored too close to shared coordinates. | Placed `WORKPIECE` strictly inside polygon, `L` inside a pill badge clear of `θ`, and `Roller A` left of overhang. |
| Status banner wrapping | `<strong>` broke awkwardly onto two lines in narrow column. | Inline nodes sat directly inside a `display: flex` container. | Wrapped banner content inside a single `<span>`. |
| Quiz & workflow mismatch | Built Sine bar before Topic 01, put quiz inside topic, used side branch. | Followed initial draft plan before updated owner instructions. | Merged & deleted side branch (`main` only), removed topic quiz, reordered plan to Phase 1 = Topic 01, moved `chapters/01-assembly/` folder tree. |
| Mobile topbar crowding | Truncated `Fitter Trade...` title on `360px` chapter view. | Too many items shown inside narrow topbar. | Hidden `.brand-title` inside `<640px` chapter view and moved legacy link to a compact topbar icon. |

---

## Potential Future Issues to Watch For (Not Yet Fixed)

1. **iOS Safari haptics:** `navigator.vibrate()` is unsupported on iOS Safari; ticks remain visual-only (pointer flick) on iPhones/iPads. Real Android haptic motor intensity (`10 ms`) also still needs physical device testing.
2. **Iframe pool memory on low-RAM phones:** Keeping 6 warm iframes alive simultaneously works smoothly for light SVG/HTML pages, but if future topics embed heavy WebGL/Three.js scenes or large raster images, memory usage could climb—consider reducing `MAX_WARM_FRAMES` or pausing offscreen `requestAnimationFrame` loops via `fitter:visibility` messages.
3. **Cross-iframe `localStorage` & `file://` limits:** ES modules and `postMessage` origin checks require HTTP (`http://` or `https://`). Opening HTML files directly over `file://` will break module imports and theme sync.
4. **Known PDF printing errors (verify before coding those phases):**
   - **Phase 2 (2.1.116–118):** Torque table prints M4 as `270 Nm` (likely `2.70 Nm`).
   - **Phase 15 (2.1.132–133):** Tempering defined below `400 °C` while table reaches `450–700 °C` (toughening); hardening temperature listed as both `30–50 °C` and `30–60 °C` above critical.
   - **Phase 18 (2.1.137–138):** Enamel baking listed as `80–100 °C` (too low for glass-based enamel).
5. **Dialer label legibility over bright/busy charts:** With no background behind the topic names, labels rely on text-shadow halos; when floating directly over dense high-contrast diagrams or tables in Light mode, faint overlap can happen until minimized or scrolled.
6. **Raster 3D image sizes & GitHub Pages bandwidth:** Adding multiple high-res generated PNG renders per topic across 18 topics (and later Modules 2–8) could inflate repo/page size; convert large renders to compressed WebP/optimized PNG if repo size grows fast.
7. **Screen reader / accessibility testing:** SVG mechanisms, 3D renders, and custom MathML mirrors have semantic attributes, but have not yet been audited with live VoiceOver / TalkBack or a real keyboard-only pass across all future topics.
8. **Live `09-sine-bar.html` audit:** Built earlier before Phase 1–8; revisit in Phase 9 to verify every PDF sentence, figure (`Fig 1–6` on p. 37–39), and classroom exercise is covered completely, including 3D renders if desired.
9. **PDF copy/OCR quirks (check visual renders every phase):** `pdftotext` occasionally drops figure labels, arrows, or superscripts (e.g. `450` instead of `45°`, `RE° C` instead of `°C`); always inspect rendered PDF PNGs alongside extracted text.
10. **Service worker / offline caching:** Large GitHub Pages sites studied on mobile data would benefit from optional offline caching in a later pass—especially keeping asset versions cache-busted cleanly.
