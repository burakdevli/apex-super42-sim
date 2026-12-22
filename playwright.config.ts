import { defineConfig } from '@playwright/test';
// Gercek GPU ile calisir (Windows: D3D11). GPU=0 verilirse yazilim cizici kullanilir; o zaman performans testi atlanir.
const gpu = process.env.GPU !== '0', args = gpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const url = process.env.URL ?? 'http://127.0.0.1:4173/';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 90_000, workers: Number(process.env.ISCI ?? 3), fullyParallel: true, reporter: [['list']], outputDir: 'test-results',
  use: { baseURL: url, launchOptions: { channel: 'chrome', args }, viewport: { width: 1440, height: 900 } },
  webServer: process.env.URL ? undefined : { command: 'npm run preview', url, reuseExistingServer: true, timeout: 30_000 },
});
