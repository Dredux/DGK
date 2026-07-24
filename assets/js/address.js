// address.js — join button copy-to-clipboard behavior.
//
// Clicking the CTA copies the server address to the clipboard and
// temporarily swaps the label to confirm the action.
//
// Accessibility:
//   - The CTA remains a standard focusable control, so keyboard behavior
//     stays native.

const CONFIRMATION_DURATION_MS = 2200;
const DEFAULT_LABEL = 'Copiar IP';
const COPIED_LABEL = 'IP Copiada';
const TYPE_SPEED_MS = 65;
const ERASE_SPEED_MS = 35;
const TRANSITION_PAUSE_MS = 80;
const TOAST_DURATION_MS = 2000;

// Toast element cache
let toastElement = null;
let toastTimeout = null;

function createToast(message) {
  // Remove any existing toast
  if (toastElement) {
    toastElement.remove();
    toastElement = null;
  }
  if (toastTimeout) {
    clearTimeout(toastTimeout);
    toastTimeout = null;
  }

  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.textContent = message;
  document.body.appendChild(el);
  toastElement = el;

  // Force reflow to trigger transition
  void el.offsetWidth;
  el.classList.add('toast--visible');

  // Auto-hide after TOAST_DURATION_MS
  toastTimeout = setTimeout(() => {
    if (el) {
      el.classList.remove('toast--visible');
      // Remove from DOM after transition
      setTimeout(() => {
        if (el.parentNode) {
          el.remove();
        }
        if (toastElement === el) {
          toastElement = null;
        }
      }, 400);
    }
    toastTimeout = null;
  }, TOAST_DURATION_MS);
}

export function initAddressChip() {
  const copyButtons = [
    document.getElementById('join-server'),
    document.getElementById('copy-address'),
  ].filter(Boolean);

  if (!copyButtons.length) return;

  const primaryButton = document.getElementById('join-server');
  const primaryLabelEl = primaryButton?.querySelector('.join-button-label') || primaryButton;
  const primaryCursorEl = primaryButton?.querySelector('.join-button-cursor');

  let resetTimer = null;
  let animationToken = 0;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const setCursorVisible = (visible) => {
    if (!primaryCursorEl) return;
    primaryCursorEl.hidden = !visible;
  };

  const cancelPendingAnimation = () => {
    animationToken++;
    if (resetTimer) {
      clearTimeout(resetTimer);
      resetTimer = null;
    }
  };

  const animateLabelChange = async (labelEl, targetText, token) => {
    const startText = labelEl?.textContent || '';

    for (let index = startText.length; index >= 0; index--) {
      if (token !== animationToken) return;
      if (labelEl) labelEl.textContent = startText.slice(0, index);
      await sleep(ERASE_SPEED_MS);
    }

    await sleep(TRANSITION_PAUSE_MS);

    for (let index = 0; index <= targetText.length; index++) {
      if (token !== animationToken) return;
      if (labelEl) labelEl.textContent = targetText.slice(0, index);
      await sleep(TYPE_SPEED_MS);
    }
  };

  const showCopiedState = () => {
    cancelPendingAnimation();
    const token = animationToken;
    primaryButton?.classList.add('is-copied');
    setCursorVisible(true);

    animateLabelChange(primaryLabelEl, COPIED_LABEL, token).catch((err) => {
      console.error('Could not animate copied label.', err);
    });

    // Show toast notification
    createToast('IP copiada al portapapeles');

    resetTimer = setTimeout(() => {
      cancelPendingAnimation();
      const resetToken = animationToken;
      primaryButton?.classList.remove('is-copied');
      setCursorVisible(true);
      animateLabelChange(primaryLabelEl, DEFAULT_LABEL, resetToken)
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

  const handleCopyClick = async (event) => {
    event.preventDefault();

    const target = event.currentTarget;
    const text = (target?.dataset.address || '').trim();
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
  };

    const handleCopyKeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
      event.currentTarget.click();
    };

    copyButtons.forEach((button) => {
      button.addEventListener('click', handleCopyClick);
      button.addEventListener('keydown', handleCopyKeydown);
    });

  setCursorVisible(false);
}