import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SECTION_IDS, store } from './store';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
type Range = { top: number; h: number; s: number; e: number };
let ranges: Range[] = [];
const listeners = new Set<(p: number) => void>();

/**
 * Story mapping. Each section has a "plateau" [s, e] of scroll positions where it owns the view
 * (story === index). Between plateaus the story value interpolates, which drives the 3D morphs.
 */
function measure() {
  const vh = window.innerHeight;
  ranges = SECTION_IDS.map((id) => {
    const el = document.getElementById(id);
    if (!el) return { top: 0, h: vh, s: 0, e: 0 };
    const top = el.getBoundingClientRect().top + window.scrollY;
    const h = el.offsetHeight;
    const d = h - vh;
    return { top, h, s: top + Math.min(0, d / 2), e: top + Math.max(d, d / 2) };
  });
  const max = document.documentElement.scrollHeight - vh;
  // Last sections may never be centred; clamp their plateau to the end of the page.
  for (const r of ranges) {
    r.s = Math.min(r.s, max);
    r.e = Math.min(r.e, max);
  }
}

function update() {
  const y = window.scrollY;
  const n = ranges.length;
  if (!n) return;
  let story = 0;
  if (y <= ranges[0].e) story = 0;
  else {
    story = n - 1;
    for (let i = 0; i < n - 1; i++) {
      const a = ranges[i], b = ranges[i + 1];
      if (y <= a.e) { story = i; break; }
      if (y < b.s) { story = i + (y - a.e) / Math.max(1, b.s - a.e); break; }
    }
  }
  store.story = story;
  const vh = window.innerHeight;
  for (let i = 0; i < n; i++) {
    const r = ranges[i];
    store.local[i] = gsap.utils.clamp(0, 1, (y - r.top) / Math.max(1, r.h - vh));
  }
  const max = document.documentElement.scrollHeight - vh;
  const p = max > 0 ? y / max : 0;
  listeners.forEach((fn) => fn(p));
}

export function onProgress(fn: (p: number) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function initScroll() {
  if (!store.reduced) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    lenis.on('scroll', (e: { velocity: number }) => {
      store.velocity = e.velocity;
      ScrollTrigger.update();
    });
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  ScrollTrigger.addEventListener('refresh', () => { measure(); update(); });
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', () => ScrollTrigger.refresh());
  // Fonts and late layout can shift sections — re-measure once they settle.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  measure();
  update();
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.8, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else el.scrollIntoView({ behavior: store.reduced ? 'auto' : 'smooth' });
}

export function lockScroll(lock: boolean) {
  if (!lenis) { document.documentElement.style.overflow = lock ? 'hidden' : ''; return; }
  if (lock) lenis.stop(); else lenis.start();
}

export { gsap, ScrollTrigger };
