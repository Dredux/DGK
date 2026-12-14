const STATUS_TIMEOUT_MS = 5000;
const STATUS_REFRESH_MS = 60_000;

let currentAddress: string | null = null;
let refreshTimer: number | null = null;
let activeController: AbortController | null = null;

function buildPlayerText(textEl: HTMLElement, online: number | string, max: number | string) {
  textEl.textContent = '';
  const prefix = document.createTextNode('Servidor Online · Jugadores: ');
  const strong = document.createElement('strong');
  strong.textContent = `${online}/${max}`;
  textEl.appendChild(prefix);
  textEl.appendChild(strong);
}

export function checkServerStatus(address?: string) {
  if (address) currentAddress = address;
  if (!currentAddress) return;

  const dot = document.getElementById('status-dot');
  const text = document.getElementById('status-text');
  if (!dot || !text) return;

  if (activeController) activeController.abort();
  activeController = new AbortController();
  const controller = activeController;

  dot.className = 'status-dot loading';
  text.textContent = 'Comprobando servidor...';

  const timeoutId = window.setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);

  fetch(`https://api.mcsrvstat.us/2/${currentAddress}`, { signal: controller.signal })
    .then((response) => {
      clearTimeout(timeoutId);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((data) => {
      if (controller.signal.aborted) return;

      if (data && data.online) {
        dot.className = 'status-dot online';
        const players = data.players || {};
        const online = players.online ?? '?';
        const max = players.max ?? '?';
        buildPlayerText(text, online, max);
      } else {
        dot.className = 'status-dot offline';
        text.textContent = 'Servidor Offline';
      }
    })
    .catch((err) => {
      clearTimeout(timeoutId);
      if (err?.name === 'AbortError') return;
      console.warn('mcsrvstat.us fetch failed:', err?.message);
      dot.className = 'status-dot';
      text.textContent = 'No se pudo obtener el estado';
    });
}

export function startStatusPolling(address: string) {
  currentAddress = address;
  checkServerStatus();
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = window.setInterval(() => checkServerStatus(), STATUS_REFRESH_MS);
}
