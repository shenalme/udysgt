import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { store } from '../lib/store';
import { frame } from './Director';
import { arc, curvesGeometry, flowMaterial, nodeMaterial, nodesGeometry } from './flow';
import { GLOBE_R } from './layout';
import { latLonToVec } from './shapes';

const CITIES: [number, number][] = [
  [51.5, -0.13], [40.7, -74], [-23.5, -46.6], [6.5, 3.4], [30, 31.2], [25.2, 55.3], [19.1, 72.9],
  [1.35, 103.8], [31.2, 121.5], [35.7, 139.7], [-33.9, 151.2], [-26.2, 28], [34, -118.2], [19.4, -99.1],
  [64.1, -21.9], [59.9, 10.7], [-1.3, 36.8], [-33.4, -70.6], [49.3, -123.1], [-31.9, 115.9], [28.6, 77.2],
  [37.6, 127], [-6.2, 106.8], [55.7, 37.6], [43.7, -79.4],
];
const LINKS: [number, number][] = [
  [0, 1], [0, 4], [0, 5], [0, 14], [0, 15], [0, 3], [0, 23], [1, 12], [1, 2], [1, 24], [2, 17], [3, 11],
  [3, 16], [4, 5], [5, 6], [6, 20], [6, 7], [7, 8], [8, 9], [9, 21], [7, 22], [22, 19], [19, 10], [11, 16],
  [12, 18], [12, 13], [13, 2], [5, 16], [20, 8], [24, 18],
];

const shellVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vW = position;
  gl_Position = projectionMatrix * mv;
}`;
const shellFrag = /* glsl */ `
uniform float uAlpha, uTime;
varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
  float f = 1.0 - max(dot(vN, vV), 0.0);
  vec3 deep = vec3(0.04, 0.12, 0.19);
  vec3 cyan = vec3(0.0, 0.784, 0.851);
  vec3 green = vec3(0.4, 0.84, 0.70);
  vec3 L = normalize(vec3(-0.5, 0.7, 0.6));
  float spec = pow(max(dot(reflect(-L, vN), vV), 0.0), 36.0);
  // slow scanning latitude band — a reminder this is a measured, digital planet
  float band = smoothstep(0.03, 0.0, abs(fract(vW.y * 0.33 - uTime * 0.05) - 0.5)) * 0.25;
  vec3 col = mix(deep, mix(cyan, green, vN.y * 0.5 + 0.5), pow(f, 2.2));
  float a = 0.035 + pow(f, 3.2) * 0.55 + spec * 0.22 + band * (1.0 - f) * 0.5;
  gl_FragColor = vec4(col + spec * 0.6, a * uAlpha);
}`;
const atmoFrag = /* glsl */ `
uniform float uAlpha;
varying vec3 vN; varying vec3 vV;
void main(){
  // Back faces of a 1.2× sphere: d≈0 at the outer edge, ≈0.55 where it meets the globe's silhouette.
  float d = -dot(vN, vV);
  float rim = pow(smoothstep(0.0, 0.55, d), 2.6);
  float inside = 1.0 - smoothstep(0.5, 0.8, d);
  vec3 col = mix(vec3(0.0, 0.784, 0.851), vec3(0.4, 0.84, 0.70), 0.35);
  gl_FragColor = vec4(col, rim * inside * 0.5 * uAlpha);
}`;

export function Globe() {
  const group = useRef<THREE.Group>(null!);
  const pr = useThree((s) => s.viewport.dpr);

  const { shellMat, atmoMat, wire, arcs, arcMat, orbits, orbitMat, hubs, hubMat } = useMemo(() => {
    const shellMat = new THREE.ShaderMaterial({
      vertexShader: shellVert, fragmentShader: shellFrag, transparent: true, depthWrite: false,
      uniforms: { uAlpha: { value: 1 }, uTime: { value: 0 } },
    });
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: shellVert, fragmentShader: atmoFrag, transparent: true, depthWrite: false,
      side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uAlpha: { value: 1 } },
    });
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(GLOBE_R * 1.004, 5)),
      new THREE.LineBasicMaterial({ color: '#00C8D9', transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    const pts = CITIES.map(([la, lo]) => new THREE.Vector3(...latLonToVec(la, lo, GLOBE_R * 1.005)));
    const arcs = curvesGeometry(
      LINKS.map(([a, b], i) => {
        const d = pts[a].distanceTo(pts[b]);
        // lift arcs off the surface; slerp-ish by pushing control point outward
        const raw = arc(pts[a], pts[b], d * 0.55, 48);
        const fixed = raw.map((p, k) => {
          const u = k / (raw.length - 1);
          return p.clone().normalize().multiplyScalar(GLOBE_R * 1.005 + Math.sin(u * Math.PI) * d * 0.22);
        });
        return { pts: fixed, seed: (i * 0.382) % 1 };
      }),
    );
    const arcMat = flowMaterial({ speed: 0.22, base: 0.1 });
    const orbitCurves = [0, 1].map((k) => {
      const c = new THREE.EllipseCurve(0, 0, GLOBE_R * (1.32 + k * 0.16), GLOBE_R * (1.32 + k * 0.16), 0, Math.PI * 2);
      const p2 = c.getPoints(160).map((p) => new THREE.Vector3(p.x, 0, p.y));
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(k ? -0.5 : 0.35, 0, k ? 0.3 : -0.2));
      return { pts: p2.map((p) => p.applyMatrix4(m)), seed: k * 0.5 };
    });
    const orbits = curvesGeometry(orbitCurves);
    const orbitMat = flowMaterial({ speed: 0.05, base: 0.07, colorA: '#C6D5E2', colorB: '#00C8D9', pulses: 2 });
    const hubs = nodesGeometry(pts);
    const hubMat = nodeMaterial('#66D6B3', 9);
    return { shellMat, atmoMat, wire, arcs, arcMat, orbits, orbitMat, hubs, hubMat };
  }, []);

  useFrame(() => {
    const g = group.current;
    g.matrix.copy(frame.globe);
    g.matrixWorldNeedsUpdate = true;
    const a = frame.globeAlpha * Math.min(1, store.intro * 1.3);
    g.visible = a > 0.01;
    if (!g.visible) return;
    const t = frame.time;
    shellMat.uniforms.uAlpha.value = a;
    shellMat.uniforms.uTime.value = t;
    atmoMat.uniforms.uAlpha.value = a;
    (wire.material as THREE.LineBasicMaterial).opacity = 0.05 * a;
    arcMat.uniforms.uTime.value = t;
    arcMat.uniforms.uAlpha.value = a;
    arcMat.uniforms.uDraw.value = Math.min(1, Math.max(0, store.intro * 1.6 - 0.4));
    orbitMat.uniforms.uTime.value = t;
    orbitMat.uniforms.uAlpha.value = a;
    hubMat.uniforms.uTime.value = t;
    hubMat.uniforms.uAlpha.value = a;
    hubMat.uniforms.uPR.value = pr;
  });

  return (
    <group ref={group} matrixAutoUpdate={false}>
      <mesh material={atmoMat} scale={1.2} renderOrder={1}>
        <sphereGeometry args={[GLOBE_R, 64, 64]} />
      </mesh>
      <mesh material={shellMat} renderOrder={2}>
        <sphereGeometry args={[GLOBE_R, 96, 96]} />
      </mesh>
      <primitive object={wire} renderOrder={3} />
      <lineSegments geometry={arcs} material={arcMat} renderOrder={4} />
      <lineSegments geometry={orbits} material={orbitMat} renderOrder={4} />
      <points geometry={hubs} material={hubMat} renderOrder={5} />
    </group>
  );
}
