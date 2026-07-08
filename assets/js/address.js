// address.js — server address chip with copy-to-clipboard.
//
// The chip is a single <button>. Clicking anywhere on it copies the
// textContent of <code id="address-value"> to the clipboard, then
// swaps the icon to ✓ and the label to "Copiado" for 1.5s.
//
// Accessibility:
//   - The button is a real <button type="button">, so keyboard focus
//     and Enter/Space already work.
//   - A separate sr-only <span id="copy-confirmation" aria-live="polite">
//     receives a confirmation string after a successful copy so screen
//     readers announce the outcome (the visible label change is purely
//     visual and lives inside the button).

const CONFIRMATION_DURATION_MS = 1500;
const COPIED_ICON = 'OK';
const COPIED_LABEL = 'Copiado';
const FALLBACK_ICON = 'COPY';
const FALLBACK_LABEL = 'Copiar';

export function initAddressChip() {
  const chip = document.getElementById('copy-address');
  if (!chip) return;

  const valueEl = document.getElementById('address-value');
  const iconEl = chip.querySelector('.copy-icon');
  const labelEl = chip.querySelector('.copy-label');
  const confirmationEl = document.getElementById('copy-confirmation');
  if (!valueEl || !iconEl || !labelEl) return;

  let resetTimer = null;

  const showCopiedState = () => {
    iconEl.textContent = COPIED_ICON;
    labelEl.textContent = COPIED_LABEL;
    chip.classList.add('is-copied');
    if (confirmationEl) {
      confirmationEl.textContent = 'Dirección del servidor copiada al portapapeles';
    }
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      iconEl.textContent = FALLBACK_ICON;
      labelEl.textContent = FALLBACK_LABEL;
      chip.classList.remove('is-copied');
      if (confirmationEl) confirmationEl.textContent = '';
      resetTimer = null;
    }, CONFIRMATION_DURATION_MS);
  };

  const fallbackCopy = (text) => {
    // Last-resort path for non-secure contexts where navigator.clipboard
    // is unavailable. Cloudflare Pages serves over HTTPS, so this
    // shouldn't fire in production, but it's a cheap safety net.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  chip.addEventListener('click', async () => {
    const text = (valueEl.textContent || '').trim();
    if (!text) return;

    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (err) {
        console.warn('navigator.clipboard.writeText failed, trying execCommand fallback:', err);
      }
    }
    if (!copied) {
      copied = fallbackCopy(text);
    }
    if (copied) {
      showCopiedState();
    } else {
      console.error('Could not copy address to clipboard.');
    }
  });
}
