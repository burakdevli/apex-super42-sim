import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { inspect } from '../../src/machining-csg/gauge.ts';
import { cycle, prepare } from './jobs.shared.ts';

describe('örnek programlar resme uyar', () => {
  for (const j of JOBS) it(j.name, () => {
    const m = prepare(j);
    for (let n = 1; n <= 2; n++) {
      cycle(m); for (let i = 0; i < 400; i++) m.tick(0.004);
      expect(m.alarms.map(a => `${a.code} ${a.text}`)).toEqual([]); expect(m.state).toBe('Ready'); expect(m.parts.length).toBe(n);
      const r = inspect(m.parts[n - 1].stock, j.feats); console.log(j.id, n, `${m.cyc.last.toFixed(1)} s`, r.map(x => `${x.f.id}=${x.v}${x.ok ? '' : ' !'}`).join(' '));
      expect(r.filter(x => !x.ok).map(x => `${x.f.name}: ${x.v}`)).toEqual([]);
    }
  }, 30_000);
});
