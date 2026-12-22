import { defineConfig } from 'vite';

// Goreli taban: GitHub Pages alt dizininde de, kok alan adinda da calisir.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, sourcemap: false },
  server: { port: 5173, strictPort: true },
});
