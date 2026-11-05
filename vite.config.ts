import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import process from 'node:process';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { seoPlugin } from './scripts/vite-seo.ts';

// `npm run build`         → production build, code-split (3D engine lazy-loaded), pre-rendered HTML
// `npm run build:single`  → one self-contained index.html (for quick previews / sharing)
// BASE_PATH lets the same build serve from a sub-path, e.g. GitHub Pages at /<repo>/.
export default defineConfig(({ mode, isSsrBuild }) => ({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), seoPlugin(mode), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    target: 'es2022',
    outDir: isSsrBuild ? 'dist-ssr' : mode === 'single' ? 'dist-single' : 'dist',
    cssCodeSplit: mode !== 'single',
    chunkSizeWarningLimit: 900,
    rolldownOptions: mode === 'single' || isSsrBuild ? undefined : {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/](three|@react-three)/ },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis|motion|framer-motion|motion-dom|motion-utils)/ },
          ],
        },
      },
    },
  },
}));
