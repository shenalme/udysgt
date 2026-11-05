import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { store } from '../lib/store';
import { frame } from './Director';
import { buildShapes, rng, SECTION_SHAPE } from './shapes';

const vert = /* glsl */ `
uniform float uTime, uMix, uSize, uPR, uIntro, uGlobeA, uWave;
uniform int uFrom, uTo;
uniform mat4 uGlobe;
uniform vec2 uPointer, uTan;
attribute vec3 aS1, aS2, aS3, aS4, aS5, aS6;
attribute vec4 aRnd;
attribute float aLand;
varying vec3 vColor;
varying float vAlpha;

vec3 shapeAt(int i) {
  if (i == 0) return (uGlobe * vec4(position, 1.0)).xyz;
  if (i == 1) return aS1;
  if (i == 2) return aS2;
  if (i == 3) return aS3;
  if (i == 4) return aS4;
  if (i == 5) return aS5;
  return aS6;
}

void main() {
  float t = clamp(uMix * 1.6 - aRnd.x * 0.6, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 a = shapeAt(uFrom);
  vec3 b = shapeAt(uTo);
  vec3 p = mix(a, b, t);

  // Particles arc through space while travelling between formations.
  vec3 dir = normalize(vec3(aRnd.y - 0.5, aRnd.z - 0.5, aRnd.w - 0.5) + 1e-4);
  float transit = sin(t * 3.14159);
  p += dir * transit * (0.5 + aRnd.x * 1.2);

  // Idle drift.
  p += vec3(sin(uTime * 0.6 + aRnd.x * 40.0), cos(uTime * 0.5 + aRnd.y * 40.0), sin(uTime * 0.4 + aRnd.z * 40.0)) * 0.012;

  // Wave field (capabilities) and approach river motion.
  float wW = (uFrom == 3 ? 1.0 - t : 0.0) + (uTo == 3 ? t : 0.0);
  p.y += wW * (sin(p.x * 0.55 + uTime * 0.7) * 0.22 + cos(p.z * 0.42 + uTime * 0.55) * 0.22);
  float rW = (uFrom == 6 ? 1.0 - t : 0.0) + (uTo == 6 ? t : 0.0);
  p += rW * vec3(0.0, sin(uTime * 0.9 + aRnd.x * 6.2831) * 0.05, cos(uTime * 0.7 + aRnd.y * 6.2831) * 0.05);

  // Intro: particles condense from a wide scatter into the globe.
  float it = clamp(uIntro * 1.5 - aRnd.y * 0.5, 0.0, 1.0);
  it = 1.0 - pow(1.0 - it, 3.0);
  p = mix(p + dir * (6.0 + aRnd.z * 8.0), p, it);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  // Pointer repulsion in view space.
  vec2 ray = uPointer * uTan * -mv.z;
  vec2 d = mv.xy - ray;
  float dl = length(d);
  float rad = 0.55 + 0.05 * -mv.z;
  mv.xy += normalize(d + 1e-5) * max(0.0, rad - dl) * 0.45;

  gl_Position = projectionMatrix * mv;

  // Globe shading: dim the far hemisphere, oceans quieter than land.
  float gW = (uFrom == 0 ? 1.0 - t : 0.0) + (uTo == 0 ? t : 0.0);
  vec3 gc = (uGlobe * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 n = normalize(p - gc);
  float facing = dot(n, normalize(cameraPosition - p));
  float back = mix(0.12, 1.0, smoothstep(-0.25, 0.35, facing));
  float globeA = back * mix(0.13, 1.25, aLand) * uGlobeA;

  float depth = -mv.z;
  float alpha = mix(1.0, globeA, gW);
  alpha *= smoothstep(0.25, 1.4, depth) * (1.0 - smoothstep(16.0, 28.0, depth));
  alpha *= 0.62 + 0.38 * sin(uTime * 1.7 + aRnd.x * 60.0);
  alpha *= mix(0.0, 1.0, it);
  vAlpha = alpha;

  vec3 cyan = vec3(0.0, 0.784, 0.851);
  vec3 green = vec3(0.4, 0.84, 0.70);
  vec3 silver = vec3(0.776, 0.835, 0.886);
  vec3 col = aRnd.z < 0.55 ? cyan : (aRnd.z < 0.84 ? green : silver);
  col = mix(col, mix(cyan, silver, aRnd.w * 0.6), gW * aLand * 0.6);
  vColor = col;

  float size = uSize * (0.55 + aRnd.w * 0.9);
  size = mix(size, uSize * 1.05, gW * aLand);
  gl_PointSize = clamp(size * uPR * (7.0 / depth), 1.0, 14.0 * uPR);
}
`;

const frag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * (1.0 + pow(a, 6.0) * 0.8), vAlpha * a);
}
`;

export function Swarm({ count, portrait }: { count: number; portrait: boolean }) {
  const pr = useThree((s) => s.viewport.dpr);
  const mat = useRef<THREE.ShaderMaterial>(null!);

  const geometry = useMemo(() => {
    const { shapes, land } = buildShapes(count, portrait);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
    for (let i = 1; i < shapes.length; i++) g.setAttribute(`aS${i}`, new THREE.BufferAttribute(shapes[i], 3));
    const r = rng(9);
    const rnd = new Float32Array(count * 4);
    for (let i = 0; i < rnd.length; i++) rnd[i] = r();
    g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
    g.setAttribute('aLand', new THREE.BufferAttribute(land, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    return g;
  }, [count, portrait]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMix: { value: 0 },
      uFrom: { value: 0 },
      uTo: { value: 0 },
      uSize: { value: 2.2 },
      uPR: { value: 1 },
      uIntro: { value: 0 },
      uGlobeA: { value: 1 },
      uWave: { value: 0 },
      uGlobe: { value: new THREE.Matrix4() },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uTan: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  );

  useFrame(() => {
    const u = mat.current.uniforms;
    const s = frame.story;
    const i = Math.min(8, Math.floor(s));
    const f = s - i;
    u.uFrom.value = SECTION_SHAPE[i];
    u.uTo.value = SECTION_SHAPE[Math.min(8, i + 1)];
    u.uMix.value = THREE.MathUtils.smoothstep(f, 0.08, 0.92);
    u.uTime.value = frame.time;
    u.uPR.value = pr;
    u.uSize.value = portrait ? 2.6 : 2.2;
    u.uIntro.value = store.intro;
    u.uGlobe.value.copy(frame.globe);
    u.uGlobeA.value = s > 7 ? 1 - (s - 7) * 0.3 : 1;
    const touch = store.pointer.x === 0 && store.pointer.y === 0;
    u.uPointer.value.set(touch ? 9 : store.pointer.x, touch ? 9 : store.pointer.y);
    u.uTan.value.copy(frame.tanHalf);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
