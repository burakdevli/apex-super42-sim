// Tekrar eden mekanik birimler: lineer kizak, vidali mil, servo motor, mentese, kulp.
import type { MatId, Src, V3 } from '../spec/types.ts';
import { alongX, box, comp, cut, cyl, fuse, hexPrism, plate, poly, prism, rev, ring, rot, tr } from './kernel.ts';
import { hexBolt, panHead, shc } from './hardware.ts';
import { bolts, geo, part } from './registry.ts';

export type Axis = 'x' | 'y' | 'z' | 'v';
/** Yerel X boyunca cizilen birimi eksene cevirir. Dikey eksenlerde tasiyici yuzeyi 'y' icin +Z'ye, 'v' icin -X'e bakar. */
export const AX_ROT: Record<Axis, V3> = { x: [0, 0, 0], z: [0, -90, 0], y: [0, 90, 90], v: [0, 0, 90] };
/** Yerel (u, v, w) -> dugum uzayi. */
export const mapAxis = (a: Axis, o: V3, u: number, v: number, w: number): V3 =>
  a === 'x' ? [o[0] + u, o[1] + v, o[2] + w] : a === 'v' ? [o[0] - v, o[1] + u, o[2] + w] : a === 'z' ? [o[0] - w, o[1] + v, o[2] + u] : [o[0] + w, o[1] + u, o[2] + v];
const up = (a: Axis): V3 => (a === 'y' ? [0, 0, 1] : a === 'v' ? [-1, 0, 0] : [0, 1, 0]);

interface RailOpt { id: string; name: string; g: string; node: string; mov: string; axis: Axis; at: V3; len: number; gap: number; car: number[]; carGap: number; src?: Src }

/** Hiwin HGR35/HGH35 olculerinde cift ray + 4 araba. `at`: ray taban orta noktasi. car: araba merkez konumlari (u). */
export const rails = (o: RailOpt): void => {
  const n = Math.max(2, Math.floor((o.len - 40) / 80) + 1), p0 = -((n - 1) * 80) / 2;
  const gr = geo(`ray35x${o.len}`, () => {
    const prof: [number, number][] = [[-17, 0], [17, 0], [17, 8.5], [14.2, 12], [14.2, 17], [17, 20.5], [17, 26], [15.5, 29], [-15.5, 29], [-17, 26], [-17, 20.5], [-14.2, 17], [-14.2, 12], [-17, 8.5]];
    let s = poly(prof).sketchOnPlane('YZ', -o.len / 2).extrude(o.len);
    // YZ duzleminde (y,z) -> bize (z=genislik, y=yukseklik) gerekir
    s = rot(s, -90, [1, 0, 0]);
    const h: any[] = [];
    for (let i = 0; i < n; i++) h.push(tr(rot(fuse(cyl(9, 40), tr(cyl(14, 14), 0, 0, 17)), -90, [1, 0, 0]), p0 + i * 80, -1, 0));
    return cut(s, ...h);
  });
  const gc = geo('araba35', () => {
    let b = box(80, 40, 69, { f: 1.5 });
    const slot = poly([[-18, -21], [18, -21], [18, 4.5], [14.9, 8], [-14.9, 8], [-18, 4.5]]).sketchOnPlane('YZ', -60).extrude(120);
    b = cut(tr(b, 0, 0, 0), rot(slot, -90, [1, 0, 0]));
    const h = [[-25, -25], [25, -25], [-25, 25], [25, 25]].map(([x, z]) => tr(rot(cyl(8.2, 16), -90, [1, 0, 0]), x, 6, z));
    return cut(b, ...h);
  });
  const ge = geo('araba35kapak', () => {
    const b = box(13, 37, 67, { f: 2 });
    const slot = poly([[-18.5, -21], [18.5, -21], [18.5, 5], [15.4, 8.5], [-15.4, 8.5], [-18.5, 5]]).sketchOnPlane('YZ', -60).extrude(120);
    return cut(b, rot(slot, -90, [1, 0, 0]));
  });
  const R = AX_ROT[o.axis], U = up(o.axis), b8 = shc(8, 25);
  for (const s of [0, 1]) {
    const w = (s ? 1 : -1) * o.gap / 2, rid = `${o.id}.ray${s + 1}`;
    part({ id: rid, name: `${o.name} rayı ${s + 1}`, g: o.g, node: o.node, mat: 'taslanmis', geo: gr, pos: mapAxis(o.axis, o.at, 0, 0, w), rot: R, dir: U, dist: 160, src: o.src ?? 'FOY', note: '35 mm lineer kızak rayı. Bilyalı arabalar yalnızca bir eksende harekete izin verir. Ray düzlüğü parça silindirikliğini doğrudan etkiler.' });
    bolts({ id: `${rid}.v`, for: rid, geo: b8.geo, fast: b8.fast, g: o.g, node: o.node, dir: U, at: Array.from({ length: n }, (_, i) => mapAxis(o.axis, o.at, p0 + i * 80, 16, w)), dist: 200 });
    o.car.forEach((u, i) => {
      const cid = `${o.id}.araba${s * o.car.length + i + 1}`;
      part({ id: cid, name: `${o.name} arabası ${s * o.car.length + i + 1}`, g: o.g, node: o.mov, mat: 'celik', geo: gc, pos: mapAxis(o.axis, o.at, u, 28, w), rot: R, dir: U, dist: 110, src: 'FOY', note: 'Bilyalı lineer araba (35 mm). Ön yüklemesi bozulursa takım titrer, yüzeyde dalga izi oluşur.' });
      for (const e of [-1, 1]) part({ id: `${cid}.k${e}`, name: 'Araba kapağı ve keçesi', g: o.g, node: o.mov, mat: 'yesil', geo: ge, pos: mapAxis(o.axis, o.at, u + e * 46.5, 27, w), rot: R, of: cid });
    });
  }
};

