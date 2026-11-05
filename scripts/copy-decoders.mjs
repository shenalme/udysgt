// Copies the Draco + Basis (KTX2) decoders from three.js into public/decoders so compressed
// Blender models decode from your own domain (no third-party scripts, CSP-friendly).
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('public/decoders', { recursive: true });
cpSync('node_modules/three/examples/jsm/libs/draco/gltf', 'public/decoders/draco', { recursive: true });
cpSync('node_modules/three/examples/jsm/libs/basis', 'public/decoders/basis', { recursive: true });
console.log('Decoders copied to public/decoders/');
