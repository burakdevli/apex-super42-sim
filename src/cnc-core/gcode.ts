// G kodu ayristirici ve yorumlayici. Uretec, NC cekirdegine ilkel is adimlari verir.
// Kod tablosu Pr3201 ile secilir; icerde her sey Tip C numarasiyla islenir (dialect.ts).
import { gname, GTYPES, toC, type GType } from './dialect.ts';

/** i: ondalik noktasiz yazildi, n: rakam sayisi (T komutu icin). */
export interface Word { l: string; v: number; i: boolean; n: number }
export interface Block { n: number; raw: string; skip: boolean; w: Word[] }
export interface ParseErr { line: number; msg: string; code: string }
class PErr extends Error { code: string; constructor(code: string, m: string) { super(m); this.code = code; } }

/** Tek satiri ayristirir; hatada Error firlatir. */
export const parseLine = (raw: string, n = 0): Block => {
  let s = raw.replace(/\([^)]*\)/g, '').replace(/(;|\/\/).*$/, '').trim().toUpperCase(); let skip = false;
  if (s.startsWith('/')) { skip = true; s = s.slice(1).trim(); }
  const w: Word[] = []; let i = 0;
  while (i < s.length) {
    if (/[\s,]/.test(s[i])) { i++; continue; }
    if (s[i] === '%' || s[i] === '$') { i = s.length; break; }
    if (s.charCodeAt(i) > 126) throw new PErr('COM-027', `"${s[i]}" geçersiz karakter`);
    if (!/[A-Z]/.test(s[i])) throw new PErr('COM-003', `"${s[i]}" karakteri beklenmiyor`);
    const m = /^[A-Z]\s*([+-]?(?:\d+\.?\d*|\.\d+))/.exec(s.slice(i));
    if (!m) throw new PErr('COM-003', `"${s[i]}" harfinden sonra sayı yok`);
    w.push({ l: s[i], v: Number(m[1]), i: !m[1].includes('.'), n: m[1].replace(/\D/g, '').length }); i += m[0].length;
  }
  return { n, raw, skip, w };
};

/** Programi kanallara boler. $1/$2 yoksa hepsi kanal 1. */
export const splitPaths = (text: string): [number[], number[]] => {
  const a: [number[], number[]] = [[], []]; let p = 0;
  text.split('\n').forEach((l, i) => { const m = /^\s*\$([12])/.exec(l); if (m) { p = Number(m[1]) - 1; return; } a[p].push(i); });
  return a;
};
export const checkProgram = (text: string): ParseErr[] => {
  const e: ParseErr[] = [];
  text.split('\n').forEach((l, i) => { if (/^\s*[$%]/.test(l)) return; try { parseLine(l, i); } catch (x) { e.push({ line: i, msg: (x as Error).message, code: (x as PErr).code }); } });
  return e;
};
/** Noktasiz yazilmis olculer. Kontrol bunlari en kucuk birimle (0,001 mm) okur: X20 = 0,020 mm. */
export const dotless = (text: string): { line: number; w: string }[] => {
  const o: { line: number; w: string }[] = [];
  text.split('\n').forEach((l, i) => {
    if (/^\s*[$%]/.test(l)) return; let b: Block; try { b = parseLine(l, i); } catch { return; }
    if (b.w.some(w => w.l === 'G' && w.v === 4)) return; const q = b.w.find(w => w.i && w.v !== 0 && 'XZYUWVRIKC'.includes(w.l) && !(w.l === 'K' && b.w.some(g => g.l === 'G' && g.v >= 80)));
    if (q) o.push({ line: i, w: `${q.l}${q.v}` });
  });
  return o;
};

