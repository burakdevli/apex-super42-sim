// Parametrik CAD cekirdegi. Olculer mm. Yalnizca derleme aninda calisir (Node + OpenCascade).
import * as r from 'replicad';

export type Solid = any;
export type P2 = [number, number];
export type P3 = [number, number, number];
export interface RawMesh { positions: number[]; normals: number[]; indices: number[] }

/** Merkezli yuvarlatilmis dikdortgen cizimi. */
export const rr = (w: number, h: number, rad = 0): any =>
  rad > 0 ? r.drawRoundedRectangle(w, h, Math.min(rad, w / 2 - 0.01, h / 2 - 0.01)) : r.drawRectangle(w, h);

export const poly = (pts: P2[]): any => {
  let d: any = r.draw(pts[0]);
  for (let i = 1; i < pts.length; i++) d = d.lineTo(pts[i]);
  return d.close();
};

export interface Hole { x: number; y: number; d?: number; w?: number; h?: number; r?: number; pts?: P2[] }

const cutHoles = (d: any, holes: Hole[]): any => {
  for (const h of holes) {
    const c = h.pts ? poly(h.pts) : h.d ? r.drawCircle(h.d / 2) : rr(h.w!, h.h!, h.r ?? 0);
    d = d.cut(c.translate(h.x, h.y));
  }
  return d;
};

/** Ust ve alt cevre kenarlarini guvenli sekilde yuvarlat. OCC basarisiz olursa pah dener. */
export const soften = (s: Solid, f: number, find: (e: any) => any): Solid => {
  if (f <= 0) return s;
  try { return s.fillet(f, find); } catch { /* asagida pah denenir */ }
  try { return s.chamfer(f * 0.8, find); } catch { return s; }
};

/** XY duzleminde sac/plaka; z = 0..t. */
export const plate = (w: number, h: number, t: number, o: { r?: number; holes?: Hole[]; f?: number; fb?: number } = {}): Solid => {
  let s: Solid = cutHoles(rr(w, h, o.r ?? 0), o.holes ?? []).sketchOnPlane('XY').extrude(t);
  if (o.f) s = soften(s, o.f, (e: any) => e.inPlane('XY', t));
  if (o.fb) s = soften(s, o.fb, (e: any) => e.inPlane('XY', 0));
  return s;
};

/** Serbest profil ekstruzyonu; XY'de cizilir, z = 0..t. */
export const prism = (pts: P2[], t: number, o: { holes?: Hole[]; f?: number; rv?: number } = {}): Solid => {
  let s: Solid = cutHoles(poly(pts), o.holes ?? []).sketchOnPlane('XY').extrude(t);
  if (o.rv) s = soften(s, o.rv, (e: any) => e.inDirection('Z'));
  if (o.f) s = soften(s, o.f, (e: any) => e.either([(q: any) => q.inPlane('XY', t), (q: any) => q.inPlane('XY', 0)]));
  return s;
};

/** Merkezi orijinde kutu. rv: dikey kenar radyusu, f: ust/alt kenar radyusu. */
export const box = (x: number, y: number, z: number, o: { rv?: number; f?: number } = {}): Solid => {
  let s: Solid = rr(x, y, o.rv ?? 0).sketchOnPlane('XY', -z / 2).extrude(z);
  if (o.f) s = soften(s, o.f, (e: any) => e.either([(q: any) => q.inPlane('XY', z / 2), (q: any) => q.inPlane('XY', -z / 2)]));
  return s;
};

/** [yaricap, z] noktalarindan Z ekseni etrafinda donel govde. */
export const rev = (pts: P2[]): Solid => {
  let d: any = r.draw(pts[0]);
  for (let i = 1; i < pts.length; i++) d = d.lineTo(pts[i]);
  return d.close().sketchOnPlane('XZ').revolve([0, 0, 1]);
};

/** Pahli silindir; eksen Z, z = 0..l. */
export const cyl = (d: number, l: number, ch = 0, bore = 0): Solid => {
  const R = d / 2, c = Math.min(ch, R * 0.6, l * 0.45), b = bore / 2;
  const o: P2[] = c > 0 ? [[R - c, 0], [R, c], [R, l - c], [R - c, l]] : [[R, 0], [R, l]];
  return rev([[b, 0], ...o, [b, l]]);
};

export const tr = (s: Solid, x: number, y: number, z: number): Solid => s.translate([x, y, z]);
export const rot = (s: Solid, deg: number, axis: P3, at: P3 = [0, 0, 0]): Solid => s.rotate(deg, at, axis);
/** Z eksenli govdeyi X eksenine yatirir (z -> x). */
export const alongX = (s: Solid): Solid => rot(s, 90, [0, 1, 0]);
/** Z eksenli govdeyi Y eksenine diker (z -> y). */
export const alongY = (s: Solid): Solid => rot(s, -90, [1, 0, 0]);
export const fuse = (...a: Solid[]): Solid => a.reduce((p, c) => p.fuse(c));
export const cut = (a: Solid, ...b: Solid[]): Solid => b.reduce((p, c) => p.cut(c), a);
export const hexPrism = (af: number, l: number, z = 0): Solid => r.drawPolysides(af / Math.sqrt(3), 6).sketchOnPlane('XY', z).extrude(l);
export const comp = (list: Solid[]): Solid => r.makeCompound(list);

