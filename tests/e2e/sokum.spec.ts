import { expect, test } from '@playwright/test';
import { ORDERS } from '../../src/assembly-engine/graph.ts';
import { ac, temiz } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
const off = (p: any): Promise<number> => p.evaluate(() => (window as any).apex.lab.asm.off.size);
const bos = (p: any): Promise<unknown> => p.waitForFunction(() => !(window as any).apex.lab.busy, undefined, { timeout: 30_000 });
for (const o of ORDERS) test(`is emri ${o.id}: hedefe kadar sokulur ve geri takilir`, async ({ page }) => {
  await ac(page, '#sokum'); await page.click('[data-t="emir"]'); await page.click(`[data-emir="${o.id}"]`);
  for (let i = 0; i < 60 && await page.locator('#s1-adim').count(); i++) { await page.click('#s1-adim'); await bos(page); await page.waitForTimeout(30); }
  expect(await page.evaluate(t => (window as any).apex.lab.asm.off.has(t), o.target)).toBe(true); await page.click('#s1-ters');
  for (let i = 0; i < 60 && await page.locator('#s1-adim').count(); i++) { await page.click('#s1-adim'); await bos(page); await page.waitForTimeout(30); }
  expect(await off(page)).toBe(0); await page.click('text=Emri kapat'); temiz(page);
});
test('serbest sokum: secim, engel uyarisi, zincir, geri al, patlat, kesit, rontgen, arama', async ({ page }) => {
  await ac(page, '#sokum'); await page.fill('#s1-ara', 'pens'); await page.locator('.satir', { hasText: /^Pens/ }).first().click(); await expect(page.locator('#sag h2')).toContainText(/pens/i); await page.waitForTimeout(900);
  await page.click('#s1-psok'); await bos(page); const n = await off(page); expect(n).toBeGreaterThan(0); await page.click('#s1-geri'); await bos(page); expect(await off(page)).toBeLessThan(n);
  await page.click('#s1-tak'); await bos(page); expect(await off(page)).toBe(0);
  // Sahnede dokunma: kapi sacina tikla
  await page.evaluate(() => (window as any).apex.stage.go({ p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] }, 0)); await page.waitForTimeout(400); const g = (await page.locator('#gl').boundingBox())!; await page.mouse.click(g.x + g.width * 0.45, g.y + g.height * 0.6); expect(await page.evaluate(() => (window as any).apex.lab.sel?.def.id ?? null)).not.toBeNull();
  await page.click('#s1-sok'); await page.evaluate(() => { const a = (window as any).apex, id = 'pens'; a.shell.s1.tap(a.store.byId.get(id)); }); await expect(page.locator('#bildirim')).toContainText('Önce sökün'); await page.click('#s1-sok');
  await page.locator('#s1-patlat').fill('70'); await page.waitForTimeout(700); expect(await page.evaluate(() => (window as any).apex.lab.explode)).toBeCloseTo(0.7); await page.locator('#s1-patlat').fill('0');
  await page.click('#s1-kesit'); await page.waitForTimeout(300); expect(await page.evaluate(() => !!(window as any).apex.lab.cut)).toBe(true); for (const t of ['X', 'Y', 'Ters']) await page.locator('.altkutu').getByRole('button', { name: t, exact: true }).click(); await page.click('#s1-kesit');
  for (const b of ['#s1-ron', '#s1-etiket', '#s1-tut']) { await page.click(b); await page.waitForTimeout(200); await expect(page.locator(b)).toHaveAttribute('aria-pressed', 'true'); await page.click(b); }
  temiz(page);
});
test('her parca tek tek sokulebilir (motor duzeyi, arayuz icinde)', async ({ page }) => {
  await ac(page, '#sokum'); const r = await page.evaluate(() => { const A = (window as any).apex.lab.asm, bad: string[] = []; for (const d of A.def.values()) { const c = A.chain(d.id); if (!c.length || c[c.length - 1] !== d.id) bad.push(d.id); } return { n: A.def.size, bad }; }); expect(r.n).toBeGreaterThan(900); expect(r.bad).toEqual([]);
});

test('etiketler ust uste binmez, her ana parcanin notu var', async ({ page }) => {
  await ac(page, '#sokum'); await page.click('#s1-etiket');
  for (const k of ['genel', 'arka', 'besleyici']) {
    await page.evaluate(v => (window as any).apex.app.go(v), k); await page.waitForTimeout(1500);
    const cak = await page.evaluate(() => { const R = [...document.querySelectorAll<HTMLElement>('#capa .cagri:not([hidden]) span')].map(e => ({ t: e.textContent, r: e.getBoundingClientRect() })), C: string[] = []; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i].r, b = R[j].r; if (a.left < b.right && b.left < a.right && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) C.push(`${R[i].t} / ${R[j].t}`); } return { n: R.length, C }; });
    expect(cak.C, k).toEqual([]); expect(cak.n, k).toBeGreaterThan(3);
  }
  expect(await page.evaluate(() => [...(window as any).apex.lab.asm.def.values()].filter((d: any) => !d.fast && !d.note).map((d: any) => d.id))).toEqual([]);
  temiz(page);
});
