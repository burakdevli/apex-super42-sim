import { expect, it } from 'vitest';
import { JOB } from '../../src/cnc-core/programs.ts';
import { Machine } from '../../src/cnc-core/machine.ts';

it('ray kilidi: açıkken sürme gövdeyi kaydırır, yeni çubuk sıkışır; kapanınca eksen düzelir', () => {
  const j = JOB.get('ornek')!, m = new Machine(), run = (s: number, u: () => boolean = () => false): void => { for (let t = 0; t < s && !u(); t += 0.004) m.tick(0.004); }, cycle = (): void => { expect(m.start()).toBeNull(); run(300, () => m.state !== 'Busy'); run(2); };
  m.setupBar(j.shape, j.mat, j.boy, null); for (const [s, t] of Object.entries(j.tools)) { m.slots[+s] = null; m.mount(+s, t); } m.wcs[0].z = j.z; m.prog = j.prog;
  cycle(); expect(m.parts.length).toBe(1); m.act('kilit'); expect(m.feeder.phys).toMatchObject({ lock: false, dz: 0 });
  cycle(); expect(m.parts.length).toBe(2); expect(m.feeder.phys.dz).toBeLessThan(-0.3); // cubuk zaten borunun icinde: kayar ama sikismaz
  m.act('kilit'); expect(m.feeder.phys).toMatchObject({ lock: true, dz: 0 }); m.act('kilit');
  expect(m.act('yanacek')).toMatch(/fener milinin içinde/); m.feeder.clearBar(); expect(m.act('yanacek')).toBeNull(); run(3); expect(m.feeder.phys.slide).toBe(500); expect(m.start()).toMatch(/yana çekili/); expect(m.act('kilit')).toMatch(/yerine itin/); m.act('yanacek'); run(3); expect(m.feeder.phys.slide).toBe(0);
  cycle(); expect(m.diag?.id).toBe('hiza'); expect(m.feeder.phys.lock).toBe(false); // yeni cubuk 1 m surulurken govde kayar
}, 20_000);
