// Kona isi: teknik resim bolumunde hem kendi cizimimiz hem kaynak fotograf gorunur, buyuk pencere calisir.
import { expect, test } from '@playwright/test';
import { ac, cmd, temiz } from './ortak.ts';

for (const [ad, w, hh] of [['masaustu', 1440, 900], ['tablet', 1180, 820], ['dik tablet', 820, 1180]] as const) test(`kona teknik resmi: ${ad}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: hh }); await ac(page, '#calistirma'); await cmd(page, { k: 'job', id: 'kona' }); await page.evaluate(() => { const s = (window as any).apex.shell.s2; s.rtab = 'olcu'; s.draw(); document.body.dataset.yan = 'sag'; });
  await expect(page.locator('#resim-cizim svg')).toBeVisible(); const foto = page.locator('#resim-foto img'); await foto.scrollIntoViewIfNeeded(); await expect(foto).toBeVisible(); await expect.poll(() => foto.evaluate(e => (e as HTMLImageElement).naturalWidth)).toBe(1800);
  if (process.env.EKRAN) await page.screenshot({ path: `${process.env.EKRAN}/panel-${w}.png` });
  await page.locator('#resim-cizim').click(); await expect(page.locator('#resim-pencere .kutu')).toHaveCount(1); await page.getByRole('tab', { name: 'Yan yana' }).click(); await expect(page.locator('#resim-pencere .kutu')).toHaveCount(2);
  for (const k of ['cizim', 'foto']) { const b = (await page.locator(`#resim-pencere [data-r=${k}] > *`).boundingBox())!; expect(b.width).toBeGreaterThan(300); expect(b.x + b.width).toBeLessThanOrEqual(w); expect(b.y + b.height).toBeLessThanOrEqual(hh); }
  if (process.env.EKRAN) await page.screenshot({ path: `${process.env.EKRAN}/yan-${w}.png` });
  const once = (await page.locator('#resim-pencere [data-r=foto] > *').boundingBox())!.width; await page.locator('#resim-yakin').click(); expect((await page.locator('#resim-pencere [data-r=foto] > *').boundingBox())!.width).toBeGreaterThan(once * 1.2);
  await page.locator('#resim-kapat').click(); await expect(page.locator('#resim-pencere')).toHaveCount(0); await page.evaluate(() => { document.body.dataset.yan = 'sol'; }); const on = (await page.locator('[data-hiz="10"]').boundingBox())!; expect(on.x + on.width).toBeLessThanOrEqual(w); await page.locator('#v-kule2').click(); expect(await page.evaluate(() => (window as any).apex.shell.s2.xrayOn)).toBe(true); temiz(page);
});
