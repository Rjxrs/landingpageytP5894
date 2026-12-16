(() => {
  const root = document.documentElement;
  const themeKey = 'desert-suite-theme';
  function setTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem(themeKey, theme); } catch (_) {}
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      btn.textContent = theme === 'dark' ? '☼' : '☾';
    });
  }
  let theme = 'dark';
  try { theme = localStorage.getItem(themeKey) || 'dark'; } catch (_) {}
  setTheme(theme);
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-theme-toggle]');
    if (toggle) setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  const clock = document.querySelector('[data-live-clock]');
  if (clock) {
    const update = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
    update(); window.setInterval(update, 1000);
  }
  const active = document.querySelector('[data-suite-nav]');
  if (active) {
    const path = location.pathname.toLowerCase();
    active.querySelectorAll('a').forEach((link) => {
      const target = new URL(link.href, location.href).pathname.toLowerCase();
      if (target === path || (path === '/' && target.endsWith('/index.html'))) link.setAttribute('aria-current', 'page');
    });
  }
})();
