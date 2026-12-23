// Fener mili: kutu, A2-5 mil, NSK rulmanlar, 173E pens, cekme borusu, hidrolik silindir, triger kayisli tahrik, fren diski, enkoder.
// Arka dizilim FOTO 26–28 (23.12.2026); milimetreler kayis ve silindir oranindan: VARSAYIM.
import { AX, FACE_X, HEAD, TUBE_X } from '../../spec/layout.ts';
import type { V3 } from '../../spec/types.ts';
import { servo } from '../common.ts';
import { shc } from '../hardware.ts';
import { alongX, box, comp, cut, cyl, fuse, hexPrism, hose, plate, poly, prism, rev, ring, rot, tr, type P2, type P3 } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'fener', L = HEAD.x1 - HEAD.x0, MY = 690; // MY: motor ekseni, milin tam altinda
  group({ id: g, name: 'Fener mili ve pens', dir: [-1, 0, 0], dist: 0, note: '5000 dev/dak, 7,5 kW. Çubuk milin içinden geçer, 173E pens çubuğu sıkar.' });
  node({ id: 'fener.eksen', parent: 'makine', pos: [0, AX.y, AX.z], kind: 'fix' });
  node({ id: 'mil', parent: 'fener.eksen', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'rot' });
  node({ id: 'cekme', parent: 'mil', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 'fener.motor', parent: 'makine', pos: [0, MY, AX.z], axis: [1, 0, 0], kind: 'rot' });
  const E = 'fener.eksen', X: V3 = [1, 0, 0], Xn: V3 = [-1, 0, 0];

  part({ id: 'fkutu', name: 'Fener mili kutusu', g, node: E, mat: 'siyah', pos: [(HEAD.x0 + HEAD.x1) / 2, -20, 0], dir: [0, 1, 0], dist: 330, src: 'FOTO', note: 'Altı kaburgalı siyah dökme gövde. Kaburgalar ısıyı havaya verir. Ön ve arka rulman yuvaları tek bağlamada işlenir; eksen kaçıklığı burada belirlenir.',
    need: ['fmil', 'fren.braket', 'fkapakar', 'enk.kafa'],
    geo: geo('fkutu', () => {
      const pr = (e: number): P2[] => [[-176, -165 + e], [-176, 165 - e], [118 - e * 0.4, 165 - e], [165 - e, 118 - e * 0.4], [165 - e, -118 + e * 0.4], [118 - e * 0.4, -165 + e]];
      const ex = (o: P2[], x: number, l: number): any => poly(o).sketchOnPlane('YZ', x).extrude(l), w = L - 40;
      let b = fuse(ex(pr(0), -w / 2, w), tr(box(L - 30, 34, 372, { f: 3 }), 0, -193, 0));
      for (let i = 0; i < 5; i++) b = cut(b, cut(tr(ex([[-170, -180], [-170, 180], [180, 180], [180, -180]], -6, 12), -108 + i * 54, 0, 0), tr(ex([[-190, -151], [-190, 151], [112, 151], [151, 112], [151, -112], [112, -151]], -8, 16), -108 + i * 54, 0, 0)));
      return cut(b, tr(alongX(cyl(210, L + 40)), -L / 2 - 20, 20, 0));
    }) });
  const b16 = shc(16, 60);
  bolts({ id: 'fkutu.v', for: 'fkutu', geo: b16.geo, fast: b16.fast, g, node: E, dir: [0, 1, 0], at: [-128, -43, 43, 128].flatMap(x => [-174, 174].map(z => [(HEAD.x0 + HEAD.x1) / 2 + x, -196, z] as V3)), dist: 200 });

  // Rulman yuvasi (kovan)
  const x0 = HEAD.x0, x1 = HEAD.x1;
  part({ id: 'fkovan', name: 'Rulman kovanı', g, node: E, mat: 'celik', pos: [x0 - 6, 0, 0], dir: X, dist: 420, need: ['fkapakon'], note: 'Rulmanları taşıyan taşlanmış kovan.', geo: geo('fkovan', () => alongX(cut(fuse(cyl(209, L - 8, 2), tr(cyl(256, 22, 2), 0, 0, L - 20)), tr(cyl(140, L + 40), 0, 0, -20), ...ring(8, 234).map(([x, y]) => tr(cyl(11, 60), x, y, L - 40))))) });
  const b10 = shc(10, 40);
  bolts({ id: 'fkovan.v', for: 'fkovan', geo: b10.geo, fast: b10.fast, g, node: E, dir: X, at: ring(8, 234).map(([y, z]) => [x1 - 4, -y, z] as V3), dist: 120 });
  part({ id: 'fkapakon', name: 'Ön labirent kapak', g, node: E, mat: 'celik', pos: [x1 - 4, 0, 0], dir: X, dist: 330, need: ['aynagovde'], note: 'Labirent keçe. Bor yağının ve talaşın rulmana girmesini hava perdesiyle önler.', geo: geo('fkapakon', () => alongX(cut(rev([[70, 0], [103, 0], [103, 12], [92, 24], [70, 24]]), ...ring(6, 188).map(([x, y]) => fuse(tr(cyl(6.6, 60), x, y, -10), tr(cyl(11.5, 10), x, y, 12)))))) });
  const b6 = shc(6, 20);
  bolts({ id: 'fkapakon.v', for: 'fkapakon', geo: b6.geo, fast: b6.fast, g, node: E, dir: X, at: ring(6, 188).map(([y, z]) => [x1 + 8, -y, z] as V3) });

  // Mil: A2-5 burun, delik 45 (FOY)
  part({ id: 'fmil', name: 'Fener mili (A2-5 burun, Ø45 delik)', g, node: 'mil', mat: 'taslanmis', pos: [0, 0, 0], dir: X, dist: 700, src: 'FOY', need: ['fkapakon', 'aynagovde', 'kasnakF', 'arafl', 'somunF'], note: 'Isıl işlemli, taşlanmış mil. A2-5 konik burun aynayı hem merkezler hem alın yüzeyine çeker. Salgı 0,003 mm sınırındadır.',
    geo: geo('fmil', () => alongX(cut(rev([[22.5, x0 - 145], [32, x0 - 145], [32, x0 - 10], [37.5, x0 - 10], [37.5, x1 - 130], [45, x1 - 130], [45, x1 - 6], [66.5, x1 - 6], [66.5, x1 + 14], [41.2, x1 + 14], [41, x1 + 25], [27, x1 + 25], [24, x1 - 30], [22.5, x1 - 34]] as P2[]), ...ring(6, 104.8).map(([x, y]) => tr(cyl(11, 80), x, y, x1 - 20))))) });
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

  part({ id: 'fkapakar', name: 'Arka rulman kapağı', g, node: E, mat: 'oksit', src: 'FOTO', pos: [x0 - 20, 0, 0], dir: Xn, dist: 260, need: ['kasnakF', 'enk.halka'], note: 'Arka rulmanları yerinde tutar ve gresi içeride saklar.', geo: geo('fkapakar', () => alongX(cut(cyl(240, 39, 2), tr(cyl(110, 60), 0, 0, -10), tr(cyl(211, 40), 0, 0, 13), ...ring(6, 225).map(([x, y]) => tr(cyl(6.6, 60), x, y, -10))))) });
  bolts({ id: 'fkapakar.v', for: 'fkapakar', geo: b6.geo, fast: b6.fast, g, node: E, dir: Xn, src: 'FOTO', at: ring(6, 225).map(([y, z]) => [x0 - 20, -y, z] as V3) });

  // Disli kasnak ve triger kayis (FOTO 28: kasnagin disleri kayisin kenarinda gorunur)
  const xk = x0 - 108, pulley = (d: number, bore: number, n: number): any => {
    const t: P2[] = []; for (let i = 0; i < n; i++) for (const [k, q] of [[0, 0], [0.42, 0], [0.55, 4.5], [0.87, 4.5]] as const) { const a = ((i + k) / n) * 2 * Math.PI; t.push([(d / 2 - q) * Math.cos(a), (d / 2 - q) * Math.sin(a)]); }
    return cut(fuse(poly(t).sketchOnPlane('YZ', 0).extrude(50), tr(alongX(cyl(d - 14, 58)), 0, 0, 0)), tr(alongX(cyl(bore, 90)), -10, 0, 0), ...ring(6, (d + bore) / 2 - 4).map(([y, z]) => tr(alongX(cyl((d - bore) * 0.15, 90)), -10, y, z)));
  };
  part({ id: 'kasnakF', name: 'Fener mili dişli kasnağı', g, node: 'mil', mat: 'oksit', src: 'FOTO', pos: [xk, 0, 0], dir: Xn, dist: 320, need: ['fren.disk', 'kayis'], geo: geo('kasnakF', () => pulley(190, 64, 60)) });
  part({ id: 'kasnakM', name: 'Motor dişli kasnağı', g, node: 'fener.motor', mat: 'oksit', src: 'VARSAYIM', pos: [xk, 0, 0], dir: Xn, dist: 260, need: ['kayis', 'fmotor'], geo: geo('kasnakM', () => pulley(134, 38, 42)) });
  part({ id: 'kayis', name: 'Triger (dişli) kayış', g, node: 'makine', mat: 'kaucuk', src: 'FOTO', pos: [xk, 0, 0], dir: Xn, dist: 480, need: ['fren.disk', 'fmotor'], note: 'Motoru mile kaymadan bağlar. Gevşek kayış yüksek torkta diş atlar: spindle speed alarmı ve yüzeyde titreşim izi yapar.', geo: geo('kayis', () => {
    // Iki kasnagi saran dis teget profil; (y, z) duzleminde
    const A = [AX.z, AX.y, 101], B = [AX.z, MY, 73], hull = (e: number): any => {
      const pts: P2[] = [], dz = A[0] - B[0], dy = A[1] - B[1], D = Math.hypot(dz, dy), a = Math.atan2(dy, dz), k = Math.acos((A[2] - B[2]) / D);
      for (let i = 0; i <= 24; i++) { const t = a - k + (i / 24) * 2 * k; pts.push([A[1] + (A[2] + e) * Math.sin(t), A[0] + (A[2] + e) * Math.cos(t)]); }
      for (let i = 0; i <= 24; i++) { const t = a + k + (i / 24) * (2 * Math.PI - 2 * k); pts.push([B[1] + (B[2] + e) * Math.sin(t), B[0] + (B[2] + e) * Math.cos(t)]); }
      return poly(pts).sketchOnPlane('YZ', 1).extrude(42);
    };
    return cut(hull(0), hull(-5.5));
  }) });

  // Fener motoru: kayisin sol tarafinda; arkasi kapidaki panjurlu kutuya girer (FOTO 24, 26)
  const xm = x0 - 136;
  servo({ id: 'fmotor', name: 'Fener mili motoru 7,5 kW (Syntec)', g, node: 'makine', f: 200, len: 330, pos: [xm, MY, AX.z], rot: [0, 180, 0], dir: Xn, need: ['solkapi2', 'h.siz1', 'h.siz2'], src: 'FOTO', note: '7,5 kW Syntec fener mili motoru. Milin altındadır; arka ucu kapıdaki panjurlu kutunun içinde soğur, panjur tıkanırsa motor ısınır. Sabit tork bölgesi düşük devirde; kalın paslanmazda devir düşürmek yerine ilerlemeyi ayarla.' });
  part({ id: 'fmotor.e1', name: 'Motor etiketi', g, node: 'makine', mat: 'mavi', src: 'FOTO', pos: [xm - 82, MY + 22, AX.z + 94], of: 'fmotor', geo: geo('fmotore1', () => box(74, 44, 2)) });
  part({ id: 'fmotor.e2', name: 'Motor uyarı etiketi', g, node: 'makine', mat: 'turuncu', src: 'FOTO', pos: [xm - 30, MY + 18, AX.z + 94], of: 'fmotor', geo: geo('fmotore2', () => box(22, 56, 2)) });
  part({ id: 'fmotorplaka', name: 'Motor gergi plakası', g, node: 'makine', mat: 'dokum', src: 'FOTO', pos: [xm, 680, AX.z], dir: Xn, dist: 420, need: ['fmotor'], note: 'Motor bu dik plakaya bağlanır. Kayış gerginliği plakanın yarıklarından ayarlanır.', geo: geo('fmotorplaka', () => cut(tr(rot(plate(260, 300, 20, { r: 6, f: 2 }), 90, [0, 1, 0]), 0, 0, 0), tr(alongX(cyl(120, 60)), -20, 10, 0), ...[-104, 104].flatMap(z => [-70, 90].map(y => tr(box(60, 44, 13, { rv: 0 }), 10, y, z))))) });
  part({ id: 'fmotormil', name: 'Motor mili', g, node: 'fener.motor', mat: 'taslanmis', pos: [xm - 4, 0, 0], of: 'kasnakM', geo: geo('fmotormil', () => alongX(cyl(38, 90, 2))) });

  // Fren diski ve kaliper: braket kutunun ustune yarikli deliklerden baglanir
  part({ id: 'fren.disk', name: 'Fener mili fren diski', g, node: 'mil', mat: 'taslanmis', src: 'FOTO', pos: [x0 - 122, 0, 0], dir: Xn, dist: 360, need: ['arafl', 'fren.kaliper'], note: 'Mille birlikte döner. Yüzeyine yağ bulaşırsa fren tutmaz; çizik ve renk değişimi balatanın sürttüğünü gösterir.', geo: geo('frendisk', () => alongX(cut(cyl(240, 8, 1), tr(cyl(66, 30), 0, 0, -10)))) });
  part({ id: 'fren.kaliper', name: 'Fren kaliperi', g, node: E, mat: 'kirmizi', src: 'FOTO', pos: [x0 - 118, 142, 0], dir: [0, 1, 0], dist: 200, need: ['h.fren'], note: 'Diski iki yandan sıkar. Görevi fotoğraftan kesin okunmaz; C ekseni konumlanınca mili kilitlediği varsayılır.', geo: geo('frenkaliper', () => {
    let b = poly([[-26, -46], [-26, 46], [16, 48], [42, 30], [42, -30], [16, -48]]).sketchOnPlane('YZ', -27).extrude(54);
    b = fuse(b, tr(box(34, 30, 96, { f: 2 }), 0, -21, 0));
    return cut(b, tr(box(12, 60, 140), 0, -32, 0), ...[-14, 14].flatMap(x => [tr(cyl(6, 30), x, -4, 40), tr(rot(cyl(9, 20), -90, [1, 0, 0]), x, 30, 0)]));
  }) });
  part({ id: 'fren.braket', name: 'Kaliper braketi', g, node: E, mat: 'dokum', src: 'FOTO', pos: [x0 - 90, 145, 0], dir: [0, 1, 0], dist: 240, need: ['fren.kaliper', 'fren.disk'], note: 'Yarıklı delikleri kaliperi diske göre ortalar. Ortalanmazsa tek balata aşınır.', geo: geo('frenbraket', () => cut(fuse(tr(box(14, 92, 118, { f: 1.5 }), 7, 6, 0), tr(box(286, 16, 128, { f: 1.5 }), 146, 8, 0)), ...[[70, 30], [96, -34], [236, 30], [236, -34]].flatMap(([x, z]) => [tr(box(48, 40, 13), x, 8, z)]))) });
  const b12 = shc(12, 40);
  bolts({ id: 'fren.braket.v', for: 'fren.braket', geo: b12.geo, fast: b12.fast, g, node: E, dir: [0, 1, 0], src: 'FOTO', at: [[70, 30], [96, -34], [236, 30], [236, -34]].map(([x, z]) => [x0 - 90 + x, 161, z] as V3) });
  bolts({ id: 'fren.kaliper.v', for: 'fren.kaliper', geo: b10.geo, fast: b10.fast, g, node: E, dir: X, src: 'FOTO', at: [-26, 26].map(z => [x0 - 76, 178, z] as V3), dist: 60 });
  const hat = (id: string, name: string, mat: 'kaucuk' | 'seffaf', d: number, pts: P3[], of: string | null, note: string, o: any = {}): void => { part({ id, name, g, node: 'makine', mat, src: 'FOTO', pos: [0, 0, 0], dir: [0, 0, 1], dist: 220, need: o.need ?? ['solkapi2'], of: of ?? undefined, note, geo: geo(id, () => hose(pts, d, o)) }); };
  part({ id: 'h.fren.r', name: 'Pirinç dirsek rakor', g, node: E, mat: 'pirinc', src: 'FOTO', pos: [x0 - 132, 190, 8], of: 'h.fren', geo: geo('frenrakor', () => fuse(tr(rot(hexPrism(15, 24), -90, [1, 0, 0]), 0, -8, 0), tr(box(17, 17, 17, { f: 2 }), 0, 14, 0), tr(alongX(cyl(13, 34, 1)), -40, 14, 0), tr(alongX(hexPrism(17, 12)), -32, 14, 0))) });
  hat('h.fren', 'Fren hortumu', 'kaucuk', 15, [[x0 - 168, 1354, 358], [x0 - 204, 1358, 344], [x0 - 228, 1332, 288], [x0 - 230, 1230, 224], [x0 - 228, 1000, 220], [x0 - 226, 760, 228], [x0 - 224, 545, 232]], null, 'Kaliperin basınç hattı. Nereden geldiği fotoğrafta görünmez.', { sides: 12 });

  // Enkoder: kasnagin onunde ince halka, kutuya bagli okuma kafasi
  part({ id: 'enk.halka', name: 'Mil enkoder halkası', g, node: 'mil', mat: 'taslanmis', src: 'FOTO', pos: [x0 - 44, 0, 0], dir: Xn, dist: 280, need: ['kasnakF', 'enk.kafa'], note: 'Okuma kafası bu halkadan milin açısını sayar. Diş çekme ve C ekseni bu ölçüye dayanır.', geo: geo('enkhalka', () => alongX(cut(fuse(cyl(206, 8, 0.8), tr(cyl(150, 14, 1), 0, 0, -3)), tr(cyl(66, 40), 0, 0, -10)))) });
  part({ id: 'enk.kafa', name: 'Enkoder okuma kafası', g, node: E, mat: 'aluminyum', src: 'FOTO', pos: [x0 - 40, 12, 118], dir: [0, 0, 1], dist: 160, note: 'Halkaya olan boşluğu sentille ayarlanır. Boşluk artarsa ya da araya talaş girerse mil konumu kaybolur, diş bozulur.', geo: geo('enkkafa', () => fuse(cut(box(26, 62, 24, { f: 1.5 }), tr(box(40, 6, 14), 12, 22, 6)), tr(box(48, 40, 8), 34, 0, 7), tr(box(6, 62, 38, { f: 1 }), 57, 0, 24))) });
  const b6u = shc(6, 20);
  bolts({ id: 'enk.kafa.v', for: 'enk.kafa', geo: b6u.geo, fast: b6u.fast, g, node: E, dir: [0, 0, 1], src: 'FOTO', at: [-15, 13].map(y => [x0 - 42, 12 + y, 130] as V3) });
  hat('h.enk', 'Enkoder kablo kılıfı', 'kaucuk', 13, [[x0 - 40, 1194, 468], [x0 - 38, 1260, 478], [x0 - 10, 1322, 482], [x0 + 60, 1336, 486], [x0 + 165, 1330, 520], [x0 + 246, 1352, 606], [x0 + 274, 1500, 630], [x0 + 278, 1900, 632]], 'enk.kafa', '', { sides: 12, rib: 1.1, ribPitch: 5 });

  // Hidrolik dondurme silindiri, yag dagiticisi, sizinti kutusu ve cekme borusu
  part({ id: 'arafl', name: 'Silindir ara flanşı', g, node: 'mil', mat: 'oksit', src: 'FOTO', pos: [x0 - 145, 0, 0], dir: Xn, dist: 420, need: ['silindir'], note: 'Döner silindiri fener milinin arka ucuna bağlar. Alın salgısı büyürse silindir titrer.', geo: geo('arafl', () => alongX(cut(cyl(206, 23, 1), tr(cyl(65, 60), 0, 0, -10)))) });
  part({ id: 'silindir', name: 'Hidrolik döner silindir', g, node: 'mil', mat: 'celik', pos: [x0 - 230, 0, 0], dir: Xn, dist: 520, need: ['silindirkapak'], src: 'FOTO', note: 'Dönerken pensi açıp kapatan içi boş silindir. Basınç düşerse çubuk kayar, parça boyu değişir.', geo: geo('silindir', () => alongX(cut(rev([[26, 0], [104, 0], [112, 6], [112, 36], [110.5, 37.5], [110.5, 40], [112, 41.5], [112, 80], [107, 85], [26, 85]]), ...ring(6, 176).map(([x, y]) => tr(cyl(16, 14), x, y, -2))))) });
  bolts({ id: 'silindir.v', for: 'silindir', geo: b10.geo, fast: b10.fast, g, node: 'mil', dir: Xn, at: ring(6, 176).map(([y, z]) => [x0 - 218, -y, z] as V3) });
  part({ id: 'silindirkapak', name: 'Silindir yağ dağıtıcısı', g, node: E, mat: 'aluminyum', src: 'FOTO', pos: [x0 - 307, 0, 0], dir: Xn, dist: 330, need: ['sizintikap', 'h.siz2'], note: 'Sabit duran kanatlı dağıtıcı. Açma ve kapama hatları buraya bağlanır; sızan yağ alttaki saydam hortumla döner. Kanatların arası talaşla dolarsa yağ ısınır.', geo: geo('silindirkapak', () => {
    let b = alongX(rev([[27, 0], [66, 0], [74, 14], [82, 50], [97, 56], [97, 75], [27, 75]]));
    for (let i = 0; i < 9; i++) b = fuse(b, rot(tr(box(56, 24, 7), 28, 78, 0), -112 + i * 28, [1, 0, 0]));
    b = fuse(b, tr(box(58, 92, 40, { f: 5 }), 33, -26, 70), tr(box(60, 74, 74, { f: 6 }), 34, -96, 20));
    return cut(b, tr(alongX(cyl(54, 120)), -20, 0, 0), ...[8, -30].map(y => tr(cyl(17, 20), 30, y, 82)));
  }) });
  part({ id: 'silindirkapak.t', name: 'Dağıtıcı kör tapaları', g, node: E, mat: 'oksit', src: 'FOTO', pos: [x0 - 277, 0, 82], of: 'silindirkapak', geo: geo('silindirtapa', () => fuse(...[8, -30].map(y => tr(cut(cyl(17, 6, 1), hexPrism(8, 20, 2)), 0, y, 0)))) });
  part({ id: 'silindirkapak.e', name: 'Silindir etiketi', g, node: E, mat: 'sari', src: 'FOTO', pos: [x0 - 273, -84, 57.5], of: 'silindirkapak', geo: geo('silindiretiket', () => box(44, 8, 1.4)) });
  part({ id: 'silindirkapak.f', name: 'Silindir etiketi', g, node: E, mat: 'cinko', src: 'FOTO', pos: [x0 - 273, -100, 57.5], of: 'silindirkapak', geo: geo('silindiretiket2', () => box(44, 24, 1.2)) });
  part({ id: 'sizintikap', name: 'Sızıntı toplama kutusu', g, node: E, mat: 'aluminyum', src: 'FOTO', pos: [x0 - 345, 0, 0], dir: Xn, dist: 240, need: ['cekmeborusu', 'h.siz1'], note: 'Çubuğun içinden geri gelen bor yağını tutar ve saydam hortumla aşağı verir. Hortumu tıkanırsa bor yağı borunun ucundan yere akar.', geo: geo('sizintikap', () => cut(fuse(box(72, 124, 124, { f: 5 }), tr(rot(cyl(50, 26, 2), 90, [1, 0, 0]), 0, -58, 0)), tr(alongX(cyl(56, 120)), -60, 0, 0))) });
  for (const [i, r] of [[1, [0, 0, 0]], [2, [-90, 0, 0]]] as const) part({ id: `sizintikap.k${i}`, name: 'Sekizgen kapak', g, node: E, mat: 'oksit', src: 'FOTO', pos: i > 1 ? [x0 - 345, 62, 0] : [x0 - 345, 0, 62], rot: r as unknown as V3, of: 'sizintikap', geo: geo('sizintisekiz', () => { const a = 31, c = 11; return cut(prism([[-a, -a + c], [-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c]], 5, { f: 0.8 }), tr(cyl(11, 12), 0, 0, -2), ...[-22, 22].map(y => tr(box(34, 6, 12, { rv: 2.6 }), 0, y, 4))); }) });
  for (const [k, pts, nm] of [['1', [[x0 - 345, 1072, 350], [x0 - 345, 1010, 354], [x0 - 342, 930, 420], [x0 - 338, 840, 482], [x0 - 334, 700, 502], [x0 - 326, 540, 506]], 'Bor yağı sızıntı hortumu'], ['2', [[x0 - 273, 1024, 370], [x0 - 273, 960, 362], [x0 - 270, 880, 280], [x0 - 266, 780, 222], [x0 - 262, 640, 214], [x0 - 258, 540, 214]], 'Silindir sızıntı yağı hortumu']] as const) {
    hat('h.siz' + k, nm, 'seffaf', 34, pts as unknown as P3[], null, 'Telli saydam hortum; içinden akan görünür. Sürekli akış artarsa silindirin keçesi aşınmıştır.', { sides: 14, rib: 1.4, ribPitch: 7 });
    part({ id: `h.siz${k}.k`, name: 'Hortum kelepçesi', g, node: 'makine', mat: 'cinko', src: 'FOTO', pos: [pts[0][0], 1030 - (k === '2' ? 40 : 0), k === '1' ? 353 : 366], of: 'h.siz' + k, geo: geo('sizkelepce', () => fuse(rot(cut(cyl(42, 12), tr(cyl(36, 30), 0, 0, -5)), -90, [1, 0, 0]), tr(box(20, 10, 10, { f: 1 }), 0, 6, 24))) });
  }
  part({ id: 'cekmeborusu', name: 'Çekme borusu', g, node: 'cekme', mat: 'celik', pos: [TUBE_X, 0, 0], dir: Xn, dist: 900, need: ['pens'], src: 'FOTO', note: 'Silindirin hareketini pense taşır. Çubuk bu borunun içinden geçer; iç çapı çubuk sınırını belirler (en fazla 42 mm). Arka ucu kapıdaki açıklıktan dışarı çıkar.', geo: geo('cekmeborusu', () => alongX(cut(cyl(44.6, x1 - 6 - TUBE_X, 1), tr(cyl(42.6, 1200), 0, 0, -10), tr(box(60, 9, 12), 0, 0, 4)))) });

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
