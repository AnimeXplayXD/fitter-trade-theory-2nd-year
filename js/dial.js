/**
 * Bounded, zero-glitch morphing half-circle topic dialer.
 *
 * Implements every owner directive:
 * - NOT infinite: strictly bounded 01 .. N with proper angular spacing & rubber-band ends.
 * - First topic (01) is always selected by default when opening a module.
 * - NO screen backdrop / NO blur / NO dimming behind the dialer.
 * - The dialer HALF-CIRCLE itself has its own sleek machined background & curved label crescent.
 * - NO rectangular arrow button: closes into a miniature left-edge half-circle orb that
 *   fluidly scales/morphs into the full half-circle dialer and back (`transform-origin: 0 50%`).
 * - Auto-collapses to the miniature half-circle when user interacts with the main page.
 * - Zero layout-thrash glitching: rAF-batched GPU transforms, constant label box metrics,
 *   WAAPI pointer flick (no forced reflow), guarded ARIA writes.
 * - Mobile-only haptic vibration (`navigator.vibrate(10)`). NO audio / NO sound toggle.
 * - NO click-to-select on labels. ~250 ms settle delay before triggering topic switch.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const SETTLE_DELAY_MS = 250;
const WHEEL_IDLE_SNAP_MS = 110;
const DESKTOP_BREAKPOINT = 960;
const STEP_DEG = 18; // Proper bounded angular spacing per topic detent

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function rubberBand(value, min, max) {
  if (value > max) return max + (value - max) * 0.22;
  if (value < min) return min - (min - value) * 0.22;
  return value;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function unwrapAngleDelta(prevRad, nextRad) {
  let delta = nextRad - prevRad;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function createTopicDial({
  overlayEl,
  chapterTitle,
  topics,
  initialTopicId,
  onSelect,
  getReducedMotion,
}) {
  const count = topics.length;
  const maxAngle = 0; // Topic 01 at 3 o'clock
  const minAngle = -(count - 1) * STEP_DEG; // Topic N at 3 o'clock

  let loadedIndex = initialTopicId ? topics.findIndex((t) => t.id === initialTopicId) : 0;
  if (loadedIndex < 0) loadedIndex = 0;

  let wheelAngleDeg = -loadedIndex * STEP_DEG;
  let lastDetentStep = -loadedIndex;
  let lastRenderedActiveIdx = -1;

  // Starts closed as the miniature half-circle orb for an unobstructed, fluid first impression
  let isOpen = false;
  let openedAtMs = 0;
  let hasUserGesture = false;

  // Animation timers & frame coalescing
  let motionRafId = 0;
  let renderRafId = 0;
  let settleTimer = 0;
  let wheelSnapTimer = 0;
  let pendingIndex = loadedIndex;

  // Drag state
  let isDragging = false;
  let activePointerId = null;
  let lastPointerRad = 0;
  let lastMoveTime = 0;
  let velocitySamples = [];

  // Responsive circle dimensions
  let outerR = 328;
  let wheelR = 132;
  let labelR = 148;

  overlayEl.innerHTML = '';

  // Miniature half-circle button flush against the left edge (NO rectangle, NO arrow!)
  const miniBtn = document.createElement('button');
  miniBtn.type = 'button';
  miniBtn.className = 'dialer-mini';
  miniBtn.setAttribute('aria-expanded', 'false');
  miniBtn.setAttribute('aria-label', `Open ${chapterTitle} topic dialer (${String(loadedIndex + 1).padStart(2, '0')} of ${count})`);
  miniBtn.innerHTML = `
    <span class="dialer-mini-ticks" aria-hidden="true"></span>
    <span class="dialer-mini-num" aria-hidden="true">${String(loadedIndex + 1).padStart(2, '0')}</span>
    <span class="dialer-mini-dot" aria-hidden="true"></span>
  `;
  const miniNumEl = miniBtn.querySelector('.dialer-mini-num');

  // Expanded dialer surface — carries its OWN semicircular machined background (NO full-screen backdrop!)
  const surface = document.createElement('div');
  surface.className = 'dialer-surface';
  surface.tabIndex = 0;
  surface.setAttribute('role', 'listbox');
  surface.setAttribute('aria-label', `${chapterTitle} topics half-dialer`);
  surface.setAttribute('aria-orientation', 'vertical');
  surface.setAttribute('aria-hidden', 'true');

  // Semicircular backing SVG (fixed, non-rotating housing with proper machined surface)
  const housingSvg = svgEl('svg', { class: 'dialer-housing-svg', 'aria-hidden': 'true' });
  // Rotating wheel SVG (ticks, spokes, start/end stop bars)
  const wheelSvg = svgEl('svg', { class: 'dialer-wheel-svg', 'aria-hidden': 'true' });

  // Fixed 3 o'clock reticle slot + pointer needle
  const reticleSlot = document.createElement('div');
  reticleSlot.className = 'dialer-reticle-slot';
  reticleSlot.setAttribute('aria-hidden', 'true');

  const pointerLine = document.createElement('div');
  pointerLine.className = 'dialer-pointer-line';
  pointerLine.setAttribute('aria-hidden', 'true');

  // Hub counter readout inside the inner disc
  const hubReadout = document.createElement('div');
  hubReadout.className = 'dialer-hub-readout';
  hubReadout.setAttribute('aria-hidden', 'true');
  const hubCounter = document.createElement('div');
  hubCounter.className = 'dialer-hub-counter';
  const hubState = document.createElement('div');
  hubState.className = 'dialer-hub-state';
  hubState.textContent = '1–' + count;
  hubReadout.append(hubCounter, hubState);

  // Upright labels riding smoothly on GPU transform only
  const labelsList = document.createElement('ul');
  labelsList.className = 'dialer-labels';
  labelsList.setAttribute('role', 'presentation');

  const optionEls = topics.map((topic, idx) => {
    const li = document.createElement('li');
    li.id = `dial-opt-${topic.id}`;
    li.className = 'dialer-option';
    if (topic.implemented) li.classList.add('is-ready');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', idx === loadedIndex ? 'true' : 'false');
    li.setAttribute('aria-label', `${idx + 1}. ${topic.title}, Lesson ${topic.lessons}`);

    const num = document.createElement('span');
    num.className = 'dialer-opt-num';
    num.textContent = String(idx + 1).padStart(2, '0');

    const titleSpan = document.createElement('span');
    titleSpan.className = 'dialer-opt-title';
    titleSpan.textContent = topic.shortTitle || topic.title;

    li.append(num, titleSpan);
    labelsList.appendChild(li);
    return li;
  });

  // Compact close trigger inside the top edge of the dialer hub
  const closeOrb = document.createElement('button');
  closeOrb.type = 'button';
  closeOrb.className = 'dialer-close-btn';
  closeOrb.setAttribute('aria-label', 'Minimize topic dialer');
  closeOrb.textContent = '×';

  const liveRegion = document.createElement('div');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');

  surface.append(housingSvg, wheelSvg, reticleSlot, pointerLine, hubReadout, labelsList, closeOrb, liveRegion);
  overlayEl.append(surface, miniBtn);

  function computeMetrics() {
    if (window.innerWidth < DESKTOP_BREAKPOINT) {
      outerR = Math.min(272, Math.max(256, window.innerWidth - 62));
      wheelR = 92;
      labelR = 105;
    } else {
      outerR = 306;
      wheelR = 118;
      labelR = 132;
    }

    surface.style.width = `${outerR + 8}px`;
    surface.style.height = `${wheelR * 2 + 120}px`;
    surface.style.marginTop = `${-(wheelR + 60)}px`;

    housingSvg.style.top = `calc(50% - ${wheelR + 12}px)`;

    reticleSlot.style.left = `${wheelR + 6}px`;
    reticleSlot.style.width = `${outerR - wheelR - 18}px`;

    pointerLine.style.left = `${wheelR - 10}px`;

    drawHousingSvg();
    drawWheelSvg();
    renderNow();
  }

  function drawHousingSvg() {
    const halfH = wheelR + 12;
    housingSvg.innerHTML = '';
    housingSvg.setAttribute('width', String(wheelR + 20));
    housingSvg.setAttribute('height', String(halfH * 2));
    housingSvg.setAttribute('viewBox', `0 ${-halfH} ${wheelR + 20} ${halfH * 2}`);

    // Outer area behind topic names stays completely transparent (no disc behind names!)
    // Only draw a delicate arc hairline hugging the rotating wheel rim.
    housingSvg.appendChild(svgEl('path', {
      d: `M 0 ${-wheelR - 5} A ${wheelR + 5} ${wheelR + 5} 0 0 1 0 ${wheelR + 5}`,
      fill: 'none',
      stroke: 'var(--accent-border)',
      'stroke-width': 1.25,
      'stroke-opacity': 0.65,
    }));
  }

  function drawWheelSvg() {
    const rOuter = wheelR;
    const rInner = wheelR - 36;
    const rHub = Math.max(46, wheelR - 62);
    const size = (rOuter + 12) * 2;

    wheelSvg.innerHTML = '';
    wheelSvg.setAttribute('width', String(size));
    wheelSvg.setAttribute('height', String(size));
    wheelSvg.setAttribute('viewBox', `${-rOuter - 12} ${-rOuter - 12} ${size} ${size}`);
    wheelSvg.style.left = `${-rOuter - 12}px`;
    wheelSvg.style.top = `calc(50% - ${rOuter + 12}px)`;

    const defs = svgEl('defs');
    const rotorGrad = svgEl('radialGradient', { id: 'dialerRotorGrad', cx: '50%', cy: '50%', r: '50%' });
    rotorGrad.append(
      svgEl('stop', { offset: '0%', 'stop-color': 'var(--dial-disc-core)' }),
      svgEl('stop', { offset: '55%', 'stop-color': 'var(--dial-disc-mid)' }),
      svgEl('stop', { offset: '100%', 'stop-color': 'var(--dial-rotor-fill)' })
    );
    defs.appendChild(rotorGrad);
    wheelSvg.appendChild(defs);

    // Main rotating wheel disc (dialer wheel keeps its own machined background)
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rOuter,
      fill: 'url(#dialerRotorGrad)',
      stroke: 'var(--steel-light)',
      'stroke-width': 1.4,
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rInner,
      fill: 'none',
      stroke: 'var(--border-strong)',
      'stroke-width': 0.9,
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rHub,
      fill: 'var(--dial-disc-core)',
      stroke: 'var(--steel-mid)',
      'stroke-width': 1,
    }));

    // Bounded scale arc (strictly from topic 01 to topic N — NOT infinite!)
    const startDeg = -9;
    const endDeg = (count - 1) * STEP_DEG + 9;
    for (let deg = 0; deg <= (count - 1) * STEP_DEG; deg += 3) {
      const isDetent = deg % STEP_DEG === 0;
      const rad = (deg * Math.PI) / 180;
      const r2 = isDetent ? rOuter - 11 : rOuter - 4;
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * rOuter).toFixed(2),
        y1: (Math.sin(rad) * rOuter).toFixed(2),
        x2: (Math.cos(rad) * r2).toFixed(2),
        y2: (Math.sin(rad) * r2).toFixed(2),
        stroke: isDetent ? 'var(--accent)' : 'var(--steel-light)',
        'stroke-width': isDetent ? 2 : 0.8,
        'stroke-opacity': isDetent ? 0.95 : 0.4,
      }));
    }

    // Topic detent spokes & dots
    for (let i = 0; i < count; i += 1) {
      const rad = (i * STEP_DEG * Math.PI) / 180;
      const ready = Boolean(topics[i].implemented);
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * (rInner + 2)).toFixed(2),
        y1: (Math.sin(rad) * (rInner + 2)).toFixed(2),
        x2: (Math.cos(rad) * (rOuter - 12)).toFixed(2),
        y2: (Math.sin(rad) * (rOuter - 12)).toFixed(2),
        stroke: ready ? 'var(--accent)' : 'var(--border-strong)',
        'stroke-width': ready ? 1.6 : 0.9,
      }));
      wheelSvg.appendChild(svgEl('circle', {
        cx: (Math.cos(rad) * (rOuter - 19)).toFixed(2),
        cy: (Math.sin(rad) * (rOuter - 19)).toFixed(2),
        r: ready ? 3.5 : 2.1,
        fill: ready ? 'var(--accent)' : 'var(--steel-light)',
      }));
    }

    // Physical START and END stop pins showing the bounded range
    [startDeg, endDeg].forEach((stopDeg) => {
      const rad = (stopDeg * Math.PI) / 180;
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * (rInner - 2)).toFixed(2),
        y1: (Math.sin(rad) * (rInner - 2)).toFixed(2),
        x2: (Math.cos(rad) * (rOuter - 1)).toFixed(2),
        y2: (Math.sin(rad) * (rOuter - 1)).toFixed(2),
        stroke: 'var(--bad)',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
        'stroke-opacity': 0.8,
      }));
    });
  }

  function triggerPointerFlick(direction) {
    if (getReducedMotion() || typeof pointerLine.animate !== 'function') return;
    const kick = direction >= 0 ? 9 : -9;
    pointerLine.animate(
      [
        { transform: 'rotate(0deg)' },
        { transform: `rotate(${kick}deg)`, offset: 0.35 },
        { transform: 'rotate(0deg)' },
      ],
      { duration: 125, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  function triggerHapticTick() {
    // Owner directive: NO audio; mobile vibration ONLY; leave desktop without vibration.
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!isCoarsePointer) return;
    const activated = hasUserGesture || Boolean(navigator.userActivation && navigator.userActivation.hasBeenActive);
    if (!activated) return;
    try { navigator.vibrate(10); } catch {}
  }

  function getActiveIndexFromAngle(angle) {
    return clamp(Math.round(-angle / STEP_DEG), 0, count - 1);
  }

  function renderNow() {
    wheelSvg.style.transform = `translate3d(0,0,0) rotate(${wheelAngleDeg.toFixed(2)}deg)`;

    const activeIdx = getActiveIndexFromAngle(wheelAngleDeg);
    if (activeIdx !== lastRenderedActiveIdx) {
      if (lastRenderedActiveIdx >= 0 && optionEls[lastRenderedActiveIdx]) {
        optionEls[lastRenderedActiveIdx].classList.remove('is-active');
        optionEls[lastRenderedActiveIdx].setAttribute('aria-selected', 'false');
      }
      optionEls[activeIdx].classList.add('is-active');
      optionEls[activeIdx].setAttribute('aria-selected', 'true');
      surface.setAttribute('aria-activedescendant', optionEls[activeIdx].id);
      const numText = String(activeIdx + 1).padStart(2, '0');
      hubCounter.textContent = `${numText} / ${String(count).padStart(2, '0')}`;
      miniNumEl.textContent = numText;
      lastRenderedActiveIdx = activeIdx;
    }

    // Position upright labels purely with GPU transform + opacity (constant box geometry!)
    for (let i = 0; i < count; i += 1) {
      const worldDiff = wheelAngleDeg + i * STEP_DEG;
      const absDiff = Math.abs(worldDiff);
      const el = optionEls[i];

      if (absDiff > 74) {
        if (el.style.opacity !== '0') {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
        }
        continue;
      }

      const rad = (worldDiff * Math.PI) / 180;
      const x = Math.cos(rad) * labelR;
      const y = Math.sin(rad) * labelR;
      const isActive = i === activeIdx;
      const opacity = isActive ? 1 : Math.max(0.24, 1 - (absDiff / 74) * 0.76);
      const scale = isActive ? 1.04 : Math.max(0.88, 1 - (absDiff / 74) * 0.12);

      el.style.visibility = 'visible';
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
    }

    const detentStep = clamp(Math.round(wheelAngleDeg / STEP_DEG), -(count - 1), 0);
    if (detentStep !== lastDetentStep) {
      const dir = detentStep > lastDetentStep ? 1 : -1;
      lastDetentStep = detentStep;
      triggerPointerFlick(dir);
      triggerHapticTick();
    }
  }

  function scheduleRender() {
    if (renderRafId) return;
    renderRafId = requestAnimationFrame(() => {
      renderRafId = 0;
      renderNow();
    });
  }

  function clearSettleTimer() {
    clearTimeout(settleTimer);
    settleTimer = 0;
    reticleSlot.classList.remove('is-settling');
  }

  function scheduleLoadIfChanged(source) {
    clearSettleTimer();
    const snappedIdx = getActiveIndexFromAngle(wheelAngleDeg);
    pendingIndex = snappedIdx;

    if (snappedIdx === loadedIndex) {
      hubState.textContent = `1–${count}`;
      return;
    }

    reticleSlot.classList.add('is-settling');
    hubState.textContent = 'Loading';

    settleTimer = window.setTimeout(() => {
      reticleSlot.classList.remove('is-settling');
      loadedIndex = pendingIndex;
      const topic = topics[loadedIndex];
      hubState.textContent = `1–${count}`;
      miniBtn.setAttribute('aria-label', `Open ${chapterTitle} topic dialer (${String(loadedIndex + 1).padStart(2, '0')} of ${count})`);
      liveRegion.textContent = `Topic ${loadedIndex + 1} of ${count}: ${topic.title}, Lesson ${topic.lessons}`;
      onSelect(topic, { index: loadedIndex, source });

      if (window.innerWidth < DESKTOP_BREAKPOINT) {
        setOpen(false);
      }
    }, SETTLE_DELAY_MS);
  }

  function cancelMotion() {
    if (motionRafId) {
      cancelAnimationFrame(motionRafId);
      motionRafId = 0;
    }
  }

  function animateToAngle(targetDeg, source, durationMs = 190) {
    cancelMotion();
    clearSettleTimer();
    const bounded = clamp(targetDeg, minAngle, maxAngle);

    if (getReducedMotion() || durationMs <= 0) {
      wheelAngleDeg = bounded;
      renderNow();
      scheduleLoadIfChanged(source);
      return;
    }

    const startDeg = wheelAngleDeg;
    const delta = bounded - startDeg;
    const startTime = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      wheelAngleDeg = startDeg + delta * eased;
      renderNow();
      if (t < 1) {
        motionRafId = requestAnimationFrame(frame);
      } else {
        motionRafId = 0;
        wheelAngleDeg = bounded;
        renderNow();
        scheduleLoadIfChanged(source);
      }
    }
    motionRafId = requestAnimationFrame(frame);
  }

  function snapNearest(source) {
    const target = clamp(Math.round(wheelAngleDeg / STEP_DEG) * STEP_DEG, minAngle, maxAngle);
    animateToAngle(target, source, 175);
  }

  function runInertiaThenSnap(initialVelDegPerMs, source) {
    cancelMotion();
    if (getReducedMotion() || Math.abs(initialVelDegPerMs) < 0.08 || wheelAngleDeg > maxAngle || wheelAngleDeg < minAngle) {
      snapNearest(source);
      return;
    }

    let vel = clamp(initialVelDegPerMs, -1.2, 1.2);
    let lastTs = performance.now();

    function step(now) {
      const dt = Math.min(34, now - lastTs);
      lastTs = now;
      wheelAngleDeg = rubberBand(wheelAngleDeg + vel * dt, minAngle, maxAngle);
      // Stronger damping near rubber-band ends
      if (wheelAngleDeg > maxAngle || wheelAngleDeg < minAngle) vel *= 0.6;
      else vel *= Math.pow(0.9, dt / 16.67);

      renderNow();
      if (Math.abs(vel) > 0.045) {
        motionRafId = requestAnimationFrame(step);
      } else {
        motionRafId = 0;
        snapNearest(source);
      }
    }
    motionRafId = requestAnimationFrame(step);
  }

  function getPointerAngleRad(clientX, clientY) {
    const rect = surface.getBoundingClientRect();
    return Math.atan2(clientY - (rect.top + rect.height / 2), clientX - rect.left);
  }

  function onSurfacePointerDown(e) {
    if (e.target.closest('.dialer-close-btn')) return;
    if (!isOpen) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    hasUserGesture = true;
    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);

    isDragging = true;
    activePointerId = e.pointerId;
    lastPointerRad = getPointerAngleRad(e.clientX, e.clientY);
    lastMoveTime = performance.now();
    velocitySamples = [];

    try { surface.setPointerCapture(e.pointerId); } catch {}
  }

  function onSurfacePointerMove(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    e.preventDefault();

    const now = performance.now();
    const nextRad = getPointerAngleRad(e.clientX, e.clientY);
    const deltaDeg = (unwrapAngleDelta(lastPointerRad, nextRad) * 180) / Math.PI;
    lastPointerRad = nextRad;
    lastMoveTime = now;

    // Update angle with soft rubber-band bounds
    const rawTarget = clamp(wheelAngleDeg, minAngle - 24, maxAngle + 24) + deltaDeg;
    wheelAngleDeg = rubberBand(rawTarget, minAngle, maxAngle);

    velocitySamples.push({ t: now, d: deltaDeg });
    const cutoff = now - 80;
    while (velocitySamples.length && velocitySamples[0].t < cutoff) velocitySamples.shift();

    scheduleRender();
  }

  function finishDrag(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
    try { surface.releasePointerCapture(e.pointerId); } catch {}

    let avgVel = 0;
    if (velocitySamples.length >= 2) {
      const totalD = velocitySamples.reduce((s, item) => s + item.d, 0);
      const span = Math.max(16, velocitySamples[velocitySamples.length - 1].t - velocitySamples[0].t);
      avgVel = totalD / span;
    }
    runInertiaThenSnap(avgVel, 'drag');
  }

  function onSurfaceWheel(e) {
    if (!isOpen) return;
    e.preventDefault();
    e.stopPropagation();

    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);

    const modeScale = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 120 : 1);
    const rawDelta = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * modeScale;
    const step = clamp(-rawDelta * 0.2, -30, 30);
    wheelAngleDeg = rubberBand(wheelAngleDeg + step, minAngle, maxAngle);
    scheduleRender();

    wheelSnapTimer = window.setTimeout(() => snapNearest('wheel'), WHEEL_IDLE_SNAP_MS);
  }

  function onSurfaceKeyDown(e) {
    hasUserGesture = true;
    const curStep = clamp(Math.round(wheelAngleDeg / STEP_DEG), -(count - 1), 0);
    let nextStep = null;

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextStep = Math.max(-(count - 1), curStep - 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextStep = Math.min(0, curStep + 1);
    else if (e.key === 'PageDown') nextStep = Math.max(-(count - 1), curStep - 3);
    else if (e.key === 'PageUp') nextStep = Math.min(0, curStep + 3);
    else if (e.key === 'Home') nextStep = 0;
    else if (e.key === 'End') nextStep = -(count - 1);
    else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      setOpen(false);
      miniBtn.focus();
      return;
    }

    if (nextStep !== null) {
      e.preventDefault();
      animateToAngle(nextStep * STEP_DEG, 'keyboard', 140);
    }
  }

  function setOpen(nextOpen) {
    const target = Boolean(nextOpen);
    if (isOpen === target) return;
    isOpen = target;
    if (isOpen) openedAtMs = performance.now();

    overlayEl.classList.toggle('is-open', isOpen);
    miniBtn.setAttribute('aria-expanded', String(isOpen));
    surface.setAttribute('aria-hidden', String(!isOpen));

    if (isOpen) {
      surface.focus({ preventScroll: true });
    }
  }

  function autoCloseFromPageInteract() {
    if (!isOpen) return;
    if (performance.now() - openedAtMs < 200) return;
    setOpen(false);
  }

  function onMiniPointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    hasUserGesture = true;
    setOpen(true);
  }

  function onMiniClick(e) {
    // Keyboard activation (Enter / Space) fires click with detail === 0
    if (e.detail === 0) {
      hasUserGesture = true;
      setOpen(true);
    }
  }

  function onCloseClick(e) {
    e.stopPropagation();
    hasUserGesture = true;
    setOpen(false);
    miniBtn.focus();
  }

  // Close when clicking/tapping anywhere in parent document outside the dialer
  function onDocPointerDown(e) {
    if (!isOpen) return;
    if (overlayEl.contains(e.target)) return;
    autoCloseFromPageInteract();
  }

  function onResize() {
    computeMetrics();
  }

  function syncTopicId(topicId) {
    const targetIdx = topics.findIndex((t) => t.id === topicId);
    if (targetIdx < 0) return;
    loadedIndex = targetIdx;
    pendingIndex = targetIdx;
    cancelMotion();
    clearSettleTimer();
    wheelAngleDeg = -targetIdx * STEP_DEG;
    lastDetentStep = -targetIdx;
    miniBtn.setAttribute('aria-label', `Open ${chapterTitle} topic dialer (${String(loadedIndex + 1).padStart(2, '0')} of ${count})`);
    hubState.textContent = `1–${count}`;
    renderNow();
  }

  surface.addEventListener('pointerdown', onSurfacePointerDown);
  surface.addEventListener('pointermove', onSurfacePointerMove);
  surface.addEventListener('pointerup', finishDrag);
  surface.addEventListener('pointercancel', finishDrag);
  surface.addEventListener('wheel', onSurfaceWheel, { passive: false });
  surface.addEventListener('keydown', onSurfaceKeyDown);

  miniBtn.addEventListener('pointerdown', onMiniPointerDown);
  miniBtn.addEventListener('click', onMiniClick);
  closeOrb.addEventListener('click', onCloseClick);
  document.addEventListener('pointerdown', onDocPointerDown);
  window.addEventListener('resize', onResize);

  computeMetrics();

  function destroy() {
    cancelMotion();
    if (renderRafId) cancelAnimationFrame(renderRafId);
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);
    surface.removeEventListener('pointerdown', onSurfacePointerDown);
    surface.removeEventListener('pointermove', onSurfacePointerMove);
    surface.removeEventListener('pointerup', finishDrag);
    surface.removeEventListener('pointercancel', finishDrag);
    surface.removeEventListener('wheel', onSurfaceWheel);
    surface.removeEventListener('keydown', onSurfaceKeyDown);
    miniBtn.removeEventListener('pointerdown', onMiniPointerDown);
    miniBtn.removeEventListener('click', onMiniClick);
    closeOrb.removeEventListener('click', onCloseClick);
    document.removeEventListener('pointerdown', onDocPointerDown);
    window.removeEventListener('resize', onResize);
    overlayEl.classList.remove('is-open');
    overlayEl.innerHTML = '';
  }

  return { syncTopicId, setOpen, autoCloseFromPageInteract, destroy };
}
