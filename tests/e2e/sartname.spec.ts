// Fotograflardaki sartname maddeleri: 173E pens secimi (Y1), ER25 pens secimi (Y2), yedek raf (Y4), 45 derece kafa (Y10).
import { expect, test } from '@playwright/test';
import { ac, cmd, snap, temiz } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
const bos = (p: any): Promise<unknown> => p.waitForFunction(() => !(window as any).apex.lab.busy, undefined, { timeout: 30_000 });

test('173E pens: yanlis capta uyarir, arayuzden degisir', async ({ page }) => {
  await ac(page, '#calistirma'); await cmd(page, { k: 'job', id: 'nipel' }); await page.click('[data-t="takim"]'); await page.fill('#pens-cap', '12'); await page.selectOption('#pens-kes', 'yuvarlak'); await page.click('#pens-tak');
  await expect.poll(async () => (await snap(page)).collet.d, { timeout: 15_000 }).toBe(12); await expect(page.locator('.form .not')).toContainText('çubuk girmez');
  const d = (await snap(page)).feeder.def; await page.fill('#pens-cap', String(d.d)); await page.selectOption('#pens-kes', d.kind); await page.click('#pens-tak');
  await expect.poll(async () => (await snap(page)).collet.d, { timeout: 15_000 }).toBe(d.d); await expect(page.locator('.form .not')).toHaveCount(0); temiz(page);
});
test('ER25 pens: sap capina gore secilir, acili kafada sorulmaz', async ({ page }) => {
  await ac(page, '#calistirma'); await cmd(page, { k: 'job', id: 'ornek' }); await page.click('[data-t="takim"]'); await page.click('[data-yuva="8"]'); if (await page.locator('#takim-sok').count()) await page.click('#takim-sok');
  await page.selectOption('#takim-sec', 'k5'); await expect(page.locator('#er-kutu')).toBeVisible(); await page.click('#takim-tak'); await expect(page.locator('#bildirim')).toContainText('ER25 pens seçin');
  await page.selectOption('#er-sec', '16'); await page.click('#takim-tak'); await page.waitForTimeout(400); expect((await snap(page)).slots[8] ?? null).toBeNull();
  await page.selectOption('#er-sec', '6'); await page.click('#takim-tak'); await expect.poll(async () => (await snap(page)).slots[8]).toBe('k5'); expect((await snap(page)).er[8]).toBe(6);
  await page.click('#takim-sok'); await page.selectOption('#takim-sec', 'aci45'); await expect(page.locator('#er-kutu')).toBeHidden(); await page.click('#takim-tak'); await expect.poll(async () => (await snap(page)).slots[8]).toBe('aci45'); temiz(page);
});
test('yedek raf: sokulen parca yedegiyle degisir, siparis rafi tamamlar', async ({ page }) => {
  await ac(page, '#sokum'); await page.click('[data-t="emir"]'); const id = await page.evaluate(() => (window as any).apex.lab.spares.left); expect(Object.values(id)).toEqual([5, 5, 5]);
  await page.click('[data-emir="canli"]'); for (let i = 0; i < 60 && await page.locator('#s1-adim').count(); i++) { await page.click('#s1-adim'); await bos(page); await page.waitForTimeout(30); }
  await page.click('#s1-yedekal'); await bos(page); expect(Object.values(await page.evaluate(() => (window as any).apex.lab.spares.left)).reduce((a: number, b: any) => a + b, 0)).toBe(14);
  await page.click('#s1-ters'); for (let i = 0; i < 60 && await page.locator('#s1-adim').count(); i++) { await page.click('#s1-adim'); await bos(page); await page.waitForTimeout(30); }
  expect(await page.evaluate(() => (window as any).apex.lab.asm.off.size)).toBe(0); await page.click('text=Emri kapat');
  await page.evaluate(() => { const a = (window as any).apex; a.shell.s1.tap(a.store.byId.get('yedek.kutu.mil') ?? a.store.byId.get('yedek.kutu.rulman')); }); await page.click('#s1-siparis');
  expect(Object.values(await page.evaluate(() => (window as any).apex.lab.spares.left))).toEqual([5, 5, 5]); temiz(page);
});
