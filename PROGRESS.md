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
  - **Phase 1 — `chapters/01-assembly/01-screws-and-fasteners.html`** (Lesson 2.1.115 — complete PDF pages 1–4 transfer with 2 studio 3D renders in `chapters/01-assembly/assets/`, clamping/head/point/special-screw simulators, designation decoder, black dot-grid IS:1367 property class calculator, full chemical composition & nut mating tables, and zero quiz; *follow-up upgrade to individual rotatable axis-locked 3D models noted for later discussion*).
  - **Zero-dependency interactive 3D renderer (`js/mini3d.js`)** — lightweight Canvas 2D procedural 3D engine with Blinn-Phong lighting, fixed mechanical axis line, drag-to-spin with inertia, auto-spin respecting reduced motion, and Dark/Light theme adaptation.
  - **Phase 2 — `chapters/01-assembly/02-screwdrivers-spanners-power-tools.html`** (Lessons 2.1.116–118 — PDF pages 21–28 / printed pages 5–12: 9 axis-locked rotatable 3D tools, screwdriver specification/fit simulator & precautions, 8-piece open-end vs ring spanner comparison, special-purpose spanners, adjustable spanner pull-direction simulator, pneumatic/power tools, bolt preload & incremental tightening sequence, `T = F × L` lever simulator + black dot-grid handwritten calculation panel, torque table correcting M4 `270 Nm` → `2.70 N·m*`, 10-item care/maintenance checklist & 6 wear parts; zero quiz).
  - **Dialer responsiveness & extended hit-zone update** — instant `pointerdown` open on `.dialer-mini` (zero click delay) and expanded drag/hold/wheel hit zone covering the floating topic names while keeping zero background behind names.
- **Next Up:**
  - **Phase 3:** `chapters/01-assembly/03-locking-devices.html` (Lesson 2.1.119 — starts PDF page 29: lock nuts, sawn/slotted/castle/grooved nuts, locking plates, spring washers, vibration simulation).
  - Followed strictly in order by Phases 4–18 (one topic per phase), plus revisiting Phase 1 (`01-screws-and-fasteners.html`) to replace static 3D JPEGs with individual rotatable axis-locked 3D screw models when requested.

---

## Issues Encountered Earlier & How They Were Solved

| Area | Issue | Root Cause | Solution Applied |
|---|---|---|---|
| Rotary dial labels | Topic labels appeared ~340 px too high and clipped behind header. | `.dial-labels` used `top: 0` instead of `top: 50%` (unlike rotor/pointer). | Set `.dial-labels` to `top: 50%` so labels share the exact wheel vertical center. |
| Mobile open handle | At `360px`, handle extended under the 15 px vertical scrollbar. | Rail width used `100vw` (which includes classic scrollbars). | Switched to percentage sizing and compact semicircular dimensions inside client width. |
| Dialer glitching & reflow | Dragging/spinning stuttered and jittered mid-frame. | Forced reflow (`void el.offsetWidth`), changing `font-size`/`padding`/`border` on `.is-active`, unbatched DOM/ARIA writes. | Coalesced updates via `requestAnimationFrame`, froze label box metrics, switched flick to WAAPI (`element.animate`), guarded ARIA updates on index change only. |
| Dialer background behind names | Large dark semicircle extended behind all topic text names. | Outer housing SVG filled the full `outerR` semicircle instead of only the rotating wheel disc. | Removed outer filled housing disc; kept machined disc background strictly on the inner rotating wheel (`wheelR`), letting topic names float with zero background fill and a subtle text-shadow halo. |
| Dialer open delay | Noticeable lag after tapping the miniature left-edge orb before expansion began. | Opened on `click` (delayed after touch/pointer release) with a `60ms` `setTimeout` focus call and slow `scale(0.09)` transition. | Switched `.dialer-mini` to `pointerdown` (retaining `click` for keyboard `detail === 0`), removed the `60ms` timeout, added `touch-action: manipulation`, started expansion from `scale(0.3)`, and tuned transition to `180–195ms`. |
| Dialer small interaction zone | Users could only drag/scroll on the narrow rotating wheel disc, not directly on topic names. | `.dialer-surface` bounds only wrapped the wheel radius while `.dialer-option` labels overflowed with `pointer-events: none`. | Expanded `.dialer-surface` width/height across the full semicircular label fan (`border-radius: 0 999px 999px 0`, transparent background) while keeping `.dialer-housing-svg` centered and leaving outside clicks free to auto-collapse. |
| Left vertical cutoff line | Straight empty vertical strip cut along the left side of topic pages. | `.topic-page-main` had asymmetric `padding-left: 32px/40px` reserved for the old handle. | Restored symmetric padding (`20px` desktop, `12px` mobile) so topic cards span cleanly edge-to-edge. |
| Solve-mode input stuck visible | Switching `Find angle θ` → `Find stack h` left the numeric height input visible. | `.control-group { display: flex }` overrode browser default `[hidden] { display: none }`. | Added global `[hidden] { display: none !important; }`. |
| Topic switch stutter | Swapping `<iframe src>` tore down the old page and flashed blank while loading. | Single iframe destroyed previous frame before next finished painting. | Built a warm LRU pool (up to 6 stacked iframes) preloading neighbors and crossfading `opacity` only after `load` + double `rAF`. |
| Console 404 error | Browser logged 404 for `/favicon.ico`. | No favicon declared in `index.html`. | Embedded an inline SVG data-URI drafting icon favicon. |
| Sine bar SVG overlaps | `L = 200 mm` overlapped `θ = 25°`, `WORKPIECE` overlapped DTI stem, `Roller A` hit bar overhang. | Labels anchored too close to shared coordinates. | Placed `WORKPIECE` strictly inside polygon, `L` inside a pill badge clear of `θ`, and `Roller A` left of overhang. |
| Status banner wrapping | `<strong>` broke awkwardly onto two lines in narrow column. | Inline nodes sat directly inside a `display: flex` container. | Wrapped banner content inside a single `<span>`. |
| Quiz & workflow mismatch | Built Sine bar before Topic 01, put quiz inside topic, used side branch. | Followed initial draft plan before updated owner instructions. | Merged & deleted side branch (`main` only), removed topic quiz, reordered plan to Phase 1 = Topic 01, moved `chapters/01-assembly/` folder tree. |
| Mobile topbar crowding | Truncated `Fitter Trade...` title on `360px` chapter view. | Too many items shown inside narrow topbar. | Hidden `.brand-title` inside `<640px` chapter view and moved legacy link to a compact topbar icon. |
| Phase 2 M4 torque misprint | Printed torque table lists `M4` as `270 Nm`. | Source PDF typographical error (missing decimal point, p. 27 / printed p. 11). | Displayed `2.70 N·m*` with explicit inline note referencing the original printed `270 Nm`. |
| Phase 2 3D mesh & SVG polish | Inverted lathe/prism cylinder shading (`Socket`, `Air wrench`, `Std driver`), gap on `Adjustable` jaw/worm, accidental text selection on canvas drag, and `F = 100 N` label clip in `#tq-svg`. | `addLatheY`/`addPrismY` wound triangles inward; worm screw centered at `x=0`; missing `user-select: none` on canvas; `#tq-svg` height `240` too tight at max force. | Flipped `addLatheY`/`addPrismY` winding outward with `cx, cz` offset, rebuilt forged adjustable head/seated jaw/worm + recessed socket bore cap, added `user-select: none` & `preventDefault()` on drag, expanded `#tq-svg` `viewBox` to `740×272`, and crisped Light-mode `--dial-name-halo`. |

