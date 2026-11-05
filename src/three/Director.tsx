import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { store } from '../lib/store';
import { keys, type Key } from './layout';

/** Per-frame derived scene state, computed once by <Director/> and read by every scene component. */
export const frame = {
  time: 0,
  dt: 0,
  story: 0,
  presence: new Array(9).fill(0) as number[],
  globe: new THREE.Matrix4(),
  globeAlpha: 1,
  globeRot: 0,
  aspect: 1,
  portrait: false,
  tanHalf: new THREE.Vector2(),
};

const SNAP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('snap');
const ease = (t: number) => t * t * (3 - 2 * t);
const v = new THREE.Vector3();
const tgt = new THREE.Vector3();
const gp = new THREE.Vector3();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const sc = new THREE.Vector3();
const camTarget = new THREE.Vector3();
let pointerX = 0, pointerY = 0;

function lerpKey(k: Key[], s: number, out: { cam: THREE.Vector3; target: THREE.Vector3; globe: THREE.Vector3 }) {
  const i = Math.min(k.length - 1, Math.max(0, Math.floor(s)));
  const j = Math.min(k.length - 1, i + 1);
  const f = ease(Math.min(1, Math.max(0, s - i)));
  const a = k[i], b = k[j];
  out.cam.set(...a.cam).lerp(v.set(...b.cam), f);
  out.target.set(...a.target).lerp(v.set(...b.target), f);
  out.globe.set(...a.globe).lerp(v.set(...b.globe), f);
  return {
    scale: a.globeScale + (b.globeScale - a.globeScale) * f,
    alpha: a.globeAlpha + (b.globeAlpha - a.globeAlpha) * f,
  };
}

export function Director() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const camPos = new THREE.Vector3();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const reduced = store.reduced;
    frame.dt = dt;
    frame.time += dt * (reduced ? 0.25 : 1);

    // Smooth the story so jumps (nav clicks, fast flicks) still glide.
    const k = SNAP ? 1 : 1 - Math.exp(-dt * (reduced ? 20 : 4.2));
    frame.story += (store.story - frame.story) * k;
    const s = frame.story;
    for (let i = 0; i < 9; i++) frame.presence[i] = Math.max(0, 1 - Math.abs(s - i));

    // Responsive framing: in portrait keep the horizontal field of view constant.
    const aspect = size.width / Math.max(1, size.height);
    frame.aspect = aspect;
    frame.portrait = store.portrait;
    const baseFov = 40;
    const fov = aspect < 1
      ? (2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) / aspect) * 180) / Math.PI
      : baseFov;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    frame.tanHalf.set(th * aspect, th);

    const out = { cam: camPos, target: tgt, globe: gp };
    const g = lerpKey(keys(store.portrait), s, out);

    // Digital twin: slow orbit while its sticky section is scrubbed.
    const tw = frame.presence[4];
    if (tw > 0) {
      const p = store.local[4];
      const ang = (-0.32 + p * 0.75) * tw;
      const r = camPos.length();
      camPos.x = Math.sin(ang) * r * 0.98 + camPos.x * (1 - tw);
      camPos.z = Math.cos(ang) * r;
      camPos.y += (0.3 - p * 0.4) * tw;
    }

    // Pointer parallax (damped) — the whole world responds subtly to the mouse.
    const pk = 1 - Math.exp(-dt * 2.5);
    pointerX += (store.pointer.x - pointerX) * pk;
    pointerY += (store.pointer.y - pointerY) * pk;
    const par = reduced ? 0 : 0.35;
    camPos.x += pointerX * par;
    camPos.y += pointerY * par * 0.6;

    camera.position.copy(camPos);
    camTarget.copy(tgt);
    camera.lookAt(camTarget);

    // Globe transform: tilt + spin, with mouse-responsive nudge.
    frame.globeRot += dt * (reduced ? 0.01 : 0.075) * (1 + Math.abs(store.velocity) * 0.02);
    const intro = store.intro;
    const introScale = 0.72 + 0.28 * ease(intro);
    e.set(0.18 + pointerY * 0.12, frame.globeRot + pointerX * 0.35 - (1 - intro) * 1.4, 0.41, 'XZY');
    q.setFromEuler(e);
    sc.setScalar(g.scale * introScale);
    frame.globe.compose(gp, q, sc);
    frame.globeAlpha = g.alpha;
  }, -1);

  return null;
}