/** Araba -> tabla civatalari (tabla sahibine baglanir). */
export const carriageBolts = (o: { for: string; g: string; mov: string; axis: Axis; at: V3; gap: number; car: number[]; top: number }): void => {
  const b = shc(8, 40), at: V3[] = [];
  for (const w of [-o.gap / 2, o.gap / 2]) for (const u of o.car) for (const [a, c] of [[-25, -25], [25, -25], [-25, 25], [25, 25]]) at.push(mapAxis(o.axis, o.at, u + a, o.top, w + c));
  bolts({ id: `${o.for}.av`, for: o.for, geo: b.geo, fast: b.fast, g: o.g, node: o.mov, dir: up(o.axis), at, dist: 140 });
};

/** Servo motor; flans yuzeyi x = 0, govde +X yonunde. */
export const servoGeo = (f: number, len: number): { body: string; cap: string; con: string; shaft: string } => ({
  body: geo(`servo${f}x${len}`, () => {
    const c = f * 0.18;
    const sq = (s: number, k: number): any => poly([[-s + k, -s], [s - k, -s], [s, -s + k], [s, s - k], [s - k, s], [-s + k, s], [-s, s - k], [-s, -s + k]]);
    let b = sq(f / 2, c).sketchOnPlane('YZ', 0).extrude(14);
    b = fuse(b, sq(f / 2 - 7, c).sketchOnPlane('YZ', 12).extrude(len * 0.62));
    const g: any[] = [];
    for (let i = 0; i < 7; i++) g.push(tr(cut(box(4, f + 4, f + 4), box(6, f - 20, f - 20)), 26 + i * (len * 0.62 - 28) / 6.5, 0, 0));
    b = cut(b, ...g);
    for (const [y, z] of ring(4, f * 1.18, 45)) b = cut(b, tr(alongX(cyl(9, 30)), -2, y, z));
    return b;
  }),
  cap: geo(`servokapak${f}x${len}`, () => tr(alongX(rev([[0, 0], [f / 2 - 9, 0], [f / 2 - 9, len * 0.3], [f / 2 - 18, len * 0.36], [0, len * 0.36]])), 13 + len * 0.62, 0, 0)),
  con: geo(`servokonn${f}`, () => fuse(tr(box(30, 26, 30, { f: 3 }), 0, 13, 0), tr(rot(cyl(22, 30, 2), -90, [1, 0, 0]), 0, 24, 0), tr(rot(hexPrism(26, 10), -90, [1, 0, 0]), 0, 34, 0))),
  shaft: geo(`servomil${f}`, () => tr(alongX(cyl(f > 120 ? 24 : 19, 52, 1.5)), -52, 0, 0)),
});

