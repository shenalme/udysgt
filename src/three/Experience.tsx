import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DPR, PARTICLES } from '../lib/quality';
import { store } from '../lib/store';
import { Backdrop } from './Backdrop';
import { Director, frame } from './Director';
import { Ecosystem } from './Ecosystem';
import { Globe } from './Globe';
import { Network } from './Network';
import { SolutionsNet } from './SolutionsNet';
import { Swarm } from './Swarm';
import { Turbine } from './Turbine';

/** Adaptive quality: watch frame times and step device-pixel-ratio down (or back up). */
function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  const [min, max] = DPR[store.quality];
  const dpr = useRef(Math.min(max, window.devicePixelRatio));
  const acc = useRef({ t: 0, n: 0 });
  useEffect(() => setDpr(dpr.current), [setDpr]);
  useFrame((_, d) => {
    acc.current.t += d;
    acc.current.n++;
    if (acc.current.t < 1.5) return;
    const fps = acc.current.n / acc.current.t;
    acc.current = { t: 0, n: 0 };
    if (document.hidden) return;
    if (fps < 42 && dpr.current > min) dpr.current = Math.max(min, dpr.current - 0.25);
    else if (fps > 58 && dpr.current < Math.min(max, window.devicePixelRatio)) dpr.current = Math.min(max, dpr.current + 0.25);
    else return;
    setDpr(dpr.current);
  });
  return null;
}

/** Mount a heavy scene only when the story is near its section (lazy scene loading). */
function Near({ index, range = 1.6, children }: { index: number; range?: number; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useFrame(() => {
    const near = Math.abs(store.story - index) < range;
    if (near && !on) setOn(true);
  });
  return on ? <>{children}</> : null;
}

export default function Experience({ onReady }: { onReady?: () => void }) {
  const [portrait, setPortrait] = useState(store.portrait);
  useEffect(() => {
    const mq = matchMedia('(max-aspect-ratio: 1/1)');
    const fn = () => { store.portrait = mq.matches; setPortrait(mq.matches); };
    fn();
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const count = PARTICLES[store.quality];
  return (
    <Canvas
      className="webgl"
      dpr={1}
      gl={{ antialias: store.quality !== 'low', alpha: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 40, near: 0.1, far: 80, position: [0, 0, 6.2] }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.setClearColor('#071421');
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        frame.story = store.story;
        requestAnimationFrame(() => onReady?.());
      }}
      aria-hidden
    >
      <Director />
      <AdaptiveDpr />
      <Backdrop />
      <Swarm count={count} portrait={portrait} />
      <Globe />
      <Near index={1}><Network portrait={portrait} /></Near>
      <Near index={2}><Ecosystem portrait={portrait} /></Near>
      <Near index={4}><Turbine portrait={portrait} /></Near>
      <Near index={5}><SolutionsNet portrait={portrait} /></Near>
    </Canvas>
  );
}
