// G kodu tipi (Pr3201): arayuzden ve 22TB'den degisir, program paneli gosterdigi metni yeniler.
import { expect, test } from '@playwright/test';
import { ac, cmd, snap, temiz } from './ortak.ts';

test('Pr3201: Program sekmesi secicisi ornekleri cevirir, 22TB satiri ayni degeri degistirir', async ({ page }) => {
  await ac(page, '#calistirma'); await cmd(page, { k: 'job', id: 'pim' }); await page.click('[data-t="prog"]'); const kod = page.locator('.kodlar');
  await cmd(page, { k: 'job', id: 'saplama' }); await expect(kod).toContainText('O3000'); await cmd(page, { k: 'job', id: 'pim' }); // panel acikken is degisince yenilenir
  await expect(kod).toContainText('G73 P10 Q20'); await expect(kod).toContainText('G71 G40 G97 G95 G80');
  await page.selectOption('#gtip-sec', 'A'); await expect(page.locator('#bildirim')).toContainText('Pr3201 = 2'); await expect(kod).toContainText('G71 P10 Q20'); await expect(kod).toContainText('G21 G40 G97 G99 G80'); expect((await snap(page)).gtype).toBe('A');
  await page.click('[data-t="is"]'); await expect(page.locator('[data-is="pim"]')).toContainText('G71 kaba'); await cmd(page, { k: 'gtip', v: 'C' }); await expect(kod).toContainText('G73 P10 Q20'); await expect(page.locator('[data-is="pim"]')).toContainText('G73 kaba');
  // 22TB: Maintain, devam, Login; sonra Sys. Setting son satir
  const tus = async (id: string): Promise<void> => { await cmd(page, { k: 'key', id, on: true }); await cmd(page, { k: 'key', id, on: false }); };
  for (let i = 0; i < 4; i++) await tus('sk_geri'); await tus('sk_F5'); await tus('sk_ileri'); await tus('sk_F1'); for (const k of '2222') await tus(`k_${k}`); await tus('enter'); await tus('sk_F5'); for (let i = 0; i < 6; i++) await tus('down'); await tus('enter');
  await expect.poll(async () => (await snap(page)).gtype, { timeout: 10_000 }).toBe('A'); await expect(kod).toContainText('G71 P10 Q20'); temiz(page);
});
test('Tip A ile kademeli pim islenir', async ({ page }) => {
  await ac(page, '#calistirma'); await cmd(page, { k: 'gtip', v: 'A' }); await cmd(page, { k: 'job', id: 'pim' }); await cmd(page, { k: 'speed', v: 4 }); await cmd(page, { k: 'key', id: 'start', on: true });
  await expect.poll(async () => { const s = await snap(page); return s.alarms.length ? s.alarms[0].code : s.partNo.made; }, { timeout: 80_000, intervals: [1000] }).toBe(1); await page.click('[data-t="olcu"]'); await expect(page.locator('#sag .sonuc').first()).toContainText('4 / 4'); temiz(page);
});
