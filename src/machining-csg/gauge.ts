// Boyutsal dogrulama: parca olculerini teknik resimle karsilastirir.
import { DS, NT, DM, type Stock } from './stock.ts';

export interface Feature { id: string; name: string; nom: number; lo: number; hi: number; kind: 'cap' | 'delik' | 'boy' | 'duzluk' | 'kanal' | 'dis' | 'adet' | 'egik' | 'egikdis' | 'tepe' | 'yer' | 'kesisim' | 'gen' | 'aci' | 'tirtil' | 'tirtildip' | 'tirtiladim'; /** Parca on yuzunden (Z0) olcu yeri. */ s: number; s2?: number; tool: string; note?: string; /** Ic yuzeyde olc. */ ic?: boolean; /** yer, kesisim, gen: konumun okundugu cap. */ at?: number; /** kesisim: konum arka alindan verilir. */ arka?: boolean; /** aci: eksene dik duzlemden olculur. */ dik?: boolean }
export interface Reading { f: Feature; v: number; ok: boolean }

const med = (a: number[]): number => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] ?? 0; };
/** [s0, s1] araliginda karsilikli duzluklerin en kucuk mesafesi. */
export const flats = (k: Stock, s0: number, s1: number): number => {
  let best = 1e9;
  for (let q = Math.floor(s0 / DM); q <= Math.floor(s1 / DM); q++) { const m = k.mill.get(q); if (!m) continue; const R = k.r[Math.min(k.n - 1, Math.round(((q + 0.5) * DM) / DS))]; for (let t = 0; t < NT / 2; t++) { const a = Math.min(R, m[t]), b = Math.min(R, m[t + NT / 2]); if (a > 0 && b > 0 && a + b < best) best = a + b; } }
  return best > 1e8 ? 0 : best;
};
/** Tirtil disleri: [s0, s1] icinde komsularindan derin olan tepeler; [konum, cap]. */
export const disler = (b: Float32Array, i0: number, i1: number): [number, number][] => {
  const o: [number, number][] = []; let q = -1; const taban = Math.min(...b.subarray(i0, i1 + 1)) + 0.05;
  for (let i = i0; i <= i1 + 1; i++) { if (i <= i1 && b[i] > taban) { if (q < 0 || b[i] > b[q]) q = i; } else if (q >= 0) { o.push([q * DS, 2 * b[q]]); q = -1; } }
  return o;
};
export const measure = (k: Stock, f: Feature): number => {
  const s0 = k.front(), at = (s: number): number => Math.max(0, Math.min(k.n - 1, Math.round((s + s0) / DS)));
  if (f.kind === 'cap') { const a: number[] = []; for (let i = at(f.s); i <= at(f.s2 ?? f.s); i++) a.push(2 * k.r[i]); return med(a); }
  if (f.kind === 'delik') { const a: number[] = []; for (let i = at(f.s); i <= at(f.s2 ?? f.s); i++) a.push(2 * k.b[i]); return med(a); }
  if (f.kind === 'kanal') { let m = 1e9; for (let i = at(f.s); i <= at(f.s2 ?? f.s); i++) m = Math.min(m, 2 * k.r[i]); return m; }
  const y = f.ic ? k.b : k.r, i0 = at(f.s), i1 = at(f.s2 ?? f.s);
  if (f.kind === 'tepe') { let m = 0; for (let i = i0; i <= i1; i++) m = Math.max(m, 2 * y[i]); return m; }
  // Dik duvar: profilin 'at' capini gectigi ilk ve (genislikte) ikinci yer. Iki ornek arasinin ortasi alinir: belirsizlik ±0,025 mm
  if (f.kind === 'yer' || f.kind === 'gen') { const g: number[] = []; for (let i = i0 + 1; i <= i1; i++) if ((2 * y[i] > f.at!) !== (2 * y[i - 1] > f.at!)) g.push((i - 0.5) * DS - s0); return f.kind === 'yer' ? g[0] ?? 0 : g.length > 1 ? g[1] - g[0] : 0; }
  // Egik yuzey: iki noktadan gecen dogrunun 'at' capina uzatildigi yer; kontur cihazi da boyle okur
  if (f.kind === 'kesisim') { const v = f.s + ((f.at! / 2 - y[i0]) * (i1 - i0) * DS) / (y[i1] - y[i0]); return f.arka ? measure(k, { ...f, kind: 'boy' }) - v : v; }
  if (f.kind === 'aci') { const a = (Math.atan2(Math.abs(y[i1] - y[i0]), (i1 - i0) * DS) * 180) / Math.PI; return f.dik ? 90 - a : a; }
  if (f.kind === 'tirtil' || f.kind === 'tirtildip' || f.kind === 'tirtiladim') { const d = disler(k.b, i0, i1); if (f.kind === 'tirtil') return d.length; if (f.kind === 'tirtildip') return d.length ? Math.min(...d.map(q => q[1])) : 0; return d.length > 3 ? (d[3][0] - d[0][0]) / 3 : 0; }
  if (f.kind === 'boy') { let e = 0; for (let i = 0; i < k.n; i++) if (k.r[i] > k.b[i] + 1e-3) e = i; return e * DS - s0 + DS; }
  if (f.kind === 'dis') { let m = 1e9; for (let q = Math.floor((f.s + s0) / DM); q <= Math.floor(((f.s2 ?? f.s) + s0) / DM); q++) { const w = k.mill.get(q); if (w) for (let t = 0; t < NT; t++) if (w[t] < m) m = w[t]; } return m > 1e8 ? 0 : 2 * m; }
  // Egik delik: agiz ekseninin on yuzden uzakligi ve en az 4 mm acilmis disin capi
  if (f.kind === 'egik') return k.angs.length ? k.angs[0].s - s0 : 0;
  if (f.kind === 'egikdis') return k.angs.length && k.angs[0].thread >= 4 ? k.angs[0].td : 0;
  if (f.kind === 'duzluk') return flats(k, f.s + s0, (f.s2 ?? f.s) + s0);
  return k.holes.length;
};
export const inspect = (k: Stock, fs: Feature[]): Reading[] => fs.map(f => { const v = Math.round(measure(k, f) * 1000) / 1000; return { f, v, ok: v >= f.lo - 1e-3 && v <= f.hi + 1e-3 }; });
