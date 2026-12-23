import { expect, test } from '@playwright/test';
import { CTLS, ctlPos } from '../../src/spec/panel.ts';
import { ac, git, log, snap, temiz } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
const L = CTLS.filter(c => c.id !== 'poff' && c.id !== 'cover');

test('acilis: 3B sahne dogrudan gelir, uc bolum acilir', async ({ page }) => {
  await ac(page); await expect(page.locator('#gl')).toBeVisible(); expect(await page.evaluate(() => (window as any).apex.stage.renderer.getContext().isContextLost())).toBe(false);
  for (const [n, h] of [[2, '#calistirma'], [3, '#egitim'], [1, '#sokum']] as const) { await page.click(`#bolum-${n}`); await expect(page).toHaveURL(new RegExp(h)); }
  temiz(page);
});
test('2B pano: her kontrol tiklaninca kendi komutunu gonderir', async ({ page }) => {
  await ac(page, '#calistirma'); await page.waitForSelector('#pano-tb'); await page.waitForTimeout(400);
  const bad: string[] = [];
  for (const c of L) {
    const b = (await page.locator(`#pano-${c.unit}`).boundingBox())!, [w, h] = c.unit === 'tb' ? [400, 218] : [400, 212]; await log(page);
    await page.mouse.click(b.x + ((c.u + (c.kind === 'cark' ? 18 : 0.5)) / w) * b.width, b.y + (c.v / h) * b.height); const g = await log(page); if (c.kind !== 'cark' && !g.includes(c.id)) bad.push(`${c.id} -> ${g}`);
  }
  expect(bad).toEqual([]); const b = (await page.locator('#pano-op').boundingBox())!, w = CTLS.find(c => c.kind === 'cark')!; await log(page); await page.mouse.move(b.x + (w.u / 400) * b.width, b.y + (w.v / 212) * b.height); await page.mouse.wheel(0, -100); await page.waitForTimeout(100); expect(await log(page)).toContain('wheel'); temiz(page);
});
test('3B pano: her tus sahnede basilabilir', async ({ page }) => {
  await ac(page, '#calistirma'); const bad: string[] = [];
  for (const u of ['tb', 'op'] as const) {
    await page.evaluate(k => (window as any).apex.stage.go({ p: [0.43, k === 'tb' ? 1.45 : 1.23, 1.85], t: [0.43, k === 'tb' ? 1.45 : 1.23, 1.06] }, 0), u); await page.waitForTimeout(500);
    for (const c of L.filter(q => q.unit === u)) {
      const at = await page.evaluate(q => { const a = (window as any).apex, v = a.app.rcv(q).multiplyScalar(0.001).project(a.stage.camera), r = a.stage.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (0.5 - v.y * 0.5) * r.height]; }, ctlPos(c));
      await log(page); if (c.kind === 'cark') { await page.mouse.move(at[0], at[1]); await page.mouse.wheel(0, -100); await page.waitForTimeout(60); } else await page.mouse.click(at[0], at[1]); if (c.id === 'hold') { expect(await log(page)).toContain('cover'); await page.waitForTimeout(700); await page.mouse.click(at[0], at[1]); } const g = await log(page); if (!g.includes(c.id)) bad.push(`${c.id} -> ${g}`);
    }
  }
  expect(bad).toEqual([]); temiz(page);
});
test('besleyici kumandasi ve regulatorler 3B ve 2B calisir', async ({ page }) => {
  await ac(page, '#calistirma'); await page.evaluate(() => (window as any).apex.shell.s2.setTab('besleyici'));
  for (const id of ['manual', 'yukari', 'geri', 'ileri', 'asagi', 'auto']) { await log(page); await page.click(`#pk-${id}`); expect(await log(page), id).toContain(`p.${id}`); }
  for (const id of ['f-estop', 'f-estop', 'f-salter', 'f-salter']) { const a = (await snap(page)).feeder; await page.click(`#${id}`); await page.waitForTimeout(250); const b = (await snap(page)).feeder; expect(id === 'f-estop' ? a.estop !== b.estop : a.power !== b.power, id).toBe(true); }
  await page.click('#pk-manual'); await page.click('#f-kapak'); await page.waitForTimeout(300); expect((await snap(page)).feeder.lid).toBe(true); await page.click('#f-kapak');
  const s0 = await snap(page); await page.locator('button[title="Pens artır"]').click(); await page.waitForTimeout(250); expect((await snap(page)).setPress).toBe(s0.setPress + 2);
  // 3B kumanda
  await page.evaluate(() => { const a = (window as any).apex, p = a.store.byId.get('p.manual'), b = a.store.bounds([p]), c = b.getCenter(b.min.clone()).multiplyScalar(0.001), f = p.def.dir ?? [0, 0, 1]; a.stage.go({ p: [c.x + f[0] * 0.5, c.y + f[1] * 0.5, c.z + f[2] * 0.5], t: [c.x, c.y, c.z] }, 0); }); await page.waitForTimeout(500); const bad: string[] = [];
  for (const id of ['manual', 'yukari', 'geri', 'ileri', 'asagi', 'auto']) { const at = await page.evaluate(k => { const a = (window as any).apex, p = a.store.byId.get(`p.${k}`), b = a.store.bounds([p]), v = b.getCenter(b.min.clone()).multiplyScalar(0.001).project(a.stage.camera), r = a.stage.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (0.5 - v.y * 0.5) * r.height]; }, id); await log(page); await page.mouse.click(at[0], at[1]); const g = await log(page); if (!g.includes(`p.${id}`)) bad.push(`${id} -> ${g}`); }
  expect(bad).toEqual([]); temiz(page); void git;
});
test('makine ustundeki 3B kumandalar durumu gercekten degistirir', async ({ page }) => {
  await ac(page, '#calistirma'); const bad: string[] = [];
  // [parca, durum, bakis yonu, once ayarla]
  const K: [string, string, [number, number, number]][] = [['f.estop', 's.feeder.estop', [0, 1, 0.6]], ['f.salter', 's.feeder.power', [0, 0, 1]], ['f.kilit', 's.feeder.phys.lock', [-0.4, 0.8, 1]], ['f.kapak', 's.feeder.lid', [0, 0.4, 1]], ['pk.rocker', 's.tg.belt', [0, 0.5, 1]], ['tk.kutu.s', 's.tg.chip', [0, 1, 0.4]], ['tk.kutu.e', 's.tg.chip', [0, 1, 0.4]], ['kapi', 's.doorCmd', [0, 0.1, 1]]];
  const oku = (e: string): Promise<unknown> => page.evaluate(x => x.split('.').slice(1).reduce((a: any, k) => a[k], (window as any).apex.sim.s), e);
  for (const [id, st, d] of K) {
    const at = await page.evaluate(async ([k, f]) => { const a = (window as any).apex, p = a.store.parts.find((q: any) => q.def.id === k) ?? a.store.parts.find((q: any) => q.def.id.startsWith(k)), b = a.store.bounds([p]), c = b.getCenter(b.min.clone()).multiplyScalar(0.001), n = Math.max(0.35, p.r * 0.0035), D = f as number[], L = Math.hypot(...D); a.stage.go({ p: [c.x + D[0] / L * n, c.y + D[1] / L * n, c.z + D[2] / L * n], t: [c.x, c.y, c.z] }, 0); await new Promise(r => setTimeout(r, 500)); const r = a.stage.renderer.domElement.getBoundingClientRect(); for (const [x, y] of [[0, 0], [0, 0.03], [0, -0.03], [0.03, 0], [-0.03, 0], [0.08, 0], [-0.08, 0], [0, 0.1], [0, -0.1], [0.15, 0.15], [-0.15, 0.15]]) { const X = r.left + r.width * (0.5 + x), Y = r.top + r.height * (0.5 + y), h = a.app.pick(X, Y); if (h && (h.part === p || (k === 'kapi' && h.part.node.def.id === 'kapi'))) return [X, Y]; } return null; }, [id, d] as const);
    if (!at) { bad.push(`${id}: gorunmuyor`); continue; } const a = await oku(st); await page.mouse.click(at[0], at[1]); await page.waitForTimeout(450); const b = await oku(st); if (JSON.stringify(a) === JSON.stringify(b)) bad.push(`${id}: ${st} degismedi (${a})`); if (id === 'f.estop' || id === 'f.salter') { await page.mouse.click(at[0], at[1]); await page.waitForTimeout(300); }
  }
  expect(bad).toEqual([]); temiz(page);
});

test('dis hava gostergesinin ibresi hava ayarini izler, valf hatti ayarinda durur', async ({ page }) => {
  await ac(page, '#calistirma');
  const aci = (): Promise<number> => page.evaluate(() => (window as any).apex.store.nodes.get('n.hava').v * 180 / Math.PI);
  const cek = async (v: number): Promise<void> => { await page.evaluate(q => (window as any).apex.sim.cmd({ k: 'air', v: q }), v); };
  await cek(6); await expect.poll(aci).toBeCloseTo((4.8 - 5) * 27, 1);
  await cek(3); await expect.poll(aci).toBeCloseTo((3 - 5) * 27, 1);
  await cek(0); await expect.poll(aci).toBeCloseTo(-135, 1);
  await cek(6); await expect.poll(aci).toBeCloseTo((4.8 - 5) * 27, 1);
  temiz(page);
});
