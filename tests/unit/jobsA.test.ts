// Ornek programlar Tip A yazimiyla da ayni olcuyu verir (Pr3201 = 2).
import { describe, expect, it } from 'vitest';
import { emit } from '../../src/cnc-core/dialect.ts';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { inspect } from '../../src/machining-csg/gauge.ts';
import { cycle, prepare } from './jobs.shared.ts';

describe('örnek programlar Tip A ile resme uyar', () => {
  for (const j of JOBS) it(j.name, () => {
    const m = prepare(j); m.gtype = 'A'; m.prog = emit(j.prog, 'A'); cycle(m); for (let i = 0; i < 400; i++) m.tick(0.004);
    expect(m.alarms.map(a => `${a.code} ${a.text}`)).toEqual([]); expect(m.parts.length).toBe(1); expect(inspect(m.parts[0].stock, j.feats).filter(x => !x.ok).map(x => `${x.f.name}: ${x.v}`)).toEqual([]);
  }, 30_000);
});
