import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { store } from '../lib/store';
import { placeAnchor } from './anchors';
import { frame } from './Director';
import { arc, curvesGeometry, flowMaterial, nodeMaterial, nodesGeometry } from './flow';
import { solutionEdges } from './shapes';

/** Section 06 — interactive systems map: six applications wired to the three SGT dimensions. */
export function SolutionsNet({ portrait }: { portrait: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const pr = useThree((s) => s.viewport.dpr);
  const root = useRef<THREE.Group>(null!);

  const m = useMemo(() => {
    const { cores, apps, edges } = solutionEdges(portrait);
    const up = new THREE.Vector3(0, 1, 0);
    const lines = curvesGeometry(
      edges.map((e, i) => ({
        pts: arc(new THREE.Vector3(...e.a), new THREE.Vector3(...e.b), 0.18, 36, up),
        seed: (i * 0.29) % 1,
        group: e.app,
      })),
    );
    const lineMat = flowMaterial({ speed: 0.32, base: 0.2 });
    const coreNodes = nodesGeometry(cores.map((c) => new THREE.Vector3(...c)));
    const coreMat = nodeMaterial('#00C8D9', 30);
    const appNodes = nodesGeometry(apps.map((c) => new THREE.Vector3(...c)), apps.map((_, i) => i));
    const appMat = nodeMaterial('#66D6B3', 20);
    return { cores, apps, lines, lineMat, coreNodes, coreMat, appNodes, appMat };
  }, [portrait]);

  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const pres = frame.presence[5];
    root.current.visible = pres > 0.01;
    const reveal = Math.min(1, pres * 1.4);
    const active = store.solutionActive;
    m.lineMat.uniforms.uTime.value = frame.time;
    m.lineMat.uniforms.uAlpha.value = pres;
    m.lineMat.uniforms.uDraw.value = reveal;
    m.lineMat.uniforms.uActive.value = active;
    [m.coreMat, m.appMat].forEach((mat) => {
      mat.uniforms.uTime.value = frame.time;
      mat.uniforms.uAlpha.value = pres;
      mat.uniforms.uPR.value = pr;
    });
    m.appMat.uniforms.uActive.value = active;
    const lab = Math.max(0, pres * 1.6 - 0.6);
    m.apps.forEach((a, i) => placeAnchor(`sol-${i}`, v.set(...a), camera, size.width, size.height, lab));
    m.cores.forEach((c, i) => placeAnchor(`core-${i}`, v.set(...c), camera, size.width, size.height, lab));
  });

  return (
    <group ref={root}>
      <lineSegments geometry={m.lines} material={m.lineMat} frustumCulled={false} />
      <points geometry={m.coreNodes} material={m.coreMat} frustumCulled={false} />
      <points geometry={m.appNodes} material={m.appMat} frustumCulled={false} />
    </group>
  );
}
