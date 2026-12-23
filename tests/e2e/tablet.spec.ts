import { expect, test, type Page } from '@playwright/test';
import { CTL } from '../../src/spec/panel.ts';
import { ac, cmd, log, snap, temiz } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Gercek dokunma olaylari (CDP). Her nokta dizisi bir parmak kumesi. */
const parmak = async (p: Page, yol: [number, number][][]): Promise<void> => { const c = await p.context().newCDPSession(p), T = (L: [number, number][]) => L.map(([x, y], id) => ({ x, y, id })); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: T(yol[0]) }); for (const L of yol.slice(1)) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: T(L) }); await p.waitForTimeout(16); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
const kam = (p: Page): Promise<number[]> => p.evaluate(() => { const S = (window as any).apex.stage; return [...S.camera.position.toArray(), S.camera.position.distanceTo(S.controls.target), ...S.controls.target.toArray()]; });
/** Yatay tasma ve ust uste binen arayuz ogeleri. */
const duzen = (p: Page): Promise<string[]> => p.evaluate(() => {
  const b: string[] = []; if (document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1) b.push(`sayfa tasiyor ${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`);
  const V = [...document.querySelectorAll<HTMLElement>('#ust, #orta, #sol, #sag, #alt')].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1; });
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const a = V[i].getBoundingClientRect(), c = V[j].getBoundingClientRect(), w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (w > 2 && h > 2) b.push(`${V[i].id} x ${V[j].id}`); }
  for (const e of document.querySelectorAll<HTMLElement>('button')) { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || getComputedStyle(e).visibility === 'hidden') continue; if (r.height < 28 || r.width < 24) b.push(`kucuk hedef ${e.id || e.textContent} ${Math.round(r.width)}x${Math.round(r.height)}`); if (e.scrollWidth > e.clientWidth + 2) b.push(`tasan yazi ${e.id || e.textContent}`); } return [...new Set(b)];
});
for (const [ad, w, h] of [['yatay', 1180, 820], ['dikey', 820, 1180], ['kucuk yatay', 1024, 768]] as const) test.describe(`tablet ${ad}`, () => {
  test.use({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  test('duzen: tasma ve ust uste binme yok', async ({ page }) => {
    await ac(page, '#sokum'); const bad: string[] = [], bak = async (t: string): Promise<void> => { bad.push(...(await duzen(page)).map(q => `${t}: ${q}`)); }; await bak('sokum'); await page.tap('[data-t="emir"]'); await bak('emir'); await page.tap('#yan-sag'); await bak('kart');
    await page.tap('#bolum-2'); await bak('pano'); for (const t of ['prog', 'olcu', 'pano']) { await page.tap(`[data-t="${t}"]`); await bak(t); } await page.tap('#pano-buyut'); await page.waitForTimeout(200); await bak('buyuk pano'); await page.tap('#pano-buyut'); await page.tap('#yan-sol'); for (const t of ['is', 'takim', 'besleyici', 'ariza']) { await page.tap(`[data-t="${t}"]`); await bak(t); if (t === 'takim') { await page.tap('[data-yuva="8"]'); await expect(page.locator('#er-kutu')).toBeVisible(); await bak('ER25 formu'); } }
    await page.tap('#bolum-3'); await bak('ders'); await page.tap('#yan-sol'); await bak('ders listesi'); expect(bad).toEqual([]); temiz(page);
  });
  test('dokunma: tek parmak doner, iki parmak yaklasir ve kaydirir, dokunus secer', async ({ page }) => {
    await ac(page, '#sokum'); const g = (await page.locator('#gl').boundingBox())!, x = g.x + g.width / 2, y = g.y + g.height / 2; await page.evaluate(() => document.querySelector('#acilis')?.remove()); let a = await kam(page);
    await parmak(page, Array.from({ length: 14 }, (_, i) => [[x - 60 + i * 10, y]])); await page.waitForTimeout(400); let b = await kam(page); expect(Math.hypot(b[0] - a[0], b[2] - a[2])).toBeGreaterThan(0.3); expect(Math.abs(b[3] - a[3])).toBeLessThan(0.05); a = b;
    await parmak(page, Array.from({ length: 14 }, (_, i) => [[x - 40 - i * 7, y], [x + 40 + i * 7, y]])); await page.waitForTimeout(400); b = await kam(page); expect(b[3]).toBeLessThan(a[3] * 0.85); a = b;
    await parmak(page, Array.from({ length: 14 }, (_, i) => [[x - 40 + i * 6, y], [x + 40 + i * 6, y]])); await page.waitForTimeout(400); b = await kam(page); expect(Math.hypot(b[4] - a[4], b[5] - a[5], b[6] - a[6])).toBeGreaterThan(0.05);
    await page.evaluate(() => (window as any).apex.stage.go({ p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] }, 0)); await page.waitForTimeout(300); await page.touchscreen.tap(x, y); await page.waitForTimeout(200); expect(await page.evaluate(() => (window as any).apex.lab.sel?.def.id ?? null)).not.toBeNull(); temiz(page);
  });
  test('pano dokunusla calisir: yakinlastirilmis bolge, cark, acil durus', async ({ page }) => {
    await ac(page, '#calistirma'); await page.waitForSelector('#pano-op'); await page.waitForTimeout(400); const tik = async (id: string, r: [number, number, number, number]): Promise<void> => { const c = CTL.get(id)!, b = (await page.locator('#pano-op').boundingBox())!; await page.touchscreen.tap(b.x + ((c.u - r[0]) / r[2]) * b.width, b.y + ((c.v - r[1]) / r[3]) * b.height); await page.waitForTimeout(160); };
    await page.locator('.birim', { has: page.locator('#pano-op') }).getByRole('button', { name: 'Mod' }).tap(); await page.waitForTimeout(150); await tik('mpg', [215, 60, 96, 138]); expect((await snap(page)).mode).toBe('MPG'); const bb = (await page.locator('#pano-op').boundingBox())!; expect((14 / 96) * bb.width, 'yakin tus genisligi').toBeGreaterThan(40);
    await page.locator('.birim', { has: page.locator('#pano-op') }).getByRole('button', { name: 'Çark ve oranlar' }).tap(); await page.waitForTimeout(150); await cmd(page, { k: 'knob', id: 'rap', i: 2 }); const W = CTL.get('wheel')!, b = (await page.locator('#pano-op').boundingBox())!, cx = b.x + ((W.u - 8) / 300) * b.width, cy = b.y + ((W.v - 8) / 130) * b.height, R = (18 / 300) * b.width, x0 = (await snap(page)).ax[0]; await log(page);
    await parmak(page, Array.from({ length: 20 }, (_, i) => [[cx + R * Math.cos(-i * 0.16), cy + R * Math.sin(-i * 0.16)]])); await page.waitForTimeout(300); expect((await log(page)).includes('wheel')).toBe(true); expect((await snap(page)).ax[0]).toBeLessThan(x0 - 1); await page.locator('.birim', { has: page.locator('#pano-op') }).getByRole('button', { name: 'Başlat' }).tap(); await page.waitForTimeout(150); await tik('estop', [312, 14, 82, 186]); expect((await snap(page)).estop).toBe(true); temiz(page);
  });
});
