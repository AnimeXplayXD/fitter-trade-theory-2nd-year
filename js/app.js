/**
 * Phase 1 application shell bootstrap.
 * Connects hash router, endless rotary topic dial, theme toggle, reduced-motion listener,
 * and topic modules (Sine Bar implemented in Phase 1; other 17 topics stubbed for Phase 3).
 */

import { CHAPTER_MANIFEST } from '../chapters/assembly/manifest.js';
import { createRouter } from './router.js';
import { createTopicDial } from './dial.js';

const THEME_KEY = 'fitter-theme-v1';

const appShell = document.getElementById('app-shell');
const dialDock = document.getElementById('dial-dock');
const topicMount = document.getElementById('topic-mount');
const themeBtn = document.getElementById('theme-toggle');
const themeLabel = document.getElementById('theme-label');

// Reduced-motion media query (live updates)
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
const getReducedMotion = () => reducedMotion;

if (typeof motionQuery.addEventListener === 'function') {
  motionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
  });
} else if (typeof motionQuery.addListener === 'function') {
  motionQuery.addListener((e) => {
    reducedMotion = e.matches;
  });
}

// Theme management (dark drafting surface default, light vellum option)
function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  themeBtn.setAttribute('aria-pressed', String(isLight));
  themeLabel.textContent = isLight ? 'Dark' : 'Light';
  themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark drafting theme' : 'Switch to light drafting theme');
  try {
    localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
  } catch {
    // Ignore storage restriction
  }
}

let savedTheme = 'dark';
try {
  savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
} catch {
  savedTheme = 'dark';
}
applyTheme(savedTheme);

themeBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  applyTheme(current === 'light' ? 'dark' : 'light');
});

// Active topic teardown handle
let destroyCurrentTopic = null;
let currentTopicId = null;
let loadSeq = 0;

function renderPlaceholder(topic, index) {
  const legacyHref = topic.legacyAnchor
    ? `${CHAPTER_MANIFEST.legacyPage}#${topic.legacyAnchor}`
    : CHAPTER_MANIFEST.legacyPage;

  topicMount.innerHTML = `
    <header class="topic-header">
      <div class="topic-meta-row">
        <span class="lesson-chip">Lesson ${topic.lessons}</span>
        <span class="topic-meta-text">Module ${CHAPTER_MANIFEST.number} · Topic ${String(index + 1).padStart(2, '0')} of ${CHAPTER_MANIFEST.topics.length}</span>
      </div>
      <h1 class="topic-title">${escapeHtml(topic.title)}</h1>
      <p class="topic-lead">Planned interactive engineering visual, dot-grid calculations, exam notes, and self-check quiz.</p>
    </header>
    <section class="placeholder-sheet" aria-label="Phase 3 placeholder">
      <span class="placeholder-badge">PHASE 3 QUEUED</span>
      <h2>Interactive module not built yet</h2>
      <p>Phase 1 focuses on the shell, hash router, endless rotary topic dial (haptic tick on mobile, silent on desktop), single-line SVG handwriting panel, and <strong>Topic 09 · Sine bar</strong>.</p>
      <ul class="placeholder-list">
        <li><strong>Planned interaction:</strong> ${escapeHtml(topic.interaction)}</li>
        <li><strong>Status:</strong> Scheduled for Phase 3 after owner review of Phase 1.</li>
      </ul>
      <div class="placeholder-actions">
        <a class="action-btn" href="#/assembly/sine-bar">Open Sine bar (Lesson 2.1.126)</a>
        <a class="action-btn is-secondary" href="${legacyHref}">Open legacy Module 1 page</a>
      </div>
    </section>
  `;
}

async function mountTopicById(topicId) {
  const seq = ++loadSeq;
  const idx = CHAPTER_MANIFEST.topics.findIndex((t) => t.id === topicId);
  const safeIdx = idx >= 0 ? idx : CHAPTER_MANIFEST.topics.findIndex((t) => t.id === CHAPTER_MANIFEST.defaultTopic);
  const topic = CHAPTER_MANIFEST.topics[safeIdx];

  if (currentTopicId === topic.id && destroyCurrentTopic) return;

  if (destroyCurrentTopic) {
    destroyCurrentTopic();
    destroyCurrentTopic = null;
  }

  currentTopicId = topic.id;
  document.title = `${topic.title} (${topic.lessons}) · Assembly – 1 | Fitter Trade Theory`;

  if (!topic.implemented || typeof topic.load !== 'function') {
    renderPlaceholder(topic, safeIdx);
    return;
  }

  try {
    const mod = await topic.load();
    if (seq !== loadSeq) return; // Stale navigation cancelled
    const cleanup = mod.mount(topicMount, {
      reducedMotion,
      getReducedMotion,
    });
    destroyCurrentTopic = typeof cleanup === 'function' ? cleanup : null;
  } catch (err) {
    if (seq !== loadSeq) return;
    console.error('Failed to load topic module:', err);
    topicMount.innerHTML = `
      <div class="placeholder-sheet">
        <span class="placeholder-badge">LOAD ERROR</span>
        <h2>Could not load ${escapeHtml(topic.title)}</h2>
        <p>Please reload the page or check the browser console for details.</p>
      </div>
    `;
  }
}

let dial = null;

const router = createRouter({
  defaultChapter: CHAPTER_MANIFEST.id,
  defaultTopic: CHAPTER_MANIFEST.defaultTopic,
  onRoute({ chapter, topic }) {
    const targetChapter = chapter === CHAPTER_MANIFEST.id ? chapter : CHAPTER_MANIFEST.id;
    const validTopic = CHAPTER_MANIFEST.topics.some((t) => t.id === topic)
      ? topic
      : CHAPTER_MANIFEST.defaultTopic;

    if (chapter !== targetChapter || topic !== validTopic) {
      router.navigate(targetChapter, validTopic, { replace: true });
      return;
    }

    if (dial) dial.syncTopicId(validTopic);
    mountTopicById(validTopic);
  },
});

// Initialize rotary dial
const initialRoute = router.resolve();
const initialTopicId = CHAPTER_MANIFEST.topics.some((t) => t.id === initialRoute.topic)
  ? initialRoute.topic
  : CHAPTER_MANIFEST.defaultTopic;

dial = createTopicDial({
  dockEl: dialDock,
  appShellEl: appShell,
  chapterTitle: CHAPTER_MANIFEST.title,
  topics: CHAPTER_MANIFEST.topics,
  initialTopicId,
  getReducedMotion,
  onSelect(topic) {
    router.navigate(CHAPTER_MANIFEST.id, topic.id);
    // Scroll back to top of content smoothly only when changing topic
    if (window.scrollY > 40) {
      window.scrollTo({ top: 0, behavior: getReducedMotion() ? 'auto' : 'smooth' });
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
