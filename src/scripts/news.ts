import { marked } from 'marked';
import { getEditionFromDocument } from './servers';

const NEWS_LIMIT = 2;
const MAX_BODY_HEIGHT = 140;

interface NewsManifestEntry {
  id?: string;
  title?: string;
  date?: string;
  edition?: string;
  file: string;
}

interface NewsItem extends NewsManifestEntry {
  markdown: string;
}

function getProject(): string | null {
  const meta = document.querySelector('meta[name="gitlab-project"]');
  if (!meta) return null;
  return (meta.getAttribute('content') || '').trim() || null;
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function clearNode(node: HTMLElement) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function renderLoading(container: HTMLElement) {
  clearNode(container);
  container.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 2; i++) {
    const skel = document.createElement('div');
    skel.className = 'news-skeleton';
    container.appendChild(skel);
  }
}

function renderEmpty(container: HTMLElement) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const p = document.createElement('p');
  p.className = 'news-empty';
  p.textContent = 'Aún no hay noticias.';
  container.appendChild(p);
}

function renderError(container: HTMLElement, retry: () => void) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const wrap = document.createElement('div');
  wrap.style.display = 'grid';
  wrap.style.gap = '10px';
  wrap.style.justifyItems = 'start';

  const msg = document.createElement('p');
  msg.className = 'news-error';
  msg.textContent = 'No se pudieron cargar las noticias.';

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

function renderItem(item: NewsItem): HTMLElement {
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
  body.innerHTML = marked.parse(item.markdown || '', { async: false }) as string;
  article.appendChild(body);

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'news__expand';
  expandBtn.textContent = 'Ver más';
  expandBtn.setAttribute('aria-label', 'Ampliar contenido de la noticia');
  expandBtn.style.display = 'none';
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

function applyClampToVisibleCards(container: HTMLElement) {
  const cards = container.querySelectorAll('.news-card:not(.news-card--hidden)');
  cards.forEach((card) => {
    const body = card.querySelector('.news-card__body') as HTMLElement | null;
    const btn = card.querySelector('.news__expand') as HTMLElement | null;
    if (!body || !btn) return;

    body.classList.remove('news-card__body--clamped');
    btn.style.display = 'none';

    if (body.scrollHeight > MAX_BODY_HEIGHT) {
      body.classList.add('news-card__body--clamped');
      btn.style.display = '';
    }
  });
}

function renderList(container: HTMLElement, items: NewsItem[]) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  if (!items.length) {
    renderEmpty(container);
    return;
  }

  items.forEach((item) => container.appendChild(renderItem(item)));

  const cards = container.querySelectorAll('.news-card');
  const hiddenCards: Element[] = [];
  cards.forEach((card, i) => {
    if (i >= NEWS_LIMIT) {
      card.classList.add('news-card--hidden');
      hiddenCards.push(card);
    }
  });

  if (hiddenCards.length > 0) {
    const globalBtn = document.createElement('button');
    globalBtn.type = 'button';
    globalBtn.className = 'news__expand';
    let expanded = false;

    const updateGlobal = () => {
      hiddenCards.forEach((card) => card.classList.toggle('news-card--hidden', !expanded));
      globalBtn.textContent = expanded ? 'Ver menos' : `Ver todo (${hiddenCards.length} más)`;
      applyClampToVisibleCards(container);
    };

    globalBtn.addEventListener('click', () => {
      expanded = !expanded;
      updateGlobal();
    });

    updateGlobal();
    container.appendChild(globalBtn);
  } else {
    applyClampToVisibleCards(container);
  }
}

function resolveEntryEdition(entry: NewsManifestEntry): string {
  if (entry.edition && entry.edition.trim()) {
    return entry.edition.trim().toLowerCase();
  }
  const normalized = (entry.file || '').replace(/^\/+/, '').toLowerCase();
  if (normalized.startsWith('iron/')) return 'iron';
  if (normalized.startsWith('emerald/')) return 'emerald';
  if (normalized.startsWith('netherite/')) return 'netherite';
  return 'netherite';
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
      if (manifestRes.status === 404) {
        renderEmpty(container);
        return;
      }
      throw new Error(`manifest: ${manifestRes.status}`);
    }
    const manifest: NewsManifestEntry[] = await manifestRes.json();
    const currentEdition = getEditionFromDocument();
    const filteredManifest = Array.isArray(manifest)
      ? manifest.filter((entry) => {
          const entryEdition = resolveEntryEdition(entry);
          return entryEdition === currentEdition || entryEdition === 'all';
        })
      : [];

    if (filteredManifest.length === 0) {
      renderEmpty(container);
      return;
    }

    const items: NewsItem[] = await Promise.all(
      filteredManifest.map(async (entry) => {
        try {
          const mdRes = await fetch(`${apiBase}/${encodeURIComponent('news/' + entry.file)}/raw?ref=main`);
          if (!mdRes.ok) {
            return { ...entry, markdown: '*(contenido no disponible)*' };
          }
          const md = await mdRes.text();
          return { ...entry, markdown: md };
        } catch {
          return { ...entry, markdown: '*(contenido no disponible)*' };
        }
      })
    );

    renderList(container, items);
  } catch (err) {
    console.error('News fetch failed:', err);
    renderError(container, fetchNews);
  }
}

export function initNews() {
  fetchNews();
}
