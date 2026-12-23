// Cizim fotografindaki kona: islenen profil ile resim olculerinden kurulan profil ayni mi, takim govdesi delige sigiyor mu.
import { describe, expect, it } from 'vitest';
import { JOB } from '../../src/cnc-core/programs.ts';
import { DS } from '../../src/machining-csg/stock.ts';
import { cycle, prepare } from './jobs.shared.ts';

const j = JOB.get('kona')!;
/** Profil cizgisine en kisa uzaklik (yaricap, s duzleminde). */
const uzak = (P: [number, number][], s: number, r: number): number => { let m = 1e9; for (let i = 1; i < P.length; i++) { const [a, d] = P[i - 1], [b, e] = P[i], u = b - a, v = (e - d) / 2, L = u * u + v * v, t = L ? Math.max(0, Math.min(1, ((s - a) * u + (r - d / 2) * v) / L)) : 0; m = Math.min(m, Math.hypot(s - a - t * u, r - d / 2 - t * v)); } return m; };

const hacim = (P: [number, number][]): number => P.slice(1).reduce((t, [b, e], i) => { const [a, d] = P[i]; return t + (Math.PI * (b - a) * (d * d + d * e + e * e)) / 12; }, 0);

describe('kona', () => {
  it('işlenen iç ve dış profil resimden 0,03 mm’den fazla ayrılmaz', () => {
    const m = prepare(j); cycle(m); for (let i = 0; i < 400; i++) m.tick(0.004); expect(m.alarms.map(a => a.text)).toEqual([]); const k = m.parts[0].stock, f = Math.round(k.front() / DS); let d = 0, b = 0, V = 0;
    for (let i = 0; i < 14 / DS; i++) { const s = i * DS, r = k.r[i + f], q = k.b[i + f]; d = Math.max(d, uzak(j.out, s, r)); b = Math.max(b, uzak(j.bore, s, q)); V += Math.PI * (r * r - q * q) * DS; }
    console.log('kona', `${m.cyc.last.toFixed(1)} s`, `dış sapma ${d.toFixed(4)}`, `iç sapma ${b.toFixed(4)}`, `hacim ${V.toFixed(0)}`); expect(d).toBeLessThan(0.03); expect(b).toBeLessThan(0.03); expect(Math.abs(V - (hacim(j.out) - hacim(j.bore))) / V).toBeLessThan(0.01);
  }, 30_000);
  it('iç kanal kateri dar delikte derin dalarsa gövdesi çarpar', () => {
    const m = prepare(j); m.prog = j.prog.replace('G01 X17.8 F0.05', 'G01 X19.4 F0.05'); cycle(m); expect(m.alarms.map(a => a.text).join()).toContain('gövdesi delik ağzına değdi');
  }, 30_000);
});
