# Project Progress & Issue Log — Fitter Trade Theory (2nd Year)

This file tracks **what is completed**, **what comes next**, **issues we encountered and solved**, and **potential future issues to keep in mind** (logged for awareness only—not proactively patched ahead of schedule).

---

## Phases 1–5 textbook review

- The five lesson viewers provide 52 model selections plus five point variants, with adjustable magnification, end views and manual motion control. Students can open the corresponding printed page, enlarge it or open the original PDF.
- Printed pages 1–25 correspond to PDF pages 17–41. Each page preview is fetched only when requested. The printed tables and schematic demonstrations serve as study aids. Approved joint specifications and drawings govern workshop settings.
- The file matcher covers all 11 figures. The key calculator distinguishes practice diameters from the printed examples. The vibration illustration explains restraint without presenting simulated displacement as test data.
- Phase 6 remains available. Phase 7 has not started.

## Midnight and silver refinement

- Module icons move around fixed SVG pivots before navigation. The shell waits for the incoming model, fades between pages and restores the original card position on return.
- All seven live lessons begin with the 3D stage. The sine bar setup follows its model. The drawing buffer tracks display density and touch zoom.
- The dial uses one numbered toggle and localized blur behind labels. Calculations use a solid black panel. Future strokes stay hidden until playback reaches them.
- The earlier appearance and dial decisions below are retained as project history.

## Graphite workshop redesign

- The homepage, live topics, pending topics, and legacy pages share the graphite and warm paper themes. The course cover uses an original workshop illustration.
- The rotary dial keeps its bounded 18-topic range and fixed pointer. It no longer draws a rule beneath the labels. Its input, inertia, and snap share one animation frame scheduler.
- The shell waits for lesson readiness before switching visible frames. It keeps at most four frames, warms adjacent lessons, and offers a retry if a page fails to initialize.
- Phase 1 now has six fasteners and five set-screw points in the shared Three.js studio. The other live topics keep their model inventories and teaching diagrams, with additional demonstrations for driver engagement, wrench use, jam nuts and key seating, and a filing stroke. The sine-bar preview has a 3D view synchronized with its existing controls.
- The studio pauses when hidden, releases replaced geometry, and offers a labeled projection of the selected model on devices without WebGL.

