/**
 * Module 1 · Topic 09 — Sine Bar (Lesson 2.1.126)
 *
 * Interactive precision engineering drawing written in original words.
 * Exports: id, title, lessons, notes, quiz, mount(container, { reducedMotion })
 */

import { createHandwriter } from '../../../js/handwriter.js';
import { mountQuiz } from '../../../js/quiz.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Greedy M112 metric slip-gauge stack builder (integer ten-thousandths of mm).
 * Verified against 44.8725 mm => 1.0005 + 1.002 + 1.37 + 16.5 + 25.
 */
function buildM112Stack(targetMm) {
  let rem = Math.round(targetMm * 10000);
  if (rem < 10000) return [];
  const chosen = [];

  // 1) 0.0005 mm digit
  if (rem % 10 === 5 && rem >= 10005) {
    chosen.push(1.0005);
    rem -= 10005;
  }

  // 2) 0.001 – 0.009 mm series
  const thousandths = Math.round((rem % 100) / 10);
  if (thousandths > 0) {
    const blk = 10000 + thousandths * 10;
    if (rem >= blk) {
      chosen.push(blk / 10000);
      rem -= blk;
    }
  }

  // 3) 0.01 – 0.49 mm (1.01 to 1.49 series), aiming to leave a .0 or .5 remainder
  const hundredths = Math.round((rem % 5000) / 100);
  if (hundredths > 0) {
    const blk = 10000 + hundredths * 100;
    if (rem >= blk) {
      chosen.push(blk / 10000);
      rem -= blk;
    }
  }

  // 4) Large blocks (100, 75, 50, 25 mm)
  const largeBlocks = [1000000, 750000, 500000, 250000];
  for (const b of largeBlocks) {
    if (rem >= b) {
      const leftover = rem - b;
      // Prefer keeping >= 5000 (0.5 mm) if leftover isn't zero, so step 5 finishes cleanly
      if (leftover === 0 || leftover >= 5000) {
        chosen.push(b / 10000);
        rem = leftover;
      }
    }
  }

  // 5) 0.5 – 24.5 mm series (steps of 0.5)
  if (rem >= 5000) {
    const halfUnit = Math.round(rem / 5000) * 5000;
    if (halfUnit <= 245000) {
      chosen.push(halfUnit / 10000);
      rem -= halfUnit;
    } else {
      // Split into two blocks within 0.5–24.5 range if needed
      const first = Math.min(245000, halfUnit - 5000);
      chosen.push(first / 10000);
      rem -= first;
      if (rem >= 5000 && rem <= 245000) {
        chosen.push(rem / 10000);
        rem = 0;
      }
    }
  }

  // Sort thinnest first (standard wringing order: protectors / thin on top/ends or ascending)
  chosen.sort((a, b) => a - b);
  return chosen;
}

function fmtMm(v) {
  if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
  return Number(v.toFixed(4)).toString();
}

const STEPPER_STOPS = [
  {
    step: 1,
    label: '1. Datum & bar',
    text: 'Rest Roller A flat on the Grade 0/I surface plate. Standard bar length L is measured strictly centre-to-centre between identical hardened rollers.',
  },
  {
    step: 2,
    label: '2. Compute h',
    text: 'Using the right triangle sin θ = h / L, compute the slip-gauge height h beneath Roller B. For L = 200 mm at 25°, h = 84.52 mm.',
  },
  {
    step: 3,
    label: '3. Wring stack & clamp work',
    text: 'Wring M112 slip gauges cleanly under Roller B so the bar slopes by θ. Clamp the workpiece on the top face, parallel to the roller centres.',
  },
  {
    step: 4,
    label: '4. Sweep dial indicator',
    text: 'Slide the height gauge with a dial test indicator (DTI) across the top of the work. Equal reading (Δ = 0.00 mm) at both ends confirms the angle.',
  },
];

export const id = 'sine-bar';
export const title = 'Sine bar';
export const lessons = '2.1.126';

export const notes = [
  {
    heading: 'Operating principle',
    body: 'A sine bar forms the hypotenuse (L) of a right-angled triangle. Raising one roller on a wrung slip-gauge stack (h) tilts the top face by θ, where sin θ = h / L.',
  },
  {
    heading: 'Construction features',
    list: [
      'Stabilised, hardened chromium/alloy steel body with relief holes to cut weight and accept clamps.',
      'Two hardened, ground, lapped cylinders of identical diameter mounted symmetrically at distance L.',
      'Working top surface machined dead parallel to the line joining the roller centres.',
    ],
  },
  {
    heading: '45° accuracy limit',
    body: 'Avoid setting angles above 45°. As θ grows past 45°, sine changes more slowly, so even a tiny height error produces a large error in the resulting angle.',
  },
  {
    heading: 'Care & workshop rules',
    list: [
      'Use only on a true surface plate with a sensitive dial test indicator (DTI).',
      'Clean rollers and slip blocks before wringing; never hammer or drop the bar.',
      'Do not use for heavy cutting/machining forces — wipe dry and oil lightly after inspection.',
    ],
  },
];

export const quiz = [
  {
    question: 'Which trigonometric relation governs the setting of a sine bar?',
    options: [
      'tan θ = h / L',
      'sin θ = h / L',
      'cos θ = h / L',
      'sin θ = L / h',
    ],
    correctIndex: 1,
    explanation: 'The roller centre distance L is the hypotenuse and the slip-gauge height h is the opposite side, so sin θ = h / L.',
  },
  {
    question: 'What slip-gauge stack height (to 0.01 mm) sets a 200 mm sine bar to an angle of 25°? (sin 25° ≈ 0.4226)',
    options: [
      '42.26 mm',
      '84.52 mm',
      '93.26 mm',
      '181.26 mm',
    ],
    correctIndex: 1,
    explanation: 'h = L × sin θ = 200 × sin 25° = 200 × 0.422618 ≈ 84.52 mm.',
  },
  {
    question: 'Why are sine bars generally not recommended for angles greater than 45°?',
    options: [
      'The rollers cannot rotate past 45°.',
      'Slip gauges cannot be stacked taller than 100 mm.',
      'Small errors in slip-gauge height cause rapidly increasing angle errors above 45°.',
      'The relief holes lose clamping strength.',
    ],
    correctIndex: 2,
    explanation: 'Because the slope of sin θ (which is cos θ) gets smaller as θ approaches 90°, any Δh error amplifies into a much larger Δθ error.',
  },
  {
    question: 'When checking a tapered workpiece mounted on a sine bar, how do you confirm that the workpiece angle matches the set angle?',
    options: [
      'Sweep a dial test indicator across the top surface and adjust until both ends read zero difference.',
      'Measure only the tallest corner with a steel rule.',
      'Check that the slip gauges match the workpiece weight.',
      'Read the graduation directly on the side of the sine bar.',
    ],
    correctIndex: 0,
    explanation: 'When the sine bar cancels out the taper angle, the workpiece top face becomes strictly parallel to the surface plate, giving a constant DTI reading.',
  },
];

