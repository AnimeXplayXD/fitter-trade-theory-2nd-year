/**
 * Main app controller connecting:
 *  - Interactive 8-module home menu (with animated SVG mechanisms)
 *  - Expanding card-to-chapter transition
 *  - Bounded morphing half-circle dialer (mini half-circle -> full dialer)
 *  - Zero-shutter warm LRU iframe pool for instant topic-to-topic crossfading
 */

import { CHAPTER_MANIFEST, MODULES_CATALOG } from '../chapters/01-assembly/manifest.js';
import { createRouter } from './router.js';
import { createTopicDial } from './dial.js';

const THEME_KEY = 'fitter-theme-v1';
const MAX_WARM_FRAMES = 6;

const homeView = document.getElementById('home-view');
const modulesGrid = document.getElementById('modules-grid');
const chapterView = document.getElementById('chapter-view');
const comingSoonView = document.getElementById('coming-soon-view');
const topicFramesWrap = document.getElementById('topic-frames');
const wheelOverlay = document.getElementById('wheel-overlay');
const backBtn = document.getElementById('back-home-btn');
const headerTitle = document.getElementById('header-chapter-pill');
const legacyIconBtn = document.getElementById('legacy-icon-btn');
const themeBtn = document.getElementById('theme-toggle');
const themeLabel = document.getElementById('theme-label');

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
const getReducedMotion = () => reducedMotion;

// Warm LRU iframe pool: topicId -> { el, ready, url, lastUsed }
const framePool = new Map();
let activeTopicId = '';
let pendingTargetId = '';
let dial = null;

function getTopicUrl(topic) {
  return topic.implemented
    ? `${topic.page}?embed=1`
    : `chapters/01-assembly/topic-pending.html?topic=${encodeURIComponent(topic.id)}&embed=1`;
}

function broadcastToAllFrames(payload) {
  framePool.forEach((entry) => {
    if (!entry.el.contentWindow) return;
    try {
      entry.el.contentWindow.postMessage(payload, window.location.origin);
    } catch {
      // Ignore uninitialized frame
    }
  });
}

if (typeof motionQuery.addEventListener === 'function') {
  motionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    broadcastToAllFrames({ type: 'fitter:reduced-motion', value: reducedMotion });
  });
}

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  themeBtn.setAttribute('aria-pressed', String(isLight));
  themeLabel.textContent = isLight ? 'Dark' : 'Light';
  themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark drafting theme' : 'Switch to light drafting theme');
  try { localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark'); } catch {}
  broadcastToAllFrames({ type: 'fitter:theme', theme: isLight ? 'light' : 'dark' });
}

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch {}
applyTheme(savedTheme);

themeBtn.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  applyTheme(cur === 'light' ? 'dark' : 'light');
});

// Listen for messages from embedded topic HTML files
window.addEventListener('message', (e) => {
  if (e.origin !== window.location.origin || !e.data) return;

  if (e.data.type === 'fitter:page-interact') {
    if (dial) dial.autoCloseFromPageInteract();
    return;
  }

  if (e.data.type === 'fitter:navigate') {
    const ch = e.data.chapter === 'assembly' ? CHAPTER_MANIFEST.id : e.data.chapter;
    const tp = e.data.topic === 'sine-bar' ? '09-sine-bar' : e.data.topic;
    router.navigate(ch, tp);
    return;
  }

  if (e.data.type === 'fitter:topic-ready' && e.data.id) {
    const entry = framePool.get(e.data.id);
    if (entry) {
      entry.ready = true;
      const curTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      try {
        entry.el.contentWindow.postMessage({ type: 'fitter:theme', theme: curTheme }, window.location.origin);
        entry.el.contentWindow.postMessage({ type: 'fitter:reduced-motion', value: reducedMotion }, window.location.origin);
      } catch {}
      if (pendingTargetId === e.data.id) {
        revealFrame(e.data.id);
      }
    }
  }
});

