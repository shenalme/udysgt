import * as THREE from 'three';

/** Custom shaders write colours straight to the sRGB framebuffer, so keep uniforms in sRGB. */
export const srgb = (hex: string) => new THREE.Color(hex).convertLinearToSRGB();

/**
 * Energy-flow line material: faint base line with bright pulses travelling along it.
 * Geometry needs: position, aT (0..1 along the curve), aSeed (per-curve), aGroup (optional highlight id).
 */
export function flowMaterial(opts: { colorA?: string; colorB?: string; speed?: number; base?: number; pulses?: number } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uDraw: { value: 1 },
      uActive: { value: -1 },
      uSpeed: { value: opts.speed ?? 0.25 },
      uBase: { value: opts.base ?? 0.16 },
      uPulses: { value: opts.pulses ?? 1 },
      uColorA: { value: srgb(opts.colorA ?? '#00C8D9') },
      uColorB: { value: srgb(opts.colorB ?? '#66D6B3') },
    },
    vertexShader: /* glsl */ `
      attribute float aT; attribute float aSeed; attribute float aGroup;
      varying float vT; varying float vSeed; varying float vGroup; varying float vDepth;
      void main(){
        vT = aT; vSeed = aSeed; vGroup = aGroup;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAlpha, uDraw, uActive, uSpeed, uBase, uPulses;
      uniform vec3 uColorA, uColorB;
      varying float vT; varying float vSeed; varying float vGroup; varying float vDepth;
      void main(){
        if (vT > uDraw) discard;
        float head = fract(uTime * uSpeed * (0.7 + vSeed * 0.6) + vSeed * 7.0);
        float dd = fract(vT * uPulses - head + 0.5) - 0.5;
        float pulse = exp(-dd * dd * 900.0) + exp(-dd * dd * 90.0) * 0.35;
        float hl = 1.0;
        if (uActive > -0.5) hl = abs(vGroup - uActive) < 0.5 ? 2.4 : (vGroup < -0.5 ? 0.9 : 0.18);
        float tip = smoothstep(uDraw - 0.04, uDraw, vT) * step(uDraw, 0.999);
        vec3 col = mix(uColorA, uColorB, vT);
        float a = (uBase + pulse * 1.1 + tip * 1.5) * hl * uAlpha;
        a *= smoothstep(0.3, 1.2, vDepth) * (1.0 - smoothstep(18.0, 30.0, vDepth));
        gl_FragColor = vec4(col * (1.0 + pulse * 0.6), a);
      }`,
  });
}

/** Build a LineSegments geometry from a list of polylines. */
export function curvesGeometry(curves: { pts: THREE.Vector3[]; seed?: number; group?: number }[]) {
  const pos: number[] = [], t: number[] = [], seed: number[] = [], group: number[] = [];
  curves.forEach((c, ci) => {
    const n = c.pts.length;
    const s = c.seed ?? (ci * 0.6180339) % 1;
    for (let i = 0; i < n - 1; i++) {
      const a = c.pts[i], b = c.pts[i + 1];
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      t.push(i / (n - 1), (i + 1) / (n - 1));
      seed.push(s, s);
      group.push(c.group ?? -1, c.group ?? -1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  g.setAttribute('aGroup', new THREE.Float32BufferAttribute(group, 1));
  g.computeBoundingSphere();
  return g;
}

/** Quadratic arc between two points, lifted by `lift` along `up` (or away from origin). */
export function arc(a: THREE.Vector3, b: THREE.Vector3, lift: number, segs = 40, up?: THREE.Vector3) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const u = up ? up.clone() : mid.clone().normalize();
  const ctrl = mid.add(u.multiplyScalar(lift));
  const curve = new THREE.QuadraticBezierCurve3(a, ctrl, b);
  return curve.getPoints(segs);
}

/** Simple glowing node points (hubs). */
export function nodeMaterial(color = '#66D6B3', size = 10) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 }, uSize: { value: size }, uPR: { value: 1 }, uColor: { value: srgb(color) }, uActive: { value: -1 } },
    vertexShader: /* glsl */ `
      uniform float uTime, uSize, uPR, uActive; attribute float aSeed; attribute float aGroup;
      varying float vPulse; varying float vHl;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mv;
        vPulse = 0.6 + 0.4 * sin(uTime * 2.2 + aSeed * 30.0);
        vHl = uActive < -0.5 ? 1.0 : (abs(aGroup - uActive) < 0.5 ? 1.8 : 0.5);
        gl_PointSize = uSize * uPR * vPulse * vHl * (6.0 / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uAlpha; varying float vPulse; varying float vHl;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.18, 0.0, d);
        float halo = smoothstep(0.5, 0.0, d) * 0.35;
        float ring = smoothstep(0.03, 0.0, abs(d - 0.38)) * 0.5;
        float a = (core + halo + ring) * uAlpha * min(vHl, 1.3);
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.6), a);
      }`,
  });
}

export function nodesGeometry(pts: THREE.Vector3[], groups?: number[]) {
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(pts.map((_, i) => (i * 0.37) % 1), 1));
  g.setAttribute('aGroup', new THREE.Float32BufferAttribute(groups ?? pts.map(() => -1), 1));
  return g;
}
