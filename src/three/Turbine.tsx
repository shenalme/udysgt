import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { store } from '../lib/store';
import { placeAnchor } from './anchors';
import { frame } from './Director';
import { curvesGeometry, flowMaterial, nodeMaterial, nodesGeometry } from './flow';
import { turbineTransform } from './layout';

/* ── Procedural geometry ─────────────────────────────────────────── */
function bladeGeometry(L = 1.55, seg = 18, ring = 10) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const s = i / seg;
    const root = s < 0.12 ? 0.55 + (s / 0.12) * 0.45 : 1;
    const chord = 0.2 * Math.pow(1 - s, 0.55) * root + 0.02;
    const thick = chord * (0.22 - 0.1 * s);
    const twist = (1 - s) * 0.55;
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      // asymmetric airfoil-ish section
      let x = Math.cos(a) * chord * 0.5;
      const z = Math.sin(a) * thick * (Math.cos(a) > 0 ? 0.7 : 1.15);
      x += chord * 0.15;
      const xr = x * Math.cos(twist) - z * Math.sin(twist);
      const zr = x * Math.sin(twist) + z * Math.cos(twist);
      pos.push(xr, 0.12 + s * L, zr);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) {
    const a = i * ring + j, b = i * ring + ((j + 1) % ring), c = a + ring, d = b + ring;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const holoChunk = {
  vertex: /* glsl */ `
    #include <clipping_planes_pars_vertex>
    varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){
      vec4 mvPosition = modelViewMatrix * vec4(position,1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz);
      vW = (modelMatrix * vec4(position,1.0)).xyz;
      gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
    }`,
  fragment: /* glsl */ `
    #include <clipping_planes_pars_fragment>
    uniform float uTime, uAlpha;
    varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){
      #include <clipping_planes_fragment>
      float f = 1.0 - abs(dot(vN, vV));
      float lines = smoothstep(0.35, 0.5, abs(fract(vW.y * 18.0 - uTime * 0.6) - 0.5)) * 0.35;
      vec3 col = mix(vec3(0.0,0.784,0.851), vec3(0.4,0.84,0.70), f);
      float a = (0.05 + pow(f, 2.0) * 0.55 + lines * 0.15) * uAlpha;
      gl_FragColor = vec4(col, a);
    }`,
};

type Part = { geo: THREE.BufferGeometry; pos: [number, number, number]; rot?: [number, number, number]; explode: [number, number, number] };

export function Turbine({ portrait }: { portrait: boolean }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const pr = useThree((s) => s.viewport.dpr);
  const root = useRef<THREE.Group>(null!);
  const rotor = useRef<THREE.Group>(null!);
  const partRefs = useRef<(THREE.Group | null)[]>([]);
  const scan = useRef<THREE.Group>(null!);
  const layers = useRef<THREE.Group>(null!);
  const { pos, scale } = turbineTransform(portrait);

  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);

  const m = useMemo(() => {
    const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
    const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), -10);
    const phys = new THREE.MeshStandardMaterial({
      color: '#C6D5E2', metalness: 0.6, roughness: 0.3, envMap: env, envMapIntensity: 1.1,
      clippingPlanes: [below], transparent: true,
    });
    const physDark = phys.clone();
    physDark.color.set('#7F95A8');
    const wire = new THREE.MeshBasicMaterial({
      color: '#00C8D9', wireframe: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending,
      depthWrite: false, clippingPlanes: [above],
    });
    const holo = new THREE.ShaderMaterial({
      vertexShader: holoChunk.vertex, fragmentShader: holoChunk.fragment, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, clipping: true, clippingPlanes: [above],
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    });

    const towerSeg = (y0: number, y1: number, r0: number, r1: number) => {
      const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 32, 6, true);
      return { g, y: (y0 + y1) / 2 };
    };
    const t1 = towerSeg(-2.35, -1.15, 0.125, 0.1);
    const t2 = towerSeg(-1.15, 0.0, 0.1, 0.078);
    const t3 = towerSeg(0.0, 1.12, 0.078, 0.058);
    const nacelle = new THREE.CapsuleGeometry(0.12, 0.5, 6, 16).rotateX(Math.PI / 2);
    const spinner = new THREE.ConeGeometry(0.11, 0.26, 24, 3).rotateX(Math.PI / 2);
    const base = new THREE.CylinderGeometry(0.5, 0.56, 0.1, 48, 2);
    const blade = bladeGeometry();

    const parts: Part[] = [
      { geo: base, pos: [0, -2.4, 0], explode: [0, -0.35, 0] },
      { geo: t1.g, pos: [0, t1.y, 0], explode: [0, -0.18, 0] },
      { geo: t2.g, pos: [0, t2.y, 0], explode: [0, 0.05, 0] },
      { geo: t3.g, pos: [0, t3.y, 0], explode: [0, 0.28, 0] },
      { geo: nacelle, pos: [0, 1.2, -0.06], explode: [0, 0.6, -0.35] },
    ];

    // Simulation layers: stacked analysis rings around the asset
    const ringMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uAlpha; varying vec2 vUv;
        void main(){
          vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
          float rings = smoothstep(0.04, 0.0, abs(fract(r * 6.0 - uTime * 0.25) - 0.5) - 0.42);
          float ticks = step(0.92, fract(a * 12.0 / 6.2831 + uTime * 0.05)) * step(0.9, r);
          float edge = smoothstep(0.02, 0.0, abs(r - 0.98));
          float fade = smoothstep(1.0, 0.85, r) * smoothstep(0.15, 0.3, r);
          vec3 col = mix(vec3(0.0,0.784,0.851), vec3(0.4,0.84,0.70), r);
          gl_FragColor = vec4(col, (rings * 0.25 * fade + ticks * 0.5 + edge * 0.6) * uAlpha);
        }`,
    });
    const scanMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uAlpha; varying vec2 vUv;
        void main(){
          vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
          vec2 g = abs(fract(p * 8.0) - 0.5);
          float grid = smoothstep(0.06, 0.0, min(g.x, g.y)) * 0.35;
          float edge = smoothstep(0.03, 0.0, abs(r - 0.97)) * 1.2;
          float sweep = smoothstep(0.4, 0.0, abs(fract(atan(p.y,p.x)/6.2831 - uTime*0.3) - 0.5) - 0.1) * 0.0;
          float fade = smoothstep(1.0, 0.2, r);
          gl_FragColor = vec4(vec3(0.0,0.784,0.851), (grid * fade + edge + sweep) * uAlpha);
        }`,
    });

    // Airflow streamlines passing through the rotor disc
    const stream: { pts: THREE.Vector3[]; seed: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, rr = 0.4 + (i % 3) * 0.45;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 40; k++) {
        const z = 3 - (k / 40) * 6;
        const wake = z < 0.36 ? 1 + (0.36 - z) * 0.08 : 1;
        const swirl = z < 0.36 ? (0.36 - z) * 0.25 : 0;
        pts.push(new THREE.Vector3(Math.cos(a + swirl) * rr * wake, 1.2 + Math.sin(a + swirl) * rr * wake, z));
      }
      stream.push({ pts, seed: i / 18 });
    }
    const air = curvesGeometry(stream);
    const airMat = flowMaterial({ speed: 0.6, base: 0.04, pulses: 2, colorA: '#C6D5E2', colorB: '#00C8D9' });

    const sensors = nodesGeometry([
      new THREE.Vector3(0, -2.32, 0.5), new THREE.Vector3(0.11, -1.6, 0.06), new THREE.Vector3(-0.09, -0.4, 0.05),
      new THREE.Vector3(0.07, 0.6, 0.04), new THREE.Vector3(0, 1.36, -0.2), new THREE.Vector3(0, 1.2, 0.5),
    ]);
    const sensorMat = nodeMaterial('#66D6B3', 14);
    const tipNodes = nodesGeometry([0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return new THREE.Vector3(-Math.sin(a) * 1.62, Math.cos(a) * 1.62, 0);
    }));

    return { phys, physDark, wire, holo, parts, spinner, blade, ringMat, scanMat, air, airMat, sensors, sensorMat, tipNodes, below, above };
  }, [env]);

  const v = useMemo(() => new THREE.Vector3(), []);
  const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  useFrame(() => {
    const pres = frame.presence[4];
    const visible = pres > 0.01;
    root.current.visible = visible;
    const keysA = ['tw-rotor', 'tw-nacelle', 'tw-tower', 'tw-base'];
    if (!visible) {
      keysA.forEach((k) => placeAnchor(k, v.set(0, 0, 0), camera, size.width, size.height, 0));
      return;
    }
    const t = frame.time;
    const p = store.local[4];

    root.current.position.set(pos[0], pos[1] + (1 - pres) * -0.6, pos[2]);
    root.current.scale.setScalar(scale * (0.9 + 0.1 * pres));
    root.current.rotation.y = -0.55 + Math.sin(t * 0.1) * 0.05;
    root.current.updateMatrixWorld();

    // 1 · Scan: physical (below plane) → digital (above plane), top to bottom
    const scanP = ease((p - 0.1) / 0.38);
    const scanLocal = 3.0 - scanP * 5.6;
    const worldY = pos[1] + scanLocal * root.current.scale.y;
    m.below.constant = worldY;
    m.above.constant = -worldY;
    scan.current.position.y = scanLocal;
    m.scanMat.uniforms.uAlpha.value = pres * Math.sin(Math.min(1, scanP) * Math.PI) * 1.2;
    m.scanMat.uniforms.uTime.value = t;

    // 2 · Exploded engineering view, then reassembly
    const ex = ease((p - 0.5) / 0.14) * (1 - ease((p - 0.7) / 0.1));
    m.parts.forEach((part, i) => {
      const g = partRefs.current[i];
      if (g) g.position.set(part.pos[0] + part.explode[0] * ex, part.pos[1] + part.explode[1] * ex, part.pos[2] + part.explode[2] * ex);
    });
    rotor.current.position.set(0, 1.2, 0.36 + ex * 0.7);
    rotor.current.rotation.z -= frame.dt * (store.reduced ? 0.2 : 1.1);
    rotor.current.children.forEach((c, i) => {
      if (i < 3) {
        const a = (i / 3) * Math.PI * 2;
        c.position.set(-Math.sin(a) * ex * 0.45, Math.cos(a) * ex * 0.45, 0);
      }
    });

    // 3 · Simulation layers + airflow
    const sim = ease((p - 0.74) / 0.14);
    layers.current.visible = sim > 0.01;
    m.ringMat.uniforms.uAlpha.value = sim * pres;
    m.ringMat.uniforms.uTime.value = t;
    m.airMat.uniforms.uAlpha.value = sim * pres;
    m.airMat.uniforms.uTime.value = t;
    m.airMat.uniforms.uDraw.value = sim;

    const digital = ease((p - 0.15) / 0.3);
    m.phys.opacity = m.physDark.opacity = pres;
    m.wire.opacity = 0.28 * pres;
    m.holo.uniforms.uAlpha.value = pres;
    m.holo.uniforms.uTime.value = t;
    m.sensorMat.uniforms.uAlpha.value = digital * pres;
    m.sensorMat.uniforms.uTime.value = t;
    m.sensorMat.uniforms.uPR.value = pr;

    // Data labels anchored to the asset
    const lab = ease((p - 0.42) / 0.12) * pres;
    placeAnchor('tw-rotor', root.current.localToWorld(v.set(0.3, 1.0, 0.5 + ex * 0.7)), camera, size.width, size.height, lab);
    placeAnchor('tw-nacelle', root.current.localToWorld(v.set(-0.1, 1.3 + ex * 0.6, -0.4)), camera, size.width, size.height, lab);
    placeAnchor('tw-tower', root.current.localToWorld(v.set(0.1, -0.4, 0)), camera, size.width, size.height, lab);
    placeAnchor('tw-base', root.current.localToWorld(v.set(0.5, -2.4 - ex * 0.35, 0)), camera, size.width, size.height, lab);
  });

  const layer = (y: number, r: number) => (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.ringMat}>
      <planeGeometry args={[r * 2, r * 2]} />
    </mesh>
  );

  return (
    <group ref={root}>
      <ambientLight intensity={0.25} />
      <directionalLight position={[-3, 4, 4]} intensity={1.6} color="#dff6ff" />
      <directionalLight position={[3, 1, -4]} intensity={1.2} color="#66D6B3" />
      {m.parts.map((part, i) => (
        <group key={i} ref={(el) => { partRefs.current[i] = el; }} position={part.pos}>
          <mesh geometry={part.geo} material={i === 0 ? m.physDark : m.phys} />
          <mesh geometry={part.geo} material={m.holo} />
          <mesh geometry={part.geo} material={m.wire} />
        </group>
      ))}
      <group ref={rotor}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <group rotation={[0, 0, (i / 3) * Math.PI * 2]}>
              <mesh geometry={m.blade} material={m.phys} />
              <mesh geometry={m.blade} material={m.holo} />
              <mesh geometry={m.blade} material={m.wire} />
            </group>
          </group>
        ))}
        <mesh geometry={m.spinner} material={m.phys} position={[0, 0, 0.1]} />
        <mesh geometry={m.spinner} material={m.wire} position={[0, 0, 0.1]} />
        <points geometry={m.tipNodes} material={m.sensorMat} />
      </group>
      <points geometry={m.sensors} material={m.sensorMat} />
      <group ref={scan}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={m.scanMat}>
          <planeGeometry args={[4.2, 4.2]} />
        </mesh>
      </group>
      <group ref={layers}>
        {layer(-1.7, 1.3)}
        {layer(-0.4, 1.0)}
        {layer(1.2, 1.9)}
        <lineSegments geometry={m.air} material={m.airMat} />
      </group>
    </group>
  );
}
