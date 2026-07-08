// theme.js — dark/light theme toggle with localStorage persistence.
//
// Reads initial theme from localStorage; falls back to
// prefers-color-scheme media query. Toggling writes to localStorage,
// flips data-theme on <html>, and swaps the theme toggle icon.

const STORAGE_KEY = 'dgk-theme';

function getPreferredTheme() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

function updateToggleIcon(theme) {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const icon = btn.querySelector('.theme-toggle__icon');
  if (icon) {
    icon.innerHTML = theme === 'dark' ? '&#9788;' : '&#9790;';
  }
}

export function initThemeToggle() {
  const theme = getPreferredTheme();
  document.documentElement.setAttribute('data-theme', theme);
  updateToggleIcon(theme);

  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEY, next);
    updateToggleIcon(next);
  });
}
