import { expect, test, type Page } from '@playwright/test';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { TASK_IDS, taskOf } from '../../src/academy-tr/tasks.ts';
import { ac, cmd, snap, temiz } from './ortak.ts';
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Rehberi kullanicinin yolundan bitirir: Anladim, Benim yerime yap, kurtarma tusu. */
const bitir = async (p: Page, id: string, sn = 80): Promise<string | null> => {
  await p.evaluate(k => { const a = (window as any).apex; a.shell.guide.startId(k); }, id); await p.waitForFunction(() => (window as any).apex.shell.guide.ready, undefined, { timeout: 8000 }); const t0 = Date.now(); let last = -1, hizli = false, at = 0;
  while (Date.now() - t0 < sn * 1000) {
    const g = await p.evaluate(() => { const a = (window as any).apex, q = a.shell.guide; return { on: !!q.task, i: q.i, t: q.task?.steps[q.i]?.t ?? '' }; }); if (!g.on) return null;
    if (g.i !== last) { last = g.i; at = Date.now(); } const s = await snap(p); if (!hizli && s.state === 'Busy' && !s.tg.sbk) { hizli = true; await cmd(p, { k: 'speed', v: 10 }); }
    for (const q of ['#rehber-tamam', '#kurtar', '#s1-adim', '#s1-ters', '#rehber-yap']) { const l = p.locator(q); if (await l.count() && await l.first().isVisible()) { await l.first().click({ timeout: 1500 }).catch(() => {}); break; } }
    await p.waitForTimeout(Date.now() - at > 1500 ? 700 : 350);
  }
  const s = await snap(p); return `${id}: adim ${last + 1} bitmedi | ${await p.evaluate(() => (window as any).apex.shell.guide.task?.steps[(window as any).apex.shell.guide.i]?.t)} | ${s.state} ${s.mode} ${JSON.stringify(s.alarms.map((a: any) => a.code))} T${s.ch[0].tool}/${s.ch[1].tool} not:${s.note}`;
};
for (const j of JOBS) test(`rehberli is: ${j.id}`, async ({ page }) => { test.setTimeout(170_000); await ac(page, '#calistirma'); expect(await bitir(page, `is-${j.id}`, 140)).toBeNull(); const r = await page.evaluate(() => (window as any).apex.shell.s2.parcalar[0]); expect(r.r.filter((q: any) => !q.ok)).toEqual([]); temiz(page); });
const P = TASK_IDS.filter(i => taskOf(i)!.sec === 2 && !i.startsWith('ariza-')), F = TASK_IDS.filter(i => i.startsWith('ariza-'));
for (const i of P) test(`pano gorevi: ${i}`, async ({ page }) => { await ac(page, '#calistirma'); expect(await bitir(page, i)).toBeNull(); temiz(page); });
for (const i of F) test(`ariza gorevi: ${i}`, async ({ page }) => { await ac(page, '#calistirma'); expect(await bitir(page, i)).toBeNull(); temiz(page); });
