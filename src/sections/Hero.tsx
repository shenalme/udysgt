import { useEffect, useLayoutEffect, useRef } from 'react';
import { Kinetic } from '../components/Kinetic';
import { Arrow, Magnetic } from '../components/Magnetic';
import { hero } from '../content';
import { gsap, scrollToId } from '../lib/scroll';
import { store } from '../lib/store';

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const lon = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => {
      const d = store.reduced ? 0 : 1;
      const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.2 * d } });
      tl.to(q('.hero__eyebrow'), { opacity: 1, duration: 0.8 * d }, 0.15)
        .fromTo(q('.hero__tagline span'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: 0.12 }, 0.9 * d)
        .fromTo(q('.hero__support'), { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, 1.2 * d)
        .fromTo(q('.hero__ctas'), { opacity: 0, y: 18 }, { opacity: 1, y: 0 }, 1.35 * d)
        .to(q('.hero__hud'), { opacity: 1, duration: 1.2 * d }, 1.6 * d);

      if (!store.reduced) {
        // Multi-layer parallax as the hero scrolls away: layers drift at different speeds.
        const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to(q('.hero__title'), { yPercent: -28, opacity: 0.2, ease: 'none', scrollTrigger: st });
        gsap.to(q('.hero__tagline, .hero__support'), { yPercent: -60, opacity: 0, ease: 'none', scrollTrigger: st });
        gsap.to(q('.hero__ctas'), { y: -40, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '60% top' } });
        gsap.to(q('.hero__hud'), { opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '30% top' } });
      }
    }, root);
    return () => ctx.revert();
  }, []);

  // Live readout of the globe's rotation — small technical detail, updated cheaply.
  useEffect(() => {
    let raf = 0, last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 120 || !lon.current || store.story > 1) return;
      last = t;
      const deg = ((t / 1000) * 4.3) % 360;
      lon.current.textContent = `${deg.toFixed(2).padStart(6, '0')}°`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section id="top" ref={root} className="section hero" aria-label="Introduction">
      <div className="hero__content">
        <p className="label hero__eyebrow">Sustainability Globe Technology</p>
        <Kinetic as="h1" className="display hero__title" text={'Engineering a\nsustainable future.'} highlight={['sustainable']} mode="load" delay={0.25} />
        <p className="hero__tagline">
          {hero.tagline.map((t) => <span key={t}>{t}</span>)}
        </p>
        <p className="lede hero__support">{hero.support}</p>
        <div className="hero__ctas">
          <Magnetic href="#capabilities" onClick={() => scrollToId('capabilities')}>
            Explore our capabilities <Arrow />
          </Magnetic>
          <Magnetic variant="ghost" href="#contact" onClick={() => scrollToId('contact')}>
            Contact us
          </Magnetic>
        </div>
      </div>
      <div className="hero__hud mono" aria-hidden="true">
        <span className="scroll-cue"><i /> Scroll to explore</span>
        <span className="hero__readout">
          <span>Global systems view</span>
          <span>Rotation <b ref={lon}>000.00°</b></span>
        </span>
      </div>
    </section>
  );
}
