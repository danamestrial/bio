// The page's one animation loop: pointer and scroll parallax, the veil that
// blurs the scene, and the portrait shrinking into its dock. Sleeps when idle.
// The face inside the portrait moves by itself, with CSS transitions: Avatar.astro.
const POINTER_MS = 220; // time constant of the pointer follow; larger = lazier
const SCROLL_MS = 70; // same for scrolling; softens wheel steps and the Back button
const LIFT = 2.8; // scroll parallax: px a layer rises over the first screen, per unit of depth
const BLURRED_AT = 0.65; // share of the first screen scrolled when the blur is complete
const FADED_AT = 0.28; // same, for the greeting and menu being gone
const GLIDE_MS = [900, 1500]; // shortest and longest scroll after clicking a link

const $ = (id: string) => document.getElementById(id)!;
const scene = $('scene');
const veil = $('veil');
const haze = $('haze');
const dock = $('dock');
const around = $('around');
const portrait = $('portrait');
const layers = [...document.querySelectorAll<HTMLElement | SVGElement>('[data-depth]')].map((el) => ({
  el,
  depth: Number(el.dataset.depth),
}));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

// Pointer offset from the viewport centre, each axis -1..1, and scroll in px.
const target = { x: 0, y: 0, scroll: 0 };
const current = { x: 0, y: 0, scroll: 0 };
let screen = 1; // height of the first screen
let travel = 1; // scroll distance until the portrait sticks to the top
let docked = 1; // its scale once there
let glide: { from: number; to: number; start: number; ms: number } | null = null;
let frame = 0;
let last = 0;

/** True once the first screen's controls have faded; the portrait then leads back up. */
export let away = false;
let onAway: (away: boolean) => void = () => {};
export function whenAway(fn: typeof onAway) {
  onAway = fn;
  fn(away);
}

function measure() {
  const css = getComputedStyle(dock);
  const height = parseFloat(css.marginTop) * 2;
  // A collapsed or hidden window has no height. Dividing by it gives NaN, which would
  // stick in `current` and hide the greeting and menu for good. Wait for the next resize.
  if (!height) return;
  screen = height;
  travel = Math.max(1, screen / 2 - parseFloat(css.top));
  docked = parseFloat(css.getPropertyValue('--dock-size')) / portrait.offsetWidth;
}

function render() {
  const p = clamp(current.scroll / screen);
  const lift = reduced.matches ? 0 : p * LIFT;
  for (const { el, depth } of layers) {
    // Opposite to the pointer, as if leaning to look that way.
    el.style.transform = `translate3d(${-current.x * depth}px, ${-depth * (current.y / 2 + lift)}px, 0)`;
  }

  const blur = smooth(p / BLURRED_AT);
  veil.style.opacity = `${blur}`;
  veil.style.visibility = blur ? 'visible' : 'hidden';
  haze.style.opacity = `${clamp((p - 0.6) / 0.3)}`;
  scene.toggleAttribute('data-still', blur === 1);

  // Position is plain CSS (sticky); only the size is set here.
  const t = current.scroll / travel;
  const scale = 1 + (docked - 1) * (reduced.matches ? Number(t >= 1) : smooth(t));
  portrait.style.transform = around.style.transform = `scale(${scale})`;
  portrait.toggleAttribute('data-docked', t >= 1);

  const fade = 1 - clamp(p / FADED_AT);
  around.style.opacity = `${fade}`;
  around.style.visibility = fade ? '' : 'hidden';
  if (away !== !fade) onAway((away = !fade));
}

function tick(now: number) {
  const dt = now - last;
  last = now;
  if (glide) {
    const t = clamp((now - glide.start) / glide.ms);
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo({ top: glide.from + (glide.to - glide.from) * eased, behavior: 'instant' });
    if (t === 1) glide = null;
  }
  target.scroll = clamp(scrollY / screen) * screen; // nothing changes below the first screen
  let moving = !!glide;
  for (const [key, ms, close] of [['x', POINTER_MS, 0.001], ['y', POINTER_MS, 0.001], ['scroll', SCROLL_MS, 0.3]] as const) {
    const gap = target[key] - current[key];
    if (Math.abs(gap) < close || reduced.matches) current[key] = target[key];
    else {
      current[key] += gap * (1 - Math.exp(-dt / ms));
      moving = true;
    }
  }
  render();
  frame = moving ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}

/** Scroll softly to a point on the page. Any input from the visitor takes over. */
export function glideTo(top: number) {
  if (reduced.matches) return scrollTo({ top, behavior: 'instant' });
  const [min, max] = GLIDE_MS;
  const ms = Math.min(max, min + Math.abs(top - scrollY) / 5);
  glide = { from: scrollY, to: top, start: performance.now(), ms };
  wake();
}
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
  addEventListener(type, () => (glide = null), { passive: true });

// In-page links: native without this, only softer with it.
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  glideToHash();
});
// Back and Forward: to the section in the address, or the top.
addEventListener('popstate', glideToHash);

function glideToHash() {
  const section = document.getElementById(location.hash.slice(1));
  section?.focus({ preventScroll: true });
  glideTo(section ? section.getBoundingClientRect().top + scrollY : 0);
}

addEventListener('scroll', () => clamp(scrollY / screen) * screen !== current.scroll && wake(), { passive: true });
addEventListener('resize', () => {
  measure();
  wake();
});
addEventListener('pointermove', (e) => {
  // Nothing to see through the finished blur.
  if (e.pointerType !== 'mouse' || reduced.matches || scene.hasAttribute('data-still')) return;
  target.x = (e.clientX / innerWidth) * 2 - 1;
  target.y = (e.clientY / innerHeight) * 2 - 1;
  wake();
});
const centre = () => {
  target.x = target.y = 0;
  wake();
};
document.documentElement.addEventListener('pointerleave', centre);
reduced.addEventListener('change', centre);

// Sections rise in once. Only blocks still below the fold are ever hidden, and only from here.
const seen = new IntersectionObserver(
  (entries) => {
    for (const { target: el, isIntersecting, boundingClientRect } of entries) {
      const below = !isIntersecting && boundingClientRect.top > 0;
      el.toggleAttribute('data-below', below);
      if (!below) seen.unobserve(el);
    }
  },
  { rootMargin: '0px 0px -12% 0px' },
);
for (const el of document.querySelectorAll('[data-rise]')) seen.observe(el);

measure();
current.scroll = target.scroll = clamp(scrollY / screen) * screen; // a restored position starts settled
render();