// ---------------- Animated SVG Mechanisms for the 8 Home Cards ----------------
function getMechanismSvg(kind) {
  switch (kind) {
    case 'gears':
      return `<svg viewBox="0 0 180 86" fill="none" stroke="currentColor" aria-hidden="true">
        <g class="mech-spin-cw" stroke="var(--accent)" stroke-width="2">
          <circle cx="70" cy="44" r="21" fill="var(--bg-panel)"/>
          <circle cx="70" cy="44" r="7" fill="var(--steel-dark)"/>
          <path d="M70 17v6M70 65v6M43 44h6M91 44h6M51 25l4 4M85 59l4 4M89 25l-4 4M55 59l-4 4" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g class="mech-spin-ccw" stroke="var(--steel-hi)" stroke-width="2">
          <circle cx="112" cy="44" r="15" fill="var(--bg-panel)"/>
          <circle cx="112" cy="44" r="5" fill="var(--steel-dark)"/>
          <path d="M112 24v5M112 59v5M92 44h5M127 44h5M98 30l3.5 3.5M122.5 54.5l3.5 3.5M126 30l-3.5 3.5M101.5 54.5l-3.5 3.5" stroke-width="3.5" stroke-linecap="round"/>
        </g>
      </svg>`;
    case 'caliper':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <path d="M36 22h88v12H96v24H82V34H54v24H36V22z" fill="var(--steel-dark)" stroke="var(--steel-hi)" stroke-width="1.6"/>
        <rect class="mech-slide-x" x="56" y="42" width="24" height="22" rx="2" fill="var(--accent)" fill-opacity="0.25" stroke="var(--accent)" stroke-width="2"/>
        <line x1="126" y1="28" x2="152" y2="28" stroke="var(--steel-light)" stroke-width="1.5" stroke-dasharray="3 3"/>
      </svg>`;
    case 'valve':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <path d="M32 56h116M90 56V30" stroke="var(--steel-hi)" stroke-width="6" stroke-linecap="round"/>
        <rect x="76" y="46" width="28" height="20" rx="3" fill="var(--steel-dark)" stroke="var(--steel-light)" stroke-width="1.6"/>
        <g class="mech-spin-cw">
          <circle cx="90" cy="26" r="16" stroke="var(--accent)" stroke-width="2.6" fill="var(--bg-panel)"/>
          <line x1="74" y1="26" x2="106" y2="26" stroke="var(--accent)" stroke-width="2.2"/>
          <line x1="90" y1="10" x2="90" y2="42" stroke="var(--accent)" stroke-width="2.2"/>
        </g>
      </svg>`;
    case 'drill':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <rect x="46" y="56" width="88" height="14" rx="2" fill="var(--steel-dark)" stroke="var(--steel-hi)" stroke-width="1.6"/>
        <rect x="82" y="48" width="16" height="10" fill="var(--steel-mid)" stroke="var(--steel-hi)" stroke-width="1.2"/>
        <g class="mech-slide-y">
          <rect x="85" y="10" width="10" height="32" rx="1" fill="var(--steel-hi)"/>
          <path d="M85 20l10 6M85 30l10 6" stroke="var(--accent)" stroke-width="2"/>
          <polygon points="85,42 95,42 90,50" fill="var(--accent)"/>
        </g>
      </svg>`;
    case 'wrench':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <polygon points="62,32 76,32 83,44 76,56 62,56 55,44" fill="var(--steel-dark)" stroke="var(--steel-hi)" stroke-width="1.8"/>
        <circle cx="69" cy="44" r="6" fill="var(--bg-surface)" stroke="var(--steel-light)" stroke-width="1.2"/>
        <g class="mech-swing">
          <path d="M74 37h48a9 9 0 1 1 0 14H74" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>
          <circle cx="122" cy="44" r="3" fill="var(--bg-panel)"/>
        </g>
      </svg>`;
    case 'piston':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <rect x="34" y="28" width="76" height="32" rx="3" fill="var(--steel-dark)" stroke="var(--steel-hi)" stroke-width="1.8"/>
        <line x1="48" y1="60" x2="48" y2="72" stroke="var(--steel-light)" stroke-width="3"/>
        <line x1="94" y1="60" x2="94" y2="72" stroke="var(--steel-light)" stroke-width="3"/>
        <g class="mech-slide-x">
          <rect x="64" y="31" width="12" height="26" fill="var(--accent)"/>
          <rect x="76" y="40" width="54" height="8" rx="2" fill="var(--steel-hi)"/>
          <circle cx="132" cy="44" r="6" fill="var(--bg-panel)" stroke="var(--accent)" stroke-width="2"/>
        </g>
      </svg>`;
    case 'bearing':
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <circle cx="90" cy="46" r="24" stroke="var(--steel-hi)" stroke-width="3" fill="var(--bg-panel)"/>
        <g class="mech-spin-cw">
          <circle cx="90" cy="46" r="12" stroke="var(--accent)" stroke-width="2.4" fill="var(--steel-dark)"/>
          <circle cx="90" cy="28" r="3.5" fill="var(--steel-hi)"/>
          <circle cx="108" cy="46" r="3.5" fill="var(--steel-hi)"/>
          <circle cx="90" cy="64" r="3.5" fill="var(--steel-hi)"/>
          <circle cx="72" cy="46" r="3.5" fill="var(--steel-hi)"/>
        </g>
        <path class="mech-drop" d="M90 6c4 6 6 9 6 12a6 6 0 1 1-12 0c0-3 2-6 6-12z" fill="var(--accent)"/>
      </svg>`;
    case 'level':
    default:
      return `<svg viewBox="0 0 180 86" fill="none" aria-hidden="true">
        <rect x="34" y="54" width="112" height="10" fill="var(--steel-dark)" stroke="var(--steel-hi)" stroke-width="1.4"/>
        <rect x="44" y="34" width="92" height="20" rx="3" fill="var(--steel-mid)" stroke="var(--steel-hi)" stroke-width="1.6"/>
        <rect x="66" y="39" width="48" height="10" rx="5" fill="var(--bg-panel)" stroke="var(--steel-light)" stroke-width="1"/>
        <line x1="84" y1="39" x2="84" y2="49" stroke="var(--accent)" stroke-width="1"/>
        <line x1="96" y1="39" x2="96" y2="49" stroke="var(--accent)" stroke-width="1"/>
        <circle class="mech-bubble" cx="80" cy="44" r="4" fill="var(--accent)"/>
      </svg>`;
  }
}

