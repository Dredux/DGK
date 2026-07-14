// address.js — join button copy-to-clipboard behavior.
//
// Clicking the CTA copies the server address to the clipboard and
// temporarily swaps the label to confirm the action.
//
// Accessibility:
//   - The CTA remains a standard focusable control, so keyboard behavior
//     stays native.

const CONFIRMATION_DURATION_MS = 2200;
const DEFAULT_LABEL = 'Unirse al Servidor';
const COPIED_LABEL = 'IP Copiada';
const TYPE_SPEED_MS = 65;
const ERASE_SPEED_MS = 35;
const TRANSITION_PAUSE_MS = 80;

export function initAddressChip() {
  const button = document.getElementById('join-server');
  if (!button) return;

  const labelEl = button.querySelector('.join-button-label') || button;
  const cursorEl = button.querySelector('.join-button-cursor');

  let resetTimer = null;
  let animationToken = 0;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const setCursorVisible = (visible) => {
    if (!cursorEl) return;
    cursorEl.hidden = !visible;
  };

  const cancelPendingAnimation = () => {
    animationToken++;
    if (resetTimer) {
      clearTimeout(resetTimer);
      resetTimer = null;
    }
  };

  const animateLabelChange = async (targetText, token) => {
    const startText = labelEl.textContent || '';

    for (let index = startText.length; index >= 0; index--) {
      if (token !== animationToken) return;
      labelEl.textContent = startText.slice(0, index);
      await sleep(ERASE_SPEED_MS);
    }

    await sleep(TRANSITION_PAUSE_MS);

    for (let index = 0; index <= targetText.length; index++) {
      if (token !== animationToken) return;
      labelEl.textContent = targetText.slice(0, index);
      await sleep(TYPE_SPEED_MS);
    }
  };

  const showCopiedState = () => {
    cancelPendingAnimation();
    const token = animationToken;
    button.classList.add('is-copied');
    setCursorVisible(true);

    animateLabelChange(COPIED_LABEL, token).catch((err) => {
      console.error('Could not animate copied label.', err);
    });

    resetTimer = setTimeout(() => {
      cancelPendingAnimation();
      const resetToken = animationToken;
      button.classList.remove('is-copied');
      setCursorVisible(true);
      animateLabelChange(DEFAULT_LABEL, resetToken)
        .catch((err) => {
          console.error('Could not animate default label.', err);
        })
        .finally(() => {
          if (resetToken === animationToken) {
            setCursorVisible(false);
          }
        });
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

  button.addEventListener('click', async (event) => {
    event.preventDefault();

    const text = (button.dataset.address || '').trim();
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
      console.error('Could not copy server address to clipboard.');
    }
  });

  setCursorVisible(false);
}