export const servo = (o: { id: string; name: string; g: string; node: string; f: number; len: number; pos: V3; rot: V3; dir: V3; need?: string[]; note: string; src?: Src }): void => {
  const m = servoGeo(o.f, o.len);
  const p = { g: o.g, node: o.node, rot: o.rot };
  part({ ...p, id: o.id, name: o.name, mat: 'siyah', geo: m.body, pos: o.pos, dir: o.dir, dist: 260, need: o.need, note: o.note, src: o.src ?? 'FOY' });
  part({ ...p, id: o.id + '.kapak', name: 'Enkoder kapağı', mat: 'plastik', geo: m.cap, pos: o.pos, of: o.id });
  part({ ...p, id: o.id + '.mil', name: 'Motor mili', mat: 'taslanmis', geo: m.shaft, pos: o.pos, of: o.id });
  // Konnektorler govdenin yerel +Y yuzunde
  const E = o.rot.map(v => v * Math.PI / 180) as V3;
  const lp = (x: number, y: number, z: number): V3 => { const [a, b, c] = eul(E, [x, y, z]); return [o.pos[0] + a, o.pos[1] + b, o.pos[2] + c]; };
  part({ ...p, id: o.id + '.k1', name: 'Güç konnektörü', mat: 'plastik', geo: m.con, pos: lp(o.len * 0.5, o.f / 2 - 9, 0), of: o.id });
  part({ ...p, id: o.id + '.k2', name: 'Enkoder konnektörü', mat: 'plastik', geo: m.con, pos: lp(o.len * 0.82, o.f / 2 - 12, 0), of: o.id });
  const b = shc(8, 25);
  // Civatalar motor tarafindan flansa girer
  bolts({ id: o.id + '.v', for: o.id, geo: b.geo, fast: b.fast, g: o.g, node: o.node, dir: o.dir, at: ring(4, o.f * 1.18, 45).map(([y, z]) => lp(14, y, z)), dist: 120 });
};

