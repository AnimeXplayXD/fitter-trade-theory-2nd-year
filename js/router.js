/**
 * Lightweight hash router for static GitHub Pages deployment.
 * Format: #/<chapter>/<topic> (e.g. #/assembly/sine-bar)
 */

export function parseRoute(hashStr = window.location.hash) {
  const cleaned = String(hashStr || '').replace(/^#\/?/, '').trim();
  const parts = cleaned.split('/').filter(Boolean);
  return {
    chapter: parts[0] || '',
    topic: parts[1] || '',
  };
}

export function formatRoute(chapter, topic) {
  return `#/${encodeURIComponent(chapter)}/${encodeURIComponent(topic)}`;
}

export function createRouter({ defaultChapter, defaultTopic, onRoute }) {
  function resolve() {
    const parsed = parseRoute(window.location.hash);
    const chapter = parsed.chapter || defaultChapter;
    const topic = parsed.topic || defaultTopic;
    return { chapter, topic };
  }

  function handleChange() {
    onRoute(resolve());
  }

  window.addEventListener('hashchange', handleChange);

  function navigate(chapter, topic, { replace = false } = {}) {
    const nextHash = formatRoute(chapter, topic);
    if (window.location.hash === nextHash) {
      return;
    }
    if (replace) {
      history.replaceState(null, '', nextHash);
      onRoute({ chapter, topic });
    } else {
      window.location.hash = nextHash;
    }
  }

  function start() {
    const initial = resolve();
    if (!window.location.hash || !parseRoute(window.location.hash).topic) {
      history.replaceState(null, '', formatRoute(initial.chapter, initial.topic));
    }
    onRoute(initial);
  }

  function destroy() {
    window.removeEventListener('hashchange', handleChange);
  }

  return { start, navigate, resolve, destroy };
}
