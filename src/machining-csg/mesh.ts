// Stok govdesinden ucgen ag. Eksen: +X = aynadan disari; on yuz x = 0, govde -X yonunde (x = -s).
import { DM, DS, NT, type Stock } from './stock.ts';

export interface MeshData { pos: Float32Array; nor: Float32Array; idx: Uint32Array; holes: Float32Array }
const TAU = Math.PI * 2;

/** Douglas-Peucker: [s, r] egrisi. */
const rdp = (s: number[], r: number[], tol: number): number[] => {
  const keep = new Uint8Array(s.length); keep[0] = keep[s.length - 1] = 1; const st: [number, number][] = [[0, s.length - 1]];
  while (st.length) { const [a, b] = st.pop()!; if (b - a < 2) continue; const dx = s[b] - s[a], dy = r[b] - r[a], L = Math.hypot(dx, dy) || 1; let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((s[i] - s[a]) * dy - (r[i] - r[a]) * dx) / L; if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } }
  const o: number[] = []; keep.forEach((v, i) => { if (v) o.push(i); }); return o;
};

export const meshStock = (k: Stock, sMax: number, seg = 96): MeshData => {
  const P: number[] = [], N: number[] = [], I: number[] = [], n = Math.min(k.n, Math.ceil(sMax / DS) + 1);
  const v = (x: number, y: number, z: number, a: number, b: number, c: number): number => { P.push(x, y, z); N.push(a, b, c); return P.length / 3 - 1; };
  const cos = Float32Array.from({ length: seg + 1 }, (_, i) => Math.cos((i / seg) * TAU)), sin = Float32Array.from({ length: seg + 1 }, (_, i) => Math.sin((i / seg) * TAU));
  /** (s, r) dogru parcasini dondur. sg: +1 dis, -1 ic yuzey. */
  const band = (s0: number, r0: number, s1: number, r1: number, sg: number, na?: [number, number], nb?: [number, number]): void => {
    if (r0 < 1e-4 && r1 < 1e-4) return;
    const dx = -(s1 - s0), dr = r1 - r0, L = Math.hypot(dx, dr) || 1; const f: [number, number] = [(dr / L) * sg, (-dx / L) * sg];
    const A = na ?? f, B = nb ?? f, b = P.length / 3;
    for (let i = 0; i <= seg; i++) { v(-s0, cos[i] * r0, sin[i] * r0, A[0], cos[i] * A[1], sin[i] * A[1]); v(-s1, cos[i] * r1, sin[i] * r1, B[0], cos[i] * B[1], sin[i] * B[1]); }
    for (let i = 0; i < seg; i++) { const q = b + i * 2; if (sg > 0) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  };
  /** Halka (alin) yuzeyi. */
  const ringf = (s: number, r0: number, r1: number, sg: number): void => { if (r1 - r0 < 1e-3) return; const b = P.length / 3; for (let i = 0; i <= seg; i++) { v(-s, cos[i] * r0, sin[i] * r0, sg, 0, 0); v(-s, cos[i] * r1, sin[i] * r1, sg, 0, 0); } for (let i = 0; i < seg; i++) { const q = b + i * 2; if (sg > 0) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } };
  const curve = (s: number[], r: number[], sg: number): void => {
    const q = rdp(s, r, 0.004), dir = q.slice(1).map((b, i) => { const a = q[i], dx = -(s[b] - s[a]), dr = r[b] - r[a], L = Math.hypot(dx, dr) || 1; return [(dr / L) * sg, (-dx / L) * sg] as [number, number]; });
    const mix = (a: [number, number] | undefined, b: [number, number] | undefined): [number, number] | undefined => { if (!a || !b) return undefined; const c = a[0] * b[0] + a[1] * b[1]; if (c < 0.92) return undefined; const x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y); return [x / L, y / L]; };
    for (let i = 0; i < dir.length; i++) band(s[q[i]], r[q[i]], s[q[i + 1]], r[q[i + 1]], sg, mix(dir[i - 1], dir[i]), mix(dir[i], dir[i + 1]));
  };
  // Dolu araliklar
  let i = 0;
  while (i < n) {
    while (i < n && k.r[i] <= k.b[i] + 1e-3) i++;
    if (i >= n) break; const a = i; while (i < n && k.r[i] > k.b[i] + 1e-3) i++; const b = i - 1;
    if (b - a < 1) continue;
    // Dis yuzey: frezeli ve frezesiz bolumler
    const milled = (j: number): boolean => k.mill.has(Math.floor((j * DS) / DM + 1e-6));
    let j = a;
    while (j <= b) {
      const m = milled(j), j0 = j; while (j <= b && milled(j) === m) j++; const j1 = Math.min(b, j);
      if (!m) { const s: number[] = [], r: number[] = []; for (let q = j0; q <= j1; q++) { s.push(q * DS); r.push(k.r[q]); } if (s.length > 1) curve(s, r, 1); }
      else dense(j0, j1);
    }
    // Ic yuzey
    const s: number[] = [], r: number[] = []; let any = false;
    for (let q = a; q <= b; q++) { s.push(q * DS); r.push(k.b[q]); if (k.b[q] > 0) any = true; }
    if (any && !k.mill.size) curve(s, r, -1); else if (any) curve(s, r, -1);
    face(a, 1); face(b, -1);
  }
  function eff(q: number, t: number): number { const m = k.mill.get(Math.floor((q * DS) / DM + 1e-6)); return m ? Math.min(k.r[q], m[t % NT]) : k.r[q]; }
  function face(q: number, sg: number): void {
    if (!k.mill.has(Math.floor((q * DS) / DM + 1e-6))) { ringf(q * DS, k.b[q], k.r[q], sg); return; }
    const c = P.length / 3; for (let t = 0; t <= NT; t++) { const a = (t / NT) * TAU, R = eff(q, t); v(-q * DS, Math.cos(a) * k.b[q], Math.sin(a) * k.b[q], sg, 0, 0); v(-q * DS, Math.cos(a) * R, Math.sin(a) * R, sg, 0, 0); }
    for (let t = 0; t < NT; t++) { const d = c + t * 2; if (sg > 0) I.push(d, d + 1, d + 2, d + 1, d + 3, d + 2); else I.push(d, d + 2, d + 1, d + 1, d + 2, d + 3); }
  }
  /** Frezeli bolge: satir satir (s, aci) izgarasi, fark normali. Tornalanmamis hucrelerde normal boyu 0,5: golgelendirici torna izini orada cizmez. */
  function dense(j0: number, j1: number): void {
    // Ayni kesitli ardisik satirlari birlestir (altikose cubuk hizli kalsin)
    const rows: number[] = []; let last: Float32Array | undefined;
    for (let q = j0; q <= j1; q += DM / DS) { const m = k.mill.get(Math.floor((q * DS) / DM + 1e-6)); const same = m && m === last && k.r[Math.round(q)] === k.r[Math.round(rows[rows.length - 1])]; if (same && rows.length > 1 && k.mill.get(Math.floor((rows[rows.length - 2] * DS) / DM + 1e-6)) === m && k.r[Math.round(rows[rows.length - 2])] === k.r[Math.round(q)]) rows[rows.length - 1] = q; else rows.push(q); last = m; }
    if (rows[rows.length - 1] < j1) rows.push(j1);
    const st = NT > 0 ? 1 : 1, W = NT / st, base = P.length / 3, R = rows.map(q => Float32Array.from({ length: W }, (_, t) => eff(Math.min(n - 1, Math.round(q)), t * st)));
    rows.forEach((q, y) => { for (let t = 0; t <= W; t++) {
      const a = (t / W) * TAU, r = R[y][t % W], rt = R[y][(t + 1) % W] - R[y][(t - 1 + W) % W], y0 = Math.max(0, y - 1), y1 = Math.min(rows.length - 1, y + 1), rs = (R[y1][t % W] - R[y0][t % W]) / Math.max(1e-6, (rows[y1] - rows[y0]) * DS), da = (2 * TAU) / W;
      const nr = 1, nt = Math.max(-4, Math.min(4, -(rt / da) / Math.max(0.3, r))), ns = Math.max(-4, Math.min(4, rs)), L = Math.hypot(nr, nt, ns), c = Math.cos(a), s = Math.sin(a);
      const u = (r < k.r[Math.min(n - 1, Math.round(q))] - 1e-4 ? 0.5 : 1) / L; v(-q * DS, c * r, s * r, ns * u, (c * nr - s * nt) * u, (s * nr + c * nt) * u);
    } });
    for (let y = 0; y < rows.length - 1; y++) for (let t = 0; t < W; t++) {
      const q = Math.min(n - 1, Math.round(rows[y])), bb = k.b[q] + 1e-3; if (R[y][t] <= bb && R[y + 1][t] <= bb && R[y][(t + 1) % W] <= bb) continue;
      const d = base + y * (W + 1) + t; I.push(d, d + W + 1, d + 1, d + W + 1, d + W + 2, d + 1);
    }
  }
  // Eksen disi delik duvarlari
  const H = new Float32Array(32); k.holes.slice(0, 8).forEach((h, q) => {
    const f = k.front(), sg = 28, R = h.d / 2, tip = h.tip < 180 ? R / Math.tan((h.tip / 2) * (Math.PI / 180)) : 0, e = h.depth - tip, b = P.length / 3; H.set([h.x, h.y, (h.d / 2) * (h.thread ? 0.89 : 0.995), e], q * 4);
    const rough = h.thread > 0 ? 40 : 1;
    for (let y = 0; y <= rough; y++) { const s = f + ((e - f) * y) / rough, rr = h.thread > 0 && y % 2 && s < h.thread ? R * 0.9 : R; for (let t = 0; t <= sg; t++) { const a = (t / sg) * TAU; v(-s, h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr, h.thread ? (y % 2 ? 0.4 : -0.4) : 0, -Math.cos(a), -Math.sin(a)); } }
    for (let y = 0; y < rough; y++) for (let t = 0; t < sg; t++) { const d = b + y * (sg + 1) + t; I.push(d, d + 1, d + sg + 1, d + sg + 1, d + 1, d + sg + 2); }
    const c = v(-h.depth, h.x, h.y, 1, 0, 0), b2 = b + rough * (sg + 1); for (let t = 0; t < sg; t++) I.push(b2 + t, b2 + t + 1, c);
  });
  return { pos: new Float32Array(P), nor: new Float32Array(N), idx: new Uint32Array(I), holes: H };
};
