import { useEffect, useState } from 'react';
import { Kinetic } from '../components/Kinetic';
import { solutions } from '../content';
import { setAnchor, store } from '../lib/store';
import { solutionNodes } from '../three/layout';

const CORE = ['Energy', 'Materials', 'Digital'];

export function Solutions() {
  const [active, setActive] = useState(-1);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const mq = matchMedia('(max-aspect-ratio: 1/1)');
    const fn = () => setPortrait(mq.matches);
    fn();
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  useEffect(() => { store.solutionActive = active; }, [active]);
  const align = solutionNodes(portrait).align;

  return (
    <section id="solutions" className="section solutions" aria-labelledby="sol-title">
      <div className="sticky">
        <div className="section-head">
          <span className="label">{solutions.label}</span>
          <Kinetic id="sol-title" className="h2" text={'Connecting technologies.\nCreating solutions.'} highlight={['Creating', 'solutions']} />
          <p className="mono solutions__hint">{solutions.hint}</p>
        </div>
      </div>

      <div className="anchor-group">
      {solutions.items.map((it, i) => (
        <div key={it.title} className="anchor app-node" ref={setAnchor(`sol-${i}`)}>
          <button
            className={`app-btn app-btn--${align[i]} ${active === i ? 'is-active' : ''}`}
            aria-pressed={active === i}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(-1)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(-1)}
            onClick={() => setActive((a) => (a === i ? -1 : i))}
          >
            <span className="app-btn__title">{it.title}</span>
            <span className="app-btn__links" aria-label={`Draws on ${it.links.map((l) => CORE[{ E: 0, M: 1, D: 2 }[l as 'E' | 'M' | 'D']]).join(', ')}`}>
              {it.links.map((l) => (
                <span key={l} className={`chip chip--${l}`}>
                  <span className="chip__full">{l === 'E' ? 'Energy' : l === 'M' ? 'Materials' : 'Digital'}</span>
                  <span className="chip__short">{l}</span>
                </span>
              ))}
            </span>
          </button>
        </div>
      ))}
      {CORE.map((c, i) => (
        <div key={c} className="anchor" ref={setAnchor(`core-${i}`)} aria-hidden="true">
          <span className={`core-tag mono ${i === 2 ? 'core-tag--top' : ''}`}>{c}</span>
        </div>
      ))}
      </div>
    </section>
  );
}
