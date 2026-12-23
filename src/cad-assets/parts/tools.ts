// Kesici takimlar ve takim arabasi. Torna kateri: orijin = kesme ucu. Donen/delik takimi: orijin = yuva yuzu, eksen -X.
import { STATIONS } from '../../spec/stations.ts';
import { ACI, CART, DEFAULT_SLOTS, RACK, sapOf, TOOLS, type ToolDef } from '../../spec/tools.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { alongX, box, cut, cyl, fuse, grid, plate, poly, rev, rot, tr, type P2, type RawMesh } from '../kernel.ts';
import { geo, group, node, part } from '../registry.ts';

/** XZ duzleminde (x, z) cokgeni y0..y1 arasinda kalinlastirir. */
const flat = (p: P2[], y0: number, y1: number): any => rot(poly(p.map(([x, z]) => [x, -z])).sketchOnPlane('XY').extrude(y1 - y0), -90, [1, 0, 0]).translate([0, y0, 0]);
const D = Math.PI / 180;
const range = (a: number, b: number, s: number): number[] => { const o: number[] = []; for (let x = a; x < b - 1e-6; x += s) o.push(x); o.push(b); return o; };

/** Helis kanalli takim: x = 0 yuva yuzu, x = L uc. */
const twist = (t: ToolDef, z: number, helix: number, depth: number, fl: number): RawMesh => {
  const R = t.d / 2, L = t.L, th = t.tip ? R / Math.tan((t.tip / 2) * D) : 0, lead = (2 * Math.PI * R) / Math.tan(helix * D);
  const xs = [-20, -0.01, ...range(0, L - th, Math.max(0.5, R * 0.14)), ...(th ? [0.25, 0.5, 0.75, 0.999].map(k => L - th + th * k) : [L - t.r, ...[0.4, 0.75, 1].map(k => L - t.r + t.r * k), L + 0.001])].filter((v, i, a) => !i || v > a[i - 1]);
  const rs = sapOf(t) / 2, bas = L - fl - 1.5;
  return grid(rs > R ? [...xs.filter(x => x < bas - 0.01), bas, bas + 0.02, ...xs.filter(x => x > bas + 0.05)] : xs, 60, (x, a) => {
    if (rs > R && x <= bas) return rs;
    let q = R;
    if (x > L - fl) { const p = (((a / (2 * Math.PI)) * z - ((x / lead) * z)) % 1 + 1) % 1, g = p < 0.5 ? Math.sin(p * 2 * Math.PI) : 0; q = R * (1 - depth * Math.min(1, g * 1.5) - (p >= 0.62 && p < 0.97 ? 0.035 : 0)); }
    if (th && x > L - th) q *= Math.max(0, (L - x) / th);
    if (!th) { if (x > L) q = 0.001; else if (t.r > 0.05 && x > L - t.r) q = Math.min(q, R - t.r + Math.sqrt(Math.max(0, t.r ** 2 - (x - L + t.r) ** 2))); }
    return q;
  });
};
const tap = (t: ToolDef): RawMesh => {
  const R = t.d / 2, L = t.L, p = t.pitch!, th = p * 3, xs = [-20, -0.01, ...range(0, L, p / 5)];
  return grid(xs, 48, (x, a) => {
    if (x < L - t.d * 2.6) return x < L - t.d * 3.2 ? sapOf(t) / 2 : R * 0.72;
    const f = (((x / p) - a / (2 * Math.PI)) % 1 + 1) % 1, s = Math.abs(Math.sin(a * 1.5)) > 0.86 ? 0.62 : 1, c = x > L - th ? 0.74 + 0.26 * ((L - x) / th) : 1;
    return R * Math.min(s, c * (1 - 0.18 * Math.abs(f * 2 - 1)));
  });
};

