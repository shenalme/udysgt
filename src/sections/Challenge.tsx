import { useLayoutEffect, useRef } from 'react';
import { Kinetic } from '../components/Kinetic';
import { challenge } from '../content';
import { gsap } from '../lib/scroll';
import { store } from '../lib/store';

// Layer tags float at different depths — each moves at its own parallax speed.
const TAGS = [
  { x: '62%', y: '20%', speed: -60 },
  { x: '8%', y: '74%', speed: -140 },
  { x: '70%', y: '68%', speed: -220 },
  { x: '38%', y: '88%', speed: -100 },
];

export function Challenge() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (store.reduced) return;
    const k = matchMedia('(max-aspect-ratio: 1/1)').matches ? 0.25 : 1;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.layer-tag').forEach((el, i) => {
        gsap.fromTo(el, { y: 120 * k, opacity: 0 }, {
          y: TAGS[i].speed * k, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'bottom bottom', scrub: 0.8 },
        });
      });
      gsap.fromTo('.challenge .lede', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.challenge .lede', start: 'top 85%', once: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={root} className="section challenge" aria-labelledby="challenge-title">
      <div className="challenge__inner">
        <div className="section-head">
          <span className="label">{challenge.label}</span>
          <Kinetic id="challenge-title" className="h2" text={challenge.headline} highlight={['connected']} />
          <p className="lede">{challenge.support}</p>
        </div>
        <div className="layers" aria-hidden="true">
          {challenge.layers.map((l, i) => (
            <span key={l} className="layer-tag mono" style={{ left: TAGS[i].x, top: TAGS[i].y }}>
              <b>L{i + 1}</b> {l}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
