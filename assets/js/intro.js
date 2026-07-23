// intro.js — small enhancements for the modpack intro card

const TYPE_SPEED = 28;
const START_DELAY = 300;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function runTyping(el) {
  if (!el) return;
  const text = el.dataset.text || el.textContent || '';
  if (!text) return;
  el.textContent = '';
  let i = 0;
  function tick() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      i++;
      setTimeout(tick, TYPE_SPEED);
    }
  }
  tick();
}

export function initModpackIntro() {
  const card = document.querySelector('.modpack-card');
  if (!card) return;

  // Respect reduced motion
  if (prefersReducedMotion()) {
    card.classList.add('revealed');
    return;
  }

  // Staggered reveal
  setTimeout(() => {
    card.classList.add('revealed');
    const typeEl = card.querySelector('.intro-type');
    if (typeEl) runTyping(typeEl);
  }, START_DELAY);
}