export type P = { x: number; y: number; z: number; c: number };
export type Step =
  | { k: 'move'; line: number; rapid: boolean; to: Partial<P>; f: number; perRev: boolean; arc?: { cx: number; cz: number; r: number; a0: number; a1: number }; cw?: boolean; comp: boolean; sync?: number; thread?: boolean; live?: boolean }
  | { k: 'dwell'; line: number; t: number } | { k: 'm'; line: number; c: number; p?: number } | { k: 'tool'; line: number; t: number; o: number }
  | { k: 's'; line: number; v: number; css: boolean } | { k: 'smax'; line: number; v: number } | { k: 'wcs'; line: number; i: number } | { k: 'home'; line: number; ax: string }
  | { k: 'sync'; line: number; p: number } | { k: 'stop'; line: number; opt: boolean } | { k: 'line'; line: number } | { k: 'end'; line: number; rewind: boolean };
export class GErr extends Error { line: number; code: string; constructor(line: number, code: string, m: string) { super(m); this.line = line; this.code = code; } }

/** Yorumlayicinin NC'den okudugu canli bilgiler. */
export interface Env { type: GType; optSkip: () => boolean; pos: () => P; sub: (o: number) => string | null }
/** ret: delik cevriminde donus seviyesi (98 baslangic, 99 R), ini: cevrim basindaki seviye, cd: dipte bekleme, cp: G78 finis pasosu. */
interface Modal { g: number; perRev: boolean; css: boolean; comp: boolean; inc: boolean; f: number; ret: 98 | 99; cyc: number; ini: number; cq: number; cr: number; cd: number; cp: number; cf: number; cz?: number; cx?: number }
/** ret: M99 ile donus, p: donulecek N numarasi. */
export interface Ret { r: 'end' | 'ret'; p?: number }
/** Kontrolde tanimli, simulatorun islemedigi kodlar (Tip C). */
const YOK = new Set([7.1, 10, 12.1, 13.1, 30, 31, 51.2, 52, 53, 59.1, 59.2, 59.3, 59.4, 59.5, 59.6, 59.7, 59.8, 59.9, 65, 66, 67, 70, 74, 75, 85, 89]);
const DELIK = [83, 84, 87, 88], TEK = [4, 4.1, 28, 72, 73, 76, 77, 78, 92], SONRA = [5, 9, 65, 20];