// Render 8 module cards on the Home menu
MODULES_CATALOG.forEach((mod) => {
  const card = document.createElement('article');
  card.className = `module-card${mod.implemented ? ' is-live' : ''}`;
  card.dataset.module = mod.id;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'module-card-trigger';
  trigger.setAttribute('aria-label', `Open Module ${mod.number}: ${mod.title}`);
  trigger.innerHTML = `
    <div class="mech-stage">
      <span class="mech-num-tag">MODULE ${mod.number}</span>
      <span class="mech-status">${escapeHtml(mod.status)}</span>
      ${getMechanismSvg(mod.mechanism)}
    </div>
    <div class="module-body">
      <h3 class="module-title">${escapeHtml(mod.title)}</h3>
      <div class="module-lessons">${escapeHtml(mod.lessonRange)}</div>
      <p class="module-desc">${escapeHtml(mod.desc)}</p>
    </div>
  `;

  trigger.addEventListener('click', () => {
    expandFromCard(card, () => {
      router.navigate(mod.id);
    });
  });

  const foot = document.createElement('div');
  foot.className = 'module-foot';
  foot.style.justifyContent = 'flex-end';
  foot.innerHTML = `
    <span class="module-open-cue">${mod.implemented ? 'Open dialer →' : 'Preview →'}</span>
  `;

  card.append(trigger, foot);
  modulesGrid.appendChild(card);
});

// ---------------- Expanding Card-to-Chapter Transition ----------------
let activeTransitionEl = null;

