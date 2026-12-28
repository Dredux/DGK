const STORAGE_KEY = 'dgk-theme';

function getPreferredTheme(): 'dark' | 'light' {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return 'dark';
}

function updateToggleIcon(theme: 'dark' | 'light') {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const icon = btn.querySelector('.theme-toggle__icon');
  if (icon) {
    icon.textContent = theme === 'dark' ? '\u2600' : '\u263E';
  }
}

function updateFavicon(theme: 'dark' | 'light') {
  const link = document.getElementById('favicon') as HTMLLinkElement | null;
  if (!link) return;
  link.href = theme === 'dark' ? '/assets/img/favicon_dark.ico' : '/assets/img/favicon.ico';
}

export function initThemeToggle() {
  const theme = getPreferredTheme();
  document.documentElement.setAttribute('data-theme', theme);
  updateToggleIcon(theme);
  updateFavicon(theme);

  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next: 'dark' | 'light' = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEY, next);
    updateToggleIcon(next);
    updateFavicon(next);
  });
}
