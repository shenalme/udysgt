import { useLayoutEffect, useRef } from 'react';
import { Kinetic } from '../components/Kinetic';
import { vision } from '../content';
import { gsap } from '../lib/scroll';
import { store } from '../lib/store';

export function Vision() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (store.reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.vision .lede', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.vision .lede', start: 'top 85%', once: true } });
      gsap.fromTo('.vision .label', { opacity: 0, letterSpacing: '0.5em' }, { opacity: 1, letterSpacing: '0.18em', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="vision" ref={root} className="section vision" aria-labelledby="vision-title">
      <div className="vision__inner">
        <span className="label">{vision.label}</span>
        <Kinetic id="vision-title" as="h2" className="display" text={'Technology in harmony\nwith the planet.'} highlight={['harmony']} />
        <p className="lede">{vision.support}</p>
      </div>
    </section>
  );
}
