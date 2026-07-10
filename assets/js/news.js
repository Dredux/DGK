// news.js — News/Info section, fed from /news/index.json + .md files in GitLab.
//
// Manifest format (news/index.json in repo):
//   [
//     {
//       "id": "v1.2-launch",
//       "title": "Server Launch Update",
//       "date": "2026-07-07",
//       "file": "2026-07-07-v1.2-launch.md"
//     }
//   ]
//
// Each .md file is rendered with marked.js (loaded via CDN in index.html).
// First NEWS_LIMIT items are always visible; "Ver todo (N más)" reveals the rest.
//
// Rendering contract (elements must exist in index.html):
//   - <div id="news-list"> — receives skeleton / list / error UI

const NEWS_LIMIT = 3;

function getProject() {
  const meta = document.querySelector('meta[name="gitlab-project"]');
  if (!meta) return null;
  return (meta.getAttribute('content') || '').trim() || null;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function renderLoading(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 2; i++) {
    const skel = document.createElement('div');
    skel.className = 'news-skeleton';
    container.appendChild(skel);
  }
}

function renderEmpty(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const p = document.createElement('p');
  p.className = 'news-empty';
  p.textContent = 'Aún no hay noticias.';
  container.appendChild(p);
}

function renderError(container, retry) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const wrap = document.createElement('div');
  wrap.style.display = 'grid';
  wrap.style.gap = '8px';
  wrap.style.justifyItems = 'start';

  const msg = document.createElement('p');
  msg.className = 'news-error';
  msg.textContent = 'No se pudieron cargar las noticias — reintentar';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'retry-button';
  btn.textContent = 'Reintentar';
  btn.addEventListener('click', () => {
    renderLoading(container);
    retry();
  });

  wrap.appendChild(msg);
  wrap.appendChild(btn);
  container.appendChild(wrap);
}

function renderItem(item, hidden) {
  const article = document.createElement('article');
  article.className = 'news-card';
  if (hidden) article.classList.add('news-card--hidden');

  const head = document.createElement('header');
  head.className = 'news-card__head';

  const title = document.createElement('h3');
  title.className = 'news-card__title';
  title.textContent = item.title || item.id || 'Sin título';
  head.appendChild(title);

  if (item.date) {
    const date = document.createElement('time');
    date.className = 'news-card__date';
    date.dateTime = item.date;
    date.textContent = formatDate(item.date);
    head.appendChild(date);
  }

  article.appendChild(head);

  const body = document.createElement('div');
  body.className = 'news-card__body';
  // innerHTML is OK here — content comes from a controlled repo file,
  // but we strip scripts defensively in case marked.js is unavailable.
  if (typeof marked !== 'undefined') {
    body.innerHTML = marked.parse(item.html || '');
  } else {
    body.innerHTML = `<pre>${escapeHtml(item.html || '')}</pre>`;
  }
  article.appendChild(body);

  return article;
}

function renderList(container, items) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const hasMore = items.length > NEWS_LIMIT;

  items.forEach((item, i) => {
    container.appendChild(renderItem(item, i >= NEWS_LIMIT));
  });

  if (!hasMore) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'news__expand';

  let expanded = false;
  const update = () => {
    const hidden = container.querySelectorAll('.news-card--hidden');
    hidden.forEach(el => el.classList.toggle('news-card--hidden', expanded));
    btn.textContent = expanded
      ? 'Ver menos'
      : `Ver todo (${items.length - NEWS_LIMIT} más)`;
  };

  btn.addEventListener('click', () => { expanded = !expanded; update(); });
  update();
  container.appendChild(btn);
}

async function fetchNews() {
  const container = document.getElementById('news-list');
  if (!container) return;

  const project = getProject();
  if (!project) {
    renderError(container, fetchNews);
    return;
  }

  renderLoading(container);

  try {
    const apiBase = `https://gitlab.com/api/v4/projects/${project}/repository/files`;
    const manifestRes = await fetch(`${apiBase}/news%2Findex.json/raw?ref=main`);
    if (!manifestRes.ok) {
      // Empty manifest is a valid state — show "no news yet" rather than error.
      if (manifestRes.status === 404) {
        renderEmpty(container);
        return;
      }
      throw new Error(`manifest: ${manifestRes.status}`);
    }
    const manifest = await manifestRes.json();

    if (!Array.isArray(manifest) || manifest.length === 0) {
      renderEmpty(container);
      return;
    }

    const items = await Promise.all(manifest.map(async entry => {
      try {
        const mdRes = await fetch(`${apiBase}/${encodeURIComponent('news/' + entry.file)}/raw?ref=main`);
        if (!mdRes.ok) {
          return { ...entry, html: '<p><em>(contenido no disponible)</em></p>' };
        }
        const md = await mdRes.text();
        return { ...entry, html: md };
      } catch {
        return { ...entry, html: '<p><em>(contenido no disponible)</em></p>' };
      }
    }));

    renderList(container, items);
  } catch (err) {
    console.error('News fetch failed:', err);
    renderError(container, fetchNews);
  }
}

export function initNews() {
  fetchNews();
}