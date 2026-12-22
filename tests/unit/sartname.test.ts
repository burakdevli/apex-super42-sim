// Fotograflardaki sartname isteklerinin (Y1, Y2, Y4, Y10) gercekten calistigini denetler.
import { expect, test } from 'vitest';
import { Machine } from '../../src/cnc-core/machine.ts';
import { JOB } from '../../src/cnc-core/programs.ts';
import { colletBad } from '../../src/fault-engine/feeder.ts';
import { Stock } from '../../src/machining-csg/stock.ts';
import { TOOL } from '../../src/spec/tools.ts';
import { cycle, prepare } from './jobs.shared.ts';

const run = (m: Machine, s: number, until: () => boolean = () => false): void => { for (let t = 0; t < s && !until(); t += 0.004) m.tick(0.004); };

test('Y1: 173E pens cubuga uymazsa cubuk girmez ya da tutulmaz', () => {
  const y = (d: number) => ({ kind: 'yuvarlak' as const, d }), a = (d: number) => ({ kind: 'altikose' as const, d });
  expect(colletBad(y(18), y(18))).toBeNull(); expect(colletBad(y(17.6), y(18))).toBeNull(); expect(colletBad(y(20), y(18))).toBe('dar'); expect(colletBad(y(16), y(18))).toBe('gevsek'); expect(colletBad(a(22), a(22))).toBeNull(); expect(colletBad(a(22), y(26))).toBe('gevsek'); expect(colletBad(a(22), y(22))).toBe('dar');
});
test('Y1: buyuk pens cevrimi kesmeden durdurur, dogru pensle parca olculu cikar', () => {
  const j = JOB.get('pim')!, m = prepare(j); expect(m.setCollet({ kind: 'yuvarlak', d: 24 })).toBeNull(); expect(m.start()).toBeNull(); run(m, 60, () => !!m.diag);
  expect(m.diag?.id).toBe('pensolcu'); expect(m.diag!.sensors.some(s => s.name.includes('strok') && !s.ok)).toBe(true); expect(m.sp.rpm).toBeLessThan(1);
  m.press_('reset', true); m.press_('reset', false); run(m, 1); expect(m.setCollet(j.shape)).toMatch(/Çubuk pensin içinde/);
  const f = m.feeder; f.press('manual', true); f.press('manual', false); m.mode = 'JOG'; m.press_('clamp', true); m.press_('clamp', false); run(m, 1); f.press('geri', true); run(m, 20, () => m.stepDone('geri')); f.press('geri', false);
  expect(m.setCollet(j.shape)).toBeNull(); f.press('auto', true); f.press('auto', false); m.mode = 'AUTO'; run(m, 1); cycle(m); run(m, 2); expect(m.alarms).toEqual([]); expect(m.parts.length).toBe(1);
});
test('Y2: ER25 pens sapa uymazsa takim takilmaz', () => {
  const m = new Machine(); expect(m.mount(5, null)).toBeNull(); expect(m.mount(5, 'fr10r2', 9)).toMatch(/girmez/); expect(m.mount(5, 'fr10r2', 12)).toMatch(/gevşek/); expect(m.slots[5]).toBeNull(); expect(m.mount(5, 'fr10r2', 10)).toBeNull(); expect(m.er[5]).toBe(10);
  m.mount(6, null); expect(m.mount(6, 'm42', 5)).toMatch(/Ø6/); expect(m.mount(6, 'm42', 6)).toBeNull(); // sap 6 mm, kesici cap 4,2 mm
  m.mount(8, null); expect(m.mount(8, 'm42', 12)).toMatch(/gevşek/); expect([m.slots[6], m.er[6], m.slots[8]]).toEqual(['m42', 6, null]); // reddedilen takma eski yuvayi bozmaz
});
test('Y10: 45° matkap stoktan egik hacim kaldirir, on deliksiz kilavuz girmez', () => {
  const k = new Stock({ kind: 'yuvarlak', d: 18 }, 60), t = TOOL.get('aci45')!; expect(k.angled(TOOL.get('aci45k')!, 7, 16, 0)).toBe(-1);
  let v = 0; for (let i = 0; i <= 120; i++) { const h = 11 - i * 0.05; v += k.angled(t, h, 14 + (9 - h), 0); }
  expect(k.angs.length).toBe(1); expect(k.angs[0].s).toBeCloseTo(14, 1); expect(k.angs[0].depth).toBeCloseTo((9 - 5) * Math.SQRT2, 1);
  expect(k.rad(15, 0)).toBeLessThan(8.6); expect(k.rad(15, Math.PI)).toBe(9); expect(v).toBeGreaterThan(40); expect(v).toBeLessThan(Math.PI * 6.25 * 5.66 * 1.05); // silindir hacmini asamaz
});
test('Y10: yanlis ilerlemede egik kilavuz kirilir', () => {
  const j = JOB.get('gres')!, m = prepare(j); m.prog = j.prog.replace('F400. (F = S X HATVE)', 'F250.'); m.start(); run(m, 400, () => m.state !== 'Busy'); expect(m.alarms.map(a => a.text).join()).toMatch(/devir × hatve/);
});