type Body = [string, MatId, () => any];
const shank = (): any => tr(box(20, 20, 108, { f: 1 }), 13, -10, -89);
const headFlat = (p: P2[], h = 18): any => flat(p, -h, -4.9);
const turning = (t: ToolDef): Body[] => {
  if (t.type === 'torna') {
    const s = t.id === 'cnmg' ? 12.9 : 16.6, a = t.a1! * D, b = t.a2! * D;
    const p1: P2 = [s * Math.cos(a), -s * Math.sin(a)], p2: P2 = [s * Math.cos(b), -s * Math.sin(b)], q: P2 = [p1[0] + p2[0], p1[1] + p2[1]], r = t.r;
    const c0: P2 = [r * (Math.cos(a) + Math.cos(b)) * 0.4, -r * (Math.sin(a) + Math.sin(b)) * 0.4];
    const ins: P2[] = [[p1[0] * r / s * 1.2, p1[1] * r / s * 1.2], p1, q, p2, [p2[0] * r / s * 1.2, p2[1] * r / s * 1.2], c0], m: P2 = [q[0] / 2, q[1] / 2];
    return [
      ['uc', 'karbur', () => cut(flat(ins, -4.76, 0), tr(rot(cyl(4.2, 20), -90, [1, 0, 0]), m[0], -10, m[1]))],
      ['govde', 'oksit', () => fuse(shank(), headFlat([[m[0] * 0.35 + 0.4, m[1] * 0.4], [p1[0] + 1.5, p1[1] - 1], [23, -16], [23, -38], [3, -38], [1.6, p2[1] - 1]]), tr(box(13, 6, 26, { f: 1 }), 14, 1, -32))],
      ['vida', 'cinko', () => tr(rot(cut(cyl(6.4, 2.4, 0.6), tr(cyl(3, 3), 0, 0, 1)), -90, [1, 0, 0]), m[0], -0.6, m[1])],
    ];
  }
  const w = t.d, ins: P2[] = t.type === 'vkanal' ? [[0, 0], [0.2, 0], [3.4, -3.2], [3.4, -9], [-3.2, -9], [-3.2, -3.2]] : t.type === 'dis' ? [[0, 0], [0.1, 0], [3, -5], [3, -13], [-3, -13], [-3, -5]] : [[0, 0], [w, 0], [w - 0.25, -10], [0.25, -10]];
  const wd: P2[] = t.type === 'vkanal' || t.type === 'dis' ? [[-2.6, -5.5], [3, -5.5], [23, -26], [23, -38], [-2, -38]] : [[0.4, -3], [w - 0.4, -3], [w - 0.4, -27], [23, -29], [23, -38], [0.4, -38]];
  return [
    ['uc', 'karbur', () => flat(ins, -4, 0)],
    ['govde', 'oksit', () => fuse(shank(), headFlat(wd, 20), tr(box(Math.max(2, w - 0.6), 5, 22, { f: 0.5 }), Math.max(1.4, w / 2), 1.4, -15), tr(box(18, 7, 14, { f: 1.5 }), 13, 2, -33))],
    ['vida', 'cinko', () => tr(rot(cut(cyl(8.5, 5, 0.6), tr(cyl(4, 6), 0, 0, 2)), -90, [1, 0, 0]), 13, 4, -33)],
  ];
};
/** ER25 pens (dis gorunen kisim). */
const collet = (d: number) => (): any => { let b = cut(alongX(tr(rev([[0, 0], [13, 0], [12, 3], [12, 18], [0, 18]]), 0, 0, -0.5)), alongX(tr(cyl(d, 60), 0, 0, -30))); for (let i = 0; i < 4; i++) b = cut(b, rot(tr(box(8, 30, 0.7), 0, 0, 0), i * 45, [1, 0, 0])); return b; };
/** O25 kovan. */
const sleeve = (d: number) => (): any => cut(alongX(tr(rev([[0, 0], [19, 0], [19, 7], [12.5, 8], [12.5, 104], [0, 104]]), 0, 0, -8)), alongX(tr(cyl(d, 160), 0, 0, -20)), tr(box(60, 6, 20), 60, 12, 0));
const rotary = (t: ToolDef): Body[] => {
  const o: Body[] = [], sl = t.fits[0] === 'delik';
  if (sl) o.push(['kovan', 'celik', sleeve(Math.min(16, Math.max(8, sapOf(t))))]); else if (t.type !== 'aci') o.push(['pens', 'krom', collet(sapOf(t))]);
  if (t.type === 'freze') o.push(['uc', 'oksit', () => twist(t, 4, 35, 0.34, 20)]);
  else if (t.type === 'matkap') o.push(['uc', 'karbur', () => twist(t, 2, 28, 0.42, t.L > 40 ? 62 : 22)]);
  else if (t.type === 'punta') o.push(['uc', 'karbur', () => twist(t, 2, 10, 0.3, 26)]);
  else if (t.type === 'rayba') o.push(['uc', 'taslanmis', () => twist({ ...t, r: 0.4 }, 6, 6, 0.16, 40)]);
  else if (t.type === 'kilavuz') o.push(['uc', 'karbur', () => tap(t)]);
  else if (t.type === 'delikkater') {
    const R = t.d / 2, f = t.min! / 2 - 0.2, L = t.L;
    // Kesme ucu +Z yonunde (Kule 2 X+ tarafi), uc y = 0'da
    o.push(['govde', 'oksit', () => cut(fuse(alongX(tr(cyl(t.d, L + 26), 0, 0, -L + 2.5)), tr(flat([[-L + 0.6, f - 1.2], [-L + 9, f - 2], [-L + 16, R * 0.6], [-L + 16, -R * 0.6], [-L + 2.5, -R * 0.7]], -R * 0.7, -2.5), 0, 0, 0)), tr(box(16, R + 1, t.d + 6), -L + 6, (R + 1) / 2 - 0.02, 0))]);
    o.push(['uc', 'karbur', () => { const s = t.d < 10 ? 5.6 : 8.4; return flat([[-L, f], [-L + s, f - s * Math.sin(5 * D)], [-L + s * 1.09, f - s * 1.08], [-L + s * 0.09, f - s]], -2.4, 0); }]);
  } else if (t.type === 'ickanal' || t.type === 'icprofil') {
    // Ø16 sap, 22 mm uzunlukta Ø8 boyun, ucta yana cikan kesici. Uc +Z yonunde, kesme duzlemi y = 0
    const f = t.ofs!, L = t.L, R = t.d / 2, kanal = t.type === 'ickanal', on = kanal ? 0.4 : -1.2;
    o.push(['govde', 'oksit', () => cut(fuse(alongX(tr(rev([[0, 0], [R, 0], [R, 20 - on], [8, 24 - on], [8, L + 26 - on], [0, L + 26 - on]]), 0, 0, -L + on)), flat([[-L + on, f - 2.6], [-L + on + (kanal ? 1.2 : 3.2), f - 2.6], [-L + 7, R * 0.5], [-L + 7, -R * 0.5], [-L + on, -R * 0.5]], -R * 0.75, -2.4)), tr(box(9, R + 1, t.d + 8), -L + 3, (R + 1) / 2 - 0.02, 0))]);
    o.push(['uc', 'karbur', () => flat(kanal ? [[-L + 0.3, f], [-L + 1.7, f], [-L + 2, f - 0.3], [-L + 1.85, 1.5], [-L + 0.15, 1.5], [-L, f - 0.3]] : [[-L + 0.06, f - 0.01], [-L - 0.05, f - 0.01], [-L - 1.5, f - 1.1], [-L - 1.5, 1], [-L + 2.2, 1], [-L + 2.2, f - 1.5], [-L + 0.27, f - 1.5]], -2.4, 0)]);
  } else if (t.type === 'aci') {
    // Egik mil: (-a, 0, 0) noktasindan (-c, 0, -c) yonunde; govde, mil burnu ve ER16 somunu ayni eksende
    const egik = (b: any): any => tr(rot(alongX(b), 135, [0, 1, 0]), -ACI.a, 0, 0);
    o.push(['govde', 'aluminyum', () => fuse(alongX(tr(cyl(44, 24, 2), 0, 0, -10)), tr(box(38, 46, 42, { rv: 8, f: 3 }), -20, 0, 0), egik(tr(cyl(36, 26, 2), 0, 0, -6)))]);
    o.push(['somun', 'oksit', () => egik(tr(cut(cyl(28, 11, 1), tr(cyl(12, 40), 0, 0, -10), ...[0, 60, 120].map(a => rot(tr(box(40, 5, 5), 0, 0, 9), a, [0, 0, 1]))), 0, 0, 20))]);
    const don = (m: RawMesh): RawMesh => { const c = ACI.c; for (const k of ['positions', 'normals'] as const) { const a = m[k], off = k === 'positions' ? ACI.a : 0; for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c - z * c - off; a[i + 2] = x * c + z * c; } } return m; };
    o.push(['uc', 'karbur', () => don(t.pitch ? tap({ ...t, L: ACI.L, sap: 6 }) : twist({ ...t, L: ACI.L }, 2, 28, 0.4, 20))]);
  }
  return o;
};

