import * as storage from './storage.js';

export function applyTheme(mode) {
  const root = document.documentElement;
  if (mode === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', mode);
  }
  // update theme-color meta
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const isDark = mode === 'dark' ||
      (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    meta.content = isDark ? '#121212' : '#ffffff';
  }
}

export function initTheme() {
  const saved = storage.get('theme', 'system');
  applyTheme(saved);
  return saved;
}

export function setTheme(mode) {
  storage.set('theme', mode);
  applyTheme(mode);
}

// listen for system changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (storage.get('theme', 'system') === 'system') {
    applyTheme('system');
  }
});
