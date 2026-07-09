// status.js — server status widget (mcsrvstat.us).
//
// Behavior:
//   - On load and every STATUS_REFRESH_MS, fetch the server status.
//   - AbortController enforces a STATUS_TIMEOUT_MS ceiling on each fetch.
//   - Previous in-flight requests are aborted when a new one starts
//     (prevents stale data from winning on rapid server switches).
//   - The dot is the source of truth for state:
//       .loading  → grey, pulsing (CSS keyframes), shown until first response
//       .online   → green, fixed
//       .offline  → red, fixed
//       (no class)→ grey, fixed (used on error: API unreachable / timeout)
//   - All dynamic text is written via textContent / DOM nodes — never
//     innerHTML — so a hostile API payload can't inject markup.
//   - The container has role="status" + aria-live="polite" + aria-atomic="true"
//     in the HTML, so screen readers announce changes as a whole.
//
// The status endpoint is dynamic — it updates when the selected server changes.

const STATUS_TIMEOUT_MS = 5000;
const STATUS_REFRESH_MS = 60_000;

let currentAddress = null;
let refreshTimer = null;
let activeController = null;

function setJoinButtonState(online) {
  const btn = document.getElementById('join-server');
  if (!btn) return;
  btn.classList.toggle('is-offline', !online);
}

function buildPlayerText(textEl, online, max) {
  textEl.textContent = '';
  const prefix = document.createTextNode('Servidor Online | Jugadores: ');
  const strong = document.createElement('strong');
  strong.textContent = `${online}/${max}`;
  textEl.appendChild(prefix);
  textEl.appendChild(strong);
}

export function checkServerStatus(address) {
  if (address) currentAddress = address;
  if (!currentAddress) return;

  const dot = document.getElementById('status-dot');
  const text = document.getElementById('status-text');
  if (!dot || !text) return;

  // Abort previous in-flight request
  if (activeController) activeController.abort();
  activeController = new AbortController();
  const controller = activeController;

  dot.className = 'status-dot loading';
  setJoinButtonState(true);
  text.textContent = 'Comprobando servidor...';

  const timeoutId = setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);

  fetch(`https://api.mcsrvstat.us/2/${currentAddress}`, { signal: controller.signal })
    .then(response => {
      clearTimeout(timeoutId);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(data => {
      // Skip if this was aborted (a newer request is in flight)
      if (controller.signal.aborted) return;

      if (data && data.online) {
        dot.className = 'status-dot online';
        setJoinButtonState(true);
        const players = data.players || {};
        const online = players.online ?? '?';
        const max = players.max ?? '?';
        buildPlayerText(text, online, max);
      } else {
        dot.className = 'status-dot offline';
        setJoinButtonState(false);
        text.textContent = 'Servidor Offline';
      }
    })
    .catch(err => {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') return; // intentional abort, not an error
      console.warn('mcsrvstat.us fetch failed:', err && err.message);
      dot.className = 'status-dot';
      setJoinButtonState(false);
      text.textContent = 'No se pudo obtener el estado';
    });
}

export function startStatusPolling(address) {
  currentAddress = address;
  checkServerStatus();
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(checkServerStatus, STATUS_REFRESH_MS);
}
