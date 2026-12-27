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
const MAX_WARM_FRAMES = 4;
const TOPIC_LOAD_TIMEOUT = 10000;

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
const topicStatus = document.getElementById('topic-status');
const statusText = document.getElementById('topic-status-text');
const retryButton = document.getElementById('retry-topic');

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
const getReducedMotion = () => reducedMotion;

// Warm LRU iframe pool: topicId -> { el, ready, url, lastUsed }
const framePool = new Map();
let activeTopicId = '';
let pendingTargetId = '';
let dial = null;
let warmTimer = 0;
let statusTimer = 0;
let lastModuleTrigger = null;
let activeTransition = null;
let entrySurface = null;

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
  themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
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

  const source = [...framePool.values()].find((entry) => entry.el.contentWindow === e.source);
  if (!source) return;

  if (e.data.type === 'fitter:topic-ready' && e.data.id === source.id) {
    clearTimeout(source.deadline);
    source.ready = true;
    sendFramePreferences(source);
    if (pendingTargetId === source.id) revealFrame(source.id);
    return;
  }

  if (source.id !== activeTopicId) return;
  if (e.data.type === 'fitter:page-interact') dial?.autoCloseFromPageInteract();
  if (e.data.type === 'fitter:navigate') {
    const chapter = e.data.chapter === 'assembly' ? CHAPTER_MANIFEST.id : e.data.chapter;
    const topic = e.data.topic === 'sine-bar' ? '09-sine-bar' : e.data.topic;
    router.navigate(chapter, topic);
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
      <span class="mech-num-tag">${mod.number}</span>
      <span class="mech-status">${mod.implemented ? 'Interactive' : 'Coming soon'}</span>
      ${getMechanismSvg(mod.mechanism)}
    </div>
    <div class="module-body">
      <h3 class="module-title">${escapeHtml(mod.title)}</h3>
      <div class="module-lessons">${escapeHtml(mod.lessonRange)}</div>
      <p class="module-desc">${escapeHtml(mod.desc)}</p>
    </div>
  `;

  trigger.addEventListener('click', () => openModule(mod.id, trigger, card));

  const cue = document.createElement('span');
  cue.className = 'module-open-cue';
  cue.setAttribute('aria-hidden', 'true');
  cue.textContent = mod.implemented ? 'Open module →' : 'View module →';
  trigger.querySelector('.module-body').append(cue);
  card.append(trigger);
  modulesGrid.appendChild(card);
});

const startAssembly = document.getElementById('start-assembly');
startAssembly.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openModule(CHAPTER_MANIFEST.id, startAssembly, startAssembly);
});

document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('main-region').focus();
});

function openModule(moduleId, trigger, surface) {
  lastModuleTrigger = trigger;
  activeTransition?.cancel();
  entrySurface = moduleId === CHAPTER_MANIFEST.id ? surface : null;
  if (!entrySurface) playCardExpansion(surface);
  router.navigate(moduleId);
}

function playCardExpansion(surface) {
  if (getReducedMotion() || !surface || typeof surface.animate !== 'function') return;
  const card = surface.getBoundingClientRect();
  const top = document.querySelector('.topbar').getBoundingClientRect().bottom;
  const height = Math.max(1, window.innerHeight - top);
  const width = document.documentElement.clientWidth;
  const visual = document.createElement('div');
  visual.className = 'expand-transition';
  visual.style.inset = `${top}px 0 0`;
  document.body.appendChild(visual);
  const animation = visual.animate([
    {
      opacity: 0.82,
      transform: `translate(${card.left}px, ${card.top - top}px) scale(${card.width / width}, ${card.height / height})`,
    },
    { opacity: 0.9, transform: 'translate(0px, 0px) scale(1)', offset: 0.55 },
    { opacity: 0, transform: 'translate(0px, 0px) scale(1)' },
  ], { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  activeTransition = animation;
  const cleanup = () => {
    visual.remove();
    if (activeTransition === animation) activeTransition = null;
  };
  animation.oncancel = cleanup;
  animation.onfinish = cleanup;
}

function sendFramePreferences(entry) {
  const recipient = entry.el.contentWindow;
  if (!recipient) return;
  const theme = document.documentElement.dataset.theme || 'dark';
  recipient.postMessage({ type: 'fitter:theme', theme }, window.location.origin);
  recipient.postMessage({ type: 'fitter:reduced-motion', value: reducedMotion }, window.location.origin);
  setFrameVisible(entry, entry.id === activeTopicId);
}

function setFrameVisible(entry, visible) {
  entry.el.contentWindow?.postMessage({ type: 'fitter:visibility', visible }, window.location.origin);
}

function removeFrame(entry) {
  clearTimeout(entry.deadline);
  clearTimeout(entry.exitTimer);
  try { entry.el.contentWindow?.dispatchEvent(new Event('fitter:dispose')); } catch {}
  entry.el.remove();
  framePool.delete(entry.id);
}

function prunePool() {
  const candidates = [...framePool.values()].filter(({ id, el }) => id !== activeTopicId
    && id !== pendingTargetId && !el.classList.contains('is-exiting'));
  candidates.sort((a, b) => a.lastUsed - b.lastUsed);
  while (framePool.size > MAX_WARM_FRAMES && candidates.length) removeFrame(candidates.shift());
}

function showStatus(message, { retry = false } = {}) {
  topicStatus.hidden = !message;
  statusText.textContent = message;
  retryButton.hidden = !retry;
}

function getOrCreateFrame(topic) {
  const retained = framePool.get(topic.id);
  if (retained) {
    retained.lastUsed = performance.now();
    return retained;
  }

  const iframe = document.createElement('iframe');
  iframe.className = 'topic-frame';
  iframe.title = `${topic.title} (${topic.lessons})`;
  iframe.inert = true;
  iframe.tabIndex = -1;
  iframe.setAttribute('aria-hidden', 'true');
  const entry = { id: topic.id, el: iframe, ready: false, lastUsed: performance.now() };
  framePool.set(topic.id, entry);
  iframe.addEventListener('load', () => sendFramePreferences(entry));
  entry.deadline = window.setTimeout(() => {
    if (entry.ready || framePool.get(topic.id) !== entry) return;
    removeFrame(entry);
    if (pendingTargetId === topic.id) {
      clearTimeout(statusTimer);
      showStatus(`Couldn’t open ${topic.title}.`, { retry: true });
    }
  }, TOPIC_LOAD_TIMEOUT);
  iframe.src = getTopicUrl(topic);
  topicFramesWrap.append(iframe);
  return entry;
}

function endExit(entry) {
  clearTimeout(entry.exitTimer);
  entry.el.classList.remove('is-exiting');
  prunePool();
}

function revealFrame(topicId) {
  const next = framePool.get(topicId);
  if (!next?.ready || pendingTargetId !== topicId) return;
  clearTimeout(statusTimer);
  showStatus('');
  chapterView.classList.remove('is-loading-first');
  if (chapterView.classList.contains('is-staged')) {
    playCardExpansion(entrySurface);
    chapterView.classList.remove('is-staged');
    document.body.classList.add('in-chapter');
    homeView.hidden = true;
    wheelOverlay.hidden = false;
    backBtn.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  entrySurface = null;
  pendingTargetId = '';
  const previous = framePool.get(activeTopicId);
  const focusWasInPrevious = previous && document.activeElement === previous.el;
  activeTopicId = topicId;
  next.lastUsed = performance.now();
  clearTimeout(next.exitTimer);
  next.el.classList.remove('is-exiting');

  for (const entry of framePool.values()) {
    if (entry !== previous && entry !== next && entry.el.classList.contains('is-exiting')) endExit(entry);
  }
  if (previous && previous !== next) {
    previous.el.classList.remove('is-active');
    previous.el.setAttribute('aria-hidden', 'true');
    previous.el.inert = true;
    previous.el.tabIndex = -1;
    setFrameVisible(previous, false);
    if (!getReducedMotion()) {
      previous.el.classList.add('is-exiting');
      previous.exitTimer = window.setTimeout(() => endExit(previous), 320);
    }
  }

  next.el.inert = false;
  next.el.tabIndex = 0;
  next.el.removeAttribute('aria-hidden');
  next.el.classList.add('is-active');
  setFrameVisible(next, true);
  if (focusWasInPrevious) next.el.focus({ preventScroll: true });
  const topicIdx = CHAPTER_MANIFEST.topics.findIndex((topic) => topic.id === topicId);
  setTopicHeader(CHAPTER_MANIFEST.topics[topicIdx], topicIdx);
  warmTimer = window.setTimeout(() => {
    if (activeTopicId !== topicId || pendingTargetId) return;
    for (const idx of [topicIdx - 1, topicIdx + 1]) {
      const topic = CHAPTER_MANIFEST.topics[idx];
      if (topic) getOrCreateFrame(topic);
    }
    prunePool();
  }, 440);
  prunePool();
}

function loadTopicSeamless(topic) {
  clearTimeout(warmTimer);
  clearTimeout(statusTimer);
  pendingTargetId = topic.id;
  chapterView.classList.toggle('is-loading-first', !activeTopicId);
  showStatus(activeTopicId ? '' : `Opening ${topic.title}…`);
  const entry = getOrCreateFrame(topic);
  if (entry.ready) {
    revealFrame(topic.id);
  } else if (activeTopicId) {
    statusTimer = window.setTimeout(() => showStatus(`Opening ${topic.title}…`), 300);
  }
  prunePool();
}

retryButton.addEventListener('click', () => {
  const topic = CHAPTER_MANIFEST.topics.find(({ id }) => id === pendingTargetId);
  if (topic) loadTopicSeamless(topic);
});

function clearFramePool() {
  clearTimeout(warmTimer);
  clearTimeout(statusTimer);
  framePool.forEach(removeFrame);
  activeTopicId = '';
  pendingTargetId = '';
  showStatus('');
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
  const returning = homeView.hidden;
  activeTransition?.cancel();
  entrySurface = null;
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
  if (returning) (lastModuleTrigger || startAssembly).focus();
}

function resolveTopicId(rawTopic) {
  if (!rawTopic) return CHAPTER_MANIFEST.defaultTopic;
  if (rawTopic === 'sine-bar') return '09-sine-bar';
  const exact = CHAPTER_MANIFEST.topics.find((t) => t.id === rawTopic);
  if (exact) return exact.id;
  return CHAPTER_MANIFEST.defaultTopic;
}

function setTopicHeader(topic, idx) {
  const legacyHref = topic.legacyAnchor
    ? `${CHAPTER_MANIFEST.legacyPage}#${topic.legacyAnchor}`
    : CHAPTER_MANIFEST.legacyPage;
  syncLegacyIcon(legacyHref, 'Open legacy Module 01 page');
  headerTitle.textContent = `M01 · ${String(idx + 1).padStart(2, '0')}/${CHAPTER_MANIFEST.topics.length} ${topic.shortTitle}`;
  document.title = `${topic.title} (${topic.lessons}) · Assembly – 1 | Fitter Trade Theory`;
}

