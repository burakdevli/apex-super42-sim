// Finis tornalanan yuzey programlanan captadir: ucun iki zaman adimi arasindaki yolu da keser.
import { expect, test } from 'vitest';
import { JOB } from '../../src/cnc-core/programs.ts';
import { prepare } from './jobs.shared.ts';

for (const [id, r] of [['ornek', 8.7], ['gres', 9]] as const) test(`${id}: finis yuzeyi basamaksiz`, () => {
  const m = prepare(JOB.get(id)!); expect(m.start()).toBeNull();
  for (let t = 0; t < 400 && m.state === 'Busy' && m.ch[0].tool !== 4; t += 0.004) m.tick(0.004);
  const k = m.stock!, s0 = Math.round(k.front() / 0.05); let en = 0;
  // On yuzden 5,0-5,5 mm: iki parcada da duz finis bolgesi
  for (let i = 100; i <= 110; i++) en = Math.max(en, Math.abs(k.r[s0 + i] - r));
  expect(en).toBeLessThan(0.002);
}, 60000);