/** Dairesel dizi konumlari. */
export const ring = (n: number, d: number, a0 = 0): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = (a0 + (i * 360) / n) * Math.PI / 180; return [Math.cos(a) * d / 2, Math.sin(a) * d / 2]; });

/** Yarik (panjur) dizisi. */
export const louvers = (cx: number, cy: number, nx: number, ny: number, px: number, py: number, w: number, h: number): Hole[] => {
  const o: Hole[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    o.push({ x: cx + (i - (nx - 1) / 2) * px + (j % 2 ? px / 4 : -px / 4), y: cy + (j - (ny - 1) / 2) * py, w, h, r: h / 2 - 0.05 });
  return o;
};

/** Hortum/kablo: Catmull-Rom yol boyunca boru; ribs > 0 ise oluklu. */
export const hose = (pts: P3[], d: number, o: { seg?: number; sides?: number; rib?: number; ribPitch?: number } = {}): RawMesh => {
  const sides = o.sides ?? 12, P: P3[] = [];
  const cr = (a: number, b: number, c: number, e: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t);
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) len += Math.hypot(...pts[i].map((v, k) => v - pts[i + 1][k]) as P3);
  const step = o.rib ? (o.ribPitch ?? d * 0.35) / 2 : Math.max(d * 0.8, len / 90);
  const per = Math.max(4, Math.min(o.seg ?? 400, Math.ceil(len / step / (pts.length - 1))));
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < per; s++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)], t = s / per;
    P.push([0, 1, 2].map(k => cr(a[k], b[k], c[k], e[k], t)) as P3);
  }
  P.push(pts[pts.length - 1]);
  const m: RawMesh = { positions: [], normals: [], indices: [] };
  let N: P3 = [0, 0, 0];
  const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  P.forEach((p, i) => {
    const q = P[Math.min(P.length - 1, i + 1)], w = P[Math.max(0, i - 1)];
    const T = nrm([q[0] - w[0], q[1] - w[1], q[2] - w[2]]);
    if (i === 0) N = nrm(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    else { const k = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N = nrm([N[0] - T[0] * k, N[1] - T[1] * k, N[2] - T[2] * k]); }
    const B = cross(T, N), R = d / 2 - (o.rib && i % 2 ? o.rib : 0);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2, c = Math.cos(a), e = Math.sin(a);
      const n: P3 = [N[0] * c + B[0] * e, N[1] * c + B[1] * e, N[2] * c + B[2] * e];
      m.positions.push(p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R); m.normals.push(...n);
    }
    if (i) for (let s = 0; s < sides; s++) {
      const a = (i - 1) * sides + s, b = (i - 1) * sides + ((s + 1) % sides), c = i * sides + s, e = i * sides + ((s + 1) % sides);
      m.indices.push(a, c, b, b, c, e);
    }
  });
  for (const [k, sgn] of [[0, -1], [P.length - 1, 1]] as const) {
    const q = P[Math.min(P.length - 1, k + 1)], w = P[Math.max(0, k - 1)], T = nrm([q[0] - w[0], q[1] - w[1], q[2] - w[2]]);
    const base = m.positions.length / 3;
    for (let s = 0; s < sides; s++) { const j = (k * sides + s) * 3; m.positions.push(m.positions[j], m.positions[j + 1], m.positions[j + 2]); m.normals.push(T[0] * sgn, T[1] * sgn, T[2] * sgn); }
    for (let s = 1; s < sides - 1; s++) sgn > 0 ? m.indices.push(base, base + s, base + s + 1) : m.indices.push(base, base + s + 1, base + s);
  }
  return m;
};

/** Helis yol (yay, spiral hortum). */
export const helix = (d: number, pitch: number, turns: number, perTurn = 14): P3[] =>
  Array.from({ length: Math.ceil(turns * perTurn) + 1 }, (_, i) => { const a = (i / perTurn) * Math.PI * 2; return [Math.cos(a) * d / 2, Math.sin(a) * d / 2, (i / perTurn) * pitch]; });

/** (boy, aci) izgarasindan kapali donel ag; r(x, a) yaricap, eksen -X. Normaller sayisal. */
export const grid = (xs: number[], sides: number, r: (x: number, a: number) => number): RawMesh => {
  const m: RawMesh = { positions: [], normals: [], indices: [] }, n = xs.length, P: number[] = [];
  for (const x of xs) for (let s = 0; s < sides; s++) { const a = (s / sides) * Math.PI * 2, q = Math.max(0.001, r(x, a)); P.push(-x, Math.cos(a) * q, Math.sin(a) * q); }
  const N = new Float64Array(P.length);
  const tri = (a: number, b: number, c: number): void => {
    m.indices.push(a, b, c);
    const u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i * 3 + k] += w[k];
  };
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = i * sides + s, b = i * sides + ((s + 1) % sides), c = a + sides, d = b + sides; tri(a, c, b); tri(b, c, d); }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; m.normals.push(N[i] / l, N[i + 1] / l, N[i + 2] / l); }
  m.positions = P;
  return m;
};
