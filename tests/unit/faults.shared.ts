import { describe, expect, it } from 'vitest';
import type { FixId } from '../../src/fault-engine/feeder.ts';
import type { FAULTS } from '../../src/fault-engine/feeder.ts';
import { Machine } from '../../src/cnc-core/machine.ts';
import { JOB } from '../../src/cnc-core/programs.ts';
import { inspect } from '../../src/machining-csg/gauge.ts';

const run = (m: Machine, s: number, until: () => boolean = () => false): void => { for (let t = 0; t < s && !until(); t += 0.004) m.tick(0.004); };
/** Kurtarma adimini gercek kumandalarla yapar. */
const fix = (m: Machine, id: FixId): void => {
  const f = m.feeder, tap = (k: string): void => { expect(m.press_(k, true)).toBeNull(); m.press_(k, false); };
  if (id === 'reset') { m.press_('reset', true); run(m, 1.5); } else if (id === 'manual' || id === 'auto') { f.press(id, true); f.press(id, false); }
  else if (id === 'geri') { f.press('geri', true); run(m, 20, () => m.stepDone('geri')); f.press('geri', false); }
  else if (id === 'pensac') { m.mode = 'JOG'; tap('clamp'); run(m, 1); m.mode = 'AUTO'; } else if (id === 'geriCek') { m.path = 1; m.press_('thout', true); run(m, 1); m.press_('thout', false); m.path = 2; m.press_('thout', true); run(m, 1); m.press_('thout', false); m.path = 1; }
  else expect(m.act(id)).toBeNull();
  run(m, 0.2);
};

export const faultSuite = (list: typeof FAULTS): unknown => describe('arıza: neden, teşhis, kurtarma', () => {
  for (const F of list) it(F.t, () => {
    const j = JOB.get('ornek')!, m = new Machine(); m.setupBar(j.shape, j.mat, j.boy, null); for (const [s, t] of Object.entries(j.tools)) { m.slots[+s] = null; m.mount(+s, t); }
    m.wcs[0].z = j.z; m.prog = j.prog; m.inject(F.id); expect(m.alarms).toEqual([]);
    for (let n = 0; n < 2 && !m.diag; n++) { expect(m.start()).toBeNull(); run(m, 200, () => m.state !== 'Busy'); }
    expect(m.diag?.id).toBe(F.id); const d = m.diag!; expect(d.contacts.length).toBeGreaterThan(0); expect(d.sensors.some(s => !s.ok)).toBe(true); expect(m.alarms.some(a => a.code === d.code)).toBe(true);
    for (let i = 0; i < d.steps.length; i++) { if (m.dstep <= i) fix(m, d.steps[i].id); expect(m.dstep, `${i}: ${d.steps[i].t}`).toBeGreaterThan(i); }
    const n0 = m.parts.length; expect(m.start()).toBeNull(); run(m, 300, () => m.state !== 'Busy'); run(m, 2);
    expect(m.alarms.map(a => a.text)).toEqual([]); expect(m.parts.length).toBe(n0 + 1);
    expect(inspect(m.parts[n0].stock, j.feats).filter(x => !x.ok).map(x => `${x.f.name}: ${x.v}`)).toEqual([]);
  }, 20_000);
});
