import { expect, test } from 'vitest';
import { LESSONS, MODULES } from '../../src/academy-tr/lessons.ts';
import { TASK_IDS, taskOf } from '../../src/academy-tr/tasks.ts';
import { CTL } from '../../src/spec/panel.ts';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { Machine } from '../../src/cnc-core/machine.ts';
import { cycle, prepare } from './jobs.shared.ts';

test('dersler: kimlikler tekil, moduller dolu, gorev ve sinavlar gecerli', () => {
  expect(new Set(LESSONS.map(l => l.id)).size).toBe(LESSONS.length);
  for (const m of MODULES) expect(LESSONS.some(l => l.m === m.id), m.id).toBe(true);
  for (const l of LESSONS) {
    expect(MODULES.some(m => m.id === l.m), l.id).toBe(true); expect(l.html.length, l.id).toBeGreaterThan(800);
    for (const g of l.gorev ?? []) expect(taskOf(g), `${l.id}: ${g}`).not.toBeNull();
    for (const q of l.sinav ?? []) { expect(q.c[q.d], `${l.id}: ${q.s}`).toBeDefined(); expect(new Set(q.c).size).toBe(q.c.length); expect(q.n.length).toBeGreaterThan(10); }
  }
});
test('her gorev en az bir derste geciyor ve ipucu verdigi kontrol panoda var', () => {
  const used = new Set(LESSONS.flatMap(l => l.gorev ?? [])), all = [...TASK_IDS, ...JOBS.map(j => `is-${j.id}`)];
  expect(all.filter(id => !used.has(id))).toEqual([]);
  for (const id of all) for (const s of taskOf(id)!.steps) { if (s.hint) expect(CTL.has(s.hint), `${id}: ${s.hint}`).toBe(true); for (const t of s.tap?.split(',') ?? []) if (t !== 'sbkstart') expect(CTL.has(t), `${id}: ${t}`).toBe(true); }
});
test('ders metinleri simulatorle ayni kodu, basinci ve siniri yazar', () => {
  const M = new Set([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 19, 20, 30, 33, 34, 60, 63, 64, 65, 80, 81, 98, 99]);
  for (const l of LESSONS) for (const [, kod] of l.html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)) for (const [, n] of kod.matchAll(/(?<![A-Z])M(\d{2})(?![\d.]| ?×)/g)) expect(M.has(+n), `${l.id}: M${n}`).toBe(true);
  const h = (id: string): string => LESSONS.find(l => l.id === id)!.html, m = new Machine();
  expect(h('akiskan')).toContain(`<td>${m.setSys} bar</td>`); expect(m.press).toBeLessThanOrEqual(m.sysPress);
  expect(h('periyodik')).toMatch(/Her hafta<\/td><td>[^<]*pano kliması filtresi/); expect(h('guvenlik')).toMatch(/Y1[^.]*X2/);
});
test('M01 durusunda mil doner; STOP sonrasi kapi acilir, Cycle Start sonraki takimda mili calistirir', () => {
  const m = prepare(JOBS.find(j => j.id === 'pim')!); m.tg.optstop = true; cycle(m); expect(m.state).toBe('B-Stop'); expect(m.sp.rpm).toBeGreaterThan(5); expect(m.setDoor(true)).not.toBeNull();
  const bekle = (s: number, u: () => boolean): void => { for (let t = 0; t < s && !u(); t += 0.004) m.tick(0.004); };
  expect(m.press_('spstop', true)).toBeNull(); bekle(10, () => m.sp.rpm < 1); expect(m.setDoor(true)).toBeNull(); bekle(5, () => m.door > 0.95); expect(m.start()).not.toBeNull();
  expect(m.setDoor(false)).toBeNull(); bekle(5, () => m.door < 0.01); expect(m.start()).toBeNull(); bekle(20, () => m.sp.rpm > 500); expect(m.sp.rpm).toBeGreaterThan(500); expect(m.alarms).toEqual([]);
});
