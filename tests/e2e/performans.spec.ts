import { expect, test } from '@playwright/test';
import { ac, cmd } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
// Tek basina calistirin: ISCI=1. Yazilim cizicide anlamsizdir, atlanir.
const olc = (p: any, ms: number, don: boolean): Promise<{ fps: number; p95: number; max: number; olcek: number; gpu: number }> => p.evaluate(async ([ms, don]: [number, boolean]) => {
  const S = (window as any).apex.stage, L: number[] = [], c = S.camera.position.clone(), t = S.controls.target.clone(); let l = performance.now(); const t0 = l; let n = 0;
  await new Promise<void>(R => { const f = (): void => { const now = performance.now(); if (now - t0 > 700) L.push(now - l); l = now; if (don) { const a = Math.sin((now - t0) / 900) * 0.35, x = c.x - t.x, z = c.z - t.z; S.camera.position.set(t.x + x * Math.cos(a) - z * Math.sin(a), c.y, t.z + x * Math.sin(a) + z * Math.cos(a)); S.controls.update(); S.dirty(); } n++; now - t0 < ms ? requestAnimationFrame(f) : R(); }; requestAnimationFrame(f); });
  S.camera.position.copy(c); S.controls.update(); L.sort((a, b) => a - b); return { fps: +(1000 / (L.reduce((a, b) => a + b, 0) / L.length)).toFixed(1), p95: +L[Math.floor(L.length * 0.95)].toFixed(1), max: +L[L.length - 1].toFixed(1), olcek: S.scale, gpu: +S.gpuMs.toFixed(1) };
}, [ms, don]);
test('kare hizi: uc bolumde kamera donerken ve isleme surerken', async ({ page }) => {
  await ac(page, '#sokum'); const gpu = await page.evaluate(() => (window as any).apex.stage.gpu as string); console.log('GPU:', gpu); test.skip(/swiftshader|llvmpipe|basic render/i.test(gpu), 'yazilim cizici'); const R: Record<string, Awaited<ReturnType<typeof olc>>> = {};
  R['sokum donus'] = await olc(page, 4000, true); await page.click('#s1-ron'); await page.waitForTimeout(300); R['sokum rontgen'] = await olc(page, 4000, true); await page.click('#s1-ron');
  await page.click('#bolum-2'); await cmd(page, { k: 'job', id: 'ornek' }); await cmd(page, { k: 'key', id: 'start', on: true }); await cmd(page, { k: 'key', id: 'start', on: false }); R['isleme genel'] = await olc(page, 4000, false); await page.click('#v-ic'); await page.waitForTimeout(1100); R['isleme ic'] = await olc(page, 5000, true); await page.click('#v-takim'); await page.waitForTimeout(1100); R['isleme takim'] = await olc(page, 5000, false); await page.click('#v-pano'); await page.waitForTimeout(1100); R['pano'] = await olc(page, 4000, true);
  for (const [k, v] of Object.entries(R)) console.log(k.padEnd(16), JSON.stringify(v)); for (const [k, v] of Object.entries(R)) { expect.soft(v.fps, k).toBeGreaterThan(50); expect.soft(v.p95, k).toBeLessThan(35); }
});
test('bellek: bolum gecisi ve is kurma dongusunde sizinti yok', async ({ page }) => {
  await ac(page, '#calistirma'); const m = (): Promise<{ g: number; t: number; h: number; p: number }> => page.evaluate(() => { const i = (window as any).apex.stage.renderer.info; (window as any).gc?.(); return { g: i.memory.geometries, t: i.memory.textures, h: Math.round((performance as any).memory.usedJSHeapSize / 1e6), p: i.programs.length }; });
  const tur = async (): Promise<void> => { for (const j of ['pim', 'ornek', 'nipel']) { await cmd(page, { k: 'job', id: j }); await cmd(page, { k: 'speed', v: 10 }); await cmd(page, { k: 'key', id: 'start', on: true }); await cmd(page, { k: 'key', id: 'start', on: false }); await page.waitForTimeout(2500); await cmd(page, { k: 'key', id: 'reset', on: true }); await cmd(page, { k: 'key', id: 'reset', on: false }); await page.click('#bolum-3'); await page.click('#bolum-1'); await page.click('#bolum-2'); } };
  await tur(); const a = await m(); await tur(); await tur(); const b = await m(); console.log('bellek', JSON.stringify(a), JSON.stringify(b)); expect(b.g - a.g).toBeLessThan(8); expect(b.t - a.t).toBeLessThan(3); expect(b.h).toBeLessThan(a.h * 1.6 + 30);
});
// Cozunurluk degisimi tuvali yeniden ayirirsa hareketin basinda ve sonunda yuzlerce ms takilir.
test('surukleme: hareket baslarken ve dururken takilma yok', async ({ page }) => {
  await ac(page, '#sokum'); const gpu = await page.evaluate(() => (window as any).apex.stage.gpu as string); test.skip(/swiftshader|llvmpipe|basic render/i.test(gpu), 'yazilim cizici'); await page.waitForTimeout(2000);
  await page.evaluate(() => { const w = window as any; w.G = []; let l = performance.now(); const f = (): void => { const n = performance.now(); if (n - l > 100) w.G.push(Math.round(n - l)); l = n; requestAnimationFrame(f); }; f(); });
  const cek = async (): Promise<void> => { await page.mouse.move(700, 450); await page.mouse.down(); for (let i = 0; i < 40; i++) { await page.mouse.move(700 + i * 4, 450 + i); await page.waitForTimeout(12); } await page.mouse.up(); await page.waitForTimeout(1900); }; // 1,9 s bosluk: sunum durunca ilk karede takilma bu aralikta olusuyordu
  await cek(); await page.evaluate(() => { (window as any).G = []; }); for (let k = 0; k < 10; k++) await cek(); const G = await page.evaluate(() => (window as any).G as number[]); console.log('100 ms ustu kare araliklari', JSON.stringify(G)); expect(G.length).toBeLessThan(2);
  const w = await page.evaluate(() => { const S = (window as any).apex.stage, c = S.renderer.domElement, a = c.width; S.setScale(0.6); const b = c.width, r = c.getBoundingClientRect(), h = document.querySelector('#view')!.getBoundingClientRect(); S.setScale(1); return [a === b, r.width === h.width && r.left === h.left]; }); expect(w).toEqual([true, true]);
});
