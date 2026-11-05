import * as THREE from 'three';
import { store } from '../lib/store';

const v = new THREE.Vector3();

/** Position a DOM label (registered via setAnchor) at a projected 3D point. */
export function placeAnchor(key: string, world: THREE.Vector3, camera: THREE.Camera, w: number, h: number, opacity: number) {
  const el = store.anchors[key];
  if (!el) return;
  v.copy(world).project(camera);
  const x = (v.x * 0.5 + 0.5) * w;
  const y = (-v.y * 0.5 + 0.5) * h;
  const o = v.z < 1 ? Math.max(0, Math.min(1, opacity)) : 0;
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  el.style.opacity = o.toFixed(3);
  el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  el.style.pointerEvents = o > 0.4 ? 'auto' : 'none';
}