/** Three.js 'XYZ' Euler: R = Rx*Ry*Rz. */
export const eul = (e: V3, v: V3): V3 => {
  let [x, y, z] = v; const [a, b, c] = e;
  [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
  [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  return [x, y, z];
};

/** Vidali mil takimi: mil, somun, iki yatak, kaplin. at: mil ekseni orta noktasi. motor yonu +u veya -u. */
export const ballScrew = (o: { id: string; name: string; g: string; node: string; mov: string; axis: Axis; at: V3; len: number; nutU: number; side: 1 | -1; motor: { f: number; len: number; name: string; note: string; rot?: V3; need?: string[] }; base: number; cover?: string }): void => {
  const R = AX_ROT[o.axis], U = up(o.axis), L = o.len, d = 32;
  const gs = geo(`vidalimil${L}`, () => {
    // Bilya yuvalari halka kanal olarak modellenir (hatve 10 mm)
    const pts: [number, number][] = [[0, -L / 2 - 38], [10, -L / 2 - 38], [10, -L / 2], [d / 2, -L / 2]];
    for (let z = -L / 2 + 10; z < L / 2 - 8; z += 10) pts.push([d / 2, z], [d / 2 - 2.2, z + 1.8], [d / 2 - 2.2, z + 4.4], [d / 2, z + 6.2]);
    pts.push([d / 2, L / 2], [10, L / 2], [10, L / 2 + 38], [0, L / 2 + 38]);
    return alongX(rev(pts));
  }, { ang: 0.4 });
  const gn = geo('somun32', () => alongX(cut(fuse(cyl(50, 70, 1.5), tr(cyl(80, 14, 1), 0, 0, 0)), tr(cyl(33, 80), 0, 0, -4), ...ring(6, 65).map(([x, y]) => tr(cyl(9, 20), x, y, -2)))));
  const gb = geo('milyatak', () => {
    const H = 62;
    const b = fuse(box(40, 84, 90, { f: 3 }), tr(box(40, 20, 150, { f: 2 }), 0, -32, 0));
    return cut(b, alongX(tr(cyl(47, 60), 0, 0, -30)), ...[-62, 62].map(z => tr(rot(cyl(11, H), -90, [1, 0, 0]), 0, -60, z)));
  });
  const gr = geo('yatak25', () => alongX(comp([cut(cyl(47, 15, 1), tr(cyl(39, 20), 0, 0, -2)), cut(cyl(30, 15, 1), tr(cyl(20, 20), 0, 0, -2)), ...ring(11, 34.5).map(([x, y]) => tr(cyl(7, 11, 2.5), x, y, 2))])));
  const gk = geo('kaplin', () => alongX(fuse(cut(cyl(55, 24, 1), tr(cyl(20, 30), 0, 0, -2), tr(box(30, 2, 40), 20, 0, 12)), tr(cyl(48, 12), 0, 0, 24), tr(cut(cyl(55, 24, 1), tr(box(30, 2, 40), 20, 0, 12)), 0, 0, 36))));
  const p = { g: o.g, rot: R, node: o.node }, ax = (s: number): V3 => o.axis === 'x' ? [s, 0, 0] : o.axis === 'z' ? [0, 0, s] : [0, s, 0], cov = o.cover ? [o.cover] : [];
  part({ ...p, id: o.id + '.mil', name: `${o.name} vidalı mili Ø32×10`, mat: 'taslanmis', geo: gs, pos: o.at, dir: ax(o.side), dist: L + 220, src: 'FOY', need: [o.id + '.kaplin', o.id + '.braket', o.id + '.yatakA', o.id + '.yatakB', ...ring(6, 65).map((_, i) => `${o.id}.somun.v.${i + 1}`)], note: 'Bilyalı vidalı mil servo dönüşünü doğrusal harekete çevirir. Boşluk oluşursa yön değişiminde ölçü kayar; kontrol ünitesinde boşluk telafisi yapılır.' });
  part({ ...p, node: o.mov, id: o.id + '.somun', name: `${o.name} bilyalı somunu`, mat: 'celik', geo: gn, pos: mapAxis(o.axis, o.at, o.nutU, 0, 0), dir: ax(o.side), dist: L / 2 + 160, need: [o.id + '.mil'], note: 'Ön yüklü bilyalı somun. Tablaya flanştan 6 cıvata ile bağlanır.', src: 'FOY' });
  const b6 = shc(6, 20);
  bolts({ id: o.id + '.somun.v', for: o.id + '.somun', geo: b6.geo, fast: b6.fast, g: o.g, node: o.mov, dir: o.axis === 'x' ? [-1, 0, 0] : o.axis === 'z' ? [0, 0, -1] : [0, -1, 0], at: ring(6, 65).map(([y, z]) => mapAxis(o.axis, o.at, o.nutU, y, z)) });
  for (const s of [-1, 1] as const) {
    const id = `${o.id}.yatak${s > 0 ? 'B' : 'A'}`;
    part({ ...p, id, name: `${o.name} mil yatağı ${s > 0 ? 'B' : 'A'}`, mat: 'dokum', geo: gb, pos: mapAxis(o.axis, o.at, s * (L / 2 + 14), 0, 0), dir: ax(s), dist: 190, need: s === o.side ? [o.id + '.kaplin', o.id + '.braket', ...cov] : [...cov], note: 'Eksenel yükü taşıyan rulman yuvası. Rulman boşluğu tekrarlama hassasiyetini bozar.' });
    part({ ...p, id: id + '.r', name: 'Eğik bilyalı rulman (NSK)', mat: 'celik', geo: gr, pos: mapAxis(o.axis, o.at, s * (L / 2 + 14) - 7, 0, 0), of: id, src: 'FOY' });
    const b10 = shc(10, 40);
    bolts({ id: id + '.v', for: id, geo: b10.geo, fast: b10.fast, g: o.g, node: o.node, dir: U, at: [-62, 62].map(w => mapAxis(o.axis, o.at, s * (L / 2 + 14), -22, w)) });
  }
  const su = o.side * (L / 2 + 34);
  part({ ...p, id: o.id + '.kaplin', name: `${o.name} kaplini`, mat: 'aluminyum', geo: gk, pos: mapAxis(o.axis, o.at, o.side > 0 ? su : su - 60, 0, 0), dir: U, dist: 150, need: [o.id + '.motor'], note: 'Elastik kaplin. Çarpma anında ilk kayan parçadır; kaydıysa referans yeniden alınır.' });
  // Motor braketi
  const gm = geo(`motorbraket${o.motor.f}`, () => cut(fuse(box(96, o.motor.f + 6, o.motor.f + 6, { f: 3 }), tr(box(96, 18, o.motor.f + 60, { f: 2 }), 0, -o.motor.f / 2 + 6, 0)), box(100, o.motor.f - 26, o.motor.f - 26), tr(box(56, 70, o.motor.f + 20, { f: 3 }), 0, o.motor.f / 2, 0)));
  part({ ...p, id: o.id + '.braket', name: `${o.name} motor braketi`, mat: 'dokum', geo: gm, pos: mapAxis(o.axis, o.at, o.side * (L / 2 + 84), 0, 0), dir: U, dist: 120, need: [o.id + '.motor'] });
  const mu = o.side * (L / 2 + 132);
  const rotS: V3 = o.motor.rot ?? (o.side > 0 ? R : o.axis === 'x' ? [0, 180, 0] : o.axis === 'z' ? [0, 90, 0] : [0, -90, -90]);
  const dir: V3 = o.axis === 'x' ? [o.side, 0, 0] : o.axis === 'z' ? [0, 0, o.side] : [0, o.side, 0];
  servo({ id: o.id + '.motor', name: o.motor.name, g: o.g, node: o.node, f: o.motor.f, len: o.motor.len, pos: mapAxis(o.axis, o.at, mu, 0, 0), rot: rotS, dir, need: o.motor.need, note: o.motor.note });
  void o.base;
};

/** Kabin mentesesi (siyah, 4 vida). Yaprak yuzeyi +Z. */
export const hinge = (o: { id: string; for: string; g: string; node?: string; at: V3; rot?: V3; dir: V3 }): void => {
  const g = geo('mentese', () => fuse(cut(tr(box(62, 58, 6, { rv: 4, f: 1 }), 0, 0, 3), ...[[-20, -18], [20, -18], [-20, 18], [20, 18]].map(([x, y]) => tr(cyl(6, 20), x, y, -5))), tr(rot(cyl(11, 58, 1), 90, [1, 0, 0]), 0, 29, 6)));
  part({ id: o.id, name: 'Menteşe', g: o.g, node: o.node, mat: 'siyah', geo: g, pos: o.at, rot: o.rot, dir: o.dir, dist: 80, src: 'FOTO' });
  const b = panHead(5, 12), E = (o.rot ?? [0, 0, 0]).map(v => v * Math.PI / 180) as V3;
  bolts({ id: o.id + '.v', for: o.id, geo: b.geo, fast: b.fast, g: o.g, node: o.node, dir: o.dir, rot: o.rot, mat: 'cinko', at: [[-20, -18], [20, -18], [-20, 18], [20, 18]].map(([x, y]) => { const q = eul(E, [x, y, 6]); return [o.at[0] + q[0], o.at[1] + q[1], o.at[2] + q[2]]; }), dist: 60 });
};

/** Gomme krom kulp. Yuzey +Z. */
export const recessHandle = (id: string, o: { of: string; g: string; node?: string; at: V3; rot?: V3 }): void => {
  part({ id, name: 'Gömme kapı kilidi', g: o.g, node: o.node, mat: 'krom', geo: geo('gommekulp', () => cut(tr(box(36, 112, 5, { rv: 5, f: 1.5 }), 0, 0, 2.5), tr(box(24, 78, 12, { rv: 4 }), 0, -8, 4))), pos: o.at, rot: o.rot, of: o.of });
  part({ id: id + '.dil', name: 'Kilit dili', g: o.g, node: o.node, mat: 'siyahduz', geo: geo('gommedil', () => tr(box(23, 77, 3, { rv: 3 }), 0, -8, 0.5)), pos: o.at, rot: o.rot, of: o.of });
};

/** Sac panel; cevre vidalariyla. Yuzey normali rot ile verilir. */
export const screwRing = (o: { for: string; g: string; node?: string; at: V3; rot?: V3; w: number; h: number; pitch: number; dir: V3; z?: number; d?: number; mat?: MatId; inset?: number }): void => {
  const E = (o.rot ?? [0, 0, 0]).map(v => v * Math.PI / 180) as V3, i = o.inset ?? 14, w = o.w - 2 * i, h = o.h - 2 * i;
  const nx = Math.max(1, Math.round(w / o.pitch)), ny = Math.max(1, Math.round(h / o.pitch)), P: [number, number][] = [];
  for (let k = 0; k <= nx; k++) { const x = -w / 2 + (k * w) / nx; P.push([x, -h / 2], [x, h / 2]); }
  for (let k = 1; k < ny; k++) { const y = -h / 2 + (k * h) / ny; P.push([-w / 2, y], [w / 2, y]); }
  const b = panHead(o.d ?? 5, 12);
  bolts({ id: o.for + '.v', for: o.for, geo: b.geo, fast: b.fast, g: o.g, node: o.node, dir: o.dir, rot: o.rot, mat: o.mat ?? 'cinko', at: P.map(([x, y]) => { const q = eul(E, [x, y, o.z ?? 0]); return [o.at[0] + q[0], o.at[1] + q[1], o.at[2] + q[2]]; }), dist: 70 });
};

export { hexBolt, panHead, shc, plate, prism };
