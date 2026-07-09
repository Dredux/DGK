// address.js — server address chip with copy-to-clipboard.
//
// Clicking the chip copies the server address to the clipboard.
// The clipboard icon swaps to a checkmark for 1.5s on success.
//
// Accessibility:
//   - The button is a real <button type="button">, so keyboard focus
//     and Enter/Space already work.
//   - A separate sr-only <span id="copy-confirmation" aria-live="polite">
//     receives a confirmation string after a successful copy so screen
//     readers announce the outcome.

const CONFIRMATION_DURATION_MS = 1500;

export function initAddressChip() {
  const chip = document.getElementById('copy-address');
  if (!chip) return;

  const valueEl = document.getElementById('address-value');
  const confirmationEl = document.getElementById('copy-confirmation');
  if (!valueEl) return;

  let resetTimer = null;

  const showCopiedState = () => {
    chip.classList.add('is-copied');
    if (confirmationEl) {
      confirmationEl.textContent = 'Dirección del servidor copiada al portapapeles';
    }
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      chip.classList.remove('is-copied');
      if (confirmationEl) confirmationEl.textContent = '';
      resetTimer = null;
    }, CONFIRMATION_DURATION_MS);
  };

  const fallbackCopy = (text) => {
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
