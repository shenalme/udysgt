// GLB/GLTF pipeline for Blender-authored assets.
//
// The current scenes are fully procedural (zero model downloads). When you replace or extend
// them with Blender assets, export GLB from Blender, then compress:
//
//   npm run optimize:model -- input.glb public/models/asset.glb
//
// (Draco mesh compression + KTX2/Basis textures via glTF-Transform), and load with:
//
//   const gltf = useLoader(GLTFLoader, '/models/asset.glb', configureLoader(gl));
//
// Load inside a component that is only mounted when its section is near (see Experience.tsx),
// so models stream in progressively rather than blocking first paint.
import type { WebGLRenderer } from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Decoders are served from your own site (run `npm run copy:decoders` once) — no third-party scripts.
const DECODERS = `${import.meta.env.BASE_URL}decoders/`;
let draco: DRACOLoader | null = null;
let ktx2: KTX2Loader | null = null;

export function configureLoader(gl: WebGLRenderer) {
  return (loader: GLTFLoader) => {
    draco ??= new DRACOLoader().setDecoderPath(`${DECODERS}draco/`);
    ktx2 ??= new KTX2Loader().setTranscoderPath(`${DECODERS}basis/`).detectSupport(gl);
    loader.setDRACOLoader(draco);
    loader.setKTX2Loader(ktx2);
    loader.setMeshoptDecoder(MeshoptDecoder);
  };
}
