import { getSelectedServer } from './servers';

const PLACEHOLDER_PROJECT = 'OWNER%2FREPO';

interface GitLabReleaseLink {
  name?: string;
  url?: string;
  direct_asset_url?: string;
  link_type?: string;
}

interface GitLabRelease {
  tag_name: string;
  name?: string;
  description?: string;
  released_at?: string;
  assets?: {
    links?: GitLabReleaseLink[];
  };
}

function getProject(): string | null {
  const meta = document.querySelector('meta[name="gitlab-project"]');
  if (!meta) return null;
  const value = (meta.getAttribute('content') || '').trim();
  return value || null;
}

function matchesEditionTag(tagName: string, prefixes: string[]): boolean {
  const lower = tagName.trim().toLowerCase();
  return prefixes.some((prefix) => lower.startsWith(prefix.toLowerCase()));
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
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
  const skel = document.createElement('div');
  skel.className = 'release-skeleton';
  container.appendChild(skel);
}

function renderEmpty(container: HTMLElement, editionName: string) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');
  const p = document.createElement('p');
  p.className = 'releases-empty';
  p.textContent = `Aún no hay releases publicadas para ${editionName}.`;
  container.appendChild(p);
}

function renderList(container: HTMLElement, releases: GitLabRelease[]) {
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
        a.rel = 'noopener noreferrer';
        a.textContent = link.name || 'Descargar modpack';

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

function renderError(container: HTMLElement, retry: () => void) {
  clearNode(container);
  container.setAttribute('aria-busy', 'false');

  const wrap = document.createElement('div');
  wrap.style.display = 'grid';
  wrap.style.gap = '10px';
  wrap.style.justifyItems = 'start';

  const msg = document.createElement('p');
  msg.className = 'releases-error';
  msg.textContent = 'No se pudieron cargar las releases.';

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
    renderError(container, fetchReleases);
    return;
  }

  const server = getSelectedServer();
  renderLoading(container);

  const url = `https://gitlab.com/api/v4/projects/${project}/releases?per_page=30`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const releases: GitLabRelease[] = await res.json();
    const filtered = Array.isArray(releases)
      ? releases.filter((rel) => matchesEditionTag(rel.tag_name || '', server.releasePrefixes))
      : [];

    if (filtered.length === 0) {
      renderEmpty(container, `DGK — ${server.edition}`);
    } else {
      renderList(container, filtered.slice(0, 1));
    }
  } catch (err) {
    console.error('GitLab Releases API fetch failed:', err);
    renderError(container, fetchReleases);
  }
}

export function setReleasesVisible(visible: boolean) {
  const section = document.querySelector('.releases') as HTMLElement | null;
  if (section) {
    section.style.display = visible ? '' : 'none';
  }
}

export function initReleases() {
  fetchReleases();
}
