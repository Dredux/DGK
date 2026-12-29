const TYPE_SPEED_MS = 75;
const ERASE_SPEED_MS = 38;
const PAUSE_MS = 2800;

let activeTimer: number | null = null;

const TAGLINES = [
  'NETHERITE EDITION · NEOFORGE 1.21.1',
  'CURATED BY DREDUX & GHOSTKAGE · HE4D GAMING',
  'CREATE 6 · AERONAUTICS · SUBMARINE · HYPERTUBE',
  'BOOK OF DRAGONS · ALEXs MOBS & CAVES · TIDE 2',
  'TERRALITH · CONTINENTS · HOLLOWMARCH · DISTANT HORIZONS',
  'RPG SERIES · SKILL TREE · BETTER COMBAT · SPELL ENGINE',
  'CATACLYSM · MOWZIEs MOBS · DUNGEONS ARISE · YUNGs',
  'MCA REBORN · FARMERs DELIGHT · SOPHISTICATED STORAGE',
];

function shuffle(arr: string[]): string[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function initTypingTagline(customTaglines?: string[]) {
  const el = document.getElementById('typing-text');
  if (!el) return;

  const source = customTaglines && customTaglines.length > 0 ? customTaglines : TAGLINES;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = source[0];
    return;
  }

  let taglines = [source[0], ...shuffle(source.slice(1))];
  let lineIdx = 0;
  let charIdx = 0;
  let erasing = false;

  if (activeTimer) clearTimeout(activeTimer);

  function tick() {
    const line = taglines[lineIdx];

    if (!erasing) {
      charIdx++;
      el!.textContent = line.slice(0, charIdx);

      if (charIdx === line.length) {
        erasing = true;
        activeTimer = window.setTimeout(tick, PAUSE_MS);
        return;
      }
      activeTimer = window.setTimeout(tick, TYPE_SPEED_MS);
    } else {
      charIdx--;
      el!.textContent = line.slice(0, charIdx);

      if (charIdx === 0) {
        erasing = false;
        lineIdx = (lineIdx + 1) % taglines.length;
        if (lineIdx === 0) {
          taglines = shuffle(source);
        }
        activeTimer = window.setTimeout(tick, TYPE_SPEED_MS);
        return;
      }
      activeTimer = window.setTimeout(tick, ERASE_SPEED_MS);
    }
  }

  tick();
}
