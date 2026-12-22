// Fener mili: kutu, A2-5 mil, NSK rulmanlar, 173E pens, cekme borusu, hidrolik silindir, kayis tahriki.
import { AX, FACE_X, HEAD } from '../../spec/layout.ts';
import type { V3 } from '../../spec/types.ts';
import { servo } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, box, comp, cut, cyl, fuse, plate, poly, rev, ring, rot, tr, type P2 } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'fener', L = HEAD.x1 - HEAD.x0;
  group({ id: g, name: 'Fener mili ve pens', dir: [-1, 0, 0], dist: 0, note: '5000 dev/dak, 7,5 kW. Çubuk milin içinden geçer, 173E pens çubuğu sıkar.' });
  node({ id: 'fener.eksen', parent: 'makine', pos: [0, AX.y, AX.z], kind: 'fix' });
  node({ id: 'mil', parent: 'fener.eksen', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'rot' });
  node({ id: 'cekme', parent: 'mil', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 'fener.motor', parent: 'makine', pos: [0, 905, 40], axis: [1, 0, 0], kind: 'rot' });
  const E = 'fener.eksen', X: V3 = [1, 0, 0], Xn: V3 = [-1, 0, 0];

  part({ id: 'fkutu', name: 'Fener mili kutusu', g, node: E, mat: 'gri', pos: [(HEAD.x0 + HEAD.x1) / 2, -20, 0], dir: [0, 1, 0], dist: 330, src: 'VARSAYIM', note: 'Dökme gövde. Ön ve arka rulman yuvaları tek bağlamada işlenir; eksen kaçıklığı burada belirlenir.',
    need: ['fmil', 'fmotor'],
    geo: geo('fkutu', () => {
      let b = fuse(box(L - 40, 330, 330, { f: 10, rv: 10 }), tr(box(L - 10, 34, 372, { f: 3 }), 0, -193, 0));
      b = cut(b, tr(alongX(cyl(210, L + 40)), -L / 2 - 20, 20, 0));
      for (let i = 0; i < 5; i++) b = cut(b, tr(cut(box(10, 400, 400), box(14, 306, 306)), -150 + i * 75, 30, 0));
      return b;
    }) });
  const b16 = shc(16, 60);
  bolts({ id: 'fkutu.v', for: 'fkutu', geo: b16.geo, fast: b16.fast, g, node: E, dir: [0, 1, 0], at: [-190, -65, 65, 190].flatMap(x => [-174, 174].map(z => [(HEAD.x0 + HEAD.x1) / 2 + x, -196, z] as V3)), dist: 200 });

  // Rulman yuvasi (kovan)
  const x0 = HEAD.x0, x1 = HEAD.x1;
  part({ id: 'fkovan', name: 'Rulman kovanı', g, node: E, mat: 'celik', pos: [x0 - 6, 0, 0], dir: X, dist: 420, need: ['fkapakon'], note: 'Rulmanları taşıyan taşlanmış kovan.', geo: geo('fkovan', () => alongX(cut(fuse(cyl(209, L - 8, 2), tr(cyl(256, 22, 2), 0, 0, L - 20)), tr(cyl(140, L + 40), 0, 0, -20), ...ring(8, 234).map(([x, y]) => tr(cyl(11, 60), x, y, L - 40))))) });
  const b10 = shc(10, 40);
  bolts({ id: 'fkovan.v', for: 'fkovan', geo: b10.geo, fast: b10.fast, g, node: E, dir: X, at: ring(8, 234).map(([y, z]) => [x1 - 4, -y, z] as V3), dist: 120 });
  part({ id: 'fkapakon', name: 'Ön labirent kapak', g, node: E, mat: 'celik', pos: [x1 - 4, 0, 0], dir: X, dist: 330, need: ['aynagovde'], note: 'Labirent keçe. Bor yağının ve talaşın rulmana girmesini hava perdesiyle önler.', geo: geo('fkapakon', () => alongX(cut(rev([[70, 0], [103, 0], [103, 12], [92, 24], [70, 24]]), ...ring(6, 188).map(([x, y]) => fuse(tr(cyl(6.6, 60), x, y, -10), tr(cyl(11.5, 10), x, y, 12)))))) });
  const b6 = shc(6, 20);
  bolts({ id: 'fkapakon.v', for: 'fkapakon', geo: b6.geo, fast: b6.fast, g, node: E, dir: X, at: ring(6, 188).map(([y, z]) => [x1 + 8, -y, z] as V3) });

  // Mil: A2-5 burun, delik 45 (FOY)
  part({ id: 'fmil', name: 'Fener mili (A2-5 burun, Ø45 delik)', g, node: 'mil', mat: 'taslanmis', pos: [0, 0, 0], dir: X, dist: 700, src: 'FOY', need: ['fkapakon', 'aynagovde', 'kasnakF', 'silindir', 'somunF'], note: 'Isıl işlemli, taşlanmış mil. A2-5 konik burun aynayı hem merkezler hem alın yüzeyine çeker. Salgı 0,003 mm sınırındadır.',
    geo: geo('fmil', () => alongX(cut(rev([[22.5, x0 - 100], [32, x0 - 100], [32, x0 - 10], [37.5, x0 - 10], [37.5, x1 - 130], [45, x1 - 130], [45, x1 - 6], [66.5, x1 - 6], [66.5, x1 + 14], [41.2, x1 + 14], [41, x1 + 25], [27, x1 + 25], [24, x1 - 30], [22.5, x1 - 34]] as P2[]), ...ring(6, 104.8).map(([x, y]) => tr(cyl(11, 80), x, y, x1 - 20))))) });
  // NSK egik bilyali rulmanlar: onde 3'lu, arkada 2'li
  const rul = (id: string, x: number, b: number, d: number, D: number, t: string): void => {
    part({ id, name: t, g, node: 'mil', mat: 'celik', pos: [x, 0, 0], dir: X, dist: 560, need: ['fkapakon'], src: 'FOY', note: 'NSK eğik bilyalı rulman. Ön yük, devir ısındığında artar; ısınma çevrimi bu yüzden yapılır.', geo: geo(`rul${d}-${D}`, () => alongX(comp([cut(cyl(D, b, 1.5), tr(cyl(D - (D - d) * 0.34, b + 4), 0, 0, -2)), cut(cyl(d + (D - d) * 0.34, b, 1.5), tr(cyl(d, b + 4), 0, 0, -2))]))) });
    part({ id: id + '.b', name: 'Bilyalar', g, node: 'mil', mat: 'krom', pos: [x, 0, 0], of: id, geo: geo(`bil${d}-${D}`, () => alongX(comp(ring(18, (d + D) / 2).map(([a, c]) => tr(rev([[0, -b * 0.36], [b * 0.2, -b * 0.3], [b * 0.34, -b * 0.12], [b * 0.34, b * 0.12], [b * 0.2, b * 0.3], [0, b * 0.36]]), a, c, b / 2))))) });
    part({ id: id + '.k', name: 'Kafes', g, node: 'mil', mat: 'pirinc', pos: [x, 0, 0], of: id, geo: geo(`kaf${d}-${D}`, () => alongX(tr(cut(cyl((d + D) / 2 + 3, b * 0.3), tr(cyl((d + D) / 2 - 3, b), 0, 0, -1)), 0, 0, b * 0.08))) });
  };
  rul('rul1', x1 - 40, 24, 90, 140, 'Ön rulman 1 (NSK)'); rul('rul2', x1 - 66, 24, 90, 140, 'Ön rulman 2 (NSK)'); rul('rul3', x1 - 100, 24, 90, 140, 'Ön rulman 3 (NSK)');
  rul('rul4', x0 + 20, 24, 75, 140, 'Arka rulman 1 (NSK)'); rul('rul5', x0 + 46, 24, 75, 140, 'Arka rulman 2 (NSK)');
  part({ id: 'arabilezik', name: 'Rulman ara bileziği', g, node: 'mil', mat: 'celik', pos: [x0 + 74, 0, 0], dir: X, dist: 500, need: ['fkapakon'], geo: geo('arabilezik', () => alongX(cut(cyl(96, L - 210, 1), tr(cyl(76, L), 0, 0, -10)))) });
  part({ id: 'somunF', name: 'Rulman kilit somunu', g, node: 'mil', mat: 'oksit', pos: [x0 - 8, 0, 0], dir: Xn, dist: 420, need: ['kasnakF'], geo: geo('somunF', () => alongX(cut(cyl(104, 20, 2), tr(cyl(64, 40), 0, 0, -10), ...ring(4, 104).map(([x, y]) => tr(cyl(12, 40), x, y, -10))))) });

  // Kasnak ve kayis
  const pulley = (d: number, bore: number): any => alongX(cut(rev([[bore / 2, 0], [d / 2, 0], ...Array.from({ length: 9 }, (_, i): P2[] => [[d / 2, 3 + i * 5], [d / 2 - 3.5, 5 + i * 5], [d / 2, 7 + i * 5]]).flat(), [d / 2, 50], [bore / 2, 50]]), ...ring(6, (d + bore) / 2 + 6).map(([x, y]) => tr(cyl((d - bore) * 0.17, 70), x, y, -5))));
  part({ id: 'kasnakF', name: 'Fener mili kasnağı', g, node: 'mil', mat: 'celik', pos: [x0 - 66, 0, 0], dir: Xn, dist: 320, need: ['silindir', 'kayis'], geo: geo('kasnakF', () => pulley(190, 64)) });
  part({ id: 'kasnakM', name: 'Motor kasnağı', g, node: 'fener.motor', mat: 'celik', pos: [x0 - 66, 0, 0], dir: Xn, dist: 260, need: ['kayis'], geo: geo('kasnakM', () => pulley(150, 38)) });
  part({ id: 'kayis', name: 'Poly-V kayış', g, node: 'makine', mat: 'kaucuk', pos: [x0 - 66, 0, 0], dir: Xn, dist: 480, need: ['kayiskapak', 'silindir'], note: 'Gevşek kayış yüksek tork altında kayar: spindle speed alarmı ve yüzeyde titreşim izi yapar.', geo: geo('kayis', () => {
    // Iki kasnagi saran dis teget profil; (z, y) duzleminde
    const A = [AX.z, AX.y, 98], B = [40, 905, 78], hull = (e: number): any => {
      const pts: P2[] = [], dz = A[0] - B[0], dy = A[1] - B[1], D = Math.hypot(dz, dy), a = Math.atan2(dy, dz), k = Math.acos((A[2] - B[2]) / D);
      for (let i = 0; i <= 16; i++) { const t = a - (k) + (i / 16) * 2 * k; pts.push([A[1] + (A[2] + e) * Math.sin(t), A[0] + (A[2] + e) * Math.cos(t)]); }
      for (let i = 0; i <= 16; i++) { const t = a + k + (i / 16) * (2 * Math.PI - 2 * k); pts.push([B[1] + (B[2] + e) * Math.sin(t), B[0] + (B[2] + e) * Math.cos(t)]); }
      return poly(pts).sketchOnPlane('YZ', 2).extrude(46);
    };
    return cut(hull(0), tr(hull(-5), 0, 0, 0));
  }) });
  part({ id: 'kayiskapak', name: 'Kayış muhafazası', g, node: 'makine', mat: 'siyah', pos: [x0 - 14, 1027, 195], dir: Xn, dist: 620, need: ['silindir'], note: 'Muhafaza sökülüyken kapı kilidi zinciri açık kalır, mil dönmez.', geo: geo('kayiskapak', () => { const s = rot(box(560, 520, 64, { rv: 90, f: 4 }), 90, [0, 1, 0]); return cut(tr(s, -32, 0, 0), tr(rot(box(550, 510, 64, { rv: 85 }), 90, [0, 1, 0]), -29, 0, 0), tr(alongX(cyl(120, 200)), -150, 123, 155)); }) });
  const b8 = shc(8, 25);
  bolts({ id: 'kayiskapak.v', for: 'kayiskapak', geo: b8.geo, fast: b8.fast, g, node: 'makine', dir: Xn, at: [[-200, -238], [0, -238], [200, -238], [-200, 238], [0, 238], [200, 238]].map(([z, y]) => [x0 - 78, 1027 + y, 195 + z] as V3) });

  servo({ id: 'fmotor', name: 'Fener mili motoru 7,5 kW (Syntec)', g, node: 'makine', f: 200, len: 330, pos: [x0 + 30, 905, 40], rot: [0, 0, 0], dir: X, note: '7,5 kW Syntec fener mili motoru. Sabit tork bölgesi düşük devirde; kalın paslanmazda devir düşürmek yerine ilerlemeyi ayarla.' });
  part({ id: 'fmotorplaka', name: 'Motor gergi plakası', g, node: 'makine', mat: 'dokum', pos: [x0 + 18, 830, 40], dir: [0, -1, 0], dist: 100, need: ['fmotor'], note: 'Kayış gerginliği bu plakanın yarıklarından ayarlanır.', geo: geo('fmotorplaka', () => cut(rot(plate(250, 350, 24, { r: 8, f: 2 }), 90, [0, 1, 0]).translate([-12, 0, 0]), tr(alongX(cyl(130, 60)), -30, 75, 0))) });
  part({ id: 'fmotormil', name: 'Motor mili', g, node: 'fener.motor', mat: 'taslanmis', pos: [x0 - 70, 0, 0], of: 'kasnakM', geo: geo('fmotormil', () => alongX(cyl(38, 100, 2))) });

  // Hidrolik dondurme silindiri + cekme borusu
  part({ id: 'silindir', name: 'Hidrolik döner silindir', g, node: 'mil', mat: 'celik', pos: [x0 - 200, 0, 0], dir: Xn, dist: 520, need: ['silindirkapak'], src: 'FOY', note: 'Dönerken pensi açıp kapatan içi boş silindir. Basınç düşerse çubuk kayar, parça boyu değişir.', geo: geo('silindir', () => alongX(cut(rev([[26, 0], [74, 0], [80, 6], [80, 78], [70, 84], [50, 84], [50, 98], [26, 98]]), ...ring(6, 134).map(([x, y]) => tr(cyl(14, 14), x, y, -2))))) });
  bolts({ id: 'silindir.v', for: 'silindir', geo: b10.geo, fast: b10.fast, g, node: 'mil', dir: Xn, at: ring(6, 134).map(([y, z]) => [x0 - 188, -y, z] as V3) });
  part({ id: 'silindirkapak', name: 'Silindir yağ dağıtıcısı', g, node: E, mat: 'aluminyum', pos: [x0 - 238, 0, 0], dir: Xn, dist: 240, note: 'Sabit duran yağ dağıtıcısı. Açma ve kapama hatları ile sızıntı dönüşü buraya bağlanır.', geo: geo('silindirkapak', () => cut(fuse(alongX(cyl(126, 40, 4)), tr(rot(cyl(20, 40, 1), -90, [1, 0, 0]), 14, 50, 0), tr(rot(cyl(20, 40, 1), -90, [1, 0, 0]), 14, 50, 34), tr(rot(cyl(30, 34, 1), 90, [1, 0, 0]), 14, -50, 0)), tr(alongX(cyl(54, 80)), -20, 0, 0))) });
  part({ id: 'cekmeborusu', name: 'Çekme borusu', g, node: 'cekme', mat: 'celik', pos: [x0 - 272, 0, 0], dir: Xn, dist: 900, need: ['pens', 'silindirkapak'], src: 'FOTO', note: 'Silindirin hareketini pense taşır. Çubuk bu borunun içinden geçer; iç çapı çubuk sınırını belirler (en fazla 42 mm).', geo: geo('cekmeborusu', () => alongX(cut(cyl(44.6, 272 + L - 6, 1), tr(cyl(42.6, 1000), 0, 0, -10)))) });

  // Pens aynasi + 173E pens
  const nose = x1 + 14, bl = FACE_X - nose;
  part({ id: 'aynagovde', name: 'Pens aynası gövdesi (A2-5)', g, node: 'mil', mat: 'celik', pos: [nose, 0, 0], dir: X, dist: 260, need: ['penssomun', 'pens'], src: 'FOY', note: 'A2-5 konik yüzeyle merkezlenir, 6 cıvata ile sıkılır. Konikte talaş kalırsa salgı oluşur.', geo: geo('aynagovde', () => alongX(cut(rev([[41.4, 0], [66.5, 0], [75, 6], [75, bl * 0.55], [62, bl * 0.72], [56, bl * 0.72], [56, bl - 8], [30.5, bl - 8], [24, bl - 40], [24, 14], [41, 11]]), ...ring(6, 104.8).map(([x, y]) => fuse(tr(cyl(11, 300), x, y, -20), tr(cyl(17.5, 300), x, y, bl * 0.45)))))) });
  bolts({ id: 'aynagovde.v', for: 'aynagovde', geo: b10.geo, fast: b10.fast, g, node: 'mil', dir: X, at: ring(6, 104.8).map(([y, z]) => [nose + bl * 0.45, -y, z] as V3), dist: 150 });
  part({ id: 'penssomun', name: 'Pens ön halkası', g, node: 'mil', mat: 'oksit', pos: [FACE_X - 26, 0, 0], dir: X, dist: 110, note: 'Pensi eksenel tutan ön halka. Yüzü pens alnıyla aynı düzlemdedir.', geo: geo('penssomun', () => alongX(cut(rev([[34, 0], [60, 0], [60, 16], [52, 25], [33, 25], [33, 18]]), ...ring(6, 100).map(([x, y]) => tr(cyl(7, 60), x, y, -10))))) });
  bolts({ id: 'penssomun.v', for: 'penssomun', geo: b6.geo, fast: b6.fast, g, node: 'mil', dir: X, at: ring(6, 100).map(([y, z]) => [FACE_X - 12, -y, z] as V3), dist: 60 });
  // 173E: dis 66, uc yarikli; ic cap cubuga gore calisma aninda degisir (govde 42)
  part({ id: 'pens', name: 'Pens 173E', g, node: 'cekme', mat: 'taslanmis', pos: [FACE_X, 0, 0], dir: X, dist: 180, need: ['penssomun'], src: 'FOY', note: 'Üç yarıklı yaylı çelik pens. Çubuk çapından 0,1–0,2 mm farklı pens seçilirse çubuk üç noktadan ezilir.', geo: geo('pens', () => {
    let b = rev([[21.3, -112], [23.6, -112], [23.6, -44], [30.2, -14], [32.6, -14], [32.6, 0], [21.3, 0]]);
    for (const a of [0, 120, 240]) b = cut(b, rot(tr(box(90, 1.8, 98), 45, 0, -46), a, [0, 0, 1]));
    return alongX(b);
  }) });
};
