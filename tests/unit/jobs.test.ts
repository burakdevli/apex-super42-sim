import { describe, expect, it } from 'vitest';
import { Machine } from '../../src/cnc-core/machine.ts';
import { JOBS, type Job } from '../../src/cnc-core/programs.ts';
import { inspect } from '../../src/machining-csg/gauge.ts';

export const prepare = (j: Job): Machine => {
  const m = new Machine(); m.setupBar(j.shape, j.mat, j.boy, null);
  for (const [s, t] of Object.entries(j.tools)) { m.slots[+s] = null; expect(m.mount(+s, t)).toBeNull(); }
  m.wcs[0].z = j.z; m.prog = j.prog; m.progName = j.o; m.mode = 'AUTO'; return m;
};
export const cycle = (m: Machine, max = 600): void => { expect(m.start()).toBeNull(); for (let t = 0; t < max && m.state === 'Busy'; t += 0.004) m.tick(0.004); };

describe('örnek programlar resme uyar', () => {
  for (const j of JOBS) it(j.name, () => {
    const m = prepare(j);
    for (let n = 1; n <= 2; n++) {
      cycle(m); for (let i = 0; i < 400; i++) m.tick(0.004);
      expect(m.alarms.map(a => `${a.code} ${a.text}`)).toEqual([]); expect(m.state).toBe('Ready'); expect(m.parts.length).toBe(n);
      const r = inspect(m.parts[n - 1].stock, j.feats); console.log(j.id, n, `${m.cyc.last.toFixed(1)} s`, r.map(x => `${x.f.id}=${x.v}${x.ok ? '' : ' !'}`).join(' '));
      expect(r.filter(x => !x.ok).map(x => `${x.f.name}: ${x.v}`)).toEqual([]);
    }
  });
});
