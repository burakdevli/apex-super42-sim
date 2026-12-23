// Talas kaldirma cekirdegi. s: cubuk on yuzunden aynaya dogru uzaklik (mm). DOM ve Three yok.
// Eksenel simetrik bolge 1B profil (0,05 mm), frezelenen bolge (s, aci) alani ile tutulur.
import type { ToolDef } from '../spec/tools.ts';

export const DS = 0.05;
export const NT = 360;
/** Freze alani satir araligi (mm). */
export const DM = 0.1;
export interface AxHole { x: number; y: number; d: number; depth: number; tip: number; thread: number }
/** 45° egik delik: agiz ekseninin yuzeydeki s konumu, aci, cap; derinlikler egik eksen boyunca. */
export interface AngHole { s: number; th: number; d: number; depth: number; thread: number; td: number }
export interface MillBand { i0: number; n: number; m: Float32Array }
export type Shape = { kind: 'yuvarlak' | 'altikose'; d: number };

export class Stock {
  readonly n: number;
  readonly shape: Shape;
  /** Dis yaricap, ic yaricap. */
  readonly r: Float32Array; readonly b: Float32Array;
  /** Frezelenen satirlar: satir no -> NT elemanli en kucuk yaricap. */
  readonly mill = new Map<number, Float32Array>();
  holes: AxHole[] = [];
  angs: AngHole[] = [];
  /** Son islemden beri degisen aralik. */
  lo = 0; hi: number; ver = 0;
  /** Son cagrida kaldirilan hacim (mm3). */
  removed = 0;
  /** Diger on yuz temizligi: on yuz konumu (s). */
  constructor(shape: Shape, len: number) {
    this.shape = shape; this.n = Math.ceil(len / DS) + 1; this.hi = this.n;
    this.r = new Float32Array(this.n); this.b = new Float32Array(this.n);
    this.r.fill(shape.kind === 'altikose' ? shape.d / Math.sqrt(3) : shape.d / 2);
    if (shape.kind === 'altikose') this.hex(shape.d);
  }
  private hex(af: number): void {
    const row = new Float32Array(NT); for (let j = 0; j < NT; j++) { const a = ((j / NT) * 360) % 60 - 30; row[j] = af / 2 / Math.cos(a * Math.PI / 180); }
    // Altikose ham malzeme butun satirlarda ayni satiri paylasir
    const k = Math.floor(((this.n - 1) * DS) / DM); for (let i = 0; i <= k; i++) this.mill.set(i, row);
    this.hexRow = row;
  }
  hexRow: Float32Array | null = null;
  private touch(i0: number, i1: number): void { if (i0 < this.lo) this.lo = i0; if (i1 > this.hi) this.hi = i1; this.ver++; }
  clean(): void { this.lo = this.n; this.hi = 0; }
  /** Bu noktadaki etkin dis yaricap (aci belirtilmezse en buyuk). */
  rad(s: number, th?: number): number {
    const i = Math.round(s / DS); if (i < 0 || i >= this.n) return 0;
    const m = this.mill.get(Math.floor(s / DM + 1e-6)); if (!m) return this.r[i];
    if (th === undefined) { let q = 0; for (let j = 0; j < NT; j++) if (m[j] > q) q = m[j]; return Math.min(this.r[i], q); }
    return Math.min(this.r[i], m[((Math.round((th / (2 * Math.PI)) * NT) % NT) + NT) % NT]);
  }
  bore(s: number): number { const i = Math.round(s / DS); return i < 0 || i >= this.n ? 0 : this.b[i]; }

  /** Dis yuzey: x uc yaricapi, s uc konumu. f(u): ucun u kadar aynadan uzak tarafindaki yukseklik. */
  private outer(x: number, s: number, u0: number, u1: number, f: (u: number) => number): number {
    const a = Math.max(0, Math.ceil((s - u1) / DS - 1e-6)), z = Math.min(this.n - 1, Math.ceil((s - u0) / DS - 1e-6) - 1); let vol = 0, hit = false;
    for (let i = a; i <= z; i++) {
      const c = Math.max(0, x + f(s - i * DS)); let R = this.r[i];
      if (c < R - 1e-6) { if (this.hexRow) { const e = this.rad(i * DS); if (e < R) R = Math.max(c, e); } const b = this.b[i]; if (R > b) { const cc = Math.max(c, b); if (R > cc) { vol += Math.PI * (R * R - cc * cc) * DS; } } this.r[i] = c <= b ? 0 : c; hit = true; }
    }
    if (hit) this.touch(a, z + 1);
    this.removed += vol; return vol;
  }
  private inner(x: number, s: number, u0: number, u1: number, f: (u: number) => number): number {
    const a = Math.max(0, Math.ceil((s - u1) / DS - 1e-6)), z = Math.min(this.n - 1, Math.ceil((s - u0) / DS - 1e-6) - 1); let vol = 0, hit = false;
    for (let i = a; i <= z; i++) { const c = x - f(s - i * DS), b = this.b[i]; if (c > b + 1e-6) { const R = this.r[i], cc = Math.min(c, R); if (cc > b) vol += Math.PI * (cc * cc - b * b) * DS; if (c >= R) { this.r[i] = 0; this.b[i] = 0; } else this.b[i] = c; hit = true; } }
    if (hit) this.touch(a, z + 1);
    this.removed += vol; return vol;
  }

