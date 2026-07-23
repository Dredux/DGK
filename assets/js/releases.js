// releases.js — GitLab Releases API + render.
//
// Endpoint:
//   GET https://gitlab.com/api/v4/projects/{PROJECT}/releases?per_page=5
//
// Each release has:
//   - tag_name, name, description
//   - released_at, author { name }
//   - assets.links[] with name, url, link_type
//
// Project is set via <meta name="gitlab-project"> in index.html.
//
// Rendering contract (elements must exist in index.html):
//   - <div id="releases-list"> — receives skeleton / list / error UI
//
// The container has aria-live="polite" + aria-busy toggling in index.html,
// so screen readers get the loading → loaded transition.

const PLACEHOLDER_PROJECT = 'OWNER%2FREPO';

function getProject() {
  const meta = document.querySelector('meta[name="gitlab-project"]');
  if (!meta) return null;
  const value = (meta.getAttribute('content') || '').trim();
  return value || null;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function renderLoading(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 2; i++) {
    const skel = document.createElement('div');
    skel.className = 'release-skeleton';
    container.appendChild(skel);
  }
}

function renderEmpty(container) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const p = document.createElement('p');
  p.className = 'releases-empty';
  p.textContent = 'Aún no hay releases.';
  container.appendChild(p);
}

function renderList(container, releases) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  for (const rel of releases) {
    const article = document.createElement('article');
    article.className = 'release-card';

    const head = document.createElement('header');
    head.className = 'release-card__head';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'release-card__title-wrap';

    const title = document.createElement('h3');
    title.className = 'release-card__title';
    title.textContent = rel.name || rel.tag_name;
    titleWrap.appendChild(title);

    const tag = document.createElement('span');
    tag.className = 'release-card__tag';
    tag.textContent = rel.tag_name;
    titleWrap.appendChild(tag);

    head.appendChild(titleWrap);

    const date = document.createElement('time');
    date.className = 'release-card__date';
    date.dateTime = rel.released_at || '';
    date.textContent = formatDate(rel.released_at);
    head.appendChild(date);

    article.appendChild(head);

    if (rel.description) {
      const desc = document.createElement('div');
      desc.className = 'release-card__desc';
      desc.textContent = rel.description;
      article.appendChild(desc);
    }

    const assets = Array.isArray(rel.assets?.links) ? rel.assets.links : [];
    if (assets.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'release-card__assets';

      for (const link of assets) {
        const li = document.createElement('li');
        li.className = 'asset';

        const a = document.createElement('a');
        a.href = link.url || link.direct_asset_url || '#';
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = link.name || 'download';

        const type = document.createElement('span');
        type.className = 'asset__type';
        type.textContent = (link.link_type || 'asset').toUpperCase();

        li.appendChild(a);
        li.appendChild(type);
        ul.appendChild(li);
      }

      article.appendChild(ul);
    }

    container.appendChild(article);
  }
}

function renderError(container, retry) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const wrap = document.createElement('div');
  wrap.style.display = 'grid';
  wrap.style.gap = '8px';
  wrap.style.justifyItems = 'start';

  const msg = document.createElement('p');
  msg.className = 'releases-error';
  msg.textContent = 'No se pudieron cargar las releases — reintentar';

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

async function fetchReleases() {
  const container = document.getElementById('releases-list');
  if (!container) return;

  const project = getProject();
  if (!project || project === PLACEHOLDER_PROJECT) {
    console.warn(
      'GitLab project not configured. Set <meta name="gitlab-project" content="owner%2Frepo"> in index.html — see the comment block above the meta tag for setup steps.'
    );
    renderError(container, fetchReleases);
    return;
  }

  renderLoading(container);

  const url = `https://gitlab.com/api/v4/projects/${project}/releases?per_page=1`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const releases = await res.json();
    if (!Array.isArray(releases) || releases.length === 0) {
      renderEmpty(container);
    } else {
      renderList(container, releases);
    }
  } catch (err) {
    console.error('GitLab Releases API fetch failed:', err);
    renderError(container, fetchReleases);
  }
}

export function setReleasesVisible(visible) {
  const section = document.querySelector('.releases');
  if (section) {
    section.style.display = visible ? '' : 'none';
  }
}

export function initReleases() {
  fetchReleases();
}