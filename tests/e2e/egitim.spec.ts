import { expect, test } from '@playwright/test';
import { LESSONS } from '../../src/academy-tr/lessons.ts';
import { ac, temiz } from './ortak.ts';
test('butun dersler acilir, tablolar tasmaz, sinav calisir, ilerleme saklanir', async ({ page }) => {
  await ac(page, '#egitim');
  for (const l of LESSONS) {
    await page.click(`[data-ders="${l.id}"]`); await expect(page.locator('#sag h2')).toHaveText(l.t); await expect(page).toHaveURL(new RegExp(`#egitim/${l.id}$`));
    const w = await page.evaluate(() => { const L = document.querySelector('#sag .liste')!; return [L.scrollWidth - L.clientWidth, document.querySelectorAll('#sag .metin h4, #sag .metin p').length]; }); expect(w[0], `${l.id} yatay tasma`).toBeLessThanOrEqual(0); expect(w[1]).toBeGreaterThan(1);
  }
  const l = LESSONS[0]; await page.click(`[data-ders="${l.id}"]`); for (const [i, q] of l.sinav!.entries()) await page.locator('.sinav fieldset').nth(i).locator('.sec').nth(q.d).click(); await expect(page.locator('.sonuc')).toContainText(`${l.sinav!.length} / ${l.sinav!.length}`); await page.click('#ders-okudum'); await expect(page.locator('#sol .say b')).toHaveText('1');
  await page.reload(); await page.waitForFunction(() => document.body.dataset.hazir); await expect(page.locator('#sol .say b')).toHaveText('1'); temiz(page);
});
