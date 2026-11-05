import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { frame } from './Director';

// Atmospheric lighting per section: two soft light pools [x, y, strength, hue(0 cyan → 1 green)].
const A: [number, number, number, number][] = [
  [0.74, 0.52, 0.26, 0.1], [0.5, 0.42, 0.3, 0.0], [0.5, 0.48, 0.28, 0.6], [0.5, 0.05, 0.32, 0.2],
  [0.66, 0.55, 0.3, 0.0], [0.5, 0.45, 0.28, 0.5], [0.5, 0.15, 0.3, 0.3], [0.5, -0.05, 0.6, 0.4], [0.5, -0.1, 0.45, 0.6],
];
const B: [number, number, number, number][] = [
  [0.05, 0.95, 0.16, 1.0], [0.1, 0.05, 0.14, 1.0], [0.1, 0.9, 0.12, 0.0], [0.9, 0.9, 0.12, 1.0],
  [0.1, 0.1, 0.14, 1.0], [0.92, 0.9, 0.12, 0.0], [0.9, 0.9, 0.12, 1.0], [0.5, 1.0, 0.1, 0.0], [0.1, 0.9, 0.1, 0.0],
];
const ease = (t: number) => t * t * (3 - 2 * t);
function lerpArr(arr: [number, number, number, number][], s: number, out: THREE.Vector4) {
  const i = Math.min(arr.length - 1, Math.floor(s)), j = Math.min(arr.length - 1, i + 1), f = ease(s - i);
  out.set(
    arr[i][0] + (arr[j][0] - arr[i][0]) * f, arr[i][1] + (arr[j][1] - arr[i][1]) * f,
    arr[i][2] + (arr[j][2] - arr[i][2]) * f, arr[i][3] + (arr[j][3] - arr[i][3]) * f,
  );
}

export function Backdrop() {
  const size = useThree((s) => s.size);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uAspect: { value: 1 }, uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform vec4 uA, uB; uniform float uAspect, uTime; varying vec2 vUv;
          vec3 hue(float h){ return mix(vec3(0.0,0.784,0.851), vec3(0.4,0.84,0.70), h); }
          float pool(vec2 c, float k){ vec2 d = (vUv - c) * vec2(uAspect, 1.0); return exp(-dot(d,d) * k); }
          float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
          void main(){
            vec3 navy = vec3(0.027,0.078,0.129);
            vec3 blue = vec3(0.063,0.176,0.259);
            vec3 col = mix(navy, blue, smoothstep(1.2, 0.0, length((vUv - vec2(0.5, 0.4)) * vec2(uAspect, 1.0))) * 0.5);
            col += hue(uA.w) * pool(uA.xy, 3.2) * uA.z;
            col += hue(uB.w) * pool(uB.xy, 5.0) * uB.z;
            float vig = smoothstep(1.25, 0.35, length((vUv - 0.5) * vec2(uAspect * 0.9, 1.1)));
            col *= mix(0.55, 1.0, vig);
            col += (hash(vUv * 900.0 + fract(uTime) * 50.0) - 0.5) * 0.018;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );
  useFrame(() => {
    lerpArr(A, frame.story, mat.uniforms.uA.value);
    lerpArr(B, frame.story, mat.uniforms.uB.value);
    mat.uniforms.uAspect.value = size.width / Math.max(1, size.height);
    mat.uniforms.uTime.value = frame.time;
  });
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