  /** Donen parcada torna takimi ucu (x yaricap, s) konumunda. comp: G41/G42 etkin. Kaldirilan hacim doner.
   *  prev: onceki adimdaki uc konumu. Ucun iki adim arasinda ustunden gectigi profil noktalari tam olcusunde kesilir; yoksa arka kenar 0,03 mm'ye varan artik birakir. */
  turn(t: ToolDef, x: number, s: number, comp: boolean, prev?: { x: number; s: number }): number {
    const re = comp ? 0 : t.r;
    if (prev && prev.s !== s && (t.type === 'torna' || t.type === 'delikkater')) {
      let v = 0; const f = nose(re, (t.a1 ?? 5) * D), i1 = Math.min(this.n - 1, Math.floor((Math.max(prev.s, s) - re) / DS));
      for (let i = Math.max(0, Math.ceil((Math.min(prev.s, s) - re) / DS)); i <= i1; i++) { const q = i * DS + re, xi = prev.x + ((x - prev.x) * (q - prev.s)) / (s - prev.s); v += t.type === 'torna' ? this.outer(xi, q, re - DS / 2, re + DS / 2, f) : this.inner(xi, q, re - DS / 2, re + DS / 2, f); }
      return v + this.turn(t, x, s, comp);
    }
    if (t.type === 'torna') return this.outer(x, s, 0, 12, nose(re, (t.a1 ?? 5) * D));
    if (t.type === 'kesme') return this.outer(x, s, 0, t.d, () => 0);
    if (t.type === 'kanal') return this.outer(x, s, 0, t.d, kose(t.d, t.r));
    if (t.type === 'ickanal') return this.inner(x, s, 0, t.w!, kose(t.w!, t.r));
    if (t.type === 'icprofil') return this.inner(x, s, -0.6, 0.2, tirtil(t.r));
    if (t.type === 'vkanal') return this.outer(x, s, -3.2, 3.4, u => (u < 0 ? -u : u > 0.2 ? u - 0.2 : 0));
    if (t.type === 'dis') return 0;
    if (t.type === 'delikkater') return this.inner(x, s, 0, 6, nose(re, (t.a1 ?? 5) * D));
    return 0;
  }
  /** Eksenel delme (parca doner). Uc s derinliginde. */
  drill(t: ToolDef, s: number): number {
    const R = t.d / 2, h = t.tip ? R / Math.tan((t.tip / 2) * D) : 0, z = Math.min(this.n - 1, Math.floor(s / DS + 1e-6)); let vol = 0, a = -1;
    const RR = t.type === 'kilavuz' ? 0 : R; if (!RR) return 0;
    for (let i = z; i >= 0; i--) { const d = s - i * DS, c = h && d < h ? (R * d) / h : R; if (c > this.b[i] + 1e-6) { const q = Math.min(c, this.r[i]); if (q > this.b[i]) vol += Math.PI * (q * q - this.b[i] ** 2) * DS; if (c >= this.r[i]) { this.r[i] = 0; this.b[i] = 0; } else this.b[i] = c; a = i; } else if (d > h + 1 && t.type === 'matkap') break; }
    if (a >= 0) this.touch(a, z + 1); this.removed += vol; return vol;
  }
  private row(k: number): Float32Array {
    let m = this.mill.get(k); if (!m) { m = new Float32Array(NT).fill(1e3); this.mill.set(k, m); } else if (m === this.hexRow) { m = m.slice(); this.mill.set(k, m); }
    return m;
  }
  /** Radyal takim: ucu eksenden h uzakta, s konumunda, th acisinda (rad), y kacikligi. */
  radial(t: ToolDef, h: number, s: number, th: number, y = 0): number {
    if (t.type === 'kilavuz') return 0;
    const R = t.d / 2, tip = t.tip ? R / Math.tan((t.tip / 2) * D) : 0, k0 = Math.max(0, Math.ceil((s - R) / DM)), k1 = Math.min(Math.floor(((this.n - 1) * DS) / DM), Math.floor((s + R) / DM)); let vol = 0, hit = false;
    for (let k = k0; k <= k1; k++) {
      const u = (k + 0.5) * DM - s, ch = R * R - u * u; if (ch <= 0) continue;
      const i = Math.min(this.n - 1, Math.round(((k + 0.5) * DM) / DS)), R0 = this.r[i]; if (R0 <= 0 || R0 <= h) continue;
      let m = this.mill.get(k); const half = Math.PI * 0.5;
      const j0 = Math.ceil(((th - half) / (2 * Math.PI)) * NT), j1 = Math.floor(((th + half) / (2 * Math.PI)) * NT);
      for (let j = j0; j <= j1; j++) {
        const d = (j / NT) * 2 * Math.PI - th, c = Math.cos(d); if (c < 0.05) continue;
        const jj = ((j % NT) + NT) % NT, cur = Math.min(R0, m ? m[jj] : 1e3);
        const lat = (q: number): number => Math.hypot(u, q * Math.sin(d) - y);
        if (lat(cur) > R && lat(Math.max(0, h) / c) > R) continue;
        const fl = (rho: number): number => h + (tip ? (rho / R) * tip : t.r > 0.05 && rho > R - t.r ? t.r - Math.sqrt(Math.max(0, t.r * t.r - (rho - R + t.r) ** 2)) : 0);
        // r*cos d = fl(lat(r)) cozumunu iki adimda bul
        let q = Math.max(0, h) / c; for (let it = 0; it < 3; it++) { const rho = lat(q); if (rho > R) { q = 1e3; break; } q = Math.max(0, fl(rho)) / c; }
        if (q >= cur) { // Yan duvar: takim silindirinin icinde kalan kisim
          continue;
        }
        if (lat(cur) > R) { // Ust kisim takim disinda: alttan oyulmaz, yalniz tam kapsanan hucre
          continue;
        }
        if (!m || m === this.hexRow) m = this.row(k);
        vol += 0.5 * (cur * cur - q * q) * ((2 * Math.PI) / NT) * DM; m[jj] = q; hit = true;
      }
    }
    if (hit) this.touch(Math.floor((k0 * DM) / DS), Math.ceil(((k1 + 1) * DM) / DS));
    this.removed += vol; return vol;
  }
  /** 45° kafa: ucu (h, s) noktasinda, takim on yuze ve disariya dogru uzanir. Yukseklik alani alt oyugu tutamaz: delik agzindan radyal gorunen yuzey islenir.
   *  Kilavuz icin acilmis on delik yoksa -1 doner. */
  angled(t: ToolDef, h: number, s: number, th: number, y = 0): number {
    const c = Math.SQRT1_2, R = t.d / 2, p = t.pitch ?? 0, tip = t.tip ? R / Math.tan((t.tip / 2) * D) : 0, reach = 2.2 * R + (p ? 3 * p : tip), half = Math.asin(Math.min(1, (R + Math.abs(y)) / Math.max(R, h)));
    // Eksenin dis yuzeyi deldigi yer
    let sm = s; for (let n = 0; n < 4; n++) sm = s - (this.r[Math.max(0, Math.min(this.n - 1, Math.round(sm / DS)))] - h);
    const Rm = this.r[Math.max(0, Math.min(this.n - 1, Math.round(sm / DS)))], dep = (Rm - h) / c; if (dep <= 0 && Rm < h - R) return 0;
    let H = this.angs.find(q => Math.abs(q.s - sm) < 0.3 && Math.abs(Math.sin((q.th - th) / 2)) < 0.02);
    if (p) { if (dep <= 0) return 0; if (!H || H.d < t.d - 1.2 * p) return -1; }
    const k0 = Math.max(0, Math.floor((s - reach) / DM)), k1 = Math.min(Math.floor(((this.n - 1) * DS) / DM), Math.ceil((s + 1.5 * R) / DM)), j0 = Math.floor(((th - half) / (2 * Math.PI)) * NT), j1 = Math.ceil(((th + half) / (2 * Math.PI)) * NT); let vol = 0, hit = false;
    for (let k = k0; k <= k1; k++) {
      const sk = (k + 0.5) * DM, i = Math.min(this.n - 1, Math.round(sk / DS)), R0 = this.r[i], ds = sk - s; if (R0 <= 0) continue; let m = this.mill.get(k);
      for (let j = j0; j <= j1; j++) {
        const d = (j / NT) * 2 * Math.PI - th, cs = Math.cos(d), sn = Math.sin(d), jj = ((j % NT) + NT) % NT, cur = Math.min(R0, m ? m[jj] : 1e3); if (cs < 0.05 || Math.abs(cur * sn - y) > R) continue;
        const inn = (q: number): boolean => { const a = q * cs - h, b = q * sn - y, w = (a - ds) * c, v2 = a * a + b * b + ds * ds - w * w; if (w < 0) return false; const e = Math.sqrt(Math.max(0, v2));
          if (!p) return e <= R && w >= (tip ? (e / R) * tip : 0);
          const u = ((sk - q * cs) * c) / p + d / (2 * Math.PI), f = Math.abs((((u % 1) + 1) % 1) - 0.5) * 2; return e <= Math.min(R - 0.55 * p * (1 - f), H!.d / 2 - 0.3 + (w / (2.5 * p)) * (R - H!.d / 2 + 0.3)); };
        if (!inn(cur - 0.01)) continue;
        let lo = cur - 0.01, q = lo; while (q > 0) { q -= 0.12; if (!inn(q)) break; lo = q; } if (q > 0) for (let n = 0; n < 4; n++) { const mid = (lo + q) / 2; if (inn(mid)) lo = mid; else q = mid; } else lo = 0;
        if (!m || m === this.hexRow) m = this.row(k); vol += 0.5 * (cur * cur - lo * lo) * ((2 * Math.PI) / NT) * DM; m[jj] = lo; hit = true;
      }
    }
    if (hit) { if (!H && !p) { H = { s: sm, th, d: t.d, depth: 0, thread: 0, td: 0 }; this.angs.push(H); } if (H) { if (p) { H.thread = Math.max(H.thread, dep); H.td = t.d; } else { H.depth = Math.max(H.depth, dep); H.d = Math.max(H.d, t.d); if (dep > 1) H.s = sm; } } this.touch(Math.floor((k0 * DM) / DS), Math.ceil(((k1 + 1) * DM) / DS)); }
    this.removed += vol; return vol;
  }
  /** Eksen disi eksenel canli takim. (x, y) parca koordinati. */
  axial(t: ToolDef, x: number, y: number, s: number): number {
    if (t.type === 'freze') { // Alin frezesi degil: yan yuzey frezeleme (altikose vb.)
      return this.side(t, x, y, s);
    }
    const f = this.front(); if (s <= f) return 0;
    let h = this.holes.find(q => Math.hypot(q.x - x, q.y - y) < 0.05); const tap = t.type === 'kilavuz';
    if (!h) { if (tap) return 0; h = { x, y, d: t.d, depth: 0, tip: t.tip ?? 180, thread: 0 }; this.holes.push(h); }
    if (tap) { if (s > h.thread) { h.thread = s; this.ver++; } return 0; }
    if (s <= h.depth && t.d <= h.d) return 0;
    const v = Math.PI * (t.d / 2) ** 2 * Math.max(0, s - Math.max(h.depth, f)); h.depth = Math.max(h.depth, s); h.d = Math.max(h.d, t.d); this.ver++; this.removed += v; return v;
  }
  private side(t: ToolDef, x: number, y: number, s: number): number {
    const R = t.d / 2, D0 = Math.hypot(x, y), th = Math.atan2(y, x), k1 = Math.min(Math.floor(((this.n - 1) * DS) / DM), Math.floor(s / DM) - 1); let vol = 0, hit = false;
    if (D0 < 1e-3) return 0;
    for (let k = 0; k <= k1; k++) {
      const i = Math.min(this.n - 1, Math.round(((k + 0.5) * DM) / DS)), R0 = this.r[i]; if (R0 <= 0 || R0 < D0 - R) continue;
      let m = this.mill.get(k); const w = Math.asin(Math.min(1, R / D0)), j0 = Math.ceil(((th - w) / (2 * Math.PI)) * NT), j1 = Math.floor(((th + w) / (2 * Math.PI)) * NT);
      for (let j = j0; j <= j1; j++) { const d = (j / NT) * 2 * Math.PI - th, q = D0 * Math.cos(d) - Math.sqrt(Math.max(0, R * R - (D0 * Math.sin(d)) ** 2)), jj = ((j % NT) + NT) % NT, cur = Math.min(R0, m ? m[jj] : 1e3); if (q < cur - 1e-5) { if (!m || m === this.hexRow) m = this.row(k); vol += 0.5 * (cur * cur - q * q) * ((2 * Math.PI) / NT) * DM; m[jj] = Math.max(0, q); hit = true; } }
    }
    if (hit) this.touch(0, Math.ceil(((k1 + 1) * DM) / DS)); this.removed += vol; return vol;
  }
  /** Dis dis: s0..s1 araliginda, dis dibi capi dr (yaricap), hatve. Fener mili acisina gore helis. */
  thread(x: number, s0: number, s1: number, pitch: number): void {
    const h = 0.65 * pitch, k0 = Math.max(0, Math.floor(s0 / DM)), k1 = Math.min(Math.floor(((this.n - 1) * DS) / DM), Math.floor(s1 / DM));
    for (let k = k0; k <= k1; k++) { const s = (k + 0.5) * DM, i = Math.min(this.n - 1, Math.round(s / DS)); if (this.r[i] <= x) continue; const m = this.row(k); for (let j = 0; j < NT; j++) { const f = (((s / pitch) - j / NT) % 1 + 1) % 1, d = Math.abs(f - 0.5) * 2; const q = x + Math.max(0, (1 - d) * 1.155 - 0.12) * h; const jj = j; if (q < m[jj]) m[jj] = q; } }
    this.touch(Math.floor((k0 * DM) / DS), Math.ceil(((k1 + 1) * DM) / DS));
  }
  /** Ilk dolu kesit. */
  front(): number { for (let i = 0; i < this.n; i++) if (this.r[i] > this.b[i] + 1e-4) return i * DS; return (this.n - 1) * DS; }
  /** [a, b] araliginda bagi kopmus (r = 0) kesit var mi: parca ayrildi. */
  severed(from: number): number { let solid = false; for (let i = Math.ceil(from / DS); i < this.n; i++) { const on = this.r[i] > this.b[i] + 0.02; if (on) solid = true; else if (solid) return i * DS; } return -1; }
  /** Kopan parcayi [0, s) dondurur; bu govde kalan cubuk olur ve yeniden sifirlanir. */
  split(s: number): Stock {
    const k = Math.round(s / DS), p = new Stock({ ...this.shape, kind: 'yuvarlak' }, s);
    for (let i = 0; i < p.n; i++) { p.r[i] = i < k ? this.r[i] : 0; p.b[i] = i < k ? this.b[i] : 0; }
    const km = Math.floor(s / DM); for (const [q, m] of this.mill) if (q < km) p.mill.set(q, m.slice()); p.holes = this.holes; this.holes = []; p.angs = this.angs; this.angs = [];
    return p;
  }
  clone(): Stock { const c = new Stock({ kind: 'yuvarlak', d: this.shape.d }, (this.n - 1) * DS); c.r.set(this.r); c.b.set(this.b); for (const [k, m] of this.mill) c.mill.set(k, m.slice()); c.holes = this.holes.map(h => ({ ...h })); c.angs = this.angs.map(h => ({ ...h })); return c; }
}
const D = Math.PI / 180;
/** Duz dipli kanal ucu: genislik w, iki kosede R. Referans u = 0 aynaya bakan kenardir. */
const kose = (w: number, R: number): ((u: number) => number) => u => { const e = R - Math.min(u, w - u); return e > 0 ? R - Math.sqrt(Math.max(0, R * R - e * e)) : 0; };
/** Tirtil ucu: R yayi, on yuze bakan yan dikten 7 derece, aynaya bakan yan eksenden 37 derece. Referans: yayin tepesi. */
export const TIRTIL = { dik: 7, yatik: 37 } as const;
export const tirtil = (R: number): ((u: number) => number) => {
  const a = (90 - TIRTIL.dik) * D, b = TIRTIL.yatik * D, ua = R * Math.sin(a), ub = R * Math.sin(b), ha = R * (1 - Math.cos(a)), hb = R * (1 - Math.cos(b));
  return u => (u > ua ? ha + (u - ua) / Math.tan(TIRTIL.dik * D) : u < -ub ? hb + (-u - ub) * Math.tan(b) : R - Math.sqrt(R * R - u * u));
};
/** Uc radyuslu kesici alt siniri: programlanan nokta P = (0, 0) teorik uc. */
const nose = (re: number, a: number): ((u: number) => number) => {
  const ut = re + re * Math.sin(a), ht = re - re * Math.cos(a), t = Math.tan(a);
  // a: arka kenar acisi (+Z'den). 5 derece: alin kateri; 52: sivri finis ucu
  return u => (u <= 0 ? re : u < ut ? re - Math.sqrt(Math.max(0, re * re - (u - re) ** 2)) : ht + (u - ut) * t);
};
