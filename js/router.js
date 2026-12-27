/**
 * Hash router for static GitHub Pages deployment.
 * Supported routes:
 *   #/                     -> 8-module Home menu
 *   #/assembly             -> Module 1 chapter view starting at Topic 01 (first to last)
 *   #/assembly/sine-bar    -> Module 1 chapter view deep-linked to Topic 09
 *   #/<moduleId>           -> Coming-soon view for Modules 2–8 (with legacy link)
 */

export function parseRoute(hashStr = window.location.hash) {
  const cleaned = String(hashStr || '').replace(/^#\/?/, '').trim();
  if (!cleaned) return { view: 'home', chapter: '', topic: '' };
  const parts = cleaned.split('/').filter(Boolean);
  let chapter;
  let topic;
  try {
    chapter = decodeURIComponent(parts[0] || '');
    topic = decodeURIComponent(parts[1] || '');
  } catch {
    return { view: 'home', chapter: '', topic: '' };
  }
  return {
    view: 'chapter',
    chapter,
    topic,
  };
}

export function formatRoute(chapter, topic) {
  if (!chapter) return '#/';
  if (!topic) return `#/${encodeURIComponent(chapter)}`;
  return `#/${encodeURIComponent(chapter)}/${encodeURIComponent(topic)}`;
}

export function createRouter({ onRoute }) {
  function resolve() {
    return parseRoute(window.location.hash);
  }

  function handleChange() {
    onRoute(resolve());
  }

  window.addEventListener('hashchange', handleChange);

  function navigate(chapter, topic = '', { replace = false } = {}) {
    const nextHash = formatRoute(chapter, topic);
    if (window.location.hash === nextHash) {
      onRoute(parseRoute(nextHash));
      return;
    }
    if (replace) {
      history.replaceState(null, '', nextHash);
      onRoute(parseRoute(nextHash));
    } else {
      window.location.hash = nextHash;
    }
  }

  function start() {
    if (!window.location.hash) {
      history.replaceState(null, '', '#/');
    }
    onRoute(resolve());
  }

  function destroy() {
    window.removeEventListener('hashchange', handleChange);
  }

  return { start, navigate, resolve, destroy };
}