function showAssemblyChapter(rawTopicId) {
  const entering = chapterView.hidden;
  const stage = !homeView.hidden && Boolean(entrySurface);
  document.body.classList.toggle('in-chapter', !stage);
  chapterView.classList.toggle('is-staged', stage);
  const topicId = resolveTopicId(rawTopicId);
  const idx = Math.max(0, CHAPTER_MANIFEST.topics.findIndex((t) => t.id === topicId));
  const topic = CHAPTER_MANIFEST.topics[idx];

  homeView.hidden = !stage;
  comingSoonView.hidden = true;
  chapterView.hidden = false;
  wheelOverlay.hidden = stage;
  backBtn.hidden = false;

  if (!activeTopicId) setTopicHeader(topic, idx);
  ensureDial(topic.id);
  loadTopicSeamless(topic);
  if (entering && !stage && lastModuleTrigger) backBtn.focus({ preventScroll: true });
}

function showModuleComingSoon(mod) {
  entrySurface = null;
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
        <span class="topic-meta-text">Module ${mod.number} of 08</span>
      </div>
      <h1 class="topic-title">${escapeHtml(mod.title)}</h1>
      <p class="topic-lead">${escapeHtml(mod.desc)}</p>
    </header>
    <section class="placeholder-sheet">
      <h2>Interactive lessons coming soon</h2>
      <p>Open the original Module ${mod.number} lesson with the history icon in the top bar.</p>
      <div class="placeholder-actions">
        <a class="action-btn" href="#/01-assembly/01-screws-and-fasteners">Start Module 01 (Topic 01)</a>
        <a class="action-btn is-secondary" href="#/">← Back to all modules</a>
      </div>
    </section>
  `;
  if (lastModuleTrigger) backBtn.focus({ preventScroll: true });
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
