// Kule 1: Z, X, Y kizaklari; ustte 4+4 canli takim kutusu ve dik motoru, altta 5'li kater blogu (FOTO 23.12.2026).
import { AX, FACE_X, T1 } from '../../spec/layout.ts';
import { LIVE, STATIONS } from '../../spec/stations.ts';
import { CART } from '../../spec/tools.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { ballScrew, carriageBolts, rails, servo } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, alongY, box, comp, cut, cyl, fuse, poly, rev, ring, rot, tr } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'kule1', M = 'makine';
  group({ id: g, name: 'Kule 1 (X, Y, Z ve canlı takım)', dir: [0, 1, 0], dist: 0, note: 'Üstte 4+4 ER25 canlı takım, altta beş torna kateri taşır. Takım seçimi indeksleme ile değil, Y ekseninin kaymasıyla yapılır.' });
  // Eksen sirasi (FOTO 18-20): altta derinlik ekseni X1, ustunde boyuna Z1, kolonun onunde dik Y1
  node({ id: 't1x', parent: M, pos: [0, 0, 0], axis: [0, 0, -1], kind: 'lin' });
  node({ id: 't1z', parent: 't1x', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' }); node({ id: 't1p', parent: 't1x', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 't1y', parent: 't1z', pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
  for (const k of ['t1k1', 't1k2', 't1k3']) node({ id: k, parent: 't1z', pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
  const cx = -110, U: V3 = [0, 1, 0], F: V3 = [0, 0, 1];

  // X ekseni (dunya -Z): raylar kaidede, servo arkada
  const xr = -30, xAt: V3 = [xr, T1.railY, -330], zAt: V3 = [5, 828, -190], uz = cx - zAt[0];
  rails({ id: 'x1', name: 'Kule 1 X', g, node: M, mov: 't1x', axis: 'z', at: xAt, len: 640, gap: 280, car: [55, 225], carGap: 170, src: 'FOTO' });
  ballScrew({ id: 'x1v', name: 'Kule 1 X', g, node: M, mov: 't1x', axis: 'z', at: [xr, T1.railY + 24, -350], len: 520, nutU: 180, side: -1, base: 0, cover: 'arka2', motor: { f: 130, len: 210, name: 'Kule 1 X servo motoru 2,4 kW', need: ['arka2'], note: 'Kule 1 çap ekseni servosu. Arka bölmenin altında durur, arka sac sökülünce ulaşılır. 0,001 mm komut, çapta 0,002 mm demektir.' } });
  part({ id: 'x1tabla', name: 'Kule 1 X arabası', g, node: 't1x', mat: 'dokum', pos: [-39, 788, -190], dir: U, dist: 200, need: ['z1.ray1', 'z1.ray2', 'z1v.mil', 'z1v.yatakA', 'z1v.yatakB', 'z1v.braket', 'k1payanda1', 'k1payanda2', 'k1yan.sag'], src: 'FOTO', note: 'X arabalarının taşıdığı geniş döküm. Üst yüzünde Z1 rayları, iki ucunda iç duvarın taşıyıcı levhaları vardır.',
    geo: geo('x1tabla', () => { let b = box(702, 80, 440, { rv: 14, f: 4 }); b = cut(b, tr(box(730, 36, 172), 0, 40, 0), tr(box(172, 40, 460), 9, -40, 0)); return b; }) });
  carriageBolts({ for: 'x1tabla', g, mov: 't1x', axis: 'z', at: [xr, 0, -330], gap: 280, car: [55, 225], top: 828 });

  // Z ekseni (dunya X): servo ayna tarafinda
  rails({ id: 'z1', name: 'Kule 1 Z', g, node: 't1x', mov: 't1z', axis: 'x', at: zAt, len: 600, gap: 300, car: [uz - 110, uz + 110], carGap: 220, src: 'FOTO' });
  ballScrew({ id: 'z1v', name: 'Kule 1 Z', g, node: 't1x', mov: 't1z', axis: 'x', at: [0, 852, -190], len: 560, nutU: cx, side: -1, base: 0, cover: 'arka2', motor: { f: 130, len: 210, name: 'Kule 1 Z servo motoru 2,4 kW', need: ['arka2', 'k1yan.sol'], note: 'Kule 1 boyuna ilerleme servosu. Ayna tarafındadır; arka bölmeden ulaşılır. 25 m/dk hızlı hareket sağlar.' } });
  part({ id: 'k1kolon', name: 'Kule 1 kolonu', g, node: 't1z', mat: 'dokum', pos: [cx, 876, 0], dir: U, dist: 420, need: ['y1.ray1', 'y1.ray2', 'y1v.mil', 'y1v.yatakA', 'y1v.yatakB', 'y1v.braket', 'k1dirsek', 'yag.dagitici', 'duvar.ksol', 'duvar.ksag'], src: 'FOTO', note: 'Z arabaları üzerinde duran raflı ve pencereli döküm kolon. Tabanı geniştir, omuzdan yukarı daralır; ön yüzünde dikey Y rayları vardır.',
    geo: geo('k1kolon', () => {
      const on = poly([[-190, 0], [190, 0], [190, 190], [150, 300], [150, 560], [112, 657], [-112, 657], [-150, 560], [-150, 300], [-190, 190]]).sketchOnPlane('XY', -390).extrude(480);
      const yan = rot(poly([[-82, 0], [-82, 657], [60, 657], [235, 545], [235, 300], [385, 190], [385, 0]]).sketchOnPlane('XY', -200).extrude(400), 90, [0, 1, 0]);
      let b: any = on.intersect(yan);
      b = cut(b, tr(box(320, 130, 390), 0, 97, -195), tr(box(250, 84, 420), 0, 238, -210), tr(box(250, 98, 250), 0, 366, -140), tr(box(250, 98, 250), 0, 480, -140), tr(box(110, 760, 36), 0, 340, 82));
      b = cut(b, tr(rot(box(150, 76, 500, { rv: 32 }), 90, [0, 1, 0]), 0, 97, -220)); for (const y of [366, 480]) b = cut(b, tr(rot(box(96, 60, 500, { rv: 28 }), 90, [0, 1, 0]), 0, y, -130));
      return b;
    }) });
  carriageBolts({ for: 'k1kolon', g, mov: 't1z', axis: 'x', at: [zAt[0], 0, zAt[2]], gap: 300, car: [uz - 110, uz + 110], top: 908 });
  // Y ekseni
  const yAt: V3 = [cx, AX.y + 5, 82];
  rails({ id: 'y1', name: 'Kule 1 Y', g, node: 't1z', mov: 't1y', axis: 'y', at: yAt, len: 650, gap: 200, car: [-80, 80], carGap: 160 });
  ballScrew({ id: 'y1v', name: 'Kule 1 Y', g, node: 't1z', mov: 't1y', axis: 'y', at: [cx, AX.y + 20, 106], len: 600, nutU: 10, side: 1, base: 0, cover: 'k1koruk', motor: { f: 130, len: 230, rot: [0, -90, 90], name: 'Kule 1 Y servo motoru 2,4 kW (frenli)', note: 'Dikey eksen olduğu için frenlidir. Fren tutmazsa enerji kesilince kule aşağı kayar.' } });
  part({ id: 'y1plaka', name: 'Kule 1 Y plakası', g, node: 't1y', mat: 'celik', pos: [cx, AX.y + 15, 145], dir: F, dist: 260, need: ['kater', 'canlikutu', 'k1koruk'], src: 'FOTO', note: 'Kater bloğu ile canlı takım kutusunu Y arabalarına bağlayan taşlanmış plaka.', geo: geo('y1plaka', () => { const b = box(280, 500, 30, { rv: 4, f: 1.5 }); return cut(b, tr(cyl(90, 60), 0, 15, -30)); }) });
  carriageBolts({ for: 'y1plaka', g, mov: 't1y', axis: 'y', at: [cx, AX.y + 5, 0], gap: 200, car: [-80, 80], top: 160 });

  // Dikey teleskopik kapaklar: ustteki kademe alttakini orter. Ara kademeler Y yolunun bir kesri kadar kayar.
  const kap = (id: string, nm: string, nd: string, y0: number, y1: number, w: number, zf: number, zb: number, o: { lid?: boolean; dir: V3; dist: number; need?: string[] }): void => {
    part({ id, name: nm, g, node: nd, mat: 'paslanmaz', src: 'FOTO', pos: [cx, (y0 + y1) / 2, zf], dir: o.dir, dist: o.dist, need: o.need, note: 'Talaşın Y raylarına ve vidalı mile girmesini önler. Kademe sıkışırsa sac katlanır ve eksen yükü yükselir.', geo: geo(id, () => {
      const h = y1 - y0, d = zf - zb; let q = cut(tr(box(w, h, d), 0, 0, -d / 2), tr(box(w - 3, h + (o.lid ? 0 : 4), d), 0, o.lid ? -1.5 : 0, -d / 2 - 1.5));
      q = fuse(q, tr(box(w, 5, 2), 0, -h / 2 + 2.5, 0.8)); return q;
    }) });
  };
  kap('k1koruk.u2', 'Kule 1 üst kapak kademesi 3', 't1y', 1416, 1622, 280, 160, 134, { dir: F, dist: 420 });
  kap('k1koruk.u1', 'Kule 1 üst kapak kademesi 2', 't1k2', 1511, 1736, 288, 166, 134, { dir: F, dist: 460 });
  kap('k1koruk.a3', 'Kule 1 alt kapak kademesi 1', 't1y', 768, 914, 280, 160, 126, { dir: F, dist: 380 });
  kap('k1koruk.a2', 'Kule 1 alt kapak kademesi 2', 't1k3', 703, 853, 274, 154, 126, { dir: F, dist: 340 });
  kap('k1koruk.a1', 'Kule 1 alt kapak kademesi 3', 't1k1', 639, 789, 268, 148, 126, { dir: F, dist: 300 });
  kap('k1koruk.a0', 'Kule 1 alt kapak kademesi 4', 't1z', 575, 725, 262, 142, 126, { dir: F, dist: 260 });
  kap('k1koruk', 'Kule 1 teleskopik koruma', 't1z', 1620, 1965, 296, 174, 30, { lid: true, dir: U, dist: 380, need: ['k1koruk.u1', 'k1koruk.u2', 'k1koruk.a0', 'k1koruk.a1', 'k1koruk.a2', 'k1koruk.a3'] });

  // Torna kateri blogu: bes kater alt alta, yuvalar aynaya (sola) acik, her kateri iki vidali kama sikar
  const X: V3 = [1, 0, 0], KT = STATIONS.filter(s => s.kind === 'torna'), kz = AX.z - 190;
  part({ id: 'kater', name: 'Torna kateri bloğu (5 × 20 mm)', g, node: 't1y', mat: 'oksit', pos: [FACE_X, AX.y, AX.z], dir: F, dist: 200, src: 'FOTO', note: 'Beş adet 20×20 mm kater taşır (broşürde 4 yazar). Uç yüksekliği eksene 0,05 mm içinde olmalıdır; altta kalırsa alın ortasında meme bırakır.',
    geo: geo('kater', () => {
      let b = fuse(tr(box(46, 188, 152, { f: 1.5 }), 24, -123.5, -114), tr(box(87, 179, 40, { f: 1.5 }), 44.5, -116.5, -170));
      for (const s of KT) b = cut(b, tr(box(34, 32.6, 110), -0.6, s.o[1] - 16.1, -93), tr(box(34, 20.6, 200), 6.4, s.o[1] - 10, -114));
      for (const y of [-53, -124, -192]) b = cut(b, tr(cyl(19, 160), 36, y, -162), tr(cyl(13, 60), 36, y, -200));
      return b;
    }) });
  const b10 = shc(10, 40), b8 = shc(8, 40), b6 = shc(6, 20), b5 = shc(5, 16), b12 = shc(12, 50);
  bolts({ id: 'kater.v', for: 'kater', geo: b12.geo, fast: b12.fast, g, node: 't1y', dir: F, dist: 240, at: [-53, -124, -192].map(y => [FACE_X + 36, AX.y + y, kz + 28] as V3), src: 'FOTO' });
  bolts({ id: 'kater.f', for: 'kater', geo: b10.geo, fast: b10.fast, g, node: 't1y', dir: F, dist: 200, at: [-50, -114, -177].map(y => [FACE_X + 74, AX.y + y, kz + 40] as V3), src: 'FOTO' });
  KT.forEach((s, k) => {
    node({ id: s.node, parent: 't1y', pos: [FACE_X + s.o[0], AX.y + s.o[1], AX.z + s.o[2]], kind: 'fix' });
    part({ id: `kater.k${k + 1}`, name: `Kater sıkma kaması T${s.no}`, g, node: 't1y', mat: 'siyah', pos: [FACE_X + 10, AX.y + s.o[1] - 26.4, AX.z - 93], dir: [-1, 0, 0], dist: 70, src: 'FOTO', note: 'Kateri alttan yuvaya sıkıştırır. Kama altına talaş girerse uç yüksekliği kayar.', geo: geo('katerkama', () => { let b = box(15, 11.4, 104, { f: 0.8 }); for (const z of [-32, 32]) b = cut(b, tr(alongX(cyl(10.6, 12)), -13.5, 0, z), tr(alongX(cyl(6.6, 40)), -20, 0, z)); return b; }) });
    for (const [i, z] of [-61, -125].entries()) part({ id: `kater.s${k + 1}.${i + 1}`, name: `Kater sıkma cıvatası T${s.no}`, g, node: 't1y', mat: 'oksit', geo: b6.geo, fast: { ...b6.fast, torque: 12 }, pos: [FACE_X + 8.5, AX.y + s.o[1] - 26.4, AX.z + z], rot: [0, -90, 0], dir: [-1, 0, 0], dist: 60 });
  });

  // Canli takim kutusu: bakir renkli govde, on sol dik kosesi pahli, arkada civata flansi
  const cy = AX.y + 111.5, KX = FACE_X + LIVE.boxX0 - 5, mz = 244, LY = [81, 27, -27, -81];
  part({ id: 'canlikutu', name: 'Canlı takım kutusu 4+4 ER25', g, node: 't1y', mat: 'bakir', pos: [KX, cy, AX.z], dir: F, dist: 300, need: ['canlikapak', 'canliust'], src: 'FOTO', note: 'Tek motor sekiz mili birden döndürür: dördü öne (radyal), dördü aynaya (eksenel) bakar. Bakım yedeği: rulman, dişli ve mil için en az 5 adet.',
    geo: geo('canlikutu', () => {
      let b = fuse(tr(box(130, 272, 130, { f: 1.5 }), 70, 0, -130), tr(box(162, 272, 20, { f: 1.5 }), 69, 0, -185));
      b = cut(b, tr(rot(box(50, 300, 50), 45, [0, 1, 0]), 5, 0, -65), tr(box(82, 238, 96, { f: 0 }), 77, 0, -128), tr(box(84, 220, 60), 130, 0, -128), tr(cyl(20, 60), 70, 136, -130).rotate(90, [70, 136, -130], [1, 0, 0]));
      for (const y of LY) b = cut(b, tr(cyl(48, 60), 70, y, -100), tr(alongX(cyl(48, 60)), -10, y, LIVE.axialZ));
      return b;
    }) });
  bolts({ id: 'canlikutu.v', for: 'canlikutu', geo: b8.geo, fast: b8.fast, g, node: 't1y', dir: F, src: 'FOTO', at: [-108, -54, 0, 54, 108].flatMap(y => [[KX - 4, cy + y, AX.z - 175], [KX + 142.5, cy + y, AX.z - 175]] as V3[]) });
  part({ id: 'canlikapak', name: 'Dişli kutusu yan kapağı', g, node: 't1y', mat: 'bakir', pos: [KX + 135, cy, AX.z - 124], dir: X, dist: 190, src: 'FOTO', note: 'Altındaki conta kaçırırsa dişli yağı bor yağına karışır.', geo: geo('canlikapak', () => tr(box(12, 264, 100, { f: 1.5 }), 6, 0, 0)) });
  bolts({ id: 'canlikapak.v', for: 'canlikapak', geo: b6.geo, fast: b6.fast, g, node: 't1y', dir: X, at: [-42, 42].flatMap(z => [-122, -61, 0, 61, 122].map(y => [KX + 147, cy + y, AX.z - 124 + z] as V3)) });
  part({ id: 'canliust', name: 'Canlı kutu üst plakası', g, node: 't1y', mat: 'oksit', pos: [KX + 70, cy + 147, 222], dir: U, dist: 150, need: ['cboyun'], src: 'FOTO', note: 'Motor dönüşü bu plakadan dik mile geçer. Sağ yanındaki dirsek rakorlardan dişli yağı ve soğutma gelir.', geo: geo('canliust', () => cut(box(130, 22, 142, { f: 1.5 }), tr(alongY(cyl(60, 60)), 0, -30, 22))) });
  bolts({ id: 'canliust.v', for: 'canliust', geo: b8.geo, fast: b8.fast, g, node: 't1y', dir: U, at: [[-55, -60], [55, -60], [-55, 40], [55, 40]].map(([x, z]) => [KX + 70 + x, cy + 158, 222 + z] as V3) });
  part({ id: 'cboyun', name: 'Motor boynu ve kaplin gövdesi', g, node: 't1y', mat: 'siyah', pos: [KX + 70, cy + 158, mz], dir: U, dist: 160, need: ['cmotor'], src: 'FOTO', note: 'Motor milini kutunun dik miline bağlayan kaplini korur. Yağ sızarsa alt keçe bitmiştir.', geo: geo('cboyun', () => alongY(cut(rev([[0, 0], [40, 0], [40, 26], [46, 28], [46, 46], [0, 46]]), tr(cyl(62, 80), 0, 0, -10)))) });
  servo({ id: 'cmotor', name: 'Canlı takım motoru 2,4 kW', g, node: 't1y', f: 130, len: 150, pos: [KX + 70, cy + 204, mz], rot: [0, 180, 90], dir: U, need: ['cmotorkap'], src: 'FOTO', note: 'Sekiz canlı mili döndüren, kutunun üstünde dik duran servo. Kılavuz çekerken devir ile ilerleme elektronik olarak eşlenir.' });
  part({ id: 'cdikmil', name: 'Dik giriş mili', g, node: 't1y', mat: 'taslanmis', pos: [KX + 70, cy + 158, AX.z - 130], dir: U, dist: 200, need: ['canliust'], src: 'VARSAYIM', note: 'Motorun dönüşünü ilk yatay mile konik dişliyle verir.', geo: geo('cdikmil', () => fuse(tr(alongY(cyl(16, 74, 1)), 0, -74, 0), tr(alongY(rev([[0, 0], [11, 0], [19, 10], [19, 13], [0, 13]])), 0, -76, 0))) });
  // Motorun paslanmaz muhafazasi: sag alt kosesi hortumlar icin girintili (FOTO)
  part({ id: 'cmotorkap', name: 'Canlı motor muhafazası', g, node: 't1y', mat: 'paslanmaz', pos: [KX + 70, cy + 196, 178], dir: F, dist: 340, src: 'FOTO', note: 'Motoru ve kabloları talaş ile bor yağından korur. Sağ alttaki girintiden spiral kılıflar iner.', geo: geo('cmotorkap', () => {
    const o: [number, number][] = [[-62, 0], [55, 0], [55, 42], [145, 42], [162, 59], [162, 334], [-62, 334]], i: [number, number][] = [[-60, -4], [53, -4], [53, 44], [144, 44], [160, 60], [160, 332], [-60, 332]];
    return cut(poly(o).sketchOnPlane('XY', 0).extrude(152), poly(i).sketchOnPlane('XY', -2).extrude(152));
  }) });
  bolts({ id: 'cmotorkap.v', for: 'cmotorkap', geo: b5.geo, fast: b5.fast, g, node: 't1y', dir: F, src: 'FOTO', at: [-38, 30].map(x => [KX + 70 + x, cy + 208, 330] as V3) });

  // Ic disli dizisi: her mil hizasinda bir konik disli cifti, aralarda duz disli
  const gear = (d: number, w: number, z: number, bore: number): any => { let b = cyl(d, w, 1); const T = []; for (const [x, y] of ring(z, d)) T.push(tr(cyl(d * Math.PI / z * 0.52, w + 2), x, y, -1)); return cut(b, ...T, tr(cyl(bore, w + 4), 0, 0, -2)); };
  const gG = geo('canlidisli', () => alongX(gear(52, 16, 20, 18))), gB = geo('canlikonik', () => { let b = rev([[9, 0], [20, 0], [13, 11], [9, 11]]); for (const [x, y] of ring(16, 36)) b = cut(b, rot(tr(cyl(3.4, 26), 0, 0, -8), 0, [0, 0, 1]).rotate(-34, [0, 0, 0], [-y, x, 0]).translate([x, y, 0])); return b; });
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
    part({ id, name: `${s.name} mili`, g, node: s.node, mat: 'taslanmis', pos: sh(19), rot: s.rot, dir, dist: 170, need: [`somun${s.no}`, `flans${s.no}`], src: 'FOY', note: 'ER25 konik yuvalı mil. Konik kirliyse takım ucunda salgı oluşur ve matkap büyük deler.', geo: gN });
    part({ id: id + '.r1', name: 'Mil rulmanı (NSK)', g, node: s.node, mat: 'celik', pos: sh(43), rot: s.rot, of: id, geo: gR });
    part({ id: id + '.r2', name: 'Mil rulmanı (NSK)', g, node: s.node, mat: 'celik', pos: sh(78), rot: s.rot, of: id, geo: gR });
    part({ id: id + '.k', name: 'Konik dişli', g, node: s.node, mat: 'celik', pos: sh(95), rot: rad ? [0, 0, 0] : [0, -90, 0], of: id, geo: gB });
    part({ id: `somun${s.no}`, name: `ER25 pens somunu T${s.no}`, g, node: s.node, mat: 'oksit', pos: sh(0), rot: s.rot, dir, dist: 60, src: 'FOY', note: 'ER25 somunu 104 Nm ile sıkılır. Pens önce somuna klik sesiyle oturtulur, sonra mile takılır.', geo: gNut });
    // Kare siyah mil flansi, dort kose civatasi (FOTO); govdeyle birlikte durur, donmez
    const at = (a: number, u: number, v: number): V3 => (rad ? [p[0] + u, p[1] + v, p[2] - a] : [p[0] + a, p[1] + v, p[2] + u]);
    part({ id: `flans${s.no}`, name: `Mil flanşı T${s.no}`, g, node: 't1y', mat: 'oksit', pos: at(40, 0, 0), rot: s.rot, dir, dist: 120, need: [`somun${s.no}`], src: 'FOTO', note: 'Rulmanları kutuya kilitler ve labirentle bor yağını dışarıda tutar.', geo: geo('er25flans', () => cut(tr(box(11, 50, 50, { f: 1 }), -5.5, 0, 0), alongX(tr(cyl(42, 60), 0, 0, -30)), ...[[-20, -20], [20, -20], [-20, 20], [20, 20]].map(([y, z]) => alongX(tr(cyl(5.6, 60), z, y, -30))))) });
    bolts({ id: `flans${s.no}.v`, for: `flans${s.no}`, geo: b5.geo, fast: b5.fast, g, node: 't1y', dir, src: 'FOTO', at: [[-20, -20], [20, -20], [-20, 20], [20, 20]].map(([u, v]) => at(29, u, v)) });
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
};
