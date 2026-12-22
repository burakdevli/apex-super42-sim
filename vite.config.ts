import { defineConfig } from 'vitest/config';

// Goreli taban: GitHub Pages alt dizininde de, kok alan adinda da calisir.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, sourcemap: false },
  test: { include: ['tests/unit/**/*.test.ts'] },
  server: { port: 5173, strictPort: true },
});