function expandFromCard(cardEl, onDone) {
  if (getReducedMotion() || !cardEl) {
    onDone();
    return;
  }
  if (activeTransitionEl) activeTransitionEl.remove();

  const rect = cardEl.getBoundingClientRect();
  const topbarH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h'), 10) || 54;

  const ghost = document.createElement('div');
  ghost.className = 'expand-transition';
  ghost.style.top = `${rect.top}px`;
  ghost.style.left = `${rect.left}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.style.opacity = '0.96';
  document.body.appendChild(ghost);
  activeTransitionEl = ghost;

  requestAnimationFrame(() => {
    ghost.style.top = `${topbarH}px`;
    ghost.style.left = '0px';
    ghost.style.width = '100%';
    ghost.style.height = `calc(100vh - ${topbarH}px)`;
    ghost.style.borderRadius = '0px';
  });

  window.setTimeout(() => {
    onDone();
    ghost.style.opacity = '0';
    window.setTimeout(() => {
      ghost.remove();
      if (activeTransitionEl === ghost) activeTransitionEl = null;
    }, 220);
  }, 280);
}

// ---------------- Zero-Shutter Warm Iframe Pool ----------------
function prunePool(keepIds) {
  if (framePool.size <= MAX_WARM_FRAMES) return;
  const candidates = Array.from(framePool.entries())
    .filter(([id]) => !keepIds.has(id))
    .sort((a, b) => a[1].lastUsed - b[1].lastUsed);

  while (framePool.size > MAX_WARM_FRAMES && candidates.length) {
    const [evictId, entry] = candidates.shift();
    entry.el.remove();
    framePool.delete(evictId);
  }
}

function getOrCreateFrame(topic) {
  if (framePool.has(topic.id)) {
    const entry = framePool.get(topic.id);
    entry.lastUsed = performance.now();
    return entry;
  }

  const iframe = document.createElement('iframe');
  iframe.className = 'topic-frame';
  iframe.title = `${topic.title} (${topic.lessons})`;
  iframe.setAttribute('aria-hidden', 'true');
  const url = getTopicUrl(topic);

  const entry = { el: iframe, ready: false, url, lastUsed: performance.now() };
  iframe.addEventListener('load', () => {
    const curTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const isVis = topic.id === activeTopicId || topic.id === pendingTargetId;
    try {
      iframe.contentWindow.postMessage({ type: 'fitter:theme', theme: curTheme }, window.location.origin);
      iframe.contentWindow.postMessage({ type: 'fitter:reduced-motion', value: reducedMotion }, window.location.origin);
      iframe.contentWindow.postMessage({ type: 'fitter:visibility', visible: isVis }, window.location.origin);
    } catch {}
    // Fallback if a page doesn't post fitter:topic-ready manually
    requestAnimationFrame(() => requestAnimationFrame(() => {
      entry.ready = true;
      if (pendingTargetId === topic.id) {
        revealFrame(topic.id);
      }
    }));
  });

  iframe.src = url;
  topicFramesWrap.appendChild(iframe);
  framePool.set(topic.id, entry);
  return entry;
}

function revealFrame(topicId) {
  const nextEntry = framePool.get(topicId);
  if (!nextEntry) return;
  pendingTargetId = '';

  const prevId = activeTopicId;
  activeTopicId = topicId;
  nextEntry.lastUsed = performance.now();
  try {
    nextEntry.el.contentWindow.postMessage({ type: 'fitter:visibility', visible: true }, window.location.origin);
  } catch {}

  if (prevId === topicId) {
    nextEntry.el.classList.add('is-active');
    nextEntry.el.removeAttribute('aria-hidden');
    return;
  }

  const prevEntry = prevId ? framePool.get(prevId) : null;
  if (prevEntry) {
    prevEntry.el.classList.remove('is-active');
    prevEntry.el.classList.add('is-exiting');
    prevEntry.el.setAttribute('aria-hidden', 'true');
  }

  nextEntry.el.removeAttribute('aria-hidden');
  nextEntry.el.classList.add('is-active');

  // Remove exiting class & pause hidden iframe loops strictly after crossfade completes
  window.setTimeout(() => {
    if (prevEntry && prevEntry.el !== nextEntry.el && activeTopicId !== prevId) {
      prevEntry.el.classList.remove('is-exiting');
      try {
        prevEntry.el.contentWindow.postMessage({ type: 'fitter:visibility', visible: false }, window.location.origin);
      } catch {}
    }
  }, getReducedMotion() ? 0 : 190);
}

function warmNeighbors(centerIdx) {
  const keep = new Set([CHAPTER_MANIFEST.topics[centerIdx].id]);
  const offsets = [1, -1, 2];
  offsets.forEach((off) => {
    const idx = centerIdx + off;
    if (idx >= 0 && idx < CHAPTER_MANIFEST.topics.length) {
      const t = CHAPTER_MANIFEST.topics[idx];
      keep.add(t.id);
      getOrCreateFrame(t);
    }
  });
  // Always keep Topic 09 (Sine bar prototype) warm for zero-delay jump preview
  const sineTopic = CHAPTER_MANIFEST.topics.find((t) => t.id === '09-sine-bar');
  if (sineTopic) {
    keep.add(sineTopic.id);
    getOrCreateFrame(sineTopic);
  }
  prunePool(keep);
}

function loadTopicSeamless(topic, idx) {
  pendingTargetId = topic.id;
  const entry = getOrCreateFrame(topic);
  if (entry.ready) {
    revealFrame(topic.id);
  }
  // Warm adjacent topics quietly after current frame settles
  window.setTimeout(() => warmNeighbors(idx), 120);
}

function clearFramePool() {
  framePool.forEach((entry) => entry.el.remove());
  framePool.clear();
  activeTopicId = '';
  pendingTargetId = '';
}

// ---------------- Dial Lifecycle ----------------
function ensureDial(initialTopicId) {
  if (dial) {
    dial.syncTopicId(initialTopicId);
    return;
  }
  dial = createTopicDial({
    overlayEl: wheelOverlay,
    chapterTitle: CHAPTER_MANIFEST.title,
    topics: CHAPTER_MANIFEST.topics,
    initialTopicId,
    getReducedMotion,
    onSelect(topic) {
      router.navigate(CHAPTER_MANIFEST.id, topic.id);
    },
  });
}

function destroyDial() {
  if (dial) {
    dial.destroy();
    dial = null;
  }
}

function syncLegacyIcon(href, label) {
  if (!legacyIconBtn) return;
  legacyIconBtn.setAttribute('href', href);
  legacyIconBtn.setAttribute('title', label);
  legacyIconBtn.setAttribute('aria-label', label);
}

function showHome() {
  document.body.classList.remove('in-chapter');
  homeView.hidden = false;
  chapterView.hidden = true;
  comingSoonView.hidden = true;
  wheelOverlay.hidden = true;
  backBtn.hidden = true;
  headerTitle.textContent = '2nd Year · NSQF Level 4';
  syncLegacyIcon('module1_assembly.html', 'Open legacy Module 01 page');
  document.title = 'Fitter Trade Theory (2nd Year) | Interactive Learning';
  destroyDial();
  clearFramePool();
}

function resolveTopicId(rawTopic) {
  if (!rawTopic) return CHAPTER_MANIFEST.defaultTopic;
  if (rawTopic === 'sine-bar') return '09-sine-bar';
  const exact = CHAPTER_MANIFEST.topics.find((t) => t.id === rawTopic);
  if (exact) return exact.id;
  return CHAPTER_MANIFEST.defaultTopic;
}

function showAssemblyChapter(rawTopicId) {
  document.body.classList.add('in-chapter');
  const topicId = resolveTopicId(rawTopicId);
  const idx = Math.max(0, CHAPTER_MANIFEST.topics.findIndex((t) => t.id === topicId));
  const topic = CHAPTER_MANIFEST.topics[idx];

  homeView.hidden = true;
  comingSoonView.hidden = true;
  chapterView.hidden = false;
  wheelOverlay.hidden = false;
  backBtn.hidden = false;

  const legacyHref = topic.legacyAnchor
    ? `${CHAPTER_MANIFEST.legacyPage}#${topic.legacyAnchor}`
    : CHAPTER_MANIFEST.legacyPage;
  syncLegacyIcon(legacyHref, 'Open legacy Module 01 page');
  headerTitle.textContent = `M01 · ${String(idx + 1).padStart(2, '0')}/${CHAPTER_MANIFEST.topics.length} ${topic.shortTitle}`;
  document.title = `${topic.title} (${topic.lessons}) · Assembly – 1 | Fitter Trade Theory`;

  ensureDial(topic.id);
  loadTopicSeamless(topic, idx);
}

