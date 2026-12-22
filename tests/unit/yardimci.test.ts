import { expect, it } from 'vitest';
import { Machine } from '../../src/cnc-core/machine.ts';
import { io } from '../../src/cnc-core/hmi.ts';

const run = (m: Machine, s: number, u: () => boolean = () => false): void => { for (let t = 0; t < s && !u(); t += 0.02) m.tick(0.02); };
const kod = (m: Machine): string[] => m.alarms.map(a => a.code);

it('pano kliması: kapalıyken pano ısınır ve MLC-131 gelir; soğumadan RESET alarmı geri getirir', () => {
  const m = new Machine(); run(m, 600); expect(m.cabTemp).toBeLessThan(35); expect(kod(m)).toEqual([]);
  m.act('klima', 0); run(m, 900, () => m.alarms.length > 0); expect(kod(m)).toEqual(['MLC-131']); expect(m.cabTemp).toBeGreaterThan(50); expect(io(m).find(r => r[0] === 'X0.7')![2]).toBe(false);
  m.reset(); run(m, 0.1); expect(kod(m)).toEqual(['MLC-131']);
  m.act('klima', 1); run(m, 120, () => m.cabTemp < 45); expect(m.cabTemp).toBeLessThan(45); m.reset(); run(m, 1); expect(kod(m)).toEqual([]); expect(m.state).toBe('Ready');
});
it('bor yağı ve kızak yağı azalınca alarm verir, doldurunca silinir', () => {
  const m = new Machine(); m.tg.coolant = true; const b = m.coolantLvl; run(m, 60); expect(m.coolantLvl).toBeLessThan(b); m.tg.coolant = false;
  m.act('bordoldur', 10); m.act('yagdoldur', 5); run(m, 0.1); expect(kod(m).sort()).toEqual(['MLC-132', 'MLC-133']);
  m.act('bordoldur'); m.act('yagdoldur'); m.reset(); run(m, 1); expect(kod(m)).toEqual([]);
});
