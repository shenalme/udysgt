import { useEffect, useRef, useState } from 'react';
import { Kinetic } from '../components/Kinetic';
import { twin } from '../content';
import { onProgress } from '../lib/scroll';
import { setAnchor, store } from '../lib/store';

const BOUNDS = [0, 0.12, 0.5, 0.75, 1];

type Reading = { rpm: number; temp: number; strain: number; load: number; eff: number };
const base: Reading = { rpm: 14.2, temp: 41.6, strain: 0.31, load: 72, eff: 96.4 };

export function DigitalTwin() {
  const [stage, setStage] = useState(0);
  const stagesRef = useRef<HTMLOListElement>(null);
  const [r, setR] = useState<Reading>(base);

  useEffect(
    () =>
      onProgress(() => {
        const p = store.local[4];
        let s = 0;
        for (let i = 0; i < 4; i++) if (p >= BOUNDS[i]) s = i;
        setStage(s);
        stagesRef.current?.querySelectorAll<HTMLElement>('.stage').forEach((el, i) => {
          const f = Math.min(1, Math.max(0, (p - BOUNDS[i]) / (BOUNDS[i + 1] - BOUNDS[i])));
          el.style.setProperty('--p', f.toFixed(3));
        });
      }),
    [],
  );

  // Simulated telemetry, only ticking while the section is on screen.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Math.abs(store.story - 4) > 0.6) return;
      const t = performance.now() / 1000;
      setR({
        rpm: base.rpm + Math.sin(t * 0.9) * 0.6 + (Math.random() - 0.5) * 0.15,
        temp: base.temp + Math.sin(t * 0.2) * 0.8,
        strain: base.strain + Math.sin(t * 1.3) * 0.03,
        load: base.load + Math.sin(t * 0.5) * 3,
        eff: base.eff + Math.sin(t * 0.35) * 0.5,
      });
    }, 280);
    return () => clearInterval(id);
  }, []);

  return (
    <section id="digital-twins" className="section twin" aria-labelledby="twin-title">
      <div className="sticky">
        <div className="section-head">
          <span className="label">{twin.label}</span>
          <Kinetic id="twin-title" className="h2 twin__title" text={'From physical reality\nto digital intelligence.'} highlight={['digital', 'intelligence']} />
        </div>
        <ol className="stages" ref={stagesRef} aria-label="Transformation stages">
          {twin.stages.map((s, i) => (
            <li key={s} className={`stage mono ${i === stage ? 'is-active' : ''} ${i < stage ? 'is-done' : ''}`} aria-current={i === stage ? 'step' : undefined}>
              <b>0{i + 1}</b>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <div className="twin__hud mono" aria-hidden="true">
          <span>Asset WT-01 · Onshore wind</span>
          <span>Model fidelity <b>{r.eff.toFixed(1)}%</b></span>
          <span>Simulated data</span>
        </div>
      </div>

      <div className="anchor" ref={setAnchor('tw-rotor')} aria-hidden="true">
        <div className="datatag"><span>Rotor speed</span><strong>{r.rpm.toFixed(1)}<em>RPM</em></strong></div>
      </div>
      <div className="anchor" ref={setAnchor('tw-nacelle')} aria-hidden="true">
        <div className="datatag datatag--left"><span>Nacelle temp</span><strong>{r.temp.toFixed(1)}<em>°C</em></strong></div>
      </div>
      <div className="anchor" ref={setAnchor('tw-tower')} aria-hidden="true">
        <div className="datatag"><span>Tower strain</span><strong>{r.strain.toFixed(2)}<em>‰</em></strong></div>
      </div>
      <div className="anchor" ref={setAnchor('tw-base')} aria-hidden="true">
        <div className="datatag"><span>Foundation load</span><strong>{r.load.toFixed(0)}<em>%</em></strong></div>
      </div>
    </section>
  );
}
