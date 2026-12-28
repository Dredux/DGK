const CONFIRMATION_DURATION_MS = 2200;
const DEFAULT_LABEL = 'Copiar IP';
const COPIED_LABEL = 'IP Copiada';
const TYPE_SPEED_MS = 60;
const ERASE_SPEED_MS = 32;
const TRANSITION_PAUSE_MS = 75;
const TOAST_DURATION_MS = 2200;

let toastElement: HTMLDivElement | null = null;
let toastTimeout: number | null = null;

function createToast(message: string) {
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

  void el.offsetWidth;
  el.classList.add('toast--visible');

  toastTimeout = window.setTimeout(() => {
    el.classList.remove('toast--visible');
    window.setTimeout(() => {
      if (el.parentNode) el.remove();
      if (toastElement === el) toastElement = null;
    }, 350);
    toastTimeout = null;
  }, TOAST_DURATION_MS);
}

export function initAddressChip() {
  const copyButtons = [
    document.getElementById('join-server'),
    document.getElementById('copy-address'),
  ].filter((el): el is HTMLElement => Boolean(el));

  if (!copyButtons.length) return;

  const primaryButton = document.getElementById('join-server');
  const primaryLabelEl =
    (primaryButton?.querySelector('.join-button-label') as HTMLElement | null) || primaryButton;
  const primaryCursorEl = primaryButton?.querySelector('.join-button-cursor') as HTMLElement | null;

  let resetTimer: number | null = null;
  let animationToken = 0;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const setCursorVisible = (visible: boolean) => {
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

  const animateLabelChange = async (labelEl: HTMLElement | null, targetText: string, token: number) => {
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

    createToast('IP copiada al portapapeles');

    resetTimer = window.setTimeout(() => {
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

  const fallbackCopy = (text: string) => {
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
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };

  const handleCopyClick = async (event: Event) => {
    event.preventDefault();
    const target = event.currentTarget as HTMLElement | null;
    const text = (target?.dataset.address || '').trim();
    if (!text) return;

    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (err) {
        console.warn('navigator.clipboard.writeText failed, trying fallback:', err);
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

  const handleCopyKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    (event.currentTarget as HTMLElement | null)?.click();
  };

  copyButtons.forEach((button) => {
    button.addEventListener('click', handleCopyClick);
    button.addEventListener('keydown', handleCopyKeydown);
  });

  setCursorVisible(false);
}
