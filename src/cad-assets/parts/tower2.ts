// Kule 2: Z ve X kizaklari, 5'li O25 delik takimi blogu.
import { AX, FACE_X, T2 } from '../../spec/layout.ts';
import { STATIONS, T2_FRONT } from '../../spec/stations.ts';
import type { V3 } from '../../spec/types.ts';
import { ballScrew, carriageBolts, rails } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, box, cut, cyl, fuse, tr } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'kule2', M = 'makine', U: V3 = [0, 1, 0];
  group({ id: g, name: 'Kule 2 (X, Z delik takımları)', dir: [0, 1, 0], dist: 0, note: 'Beş adet Ø25 delik takımı taşır. Parçaya alından yaklaşır; Kule 1 ile aynı anda çalışabilir.' });
  node({ id: 't2z', parent: M, pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 't2x', parent: 't2z', pos: [0, 0, 0], axis: [0, 0, 1], kind: 'lin' });
  const cx = 160, zAt: V3 = [370, T2.railY, AX.z], uz = cx - zAt[0];
  rails({ id: 'z2', name: 'Kule 2 Z', g, node: M, mov: 't2z', axis: 'x', at: zAt, len: 700, gap: 290, car: [uz - 90, uz + 90], carGap: 180 });
  ballScrew({ id: 'z2v', name: 'Kule 2 Z', g, node: M, mov: 't2z', axis: 'x', at: [350, T2.railY + 24, AX.z], len: 620, nutU: -150, side: 1, base: 0, cover: 'k2koruk', motor: { f: 130, len: 210, name: 'Kule 2 Z servo motoru 2,4 kW', note: 'Matkap ilerlemesini verir. Aşırı yükte servo alarmı matkabın körlendiğini gösterir.' } });
  part({ id: 'z2tabla', name: 'Kule 2 Z tablası', g, node: 't2z', mat: 'gri', pos: [cx, 788, AX.z], dir: U, dist: 200, need: ['x2.ray1', 'x2.ray2', 'x2v.mil', 'x2v.yatakA', 'x2v.yatakB', 'x2v.braket'], src: 'VARSAYIM', note: 'Kule 2 boyuna tablası.', geo: geo('z2tabla', () => cut(box(300, 80, 500, { rv: 14, f: 4 }), tr(box(152, 36, 520), 0, 40, 0))) });
  carriageBolts({ for: 'z2tabla', g, mov: 't2z', axis: 'x', at: [zAt[0], 0, AX.z], gap: 290, car: [uz - 90, uz + 90], top: 828 });
  const xAt: V3 = [cx, 828, AX.z];
  rails({ id: 'x2', name: 'Kule 2 X', g, node: 't2z', mov: 't2x', axis: 'z', at: xAt, len: 480, gap: 220, car: [-65, 65], carGap: 130 });
  ballScrew({ id: 'x2v', name: 'Kule 2 X', g, node: 't2z', mov: 't2x', axis: 'z', at: [cx, 852, AX.z], len: 380, nutU: -30, side: 1, base: 0, cover: 'k2koruk', motor: { f: 130, len: 210, name: 'Kule 2 X servo motoru 2,4 kW', note: 'Delik takımını seçer ve delik tornalarken paso verir.' } });
  part({ id: 'x2tabla', name: 'Kule 2 X tablası', g, node: 't2x', mat: 'celik', pos: [cx - 40, 893, AX.z], dir: U, dist: 260, need: ['delikblok'], src: 'VARSAYIM', note: 'Delik takımı bloğunun oturduğu taşlanmış tabla.', geo: geo('x2tabla', () => box(400, 34, 250, { rv: 8, f: 2 })) });
  carriageBolts({ for: 'x2tabla', g, mov: 't2x', axis: 'z', at: [cx, 0, AX.z], gap: 220, car: [-65, 65], top: 910 });
  const bx = FACE_X + T2_FRONT;
  part({ id: 'delikblok', name: 'Delik takımı bloğu (5 × Ø25)', g, node: 't2x', mat: 'gri', pos: [bx, AX.y, AX.z], dir: U, dist: 360, src: 'FOY', note: 'Beş adet Ø25 yuva, 45 mm aralık. Yuva ekseni fener mili ekseniyle çakışmazsa matkap büyük deler.',
    geo: geo('delikblok', () => {
      let b = fuse(tr(box(100, 80, 214, { rv: 6, f: 3 }), 50, 0, 0), tr(box(90, 200, 200, { rv: 8, f: 2 }), 75, -138, 0), tr(box(150, 26, 214, { rv: 8, f: 2 }), 95, -227, 0));
      for (let k = 0; k < 5; k++) { b = cut(b, tr(alongX(cyl(25.02, 200)), -20, 0, (k - 2) * 45)); }
      return cut(b, tr(box(60, 120, 150, { rv: 18 }), 130, -140, 0));
    }) });
  const b12 = shc(12, 50), b8 = shc(8, 25);
  bolts({ id: 'delikblok.v', for: 'delikblok', geo: b12.geo, fast: b12.fast, g, node: 't2x', dir: U, at: [-92, 0, 92].flatMap(z => [bx + 150].map(x => [x, AX.y - 214, AX.z + z] as V3)).concat([[bx + 34, AX.y - 214, AX.z - 98], [bx + 34, AX.y - 214, AX.z + 98]]) });
  STATIONS.filter(s => s.tower === 2).forEach((s, k) => {
    node({ id: s.node, parent: 't2x', pos: [FACE_X + s.o[0], AX.y, AX.z + s.o[2]], kind: 'fix' });
    for (const [i, x] of [26, 72].entries()) part({ id: `delik.s${k + 1}.${i + 1}`, name: `Kovan sıkma cıvatası T${s.no}`, g, node: 't2x', mat: 'oksit', geo: b8.geo, fast: { ...b8.fast, torque: 20 }, pos: [bx + x, AX.y + 40, AX.z + s.o[2]], rot: [-90, 0, 0], dir: U, dist: 60 });
  });
  part({ id: 'k2koruk', name: 'Kule 2 teleskopik koruma', g, node: 't2z', mat: 'paslanmaz', pos: [cx - 165, 800, AX.z], dir: [-1, 0, 0], dist: 300, src: 'VARSAYIM', note: 'Vidalı mil ve rayları talaştan korur.', geo: geo('k2koruk', () => fuse(...[0, 1, 2].map(i => tr(cut(box(60, 110, 470 - i * 14), tr(box(60, 118, 464 - i * 14), 3, -6, 0)), i * 34 - 34, i * 4 - 6, 0)))) });
};
