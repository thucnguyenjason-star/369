// Landscape and cinematic share one browser tint. The landscape keeps updating
// behind the overlay so the exit fade always ends on the current sky.
const meta = document.getElementById('theme-color-meta');
const root = document.documentElement;
const midnight = '#142033';
let sky = '#ffffff';
let ground = sky;
let cover = 0;

function blend(color) {
  if (!cover) return color;
  if (cover === 1) return midnight;
  return '#' + [1, 3, 5].map(i => {
    const a = parseInt(color.slice(i, i + 2), 16);
    const b = parseInt(midnight.slice(i, i + 2), 16);
    return Math.round(a + (b - a) * cover).toString(16).padStart(2, '0');
  }).join('');
}

function sync() {
  const top = blend(sky);
  if (meta.content !== top) meta.content = top;
  root.style.setProperty('--edge-sky', top);
  root.style.setProperty('--edge-ground', blend(ground));
}

export function setLandscapeTint(top = '#ffffff', bottom = top) {
  if (sky === top && ground === bottom) return;
  sky = top;
  ground = bottom;
  sync();
}

export function coverBrowserEdges(element) {
  let frame;
  cover = 1;
  sync();
  function followFade() {
    cover = Number(getComputedStyle(element).opacity);
    sync();
    if (cover > 0) frame = requestAnimationFrame(followFade);
  }
  function start(event) {
    if (event.animationName === 'universe-exit' || event.animationName === 'awakening-exit') followFade();
  }
  element.addEventListener('animationstart', start);
  return () => {
    cancelAnimationFrame(frame);
    element.removeEventListener('animationstart', start);
    cover = 0;
    sync();
  };
}
