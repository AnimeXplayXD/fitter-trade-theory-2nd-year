/**
 * Completely background-transparent floating rotary topic wheel overlay.
 *
 * Key rules implemented:
 * - ZERO opaque sidebar rectangle, ZERO solid backdrop panel, ZERO page width reserved.
 * - Right half visible on the left edge, floating directly over the open topic page.
 * - Circular transparent hit target accepts pointer drag & wheel ONLY over the wheel,
 *   letting clicks and scrolling anywhere else pass straight through to the topic iframe.
 * - Lists the open chapter's topics in syllabus order (01 -> last) with upright haloed labels.
 * - Fixed 3 o'clock pointer with small flick animation on every detent crossing.
 * - Mobile-only haptic vibration (`navigator.vibrate(10)`); NO sound, NO sound toggle.
 * - NO click or button selects a topic. Waits ~250 ms after settling before loading.
 * - Retractable floating handle tab (tap or horizontal drag).
 * - On phones (< 960 px), starts retracted and auto-retracts after a new topic loads.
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
  overlayEl,
  chapterTitle,
  topics,
  initialTopicId,
  onSelect,
  getReducedMotion,
}) {
  const count = topics.length;
  const stepDeg = 360 / count;

  let loadedIndex = Math.max(0, topics.findIndex((t) => t.id === initialTopicId));
  let wheelAngleDeg = -loadedIndex * stepDeg;
  let lastDetentStep = -loadedIndex;

  let isOpen = window.innerWidth >= DESKTOP_BREAKPOINT;
  let hasUserGesture = false;

  let rafId = 0;
  let settleTimer = 0;
  let wheelSnapTimer = 0;
  let flickTimer = 0;
  let pendingIndex = loadedIndex;

  let isDragging = false;
  let activePointerId = null;
  let lastPointerRad = 0;
  let velocityDegPerMs = 0;
  let lastMoveTime = 0;
  let velocitySamples = [];
  let handleDrag = null;

  let ringRadius = 148;
  let labelRadius = 166;

  overlayEl.innerHTML = '';

  // Transparent wheel assembly wrapper — translates left when retracted
  const wheelDock = document.createElement('div');
  wheelDock.className = 'wheel-overlay-dock';

  // Semicircular transparent hit target (ONLY captures drag/wheel over the wheel area)
  const stage = document.createElement('div');
  stage.className = 'wheel-hit-arc';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'listbox');
  stage.setAttribute('aria-label', `${chapterTitle} topics rotary wheel`);
  stage.setAttribute('aria-orientation', 'vertical');

  const rotorWrap = document.createElement('div');
  rotorWrap.className = 'wheel-rotor-wrap';
  rotorWrap.setAttribute('aria-hidden', 'true');

  const wheelSvg = svgEl('svg', {
    class: 'wheel-svg',
    width: '1',
    height: '1',
  });
  rotorWrap.appendChild(wheelSvg);

  const labelsList = document.createElement('ul');
  labelsList.className = 'wheel-labels';
  labelsList.setAttribute('role', 'presentation');

  const optionEls = topics.map((topic, idx) => {
    const li = document.createElement('li');
    li.id = `dial-opt-${topic.id}`;
    li.className = 'wheel-option';
    if (topic.implemented) li.classList.add('is-ready');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', idx === loadedIndex ? 'true' : 'false');
    li.setAttribute(
      'aria-label',
      `${idx + 1}. ${topic.title}, Lesson ${topic.lessons}${topic.implemented ? ' (ready)' : ' (queued for Phase 3)'}`
    );

    const num = document.createElement('span');
    num.className = 'wheel-option-num';
    num.textContent = String(idx + 1).padStart(2, '0');

    const textWrap = document.createElement('span');
    textWrap.className = 'wheel-option-text';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'wheel-option-title';
    titleSpan.textContent = topic.shortTitle || topic.title;

    const lessonSpan = document.createElement('span');
    lessonSpan.className = 'wheel-option-lesson';
    lessonSpan.textContent = `${topic.lessons}${topic.implemented ? ' · live' : ''}`;

    textWrap.append(titleSpan, lessonSpan);
    li.append(num, textWrap);
    labelsList.appendChild(li);
    return li;
  });

  // Minimal floating pointer at 3 o'clock
  const pointer = document.createElement('div');
  pointer.className = 'wheel-pointer';
  pointer.setAttribute('aria-hidden', 'true');
  const pointerLine = document.createElement('div');
  pointerLine.className = 'wheel-pointer-line';
  pointer.appendChild(pointerLine);

  // Subtle floating index readout inside the hollow hub (no opaque panel)
  const hubReadout = document.createElement('div');
  hubReadout.className = 'wheel-hub-readout';
  hubReadout.setAttribute('aria-hidden', 'true');
  const hubCounter = document.createElement('div');
  hubCounter.className = 'wheel-hub-counter';
  const hubStatus = document.createElement('div');
  hubStatus.className = 'wheel-hub-status';
  hubStatus.textContent = '20° / step';
  hubReadout.append(hubCounter, hubStatus);

  const liveRegion = document.createElement('div');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('aria-live', 'polite');

  wheelDock.append(stage, rotorWrap, pointer, hubReadout, labelsList, liveRegion);

  // Compact translucent floating handle pinned to left edge (slides with wheel)
  const handleBtn = document.createElement('button');
  handleBtn.type = 'button';
  handleBtn.className = 'wheel-handle';
  handleBtn.setAttribute('aria-expanded', String(isOpen));
  handleBtn.setAttribute('aria-label', isOpen ? 'Retract topic wheel' : 'Open topic wheel');
  handleBtn.innerHTML = `
    <svg class="wheel-handle-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="10 3 5 8 10 13"></polyline>
    </svg>
    <span class="wheel-handle-grip" aria-hidden="true"></span>
  `;

  overlayEl.append(wheelDock, handleBtn);

  function computeMetrics() {
    if (window.innerWidth < DESKTOP_BREAKPOINT) {
      ringRadius = 110;
      labelRadius = 124;
    } else {
      ringRadius = 148;
      labelRadius = 166;
    }
    const hitR = ringRadius + 16;
    stage.style.width = `${hitR}px`;
    stage.style.height = `${hitR * 2}px`;
    stage.style.marginTop = `${-hitR}px`;

    pointer.style.width = `${ringRadius + 14}px`;
    drawWheelSvg();
  }

  function drawWheelSvg() {
    const rOuter = ringRadius;
    const rPlate = rOuter - 15;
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

    // Hollow, ultra-clean transparent reticle rings (NO solid fill obscuring page behind!)
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rOuter,
      fill: 'var(--dial-ring-fill)',
      stroke: 'var(--dial-rim-stroke)',
      'stroke-width': 1.5,
    }));

    // Outer thin etched tick marks every 3°, major ticks at every 20° detent
    for (let deg = 0; deg < 360; deg += 3) {
      const isDetent = deg % stepDeg === 0;
      const isMajor5 = deg % 5 === 0;
      const rad = (deg * Math.PI) / 180;
      const r1 = rOuter;
      const r2 = isDetent ? rOuter - 13 : (isMajor5 ? rOuter - 7 : rOuter - 3.5);
      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * r1).toFixed(2),
        y1: (Math.sin(rad) * r1).toFixed(2),
        x2: (Math.cos(rad) * r2).toFixed(2),
        y2: (Math.sin(rad) * r2).toFixed(2),
        stroke: isDetent ? 'var(--accent)' : 'var(--dial-rim-stroke)',
        'stroke-width': isDetent ? 2.1 : 0.85,
        'stroke-opacity': isDetent ? 0.95 : 0.42,
      }));
    }

    // Hollow concentric drafting circles
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rPlate,
      fill: 'none',
      stroke: 'var(--dial-plate-stroke)',
      'stroke-width': 1,
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rInner,
      fill: 'none',
      stroke: 'var(--dial-plate-stroke)',
      'stroke-width': 0.9,
      'stroke-dasharray': '3 4',
    }));
    wheelSvg.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r: rHub,
      fill: 'none',
      stroke: 'var(--dial-plate-stroke)',
      'stroke-width': 1,
    }));

    // Topic detent spokes & live markers
    for (let i = 0; i < count; i += 1) {
      const deg = i * stepDeg;
      const rad = (deg * Math.PI) / 180;
      const dotR = rPlate - 15;
      const implemented = Boolean(topics[i].implemented);

      wheelSvg.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * (rInner + 2)).toFixed(2),
        y1: (Math.sin(rad) * (rInner + 2)).toFixed(2),
        x2: (Math.cos(rad) * rPlate).toFixed(2),
        y2: (Math.sin(rad) * rPlate).toFixed(2),
        stroke: implemented ? 'var(--accent)' : 'var(--dial-plate-stroke)',
        'stroke-width': implemented ? 1.7 : 0.9,
        'stroke-opacity': implemented ? 0.95 : 0.7,
      }));

      wheelSvg.appendChild(svgEl('circle', {
        cx: (Math.cos(rad) * dotR).toFixed(2),
        cy: (Math.sin(rad) * dotR).toFixed(2),
        r: implemented ? 3.8 : 2.2,
        fill: implemented ? 'var(--accent)' : 'var(--dial-rim-stroke)',
      }));
    }
  }

  function triggerPointerFlick(direction) {
    if (getReducedMotion()) return;
    pointerLine.classList.remove('flick-cw', 'flick-ccw');
    void pointerLine.offsetWidth;
    pointerLine.classList.add(direction >= 0 ? 'flick-cw' : 'flick-ccw');
    clearTimeout(flickTimer);
    flickTimer = window.setTimeout(() => {
      pointerLine.classList.remove('flick-cw', 'flick-ccw');
    }, 150);
  }

  function triggerHapticTick() {
    // Owner directive: NO audio; mobile vibration ONLY; leave desktop without vibration.
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!isCoarsePointer) return;
    const activated = hasUserGesture || Boolean(navigator.userActivation && navigator.userActivation.hasBeenActive);
    if (!activated) return;
    try {
      navigator.vibrate(10);
    } catch {
      // Ignore blocked vibration calls
    }
  }

  function getActiveIndexFromAngle(angle) {
    return wrapIndex(Math.round(-angle / stepDeg), count);
  }

  function renderDialPosition() {
    wheelSvg.style.transform = `rotate(${wheelAngleDeg.toFixed(2)}deg)`;

    const activeIdx = getActiveIndexFromAngle(wheelAngleDeg);
    hubCounter.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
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
      const opacity = isActive ? 1 : Math.max(0.22, 1 - (absDiff / 72) * 0.78);
      const scale = isActive ? 1 : Math.max(0.88, 1 - (absDiff / 72) * 0.12);

      el.style.visibility = 'visible';
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
    }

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
    pointer.classList.remove('is-settling');
  }

  function scheduleLoadIfChanged(source) {
    clearSettleTimer();
    const snappedIdx = getActiveIndexFromAngle(wheelAngleDeg);
    pendingIndex = snappedIdx;

    if (snappedIdx === loadedIndex) {
      hubStatus.textContent = 'Locked';
      return;
    }

    pointer.classList.add('is-settling');
    hubStatus.textContent = 'Settling…';

    settleTimer = window.setTimeout(() => {
      pointer.classList.remove('is-settling');
      loadedIndex = pendingIndex;
      const topic = topics[loadedIndex];
      hubStatus.textContent = 'Locked';
      liveRegion.textContent = `Loaded topic ${loadedIndex + 1} of ${count}: ${topic.title}, Lesson ${topic.lessons}`;
      onSelect(topic, { index: loadedIndex, source });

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
    animateToAngle(Math.round(wheelAngleDeg / stepDeg) * stepDeg, source, 180);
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
    const cx = rect.left;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx);
  }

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
    hubStatus.textContent = 'Turning…';

    try { stage.setPointerCapture(e.pointerId); } catch {}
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
    while (velocitySamples.length && velocitySamples[0].t < cutoff) velocitySamples.shift();

    renderDialPosition();
    if (dt > 0) velocityDegPerMs = deltaDeg / dt;
  }

  function finishDrag(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
    try { stage.releasePointerCapture(e.pointerId); } catch {}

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

  function onStageWheel(e) {
    e.preventDefault();
    e.stopPropagation();

    cancelMotion();
    clearSettleTimer();
    clearTimeout(wheelSnapTimer);

    const modeScale = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 120 : 1);
    const rawDelta = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * modeScale;
    wheelAngleDeg += Math.max(-36, Math.min(36, -rawDelta * 0.22));
    hubStatus.textContent = 'Turning…';
    renderDialPosition();

    wheelSnapTimer = window.setTimeout(() => snapNearest('wheel'), WHEEL_IDLE_SNAP_MS);
  }

  function onStageKeyDown(e) {
    hasUserGesture = true;
    const baseStep = Math.round(wheelAngleDeg / stepDeg);
    let nextStep = null;

    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextStep = baseStep - 1;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextStep = baseStep + 1;
    else if (e.key === 'PageDown') nextStep = baseStep - 3;
    else if (e.key === 'PageUp') nextStep = baseStep + 3;
    else if (e.key === 'Home') nextStep = baseStep + getActiveIndexFromAngle(wheelAngleDeg);
    else if (e.key === 'End') nextStep = baseStep - (count - 1 - getActiveIndexFromAngle(wheelAngleDeg));
    else if (e.key === 'Escape' && isOpen) {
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

  function setOpen(nextOpen) {
    isOpen = Boolean(nextOpen);
    wheelDock.classList.toggle('is-retracted', !isOpen);
    wheelDock.style.transform = '';
    wheelDock.classList.remove('is-handle-dragging');
    handleBtn.classList.toggle('is-open', isOpen);
    handleBtn.style.left = '';
    handleBtn.setAttribute('aria-expanded', String(isOpen));
    handleBtn.setAttribute('aria-label', isOpen ? 'Retract topic wheel' : 'Open topic wheel');
    overlayEl.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('wheel-open', isOpen);
  }

  function onHandlePointerDown(e) {
    hasUserGesture = true;
    handleDrag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startOpen: isOpen,
      moved: false,
      width: ringRadius + 16,
    };
    try { handleBtn.setPointerCapture(e.pointerId); } catch {}
  }

  function onHandlePointerMove(e) {
    if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
    const dx = e.clientX - handleDrag.startX;
    if (Math.abs(dx) > 6) {
      handleDrag.moved = true;
      wheelDock.classList.add('is-handle-dragging');
    }
    if (!handleDrag.moved) return;

    const base = handleDrag.startOpen ? 0 : -handleDrag.width;
    const clamped = Math.max(-handleDrag.width, Math.min(0, base + dx));
    wheelDock.style.transform = `translate3d(${clamped.toFixed(1)}px, 0, 0)`;
  }

  function onHandlePointerUp(e) {
    if (!handleDrag || e.pointerId !== handleDrag.pointerId) return;
    const drag = handleDrag;
    handleDrag = null;
    try { handleBtn.releasePointerCapture(e.pointerId); } catch {}

    if (!drag.moved) {
      setOpen(!drag.startOpen);
      return;
    }
    const dx = e.clientX - drag.startX;
    setOpen(drag.startOpen ? dx > -40 : dx > 40);
  }

  function onHandleClick(e) {
    if (e.detail === 0) {
      hasUserGesture = true;
      setOpen(!isOpen);
    }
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
      hubStatus.textContent = 'Locked';
      return;
    }

    let diffIdx = targetIdx - currentIdx;
    if (diffIdx > count / 2) diffIdx -= count;
    if (diffIdx < -count / 2) diffIdx += count;

    const targetAngle = (Math.round(wheelAngleDeg / stepDeg) - diffIdx) * stepDeg;
    cancelMotion();
    clearSettleTimer();
    wheelAngleDeg = targetAngle;
    lastDetentStep = Math.round(targetAngle / stepDeg);
    hubStatus.textContent = 'Locked';
    renderDialPosition();
  }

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
  window.addEventListener('resize', onResize);

  computeMetrics();
  setOpen(isOpen);
  hubStatus.textContent = 'Locked';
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
    window.removeEventListener('resize', onResize);
    document.body.classList.remove('wheel-open');
    overlayEl.innerHTML = '';
  }

  return { syncTopicId, setOpen, destroy };
}
