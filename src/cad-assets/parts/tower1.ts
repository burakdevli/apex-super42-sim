// Kule 1: Z, X, Y kizaklari, 4'lu kater blogu, 4+4 canli takim kutusu.
import { AX, FACE_X, T1 } from '../../spec/layout.ts';
import { LIVE, STATIONS } from '../../spec/stations.ts';
import { CART } from '../../spec/tools.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { ballScrew, carriageBolts, rails, servo } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, alongY, box, comp, cut, cyl, fuse, rev, ring, rot, tr } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'kule1', M = 'makine';
  group({ id: g, name: 'Kule 1 (X, Y, Z ve canlı takım)', dir: [0, 1, 0], dist: 0, note: 'Dört torna kateri ve 4+4 ER25 canlı takım taşır. Takım seçimi indeksleme ile değil, Y ekseninin kaymasıyla yapılır.' });
  node({ id: 't1z', parent: M, pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 't1x', parent: 't1z', pos: [0, 0, 0], axis: [0, 0, -1], kind: 'lin' });
  node({ id: 't1y', parent: 't1x', pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
  const cx = -55, U: V3 = [0, 1, 0], F: V3 = [0, 0, 1];

  // Z ekseni
  const zAt: V3 = [(T1.railX[0] + T1.railX[1]) / 2, T1.railY, -340], uz = cx - zAt[0];
  rails({ id: 'z1', name: 'Kule 1 Z', g, node: M, mov: 't1z', axis: 'x', at: zAt, len: 890, gap: 380, car: [uz - 110, uz + 110], carGap: 220 });
  ballScrew({ id: 'z1v', name: 'Kule 1 Z', g, node: M, mov: 't1z', axis: 'x', at: [zAt[0] - 45, T1.railY + 24, T1.screwZ], len: 700, nutU: uz + 45, side: 1, base: 0, cover: 'k1koruk', motor: { f: 130, len: 210, name: 'Kule 1 Z servo motoru 2,4 kW', note: 'Kule 1 boyuna ilerleme servosu. 25 m/dk hızlı hareket sağlar.' } });
  part({ id: 'z1tabla', name: 'Kule 1 Z tablası', g, node: 't1z', mat: 'gri', pos: [cx, 788, -290], dir: U, dist: 200, need: ['x1.ray1', 'x1.ray2', 'x1v.mil', 'x1v.yatakA', 'x1v.yatakB', 'x1v.braket'], src: 'VARSAYIM', note: 'Z arabalarının taşıdığı döküm tabla; üst yüzünde X rayları vardır.',
    geo: geo('z1tabla', () => { let b = box(380, 80, 700, { rv: 14, f: 4 }); b = cut(b, tr(box(172, 36, 720), 0, 40, 0), tr(box(150, 40, 260, { rv: 12 }), 0, -40, -60)); return b; }) });
  carriageBolts({ for: 'z1tabla', g, mov: 't1z', axis: 'x', at: [zAt[0], 0, -340], gap: 380, car: [uz - 110, uz + 110], top: 828 });

  // X ekseni (dunya -Z)
  const xAt: V3 = [cx, 828, -290];
  rails({ id: 'x1', name: 'Kule 1 X', g, node: 't1z', mov: 't1x', axis: 'z', at: xAt, len: 640, gap: 260, car: [-40, 180], carGap: 220 });
  ballScrew({ id: 'x1v', name: 'Kule 1 X', g, node: 't1z', mov: 't1x', axis: 'z', at: [cx, 852, -300], len: 520, nutU: 60, side: -1, base: 0, cover: 'k1koruk', motor: { f: 130, len: 210, name: 'Kule 1 X servo motoru 2,4 kW', note: 'Kule 1 çap ekseni servosu. 0,001 mm komut, çapta 0,002 mm demektir.' } });
  part({ id: 'x1kolon', name: 'Kule 1 kolonu', g, node: 't1x', mat: 'gri', pos: [cx, 1208, -150], dir: U, dist: 420, need: ['y1.ray1', 'y1.ray2', 'y1v.mil', 'y1v.yatakA', 'y1v.yatakB', 'y1v.braket'], src: 'VARSAYIM', note: 'X arabaları üzerinde duran rijit kolon; ön yüzünde dikey Y rayları vardır.',
    geo: geo('x1kolon', () => {
      let b = fuse(tr(box(330, 32, 440, { rv: 10, f: 3 }), 0, -316, -40), tr(box(300, 650, 232, { rv: 10, f: 4 }), 0, 0, 116), rot(tr(cut(box(300, 260, 26), tr(rot(box(360, 360, 40), 45, [0, 0, 1]), 170, 150, 0)), 0, 0, 0), -90, [0, 1, 0]).translate([-110, -180, -120]), rot(cut(box(300, 260, 26), tr(rot(box(360, 360, 40), 45, [0, 0, 1]), 170, 150, 0)), -90, [0, 1, 0]).translate([110, -180, -120]));
      b = cut(b, tr(box(110, 700, 36), 0, 0, 232), tr(box(240, 560, 150, { rv: 20 }), 0, 20, 90), tr(box(160, 420, 80, { rv: 30 }), 0, 30, 0));
      return b;
    }) });
  carriageBolts({ for: 'x1kolon', g, mov: 't1x', axis: 'z', at: [cx, 0, -290], gap: 260, car: [180], top: 908 });
  // Y ekseni
  const yAt: V3 = [cx, AX.y, 82];
  rails({ id: 'y1', name: 'Kule 1 Y', g, node: 't1x', mov: 't1y', axis: 'y', at: yAt, len: 680, gap: 200, car: [-90, 90], carGap: 180 });
  ballScrew({ id: 'y1v', name: 'Kule 1 Y', g, node: 't1x', mov: 't1y', axis: 'y', at: [cx, AX.y, 106], len: 600, nutU: 30, side: 1, base: 0, cover: 'k1koruk', motor: { f: 130, len: 230, name: 'Kule 1 Y servo motoru 2,4 kW (frenli)', note: 'Dikey eksen olduğu için frenlidir. Fren tutmazsa enerji kesilince kule aşağı kayar.' } });
  part({ id: 'y1plaka', name: 'Kule 1 Y plakası', g, node: 't1y', mat: 'celik', pos: [cx, AX.y, 145], dir: F, dist: 260, need: ['kater', 'canlikutu'], src: 'VARSAYIM', note: 'Kater bloğu ile canlı takım kutusunu Y arabalarına bağlar.', geo: geo('y1plaka', () => { let b = box(300, 480, 30, { rv: 8, f: 2 }); return cut(b, tr(cyl(90, 60), 0, 30, -30)); }) });
  carriageBolts({ for: 'y1plaka', g, mov: 't1y', axis: 'y', at: [cx, AX.y, 0], gap: 200, car: [-90, 90], top: 160 });

  // Koruma koruklu sac
  part({ id: 'k1koruk', name: 'Kule 1 teleskopik koruma', g, node: 't1x', mat: 'paslanmaz', pos: [cx, 800, 40], dir: F, dist: 380, src: 'VARSAYIM', note: 'Talaşın X raylarına ve vidalı mile girmesini önler.', geo: geo('k1koruk', () => fuse(...[0, 1, 2].map(i => tr(cut(box(372 - i * 12, 150, 60), tr(box(366 - i * 12, 160, 60), 0, -6, -3)), 0, -i * 5, i * 38 - 30)))) });

  // Torna kateri blogu: kare yuvalar, sagdan setuskurlu
  const by = AX.y + 131, X: V3 = [1, 0, 0];
  part({ id: 'kater', name: 'Torna kateri bloğu (4 × 20 mm)', g, node: 't1y', mat: 'celik', pos: [FACE_X, by, AX.z], dir: F, dist: 200, src: 'FOY', note: 'Dört adet 20×20 mm kater taşır. Uç yüksekliği eksene 0,05 mm içinde olmalıdır; altta kalırsa alın ortasında meme bırakır.',
    geo: geo('kater', () => {
      let b = tr(box(68, 184, 152, { rv: 4, f: 2 }), 28, 0, -114);
      for (let k = 0; k < 4; k++) { const y = 61.5 - 41 * k; b = cut(b, tr(box(20.4, 20.6, 200), 13.2, y - 10, -114)); for (const z of [-60, -100, -140]) b = cut(b, tr(alongX(cyl(8.6, 60)), 20, y - 10, z)); }
      return b;
    }) });
  const b10 = shc(10, 40), b8 = shc(8, 25);
  bolts({ id: 'kater.v', for: 'kater', geo: b10.geo, fast: b10.fast, g, node: 't1y', dir: F, at: [[50, 77], [50, 31], [50, -10], [50, -51]].map(([x, y]) => [FACE_X + x, by + y, AX.z - 38] as V3) });
  STATIONS.filter(s => s.kind === 'torna').forEach((s, k) => {
    node({ id: s.node, parent: 't1y', pos: [FACE_X + s.o[0], AX.y + s.o[1], AX.z + s.o[2]], kind: 'fix' });
    for (const [i, z] of [-60, -100, -140].entries()) part({ id: `kater.s${k + 1}.${i + 1}`, name: `Kater sıkma cıvatası T${k + 1}`, g, node: 't1y', mat: 'oksit', geo: b8.geo, fast: { ...b8.fast, torque: 20 }, pos: [FACE_X + 62, AX.y + s.o[1] - 10, AX.z + z], rot: [0, 90, 0], dir: X, dist: 60 });
  });

  // Canli takim kutusu
  const cy = AX.y - 102.5, KX = FACE_X + LIVE.boxX0 - 5;
  part({ id: 'canlikutu', name: 'Canlı takım kutusu 4+4 ER25', g, node: 't1y', mat: 'gri', pos: [KX, cy, AX.z], dir: F, dist: 300, need: ['canlikapak', 'cmotor'], src: 'YAZISMA', note: 'Tek motor sekiz mili birden döndürür: dört radyal, dört eksenel. Bakım yedeği: rulman, dişli ve mil için en az 5 adet.',
    geo: geo('canlikutu', () => {
      let b = tr(box(130, 254, 130, { rv: 8, f: 3 }), 70, 0, -130);
      b = cut(b, tr(box(96, 220, 100, { f: 0 }), 70, 0, -126), tr(box(84, 206, 60), 130, 0, -128));
      for (let k = 0; k < 4; k++) { const y = 90 - 60 * k; b = cut(b, tr(cyl(48, 60), 70, y, -100), tr(alongX(cyl(48, 60)), -20, y, LIVE.axialZ)); }
      return b;
    }) });
  const b12 = shc(12, 50);
  bolts({ id: 'canlikutu.v', for: 'canlikutu', geo: b12.geo, fast: b12.fast, g, node: 't1y', dir: F, at: ([[16, 112], [124, 112], [16, -112], [124, -112]] as const).map(([x, y]) => [KX + x, cy + y, AX.z + LIVE.boxFront] as V3) });
  part({ id: 'canlikapak', name: 'Dişli kutusu yan kapağı', g, node: 't1y', mat: 'aluminyum', pos: [KX + 135, cy, AX.z - 130], dir: X, dist: 190, need: ['cmotor'], note: 'Altındaki conta kaçırırsa dişli yağı bor yağına karışır.', geo: geo('canlikapak', () => cut(tr(box(12, 246, 122, { f: 2 }), 6, 0, 0), alongX(tr(cyl(72, 40), 0, 0, -10)))) });
  const b6 = shc(6, 20);
  bolts({ id: 'canlikapak.v', for: 'canlikapak', geo: b6.geo, fast: b6.fast, g, node: 't1y', dir: X, at: [[-52, 114], [52, 114], [-52, 0], [52, 0], [-52, -114], [52, -114]].map(([z, y]) => [KX + 147, cy + y, AX.z - 130 + z] as V3) });
  servo({ id: 'cmotor', name: 'Canlı takım motoru 2,4 kW', g, node: 't1y', f: 130, len: 150, pos: [KX + 147, cy, AX.z - 130], rot: [0, 0, 0], dir: X, note: 'Sekiz canlı mili döndüren servo. Kılavuz çekerken devir ile ilerleme elektronik olarak eşlenir.' });

  // Ic disli dizisi: her mil hizasinda bir konik disli cifti, aralarda duz disli
  const gear = (d: number, w: number, z: number, bore: number): any => { let b = cyl(d, w, 1); const T = []; for (const [x, y] of ring(z, d)) T.push(tr(cyl(d * Math.PI / z * 0.52, w + 2), x, y, -1)); return cut(b, ...T, tr(cyl(bore, w + 4), 0, 0, -2)); };
  const gG = geo('canlidisli', () => alongX(gear(58, 16, 22, 18))), gB = geo('canlikonik', () => { let b = rev([[9, 0], [20, 0], [13, 11], [9, 11]]); for (const [x, y] of ring(16, 36)) b = cut(b, rot(tr(cyl(3.4, 26), 0, 0, -8), 0, [0, 0, 1]).rotate(-34, [0, 0, 0], [-y, x, 0]).translate([x, y, 0])); return b; });
  STATIONS.filter(s => s.kind === 'radyal').forEach((s, k) => {
    const y = AX.y + s.o[1];
    part({ id: `cdisli${k + 1}`, name: `Tahrik dişlisi ${k + 1}`, g, node: 't1y', mat: 'celik', pos: [KX + 104, y, AX.z - 130], dir: X, dist: 150, need: ['canlikapak'], src: 'YAZISMA', note: 'Aşınan dişli canlı takımda titreşim ve boşluk yapar. Şartnamede 5 yedek istenir.', geo: gG });
    part({ id: `cmil${k + 1}`, name: `Tahrik mili ${k + 1}`, g, node: 't1y', mat: 'taslanmis', pos: [KX + 24, y, AX.z - 130], dir: X, dist: 260, need: [`cdisli${k + 1}`], src: 'YAZISMA', geo: geo('cmil', () => alongX(rev([[0, 0], [8, 0], [8, 14], [9, 14], [9, 76], [8, 76], [8, 100], [0, 100]]))) });
  });

  // Mil burunlari: govde, rulman, ER25 pens ve somun
  const gN = geo('er25burun', () => alongX(cut(rev([[0, 0.5], [16, 0.5], [16, 14], [20, 15], [20, 22], [23.5, 22], [23.5, 74], [15, 74], [15, 82], [0, 82]]), tr(cyl(17, 200), 0, 0, -10))));
  const gNut = geo('er25somun', () => alongX(cut(rev([[12.5, 0], [18, 0], [21, 4], [21, 19], [12.5, 19]]), ...ring(4, 42).map(([x, y]) => tr(cyl(7, 30), x, y, 5)))));
  const gR = geo('rul25', () => alongX(comp([cut(cyl(47, 12, 1), tr(cyl(39, 20), 0, 0, -2)), cut(cyl(33, 12, 1), tr(cyl(25, 20), 0, 0, -2)), ...ring(12, 36).map(([x, y]) => tr(cyl(6, 9, 2), x, y, 1.5))])));
  for (const s of STATIONS.filter(q => q.kind === 'radyal' || q.kind === 'eksenel')) {
    const rad = s.kind === 'radyal', k = s.no - (rad ? 5 : 9), dir: V3 = rad ? [0, 0, 1] : [-1, 0, 0], p: V3 = [FACE_X + s.o[0], AX.y + s.o[1], AX.z + s.o[2]];
    node({ id: s.node, parent: 't1y', pos: p, axis: rad ? [0, 0, 1] : [1, 0, 0], kind: 'rot' });
    const sh = (x: number): V3 => (rad ? [0, 0, -x] : [x, 0, 0]);
    const id = `burun${s.no}`;
    part({ id, name: `${s.name} mili`, g, node: s.node, mat: 'taslanmis', pos: sh(19), rot: s.rot, dir, dist: 170, need: [`somun${s.no}`], src: 'FOY', note: 'ER25 konik yuvalı mil. Konik kirliyse takım ucunda salgı oluşur ve matkap büyük deler.', geo: gN });
    part({ id: id + '.r1', name: 'Mil rulmanı (NSK)', g, node: s.node, mat: 'celik', pos: sh(43), rot: s.rot, of: id, geo: gR });
    part({ id: id + '.r2', name: 'Mil rulmanı (NSK)', g, node: s.node, mat: 'celik', pos: sh(78), rot: s.rot, of: id, geo: gR });
    part({ id: id + '.k', name: 'Konik dişli', g, node: s.node, mat: 'celik', pos: sh(95), rot: rad ? [0, 0, 0] : [0, -90, 0], of: id, geo: gB });
    part({ id: `somun${s.no}`, name: `ER25 pens somunu T${s.no}`, g, node: s.node, mat: 'oksit', pos: sh(0), rot: s.rot, dir, dist: 60, src: 'FOY', note: 'ER25 somunu 104 Nm ile sıkılır. Pens önce somuna klik sesiyle oturtulur, sonra mile takılır.', geo: gNut });
    void k;
  }
  // Yedek parca rafi: arabanin orta gozunde uc kutu. Disli, mil ve rulman aglari kule 1 ile ayni.
  const y = 'yedek', top = 532;
  group({ id: y, name: 'Yedek parça rafı', dir: [0, 0, 1], dist: 0, note: 'Şartname, canlı takım rulmanı, dişlisi ve mili için en az beşer yedek ister.' });
  const kutu = geo('yedekkutu', () => cut(box(192, 90, 160, { rv: 6, f: 1.5 }), tr(box(185, 90, 153, { rv: 4 }), 0, 4, 0), tr(box(150, 60, 30), 0, 34, 80)));
  ([['disli', 'Dişli'], ['mil', 'Mil'], ['rulman', 'Rulman']] as const).forEach(([k, n], i) => {
    const X = CART.x + (i - 1) * 200, Z = CART.z + 100;
    part({ id: `yedek.kutu.${k}`, name: `${n} yedek kutusu`, g: y, node: 'makine', mat: 'mavi', pos: [X, top + 45, Z], src: 'VARSAYIM', dir: [0, 0, 1], dist: 260, note: 'Kullanılan her yedek aynı gün sipariş edilir; kutuda en az beş adet kalmalıdır.', need: [1, 2, 3, 4, 5].map(q => `yedek.${k}.${q}`), geo: kutu });
    for (let q = 1; q <= 5; q++) {
      const at: V3 = k === 'disli' ? [X - 82 + (q - 1) * 36, top + 34, Z] : k === 'mil' ? [X - 50, top + 14, Z - 50 + (q - 1) * 25] : [X - 84 + (q - 1) * 36, top + 29, Z], nm = { disli: 'Yedek tahrik dişlisi', mil: 'Yedek tahrik mili', rulman: 'Yedek ER25 mil rulmanı (çift)' }[k];
      const base = { g: y, node: 'makine', mat: (k === 'mil' ? 'taslanmis' : 'celik') as MatId, geo: { disli: 'canlidisli', mil: 'cmil', rulman: 'rul25' }[k] };
      part({ ...base, id: `yedek.${k}.${q}`, name: `${nm} ${q}`, pos: at, src: 'YAZISMA', dir: [0, 0, 1], dist: 220, note: { disli: 'Modül ve diş sayısı takılı dişliyle aynıdır. Takmadan önce diş yüzünde darbe izi arayın.', mil: 'Yağlı kâğıdında saklanır. Rulman oturma çapı parmak izinden bile paslanır.', rulman: 'Kutusundan takılacağı an çıkarılır. Çift olarak değiştirilir; tek rulman değiştirmek boşluğu geri getirir.' }[k] });
      if (k === 'rulman') part({ ...base, id: `yedek.${k}.${q}.b`, name: `${nm} ${q}`, pos: [at[0] + 13, at[1], at[2]], of: `yedek.${k}.${q}` });
    }
  });
  void alongY;
};
