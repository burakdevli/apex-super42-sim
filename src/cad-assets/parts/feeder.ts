// Robust 80 kisa magazinli cubuk surucu. Olculer URETICI ve FOTO; bkz. docs/DENETIM.md bolum 6.
import { AX, FEED } from '../../spec/layout.ts';
import type { V3 } from '../../spec/types.ts';
import { hinge, screwRing, servo } from '../common.ts';
import { hexBolt, shc } from '../hardware.ts';
import { alongX, box, comp, cut, cyl, fuse, hose, plate, poly, prism, rev, ring, rot, tr, type P2 } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  const g = 'robust', L = FEED.x1 - FEED.x0, X0 = (FEED.x0 + FEED.x1) / 2;
  group({ id: g, name: 'Robust 80 çubuk sürücü', dir: [-1, 0, 0], dist: 700, note: 'Kısa magazinli besleyici. Çubuğun tamamı fener miline girer; bu yüzden boyu mil boyuyla sınırlıdır.' });
  node({ id: 'fray', parent: 'makine', pos: [0, 0, 0], axis: [0, 0, -1], kind: 'lin' }); // enine zemin raylari: arti deger besleyiciyi arkaya ceker
  const N = 'fray', U: V3 = [0, 1, 0], F: V3 = [0, 0, 1];
  // Dugum uzayi = dunya; bar ekseni AX.y, AX.z
  const y0 = AX.y, z0 = AX.z;

  // Zemin raylari: her ayagin altinda enine (torna X yonunde) bir lineer ray. Besleyici kilit acilinca 500 mm yana, arkaya kayar.
  const zc = z0 - 300, flat = (o: P2[], t: number): any => rot(prism(o.map(([x, z]) => [x, -z] as P2), t), -90, [1, 0, 0]);
  for (const [i, x] of [[1, X0 - 780], [2, X0 + 640]] as const) {
    part({ id: `f.ray${i}`, name: `Zemin rayı ${i}`, g, node: 'makine', mat: 'taslanmis', src: 'FOTO', pos: [x, 0, zc], dir: U, dist: 0, note: 'Besleyici bakımda bu raylar üzerinde 500 mm yana çekilir; fener milinin arkası ve çekme borusu açılır.', geo: geo('fzemin', () => { let b: any = tr(box(23, 22, 900, { f: 1.5 }), 0, 23, 0); for (let k = 0; k < 15; k++) b = cut(b, tr(rot(cyl(11, 12), -90, [1, 0, 0]), 0, 26, -420 + k * 60)); return b; }) });
    part({ id: `f.ray${i}.t`, name: 'Zemin plakası', g, node: 'makine', mat: 'siyah', src: 'FOTO', pos: [x, 0, zc], of: `f.ray${i}`, geo: geo('fzeminp', () => fuse(flat([[-55, -380], [-115, -420], [-115, -500], [-70, -540], [70, -540], [115, -500], [115, -420], [55, -380], [55, 380], [130, 430], [130, 500], [70, 545], [-150, 545], [-195, 500], [-195, 420], [-55, 360]], 12), ...[-462, 462].map(z => tr(box(74, 56, 12, { f: 2 }), 0, 38, z)), ...[-462, 462].map(z => tr(rot(cyl(16, 40, 2), z > 0 ? 180 : 0, [1, 0, 0]), 0, 50, z)))) });
    const h = hexBolt(12, 60);
    bolts({ id: `f.ray${i}.v`, for: `f.ray${i}`, geo: h.geo, fast: h.fast, g, node: 'makine', mat: 'cinko', dir: U, at: ([[-70, 500], [90, 480], [-80, -480], [80, -480]] as const).map(([a, z]) => [x + a, 13, zc + z] as V3) });
  }
  for (const [i, z] of [[1, z0 + 215], [2, zc - 510]] as const) part({ id: `f.travers${i}`, name: 'Zemin bağlantı profili', g, node: 'makine', mat: 'siyah', src: 'FOTO', pos: [X0 - 45, 32, z], of: 'f.ray1', geo: geo('ftravers', () => cut(box(1250, 40, 62, { f: 3 }), tr(box(1300, 34, 50), 0, -6, 0))) });
  // Ayaklar ve govde kabini
  for (const [i, x] of [[1, X0 - 780], [2, X0 + 640]] as const) part({ id: `f.ayak${i}`, name: `Taşıyıcı ayak ${i}`, g, node: N, mat: 'siyah', src: 'FOTO', pos: [x, 0, z0 - 60], dir: [0, -1, 0], dist: 0, geo: geo('fayak', () => fuse(tr(cut(box(210, 640, 420, { rv: 8 }), tr(box(200, 660, 410), 0, 0, 0)), 0, 380, 0), tr(box(260, 20, 440, { rv: 8, f: 3 }), 0, 60, 0), ...[-150, 150].map(z => tr(cut(box(60, 30, 88, { f: 2 }), tr(box(24, 20, 100), 0, -8, 0)), 0, 37, z)))) });
  part({ id: 'f.kabin', name: 'Elektrik ve pnömatik kabini', g, node: N, mat: 'siyah', src: 'FOTO', pos: [X0 - 70, 690, z0 - 60], dir: [0, -1, 0], dist: 0, note: 'Sürücü, güç kaynağı ve valf adası burada. Yüksek gerilim uyarısı kapaktadır.', geo: geo('fkabin', () => cut(box(1620, 380, 420, { rv: 6, f: 2 }), tr(box(1612, 372, 420), 0, 0, 6))) });
  part({ id: 'f.kapak1', name: 'Kabin ön kapağı', g, node: N, mat: 'siyah', src: 'FOTO', pos: [X0 - 30, 660, z0 + 152], dir: F, dist: 220, need: ['f.kapak1.m1', 'f.kapak1.m2'], geo: geo('fkapak', () => cut(tr(box(1606, 368, 12, { rv: 5, f: 2 }), 0, 28, 0), tr(box(1598, 360, 12), 0, 28, -4))) });
  for (const [i, x] of [[1, X0 - 400], [2, X0 + 340]] as const) hinge({ id: `f.kapak1.m${i}`, for: 'f.kapak1', g, node: N, at: [x, 520, z0 + 156], rot: [0, 0, 90], dir: F });

  // Ust govde: kiris, on Robust kirisi, arka kiris
  const beam: P2[] = [[-150, -150], [150, -150], [190, -60], [190, 36], [150, 36], [150, -40], [-190, -40], [-190, -110]];
  part({ id: 'f.govde', name: 'Üst gövde', g, node: N, mat: 'aggri', src: 'FOTO', pos: [X0, y0 - 70, z0 - 10], dir: U, dist: 0, note: 'V kanalı, itici rayını ve kapağı taşıyan katlanmış sac gövde.', geo: geo('fgovde', () => { const p = poly(beam.map(([z, y]) => [z, y] as P2)).sketchOnPlane('XY').extrude(L); let b = rot(p, -90, [0, 1, 0]).translate([L / 2, 0, 0]); b = b.fillet(5, (e: any) => e.inDirection('X')); return b; }) });
  part({ id: 'f.onkiris', name: 'Robust ön kirişi', g, node: N, mat: 'beyaz', src: 'FOTO', pos: [X0 + 60, y0 - 88, z0 + 190], dir: F, dist: 240, note: 'Üzerinde marka yazısı bulunan ön kapama kirişi.', geo: geo('fonkiris', () => tr(box(L - 100, 128, 34, { rv: 6, f: 5 }), 0, 0, 0)) });
  const b8 = shc(8, 25);
  bolts({ id: 'f.onkiris.v', for: 'f.onkiris', geo: b8.geo, fast: b8.fast, g, node: N, dir: U, at: [-800, -260, 280, 820].map(x => [X0 + 60 + x, y0 - 24, z0 + 190] as V3) });
  for (const [i, x] of [[1, FEED.x0 + 6], [2, FEED.x1 - 6]] as const) part({ id: `f.yan${i}`, name: `Yan kapama sacı ${i}`, g, node: N, mat: 'aggri', src: 'FOTO', pos: [x, y0 - 90, z0 - 10], dir: [i === 1 ? -1 : 1, 0, 0], dist: 180, geo: geo('fyan', () => { const p: P2[] = [[-216, -70], [-150, -150], [150, -150], [220, -60], [220, 62], [150, 62], [120, 120], [-120, 120], [-216, 60]]; return cut(rot(prism(p.map(([z, y]) => [z, y] as P2), 12, { f: 2 }), -90, [0, 1, 0]).translate([6, 0, 0]), tr(alongX(cyl(104, 40)), -20, 90, 10)); }) });

  // V kanal: cap ayari icin motorla yukselir
  node({ id: 'fv', parent: N, pos: [X0, y0, z0], axis: U, kind: 'lin' });
  part({ id: 'f.vkanal', name: 'V kanal', g, node: 'fv', mat: 'taslanmis', src: 'URETICI', pos: [0, 0, 0], dir: U, dist: 260, need: ['f.ickapak'], note: 'Çubuk V kanalda yatar. Kanal yüksekliği çapa göre ayarlanır; ayar yanlışsa çubuk ekseni fener mili ekseninden kaçar.', geo: geo('fvkanal', () => { const p: P2[] = [[0, 0], [46, 46], [50, 42], [50, 36], [6, -8], [6, -26], [-6, -26], [-6, -8], [-50, 36], [-50, 42], [-46, 46]]; return rot(prism(p, 1960), -90, [0, 1, 0]).translate([1000, 0, 0]); }) });
  for (const i of [0, 1, 2]) part({ id: `f.vtakoz${i}`, name: 'V kanal yükselticisi', g, node: N, mat: 'aluminyum', src: 'URETICI', pos: [X0 - 760 + i * 760, y0 - 70, z0], of: 'f.vkanal', geo: geo('fvtakoz', () => fuse(box(90, 40, 110, { f: 3 }), tr(rot(cyl(26, 34), -90, [1, 0, 0]), 0, 0, 0))) });

  // Itici: kayis tahrikli araba, kilavuz mil, itici cubuk
  node({ id: 'fitici', parent: N, pos: [FEED.x0 + 150, y0, z0], axis: [1, 0, 0], kind: 'lin' });
  part({ id: 'f.kilavuz', name: 'İtici kılavuz mili', g, node: N, mat: 'krom', src: 'URETICI', pos: [X0 - L / 2 + 60, y0 + 40, z0 - 105], dir: U, dist: 340, need: ['f.ickapak'], geo: geo('fkilavuz', () => alongX(cyl(30, L - 120, 2))) });
  part({ id: 'f.kayis', name: 'İtici triger kayışı', g, node: N, mat: 'kaucuk', src: 'URETICI', pos: [X0, y0 - 6, z0 - 118], dir: U, dist: 420, need: ['f.ickapak'], note: 'Kayış atlarsa itici konumu kayar; Parça Boyu hatalı çıkar.', geo: geo('fkayis', () => cut(box(L - 160, 58, 22, { rv: 0 }), box(L - 156, 52, 30))) });
  for (const [i, x] of [[1, -L / 2 + 84], [2, L / 2 - 84]] as const) part({ id: `f.kasnak${i}`, name: 'Sarı poliüretan kayış kasnağı', g, node: N, mat: 'sari', src: 'URETICI', pos: [X0 + x, y0 - 6, z0 - 118], of: 'f.kayis', geo: geo('fkasnak', () => tr(cut(cyl(52, 26, 1), tr(cyl(16, 40), 0, 0, -5), ...ring(5, 32).map(([a, b]) => tr(cyl(7, 40), a, b, -5))), 0, 0, -13)) });
  part({ id: 'f.itici', name: 'İtici araba', g, node: 'fitici', mat: 'aluminyum', src: 'URETICI', pos: [0, 0, 0], dir: U, dist: 300, need: ['f.ickapak'], note: 'Servo ile konumlanır, tork sınırı aşılırsa durur. Tork grafiği sıkışmanın ilk belirtisidir.', geo: geo('fitici', () => cut(fuse(tr(box(130, 74, 70, { f: 4 }), 0, 38, -105), tr(box(60, 26, 130, { f: 3 }), 0, 62, -40), tr(box(44, 70, 30, { f: 3 }), 0, 34, 0)), tr(alongX(cyl(31, 200)), -100, 40, -105))) });
  part({ id: 'f.itici.cubuk', name: 'İtici çubuk', g, node: 'fitici', mat: 'taslanmis', src: 'URETICI', pos: [20, 0, 0], of: 'f.itici', geo: geo('fiticicubuk', () => alongX(rev([[0, 0], [8, 0], [8, 1010], [6, 1014], [0, 1014]]))) });
  part({ id: 'f.itici.uc', name: 'Döner itici ucu', g, node: 'fitici', mat: 'pirinc', src: 'URETICI', pos: [1034, 0, 0], of: 'f.itici', geo: geo('fiticiuc', () => alongX(rev([[0, 0], [8.4, 0], [8.4, 26], [5, 32], [0, 32]]))) });
  servo({ id: 'f.servo', name: 'İtici servo motoru', g, node: N, f: 80, len: 150, pos: [X0 + L / 2 - 84, y0 - 56, z0 - 118], rot: [0, 0, -90], dir: [0, -1, 0], src: 'URETICI', note: 'Çubuğu konum ve tork kontrollü iter.' });

  // Cikis: fotosel, kilavuz burc
  part({ id: 'f.burc', name: 'Çıkış kılavuz burcu', g, node: N, mat: 'celik', src: 'VARSAYIM', pos: [FEED.x1 - 40, y0, z0], dir: [1, 0, 0], dist: 220, note: 'Çubuğu fener miline yönlendirir. Çubuk ağzında çapak varsa ilk burada takılır.', geo: geo('fburc', () => alongX(cut(fuse(cyl(74, 60, 2), tr(cyl(100, 12, 1), 0, 0, 10)), tr(cyl(48, 100), 0, 0, -10), rev([[0, -1], [34, -1], [24, 14], [0, 14]]), ...ring(4, 86).map(([x, y]) => tr(cyl(6.6, 60), x, y, -5))))) });
  const b6 = shc(6, 20);
  bolts({ id: 'f.burc.v', for: 'f.burc', geo: b6.geo, fast: b6.fast, g, node: N, dir: [1, 0, 0], at: ring(4, 86).map(([y, z]) => [FEED.x1 - 18, y0 - y, z0 + z] as V3) });
  part({ id: 'f.fotosel', name: 'Çubuk algılama fotoseli', g, node: N, mat: 'mavi', src: 'URETICI', pos: [FEED.x1 - 96, y0 + 74, z0], dir: U, dist: 150, need: ['f.ickapak'], note: 'Çubuğun önünü ve boyunu algılar. Yağla kirlenirse "çubuk yok" hatası verir.', geo: geo('ffotosel', () => fuse(box(18, 46, 34, { f: 2 }), tr(rot(cyl(9, 6), 90, [1, 0, 0]), 0, -22, 0))) });
  part({ id: 'f.fotosel.b', name: 'Fotosel braketi', g, node: N, mat: 'paslanmaz', pos: [FEED.x1 - 96, y0 + 60, z0 - 60], of: 'f.fotosel', geo: geo('ffotoselb', () => fuse(box(26, 3, 90), tr(box(26, 130, 3), 0, -64, -44))) });

  // Ic siyah kapak
  part({ id: 'f.ickapak', name: 'İç emniyet kapağı', g, node: N, mat: 'siyah', src: 'FOTO', pos: [X0 + 30, y0 + 24, z0 + 30], dir: U, dist: 420, need: ['f.kapak'], note: 'Kapak açıkken itici hareket etmez.', geo: geo('fickapak', () => { const p: P2[] = [[-150, -56], [142, -56], [142, 10], [96, 58], [-100, 58], [-150, 20]], q = p.map(([z, y]) => [z * 0.975, y > 0 ? y - 4 : y - 3] as P2); return cut(rot(prism(p, L - 170, { f: 3 }), -90, [0, 1, 0]).translate([(L - 170) / 2, 0, 0]), rot(prism(q, L - 182), -90, [0, 1, 0]).translate([(L - 182) / 2, 0, 0])); }) });

  // Kapak: facetli kaporta, arka ust menteseden acilir
  node({ id: 'fkapak', parent: N, pos: [X0, y0 + 4, z0 - 200], axis: [1, 0, 0], kind: 'rot' });
  const hood: P2[] = [[0, 0], [-14, 60], [20, 170], [110, 232], [250, 232], [360, 170], [412, 60], [412, 34]];
  part({ id: 'f.kapak', name: 'Üst kapak', g, node: 'fkapak', mat: 'aggri', src: 'FOTO', pos: [0, 0, 0], dir: U, dist: 460, need: ['f.amor1', 'f.amor2'], note: 'İki gazlı amortisörle açık durur. Kapak anahtarı AUTO çalışmayı keser.', geo: geo('fkapakust', () => {
    const inn = hood.map(([z, y]) => [206 + (z - 206) * 0.985, y * 0.985 - 1] as P2), out = [...hood, ...[...inn].reverse()];
    const shell = rot(prism(out, L, {}), -90, [0, 1, 0]).translate([L / 2, 0, 0]);
    const e = (x: number): any => rot(prism([...hood], 4), -90, [0, 1, 0]).translate([x, 0, 0]);
    return fuse(shell, e(L / 2), e(-L / 2 + 4));
  }) });
  part({ id: 'f.kapak.kulp', name: 'Kapak tutamağı', g, node: 'fkapak', mat: 'siyah', src: 'FOTO', pos: [L / 2 - 430, 114, 385], of: 'f.kapak', geo: geo('fkulp', () => { const c = 0.427, n = 0.904; return hose(([[-190, -8], [-190, 34], [-182, 48], [-166, 56], [-120, 58], [0, 58], [120, 58], [166, 56], [182, 48], [190, 34], [190, -8]] as const).map(([x, h]) => [x, h * c, h * n] as [number, number, number]), 24, { sides: 16, seg: 5 }); }) });
  // Gazli amortisor: mil alttaki kirise, govde kapagin yan sacina baglidir. Kapali boy 266, acik boy 481 mm.
  for (const [i, x] of [[1, -L / 2 + 40], [2, L / 2 - 40]] as const) {
    const sx = i === 1 ? -1 : 1, eye = (y: number): any => tr(rot(cyl(18, 10, 1), 90, [0, 1, 0]), -5, y, 0);
    node({ id: `famor${i}`, parent: N, pos: [X0 + x, y0 + 14, z0 + 176], axis: [1, 0, 0], kind: 'rot' });
    part({ id: `f.amor${i}.m`, name: 'Amortisör mili', g, node: `famor${i}`, mat: 'oksit', src: 'FOTO', pos: [0, 0, 0], of: `f.amor${i}`, geo: geo('famormil', () => fuse(eye(0), rot(cyl(10, 244), -90, [1, 0, 0]).translate([0, 8, 0]))) });
    node({ id: `famorm${i}`, parent: `famor${i}`, pos: [0, 0, 0], axis: [0, 1, 0], kind: 'lin' });
    part({ id: `f.amor${i}`, name: `Gazlı amortisör ${i}`, g, node: `famorm${i}`, mat: 'siyah', src: 'FOTO', pos: [0, 0, 0], dir: [sx, 0, 0], dist: 90, note: 'Kapağı taşır. Gövde üstte, mil altta durur: keçe yağlı kalır. Gazı biten amortisör kapağı düşürür: ezilme tehlikesi.', geo: geo('famor', () => fuse(rot(cyl(23, 230, 2), -90, [1, 0, 0]).translate([0, 24, 0]), eye(266))) });
    part({ id: `f.amor${i}.a`, name: 'Amortisör alt mafsalı', g, node: N, mat: 'cinko', pos: [X0 + x, y0 + 14, z0 + 176], of: `f.amor${i}`, geo: geo(`famoralt${i}`, () => fuse(tr(rot(cyl(8, 26, 0.5), 90, [0, 1, 0]), sx < 0 ? -9 : -17, 0, 0), tr(box(5, 44, 36, { rv: 3 }), -sx * 15, -8, 0))) });
    part({ id: `f.amor${i}.u`, name: 'Amortisör üst mafsalı', g, node: 'fkapak', mat: 'cinko', pos: [x, 150, 150], of: `f.amor${i}`, geo: geo(`famorust${i}`, () => fuse(tr(rot(cyl(8, 40, 0.5), 90, [0, 1, 0]), sx < 0 ? -34 : -6, 0, 0), tr(box(4, 40, 40, { rv: 3 }), sx * 34, 0, 0))) });
  }

  // Arka yukleme magazini
  node({ id: 'ftabla', parent: N, pos: [X0 - 40, y0 + 30, z0 - 200], axis: [-1, 0, 0], kind: 'rot' });
  part({ id: 'f.tabla', name: 'Yükleme magazini tablası', g, node: 'ftabla', mat: 'siyah', src: 'FOTO', pos: [0, 0, 0], dir: [0, 0, -1], dist: 460, note: '650 mm derinlik. Çubuklar eğimle öne yuvarlanır; ayırıcı saclar tek tek bırakır.', geo: geo('ftabla', () => { let b = tr(box(1300, 8, 640), 0, -10, -330); b = fuse(b, ...[-600, -300, 0, 300, 600].map(x => tr(box(10, 40, 640), x, -30, -330)), tr(box(1300, 60, 8), 0, 18, -650)); return b; }) });
  for (let i = 0; i < 5; i++) part({ id: `f.ayirici${i + 1}`, name: `Çubuk ayırıcı ${i + 1}`, g, node: 'ftabla', mat: 'celik', src: 'FOTO', pos: [-520 + i * 260, 0, -8], dir: U, dist: 120, note: 'Çap ayarı büyükse iki çubuk birden düşer.', geo: geo('fayirici', () => rot(prism([[-70, -8], [30, -8], [44, 40], [30, 44], [16, 12], [-70, 12]], 8, { f: 1 }), -90, [0, 1, 0]).translate([4, 0, 0])) });
  for (const [i, x] of [[1, -480], [2, 480]] as const) part({ id: `f.piston${i}`, name: `Tabla kaldırma silindiri ${i}`, g, node: N, mat: 'aluminyum', src: 'FOTO', pos: [X0 - 40 + x, 560, z0 - 290], rot: [-28, 0, 0], dir: [0, 0, -1], dist: 320, note: 'Magazin eğimini ayarlayan pnömatik silindir.', geo: geo('fpiston', () => rot(fuse(cyl(50, 300, 2), tr(cyl(20, 180), 0, 0, 290), tr(rot(cyl(28, 34), 90, [0, 1, 0]), -17, 0, 0)), -90, [1, 0, 0])) });

  // Kumanda kutusu (Delta HMI + E-stop) ve ana salter
  const hx = FEED.x1 - 130, hy = 872, hz = z0 + 236;
  part({ id: 'f.hmi', name: 'Robust dokunmatik ekran kutusu', g, node: N, mat: 'siyah', src: 'FOTO', pos: [hx, hy, hz], rot: [-32, 0, 0], dir: F, dist: 220, note: 'Parça boyu, çubuk çapı ve kalan adet buradan girilir.', geo: geo('fhmi', () => cut(tr(box(270, 160, 60, { rv: 8, f: 4 }), 0, 0, -30), tr(box(166, 126, 8, { rv: 3 }), -34, 0, 0))) });
  part({ id: 'f.hmi.cam', name: 'Ekran', g, node: N, mat: 'siyahduz', pos: [hx, hy, hz], rot: [-32, 0, 0], of: 'f.hmi', geo: geo('fhmicam', () => tr(box(164, 124, 2, { rv: 2 }), -34, 0, -3)) });
  part({ id: 'f.hmi.kol', name: 'Ekran taşıyıcı kolu', g, node: N, mat: 'siyah', pos: [hx, hy - 40, hz - 80], of: 'f.hmi', geo: geo('fhmikol', () => box(120, 50, 120, { f: 3 })) });
  node({ id: 'n.festop', parent: N, pos: [hx, hy, hz], kind: 'fix' });
  part({ id: 'f.estop.h', name: 'Sarı halka', g, node: N, mat: 'sari', pos: [hx, hy, hz], rot: [-32, 0, 0], of: 'f.hmi', geo: geo('festoph', () => tr(cyl(48, 2), 94, 20, 0)) });
  part({ id: 'f.estop', name: 'Besleyici acil duruşu', g, node: N, mat: 'kirmizi', src: 'FOTO', pos: [hx, hy, hz], rot: [-32, 0, 0], of: 'f.hmi', note: 'Besleyicinin bütün hareketini keser.', geo: geo('festop', () => tr(rev([[0, 0], [11, 0], [11, 12], [20, 16], [20, 24], [14, 28], [0, 29]]), 94, 20, 0)) });
  node({ id: 'n.fsalter', parent: N, pos: [hx - 6, 700, z0 + 158], axis: [0, 0, -1], kind: 'rot' });
  part({ id: 'f.salter.g', name: 'Ana şalter gövdesi', g, node: N, mat: 'sari', src: 'FOTO', pos: [hx - 6, 700, z0 + 158], dir: F, dist: 120, geo: geo('fsalterg', () => box(66, 66, 8, { rv: 6, f: 1.5 })) });
  part({ id: 'f.salter', name: 'Ana şalter kolu', g, node: 'n.fsalter', mat: 'kirmizi', pos: [0, 0, 0], of: 'f.salter.g', note: 'Besleyici ana enerjisi.', geo: geo('fsalter', () => fuse(tr(cyl(44, 12, 2), 0, 0, 3), tr(box(16, 46, 22, { rv: 4, f: 3 }), 0, 0, 18))) });

  // El kumandasi: on kirisin ucundaki kancada
  const px = FEED.x1 - 46, py = y0 - 60, pz = z0 + 236;
  node({ id: 'n.pend', parent: N, pos: [px, py, pz], kind: 'fix' });
  part({ id: 'f.kumanda', name: 'Robust el kumandası', g, node: 'n.pend', mat: 'plastik', src: 'FOTO', pos: [0, 0, 0], dir: F, dist: 180, note: 'MANUAL modda ileri, geri ve yükleme; AUTO modda çevrim.', geo: geo('fkumanda', () => { const p: P2[] = [[-40, -112], [40, -112], [46, -60], [44, 10], [56, 40], [56, 104], [44, 116], [-44, 116], [-56, 104], [-56, 40], [-44, 10], [-46, -60]]; return tr(prism(p, 34, { f: 6, rv: 8 }), 0, 0, -34); }) });
  part({ id: 'f.kumanda.serit', name: 'Kırmızı kenar şeridi', g, node: 'n.pend', mat: 'kirmizi', pos: [0, 0, 0], of: 'f.kumanda', geo: geo('fkumserit', () => tr(cut(prism([[-57.500, 40], [57.5, 40], [57.5, 105], [45, 117.5], [-45, 117.5], [-57.5, 105]], 5), prism([[-55, 36], [55, 36], [55, 103], [43, 115], [-43, 115], [-55, 103]], 9).translate([0, 0, -2])), 0, 0, -20)) });
  const keys: [string, string, string, number, number][] = [['manual', 'tusmavi', 'MANUAL: elle çalışma', -20, -8], ['auto', 'tusyesil', 'AUTO: otomatik çevrim', 20, -8], ['yukari', 'kirmizi', '▲: magazinden çubuk yükler', 0, -32], ['geri', 'kirmizi', '◀◀: itici geri', -20, -56], ['ileri', 'kirmizi', '▶▶: itici ileri', 20, -56], ['asagi', 'kirmizi', '▼: V kanalı indirir, artığı bırakır', 0, -80]];
  for (const [id, m, t, x, y] of keys) part({ id: `p.${id}`, name: t, g, node: 'n.pend', mat: m as any, src: 'FOTO', pos: [x, y, 0], dir: F, of: 'f.kumanda', note: t, geo: geo('fkumtus', () => box(24, 17, 4, { rv: 3, f: 1 })) });
  ([['alarm', -28, 92], ['chuck', 0, 92], ['eob', 28, 92], ['manual', -24, 66], ['auto', 24, 66]] as const).forEach(([id, x, y]) => part({ id: `pl.${id}`, name: 'Kumanda LED', g, node: 'n.pend', mat: 'led', pos: [x, y, 0], of: 'f.kumanda', geo: geo('fkumled', () => cyl(5, 1.4, 0.4)) }));

  // Sinyal lambasi kolda
  part({ id: 'f.sinyal.kol', name: 'Sinyal lambası kolu', g, node: N, mat: 'siyah', src: 'FOTO', pos: [FEED.x0 - 10, y0 + 20, z0 + 150], dir: [-1, 0, 0], dist: 160, geo: geo('fsinyalkol', () => fuse(alongX(tr(cyl(34, 70, 3), 0, 0, -60)), tr(rot(cyl(20, 190, 2), -90, [1, 0, 0]), -52, 0, 0), tr(rot(cyl(50, 30, 6), -90, [1, 0, 0]), -52, 190, 0))) });
  part({ id: 'f.sinyal', name: 'Besleyici sinyal lambası', g, node: N, mat: 'led', src: 'FOTO', pos: [FEED.x0 - 62, y0 + 240, z0 + 150], of: 'f.sinyal.kol', note: 'Çubuk bittiğinde yanıp söner.', geo: geo('fsinyal', () => rot(rev([[0, 0], [23, 0], [23, 52], [18, 62], [0, 64]]), -90, [1, 0, 0])) });
  // Ray kilit kolu
  node({ id: 'n.fkilit', parent: 'makine', pos: [X0 - 780 - 150, 13, z0 + 188], axis: [0, 1, 0], kind: 'rot' });
  part({ id: 'f.kilit', name: 'Ray kilit kolu', g, node: 'n.fkilit', mat: 'kirmizi', src: 'FOTO', pos: [0, 0, 0], dir: F, dist: 120, note: 'Kilit açılınca besleyici enine raylar üzerinde 500 mm yana çekilir. Kilitlenmeden çalıştırılmaz: eksen kaçar, çubuk sıkışır.', geo: geo('fkilit', () => fuse(rot(cyl(30, 34, 3), -90, [1, 0, 0]), tr(rot(box(130, 16, 22, { f: 5 }), 14, [0, 0, 1]), 66, 34, 0))) });
  void comp; void plate; void screwRing;
};
