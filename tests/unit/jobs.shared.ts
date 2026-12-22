import { expect } from 'vitest';
import { Machine } from '../../src/cnc-core/machine.ts';
import type { Job } from '../../src/cnc-core/programs.ts';

export const prepare = (j: Job): Machine => {
  const m = new Machine(); m.setupBar(j.shape, j.mat, j.boy, null);
  for (const [s, t] of Object.entries(j.tools)) { m.slots[+s] = null; expect(m.mount(+s, t)).toBeNull(); }
  m.wcs[0].z = j.z; m.prog = j.prog; m.progName = j.o; m.mode = 'AUTO'; return m;
};
export const cycle = (m: Machine, max = 600): void => { expect(m.start()).toBeNull(); for (let t = 0; t < max && m.state === 'Busy'; t += 0.004) m.tick(0.004); };
