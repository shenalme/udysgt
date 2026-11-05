import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { store } from '../lib/store';
import { placeAnchor } from './anchors';
import { frame } from './Director';
import { arc, curvesGeometry, flowMaterial } from './flow';
import { ecoPositions } from './layout';

const CYAN = new THREE.Color('#00C8D9');
const GREEN = new THREE.Color('#66D6B3');

const energyMat = () =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 }, uBoost: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAlpha, uBoost; varying vec2 vUv;
      void main(){
        float s = fract(vUv.x * 9.0 - uTime * 0.55);
        float stripe = smoothstep(0.0, 0.06, s) * smoothstep(0.45, 0.06, s);
        vec3 col = mix(vec3(0.4,0.84,0.70), vec3(0.0,0.784,0.851), 0.5 + 0.5 * sin(vUv.x * 6.2831));
        float a = (0.18 + stripe * 0.95) * (1.0 + uBoost) * uAlpha;
        gl_FragColor = vec4(col * (1.0 + stripe), a);
      }`,
  });

const crystalMat = () =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 }, uMorph: { value: 1 }, uBoost: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime, uMorph; varying vec3 vPos;
      float n3(vec3 p){ return sin(p.x*2.1+uTime*0.7)*sin(p.y*2.7+uTime*0.5)*sin(p.z*2.3+uTime*0.6); }
      void main(){
        vec3 p = position + normal * n3(position * 2.0) * 0.14 * uMorph;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        vPos = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uAlpha, uBoost; varying vec3 vPos;
      void main(){
        vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
        float f = 1.0 - abs(dot(n, normalize(-vPos)));
        vec3 irid = 0.5 + 0.5 * cos(6.2831 * (f * 1.3 + vec3(0.0, 0.33, 0.67) + uTime * 0.04));
        vec3 col = mix(vec3(0.0,0.784,0.851), vec3(0.4,0.84,0.70), irid.y) * (0.35 + f * 0.9);
        col += vec3(0.776,0.835,0.886) * pow(f, 5.0) * 0.8;
        float a = (0.12 + f * 0.55) * (1.0 + uBoost * 0.6) * uAlpha;
        gl_FragColor = vec4(col, a);
      }`,
  });

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function Ecosystem({ portrait }: { portrait: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const root = useRef<THREE.Group>(null!);
  const refs = [useRef<THREE.Group>(null!), useRef<THREE.Group>(null!), useRef<THREE.Group>(null!)];
  const ringA = useRef<THREE.Mesh>(null!);
  const ringB = useRef<THREE.Mesh>(null!);
  const inner = useRef<THREE.LineSegments>(null!);
  const cubes = useRef<THREE.InstancedMesh>(null!);

  const pos = useMemo(() => ecoPositions(portrait).map((p) => new THREE.Vector3(...p)), [portrait]);
  const sc = portrait ? 0.72 : 1;

  const m = useMemo(() => {
    const eMat = energyMat();
    const cMat = crystalMat();
    const ico = new THREE.IcosahedronGeometry(0.82, 1);
    const icoEdges = new THREE.EdgesGeometry(ico);
    const innerEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.42, 0));
    const lineM = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const lineG = new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.44, 1.44, 1.44));
    const cubeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const cubeGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    const coreMat = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });

    // Connecting beams + the enclosing "integrated system" orbit
    const up = portrait ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const [E, M, D] = pos;
    const beams = curvesGeometry([
      { pts: arc(E, M, 0.7 * sc, 48, up), seed: 0.1 },
      { pts: arc(M, D, 0.7 * sc, 48, up), seed: 0.5 },
      { pts: arc(D, E, -1.5 * sc, 64, up), seed: 0.8 },
    ]);
    const beamMat = flowMaterial({ speed: 0.4, base: 0.25, pulses: 2 });
    const c = M.clone();
    const ell = new THREE.EllipseCurve(0, 0, portrait ? 1.35 : 4.2, portrait ? 3.75 : 1.45, 0, Math.PI * 2);
    const orbit = curvesGeometry([{ pts: ell.getPoints(200).map((p) => new THREE.Vector3(c.x + p.x, c.y + p.y, 0)), seed: 0.3 }]);
    const orbitMat = flowMaterial({ speed: 0.08, base: 0.12, pulses: 3, colorA: '#66D6B3', colorB: '#00C8D9' });
    return { eMat, cMat, ico, icoEdges, innerEdges, lineM, lineG, boxEdges, cubeMat, cubeGeo, coreMat, beams, beamMat, orbit, orbitMat };
  }, [pos, portrait, sc]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const hover = useRef([0, 0, 0]);

  useFrame(() => {
    const pres = frame.presence[2];
    root.current.visible = pres > 0.01;
    if (!root.current.visible) {
      ['eco-0', 'eco-1', 'eco-2', 'eco-core'].forEach((k) => placeAnchor(k, pos[1], camera, size.width, size.height, 0));
      return;
    }
    const t = frame.time;
    const p = store.local[2];
    const reveal = [easeOut((p - 0.0) / 0.16), easeOut((p - 0.1) / 0.16), easeOut((p - 0.2) / 0.16)];
    const connect = Math.min(1, Math.max(0, (p - 0.45) / 0.35));

    refs.forEach((r, i) => {
      hover.current[i] += ((store.ecoHover === i ? 1 : 0) - hover.current[i]) * 0.12;
      const s = sc * (0.001 + reveal[i] * pres) * (1 + hover.current[i] * 0.12);
      r.current.scale.setScalar(s);
      r.current.position.copy(pos[i]);
      r.current.position.y += Math.sin(t * 0.8 + i * 2.1) * 0.06;
    });

    // Energy
    ringA.current.rotation.set(t * 0.35, t * 0.2, 0);
    ringB.current.rotation.set(Math.PI / 2 + t * 0.15, 0, t * 0.3);
    m.eMat.uniforms.uTime.value = t;
    m.eMat.uniforms.uAlpha.value = pres;
    m.eMat.uniforms.uBoost.value = hover.current[0] + connect * 0.4;
    // Materials — morphing crystal
    refs[1].current.rotation.set(t * 0.12, t * 0.18, 0);
    inner.current.rotation.set(-t * 0.3, -t * 0.25, 0);
    m.cMat.uniforms.uTime.value = t;
    m.cMat.uniforms.uAlpha.value = pres;
    m.cMat.uniforms.uMorph.value = 0.6 + 0.4 * Math.sin(t * 0.5) + hover.current[1] * 0.8;
    m.cMat.uniforms.uBoost.value = hover.current[1] + connect * 0.4;
    // Digital — voxel lattice with data blinking
    refs[2].current.rotation.set(0.5 + Math.sin(t * 0.3) * 0.2, t * 0.25, 0);
    let k = 0;
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const on = 0.5 + 0.5 * Math.sin(t * 2.0 + k * 1.7 + Math.sin(k * 3.1) * 4);
      const sp = 0.42 + hover.current[2] * 0.08;
      dummy.position.set(x * sp, y * sp, z * sp);
      dummy.scale.setScalar(0.45 + on * 0.75);
      dummy.updateMatrix();
      cubes.current.setMatrixAt(k, dummy.matrix);
      col.copy(on > 0.75 ? GREEN : CYAN).multiplyScalar(0.25 + on * 0.9 * pres);
      cubes.current.setColorAt(k, col);
      k++;
    }
    cubes.current.instanceMatrix.needsUpdate = true;
    if (cubes.current.instanceColor) cubes.current.instanceColor.needsUpdate = true;
    m.lineM.opacity = 0.55 * pres;
    m.lineG.opacity = 0.6 * pres;
    m.coreMat.opacity = (0.6 + 0.3 * Math.sin(t * 3)) * pres;

    // Connection phase
    m.beamMat.uniforms.uTime.value = t;
    m.beamMat.uniforms.uDraw.value = connect;
    m.beamMat.uniforms.uAlpha.value = pres * (connect > 0 ? 1 : 0);
    m.orbitMat.uniforms.uTime.value = t;
    m.orbitMat.uniforms.uDraw.value = Math.min(1, Math.max(0, (p - 0.65) / 0.3));
    m.orbitMat.uniforms.uAlpha.value = pres;

    // Labels follow their objects
    const off = new THREE.Vector3();
    pos.forEach((pp, i) => {
      off.copy(pp);
      if (portrait) off.x += 0.95; else off.y -= 1.35;
      placeAnchor(`eco-${i}`, off, camera, size.width, size.height, reveal[i] * pres * Math.min(1, pres * 2));
    });
    off.copy(pos[1]);
    if (portrait) off.set(0, pos[2].y - 1.45, 0); else off.set(pos[1].x + 2.7, pos[1].y + 1.4, 0);
    placeAnchor('eco-core', off, camera, size.width, size.height, Math.min(1, Math.max(0, (p - 0.7) / 0.2)) * pres);
  });

  return (
    <group ref={root}>
      {/* ENERGY */}
      <group ref={refs[0]}>
        <mesh ref={ringA} material={m.eMat}>
          <torusGeometry args={[0.95, 0.022, 12, 200]} />
        </mesh>
        <mesh ref={ringB} material={m.eMat}>
          <torusGeometry args={[0.78, 0.016, 12, 160]} />
        </mesh>
        <mesh material={m.coreMat}>
          <icosahedronGeometry args={[0.16, 2]} />
        </mesh>
      </group>
      {/* MATERIALS */}
      <group ref={refs[1]}>
        <mesh geometry={m.ico} material={m.cMat} />
        <lineSegments geometry={m.icoEdges} material={m.lineM} />
        <lineSegments ref={inner} geometry={m.innerEdges} material={m.lineG} />
      </group>
      {/* DIGITAL */}
      <group ref={refs[2]}>
        <lineSegments geometry={m.boxEdges} material={m.lineM} />
        <instancedMesh ref={cubes} args={[m.cubeGeo, m.cubeMat, 27]} />
      </group>
      <lineSegments geometry={m.beams} material={m.beamMat} frustumCulled={false} />
      <lineSegments geometry={m.orbit} material={m.orbitMat} frustumCulled={false} />
    </group>
  );
}