function showModuleComingSoon(mod) {
  document.body.classList.add('in-chapter');
  homeView.hidden = true;
  chapterView.hidden = true;
  wheelOverlay.hidden = true;
  comingSoonView.hidden = false;
  backBtn.hidden = false;
  destroyDial();
  clearFramePool();

  syncLegacyIcon(mod.legacyPage, `Open legacy Module ${mod.number} page`);
  headerTitle.textContent = `Module ${mod.number} · ${mod.title}`;
  document.title = `Module ${mod.number}: ${mod.title} | Fitter Trade Theory`;

  comingSoonView.innerHTML = `
    <header class="topic-header">
      <div class="topic-meta-row">
        <span class="lesson-chip">${escapeHtml(mod.lessonRange)}</span>
        <span class="topic-meta-text">Module ${mod.number} of 08 · ${escapeHtml(mod.folder)}</span>
      </div>
      <h1 class="topic-title">${escapeHtml(mod.title)}</h1>
      <p class="topic-lead">${escapeHtml(mod.desc)}</p>
    </header>
    <section class="placeholder-sheet">
      <span class="placeholder-badge">COMING SOON</span>
      <h2>Interactive module queued after Module 01</h2>
      <p>Module 01 (Assembly – 1) is being converted topic by topic from <em>Fitter - 2nd Year - TT (2022) (1).pdf</em> starting with Topic 01 (Screws and fasteners). Use the history icon in the top bar anytime to open the legacy Module ${mod.number} page.</p>
      <div class="placeholder-actions">
        <a class="action-btn" href="#/01-assembly/01-screws-and-fasteners">Start Module 01 (Topic 01)</a>
        <a class="action-btn is-secondary" href="#/">← Back to all modules</a>
      </div>
    </section>
  `;
}

backBtn.addEventListener('click', () => {
  router.navigate('');
});

const router = createRouter({
  onRoute(route) {
    if (route.view === 'home' || !route.chapter) {
      showHome();
      return;
    }

    if (route.chapter === CHAPTER_MANIFEST.id || route.chapter === CHAPTER_MANIFEST.legacyId) {
      showAssemblyChapter(route.topic);
      return;
    }

    const mod = MODULES_CATALOG.find((m) => m.id === route.chapter);
    if (mod) {
      showModuleComingSoon(mod);
    } else {
      router.navigate('', '', { replace: true });
    }
  },
});

router.start();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
