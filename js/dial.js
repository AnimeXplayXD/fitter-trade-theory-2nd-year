/**
 * Endless circular rotary topic dial for the chapter shell.
 *
 * Key rules implemented per plan + owner feedback:
 * - Holds the topics of the open chapter (18 topics = 20° detents).
 * - Right half visible on the left edge, retractable by tapping or dragging the handle.
 * - Fixed 3 o'clock pointer with small flick animation on every detent crossing.
 * - Mobile-only haptic vibration (`navigator.vibrate`) on each detent crossing.
 *   NO audio / click sound / sound toggle — desktop remains completely silent.
 * - Drag (mouse/touch), mouse wheel (only when pointer is over the dial), and Arrow keys.
 * - NO click or button selects a topic. Waits ~250 ms after settling before loading.
 * - Listbox ARIA semantics + visible focus ring + upright labels.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const SETTLE_DELAY_MS = 250;
const WHEEL_IDLE_SNAP_MS = 120;
const DESKTOP_BREAKPOINT = 960;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function normalizeDeg(deg) {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

function wrapIndex(idx, count) {
  return ((idx % count) + count) % count;
}

function unwrapAngleDelta(prevRad, nextRad) {
  let delta = nextRad - prevRad;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function createTopicDial({
  dockEl,
  appShellEl,
  chapterTitle,
  topics,
  initialTopicId,
  onSelect,
  getReducedMotion,
}) {
  const count = topics.length;
  const stepDeg = 360 / count; // 20° for 18 topics

  let loadedIndex = Math.max(0, topics.findIndex((t) => t.id === initialTopicId));
  let wheelAngleDeg = -loadedIndex * stepDeg;
  let lastDetentStep = -loadedIndex; // integer multiple of stepDeg (continuous)

  let isOpen = window.innerWidth >= DESKTOP_BREAKPOINT;
  let hasUserGesture = false;

  // Animation / interaction timers
  let rafId = 0;
  let settleTimer = 0;
  let wheelSnapTimer = 0;
  let flickTimer = 0;
  let pendingIndex = loadedIndex;

  // Drag state
  let isDragging = false;
  let activePointerId = null;
  let lastPointerRad = 0;
  let velocityDegPerMs = 0;
  let lastMoveTime = 0;
  let velocitySamples = [];

  // Handle drag state
  let handleDrag = null;

  // Responsive metrics
  let ringRadius = 148;
  let labelRadius = 166;

  // Build DOM inside dockEl
  dockEl.innerHTML = '';

  const panel = document.createElement('div');
  panel.className = 'dial-panel';

  const header = document.createElement('div');
  header.className = 'dial-header';
  header.innerHTML = `
    <div class="dial-header-meta">
      <div class="dial-eyebrow">Module 01 · Dial</div>
      <div class="dial-chapter-title">${chapterTitle}</div>
    </div>
    <div class="dial-counter" aria-hidden="true"></div>
  `;
  const counterEl = header.querySelector('.dial-counter');

  const stage = document.createElement('div');
  stage.className = 'dial-stage';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'listbox');
  stage.setAttribute('aria-label', `${chapterTitle} topics rotary dial`);
  stage.setAttribute('aria-orientation', 'vertical');

  const reticleBand = document.createElement('div');
  reticleBand.className = 'dial-reticle-band';
  reticleBand.setAttribute('aria-hidden', 'true');

  const rotorWrap = document.createElement('div');
  rotorWrap.className = 'dial-rotor-wrap';
  rotorWrap.setAttribute('aria-hidden', 'true');

  const wheelSvg = svgEl('svg', {
    class: 'dial-wheel-svg',
    width: '1',
    height: '1',
    viewBox: '-200 -200 400 400',
  });
  rotorWrap.appendChild(wheelSvg);

  const labelsList = document.createElement('ul');
  labelsList.className = 'dial-labels';
  labelsList.setAttribute('role', 'presentation');

  const optionEls = topics.map((topic, idx) => {
    const li = document.createElement('li');
    li.id = `dial-opt-${topic.id}`;
    li.className = 'dial-option';
    if (topic.implemented) li.classList.add('is-ready');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', idx === loadedIndex ? 'true' : 'false');
    li.setAttribute('aria-label', `${idx + 1}. ${topic.title}, Lesson ${topic.lessons}${topic.implemented ? '' : ' (planned for Phase 3)'}`);
    li.dataset.index = String(idx);

    const num = document.createElement('span');
    num.className = 'dial-option-num';
    num.textContent = String(idx + 1).padStart(2, '0');

    const textWrap = document.createElement('span');
    textWrap.className = 'dial-option-text';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'dial-option-title';
    titleSpan.textContent = topic.shortTitle || topic.title;

    const lessonSpan = document.createElement('span');
    lessonSpan.className = 'dial-option-lesson';
    lessonSpan.textContent = `2.1.${topic.lessons.replace(/^2\.1\./, '')}`;

    textWrap.append(titleSpan, lessonSpan);
    li.append(num, textWrap);
    labelsList.appendChild(li);
    return li;
  });

  const pointer = document.createElement('div');
  pointer.className = 'dial-pointer';
  pointer.setAttribute('aria-hidden', 'true');
  const pointerLine = document.createElement('div');
  pointerLine.className = 'dial-pointer-line';
  pointer.appendChild(pointerLine);

  const hubReadout = document.createElement('div');
  hubReadout.className = 'dial-hub-readout';
  hubReadout.setAttribute('aria-hidden', 'true');
  const hubDegEl = document.createElement('div');
  hubDegEl.className = 'dial-hub-deg';
  const hubHintEl = document.createElement('div');
  hubHintEl.className = 'dial-hub-hint';
  hubHintEl.textContent = '20° / step';
  hubReadout.append(hubDegEl, hubHintEl);

  const liveRegion = document.createElement('div');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');

  stage.append(reticleBand, rotorWrap, pointer, hubReadout, labelsList, liveRegion);

  const footer = document.createElement('div');
  footer.className = 'dial-footer';
  footer.innerHTML = `
    <span>Drag, scroll, or <kbd>↑</kbd><kbd>↓</kbd></span>
    <span class="dial-status-pill" aria-hidden="true">Haptic only</span>
  `;
  const statusPill = footer.querySelector('.dial-status-pill');

  panel.append(header, stage, footer);

  // Retractable machined handle button
  const handleBtn = document.createElement('button');
  handleBtn.type = 'button';
  handleBtn.className = 'dial-handle';
  handleBtn.setAttribute('aria-expanded', String(isOpen));
  handleBtn.setAttribute('aria-label', isOpen ? 'Retract topic dial' : 'Open topic dial');
  handleBtn.innerHTML = `
    <svg class="dial-handle-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="10 3 5 8 10 13"></polyline>
    </svg>
    <span class="dial-handle-grip" aria-hidden="true"></span>
  `;

  dockEl.append(panel, handleBtn);

  // Backdrop tap closes drawer on mobile
  const backdropEl = appShellEl.querySelector('.dial-backdrop');

  function computeMetrics() {
    if (window.innerWidth < DESKTOP_BREAKPOINT) {
      ringRadius = 106;
      labelRadius = 120;
    } else {
      ringRadius = 148;
      labelRadius = 166;
    }
    drawWheelSvg();
  }

  function drawWheelSvg() {
    const rOuter = ringRadius;
    const rKnurl = rOuter - 5;
    const rPlate = rOuter - 14;
    const rInner = rOuter - 48;
    const rHub = rOuter - 82;
    const size = (rOuter + 12) * 2;

    wheelSvg.innerHTML = '';
    wheelSvg.setAttribute('width', String(size));
    wheelSvg.setAttribute('height', String(size));
    wheelSvg.setAttribute('viewBox', `${-rOuter - 12} ${-rOuter - 12} ${size} ${size}`);
    wheelSvg.style.left = `${-rOuter - 12}px`;
    wheelSvg.style.top = `${-rOuter - 12}px`;
    wheelSvg.style.transformOrigin = 'center center';

    const defs = svgEl('defs');
    const rimGrad = svgEl('radialGradient', { id: 'dialRimGrad', cx: '50%', cy: '50%', r: '50%' });
    rimGrad.append(
      svgEl('stop', { offset: '62%', 'stop-color': 'var(--steel-surface)' }),
      svgEl('stop', { offset: '86%', 'stop-color': 'var(--steel-dark)' }),
      svgEl('stop', { offset: '96%', 'stop-color': 'var(--steel-mid)' }),
      svgEl('stop', { offset: '100%', 'stop-color': 'var(--steel-dark)' })
    );
    defs.appendChild(rimGrad);
    wheelSvg.appendChild(defs);

    // Outer steel bezel
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rOuter,
      fill: 'url(#dialRimGrad)',
      stroke: 'var(--steel-light)',
      'stroke-width': 1.5,
    }));

    // Knurled micro-notches around the rim (every 3°)
    for (let deg = 0; deg < 360; deg += 3) {
      const isDetent = deg % stepDeg === 0;
      const isMajor5 = deg % 5 === 0;
      const rad = (deg * Math.PI) / 180;
      const r1 = rOuter;
      const r2 = isDetent ? rOuter - 12 : (isMajor5 ? rOuter - 6 : rKnurl + 2);
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * r1).toFixed(2),
        y1: (Math.sin(rad) * r1).toFixed(2),
        x2: (Math.cos(rad) * r2).toFixed(2),
        y2: (Math.sin(rad) * r2).toFixed(2),
        stroke: isDetent ? 'var(--accent)' : 'var(--steel-light)',
        'stroke-width': isDetent ? 2 : 0.8,
        'stroke-opacity': isDetent ? 0.9 : 0.35,
      }));
    }

    // Engraved concentric machining circles
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rPlate,
      fill: 'var(--bg-panel)',
      stroke: 'var(--border-strong)',
      'stroke-width': 1,
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rInner,
      fill: 'var(--steel-surface)',
      stroke: 'var(--border-subtle)',
      'stroke-width': 1,
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rHub,
      fill: 'var(--bg-surface)',
      stroke: 'var(--steel-mid)',
      'stroke-width': 1.2,
    }));

    // Detent index dots & radial spoke ticks for all 18 topics
    for (let i = 0; i < count; i += 1) {
      const deg = i * stepDeg;
      const rad = (deg * Math.PI) / 180;
      const dotR = rPlate - 16;
      const implemented = Boolean(topics[i].implemented);

      // Subtle radial guide line
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * (rInner + 2)).toFixed(2),
        y1: (Math.sin(rad) * (rInner + 2)).toFixed(2),
        x2: (Math.cos(rad) * rPlate).toFixed(2),
        y2: (Math.sin(rad) * rPlate).toFixed(2),
        stroke: implemented ? 'var(--accent)' : 'var(--border-strong)',
        'stroke-width': implemented ? 1.5 : 0.8,
        'stroke-opacity': implemented ? 0.85 : 0.45,
      }));

      // Detent ball socket marker
      wheelSvg.appendChild(svgEl('circle', {
        cx: (Math.cos(rad) * dotR).toFixed(2),
        cy: (Math.sin(rad) * dotR).toFixed(2),
        r: implemented ? 3.8 : 2.3,
        fill: implemented ? 'var(--accent)' : 'var(--steel-mid)',
        stroke: implemented ? 'var(--bg-panel)' : 'none',
        'stroke-width': implemented ? 1 : 0,
      }));
    }

    // Center bearing bolts decoration
    for (let b = 0; b < 6; b += 1) {
      const rad = ((b * 60 + 30) * Math.PI) / 180;
      wheelSvg.appendChild(svgEl('circle', {
        cx: (Math.cos(rad) * (rHub - 10)).toFixed(2),
        cy: (Math.sin(rad) * (rHub - 10)).toFixed(2),
        r: 2.2,
        fill: 'var(--steel-mid)',
      }));
    }
  }

  function triggerPointerFlick(direction) {
    if (getReducedMotion()) return;
    pointerLine.classList.remove('flick-cw', 'flick-ccw');
    // Force reflow so rapid consecutive ticks re-trigger animation cleanly
    void pointerLine.offsetWidth;
    pointerLine.classList.add(direction >= 0 ? 'flick-cw' : 'flick-ccw');
    clearTimeout(flickTimer);
    flickTimer = window.setTimeout(() => {
      pointerLine.classList.remove('flick-cw', 'flick-ccw');
    }, 150);
  }

  function triggerHapticTick() {
    // Owner explicitly requested: NO sound; mobile vibration ONLY; leave desktop without vibration.
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!isCoarsePointer) return;
    const activated = hasUserGesture || Boolean(navigator.userActivation && navigator.userActivation.hasBeenActive);
    if (!activated) return;
    try {
      navigator.vibrate(10);
    } catch {
      // Silently ignore blocked vibration calls
    }
  }

  function getActiveIndexFromAngle(angle) {
    return wrapIndex(Math.round(-angle / stepDeg), count);
  }

  function renderDialPosition() {
    wheelSvg.style.transform = `rotate(${wheelAngleDeg.toFixed(2)}deg)`;

    const activeIdx = getActiveIndexFromAngle(wheelAngleDeg);
    counterEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;

    const shownDeg = ((-wheelAngleDeg % 360) + 360) % 360;
    hubDegEl.textContent = `${Math.round(shownDeg)}°`;

    stage.setAttribute('aria-activedescendant', optionEls[activeIdx].id);

    for (let i = 0; i < count; i += 1) {
      const worldDiff = normalizeDeg(wheelAngleDeg + i * stepDeg);
      const absDiff = Math.abs(worldDiff);
      const el = optionEls[i];

      const isActive = i === activeIdx;
      el.classList.toggle('is-active', isActive);
      el.setAttribute('aria-selected', isActive ? 'true' : 'false');

      if (absDiff > 72) {
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        continue;
      }

      const rad = (worldDiff * Math.PI) / 180;
      const x = Math.cos(rad) * labelRadius;
      const y = Math.sin(rad) * labelRadius;
      const opacity = isActive ? 1 : Math.max(0.16, 1 - (absDiff / 72) * 0.84);
      const scale = isActive ? 1 : Math.max(0.88, 1 - (absDiff / 72) * 0.12);

      el.style.visibility = 'visible';
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
    }

    // Check detent crossing for tick feedback (pointer flick + mobile-only vibration)
    const detentStep = Math.round(wheelAngleDeg / stepDeg);
    if (detentStep !== lastDetentStep) {
      const dir = detentStep > lastDetentStep ? 1 : -1;
      lastDetentStep = detentStep;
      triggerPointerFlick(dir);
      triggerHapticTick();
    }
  }

  function clearSettleTimer() {
    clearTimeout(settleTimer);
    settleTimer = 0;
    reticleBand.classList.remove('is-settling');
  }

  function scheduleLoadIfChanged(source) {
    clearSettleTimer();
    const snappedIdx = getActiveIndexFromAngle(wheelAngleDeg);
    pendingIndex = snappedIdx;

    if (snappedIdx === loadedIndex) {
      statusPill.textContent = 'Locked';
      return;
    }

    reticleBand.classList.add('is-settling');
    statusPill.textContent = 'Settling…';

    settleTimer = window.setTimeout(() => {
      reticleBand.classList.remove('is-settling');
      loadedIndex = pendingIndex;
      const topic = topics[loadedIndex];
      statusPill.textContent = 'Loaded';
      liveRegion.textContent = `Loaded topic ${loadedIndex + 1} of ${count}: ${topic.title}, Lesson ${topic.lessons}`;
      onSelect(topic, { index: loadedIndex, source });

      // On phones, retract the half-dial after a newly selected topic loads
      if (window.innerWidth < DESKTOP_BREAKPOINT) {
        setOpen(false);
      }
    }, SETTLE_DELAY_MS);
  }

  function cancelMotion() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function animateToAngle(targetDeg, source, durationMs = 190) {
    cancelMotion();
    clearSettleTimer();

    if (getReducedMotion() || durationMs <= 0) {
      wheelAngleDeg = targetDeg;
      renderDialPosition();
      scheduleLoadIfChanged(source);
      return;
    }

    const startDeg = wheelAngleDeg;
    const delta = targetDeg - startDeg;
    const startTime = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      // Ease-out with tiny detent settle
      const eased = 1 - Math.pow(1 - t, 3);
      wheelAngleDeg = startDeg + delta * eased;
      renderDialPosition();

      if (t < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = 0;
        wheelAngleDeg = targetDeg;
        renderDialPosition();
        scheduleLoadIfChanged(source);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function snapNearest(source) {
    const target = Math.round(wheelAngleDeg / stepDeg) * stepDeg;
    animateToAngle(target, source, 180);
  }

  function runInertiaThenSnap(initialVelDegPerMs, source) {
    cancelMotion();
    if (getReducedMotion() || Math.abs(initialVelDegPerMs) < 0.08) {
      snapNearest(source);
      return;
    }

    let vel = Math.max(-1.4, Math.min(1.4, initialVelDegPerMs));
    let lastTs = performance.now();

    function step(now) {
      const dt = Math.min(40, now - lastTs);
      lastTs = now;
      wheelAngleDeg += vel * dt;
      // Exponential friction decay
      vel *= Math.pow(0.92, dt / 16.67);
      renderDialPosition();

      if (Math.abs(vel) > 0.045) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
        snapNearest(source);
      }
    }

    rafId = requestAnimationFrame(step);
  }

  function getPointerAngleRad(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const cx = rect.left; // Center sits on left edge
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx);
  }

  // ---- Stage pointer drag ----
  function onStagePointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    hasUserGesture = true;
    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);

    isDragging = true;
    activePointerId = e.pointerId;
    lastPointerRad = getPointerAngleRad(e.clientX, e.clientY);
    lastMoveTime = performance.now();
    velocityDegPerMs = 0;
    velocitySamples = [];
    statusPill.textContent = 'Turning…';

    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported
    }
  }

  function onStagePointerMove(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    e.preventDefault();

    const now = performance.now();
    const nextRad = getPointerAngleRad(e.clientX, e.clientY);
    const deltaDeg = (unwrapAngleDelta(lastPointerRad, nextRad) * 180) / Math.PI;
    const dt = Math.max(1, now - lastMoveTime);

    wheelAngleDeg += deltaDeg;
    lastPointerRad = nextRad;
    lastMoveTime = now;

    velocitySamples.push({ t: now, d: deltaDeg });
    const cutoff = now - 85;
    while (velocitySamples.length && velocitySamples[0].t < cutoff) {
      velocitySamples.shift();
    }

    renderDialPosition();
    if (dt > 0) {
      velocityDegPerMs = deltaDeg / dt;
    }
  }

  function finishDrag(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;

    try {
      stage.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    let avgVel = 0;
    if (velocitySamples.length >= 2) {
      const totalD = velocitySamples.reduce((s, item) => s + item.d, 0);
      const span = Math.max(16, velocitySamples[velocitySamples.length - 1].t - velocitySamples[0].t);
      avgVel = totalD / span;
    } else {
      avgVel = velocityDegPerMs * 0.4;
    }
    runInertiaThenSnap(avgVel, 'drag');
  }

  // ---- Wheel input ONLY while pointer is over the dial stage ----
  function onStageWheel(e) {
    e.preventDefault();
    e.stopPropagation();

    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);

    const modeScale = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 120 : 1);
    const rawDelta = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * modeScale;

    // Scrolling down advances clockwise to the next topic (wheel rotates negative)
    const clampedDeg = Math.max(-36, Math.min(36, -rawDelta * 0.22));
    wheelAngleDeg += clampedDeg;
    statusPill.textContent = 'Turning…';
    renderDialPosition();

    wheelSnapTimer = window.setTimeout(() => {
      snapNearest('wheel');
    }, WHEEL_IDLE_SNAP_MS);
  }

  // ---- Keyboard navigation ----
  function onStageKeyDown(e) {
    hasUserGesture = true;
    const baseStep = Math.round(wheelAngleDeg / stepDeg);
    let nextStep = null;

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextStep = baseStep - 1;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextStep = baseStep + 1;
    } else if (e.key === 'PageDown') {
      nextStep = baseStep - 3;
    } else if (e.key === 'PageUp') {
      nextStep = baseStep + 3;
    } else if (e.key === 'Home') {
      const currentIdx = getActiveIndexFromAngle(wheelAngleDeg);
      nextStep = baseStep + currentIdx;
    } else if (e.key === 'End') {
      const currentIdx = getActiveIndexFromAngle(wheelAngleDeg);
      nextStep = baseStep - (count - 1 - currentIdx);
    } else if (e.key === 'Escape' && window.innerWidth < DESKTOP_BREAKPOINT) {
      e.preventDefault();
      setOpen(false);
      handleBtn.focus();
      return;
    }

    if (nextStep !== null) {
      e.preventDefault();
      animateToAngle(nextStep * stepDeg, 'keyboard', 140);
    }
  }

  // ---- Open / retract handle (supports both tap and horizontal drag) ----
  function setOpen(nextOpen) {
    isOpen = Boolean(nextOpen);
    dockEl.classList.toggle('is-retracted', !isOpen);
    dockEl.style.transform = '';
    dockEl.classList.remove('is-handle-dragging');
    appShellEl.classList.toggle('dial-open', isOpen);
    appShellEl.classList.toggle('dial-retracted', !isOpen);
    handleBtn.setAttribute('aria-expanded', String(isOpen));
    handleBtn.setAttribute('aria-label', isOpen ? 'Retract topic dial' : 'Open topic dial');
  }

  function onHandlePointerDown(e) {
    hasUserGesture = true;
    const dockWidth = dockEl.getBoundingClientRect().width || 334;
    handleDrag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startOpen: isOpen,
      moved: false,
      dockWidth,
      lastOffset: isOpen ? 0 : -dockWidth,
    };
    try {
      handleBtn.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  }

  function onHandlePointerMove(e) {
    if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
    const dx = e.clientX - handleDrag.startX;
    if (Math.abs(dx) > 6) {
      handleDrag.moved = true;
      dockEl.classList.add('is-handle-dragging');
    }
    if (!handleDrag.moved) return;

    const base = handleDrag.startOpen ? 0 : -handleDrag.dockWidth;
    const clamped = Math.max(-handleDrag.dockWidth, Math.min(0, base + dx));
    handleDrag.lastOffset = clamped;
    dockEl.style.transform = `translateX(${clamped.toFixed(1)}px)`;
  }

  function onHandlePointerUp(e) {
    if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
    const drag = handleDrag;
    handleDrag = null;
    try {
      handleBtn.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (!drag.moved) {
      setOpen(!drag.startOpen);
      return;
    }

    const dx = e.clientX - drag.startX;
    const shouldOpen = drag.startOpen ? dx > -42 : dx > 42;
    setOpen(shouldOpen);
  }

  function onHandleClick(e) {
    // Keyboard activation (Enter / Space) fires click with detail === 0
    if (e.detail === 0) {
      hasUserGesture = true;
      setOpen(!isOpen);
    }
  }

  function onBackdropClick() {
    hasUserGesture = true;
    setOpen(false);
  }

  function onResize() {
    computeMetrics();
    renderDialPosition();
  }

  function syncTopicId(topicId) {
    const targetIdx = topics.findIndex((t) => t.id === topicId);
    if (targetIdx === -1) return;

    loadedIndex = targetIdx;
    pendingIndex = targetIdx;

    const currentIdx = getActiveIndexFromAngle(wheelAngleDeg);
    if (currentIdx === targetIdx) {
      statusPill.textContent = 'Locked';
      return;
    }

    // Shortest circular step around the endless dial
    let diffIdx = targetIdx - currentIdx;
    if (diffIdx > count / 2) diffIdx -= count;
    if (diffIdx < -count / 2) diffIdx += count;

    const currentBaseStep = Math.round(wheelAngleDeg / stepDeg);
    const targetAngle = (currentBaseStep - diffIdx) * stepDeg;

    cancelMotion();
    clearSettleTimer();
    wheelAngleDeg = targetAngle;
    lastDetentStep = Math.round(targetAngle / stepDeg);
    statusPill.textContent = 'Locked';
    renderDialPosition();
  }

  // Bind listeners
  stage.addEventListener('pointerdown', onStagePointerDown);
  stage.addEventListener('pointermove', onStagePointerMove);
  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('wheel', onStageWheel, { passive: false });
  stage.addEventListener('keydown', onStageKeyDown);

  handleBtn.addEventListener('pointerdown', onHandlePointerDown);
  handleBtn.addEventListener('pointermove', onHandlePointerMove);
  handleBtn.addEventListener('pointerup', onHandlePointerUp);
  handleBtn.addEventListener('pointercancel', onHandlePointerUp);
  handleBtn.addEventListener('click', onHandleClick);

  if (backdropEl) {
    backdropEl.addEventListener('click', onBackdropClick);
  }
  window.addEventListener('resize', onResize);

  // Initial render
  computeMetrics();
  setOpen(isOpen);
  statusPill.textContent = 'Locked';
  renderDialPosition();

  function destroy() {
    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);
    clearTimeout(flickTimer);

    stage.removeEventListener('pointerdown', onStagePointerDown);
    stage.removeEventListener('pointermove', onStagePointerMove);
    stage.removeEventListener('pointerup', finishDrag);
    stage.removeEventListener('pointercancel', finishDrag);
    stage.removeEventListener('wheel', onStageWheel);
    stage.removeEventListener('keydown', onStageKeyDown);

    handleBtn.removeEventListener('pointerdown', onHandlePointerDown);
    handleBtn.removeEventListener('pointermove', onHandlePointerMove);
    handleBtn.removeEventListener('pointerup', onHandlePointerUp);
    handleBtn.removeEventListener('pointercancel', onHandlePointerUp);
    handleBtn.removeEventListener('click', onHandleClick);

    if (backdropEl) {
      backdropEl.removeEventListener('click', onBackdropClick);
    }
    window.removeEventListener('resize', onResize);
  }

  return {
    syncTopicId,
    setOpen,
    destroy,
  };
}