## Current Status
- **Active branch:** `main` only (all commits & pushes go directly to `main`, deploying automatically to GitHub Pages).
- **Architecture:** 8-module interactive Home menu (`index.html`) → expanding card transition → warm LRU `<iframe>` crossfade pool + bounded morphing half-circle dialer (`js/dial.js`) → numbered folder tree (`chapters/01-assembly/*.html`).
- **Completed:**
  - Shell, hash router (`js/router.js`), midnight and light theme sync, inline SVG favicon.
  - Solid black single-line SVG handwriting calculation engine (`js/handwriter.js`) with playback controls and MathML mirror.
  - Interactive 8-module Home menu with hover/focus/tap SVG mechanisms + expanding transition.
  - Bounded morphing half-circle dialer expanding from a miniature left-edge orb (`30×60 px`), mobile-only haptic vibration (`navigator.vibrate(10)`, zero audio/sound toggle), auto-collapse on main screen interaction, a frosted backing behind the topic names and one numbered toggle.
  - Top-bar **Legacy icon button** (replaces inline legacy links/buttons on cards and topic pages).
  - Zero-shutter warm `<iframe>` pool (up to 4 frames with GPU opacity crossfade).
  - `chapters/01-assembly/09-sine-bar.html` (early interactive preview built out of order; quiz removed).
  - **Phase 1 — `chapters/01-assembly/01-screws-and-fasteners.html`** (Lesson 2.1.115 — printed pages 1–4 with six fasteners and five set-screw points, clamping/head/point/special-screw simulators, designation decoder, plain black IS:1367 property class calculator, full chemical composition & nut mating tables, and zero quiz).
  - **Zero-dependency interactive 3D renderer (`js/mini3d.js`)** — lightweight Canvas 2D procedural 3D engine with Blinn-Phong lighting, fixed mechanical axis line, drag-to-spin with inertia, auto-spin respecting reduced motion, and Dark/Light theme adaptation.
  - **Phase 2 — `chapters/01-assembly/02-screwdrivers-spanners-power-tools.html`** (Lessons 2.1.116–118 — PDF pages 21–28 / printed pages 5–12: 12 rotatable 3D tools, screwdriver specification/fit simulator & precautions, 8-piece open-end vs ring spanner comparison, special-purpose spanners, adjustable spanner pull-direction simulator, pneumatic/power tools, bolt preload & incremental tightening sequence, `T = F × L` lever simulator + plain black handwritten calculation panel, torque table flagging the unconfirmed M4 value, 10-item care/maintenance checklist & 6 wear parts; zero quiz).
  - **Dialer responsiveness & extended hit-zone update** — instant `pointerdown` open on `.dialer-mini` (zero click delay) and expanded drag/hold/wheel hit zone covering the floating topic names with a local blur behind names.
  - **Photorealistic smooth WebGL 3D studio engine (`js/studio3d.js` + `js/vendor/`)** — vendored Three.js r170 (`three.module.min.js`, `RoomEnvironment.js`, MIT license, offline-safe, zero CDN), brushed/lathe-turned/knurled/stippled PBR textures, continuous helical threads, CNC chamfered hex nuts, spline-fluted handles, ACES tone mapping, softbox studio reflections, and `fitter:visibility` pause hook in `js/app.js`.
  - **Phase 2 upgraded to photorealistic smooth 3D** — 12 tools in `02-screwdrivers-spanners-power-tools.html` rebuilt with rounded bevels, knurling, smooth flutes, and zero faceted edges.
  - **Phase 3 — `chapters/01-assembly/03-locking-devices.html`** (Lesson 2.1.119 — PDF pages 29–30 / printed pages 13–14: all 11 smooth 3D locking device assemblies rotating on fixed vertical axis, live vibration loosening simulator, split-pin Fig 5 designation builder + Fig 6 4-use gallery, and complete locking reference table; zero quiz).
  - **Phase 4 — `chapters/01-assembly/04-keys-and-splines.html`** (Lesson 2.1.120 — PDF pages 31–39 / printed pages 15–23: 12 key, spline and serration models, live proportions calculator + plain black handwriting for all 5 PDF formulas/examples, Fig 3 feather-key fits, 5-step key puller Fig 20 walkthrough, IS 2048–1983 key forms A–J, and complete Tables 1–4 with flagged Table 2/p. 21 errata; zero quiz).
  - **Phase 5 — `chapters/01-assembly/05-special-files.html`** (Lessons 2.1.121–122 — PDF pages 40–41 / printed pages 24–25: 11 smooth studio 3D special files, live animated profile-to-workpiece contour matcher, rasp/abrasive/Dreadnought notes, and comparison table; zero quiz).
  - **Phase 6 — `chapters/01-assembly/06-templates-and-gauges.html`** (Lesson 2.1.123, PDF pages 42–46, printed pages 26–30). Five 3D tools demonstrate blade selection, duct checking and two-point contact. Interactive drawings cover profiles, smoke-cowl developments, the square-to-round transition, thread forms, radii and fillets. The clearance exercise combines the 13 leaves in BIS Set No. 4 with a handwritten total. The bore exercise transfers measurements at three depths.
- **Next Up**
  - **Phase 7 — Slip gauges** (Lesson 2.1.124, starting on PDF page 47). Build the M112, M103 and M46 sets, wringing demonstrations, grades and care instructions.
  - Follow with Phases 8–18 in order.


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
| Phase 2 torque table | The M4 row on printed p. 11 reads `270 Nm`. | The source gives no confirmed correction. | Flagged the discrepancy and removed the unsupported alternative. |
| Phase 2 3D mesh & SVG polish | Inverted lathe/prism cylinder shading (`Socket`, `Air wrench`, `Std driver`), gap on `Adjustable` jaw/worm, accidental text selection on canvas drag, and `F = 100 N` label clip in `#tq-svg`. | `addLatheY`/`addPrismY` wound triangles inward; worm screw centered at `x=0`; missing `user-select: none` on canvas; `#tq-svg` height `240` too tight at max force. | Flipped `addLatheY`/`addPrismY` winding outward with `cx, cz` offset, rebuilt forged adjustable head/seated jaw/worm + recessed socket bore cap, added `user-select: none` & `preventDefault()` on drag, expanded `#tq-svg` `viewBox` to `740×272`, and crisped Light-mode `--dial-name-halo`. |
| Faceted / blocky 3D edges | Owner requested realistic smooth edge-free 3D matching Phase 1's render quality for Phase 2, Phase 3, and beyond. | Canvas 2D flat polygon fills (`js/mini3d.js`) cannot perform per-pixel PBR shading, env-map reflections, normal/knurl mapping, or smooth beveled fillets. | Vendored Three.js r170 locally into `js/vendor/` (zero CDN), built `js/studio3d.js` with `RoomEnvironment` + studio softboxes, procedural PBR maps, smooth helical threads, CNC chamfered hex nuts, filleted `ExtrudeGeometry` bevels, and `fitter:visibility` pause integration across warm-pooled iframes. |
| WebGL QA polish (Phase 2 & 3) | Slight top/bottom edge grazing on tall tools/bolts, bright chrome highlight clipping, Simmonds blue nylon insert recessed, and vertical split-pin flare on Castle/Slotted nuts. | Initial `camDist`, `exposure: 1.08`, collar rim height, and single-axis `rotation.z` Euler flare. | Added `center=false` option to `makeBeveledExtrude`, tuned `camDist`, lowered `toneMappingExposure` to `0.90` & key intensity to `1.65`, lowered Simmonds steel lip to expose blue nylon collar, and rotated split pins `set(π/2, 0, π/2)` for accurate horizontal flare. |
| Phase 4 forms and limits | The figures repeat TYPE F and the keyway table contains ambiguous tolerances. | Printed pp. 21–22. | Kept the printed entries with a warning and linked the original pages. |
| Phase 5 PDF Dreadnought note | Under *Dread naught file (Fig 9)* on p. 25, PDF prints the generic file definition and duplicates a sentence under rasps. | Source PDF editorial artifact on printed p. 25. | Preserved the PDF's exact general definition, rasp clearance explanation, and abrasive note, while adding a clear trade note explaining Dreadnought curved milled teeth. |

