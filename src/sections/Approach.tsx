import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Kinetic } from '../components/Kinetic';
import { approach } from '../content';
import { ScrollTrigger } from '../lib/scroll';

type Layout = { vb: [number, number]; nodes: [number, number][]; d: string; side: ('up' | 'down' | 'side')[] };

const H: Layout = {
  vb: [1200, 420],
  nodes: [[90, 300], [345, 130], [600, 300], [855, 130], [1110, 300]],
  d: 'M0 300 H90 C 220 300, 215 130, 345 130 S 470 300, 600 300 S 725 130, 855 130 S 980 300, 1110 300 H1200',
  side: ['down', 'up', 'down', 'up', 'down'],
};

/** Vertical layout built in real pixels, so the stroke is never non-uniformly scaled. */
function vertical(w: number, h: number): Layout {
  const xs = [22, 36, 22, 36, 22];
  const nodes = xs.map((x, i) => [x, h * (0.1 + i * 0.2)] as [number, number]);
  let d = `M${xs[0]} 0 V${nodes[0][1]}`;
  for (let i = 1; i < nodes.length; i++) {
    const [x1, y1] = nodes[i - 1], [x2, y2] = nodes[i], m = (y2 - y1) / 2;
    d += ` C ${x1} ${y1 + m}, ${x2} ${y2 - m}, ${x2} ${y2}`;
  }
  d += ` V${h}`;
  return { vb: [Math.max(1, w), Math.max(1, h)], nodes, d, side: ['side', 'side', 'side', 'side', 'side'] };
}

export function Approach() {
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [portrait, setPortrait] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);

  useEffect(() => {
    const mq = matchMedia('(max-aspect-ratio: 1/1)');
    const fn = () => setPortrait(mq.matches);
    fn();
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  useEffect(() => {
    if (!portrait || !box.current) return;
    const ro = new ResizeObserver(([e]) => setSize([Math.round(e.contentRect.width), Math.round(e.contentRect.height)]));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [portrait]);

  const L = useMemo(() => (portrait ? vertical(size[0], size[1]) : H), [portrait, size]);

  useLayoutEffect(() => {
    const p = path.current!;
    const len = p.getTotalLength();
    // Where along the path each stage sits (0..1)
    const fr = L.nodes.map(([nx, ny]) => {
      let best = 0, bd = Infinity;
      for (let i = 0; i <= 500; i++) {
        const pt = p.getPointAtLength((len * i) / 500);
        const d = (pt.x - nx) ** 2 + (pt.y - ny) ** 2;
        if (d < bd) { bd = d; best = i / 500; }
      }
      return best;
    });
    p.style.strokeDasharray = `${len}`;
    const steps = root.current!.querySelectorAll<HTMLElement>('.step');
    const dots = root.current!.querySelectorAll<HTMLElement>('.path-dot');
    const apply = (prog: number) => {
      const drawn = Math.min(1, Math.max(0, prog * 1.1 - 0.03));
      p.style.strokeDashoffset = `${len * (1 - drawn)}`;
      const pt = p.getPointAtLength(len * drawn);
      if (head.current) {
        head.current.style.left = `${(pt.x / L.vb[0]) * 100}%`;
        head.current.style.top = `${(pt.y / L.vb[1]) * 100}%`;
        head.current.style.opacity = drawn > 0.001 && drawn < 0.999 ? '1' : '0';
      }
      fr.forEach((f, i) => {
        const on = drawn >= f - 0.004;
        steps[i]?.classList.toggle('is-active', on);
        dots[i]?.classList.toggle('is-active', on);
      });
    };
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
    });
    apply(st.progress);
    return () => st.kill();
  }, [portrait, L]);

  return (
    <section id="approach" ref={root} className={`section approach ${portrait ? 'approach--v' : ''}`} aria-labelledby="approach-title">
      <div className="sticky">
        <div className="section-head">
          <span className="label">{approach.label}</span>
          <Kinetic id="approach-title" className="h2" text={approach.headline} highlight={['implementation']} />
        </div>
        <div className="path-wrap">
          <div ref={box} className={`path-box ${portrait ? 'path-box--v' : ''}`}>
            <svg viewBox={`0 0 ${L.vb[0]} ${L.vb[1]}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <defs>
                <linearGradient id="pathGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={L.vb[0]} y2={L.vb[1]}>
                  <stop stopColor="#00C8D9" />
                  <stop offset="1" stopColor="#66D6B3" />
                </linearGradient>
              </defs>
              <path className="path-track" d={L.d} />
              <path ref={path} className="path-glow" d={L.d} />
            </svg>
            <div ref={head} className="path-head" aria-hidden="true" />
            <ol className="steps">
              {approach.steps.map((s, i) => {
                const [x, y] = L.nodes[i];
                const pos = { left: `${(x / L.vb[0]) * 100}%`, top: `${(y / L.vb[1]) * 100}%` };
                return (
                  <li key={s.n}>
                    <span className="path-dot" style={pos} aria-hidden="true" />
                    <div className={`step step--${L.side[i]}`} style={pos}>
                      <div className="step__n">{s.n}</div>
                      <h3 className="step__title">{s.title}</h3>
                      <p className="step__text">{s.text}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
