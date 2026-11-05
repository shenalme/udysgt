import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { frame } from './Director';
import { curvesGeometry, flowMaterial, nodeMaterial, nodesGeometry } from './flow';
import { networkHubs } from './shapes';

/** Section 02 — infrastructure network the camera flies through. */
export function Network({ portrait }: { portrait: boolean }) {
  const pr = useThree((s) => s.viewport.dpr);
  const { lines, lineMat, nodes, nodeMat } = useMemo(() => {
    const { hubs, edges } = networkHubs(portrait);
    const v = hubs.map((h) => new THREE.Vector3(...h));
    const lines = curvesGeometry(
      edges.map(([a, b], i) => {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 16; k++) pts.push(v[a].clone().lerp(v[b], k / 16));
        return { pts, seed: (i * 0.618) % 1 };
      }),
    );
    const lineMat = flowMaterial({ speed: 0.35, base: 0.12 });
    const nodes = nodesGeometry(v);
    const nodeMat = nodeMaterial('#00C8D9', 16);
    return { lines, lineMat, nodes, nodeMat };
  }, [portrait]);

  useFrame(() => {
    const a = frame.presence[1];
    const vis = a > 0.01;
    lineMat.visible = nodeMat.visible = vis;
    if (!vis) return;
    lineMat.uniforms.uTime.value = frame.time;
    lineMat.uniforms.uAlpha.value = a;
    lineMat.uniforms.uDraw.value = Math.min(1, a * 1.4);
    nodeMat.uniforms.uTime.value = frame.time;
    nodeMat.uniforms.uAlpha.value = a;
    nodeMat.uniforms.uPR.value = pr;
  });

  return (
    <group>
      <lineSegments geometry={lines} material={lineMat} frustumCulled={false} />
      <points geometry={nodes} material={nodeMat} frustumCulled={false} />
    </group>
  );
}