---

## Potential Future Issues to Watch For (Not Yet Fixed)

1. **iOS Safari haptics:** `navigator.vibrate()` is unsupported on iOS Safari; the wheel remains visual-only on iPhones/iPads. Real Android haptic motor intensity (`10 ms`) also still needs physical device testing.
2. **Iframe pool memory on low-RAM phones:** The pool now warms at most four frames. WebGL work pauses on hidden stages. Continue to check frame memory when adding more substantial topics.
3. **Canvas 2D painter's-algorithm sorting on complex 3D assemblies:** `js/mini3d.js` sorts faces by average depth (painter's algorithm) rather than using a hardware Z-buffer. It is fast, offline-safe, and immune to WebGL context limits, but complex interlocking assemblies with long intersecting faces (e.g. planetary gearboxes, mated shaft-hub-keyways, or dense helical screw threads) could show occasional face-order clipping/Z-fighting if faces overlap or span vastly different lengths—subdivide long faces or keep meshes non-intersecting.
4. **Model scale** The assemblies illustrate fit and motion. Do not take manufacturing dimensions from the rendered parts.
5. **Cross-iframe `localStorage` & `file://` limits:** ES modules and `postMessage` origin checks require HTTP (`http://` or `https://`). Opening HTML files directly over `file://` will break module imports and theme sync.
6. **Known PDF printing errors (verify before coding those phases):**
   - **Phase 15 (2.1.132–133):** Tempering defined below `400 °C` while table reaches `450–700 °C` (toughening); hardening temperature listed as both `30–50 °C` and `30–60 °C` above critical.
   - **Phase 18 (2.1.137–138):** Enamel baking listed as `80–100 °C` (too low for glass-based enamel).
7. **Dialer label legibility** — Addressed with a local translucent surface and blur behind topic labels.
8. **Raster 3D image sizes & GitHub Pages bandwidth:** Adding high-res generated raster renders across 18 topics (and Modules 2–8) could inflate repo/page size; prefer procedural `js/mini3d.js` rotatable models or compressed WebP.
9. **Screen reader / accessibility testing:** SVG mechanisms, 3D canvases, and custom MathML mirrors have semantic attributes, but have not yet been audited with live VoiceOver / TalkBack or a real keyboard-only pass across all future topics.
10. **Live `09-sine-bar.html` audit:** Built earlier before Phase 1–8; revisit in Phase 9 to verify every PDF sentence, figure (`Fig 1–6` on p. 37–39), and classroom exercise is covered completely, including the new rotatable preview.
11. **PDF copy/OCR quirks (check visual renders every phase):** `pdftotext` occasionally drops figure labels, arrows, or superscripts (e.g. `450` instead of `45°`, `RE° C` instead of `°C`); always inspect rendered PDF PNGs alongside extracted text.
12. **Service worker / offline caching:** Large GitHub Pages sites studied on mobile data would benefit from optional offline caching in a later pass—especially keeping asset versions cache-busted cleanly.