export function* interpret(lines: string[], idx: number[], env: Env, depth = 0, m0?: Modal, start = 0): Generator<Step, Ret, void> {
  const m: Modal = m0 ?? { g: 0, perRev: true, css: false, comp: false, inc: false, f: 0, ret: 98, cyc: 0, ini: 0, cq: 0, cr: 0, cd: 0, cp: 1, cf: 0 };
  let p = env.pos();
  let kaba: { u: number; r: number; h?: number } = { u: 1, r: 0.5 };
  const blocks = idx.map(i => { try { return parseLine(lines[i], i); } catch (e) { throw new GErr(i, (e as PErr).code ?? 'COM-003', (e as Error).message); } });
  const seq = (n: number): number => blocks.findIndex(b => b.w.some(w => w.l === 'N' && w.v === n));
  const find = (n: number | undefined, line: number, code = 'COR-207'): number => { if (n === undefined) throw new GErr(line, 'COR-023', 'P ve Q satır numaraları birlikte yazılmalı'); const k = seq(n); if (k < 0) throw new GErr(line, code, `N${n} satırı bulunamadı`); return k; };
  const mv = (line: number, rapid: boolean, to: Partial<P>, x: Partial<Extract<Step, { k: 'move' }>> = {}): Step => { p = { ...p, ...to }; return { k: 'move', line, rapid, to, f: m.f, perRev: m.perRev, comp: m.comp, ...x }; };
  const boy = (w: Word): number => (w.i ? w.v / 1000 : w.v);

  for (let i = start; i < blocks.length; i++) {
    const b = blocks[i];
    if (!b.w.length) continue;
    if (b.skip && env.optSkip()) continue;
    yield { k: 'line', line: b.n };
    const word = (l: string): Word | undefined => b.w.find(w => w.l === l);
    /** Ham deger: sira no, adet, M/T/S sayilari. */
    const get = (l: string): number | undefined => word(l)?.v;
    /** Olcu degeri: noktali yazilan mm, noktasiz yazilan 0,001 mm. */
    const mm = (l: string): number | undefined => { const w = word(l); return w && boy(w); };
    const M = b.w.filter(w => w.l === 'M').map(w => w.v);
    let one = -1, yeni = false;
    for (const { v: yaz } of b.w.filter(w => w.l === 'G')) {
      const g = toC(env.type, yaz);
      if (g === null) { const t = GTYPES.filter(q => q !== env.type && toC(q, yaz) !== null); throw new GErr(b.n, 'COR-070', `${gname(yaz)}, Tip ${env.type} tablosunda yok${t.length ? ` (Tip ${t.join(' ve ')} kodu)` : ''}`); }
      if (YOK.has(g)) throw new GErr(b.n, 'COR-100', `${gname(yaz)} Syntec'te var, simülatör bu kodu işlemiyor`);
      if (g === 0 || g === 1 || g === 2 || g === 3 || g === 33) { m.g = g; m.cyc = 0; }
      else if (g === 94) m.perRev = false; else if (g === 95) m.perRev = true;
      else if (g === 96) m.css = true; else if (g === 97) m.css = false;
      else if (g === 40) m.comp = false; else if (g === 41 || g === 42) m.comp = true;
      else if (g === 90) m.inc = false; else if (g === 91) m.inc = true;
      else if (g === 98 || g === 99) m.ret = g;
      else if (g === 20 || g === 21 || g === 24) { m.cyc = g; m.cz = m.cx = undefined; } else if (g === 80) m.cyc = 0;
      else if (DELIK.includes(g)) { m.cyc = g; yeni = true; m.cz = m.cx = undefined; m.cq = m.cr = m.cd = 0; }
      else if (g >= 54 && g <= 59) yield { k: 'wcs', line: b.n, i: g - 54 };
      else if (TEK.includes(g)) one = g;
      // Kalanlar etkisiz: 9, 17, 18, 19, 71
      if ((g === 17 || g === 19) && b.w.some(w => w.l === 'R')) throw new GErr(b.n, 'COR-100', `${gname(yaz)} düzleminde yay simülatörde yok`);
    }
    if (m.inc && (m.cyc || [72, 73, 76, 77, 78].includes(one))) throw new GErr(b.n, 'COR-100', 'G91 ile çevrim simülatörde yok. Çevrimden önce G90 yazın');
    // G91: X Z Y C artimli okunur
    const ek = (a: string, u: string): number | undefined => mm(u) ?? (m.inc ? mm(a) : undefined), X = m.inc ? undefined : mm('X'), Z = m.inc ? undefined : mm('Z'), Y = m.inc ? undefined : mm('Y'), Cc = m.inc ? undefined : mm('C'), Uu = ek('X', 'U'), Ww = ek('Z', 'W'), Vv = ek('Y', 'V'), Hh = M.includes(98) ? undefined : ek('C', 'H'); // M98 satirinda H, baslangic sira numarasidir
    // Noktasiz F: dis acmada (G33, G21, G78) 0,0001 mm/dev, devir basina ilerleme ve kilavuzda 0,001 mm/dev; mm/dak oldugu gibi okunur
    const dis = one === 78 || m.cyc === 21 || (m.g === 33 && !m.cyc && one < 0), kil = m.cyc === 84 || m.cyc === 88, Fw = word('F'); if (Fw) m.f = dis ? (Fw.i ? Fw.v / 10000 : Fw.v) : m.perRev || kil ? boy(Fw) : Fw.v;
    const S = get('S');
    if (S !== undefined) yield one === 92 ? { k: 'smax', line: b.n, v: S } : { k: 's', line: b.n, v: S, css: m.css };
    if (one === 92 && S === undefined) throw new GErr(b.n, 'COR-100', 'Koordinat atama (X, Z) simülatörde yok. G54 kullanın');
    // T0101: takim + ofset. T01: takim ve ayni numarali ofset
    const T = word('T'); if (T) { yield { k: 'tool', line: b.n, t: T.n <= 2 ? T.v : Math.floor(T.v / 100), o: T.n <= 2 ? T.v : T.v % 100 }; p = env.pos(); }
    // Once mil ve sogutma, sonra hareket
    const before = M.filter(c => ![0, 1, 2, 30, 98, 99, ...SONRA].includes(c)), after = M.filter(c => SONRA.includes(c));
    for (const c of before) yield { k: 'm', line: b.n, c, p: get('P') };
    if (before.some(c => c === 60 || c === 19)) p = env.pos();

    const tgt = (): Partial<P> => {
      const t: Partial<P> = {};
      if (X !== undefined) t.x = X; else if (Uu !== undefined) t.x = p.x + Uu;
      if (Z !== undefined) t.z = Z; else if (Ww !== undefined) t.z = p.z + Ww;
      if (Y !== undefined) t.y = Y; else if (Vv !== undefined) t.y = p.y + Vv;
      if (Cc !== undefined) t.c = Cc; else if (Hh !== undefined) t.c = p.c + Hh;
      return t;
    };
    const has = [X, Z, Y, Cc, Uu, Ww, Vv, Hh].some(v => v !== undefined), ilerleme = (): void => { if (!m.f) throw new GErr(b.n, 'COR-030', 'Kesme ilerlemesi 0 (F verilmedi)'); };

    if (one === 4) { const w = word('P'); if (w && !w.i) throw new GErr(b.n, 'COR-023', 'G04 P noktasız yazılır (P500 = 0,5 s)'); yield { k: 'dwell', line: b.n, t: mm('X') ?? mm('U') ?? (w?.v ?? 0) / 1000 }; }
    else if (one === 4.1) {
      const w = word('P'), q = get('Q'); if (!w || !w.i || w.v < 1) throw new GErr(b.n, 'COR-023', 'G04.1 için P sıra numarası gerekir (G04.1 P1)');
      if (q !== undefined && !['12', '21'].includes(String(q))) throw new GErr(b.n, 'COR-144', `Q${q}: beklenecek kanallar Q12 olmalı`); yield { k: 'sync', line: b.n, p: w.v };
    }
    else if (one === 28) {
      const ax = (Uu !== undefined || X !== undefined ? 'X' : '') + (Ww !== undefined || Z !== undefined ? 'Z' : '') + (Vv !== undefined || Y !== undefined ? 'Y' : '') || 'XZ', t = tgt(); delete t.c;
      if ((['x', 'y', 'z'] as const).some(k => t[k] !== undefined && Math.abs(t[k]! - p[k]) > 1e-6)) yield mv(b.n, true, t); yield { k: 'home', line: b.n, ax }; p = env.pos();
    }
    else if (one === 73 && get('P') === undefined) { const h = get('H'); if (h !== undefined && h !== 0 && h !== 1) throw new GErr(b.n, 'MAR-018', 'Kaba çevrimde H yalnız 0 (Tip I) veya 1 (Tip II) olur'); kaba = { u: Uu ?? kaba.u, r: mm('R') ?? kaba.r, h }; if (kaba.u <= 0) throw new GErr(b.n, 'COR-023', 'Kaba çevrimde talaş derinliği (U) sıfırdan büyük olmalı'); }
    else if (one === 73 || one === 72) {
      const a = find(get('P'), b.n), z = find(get('Q'), b.n, 'COR-010'), prof: { x: number; z: number; f: number; n: number }[] = [], s0 = { ...p }; let q = { ...p }, f = m.f;
      for (let k = a; k <= z; k++) {
        const w = blocks[k].w, o = (l: string): Word | undefined => w.find(e => e.l === l), v = (l: string): number | undefined => { const e = o(l); return e && boy(e); }, g = w.filter(e => e.l === 'G').map(e => toC(env.type, e.v)), fw = o('F'); if (fw) f = m.perRev ? boy(fw) : fw.v;
        const nx = v('X') ?? (v('U') !== undefined ? q.x + v('U')! : q.x), nz = v('Z') ?? (v('W') !== undefined ? q.z + v('W')! : q.z);
        const cw = g.includes(2), ccw = g.includes(3), r = v('R');
        if ((cw || ccw) && r) { const A = arc(q.x, q.z, nx, nz, r, cw, blocks[k].n); for (let j = 1; j <= 12; j++) { const t = A.a0 + ((A.a1 - A.a0) * j) / 12; prof.push({ x: (A.cx + Math.cos(t) * r) * 2, z: A.cz + Math.sin(t) * r, f, n: blocks[k].n }); } }
        else if (nx !== q.x || nz !== q.z) prof.push({ x: nx, z: nz, f, n: blocks[k].n });
        q = { ...q, x: nx, z: nz };
      }
      if (!prof.length) throw new GErr(b.n, 'COR-023', 'P ile Q arasında hareket yok');
      if (one === 72) {
        const c0 = m.comp, f0 = m.f; if (blocks.slice(a, z + 1).some(k => k.w.some(o => o.l === 'G' && (o.v === 41 || o.v === 42)))) m.comp = true;
        yield mv(prof[0].n, true, { x: prof[0].x });
        for (const k of prof.slice(1)) { m.f = k.f; ilerleme(); yield mv(k.n, false, { x: k.x, z: k.z }); }
        m.comp = c0; m.f = f0; yield mv(b.n, true, { x: s0.x }); yield mv(b.n, true, { z: s0.z });
      } else {
        ilerleme(); const fu = Uu ?? 0, fw = Ww ?? 0, d = kaba.u, pts = [{ x: prof[0].x, z: s0.z }, ...prof];
        if (pts.some((k, j) => j > 0 && k.z > pts[j - 1].z + 1e-4)) throw new GErr(b.n, kaba.h === 1 ? 'MAR-004' : 'MAR-002', 'Kaba profilinde Z tek yönde ilerlemeli');
        if (pts.some((k, j) => j > 0 && k.x < pts[j - 1].x - 1e-4)) throw new GErr(b.n, kaba.h === 1 ? 'COR-100' : 'MAR-002', kaba.h === 1 ? 'Cepli profil (H1, Tip II) simülatörde yok' : 'Kaba profilinde çap tek yönde artmalı');
        if (Math.max(...prof.map(k => k.x)) > s0.x + 1e-4) throw new GErr(b.n, 'MAR-005', `Başlangıç çapı X${s0.x.toFixed(2)} profilin altında`);
        // Verilen capta profil hangi Z'de kesilir (monoton artan cap yukarida denetlendi)
        const zAt = (x: number): number => { for (let k = 1; k < pts.length; k++) { const A = pts[k - 1], B = pts[k]; if (B.x + fu > x) return (B.x === A.x ? B.z : A.z + ((x - A.x - fu) / (B.x - A.x)) * (B.z - A.z)) + fw; } return pts[pts.length - 1].z + fw; };
        const min = Math.min(...pts.map(k => k.x)) + fu;
        for (let x = s0.x - 2 * d; ; x -= 2 * d) {
          const last = x <= min; if (last) x = min;
          const ze = zAt(x + 1e-6); yield mv(b.n, true, { x });
          if (ze < s0.z - 0.01) { yield mv(b.n, false, { z: ze }); yield mv(b.n, false, { x: x + 2 * kaba.r, z: ze + kaba.r }); }
          yield mv(b.n, true, { x: x + 2 * kaba.r, z: s0.z }); if (last) break;
        }
        yield mv(b.n, true, { x: pts[0].x + fu }); for (const k of prof) yield mv(b.n, false, { x: k.x + fu, z: k.z + fw });
        yield mv(b.n, true, { x: s0.x }); yield mv(b.n, true, { z: s0.z });
        i = Math.max(i, z);
      }
      p = { ...p, x: s0.x, z: s0.z };
    }
    else if (one === 76 && Z === undefined && Ww === undefined) m.cr = mm('R') ?? 1;
    else if (one === 76) {
      const t = tgt(); if (t.x !== undefined && Math.abs(t.x - p.x) > 1e-6) throw new GErr(b.n, 'COR-100', 'Alın gagalama çevriminde X kayması simülatörde yok'); ilerleme();
      const q = mm('Q') ?? 5; if (q <= 0) throw new GErr(b.n, 'COR-023', 'Gaga boyu (Q) sıfırdan büyük olmalı'); yield* peck(p.z, t.z!, q, m.cr || 1, z => mv(b.n, false, { z }), z => mv(b.n, true, { z }));
    }
    else if (one === 77 && X === undefined && Uu === undefined) m.cr = mm('R') ?? 0.5;
    else if (one === 77) { ilerleme(); const t = tgt(), q = (mm('P') ?? 1) * 2, x0 = p.x, st = mm('Q') ?? 0, zz = t.z ?? p.z, s0 = p.z, dir = Math.sign(zz - s0) || 1; if (q <= 0 || st < 0) throw new GErr(b.n, 'COR-023', 'Kanal çevriminde P ve Q artı değer olmalı'); for (let z = s0; ; z += dir * st) { const lastZ = !st || (zz - z) * dir <= 1e-6; if (lastZ && st) z = zz; yield mv(b.n, true, { z }); yield* peck(x0, t.x!, q, (m.cr || 0.5) * 2, x => mv(b.n, false, { x }), x => mv(b.n, true, { x })); if (lastZ) break; } yield mv(b.n, true, { z: s0 }); }
    else if (one === 78 && X === undefined && Uu === undefined && Z === undefined && Ww === undefined) { const q = get('P'); m.cp = q === undefined ? m.cp : Math.max(1, Math.floor(q / 10000)); m.cq = mm('Q') ?? 0.05; m.cr = mm('R') ?? 0.05; }
    else if (one === 78) {
      const t = tgt(), h = mm('P'); if (!h || t.x === undefined || t.z === undefined) throw new GErr(b.n, 'MAR-019', 'Diş çevriminde X, Z ve diş yüksekliği (P) gerekir'); ilerleme();
      if (mm('R')) throw new GErr(b.n, 'COR-100', 'Konik diş (R) simülatörde yok'); if ((get('H') ?? 1) > 1) throw new GErr(b.n, 'COR-100', 'Çok ağızlı diş (H) simülatörde yok');
      const d1 = mm('Q') ?? 0.2, x0 = p.x, z0 = p.z, xr = t.x + 2 * h, rough = h - m.cr; let d = 0; if (xr > x0 + 1e-6) throw new GErr(b.n, 'MAR-021', `Başlangıç çapı X${x0.toFixed(2)} diş üstünün altında`); if (d1 <= 0) throw new GErr(b.n, 'COR-023', 'İlk paso (Q) sıfırdan büyük olmalı');
      const paso = function* (x: number): Generator<Step> { yield mv(b.n, true, { x }); yield mv(b.n, false, { z: t.z }, { thread: true, sync: m.f }); yield mv(b.n, true, { x: x0 }); yield mv(b.n, true, { z: z0 }); };
      for (let k = 1; d < rough - 1e-6; k++) { d = Math.min(rough, Math.max(d + Math.max(m.cq, 0.005), d1 * Math.sqrt(k))); yield* paso(xr - 2 * d); }
      for (let k = 0; k < m.cp; k++) yield* paso(t.x);
    }
    else if (m.cyc && has && one < 0) {
      const x0 = p.x, z0 = p.z, t = tgt(), r = mm('R');
      if (m.cyc < 80) {
        if (r) throw new GErr(b.n, 'COR-100', 'Konik basit çevrim (R) simülatörde yok'); ilerleme(); if (t.x !== undefined) m.cx = t.x; if (t.z !== undefined) m.cz = t.z; const cx = m.cx ?? x0, cz = m.cz ?? z0;
        if (m.cyc === 20) { yield mv(b.n, true, { x: cx }); yield mv(b.n, false, { z: cz }); yield mv(b.n, false, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
        else if (m.cyc === 24) { yield mv(b.n, true, { z: cz }); yield mv(b.n, false, { x: cx }); yield mv(b.n, false, { z: z0 }); yield mv(b.n, true, { x: x0 }); }
        else { yield mv(b.n, true, { x: cx }); yield mv(b.n, false, { z: cz }, { thread: true, sync: m.f }); yield mv(b.n, true, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
      } else {
        // Delik cevrimleri: 83/84 eksenel, 87/88 radyal. R, baslangic seviyesinden parcaya dogru olan uzakliktir
        const ax = m.cyc < 86, dik = ax ? 'z' : 'x', s = p[dik]; if (yeni) m.ini = s;
        if (ax) { if (t.z !== undefined) m.cz = t.z; } else if (t.x !== undefined) m.cx = t.x;
        const e = ax ? m.cz : m.cx; if (e === undefined) throw new GErr(b.n, 'MAR-012', `Delik dibi (${ax ? 'Z' : 'X'}) verilmedi`);
        if (r !== undefined) m.cr = Math.abs(r) * (ax ? 1 : 2); const q = mm('Q'); if (q !== undefined) m.cq = Math.abs(q) * (ax ? 1 : 2); const w = word('P'); if (w) m.cd = boy(w); ilerleme();
        const yon = Math.sign(e - m.ini) || -1; if (m.cr > Math.abs(e - m.ini)) throw new GErr(b.n, 'MAR-011', `R seviyesi delik dibinin altında (R${m.cr / (ax ? 1 : 2)})`);
        const R = m.ini + yon * m.cr, son = m.ret === 99 ? R : m.ini, go = (v: number): Partial<P> => ({ [dik]: v }), pos: Partial<P> = { ...t }; delete pos[dik];
        for (let k = get('K') ?? 1; k > 0; k--) {
          if (Object.keys(pos).length) yield mv(b.n, true, { ...pos }); if (Hh !== undefined) pos.c = (pos.c ?? 0) + Hh; if (!ax && Ww !== undefined) pos.z = (pos.z ?? 0) + Ww; if (ax && Uu !== undefined) pos.x = (pos.x ?? 0) + Uu;
          if (p[dik] !== R) yield mv(b.n, true, go(R));
          if (m.cyc === 84 || m.cyc === 88) { yield mv(b.n, false, go(e), { sync: m.f, live: true }); if (m.cd) yield { k: 'dwell', line: b.n, t: m.cd }; yield { k: 'm', line: b.n, c: 903 }; yield mv(b.n, false, go(R), { sync: m.f, live: true }); yield { k: 'm', line: b.n, c: 904 }; }
          else yield* peck(R, e, m.cq || 1e6, 1, v => mv(b.n, false, go(v)), v => mv(b.n, true, go(v)), true, m.cd ? { k: 'dwell', line: b.n, t: m.cd } : undefined);
          if (p[dik] !== son) yield mv(b.n, true, go(son));
        }
      }
    }
    else if (has && one < 0) {
      const t = tgt();
      if (m.g === 0) yield mv(b.n, true, t);
      else if (m.g === 1) { ilerleme(); yield mv(b.n, false, t); }
      else if (m.g === 33) { ilerleme(); if (['E', 'K', 'Q'].some(l => get(l))) throw new GErr(b.n, 'COR-100', 'Tek paso dişte E, K ve Q simülatörde yok'); yield mv(b.n, false, t, { thread: true, sync: m.f }); }
      else {
        ilerleme();
        const nx = t.x ?? p.x, nz = t.z ?? p.z, R = mm('R'), I = mm('I'), K = mm('K');
        const rr = R ?? Math.hypot(I ?? 0, K ?? 0); if (R === undefined && Math.abs(Math.hypot(nx / 2 - p.x / 2 - (I ?? 0), nz - p.z - (K ?? 0)) - rr) > 0.02) throw new GErr(b.n, 'COR-008', 'Yay bitiş noktası I/K ile verilen yayın üzerinde değil');
        yield mv(b.n, false, t, { arc: arc(p.x, p.z, nx, nz, rr, m.g === 2, b.n), cw: m.g === 2 });
      }
    }
    for (const c of after) yield { k: 'm', line: b.n, c };
    if (M.includes(98)) {
      const o = get('P'), h = get('H'); if (o === undefined) throw new GErr(b.n, 'COR-023', 'M98 için P program numarası gerekir');
      const txt = env.sub(o); if (txt === null) throw new GErr(b.n, 'COR-002', `O${String(o).padStart(4, '0')} dosyası yok`); if (depth >= 16) throw new GErr(b.n, 'COR-011', 'Alt program çağrısı 16 katı aştı');
      const L = txt.split('\n'), J = L.map((_, j) => j); let at = 0; if (h !== undefined) { at = L.findIndex(l => new RegExp(`^\\s*N0*${h}\\b`, 'i').test(l)); if (at < 0) throw new GErr(b.n, 'COR-207', `O${String(o).padStart(4, '0')} içinde N${h} satırı yok`); }
      let don: number | undefined; for (let k = 0; k < (get('L') ?? 1); k++) { don = (yield* interpret(L, J, env, depth + 1, m, at)).p; p = env.pos(); }
      if (don !== undefined) { i = find(don, b.n, 'COR-017') - 1; continue; }
    }
    if (M.includes(0)) yield { k: 'stop', line: b.n, opt: false };
    if (M.includes(1)) yield { k: 'stop', line: b.n, opt: true };
    if (M.includes(99)) { const n = get('P'); if (depth) return { r: 'ret', p: n }; if (n !== undefined) { i = find(n, b.n, 'COR-017') - 1; continue; } yield { k: 'end', line: b.n, rewind: true }; return { r: 'end' }; }
    if (M.includes(30) || M.includes(2)) { if (depth) return { r: 'ret' }; yield { k: 'end', line: b.n, rewind: M.includes(30) }; return { r: 'end' }; }
  }
  if (depth) throw new GErr(idx[idx.length - 1] ?? 0, 'COR-019', 'Alt program M99 ile bitmiyor');
  yield { k: 'end', line: idx[idx.length - 1] ?? 0, rewind: true };
  return { r: 'end' };
}

function* peck(a: number, e: number, q: number, clr: number, feed: (v: number) => Step, rap: (v: number) => Step, full = false, dip?: Step): Generator<Step> {
  const d = Math.sign(e - a) || -1; let v = a;
  while ((e - v) * d > 1e-6) { v = (e - v) * d <= q ? e : v + d * q; yield feed(v); if ((e - v) * d > 1e-6) { yield rap(full ? a : v - d * clr); if (full) yield rap(v - d * 0.5); } }
  if (dip) yield dip; yield rap(a);
}
/** XZ duzleminde yay; X cap olcusu, merkez yaricap uzayinda. G02 saat yonu (torna arka takim gorunusu). */
export const arc = (x0: number, z0: number, x1: number, z1: number, r: number, cw: boolean, line: number): { cx: number; cz: number; r: number; a0: number; a1: number } => {
  const ax = x0 / 2, bx = x1 / 2, dx = bx - ax, dz = z1 - z0, L = Math.hypot(dx, dz);
  if (!r) throw new GErr(line, 'COR-007', 'Yay yarıçapı 0');
  if (L > 2 * r + 0.01 || L < 1e-9) throw new GErr(line, 'COR-024', `Yay geometrisi hatalı: R${r} ile ${L.toFixed(3)} mm kiriş çizilemez`);
  const h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)), s = cw ? -1 : 1, mx = (ax + bx) / 2, mz = (z0 + z1) / 2;
  // (z, x) duzleminde: +z sag, +x yukari
  const cz = mz + (-dx / L) * h * s, cx = mx + (dz / L) * h * s;
  const a0 = Math.atan2(z0 - cz, ax - cx); let a1 = Math.atan2(z1 - cz, bx - cx);
  // Aci x ekseninden z'ye dogru olculur: (z sag, x yukari) duzleminde bu saat yonudur
  if (cw) { if (a1 <= a0) a1 += Math.PI * 2; } else if (a1 >= a0) a1 -= Math.PI * 2;
  return { cx, cz, r, a0, a1 };
};
