// Kule 2: sag onde dik kolon. Z yerde, X2 dikey; alt alta 5 adet O25 delik takimi aynaya bakar (FOTO 23.12.2026).
import { AX, FACE_X, T2 } from '../../spec/layout.ts';
import { STATIONS, T2_FRONT } from '../../spec/stations.ts';
import type { V3 } from '../../spec/types.ts';
import { ballScrew, carriageBolts, rails } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, box, cut, cyl, fuse, poly, rot, tr } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'kule2', M = 'makine', U: V3 = [0, 1, 0], F: V3 = [0, 0, 1], L: V3 = [-1, 0, 0];
  group({ id: g, name: 'Kule 2 (X, Z delik takımları)', dir: [0, 1, 0], dist: 0, note: 'Sağ öndeki dik kolon beş adet Ø25 delik takımı taşır. Takımı X2 yukarı aşağı kayarak seçer; parçaya alından yaklaşır ve Kule 1 ile aynı anda çalışabilir.' });
  node({ id: 't2z', parent: M, pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 't2x', parent: 't2z', pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
  node({ id: 't2k1', parent: 't2z', pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
  node({ id: 't2k3', parent: M, pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' }); node({ id: 't2k4', parent: M, pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });

  // Z ekseni
  const cx = 175, zb = T2.screwZ, zc = 485, zAt: V3 = [370, T2.railY, zb], uz = cx - zAt[0];
  rails({ id: 'z2', name: 'Kule 2 Z', g, node: M, mov: 't2z', axis: 'x', at: zAt, len: 700, gap: 290, car: [uz - 90, uz + 90], carGap: 180 });
  ballScrew({ id: 'z2v', name: 'Kule 2 Z', g, node: M, mov: 't2z', axis: 'x', at: [350, T2.railY + 24, zb], len: 620, nutU: -150, side: 1, base: 0, cover: 'k2koruk', motor: { f: 130, len: 210, name: 'Kule 2 Z servo motoru 2,4 kW', note: 'Matkap ilerlemesini verir. Aşırı yükte servo alarmı matkabın körlendiğini gösterir.' } });
  part({ id: 'z2tabla', name: 'Kule 2 Z tablası', g, node: 't2z', mat: 'gri', pos: [cx, 788, zb], dir: U, dist: 200, need: ['x2kolon'], src: 'VARSAYIM', note: 'Kule 2 boyuna tablası; dik kolonu taşır.', geo: geo('z2tabla', () => cut(box(300, 80, 430, { rv: 14, f: 4 }), tr(box(180, 40, 240, { rv: 12 }), 0, -40, 0))) });
  carriageBolts({ for: 'z2tabla', g, mov: 't2z', axis: 'x', at: [zAt[0], 0, zb], gap: 290, car: [uz - 90, uz + 90], top: 828 });

  // Dik kolon ve X ekseni (dunya +Y)
  part({ id: 'x2kolon', name: 'Kule 2 kolonu', g, node: 't2z', mat: 'gri', pos: [160, 828, zc], dir: U, dist: 420, need: ['x2.ray1', 'x2.ray2', 'x2v.mil', 'x2v.yatakA', 'x2v.yatakB', 'x2v.braket'], src: 'VARSAYIM', note: 'Dik X raylarını taşıyan döküm kolon. Eğilirse matkap eksenden kaçar.', geo: geo('x2kolon', () => {
    const b = fuse(tr(box(264, 32, 400, { rv: 10, f: 3 }), 14, 16, 15), tr(box(200, 556, 300, { rv: 10, f: 4 }), 0, 294, 0));
    return cut(b, tr(box(36, 600, 110), -88, 330, 0), tr(box(130, 420, 220, { rv: 20 }), 30, 300, 0));
  }) });
  const b12u = shc(12, 50);
  bolts({ id: 'x2kolon.v', for: 'x2kolon', geo: b12u.geo, fast: b12u.fast, g, node: 't2z', dir: U, at: [[40, -168], [160, -168], [280, -168], [40, 198], [160, 198], [280, 198]].map(([x, z]) => [x + 10, 860, zc + z] as V3) });
  rails({ id: 'x2', name: 'Kule 2 X', g, node: 't2z', mov: 't2x', axis: 'v', at: [60, AX.y, zc], len: 500, gap: 200, car: [-80, 80], carGap: 160 });
  ballScrew({ id: 'x2v', name: 'Kule 2 X', g, node: 't2z', mov: 't2x', axis: 'v', at: [36, AX.y + 10, zc], len: 420, nutU: -10, side: 1, base: 0, cover: 'k2koruk', motor: { f: 130, len: 210, rot: [0, 180, 90], name: 'Kule 2 X servo motoru 2,4 kW (frenli)', note: 'Delik takımını seçer ve delik tornalarken paso verir. Eksen dikey olduğu için frenlidir.' } });
  part({ id: 'x2tabla', name: 'Kule 2 X tablası', g, node: 't2x', mat: 'celik', pos: [-3, 1132.5, zc], dir: L, dist: 260, need: ['delikplaka', 'delikcita', 'k2koruk'], src: 'FOTO', note: 'Takım plakasının cıvatalandığı taşlanmış dik tabla.', geo: geo('x2tabla', () => box(30, 375, 326, { f: 1.5 })) });
  carriageBolts({ for: 'x2tabla', g, mov: 't2x', axis: 'v', at: [0, AX.y, zc], gap: 200, car: [-80, 80], top: 18 });

  // Takim blogu, plaka ve ayar citasi
  const bx = FACE_X + T2_FRONT, S = STATIONS.filter(s => s.tower === 2);
  part({ id: 'delikblok', name: 'Delik takımı bloğu (5 × Ø25)', g, node: 't2x', mat: 'oksit', pos: [bx, AX.y, AX.z], dir: L, dist: 300, src: 'FOTO', note: 'Alt alta beş adet Ø25 yuva, 50 mm aralık. Yuva ekseni fener mili ekseniyle çakışmazsa matkap büyük deler.',
    geo: geo('delikblok', () => {
      let b = tr(box(72, 260, 56, { f: 1.5 }), 36, 0, 0);
      for (const s of S) { b = cut(b, tr(alongX(cyl(25.02, 200)), -20, s.o[1], 0)); for (const x of [18, 54]) b = cut(b, tr(cyl(8.4, 40), x, s.o[1], 8)); }
      for (const y of [-75, -25, 25, 75]) b = cut(b, tr(alongX(cyl(19.5, 40)), -12, y, 0), tr(alongX(cyl(13, 120)), -10, y, 0));
      return b;
    }) });
  const b12 = shc(12, 60), b12p = shc(12, 50), b8 = shc(8, 16), b10l = shc(10, 90);
  bolts({ id: 'delikblok.v', for: 'delikblok', geo: b12.geo, fast: b12.fast, g, node: 't2x', dir: L, dist: 220, at: [-75, -25, 25, 75].map(y => [bx + 28, AX.y + y, AX.z] as V3) });
  part({ id: 'delikplaka', name: 'Delik takımı plakası', g, node: 't2x', mat: 'oksit', pos: [bx + 56, AX.y, AX.z + 113], dir: L, dist: 220, need: ['delikblok'], src: 'FOTO', note: 'Dokuz M12 cıvata ile X tablasına bağlanır. Cıvatalar gevşetilip ayar cıvatalarıyla itilerek yuva ekseni fener miline hizalanır.', geo: geo('delikplaka', () => cut(box(32, 260, 170, { f: 1.5 }), ...[-70, 60].flatMap(y => [-28, 28].map(z => tr(alongX(cyl(8.5, 60)), -30, y, z))))) });
  const at9: V3[] = [-95, 0, 95].flatMap(y => [56, 113, 170].map(z => [bx + 37, AX.y + y, AX.z + z] as V3)), pul = geo('pul12', () => alongX(cut(cyl(24, 3, 0.5), tr(cyl(13, 10), 0, 0, -3))));
  bolts({ id: 'delikplaka.v', for: 'delikplaka', geo: b12p.geo, fast: b12p.fast, g, node: 't2x', dir: L, src: 'FOTO', dist: 180, at: at9 });
  at9.forEach((p, i) => part({ id: `delikplaka.p${i + 1}`, name: 'Pul M12', g, node: 't2x', mat: 'cinko', pos: p, of: `delikplaka.v.${i + 1}`, geo: pul }));
  part({ id: 'delikcita', name: 'Ayar çıtası', g, node: 't2x', mat: 'oksit', pos: [bx + 52, AX.y, AX.z + 227], dir: L, dist: 180, src: 'FOTO', note: 'İki uzun cıvatası takım plakasını iterek yuva eksenini ayarlar.', geo: geo('delikcita', () => cut(box(40, 250, 28, { f: 1.5 }), ...[-104, 104].map(y => tr(cyl(10.4, 60), -2, y, -30)))) });
  bolts({ id: 'delikcita.a', for: 'delikcita', geo: b10l.geo, fast: b10l.fast, g, node: 't2x', dir: F, src: 'FOTO', name: 'Eksen ayar cıvatası M10', dist: 140, at: [-104, 104].map(y => [bx + 50, AX.y + y, AX.z + 288] as V3) });
  bolts({ id: 'delikcita.v', for: 'delikcita', geo: b12p.geo, fast: b12p.fast, g, node: 't2x', dir: L, src: 'FOTO', at: [-44, 44].map(y => [bx + 32, AX.y + y, AX.z + 227] as V3) });
  S.forEach((s, k) => {
    node({ id: s.node, parent: 't2x', pos: [FACE_X + s.o[0], AX.y + s.o[1], AX.z + s.o[2]], kind: 'fix' });
    for (const [i, x] of [18, 54].entries()) part({ id: `delik.s${k + 1}.${i + 1}`, name: `Kovan sıkma cıvatası T${s.no}`, g, node: 't2x', mat: 'oksit', geo: b8.geo, fast: { ...b8.fast, torque: 20 }, pos: [bx + x, AX.y + s.o[1], AX.z + 28], rot: [0, 0, 0], dir: F, dist: 60, src: 'FOTO' });
  });

  // Dikey teleskopik kapaklar: on (-X) yuz ve iki yan
  const kap = (id: string, nm: string, nd: string, y0: number, y1: number, x0: number, x1: number, w: number, o: { lid?: boolean; dir: V3; dist: number; need?: string[] }): void => {
    part({ id, name: nm, g, node: nd, mat: 'paslanmaz', src: 'FOTO', pos: [x0, (y0 + y1) / 2, zc], dir: o.dir, dist: o.dist, need: o.need, note: 'Dikey X raylarını ve vidalı mili talaştan korur.', geo: geo(id, () => {
      const h = y1 - y0, d = x1 - x0; return fuse(cut(tr(box(d, h, w), d / 2, 0, 0), tr(box(d, h + (o.lid ? 0 : 4), w - 3), d / 2 + 1.5, o.lid ? -1.5 : 0, 0)), tr(box(2, 5, w), -0.8, -h / 2 + 2.5, 0));
    }) });
  };
  kap('k2koruk.u2', 'Kule 2 üst kapak kademesi 3', 't2x', 1316, 1490, -18, 200, 326, { dir: L, dist: 300 });
  kap('k2koruk.u1', 'Kule 2 üst kapak kademesi 2', 't2k1', 1375, 1545, -23, 206, 334, { dir: L, dist: 340 });
  kap('k2koruk.a2', 'Kule 2 alt etek', 't2x', 892, 949, -18, 20, 326, { dir: L, dist: 220 });
  kap('k2koruk.a1', 'Kule 2 alt kapak kademesi 1', 't2k1', 837, 960, -22.5, 20, 334, { dir: L, dist: 260 });
  kap('k2koruk.a0', 'Kule 2 alt kapak kademesi 2', 't2z', 782, 905, -27, 20, 342, { dir: L, dist: 300 });
  // Z2 yolunun cati bicimli zemin kapaklari: kolona yakin kademe digerlerini orter
  const cati = (i: number, id: string, nd: string): void => {
    const e = i * 3, O: [number, number][] = [[730 + e, 640], [676 + e, 746 + e], [500, 777 + e], [318 - e, 746 + e], [298 - e, 690]], I: [number, number][] = [[728 + e, 636], [674.6 + e, 744.4 + e], [500, 775 + e], [319.6 - e, 744.4 + e], [300 - e, 686]];
    part({ id, name: `Kule 2 zemin kapağı ${i + 1}`, g, node: nd, mat: 'paslanmaz', src: 'FOTO', pos: [-105, 0, 0], dir: U, dist: 200 + i * 30, need: i === 3 ? undefined : [`k2koruk.z${i + 2}`], note: 'Çatı biçimli teleskopik sac; talaş iki yana kayar. Üstüne basılırsa bel verir ve Z2 zorlanır.', geo: geo(id, () => {
      // Profil (z, y): XY duzleminde (-z, y) cizilip +X boyunca cevrilir
      const f = (P: [number, number][], len: number): any => rot(poly(P.map(([z, y]) => [-z, y] as [number, number])).sketchOnPlane('XY', 0).extrude(len), 90, [0, 1, 0]);
      return cut(f(O, 130), tr(f(I, 140), -5, 0, 0));
    }) });
  };
  cati(0, 'k2koruk.z1', M); cati(1, 'k2koruk.z2', 't2k3'); cati(2, 'k2koruk.z3', 't2k4'); cati(3, 'k2koruk.z4', 't2z');
  kap('k2koruk', 'Kule 2 teleskopik koruma', 't2z', 1430, 1760, -28, 290, 342, { lid: true, dir: U, dist: 420, need: ['k2koruk.u1', 'k2koruk.u2', 'k2koruk.a0', 'k2koruk.a1', 'k2koruk.a2', 'k2koruk.z1'] });
};
