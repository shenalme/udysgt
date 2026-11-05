import { useLayoutEffect, useRef } from 'react';
import { Kinetic } from '../components/Kinetic';
import { capabilities } from '../content';
import { gsap, ScrollTrigger } from '../lib/scroll';
import { store } from '../lib/store';

const G = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, vectorEffect: 'non-scaling-stroke' as const };

const glyphs = [
  // Energy systems: generation waveform feeding storage cells
  <svg viewBox="0 0 200 120" key="e" aria-hidden="true">
    <path className="glyph-anim" pathLength={1} {...G} d="M0 60 C 20 15, 40 15, 60 60 S 100 105, 120 60" />
    <path className="glyph-anim" pathLength={1} {...G} stroke="#66D6B3" d="M120 60 H 140" />
    {[0, 1, 2].map((i) => (
      <rect key={i} className="glyph-pulse" style={{ animationDelay: `${i * 0.4}s` }} x={146 + i * 18} y={38} width={12} height={44} rx={2} {...G} stroke="#66D6B3" />
    ))}
    <circle cx="60" cy="60" r="3" fill="#00C8D9" className="glyph-pulse" />
  </svg>,
  // Advanced materials: honeycomb lattice
  <svg viewBox="0 0 200 120" key="m" aria-hidden="true">
    <g className="glyph-spin">
      {[[100, 60], [100, 30], [100, 90], [126, 45], [126, 75], [74, 45], [74, 75]].map(([x, y], i) => (
        <path key={i} className="glyph-anim" pathLength={1} {...G} stroke={i === 0 ? '#66D6B3' : 'currentColor'}
          d={`M${x - 15} ${y} L${x - 7.5} ${y - 13} L${x + 7.5} ${y - 13} L${x + 15} ${y} L${x + 7.5} ${y + 13} L${x - 7.5} ${y + 13} Z`} />
      ))}
    </g>
  </svg>,
  // Digital twins: physical (solid) and its digital twin (dashed) offset in depth
  <svg viewBox="0 0 200 120" key="d" aria-hidden="true">
    <path className="glyph-anim" pathLength={1} {...G} stroke="#C6D5E2" d="M50 45 L80 30 L110 45 L110 85 L80 100 L50 85 Z M50 45 L80 60 L110 45 M80 60 V100" />
    <path {...G} strokeDasharray="3 4" d="M100 30 L130 15 L160 30 L160 70 L130 85 L100 70 Z M100 30 L130 45 L160 30 M130 45 V85" />
    {[[130, 15], [160, 30], [160, 70], [100, 70], [130, 45]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="2.4" fill="#00C8D9" className="glyph-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
    ))}
    <path {...G} stroke="#66D6B3" strokeDasharray="1 4" d="M110 45 L160 30 M110 85 L160 70" />
  </svg>,
  // Integrated solutions: connected nodes around a core
  <svg viewBox="0 0 200 120" key="i" aria-hidden="true">
    {[[50, 30], [150, 30], [40, 90], [160, 90], [100, 14]].map(([x, y], i) => (
      <g key={i}>
        <path className="glyph-anim" pathLength={1} {...G} d={`M100 60 L${x} ${y}`} />
        <circle cx={x} cy={y} r="4" {...G} stroke="#C6D5E2" />
      </g>
    ))}
    <circle cx="100" cy="60" r="12" {...G} stroke="#66D6B3" />
    <circle cx="100" cy="60" r="4" fill="#66D6B3" className="glyph-pulse" />
  </svg>,
];

export function Capabilities() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const wraps = gsap.utils.toArray<HTMLElement>('.card-wrap');
      if (store.reduced) { wraps.forEach((w) => w.querySelector('.card')?.classList.add('is-in')); return; }
      gsap.set(wraps, { opacity: 0, y: 90, rotateX: 28, transformPerspective: 1200 });
      ScrollTrigger.batch(wraps, {
        start: 'top 88%',
        once: true,
        onEnter: (els) =>
          gsap.to(els, {
            opacity: 1, y: 0, rotateX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity',
            onStart: () => els.forEach((e) => (e as HTMLElement).querySelector('.card')?.classList.add('is-in')),
          }),
      });
      // Floating panels: gentle continuous drift, offset per card
      wraps.forEach((w, i) => gsap.to(w.querySelector('.card__glyph'), { y: -8, duration: 2.6 + i * 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    }, root);
    return () => ctx.revert();
  }, []);

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || store.reduced) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(px - 0.5) * 14}deg`);
    el.style.setProperty('--rx', `${(0.5 - py) * 12}deg`);
    el.style.setProperty('--mx', `${px * 100}%`);
    el.style.setProperty('--my', `${py * 100}%`);
    el.style.setProperty('--lit', '1');
  };
  const reset = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--lit', '0');
  };

  return (
    <section id="capabilities" ref={root} className="section capabilities" aria-labelledby="cap-title">
      <div className="section-head">
        <span className="label">{capabilities.label}</span>
        <Kinetic id="cap-title" className="h2" text={capabilities.headline} />
      </div>
      <div className="cards">
        {capabilities.items.map((c, i) => (
          <div className="card-wrap" key={c.n}>
            <article className="card" tabIndex={0} onPointerMove={tilt} onPointerLeave={reset}>
              <div className="card__top mono">
                <span>{c.tag}</span>
                <span className="card__n">{c.n}</span>
              </div>
              <div className="card__glyph">{glyphs[i]}</div>
              <div className="card__body">
                <h3 className="card__title">{c.title}</h3>
                <p className="card__text">{c.text}</p>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