export default (): void => {
  const g = 'takim';
  group({ id: g, name: 'Kesici takımlar', dir: [0, 1, 0], dist: 0, note: '18 yuva: 5 kater, 8 canlı takım, 5 delik takımı.' });
  // Takim arabasi (fotograftaki celik tezgah arabasi)
  const W = 640, dp = 420, H = 860, c: V3 = [CART.x, 0, CART.z];
  part({ id: 'araba.tabla', name: 'Takım arabası tablası', g, node: 'makine', mat: 'siyah', pos: [c[0], H - 30, c[2]], src: 'FOTO', dir: [0, 1, 0], dist: 100, note: 'Takılı olmayan takımlar burada bekler.', geo: geo('arabatabla', () => cut(box(W, 40, dp, { rv: 8, f: 2 }), tr(box(W - 12, 34, dp - 12), 0, 6, 0))) });
  part({ id: 'araba.mat', name: 'Kauçuk takım matı', g, node: 'makine', mat: 'kaucuk', pos: [c[0], H - 38, c[2]], of: 'araba.tabla', geo: geo('arabamat', () => box(W - 14, 12, dp - 14, { rv: 3 })) });
  part({ id: 'araba.iskelet', name: 'Araba iskeleti', g, node: 'makine', mat: 'siyah', pos: [c[0], 0, c[2]], of: 'araba.tabla', geo: geo('arabaiskelet', () => fuse(...[-1, 1].flatMap(a => [-1, 1].map(b => tr(box(32, H - 150, 32, { rv: 3 }), a * (W / 2 - 18), (H - 150) / 2 + 100, b * (dp / 2 - 18)))), tr(box(W, 24, dp, { rv: 4 }), 0, 200, 0), tr(box(W, 24, dp, { rv: 4 }), 0, 520, 0))) });
  for (const [i, [a, b]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) part({ id: `araba.teker${i}`, name: 'Tekerlek', g, node: 'makine', mat: 'kaucuk', pos: [c[0] + a * (W / 2 - 18), 50, c[2] + b * (dp / 2 - 18)], of: 'araba.tabla', geo: geo('teker', () => tr(rot(cyl(96, 30, 5), 0, [0, 0, 1]), 0, 0, -15)) });

  const where = new Map<string, number>(Object.entries(DEFAULT_SLOTS).filter(([, v]) => v).map(([k, v]) => [v!, Number(k)]));
  TOOLS.forEach((t, i) => {
    const rn = `raf.${t.id}`, col = i % RACK.cols, row = Math.floor(i / RACK.cols);
    node({ id: rn, parent: 'makine', pos: [RACK.x + col * RACK.dx, RACK.y + (t.fits[0] === 'torna' ? 22 : 0), RACK.z + row * 170 + (t.fits[0] === 'torna' ? 60 : 0)], kind: 'fix' });
    const st = where.get(t.id), S = STATIONS.find(s => s.no === st), bodies = t.fits[0] === 'torna' ? turning(t) : rotary(t);
    // Rafta donel takimlar ucu yukari durur: -X -> +Y
    const rackRot: V3 = t.fits[0] === 'torna' ? [0, 0, 0] : [0, 0, -90];
    bodies.forEach(([k, m, f], j) => part({ id: j ? `t.${t.id}.${k}` : `t.${t.id}`, name: j ? `${t.name} — ${k}` : t.name, g, mat: m, geo: geo(`t.${t.id}.${k}`, f), node: S ? S.node : rn, pos: [0, 0, 0], rot: S ? S.rot : rackRot, ...(j ? { of: `t.${t.id}` } : { dir: (t.fits[0] === 'torna' ? [0, 0, 1] : [-1, 0, 0]) as V3, dist: 150, src: 'VARSAYIM' as const, note: t.note }) }));
  });
  void plate;
};
