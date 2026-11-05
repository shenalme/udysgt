import { Kinetic } from '../components/Kinetic';
import { ecosystem } from '../content';
import { setAnchor, store } from '../lib/store';

export function Ecosystem() {
  return (
    <section id="ecosystem" className="section ecosystem" aria-labelledby="eco-title">
      <div className="sticky">
        <div className="section-head">
          <span className="label">{ecosystem.label}</span>
          <Kinetic id="eco-title" className="h2" text={'Three dimensions.\nOne integrated vision.'} highlight={['One', 'integrated']} />
        </div>
      </div>

      {/* Labels that follow the 3D elements (positioned by the scene; laid out as a grid without WebGL). */}
      <div className="anchor-group">
      {ecosystem.pillars.map((p, i) => (
        <div key={p.key} className="anchor" ref={setAnchor(`eco-${i}`)}>
          <div
            className="pillar"
            onPointerEnter={() => (store.ecoHover = i)}
            onPointerLeave={() => (store.ecoHover = -1)}
            onFocus={() => (store.ecoHover = i)}
            onBlur={() => (store.ecoHover = -1)}
            tabIndex={0}
          >
            <span className="mono pillar__k">0{i + 1} / Dimension</span>
            <h3 className="pillar__title">{p.title}</h3>
            <p className="pillar__text">{p.text}</p>
          </div>
        </div>
      ))}
      <div className="anchor" ref={setAnchor('eco-core')} aria-hidden="true">
        <span className="eco-core mono"><i /> Energy + Materials + Digital = one system</span>
      </div>
      </div>
    </section>
  );
}
