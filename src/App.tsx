import { domAnimation, LazyMotion } from 'motion/react';
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Cursor } from './components/Cursor';
import { Nav } from './components/Nav';
import { gsap, initScroll, ScrollTrigger } from './lib/scroll';
import { detectQuality, detectWebGL, prefersReducedMotion } from './lib/quality';
import { store } from './lib/store';
import { Approach } from './sections/Approach';
import { Capabilities } from './sections/Capabilities';
import { Challenge } from './sections/Challenge';
import { Contact, Footer } from './sections/Contact';
import { DigitalTwin } from './sections/DigitalTwin';
import { Ecosystem } from './sections/Ecosystem';
import { Hero } from './sections/Hero';
import { Solutions } from './sections/Solutions';
import { Vision } from './sections/Vision';

// The 3D engine (three.js + R3F) is code-split and loaded after first paint.
const Experience = lazy(() => import('./three/Experience'));

// Device detection runs in the browser only (the page is also pre-rendered at build time).
if (typeof window !== 'undefined') {
  store.reduced = prefersReducedMotion();
  store.quality = detectQuality();
  store.portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
}

export default function App() {
  const [load3D, setLoad3D] = useState(false);
  // Decided after mount so the first client render matches the pre-rendered HTML.
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('reduced', store.reduced);
    initScroll();
  }, []);

  useEffect(() => {
    // Pointer → shared store (normalised, y up)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      store.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      store.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move, { passive: true });

    const gl = detectWebGL();
    setWebgl(gl);
    document.documentElement.classList.toggle('no-webgl', !gl);

    // Progressive enhancement: start the 3D after the page is interactive.
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const start = () => setLoad3D(true);
    if (gl) ric ? ric(start, { timeout: 700 }) : setTimeout(start, 200);
    else gsap.to(store, { intro: 1, duration: 0.1 });

    // Refresh measurements once everything has laid out.
    const t = setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => { window.removeEventListener('pointermove', move); clearTimeout(t); };
  }, []);

  const onReady = () => {
    document.querySelector('.webgl')?.classList.add('is-ready');
    gsap.to(store, { intro: 1, duration: store.reduced ? 0.01 : 3.2, ease: 'power3.out' });
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <a className="skip-link" href="#main">Skip to content</a>
      {webgl === true && load3D && (
        <Suspense fallback={null}>
          <Experience onReady={onReady} />
        </Suspense>
      )}
      {webgl === false && <FallbackVisual />}
      <Nav />
      <main id="main">
        <Hero />
        <Challenge />
        <Ecosystem />
        <Capabilities />
        <DigitalTwin />
        <Solutions />
        <Approach />
        <Vision />
        <Contact />
      </main>
      <Footer />
      <Cursor />
    </LazyMotion>
  );
}

/** Static visual for browsers without WebGL2. */
function FallbackVisual() {
  return (
    <>
      <div className="backdrop-fallback" aria-hidden="true" />
      <svg className="fallback-globe" viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <radialGradient id="fg" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#00C8D9" stopOpacity=".25" />
            <stop offset="1" stopColor="#071421" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="150" fill="url(#fg)" stroke="#00C8D9" strokeOpacity=".5" />
        {[30, 60, 90, 120].map((rx) => <ellipse key={rx} cx="200" cy="200" rx={rx} ry="150" fill="none" stroke="#C6D5E2" strokeOpacity=".15" />)}
        {[-100, -50, 0, 50, 100].map((y) => <ellipse key={y} cx="200" cy={200 + y} rx={Math.sqrt(150 * 150 - y * y)} ry="10" fill="none" stroke="#C6D5E2" strokeOpacity=".12" />)}
        <ellipse cx="200" cy="200" rx="200" ry="60" fill="none" stroke="#66D6B3" strokeOpacity=".35" transform="rotate(-18 200 200)" />
      </svg>
    </>
  );
}
