// G kodu ayristirici ve yorumlayici (torna A tipi). Uretec, NC cekirdegine ilkel is adimlari verir.
export interface Word { l: string; v: number }
export interface Block { n: number; raw: string; skip: boolean; w: Word[] }
export interface ParseErr { line: number; msg: string }

/** Tek satiri ayristirir; hatada Error firlatir. */
export const parseLine = (raw: string, n = 0): Block => {
  let s = raw.replace(/\([^)]*\)/g, '').replace(/;.*$/, '').trim().toUpperCase(); let skip = false;
  if (s.startsWith('/')) { skip = true; s = s.slice(1).trim(); }
  const w: Word[] = []; let i = 0;
  while (i < s.length) {
    if (/[\s,]/.test(s[i])) { i++; continue; }
    if (s[i] === '%' || s[i] === '$') { i = s.length; break; }
    if (!/[A-Z]/.test(s[i])) throw new Error(`"${s[i]}" karakteri beklenmiyor`);
    const m = /^[A-Z]\s*([+-]?(?:\d+\.?\d*|\.\d+))/.exec(s.slice(i));
    if (!m) throw new Error(`"${s[i]}" harfinden sonra sayı yok`);
    w.push({ l: s[i], v: Number(m[1]) }); i += m[0].length;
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
  text.split('\n').forEach((l, i) => { if (/^\s*[$%]/.test(l)) return; try { parseLine(l, i); } catch (x) { e.push({ line: i, msg: (x as Error).message }); } });
  return e;
};

export type P = { x: number; y: number; z: number; c: number };
export type Step =
  | { k: 'move'; line: number; rapid: boolean; to: Partial<P>; f: number; perRev: boolean; arc?: { cx: number; cz: number; r: number; a0: number; a1: number }; comp: boolean; sync?: number; thread?: boolean; live?: boolean }
  | { k: 'dwell'; line: number; t: number } | { k: 'm'; line: number; c: number; p?: number } | { k: 'tool'; line: number; t: number; o: number }
  | { k: 's'; line: number; v: number; css: boolean } | { k: 'smax'; line: number; v: number } | { k: 'wcs'; line: number; i: number } | { k: 'home'; line: number; ax: string }
  | { k: 'stop'; line: number; opt: boolean } | { k: 'line'; line: number } | { k: 'end'; line: number; rewind: boolean };
export class GErr extends Error { line: number; code: string; constructor(line: number, code: string, m: string) { super(m); this.line = line; this.code = code; } }

/** Yorumlayicinin NC'den okudugu canli bilgiler. */
export interface Env { optSkip: () => boolean; pos: () => P; sub: (o: number) => string | null }
interface Modal { g: number; perRev: boolean; css: boolean; comp: boolean; f: number; cyc: number; cq: number; cr: number; cf: number; cz: number; cx: number }