---

## Potential Future Issues to Watch For (Not Yet Fixed)

1. **iOS Safari haptics:** `navigator.vibrate()` is unsupported on iOS Safari; ticks remain visual-only (pointer flick) on iPhones/iPads. Real Android haptic motor intensity (`10 ms`) also still needs physical device testing.
2. **Iframe pool memory on low-RAM phones:** Keeping 6 warm iframes alive simultaneously works smoothly for light SVG/HTML/Canvas pages, but if future topics run continuous offscreen `requestAnimationFrame` auto-spin loops, pause hidden iframe render loops via `fitter:visibility` messages.
3. **Canvas 2D painter's-algorithm sorting on complex 3D assemblies:** `js/mini3d.js` sorts faces by average depth (painter's algorithm) rather than using a hardware Z-buffer. It is fast, offline-safe, and immune to WebGL context limits, but complex interlocking assemblies with long intersecting faces (e.g. planetary gearboxes, mated shaft-hub-keyways, or dense helical screw threads) could show occasional face-order clipping/Z-fighting if faces overlap or span vastly different lengths—subdivide long faces or keep meshes non-intersecting.
4. **Phase 1 static 3D renders upgrade:** `chapters/01-assembly/01-screws-and-fasteners.html` currently uses two static generated 3D JPEG renders (`assets/fasteners-3d.jpg`, `assets/set-screw-points-3d.jpg`). Per owner note, upgrade those to individual rotatable axis-locked 3D screw models (using `js/mini3d.js` or a shared screw geometry module) in a follow-up revision when requested.
5. **Cross-iframe `localStorage` & `file://` limits:** ES modules and `postMessage` origin checks require HTTP (`http://` or `https://`). Opening HTML files directly over `file://` will break module imports and theme sync.
6. **Known PDF printing errors (verify before coding those phases):**
   - **Phase 15 (2.1.132–133):** Tempering defined below `400 °C` while table reaches `450–700 °C` (toughening); hardening temperature listed as both `30–50 °C` and `30–60 °C` above critical.
   - **Phase 18 (2.1.137–138):** Enamel baking listed as `80–100 °C` (too low for glass-based enamel).
7. **Dialer label legibility over bright/busy charts:** With no background behind the topic names, labels rely on text-shadow halos; when floating directly over dense high-contrast diagrams or tables in Light mode, faint overlap can happen until minimized or scrolled.
8. **Raster 3D image sizes & GitHub Pages bandwidth:** Adding high-res generated raster renders across 18 topics (and Modules 2–8) could inflate repo/page size; prefer procedural `js/mini3d.js` rotatable models or compressed WebP.
9. **Screen reader / accessibility testing:** SVG mechanisms, 3D canvases, and custom MathML mirrors have semantic attributes, but have not yet been audited with live VoiceOver / TalkBack or a real keyboard-only pass across all future topics.
10. **Live `09-sine-bar.html` audit:** Built earlier before Phase 1–8; revisit in Phase 9 to verify every PDF sentence, figure (`Fig 1–6` on p. 37–39), and classroom exercise is covered completely, including rotatable 3D if desired.
11. **PDF copy/OCR quirks (check visual renders every phase):** `pdftotext` occasionally drops figure labels, arrows, or superscripts (e.g. `450` instead of `45°`, `RE° C` instead of `°C`); always inspect rendered PDF PNGs alongside extracted text.
12. **Service worker / offline caching:** Large GitHub Pages sites studied on mobile data would benefit from optional offline caching in a later pass—especially keeping asset versions cache-busted cleanly.