export function mount(container, { getReducedMotion = () => false } = {}) {
  container.innerHTML = '';

  const state = {
    mode: 'height', // 'height' | 'angle'
    L: 200,
    thetaDeg: 25,
    hInputMm: 84.52,
    workErrorDeg: 0, // -0.5 to +0.5 deg
    dtiPos: 0.25, // 0 (left end of work) to 1 (right end of work)
    showTriangle: true,
    activeStep: 1,
  };

  let demoRaf = 0;
  let sweepRaf = 0;
  let calcDebounce = 0;
  let dtiDragging = false;
  let dtiDragOffset = 0;
  let destroyed = false;
  let writer = null;
  let destroyQuiz = null;

  // --- Header ---
  const header = document.createElement('header');
  header.className = 'topic-header';
  header.innerHTML = `
    <div class="topic-meta-row">
      <span class="lesson-chip">Lesson ${lessons}</span>
      <span class="topic-meta-text">Module 01 · Topic 09 of 18 · Precision Angular Measurement</span>
    </div>
    <h1 class="topic-title">${title}</h1>
    <p class="topic-lead">Set exact angles using a sine bar and wrung slip gauges, then sweep a dial test indicator across the workpiece to verify flatness against the surface plate datum.</p>
  `;

  // --- Interactive Apparatus Sheet ---
  const appSheet = document.createElement('section');
  appSheet.className = 'sheet-card';
  appSheet.setAttribute('aria-label', 'Interactive sine bar simulation');

  const sheetHead = document.createElement('div');
  sheetHead.className = 'sheet-card-head';
  sheetHead.innerHTML = `
    <div class="sheet-card-title">Interactive Setup · DWG-SB-126</div>
    <div style="display:flex; gap:6px; flex-wrap:wrap;">
      <button type="button" class="seg-btn" id="sb-tri-toggle" aria-pressed="true">Right triangle</button>
      <button type="button" class="action-btn is-secondary" id="sb-sweep-btn" style="min-height:34px; padding:4px 10px; font-size:0.76rem;">Sweep DTI</button>
    </div>
  `;

  const viewport = document.createElement('div');
  viewport.className = 'diagram-viewport';

  const svg = svgEl('svg', {
    viewBox: '0 0 740 420',
    role: 'img',
    'aria-labelledby': 'sb-svg-title sb-svg-desc',
  });
  const svgTitle = svgEl('title', { id: 'sb-svg-title' });
  svgTitle.textContent = 'Interactive sine bar on a surface plate with slip-gauge stack and dial test indicator';
  const svgDesc = svgEl('desc', { id: 'sb-svg-desc' });
  svg.append(svgTitle, svgDesc);

  const defs = svgEl('defs');
  const hatch = svgEl('pattern', {
    id: 'sbPlateHatch',
    width: '10',
    height: '10',
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)',
  });
  hatch.appendChild(svgEl('line', {
    x1: '0', y1: '0', x2: '0', y2: '10',
    stroke: 'var(--datum-hatch)',
    'stroke-width': '1.6',
  }));
  const steelGrad = svgEl('linearGradient', { id: 'sbSteelGrad', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  steelGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--steel-hi)' }),
    svgEl('stop', { offset: '38%', 'stop-color': 'var(--steel-light)' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--steel-mid)' })
  );
  const rollerGrad = svgEl('radialGradient', { id: 'sbRollerGrad', cx: '35%', cy: '32%', r: '68%' });
  rollerGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--steel-hi)' }),
    svgEl('stop', { offset: '62%', 'stop-color': 'var(--steel-mid)' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--steel-dark)' })
  );
  defs.append(hatch, steelGrad, rollerGrad);
  svg.appendChild(defs);

  // Layer groups so z-order stays razor clean
  const plateLayer = svgEl('g');
  const triLayer = svgEl('g');
  const stackLayer = svgEl('g');
  const barLayer = svgEl('g');
  const workLayer = svgEl('g');
  const dtiLayer = svgEl('g');
  const annotLayer = svgEl('g');
  svg.append(plateLayer, triLayer, stackLayer, barLayer, workLayer, dtiLayer, annotLayer);

  viewport.appendChild(svg);

  // Readout strip
  const readoutStrip = document.createElement('div');
  readoutStrip.className = 'diagram-readout-strip';
  readoutStrip.innerHTML = `
    <div class="readout-cell">
      <div class="readout-label">Bar length L</div>
      <div class="readout-value" id="sb-out-L">200 mm</div>
    </div>
    <div class="readout-cell">
      <div class="readout-label">Angle θ</div>
      <div class="readout-value is-accent" id="sb-out-theta">25.00°</div>
    </div>
    <div class="readout-cell">
      <div class="readout-label">Slip stack h</div>
      <div class="readout-value is-accent" id="sb-out-h">84.52 mm</div>
    </div>
    <div class="readout-cell">
      <div class="readout-label">DTI reading</div>
      <div class="readout-value is-ok" id="sb-out-dti">0.00 mm</div>
    </div>
  `;

  // Controls
  const controlsGrid = document.createElement('div');
  controlsGrid.className = 'controls-grid';
  controlsGrid.innerHTML = `
    <div class="control-group">
      <div class="control-label-row">
        <span>Solve mode</span>
      </div>
      <div class="seg-group" role="group" aria-label="Calculation mode">
        <button type="button" class="seg-btn" data-mode="height" aria-pressed="true">Find stack h</button>
        <button type="button" class="seg-btn" data-mode="angle" aria-pressed="false">Find angle θ</button>
      </div>
    </div>

    <div class="control-group">
      <div class="control-label-row">
        <span>Sine bar size (L)</span>
        <span class="control-val" id="sb-lbl-L">200 mm</span>
      </div>
      <div class="seg-group" role="group" aria-label="Sine bar nominal length">
        <button type="button" class="seg-btn" data-length="100" aria-pressed="false">100 mm</button>
        <button type="button" class="seg-btn" data-length="200" aria-pressed="true">200 mm</button>
        <button type="button" class="seg-btn" data-length="250" aria-pressed="false">250 mm</button>
      </div>
    </div>

    <div class="control-group" id="sb-angle-group">
      <div class="control-label-row">
        <label for="sb-angle-range">Set angle θ</label>
        <span class="control-val" id="sb-lbl-angle">25.0°</span>
      </div>
      <input type="range" id="sb-angle-range" min="0" max="60" step="0.5" value="25">
    </div>

    <div class="control-group" id="sb-height-group" hidden>
      <div class="control-label-row">
        <label for="sb-height-input">Slip stack height h (mm)</label>
        <span class="control-val" id="sb-lbl-hmax">0 – 173 mm</span>
      </div>
      <input type="number" id="sb-height-input" class="num-input" min="0" max="200" step="0.01" value="84.52">
    </div>

    <div class="control-group">
      <div class="control-label-row">
        <label for="sb-err-range">Workpiece taper error</label>
        <span class="control-val" id="sb-lbl-err">0.00°</span>
      </div>
      <input type="range" id="sb-err-range" min="-0.5" max="0.5" step="0.05" value="0">
    </div>

    <div class="control-group">
      <div class="control-label-row">
        <label for="sb-dti-range">DTI position across work</label>
        <span class="control-val" id="sb-lbl-dti">25%</span>
      </div>
      <input type="range" id="sb-dti-range" min="0" max="100" step="1" value="25">
    </div>
  `;

  const presetRow = document.createElement('div');
  presetRow.className = 'preset-row';
  presetRow.innerHTML = `
    <span class="preset-label">Exam presets:</span>
    <button type="button" class="seg-btn" data-preset="200,25">200 mm · 25° (84.52 mm)</button>
    <button type="button" class="seg-btn" data-preset="100,30">100 mm · 30° (50.00 mm)</button>
    <button type="button" class="seg-btn" data-preset="250,15">250 mm · 15° (64.70 mm)</button>
  `;

  const statusBanner = document.createElement('div');
  statusBanner.className = 'status-banner is-ok';
  statusBanner.setAttribute('role', 'status');

  // Slip-gauge stack breakdown strip
  const stackBreakdown = document.createElement('div');
  stackBreakdown.className = 'stack-breakdown';
  stackBreakdown.innerHTML = `
    <div class="stack-title">Suggested M112 slip-gauge stack (wrung under Roller B)</div>
    <div class="block-pills" id="sb-block-pills"></div>
  `;

  // Stepper bar (gives reduced-motion users & learners clean step-by-step progression)
  const stepperBar = document.createElement('div');
  stepperBar.className = 'stepper-bar';
  const stepperBtnsWrap = document.createElement('div');
  stepperBtnsWrap.className = 'seg-group';
  stepperBtnsWrap.setAttribute('role', 'group');
  stepperBtnsWrap.setAttribute('aria-label', 'Setup steps');
  const stepperNote = document.createElement('div');
  stepperNote.className = 'stepper-note';

  const stepBtns = STEPPER_STOPS.map((st) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg-btn';
    b.style.minHeight = '30px';
    b.style.padding = '3px 8px';
    b.style.fontSize = '0.7rem';
    b.textContent = st.label;
    b.setAttribute('aria-pressed', String(st.step === state.activeStep));
    b.addEventListener('click', () => {
      cancelDemo();
      applyStep(st.step);
    });
    stepperBtnsWrap.appendChild(b);
    return b;
  });
  stepperBar.append(stepperBtnsWrap, stepperNote);

  appSheet.append(sheetHead, viewport, readoutStrip, controlsGrid, presetRow, statusBanner, stackBreakdown, stepperBar);

  // --- Black Dot-Grid Calculation Panel ---
  const calcWrap = document.createElement('div');

  // --- Exam Notes ---
  const notesSection = document.createElement('section');
  notesSection.setAttribute('aria-label', 'Exam notes');
  const notesHeading = document.createElement('h2');
  notesHeading.className = 'section-heading';
  notesHeading.textContent = 'Short Exam Notes';
  const notesGrid = document.createElement('div');
  notesGrid.className = 'notes-grid';
  notes.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'note-card';
    const h3 = document.createElement('h3');
    h3.textContent = item.heading;
    card.appendChild(h3);
    if (item.body) {
      const p = document.createElement('p');
      p.textContent = item.body;
      card.appendChild(p);
    }
    if (item.list) {
      const ul = document.createElement('ul');
      item.list.forEach((liText) => {
        const li = document.createElement('li');
        li.textContent = liText;
        ul.appendChild(li);
      });
      card.appendChild(ul);
    }
    notesGrid.appendChild(card);
  });
  notesSection.append(notesHeading, notesGrid);

  // --- Key Reference Values Table ---
  const tableHeading = document.createElement('h2');
  tableHeading.className = 'section-heading';
  tableHeading.textContent = 'Key Values to Remember';
  const tableWrap = document.createElement('div');
  tableWrap.className = 'table-scroll';
  tableWrap.innerHTML = `
    <table class="ref-table">
      <thead>
        <tr>
          <th>Angle θ</th>
          <th>sin θ</th>
          <th>h for 100 mm</th>
          <th>h for 200 mm</th>
          <th>h for 250 mm</th>
        </tr>
      </thead>
      <tbody>
        <tr><td class="mono">15°</td><td class="mono">0.2588</td><td class="mono">25.88 mm</td><td class="mono">51.76 mm</td><td class="mono">64.70 mm</td></tr>
        <tr><td class="mono">25°</td><td class="mono">0.4226</td><td class="mono">42.26 mm</td><td class="mono"><strong>84.52 mm</strong></td><td class="mono">105.65 mm</td></tr>
        <tr><td class="mono">30°</td><td class="mono">0.5000</td><td class="mono">50.00 mm</td><td class="mono">100.00 mm</td><td class="mono">125.00 mm</td></tr>
        <tr><td class="mono">45° (max rec.)</td><td class="mono">0.7071</td><td class="mono">70.71 mm</td><td class="mono">141.42 mm</td><td class="mono">176.78 mm</td></tr>
      </tbody>
    </table>
  `;

  // --- Accessible Quiz ---
  const quizWrap = document.createElement('div');

  container.append(header, appSheet, calcWrap, notesSection, tableHeading, tableWrap, quizWrap);

  // Element references
  const triToggleBtn = sheetHead.querySelector('#sb-tri-toggle');
  const sweepBtn = sheetHead.querySelector('#sb-sweep-btn');
  const outL = readoutStrip.querySelector('#sb-out-L');
  const outTheta = readoutStrip.querySelector('#sb-out-theta');
  const outH = readoutStrip.querySelector('#sb-out-h');
  const outDti = readoutStrip.querySelector('#sb-out-dti');
  const lblL = controlsGrid.querySelector('#sb-lbl-L');
  const lblAngle = controlsGrid.querySelector('#sb-lbl-angle');
  const lblHMax = controlsGrid.querySelector('#sb-lbl-hmax');
  const lblErr = controlsGrid.querySelector('#sb-lbl-err');
  const lblDti = controlsGrid.querySelector('#sb-lbl-dti');
  const angleGroup = controlsGrid.querySelector('#sb-angle-group');
  const heightGroup = controlsGrid.querySelector('#sb-height-group');
  const angleRange = controlsGrid.querySelector('#sb-angle-range');
  const heightInput = controlsGrid.querySelector('#sb-height-input');
  const errRange = controlsGrid.querySelector('#sb-err-range');
  const dtiRange = controlsGrid.querySelector('#sb-dti-range');
  const blockPillsEl = stackBreakdown.querySelector('#sb-block-pills');
  const modeBtns = Array.from(controlsGrid.querySelectorAll('[data-mode]'));
  const lengthBtns = Array.from(controlsGrid.querySelectorAll('[data-length]'));
  const presetBtns = Array.from(presetRow.querySelectorAll('[data-preset]'));

  function getComputedValues() {
    if (state.mode === 'angle') {
      const clampedH = Math.max(0, Math.min(state.L * Math.sin(60 * DEG_TO_RAD), state.hInputMm));
      const sinVal = Math.min(1, clampedH / state.L);
      const theta = Math.asin(sinVal) * RAD_TO_DEG;
      return { L: state.L, hExact: clampedH, hRounded: Number(clampedH.toFixed(2)), thetaDeg: theta, sinVal };
    }
    const sinVal = Math.sin(state.thetaDeg * DEG_TO_RAD);
    const hExact = state.L * sinVal;
    return { L: state.L, hExact, hRounded: Number(hExact.toFixed(2)), thetaDeg: state.thetaDeg, sinVal };
  }

  function applyStep(stepNum) {
    state.activeStep = stepNum;
    stepBtns.forEach((b, idx) => {
      b.setAttribute('aria-pressed', String(idx + 1 === stepNum));
    });
    const info = STEPPER_STOPS[stepNum - 1];
    stepperNote.innerHTML = `<strong>STEP ${info.step}/4</strong>${info.text}`;

    if (stepNum === 1) {
      state.showTriangle = true;
      state.dtiPos = 0.25;
      dtiRange.value = '25';
    } else if (stepNum === 2) {
      state.showTriangle = true;
    } else if (stepNum === 3) {
      state.dtiPos = 0.1;
      dtiRange.value = '10';
    } else if (stepNum === 4) {
      state.dtiPos = 0.85;
      dtiRange.value = '85';
    }
    triToggleBtn.setAttribute('aria-pressed', String(state.showTriangle));
    renderApparatus();
  }

  // Geometry constants (all proportional so L and h stay geometrically truthful)
  const Y_BASE = 348;
  const ROLLER_R = 14;
  const AX = 136;
  const AY = Y_BASE - ROLLER_R;
  const PX_PER_MM = 1.08;
  const BAR_TOP_OFFSET = 32; // distance from roller centre line to top datum face

  let lastWorkGeom = { leftX: 160, rightX: 280, topLeftY: 220, topRightY: 220 };

  function renderApparatus() {
    const { L, hExact, hRounded, thetaDeg, sinVal } = getComputedValues();
    const rad = thetaDeg * DEG_TO_RAD;
    const barPx = L * PX_PER_MM;
    const bx = AX + barPx * Math.cos(rad);
    const by = AY - barPx * Math.sin(rad);
    const hPx = barPx * Math.sin(rad);
    const stackTopY = Y_BASE - hPx;

    // Update UI readouts
    outL.textContent = `${L} mm`;
    outTheta.textContent = `${thetaDeg.toFixed(2)}°`;
    outH.textContent = `${hRounded.toFixed(2)} mm`;
    lblL.textContent = `${L} mm`;
    lblAngle.textContent = `${thetaDeg.toFixed(1)}°`;
    lblHMax.textContent = `0 – ${(L * Math.sin(60 * DEG_TO_RAD)).toFixed(1)} mm`;
    lblErr.textContent = `${state.workErrorDeg >= 0 ? '+' : ''}${state.workErrorDeg.toFixed(2)}°`;
    lblDti.textContent = `${Math.round(state.dtiPos * 100)}%`;

    // DTI reading across a 100 mm span reference
    const spanMm = Math.min(L * 0.68, 120);
    const dtiDeltaMm = (state.dtiPos - 0.5) * spanMm * Math.tan(state.workErrorDeg * DEG_TO_RAD);
    const dtiSign = dtiDeltaMm > 0.004 ? '+' : '';
    outDti.textContent = `${dtiSign}${dtiDeltaMm.toFixed(2)} mm`;
    outDti.classList.toggle('is-ok', Math.abs(state.workErrorDeg) < 0.01);
    outDti.classList.toggle('is-warn', Math.abs(state.workErrorDeg) >= 0.01);

    svgDesc.textContent = `Sine bar of length ${L} millimetres set at ${thetaDeg.toFixed(2)} degrees with a ${hRounded.toFixed(2)} millimetre slip-gauge stack under the right roller. Dial test indicator positioned at ${Math.round(state.dtiPos * 100)} percent reads ${dtiDeltaMm.toFixed(2)} millimetres.`;

    // Status banner
    if (thetaDeg > 45.01) {
      statusBanner.className = 'status-banner is-warn';
      statusBanner.innerHTML = `<span><strong>⚠ Accuracy warning (&gt; 45°):</strong> Setting ${thetaDeg.toFixed(1)}° exceeds the 45° practical limit. Above 45°, small slip-gauge height errors cause much larger angle errors.</span>`;
    } else if (Math.abs(state.workErrorDeg) >= 0.01) {
      const adjustDir = state.workErrorDeg > 0 ? 'increase' : 'decrease';
      statusBanner.className = 'status-banner is-warn';
      statusBanner.innerHTML = `<span><strong>DTI shows taper error (${state.workErrorDeg > 0 ? '+' : ''}${state.workErrorDeg.toFixed(2)}°):</strong> The top of the workpiece is not parallel to the surface plate. Try sweeping the DTI — you would ${adjustDir} the slip stack to zero both ends.</span>`;
    } else {
      statusBanner.className = 'status-banner is-ok';
      statusBanner.innerHTML = `<span><strong>✓ Angle confirmed (≤ 45°):</strong> DTI reads 0.00 mm across the workpiece top surface, so the taper matches θ = ${thetaDeg.toFixed(2)}° (sin θ = ${sinVal.toFixed(4)}).</span>`;
    }

    // M112 slip-gauge blocks
    const blocks = hRounded >= 1 ? buildM112Stack(hRounded) : [];
    blockPillsEl.innerHTML = '';
    if (hRounded < 1) {
      blockPillsEl.innerHTML = `<span style="color:var(--text-muted); font-size:0.8rem;">Minimum single M112 gauge block is 1.0005 mm (below 1 mm, use a parallel riser block under both rollers).</span>`;
    } else if (blocks.length) {
      blocks.forEach((b, idx) => {
        if (idx > 0) {
          const plus = document.createElement('span');
          plus.style.color = 'var(--text-muted)';
          plus.textContent = '+';
          blockPillsEl.appendChild(plus);
        }
        const pill = document.createElement('span');
        pill.className = 'block-pill';
        pill.textContent = `${fmtMm(b)} mm`;
        blockPillsEl.appendChild(pill);
      });
      const eq = document.createElement('span');
      eq.style.color = 'var(--text-muted)';
      eq.textContent = '=';
      const res = document.createElement('span');
      res.className = 'block-pill is-result';
      const sum = blocks.reduce((a, b) => a + b, 0);
      res.textContent = `${sum.toFixed(2)} mm`;
      blockPillsEl.append(eq, res);
    }

    // ----- 1. Surface plate datum -----
    plateLayer.innerHTML = '';
    plateLayer.appendChild(svgEl('rect', {
      x: 24, y: Y_BASE, width: 692, height: 34, rx: 2,
      fill: 'var(--datum-fill)',
      stroke: 'var(--steel-light)',
      'stroke-width': 1.4,
    }));
    plateLayer.appendChild(svgEl('rect', {
      x: 25, y: Y_BASE + 5, width: 690, height: 28,
      fill: 'url(#sbPlateHatch)',
    }));
    plateLayer.appendChild(svgEl('line', {
      x1: 24, y1: Y_BASE, x2: 716, y2: Y_BASE,
      stroke: 'var(--steel-hi)', 'stroke-width': 2.2,
    }));
    // Feet
    plateLayer.appendChild(svgEl('rect', { x: 64, y: Y_BASE + 34, width: 58, height: 12, fill: 'var(--steel-dark)', stroke: 'var(--steel-mid)' }));
    plateLayer.appendChild(svgEl('rect', { x: 618, y: Y_BASE + 34, width: 58, height: 12, fill: 'var(--steel-dark)', stroke: 'var(--steel-mid)' }));

    const datumTxt = svgEl('text', {
      x: 38, y: Y_BASE + 22,
      fill: 'var(--text-secondary)',
      'font-family': 'var(--font-mono)',
      'font-size': '11',
      'font-weight': '600',
    });
    datumTxt.textContent = 'SURFACE PLATE (DATUM)';
    plateLayer.appendChild(datumTxt);

    // ----- 2. Slip-gauge stack under Roller B -----
    stackLayer.innerHTML = '';
    const stackW = 40;
    if (hPx > 1.5) {
      const displayBlocks = blocks.length ? blocks : [hRounded];
      const sumB = displayBlocks.reduce((a, b) => a + b, 0) || 1;
      let cursorY = Y_BASE;
      displayBlocks.forEach((bVal, idx) => {
        const bh = Math.max(3, (bVal / sumB) * hPx);
        const topY = idx === displayBlocks.length - 1 ? stackTopY : Math.max(stackTopY, cursorY - bh);
        const rectH = Math.max(1.5, cursorY - topY);
        stackLayer.appendChild(svgEl('rect', {
          x: (bx - stackW / 2).toFixed(2),
          y: topY.toFixed(2),
          width: stackW,
          height: rectH.toFixed(2),
          fill: idx % 2 === 0 ? 'var(--gauge-a)' : 'var(--gauge-b)',
          stroke: 'var(--gauge-stroke)',
          'stroke-width': 1,
        }));
        cursorY = topY;
      });
    }

    // ----- 3. Sine bar & Rollers (exact rigid rotation around Roller A) -----
    barLayer.innerHTML = '';
    const barGroup = svgEl('g', {
      transform: `translate(${AX}, ${AY}) rotate(${(-thetaDeg).toFixed(3)})`,
    });

    // Stepped precision bar silhouette resting on roller centres
    const endOverhang = 20;
    const bodyPath = [
      `M ${-endOverhang} ${-BAR_TOP_OFFSET}`,
      `L ${barPx + endOverhang} ${-BAR_TOP_OFFSET}`,
      `L ${barPx + endOverhang} ${-10}`,
      `L ${barPx - 14} ${-10}`,
      `L ${barPx - 16} 4`,
      `L ${16} 4`,
      `L ${14} ${-10}`,
      `L ${-endOverhang} ${-10}`,
      'Z',
    ].join(' ');
    barGroup.appendChild(svgEl('path', {
      d: bodyPath,
      fill: 'url(#sbSteelGrad)',
      stroke: 'var(--steel-hi)',
      'stroke-width': 1.2,
      'stroke-linejoin': 'round',
    }));

    // Working datum top surface highlight
    barGroup.appendChild(svgEl('line', {
      x1: -endOverhang, y1: -BAR_TOP_OFFSET,
      x2: barPx + endOverhang, y2: -BAR_TOP_OFFSET,
      stroke: 'var(--accent)', 'stroke-width': 2.2,
    }));

    // Relief / clamping holes along the bar web
    const holeCount = L >= 200 ? 3 : 1;
    for (let i = 0; i < holeCount; i += 1) {
      const frac = holeCount === 1 ? 0.5 : (0.28 + i * 0.22);
      barGroup.appendChild(svgEl('circle', {
        cx: (barPx * frac).toFixed(1),
        cy: -14,
        r: L >= 150 ? 6.5 : 5,
        fill: 'var(--bg-surface)',
        stroke: 'var(--steel-dark)',
        'stroke-width': 1.3,
      }));
    }

    // Two identical hardened rollers centred at (0,0) and (barPx,0)
    [0, barPx].forEach((rx) => {
      barGroup.appendChild(svgEl('circle', {
        cx: rx, cy: 0, r: ROLLER_R,
        fill: 'url(#sbRollerGrad)',
        stroke: 'var(--steel-hi)',
        'stroke-width': 1.3,
      }));
      barGroup.appendChild(svgEl('circle', {
        cx: rx, cy: 0, r: ROLLER_R * 0.48,
        fill: 'var(--steel-dark)',
        stroke: 'var(--steel-light)',
        'stroke-width': 0.8,
      }));
      // Centre crosshairs
      barGroup.appendChild(svgEl('line', { x1: rx - 4, y1: 0, x2: rx + 4, y2: 0, stroke: 'var(--accent)', 'stroke-width': 1 }));
      barGroup.appendChild(svgEl('line', { x1: rx, y1: -4, x2: rx, y2: 4, stroke: 'var(--accent)', 'stroke-width': 1 }));
    });
    barLayer.appendChild(barGroup);

    // ----- 4. Tapered Workpiece resting on sine bar top surface -----
    workLayer.innerHTML = '';
    const localToWorld = (lx, ly) => ({
      x: AX + lx * Math.cos(rad) + ly * Math.sin(rad),
      y: AY - lx * Math.sin(rad) + ly * Math.cos(rad),
    });

    const workPad = 14;
    const x1L = workPad;
    const x2L = Math.max(workPad + 54, barPx - workPad);
    const b1 = localToWorld(x1L, -BAR_TOP_OFFSET);
    const b2 = localToWorld(x2L, -BAR_TOP_OFFSET);

    // Keep top edge horizontal when workErrorDeg == 0; tilt accurately by workErrorDeg
    const baseTopY = Math.min(b1.y, b2.y) - 24;
    const errSlope = Math.tan(state.workErrorDeg * DEG_TO_RAD);
    const midX = (b1.x + b2.x) * 0.5;
    // Visually readable gentle tilt while preserving sign & accurate DTI calculation
    const visSlope = errSlope;
    const t1Y = Math.max(26, baseTopY + (b1.x - midX) * visSlope);
    const t2Y = Math.max(26, baseTopY + (b2.x - midX) * visSlope);

    // Polygon: bottom rests flat on sine bar top; top faces the DTI plunger
    const workPoly = [
      `${b1.x.toFixed(1)},${b1.y.toFixed(1)}`,
      `${b2.x.toFixed(1)},${b2.y.toFixed(1)}`,
      `${b2.x.toFixed(1)},${t2Y.toFixed(1)}`,
      `${b1.x.toFixed(1)},${t1Y.toFixed(1)}`,
    ].join(' ');
    workLayer.appendChild(svgEl('polygon', {
      points: workPoly,
      fill: 'var(--work-fill)',
      stroke: 'var(--work-stroke)',
      'stroke-width': 1.4,
      'stroke-linejoin': 'round',
    }));

    const labelT = thetaDeg < 8 ? 0.5 : 0.34;
    const wlX = b1.x + (b2.x - b1.x) * labelT;
    const wlBaseY = b1.y + (b2.y - b1.y) * labelT;
    const wlTopY = t1Y + (t2Y - t1Y) * labelT;
    const workLabel = svgEl('text', {
      x: wlX.toFixed(1),
      y: ((wlBaseY + wlTopY) * 0.5 + 3.5).toFixed(1),
      'text-anchor': 'middle',
      fill: 'var(--text-primary)',
      'fill-opacity': '0.78',
      'font-family': 'var(--font-mono)',
      'font-size': '9.5',
      'font-weight': '600',
      'letter-spacing': '0.06em',
    });
    workLabel.textContent = 'WORKPIECE';
    if (Math.abs(wlBaseY - wlTopY) >= 18 && Math.abs(b2.x - b1.x) >= 72) {
      workLayer.appendChild(workLabel);
    }

    lastWorkGeom = { leftX: b1.x, rightX: b2.x, topLeftY: t1Y, topRightY: t2Y };

    // ----- 5. Right-triangle geometry overlay -----
    triLayer.innerHTML = '';
    if (state.showTriangle) {
      // Horizontal baseline through Roller A centre to below Roller B
      triLayer.appendChild(svgEl('line', {
        x1: AX, y1: AY, x2: bx, y2: AY,
        stroke: 'var(--accent)', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', 'stroke-opacity': 0.85,
      }));
      // Vertical opposite side (h)
      triLayer.appendChild(svgEl('line', {
        x1: bx, y1: AY, x2: bx, y2: by,
        stroke: 'var(--accent)', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', 'stroke-opacity': 0.85,
      }));
      // Hypotenuse (L) centre-to-centre line
      triLayer.appendChild(svgEl('line', {
        x1: AX, y1: AY, x2: bx, y2: by,
        stroke: 'var(--accent)', 'stroke-width': 1.4, 'stroke-dasharray': '4 3',
      }));
      // Right angle square symbol
      if (hPx > 14) {
        const sq = 9;
        triLayer.appendChild(svgEl('path', {
          d: `M ${(bx - sq).toFixed(1)} ${AY} L ${(bx - sq).toFixed(1)} ${(AY - sq).toFixed(1)} L ${bx.toFixed(1)} ${(AY - sq).toFixed(1)}`,
          fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.2,
        }));
      }
      // Angle θ arc
      if (thetaDeg >= 2) {
        const arcR = Math.min(38, barPx * 0.36);
        const arcX = AX + arcR * Math.cos(rad);
        const arcY = AY - arcR * Math.sin(rad);
        triLayer.appendChild(svgEl('path', {
          d: `M ${(AX + arcR).toFixed(1)} ${AY} A ${arcR} ${arcR} 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)}`,
          fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.8,
        }));
        const lblRad = rad * 0.42;
        const thX = AX + (arcR + 8) * Math.cos(lblRad);
        const thY = AY - Math.max(7, (arcR + 10) * Math.sin(lblRad)) + 3;
        const thTxt = svgEl('text', {
          x: thX.toFixed(1),
          y: thY.toFixed(1),
          'text-anchor': 'start',
          fill: 'var(--accent)',
          'font-family': 'var(--font-mono)',
          'font-size': '11',
          'font-weight': '700',
        });
        thTxt.textContent = `θ = ${thetaDeg.toFixed(1)}°`;
        triLayer.appendChild(thTxt);
      }
    }

    // ----- 6. Draggable Height Gauge + Dial Test Indicator (DTI) -----
    dtiLayer.innerHTML = '';
    const dtiX = b1.x + state.dtiPos * (b2.x - b1.x);
    const contactY = t1Y + state.dtiPos * (t2Y - t1Y);
    const standX = Math.max(bx + 115, dtiX + 148);
    const armY = Math.max(46, contactY - 38);

    const dtiGroup = svgEl('g', { style: 'cursor: ew-resize;' });

    // Stand base on right side of surface plate
    const standBaseX = Math.min(640, standX);
    dtiGroup.appendChild(svgEl('rect', {
      x: standBaseX - 30, y: Y_BASE - 22, width: 60, height: 22, rx: 2,
      fill: 'var(--steel-dark)', stroke: 'var(--steel-light)', 'stroke-width': 1.2,
    }));
    // Vertical column
    dtiGroup.appendChild(svgEl('rect', {
      x: standBaseX - 4, y: Math.min(armY - 16, 40), width: 8, height: Y_BASE - 22 - Math.min(armY - 16, 40),
      fill: 'var(--steel-mid)', stroke: 'var(--steel-hi)', 'stroke-width': 0.9,
    }));
    // Clamp slider
    dtiGroup.appendChild(svgEl('rect', {
      x: standBaseX - 10, y: armY - 8, width: 20, height: 16, rx: 2,
      fill: 'var(--steel-dark)', stroke: 'var(--steel-hi)', 'stroke-width': 1,
    }));
    // Horizontal cross-arm to DTI head
    dtiGroup.appendChild(svgEl('line', {
      x1: dtiX, y1: armY, x2: standBaseX - 10, y2: armY,
      stroke: 'var(--steel-hi)', 'stroke-width': 4, 'stroke-linecap': 'round',
    }));
    // Plunger stem down to workpiece top
    dtiGroup.appendChild(svgEl('line', {
      x1: dtiX, y1: armY + 14, x2: dtiX, y2: contactY - 3,
      stroke: 'var(--steel-hi)', 'stroke-width': 2.2,
    }));
    // Contact ball touching top surface
    dtiGroup.appendChild(svgEl('circle', {
      cx: dtiX.toFixed(1), cy: (contactY - 2.5).toFixed(1), r: 3.2,
      fill: 'var(--accent)', stroke: 'var(--bg-panel)', 'stroke-width': 0.8,
    }));
    // Dial bezel
    const dialR = 20;
    dtiGroup.appendChild(svgEl('circle', {
      cx: dtiX.toFixed(1), cy: armY.toFixed(1), r: dialR,
      fill: 'var(--bg-panel)', stroke: 'var(--steel-hi)', 'stroke-width': 2,
    }));
    // Tick marks around DTI bezel
    for (let t = 0; t < 12; t += 1) {
      const a = ((t * 30 - 90) * Math.PI) / 180;
      const r1 = dialR - 3;
      const r2 = t % 3 === 0 ? dialR - 7.5 : dialR - 5.5;
      dtiGroup.appendChild(svgEl('line', {
        x1: (dtiX + Math.cos(a) * r1).toFixed(1),
        y1: (armY + Math.sin(a) * r1).toFixed(1),
        x2: (dtiX + Math.cos(a) * r2).toFixed(1),
        y2: (armY + Math.sin(a) * r2).toFixed(1),
        stroke: t === 0 ? 'var(--ok)' : 'var(--steel-light)',
        'stroke-width': t === 0 ? 1.8 : 1,
      }));
    }
    // Live needle (1.00 mm = full 360° revolution like a real 0.01 mm DTI!)
    const needleDeg = dtiDeltaMm * 360;
    const needleRad = ((needleDeg - 90) * Math.PI) / 180;
    dtiGroup.appendChild(svgEl('line', {
      x1: dtiX.toFixed(1), y1: armY.toFixed(1),
      x2: (dtiX + Math.cos(needleRad) * (dialR - 5)).toFixed(1),
      y2: (armY + Math.sin(needleRad) * (dialR - 5)).toFixed(1),
      stroke: Math.abs(state.workErrorDeg) < 0.01 ? 'var(--ok)' : 'var(--accent)',
      'stroke-width': 2, 'stroke-linecap': 'round',
    }));
    dtiGroup.appendChild(svgEl('circle', { cx: dtiX.toFixed(1), cy: armY.toFixed(1), r: 2.6, fill: 'var(--steel-hi)' }));

    const dtiTag = svgEl('text', {
      x: dtiX.toFixed(1), y: (armY - dialR - 6).toFixed(1),
      'text-anchor': 'middle',
      fill: Math.abs(state.workErrorDeg) < 0.01 ? 'var(--ok)' : 'var(--accent)',
      'font-family': 'var(--font-mono)',
      'font-size': '10.5',
      'font-weight': '700',
    });
    dtiTag.textContent = `DTI ${dtiSign}${dtiDeltaMm.toFixed(2)}`;
    dtiGroup.appendChild(dtiTag);

    // Hit target to make dragging easy on phone touch screens
    const hitRect = svgEl('rect', {
      x: dtiX - 28, y: armY - 28, width: 56, height: 80,
      fill: 'transparent',
      'data-dti-handle': 'true',
    });
    dtiGroup.appendChild(hitRect);
    dtiLayer.appendChild(dtiGroup);

    // ----- 7. Clean Dimension Callouts -----
    annotLayer.innerHTML = '';

    // Hypotenuse L label in a crisp drafting pill clear of θ arc and rollers
    const lPos = hPx >= 52
      ? localToWorld(barPx * 0.66, 26)
      : localToWorld(barPx * 0.52, -16);
    const lText = `L = ${L} mm`;
    const pillW = 74;
    const pillH = 20;
    annotLayer.appendChild(svgEl('rect', {
      x: (lPos.x - pillW / 2).toFixed(1),
      y: (lPos.y - pillH / 2).toFixed(1),
      width: pillW,
      height: pillH,
      rx: 4,
      fill: 'var(--bg-panel)',
      stroke: 'var(--border-strong)',
      'stroke-width': 1,
    }));
    const lLabel = svgEl('text', {
      x: lPos.x.toFixed(1),
      y: (lPos.y + 4).toFixed(1),
      'text-anchor': 'middle',
      fill: 'var(--text-primary)',
      'font-family': 'var(--font-mono)',
      'font-size': '10.5',
      'font-weight': '700',
    });
    lLabel.textContent = lText;
    annotLayer.appendChild(lLabel);

    // Slip stack height h dimension line to the right of the stack
    const dimX = bx + stackW / 2 + 16;
    if (hPx > 8) {
      annotLayer.appendChild(svgEl('line', {
        x1: bx + stackW / 2 + 3, y1: stackTopY, x2: dimX + 6, y2: stackTopY,
        stroke: 'var(--text-muted)', 'stroke-width': 0.9,
      }));
      annotLayer.appendChild(svgEl('line', {
        x1: bx + stackW / 2 + 3, y1: Y_BASE, x2: dimX + 6, y2: Y_BASE,
        stroke: 'var(--text-muted)', 'stroke-width': 0.9,
      }));
      annotLayer.appendChild(svgEl('line', {
        x1: dimX, y1: stackTopY, x2: dimX, y2: Y_BASE,
        stroke: 'var(--accent)', 'stroke-width': 1.4,
      }));
      // Ticks
      annotLayer.appendChild(svgEl('line', { x1: dimX - 4, y1: stackTopY + 4, x2: dimX + 4, y2: stackTopY - 4, stroke: 'var(--accent)', 'stroke-width': 1.3 }));
      annotLayer.appendChild(svgEl('line', { x1: dimX - 4, y1: Y_BASE + 4, x2: dimX + 4, y2: Y_BASE - 4, stroke: 'var(--accent)', 'stroke-width': 1.3 }));

      const hLabel = svgEl('text', {
        x: dimX + 9,
        y: ((stackTopY + Y_BASE) / 2 + 4).toFixed(1),
        fill: 'var(--accent)',
        'font-family': 'var(--font-mono)',
        'font-size': '11.5',
        'font-weight': '700',
      });
      hLabel.textContent = `h = ${hRounded.toFixed(2)} mm`;
      annotLayer.appendChild(hLabel);
    }

    // Roller A label placed strictly left of the bar overhang (-20px) so it never overlaps the body
    annotLayer.appendChild(svgEl('line', {
      x1: AX - 15, y1: AY, x2: AX - 26, y2: AY,
      stroke: 'var(--text-muted)', 'stroke-width': 0.9,
    }));
    const raTxt = svgEl('text', {
      x: String(AX - 30),
      y: String(AY + 3.5),
      'text-anchor': 'end',
      fill: 'var(--text-secondary)',
      'font-family': 'var(--font-mono)',
      'font-size': '10',
      'font-weight': '600',
    });
    raTxt.textContent = 'Roller A';
    annotLayer.appendChild(raTxt);
  }

  function buildCalcPayload() {
    const { L, hExact, hRounded, thetaDeg, sinVal } = getComputedValues();
    if (state.mode === 'angle') {
      const ratioStr = sinVal.toFixed(4);
      const thetaStr = thetaDeg.toFixed(2);
      return {
        steps: [
          { runs: [{ text: 'sin θ = ' }, { frac: { num: 'h', den: 'L' } }], pauseBefore: 80 },
          { runs: [{ text: 'sin θ = ' }, { frac: { num: hRounded.toFixed(2), den: String(L) } }], pauseBefore: 220 },
          { text: `sin θ = ${ratioStr}`, pauseBefore: 200 },
          { text: `θ = sin⁻¹(${ratioStr})`, pauseBefore: 260 },
          { text: `θ = ${thetaStr}°`, accent: true, box: true, pauseBefore: 520 },
        ],
        ariaSummary: `Sine bar calculation for finding angle. sin theta equals h divided by L, which is ${hRounded.toFixed(2)} divided by ${L} equals ${ratioStr}. Taking inverse sine gives theta equals ${thetaStr} degrees.`,
        mathml: `<math display="block"><mrow><mi>sin</mi><mo>⁡</mo><mi>θ</mi><mo>=</mo><mfrac><mi>h</mi><mi>L</mi></mfrac><mo>=</mo><mfrac><mn>${hRounded.toFixed(2)}</mn><mn>${L}</mn></mfrac><mo>=</mo><mn>${ratioStr}</mn><mo>⇒</mo><mi>θ</mi><mo>=</mo><mn>${thetaStr}°</mn></mrow></math>`,
        footerNote: `Finding angle θ from slip stack h = ${hRounded.toFixed(2)} mm on L = ${L} mm bar`,
      };
    }

    const sinStr = sinVal.toFixed(4);
    const hStr = hRounded.toFixed(2);
    const exactNote = Math.abs(hExact - hRounded) >= 0.0004 ? ` (unrounded: ${hExact.toFixed(3)} mm)` : '';
    return {
      steps: [
        { runs: [{ text: 'sin θ = ' }, { frac: { num: 'h', den: 'L' } }], pauseBefore: 80 },
        { text: 'h = L × sin θ', pauseBefore: 220 },
        { text: `h = ${L} × sin ${thetaDeg.toFixed(1)}°`, pauseBefore: 210 },
        { text: `h = ${L} × ${sinStr}`, pauseBefore: 210 },
        { text: `h = ${hStr} mm`, accent: true, box: true, pauseBefore: 520 },
      ],
      ariaSummary: `Sine bar calculation for slip-gauge height. sin theta equals h divided by L. Rearranging, h equals L times sin theta. Substituting ${L} millimetres and ${thetaDeg.toFixed(1)} degrees gives ${L} times ${sinStr} equals ${hStr} millimetres${exactNote}.`,
      mathml: `<math display="block"><mrow><mi>h</mi><mo>=</mo><mi>L</mi><mo>×</mo><mi>sin</mi><mo>⁡</mo><mi>θ</mi><mo>=</mo><mn>${L}</mn><mo>×</mo><mi>sin</mi><mo>⁡</mo><mn>${thetaDeg.toFixed(1)}°</mn><mo>=</mo><mn>${L}</mn><mo>×</mo><mn>${sinStr}</mn><mo>=</mo><mn>${hStr}</mn><mtext> mm</mtext></mrow></math>`,
      footerNote: `Rounded to 0.01 mm${exactNote} · sin ${thetaDeg.toFixed(1)}° = ${sinStr}`,
    };
  }

  function scheduleCalcUpdate({ instant = false } = {}) {
    clearTimeout(calcDebounce);
    if (!writer) return;
    if (instant) {
      writer.update({ ...buildCalcPayload(), instant: true });
      return;
    }
    calcDebounce = window.setTimeout(() => {
      if (!destroyed && writer) {
        writer.update({ ...buildCalcPayload(), instant: getReducedMotion() });
      }
    }, 180);
  }

  function syncModeUI() {
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    angleGroup.hidden = state.mode !== 'height';
    heightGroup.hidden = state.mode !== 'angle';
  }

  function syncLengthUI() {
    lengthBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.length) === state.L)));
  }

  function cancelDemo() {
    if (demoRaf) {
      cancelAnimationFrame(demoRaf);
      demoRaf = 0;
    }
    if (sweepRaf) {
      cancelAnimationFrame(sweepRaf);
      sweepRaf = 0;
    }
  }

  function runDtiSweep() {
    if (getReducedMotion()) {
      state.dtiPos = state.dtiPos > 0.5 ? 0.1 : 0.9;
      dtiRange.value = String(Math.round(state.dtiPos * 100));
      renderApparatus();
      return;
    }
    cancelAnimationFrame(sweepRaf);
    const startTs = performance.now();
    const duration = 1800;

    function frame(now) {
      if (destroyed) return;
      const t = Math.min(1, (now - startTs) / duration);
      // Smooth 0.05 -> 0.95 -> 0.25 travel
      let p;
      if (t < 0.65) {
        const u = t / 0.65;
        p = 0.05 + (1 - Math.cos(u * Math.PI)) * 0.45;
      } else {
        const u = (t - 0.65) / 0.35;
        p = 0.95 - (1 - Math.cos(u * Math.PI)) * 0.35;
      }
      state.dtiPos = Math.max(0, Math.min(1, p));
      dtiRange.value = String(Math.round(state.dtiPos * 100));
      renderApparatus();
      if (t < 1) {
        sweepRaf = requestAnimationFrame(frame);
      } else {
        sweepRaf = 0;
      }
    }
    sweepRaf = requestAnimationFrame(frame);
  }

  // Short demo on open: gently raise bar 12° -> 25°, then stop cleanly (no endless looping)
  function runOpenDemo() {
    if (getReducedMotion()) return;
    const targetTheta = 25;
    const startTheta = 12;
    const startTs = performance.now();
    const duration = 900;

    function frame(now) {
      if (destroyed) return;
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      state.thetaDeg = startTheta + (targetTheta - startTheta) * eased;
      angleRange.value = state.thetaDeg.toFixed(1);
      renderApparatus();
      if (t < 1) {
        demoRaf = requestAnimationFrame(frame);
      } else {
        demoRaf = 0;
        state.thetaDeg = targetTheta;
        angleRange.value = '25';
        renderApparatus();
        runDtiSweep();
      }
    }
    demoRaf = requestAnimationFrame(frame);
  }

  // --- Controls listeners ---
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelDemo();
      const nextMode = btn.dataset.mode;
      if (nextMode === state.mode) return;
      const vals = getComputedValues();
      state.mode = nextMode;
      if (nextMode === 'angle') {
        state.hInputMm = vals.hRounded;
        heightInput.value = vals.hRounded.toFixed(2);
      } else {
        state.thetaDeg = Number((Math.round(vals.thetaDeg * 2) / 2).toFixed(1));
        angleRange.value = String(state.thetaDeg);
      }
      syncModeUI();
      renderApparatus();
      scheduleCalcUpdate({ instant: false });
    });
  });

  lengthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelDemo();
      state.L = Number(btn.dataset.length);
      if (state.mode === 'angle') {
        const maxH = state.L * Math.sin(60 * DEG_TO_RAD);
        if (state.hInputMm > maxH) {
          state.hInputMm = Number(maxH.toFixed(2));
          heightInput.value = state.hInputMm.toFixed(2);
        }
        heightInput.max = maxH.toFixed(2);
      }
      syncLengthUI();
      renderApparatus();
      scheduleCalcUpdate({ instant: false });
    });
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelDemo();
      const [pL, pTheta] = btn.dataset.preset.split(',').map(Number);
      state.mode = 'height';
      state.L = pL;
      state.thetaDeg = pTheta;
      state.workErrorDeg = 0;
      angleRange.value = String(pTheta);
      errRange.value = '0';
      syncModeUI();
      syncLengthUI();
      renderApparatus();
      scheduleCalcUpdate({ instant: false });
    });
  });

  angleRange.addEventListener('input', () => {
    cancelDemo();
    state.thetaDeg = Number(angleRange.value);
    renderApparatus();
    // Instant preview during slider drag so numbers stay crisp without flicker
    scheduleCalcUpdate({ instant: true });
  });
  angleRange.addEventListener('change', () => {
    scheduleCalcUpdate({ instant: getReducedMotion() });
  });

  heightInput.addEventListener('input', () => {
    cancelDemo();
    const val = Number(heightInput.value);
    if (!Number.isNaN(val)) {
      state.hInputMm = Math.max(0, Math.min(state.L * Math.sin(60 * DEG_TO_RAD), val));
      renderApparatus();
      scheduleCalcUpdate({ instant: true });
    }
  });
  heightInput.addEventListener('change', () => {
    scheduleCalcUpdate({ instant: getReducedMotion() });
  });

  errRange.addEventListener('input', () => {
    cancelDemo();
    state.workErrorDeg = Number(errRange.value);
    renderApparatus();
  });

  dtiRange.addEventListener('input', () => {
    cancelDemo();
    state.dtiPos = Number(dtiRange.value) / 100;
    renderApparatus();
  });

  triToggleBtn.addEventListener('click', () => {
    state.showTriangle = !state.showTriangle;
    triToggleBtn.setAttribute('aria-pressed', String(state.showTriangle));
    renderApparatus();
  });

  sweepBtn.addEventListener('click', () => {
    cancelDemo();
    runDtiSweep();
  });

  // Direct SVG pointer drag for the DTI head
  function clientToSvgX(clientX) {
    const rect = svg.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 740;
  }

  const onSvgPointerDown = (e) => {
    if (!e.target.closest || !e.target.closest('[data-dti-handle]')) return;
    cancelDemo();
    dtiDragging = true;
    const svgX = clientToSvgX(e.clientX);
    const curX = lastWorkGeom.leftX + state.dtiPos * (lastWorkGeom.rightX - lastWorkGeom.leftX);
    dtiDragOffset = curX - svgX;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };
  const onSvgPointerMove = (e) => {
    if (!dtiDragging) return;
    const svgX = clientToSvgX(e.clientX) + dtiDragOffset;
    const span = Math.max(1, lastWorkGeom.rightX - lastWorkGeom.leftX);
    state.dtiPos = Math.max(0, Math.min(1, (svgX - lastWorkGeom.leftX) / span));
    dtiRange.value = String(Math.round(state.dtiPos * 100));
    renderApparatus();
  };
  const onSvgPointerUp = (e) => {
    if (!dtiDragging) return;
    dtiDragging = false;
    try {
      svg.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  svg.addEventListener('pointerdown', onSvgPointerDown);
  svg.addEventListener('pointermove', onSvgPointerMove);
  svg.addEventListener('pointerup', onSvgPointerUp);
  svg.addEventListener('pointercancel', onSvgPointerUp);

  // Initial state & mount sub-components
  syncModeUI();
  syncLengthUI();
  stepperNote.innerHTML = `<strong>STEP 1/4</strong>${STEPPER_STOPS[0].text}`;
  renderApparatus();

  writer = createHandwriter(calcWrap, {
    title: 'Worked Calculation · Sine Bar',
    ...buildCalcPayload(),
    getReducedMotion,
  });

  destroyQuiz = mountQuiz(quizWrap, {
    title: 'Self-Check Quiz · Sine Bar',
    questions: quiz,
  });

  // Play brief intro motion (skipped automatically under prefers-reduced-motion)
  runOpenDemo();

  return function destroy() {
    destroyed = true;
    cancelDemo();
    clearTimeout(calcDebounce);
    svg.removeEventListener('pointerdown', onSvgPointerDown);
    svg.removeEventListener('pointermove', onSvgPointerMove);
    svg.removeEventListener('pointerup', onSvgPointerUp);
    svg.removeEventListener('pointercancel', onSvgPointerUp);
    if (writer) writer.destroy();
    if (destroyQuiz) destroyQuiz();
    container.innerHTML = '';
  };
}