export function* interpret(lines: string[], idx: number[], env: Env, depth = 0, m0?: Modal, start = 0): Generator<Step, 'end' | 'ret', void> {
  const m: Modal = m0 ?? { g: 0, perRev: true, css: false, comp: false, f: 0, cyc: 0, cq: 0, cr: 0, cf: 0, cz: 0, cx: 0 };
  let p = env.pos();
  let g71: { u: number; r: number } = { u: 1, r: 0.5 };
  const blocks = idx.map(i => { try { return parseLine(lines[i], i); } catch (e) { throw new GErr(i, 'COM-008', (e as Error).message); } });
  const find = (n: number, line: number): number => { const k = blocks.findIndex(b => b.w.some(w => w.l === 'N' && w.v === n)); if (k < 0) throw new GErr(line, 'COM-027', `N${n} satırı bulunamadı`); return k; };
  const mv = (line: number, rapid: boolean, to: Partial<P>, x: Partial<Extract<Step, { k: 'move' }>> = {}): Step => { p = { ...p, ...to }; return { k: 'move', line, rapid, to, f: m.f, perRev: m.perRev, comp: m.comp, ...x }; };

  for (let i = start; i < blocks.length; i++) {
    const b = blocks[i];
    if (!b.w.length) continue;
    if (b.skip && env.optSkip()) continue;
    yield { k: 'line', line: b.n };
    const get = (l: string): number | undefined => b.w.find(w => w.l === l)?.v, G = b.w.filter(w => w.l === 'G').map(w => w.v), M = b.w.filter(w => w.l === 'M').map(w => w.v);
    const X = get('X'), Z = get('Z'), Y = get('Y'), Cc = get('C'), Uu = get('U'), Ww = get('W'), Vv = get('V'), Hh = get('H');
    let one = -1;
    for (const g of G) {
      if (g === 0 || g === 1 || g === 2 || g === 3 || g === 32) { m.g = g; m.cyc = 0; }
      else if (g === 98) m.perRev = false; else if (g === 99) m.perRev = true;
      else if (g === 96) m.css = true; else if (g === 97) m.css = false;
      else if (g === 40) m.comp = false; else if (g === 41 || g === 42) m.comp = true;
      else if (g === 90 || g === 92 || g === 94) { m.cyc = g; m.cq = 0; } else if (g === 80) m.cyc = 0;
      else if (g === 83 || g === 84 || g === 87 || g === 88) m.cyc = g;
      else if (g >= 54 && g <= 59) yield { k: 'wcs', line: b.n, i: g - 54 };
      else if ([4, 28, 50, 70, 71, 74, 75, 76].includes(g)) one = g;
      else if (![17, 18, 19, 21, 10].includes(g)) throw new GErr(b.n, 'COM-003', `G${g} bu kontrolde tanımlı değil`);
    }
    const F = get('F'); if (F !== undefined) m.f = F;
    const S = get('S');
    if (S !== undefined) yield one === 50 ? { k: 'smax', line: b.n, v: S } : { k: 's', line: b.n, v: S, css: m.css };
    const T = get('T'); if (T !== undefined) { yield { k: 'tool', line: b.n, t: Math.floor(T / 100), o: T % 100 }; p = env.pos(); }
    // Once mil ve sogutma, sonra hareket
    const before = M.filter(c => ![0, 1, 2, 30, 99, 5, 9, 15, 20, 98].includes(c)), after = M.filter(c => [5, 9, 15, 20].includes(c));
    for (const c of before) yield { k: 'm', line: b.n, c, p: get('P') };
    if (before.some(c => c === 70 || c === 19)) p = env.pos();

    const tgt = (): Partial<P> => {
      const t: Partial<P> = {};
      if (X !== undefined) t.x = X; else if (Uu !== undefined) t.x = p.x + Uu;
      if (Z !== undefined) t.z = Z; else if (Ww !== undefined) t.z = p.z + Ww;
      if (Y !== undefined) t.y = Y; else if (Vv !== undefined) t.y = p.y + Vv;
      if (Cc !== undefined) t.c = Cc; else if (Hh !== undefined) t.c = p.c + Hh;
      return t;
    };
    const has = X !== undefined || Z !== undefined || Y !== undefined || Cc !== undefined || Uu !== undefined || Ww !== undefined || Vv !== undefined || Hh !== undefined;

    if (one === 4) yield { k: 'dwell', line: b.n, t: X ?? Uu ?? (get('P') ?? 0) / 1000 };
    else if (one === 28) { yield { k: 'home', line: b.n, ax: (Uu !== undefined || X !== undefined ? 'X' : '') + (Ww !== undefined || Z !== undefined ? 'Z' : '') + (Vv !== undefined || Y !== undefined ? 'Y' : '') || 'XZ' }; p = env.pos(); }
    else if (one === 71 && get('P') === undefined) g71 = { u: Uu ?? 1, r: get('R') ?? 0.5 };
    else if (one === 71 || one === 70) {
      const a = find(get('P')!, b.n), z = find(get('Q')!, b.n), prof: { x: number; z: number; f: number; n: number }[] = [], s0 = { ...p }; let q = { ...p }, f = m.f;
      for (let k = a; k <= z; k++) {
        const w = blocks[k].w, v = (l: string): number | undefined => w.find(o => o.l === l)?.v, g = w.filter(o => o.l === 'G').map(o => o.v); f = v('F') ?? f;
        const nx = v('X') ?? (v('U') !== undefined ? q.x + v('U')! : q.x), nz = v('Z') ?? (v('W') !== undefined ? q.z + v('W')! : q.z);
        const cw = g.includes(2), ccw = g.includes(3), r = v('R');
        if ((cw || ccw) && r) { const A = arc(q.x, q.z, nx, nz, r, cw, blocks[k].n); for (let j = 1; j <= 12; j++) { const t = A.a0 + ((A.a1 - A.a0) * j) / 12; prof.push({ x: (A.cx + Math.cos(t) * r) * 2, z: A.cz + Math.sin(t) * r, f, n: blocks[k].n }); } }
        else if (nx !== q.x || nz !== q.z) prof.push({ x: nx, z: nz, f, n: blocks[k].n });
        q = { ...q, x: nx, z: nz };
      }
      if (one === 70) {
        const c0 = m.comp, f0 = m.f; if (blocks.slice(a, z + 1).some(k => k.w.some(o => o.l === 'G' && (o.v === 41 || o.v === 42)))) m.comp = true;
        yield mv(prof[0].n, true, { x: prof[0].x });
        for (const k of prof.slice(1)) { m.f = k.f; yield mv(k.n, false, { x: k.x, z: k.z }); }
        m.comp = c0; m.f = f0; yield mv(b.n, true, { x: s0.x }); yield mv(b.n, true, { z: s0.z });
      } else {
        const fu = Uu ?? 0, fw = Ww ?? 0, d = g71.u, pts = [{ x: prof[0].x, z: s0.z }, ...prof];
        // Verilen capta profil hangi Z'de kesilir (monoton artan cap varsayimi)
        const zAt = (x: number): number => { for (let k = 1; k < pts.length; k++) { const A = pts[k - 1], B = pts[k]; if (B.x + fu > x) return (B.x === A.x ? B.z : A.z + ((x - A.x - fu) / (B.x - A.x)) * (B.z - A.z)) + fw; } return pts[pts.length - 1].z + fw; };
        const min = Math.min(...pts.map(k => k.x)) + fu;
        for (let x = s0.x - 2 * d; ; x -= 2 * d) {
          const last = x <= min; if (last) x = min;
          const ze = zAt(x + 1e-6); yield mv(b.n, true, { x });
          if (ze < s0.z - 0.01) { yield mv(b.n, false, { z: ze }); yield mv(b.n, false, { x: x + 2 * g71.r, z: ze + g71.r }); }
          yield mv(b.n, true, { x: x + 2 * g71.r, z: s0.z }); if (last) break;
        }
        yield mv(b.n, true, { x: pts[0].x + fu }); for (const k of prof) yield mv(b.n, false, { x: k.x + fu, z: k.z + fw });
        yield mv(b.n, true, { x: s0.x }); yield mv(b.n, true, { z: s0.z });
        i = Math.max(i, z);
      }
      p = { ...p, x: s0.x, z: s0.z };
    }
    else if (one === 74 && Z === undefined && Ww === undefined) m.cr = get('R') ?? 1;
    else if (one === 74) { const q = (get('Q') ?? 5000) / 1000, z0 = p.z, z1 = Z ?? p.z + Ww!; yield* peck(z0, z1, q, m.cr || 1, z => mv(b.n, false, { z }), z => mv(b.n, true, { z })); }
    else if (one === 75 && X === undefined) m.cr = get('R') ?? 0.5;
    else if (one === 75) { const q = (get('P') ?? 1000) / 1000 * 2, x0 = p.x, st = (get('Q') ?? 0) / 1000, zz = Z ?? p.z, s0 = p.z, dir = Math.sign(zz - s0) || 1; for (let z = s0; ; z += dir * st) { const lastZ = !st || (zz - z) * dir <= 1e-6; if (lastZ && st) z = zz; yield mv(b.n, true, { z }); yield* peck(x0, X!, q, (m.cr || 0.5) * 2, x => mv(b.n, false, { x }), x => mv(b.n, true, { x })); if (lastZ) break; } yield mv(b.n, true, { z: s0 }); }
    else if (one === 76 && X === undefined) { m.cq = (get('Q') ?? 50) / 1000; m.cr = get('R') ?? 0.05; }
    else if (one === 76) {
      const h = (get('P') ?? 650) / 1000, d1 = (get('Q') ?? 200) / 1000, pitch = F!, x0 = p.x, z0 = p.z, xr = X! + 2 * h, rough = h - m.cr; let d = 0;
      for (let k = 1; d < rough - 1e-6; k++) { d = Math.min(rough, Math.max(d + m.cq, d1 * Math.sqrt(k))); yield mv(b.n, true, { x: xr - 2 * d }); yield mv(b.n, false, { z: Z }, { thread: true, sync: pitch }); yield mv(b.n, true, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
      for (let k = 0; k < 2; k++) { yield mv(b.n, true, { x: X! }); yield mv(b.n, false, { z: Z }, { thread: true, sync: pitch }); yield mv(b.n, true, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
    }
    else if (m.cyc && has) {
      const x0 = p.x, z0 = p.z, r = get('R');
      if (m.cyc === 90) { yield mv(b.n, true, { x: X ?? p.x }); yield mv(b.n, false, { z: Z ?? (m.cz || p.z) }); if (Z !== undefined) m.cz = Z; yield mv(b.n, false, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
      else if (m.cyc === 94) { if (Z !== undefined) yield mv(b.n, true, { z: Z }); if (X !== undefined) m.cx = X; yield mv(b.n, false, { x: m.cx }); yield mv(b.n, false, { z: z0 }); yield mv(b.n, true, { x: x0 }); }
      else if (m.cyc === 92) { if (Z !== undefined) m.cz = Z; yield mv(b.n, true, { x: X ?? p.x }); yield mv(b.n, false, { z: m.cz }, { thread: true, sync: m.f }); yield mv(b.n, true, { x: x0 }); yield mv(b.n, true, { z: z0 }); }
      else {
        // Delik cevrimleri: 83/84 eksenel, 87/88 radyal
        const ax = m.cyc < 86, pos: Partial<P> = {}; if (Cc !== undefined) pos.c = Cc; if (Hh !== undefined) pos.c = p.c + Hh; if (Y !== undefined) pos.y = Y;
        if (ax) { if (X !== undefined) pos.x = X; if (Z !== undefined) m.cz = Z; } else { if (Z !== undefined) pos.z = Z; if (X !== undefined) m.cx = X; }
        if (r !== undefined) m.cr = r; if (get('Q') !== undefined) m.cq = get('Q')! / 1000;
        if (Object.keys(pos).length) yield mv(b.n, true, pos);
        const s = ax ? p.z : p.x, e = ax ? m.cz : m.cx, go = (v: number): Partial<P> => (ax ? { z: v } : { x: v });
        if (m.cyc === 84 || m.cyc === 88) { yield mv(b.n, false, go(e), { sync: m.f, live: true }); yield { k: 'm', line: b.n, c: 903 }; yield mv(b.n, false, go(s), { sync: m.f, live: true }); yield { k: 'm', line: b.n, c: 904 }; }
        else yield* peck(s, e, (m.cq || 1000) * (ax ? 1 : 2), 1, v => mv(b.n, false, go(v)), v => mv(b.n, true, go(v)), true);
      }
    }
    else if (has && one !== 50) {
      const t = tgt();
      if (m.g === 0) yield mv(b.n, true, t);
      else if (m.g === 1) { if (!m.f) throw new GErr(b.n, 'COM-012', 'İlerleme (F) verilmedi'); yield mv(b.n, false, t); }
      else if (m.g === 32) yield mv(b.n, false, t, { thread: true, sync: m.f });
      else {
        if (!m.f) throw new GErr(b.n, 'COM-012', 'İlerleme (F) verilmedi');
        const nx = t.x ?? p.x, nz = t.z ?? p.z, R = get('R'), I = get('I'), K = get('K');
        const rr = R ?? Math.hypot(I ?? 0, K ?? 0);
        yield mv(b.n, false, t, { arc: arc(p.x, p.z, nx, nz, rr, m.g === 2, b.n) });
      }
    }
    for (const c of after) yield { k: 'm', line: b.n, c };
    if (M.includes(98)) {
      const o = get('P')!, txt = env.sub(o); if (txt === null) throw new GErr(b.n, 'COM-032', `O${o} alt programı bulunamadı`); if (depth > 4) throw new GErr(b.n, 'COM-033', 'Alt program derinliği aşıldı');
      const L = txt.split('\n'); for (let k = 0; k < (get('L') ?? 1); k++) { yield* interpret(L, L.map((_, j) => j), env, depth + 1, m); p = env.pos(); }
    }
    if (M.includes(0)) yield { k: 'stop', line: b.n, opt: false };
    if (M.includes(1)) yield { k: 'stop', line: b.n, opt: true };
    if (M.includes(99)) { if (depth) return 'ret'; yield { k: 'end', line: b.n, rewind: true }; return 'end'; }
    if (M.includes(30) || M.includes(2)) { yield { k: 'end', line: b.n, rewind: M.includes(30) }; return 'end'; }
  }
  if (!depth) yield { k: 'end', line: idx[idx.length - 1] ?? 0, rewind: true };
  return 'end';
}

function* peck(a: number, e: number, q: number, clr: number, feed: (v: number) => Step, rap: (v: number) => Step, full = false): Generator<Step> {
  const d = Math.sign(e - a) || -1; let v = a;
  while ((e - v) * d > 1e-6) { v = (e - v) * d <= q ? e : v + d * q; yield feed(v); if ((e - v) * d > 1e-6) { yield rap(full ? a : v - d * clr); if (full) yield rap(v - d * 0.5); } }
  yield rap(a);
}
/** XZ duzleminde yay; X cap olcusu, merkez yaricap uzayinda. G02 saat yonu (torna arka takim gorunusu). */
export const arc = (x0: number, z0: number, x1: number, z1: number, r: number, cw: boolean, line: number): { cx: number; cz: number; r: number; a0: number; a1: number } => {
  const ax = x0 / 2, bx = x1 / 2, dx = bx - ax, dz = z1 - z0, L = Math.hypot(dx, dz);
  if (!r || L > 2 * r + 0.01) throw new GErr(line, 'COM-009', `Yay geometrisi hatalı: R${r} ile ${L.toFixed(3)} mm kiriş çizilemez`);
  const h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)), s = cw ? -1 : 1, mx = (ax + bx) / 2, mz = (z0 + z1) / 2;
  // (z, x) duzleminde: +z sag, +x yukari
  const cz = mz + (-dx / L) * h * s, cx = mx + (dz / L) * h * s;
  const a0 = Math.atan2(z0 - cz, ax - cx); let a1 = Math.atan2(z1 - cz, bx - cx);
  // Aci x ekseninden z'ye dogru olculur: (z sag, x yukari) duzleminde bu saat yonudur
  if (cw) { if (a1 <= a0) a1 += Math.PI * 2; } else if (a1 >= a0) a1 -= Math.PI * 2;
  return { cx, cz, r, a0, a1 };
};
