// servers.js — server address list.
//
// Edit this file to add more game modes. Each entry shows up as a row
// in the Connect section.
//
//   name:    display name (Spanish OK)
//   address: hostname the player adds in Minecraft
//   mode:    'live' shows normally; 'planned' shows muted with a "Pronto" badge
//
// To add a new mode (e.g. Hardcore):
//   1. Create the SRV record on Cloudflare DNS:
//        _minecraft._tcp.hardcore.dgk.he4d.net  SRV  ...
//   2. Add an entry below:
//        { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'live' },
//   3. Push. Page picks it up next refresh.

export const SERVERS = [
  { name: 'Survival', address: 'survival.dgk.he4d.net', mode: 'live' },
  // { name: 'Hardcore', address: 'hardcore.dgk.he4d.net', mode: 'planned' },
  // { name: 'Vanilla',  address: 'vanilla.dgk.he4d.net',  mode: 'planned' },
];

export function renderServers(container) {
  if (!container) return;
  const rows = SERVERS.map(s => {
    const isPlanned = s.mode === 'planned';
    return `
      <li class="server-row${isPlanned ? ' server-row--planned' : ''}">
        <span class="server-row__name">${escapeHtml(s.name)}</span>
        <code class="server-row__address">${escapeHtml(s.address)}</code>
        ${isPlanned ? '<span class="server-row__badge">Pronto</span>' : ''}
      </li>
    `;
  }).join('');
  container.innerHTML = `<ul class="server-list">${rows}</ul>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}