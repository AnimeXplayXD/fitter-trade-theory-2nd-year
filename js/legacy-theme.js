(() => {
  const root = document.documentElement;
  const key = 'fitter-theme-v1';
  try {
    root.dataset.theme = localStorage.getItem(key) === 'light' ? 'light' : 'dark';
  } catch {
    root.dataset.theme = 'dark';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'legacy-theme';
    const update = () => {
      const light = root.dataset.theme === 'light';
      button.textContent = light ? 'Dark' : 'Light';
      button.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    };
    update();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
      update();
    });
    document.querySelector('.topbar').append(button);
  });
})();
