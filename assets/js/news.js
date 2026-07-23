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
// - Only the first NEWS_LIMIT articles are visible; a "Ver todo" button reveals the rest.
// - Inside each article, body text is clamped to MAX_BODY_HEIGHT px with its own "ver más".

const NEWS_LIMIT = 2;          // artículos visibles al inicio
const MAX_BODY_HEIGHT = 120;   // altura máxima antes del truncado individual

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

// ---- Render states ----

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

// ---- Construcción de una tarjeta (con truncado individual) ----

function renderItem(item) {
  const article = document.createElement('article');
  article.className = 'news-card';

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
  if (typeof marked !== 'undefined') {
    body.innerHTML = marked.parse(item.html || '');
  } else {
    body.innerHTML = `<pre>${escapeHtml(item.html || '')}</pre>`;
  }
  article.appendChild(body);

  // Botón individual "ver más" (se mostrará solo si el contenido lo necesita)
  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'news__expand';
  expandBtn.textContent = 'Ver más';
  expandBtn.setAttribute('aria-label', 'Ampliar contenido de la noticia');
  expandBtn.style.display = 'none'; // se decidirá al aplicar el clamp
  article.appendChild(expandBtn);

  let expanded = false;
  expandBtn.addEventListener('click', () => {
    expanded = !expanded;
    if (expanded) {
      body.classList.remove('news-card__body--clamped');
      expandBtn.textContent = 'Ver menos';
    } else {
      body.classList.add('news-card__body--clamped');
      expandBtn.textContent = 'Ver más';
    }
  });

  return article;
}

// ---- Aplica el truncado a los artículos actualmente visibles ----

function applyClampToVisibleCards(container) {
  const cards = container.querySelectorAll('.news-card:not(.news-card--hidden)');
  cards.forEach(card => {
    const body = card.querySelector('.news-card__body');
    const btn = card.querySelector('.news__expand');
    if (!body || !btn) return;

    // Resetea el estado: sin clamp y botón oculto
    body.classList.remove('news-card__body--clamped');
    btn.style.display = 'none';

    // Comprueba si necesita clamp (scrollHeight > MAX_BODY_HEIGHT)
    if (body.scrollHeight > MAX_BODY_HEIGHT) {
      body.classList.add('news-card__body--clamped');
      btn.style.display = '';   // muestra el botón
    }
  });
}

// ---- Renderiza la lista completa ----

function renderList(container, items) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  if (!items.length) {
    renderEmpty(container);
    return;
  }

  // 1. Crear todas las tarjetas
  items.forEach(item => container.appendChild(renderItem(item)));

  // 2. Ocultar las que exceden NEWS_LIMIT
  const cards = container.querySelectorAll('.news-card');
  const hiddenCards = [];
  cards.forEach((card, i) => {
    if (i >= NEWS_LIMIT) {
      card.classList.add('news-card--hidden');
      hiddenCards.push(card);
    }
  });

  // 3. Botón global "Ver todo" si hay artículos ocultos
  if (hiddenCards.length > 0) {
    const globalBtn = document.createElement('button');
    globalBtn.type = 'button';
    globalBtn.className = 'news__expand';
    let expanded = false;

    const updateGlobal = () => {
      hiddenCards.forEach(card =>
        card.classList.toggle('news-card--hidden', !expanded)
      );
      globalBtn.textContent = expanded
        ? 'Ver menos'
        : `Ver todo (${hiddenCards.length} más)`;

      // Reaplica el clamp a los artículos que acaban de mostrarse/ocultarse
      applyClampToVisibleCards(container);
    };

    globalBtn.addEventListener('click', () => {
      expanded = !expanded;
      updateGlobal();
    });

    updateGlobal(); // establece el texto inicial y aplica el clamp a los visibles
    container.appendChild(globalBtn);
  } else {
    // Si no hay ocultos, solo aplica el clamp a los primeros (todos)
    applyClampToVisibleCards(container);
  }
}

// ---- Fetch principal ----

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