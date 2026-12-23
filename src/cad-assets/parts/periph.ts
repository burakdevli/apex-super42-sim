// Cevre uniteleri: talas ve parca konveyoru, sogutma, hidrolik, yaglama, pnomatik, klima, mist, chiller, regulator, pano ici.
import { AX } from '../../spec/layout.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { screwRing } from '../common.ts';
import { hexBolt, shc } from '../hardware.ts';
import { alongX, box, comp, cut, cyl, fuse, helix, hexPrism, hose, louvers, plate, poly, prism, rev, ring, rot, tr, type P2, type P3 } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

const n = 'makine', U: V3 = [0, 1, 0], F: V3 = [0, 0, 1], X: V3 = [1, 0, 0], B: V3 = [0, 0, -1], XL: V3 = [-1, 0, 0];
const up = (s: any): any => rot(s, -90, [1, 0, 0]);
const line = (id: string, g: string, name: string, mat: MatId, d: number, pts: P3[], o: any = {}): void => { part({ id, name, g, node: o.node ?? n, mat, pos: [0, 0, 0], dir: o.dir ?? U, dist: o.dist ?? 0, of: o.of, note: o.note, src: 'FOTO', geo: geo(id, () => hose(pts, d, o)) }); };

export default (): void => {
  // ---- Talas konveyoru
  let g = 'talas';
  group({ id: g, name: 'Talaş konveyörü ve soğutma tankı', dir: X, dist: 900, note: 'Talaşı arabaya, süzülen bor yağını tanka taşır.' });
  const cw = 330, cz = 350;
  part({ id: 'tk.govde', name: 'Talaş konveyörü gövdesi', g, node: n, mat: 'siyah', src: 'FOTO', pos: [0, 0, cz], dir: X, dist: 0, need: ['tk.muhafaza'], note: 'Paletli bant tipi. Paslanmaz ip talaş sararsa tork sınırlayıcı kayar.', geo: geo('tkgovde', () => {
    const o: P2[] = [[-300, 150], [1080, 150], [1190, 190], [1540, 800], [1785, 800], [1785, 1010], [1440, 1010], [1400, 985], [1085, 420], [1000, 400], [-300, 400]], i: P2[] = [[-296, 156], [1078, 156], [1186, 194], [1534, 806], [1779, 806], [1779, 1004], [1442, 1004], [1404, 980], [1088, 414], [1002, 394], [-296, 394]];
    let b = poly(o).sketchOnPlane('XY', -cw / 2).extrude(cw).fillet(4, (e: any) => e.inDirection('Z'));
    b = cut(b, poly(i).sketchOnPlane('XY', -cw / 2 + 5).extrude(cw - 10), tr(box(1100, 60, cw - 40), 280, 400, 0), tr(box(180, 60, cw - 40), 1660, 800, 0));
    return b;
  }) });
  part({ id: 'tk.bant', name: 'Paletli bant', g, node: n, mat: 'celik', src: 'VARSAYIM', pos: [0, 0, cz], dir: U, dist: 260, need: ['tk.govde'], geo: geo('tkbant', () => {
    const P: P2[] = [[-240, 330], [1040, 330], [1130, 360], [1470, 930], [1700, 930]], S: any[] = [];
    for (let k = 0; k < P.length - 1; k++) { const [a, b] = [P[k], P[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m = Math.max(1, Math.round(L / 62)); for (let i = 0; i < m; i++) { const f = (i + 0.5) / m; S.push(tr(rot(fuse(box(L / m - 3, 4, cw - 40), ...(i % 5 ? [] : [tr(box(4, 34, cw - 50), 0, 16, 0)])), t, [0, 0, 1]), a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0)); } }
    return comp(S);
  }) });
  const gz = cz + cw / 2;
  part({ id: 'tk.muhafaza', name: 'Zincir muhafazası', g, node: n, mat: 'siyah', src: 'FOTO', pos: [1650, 900, gz + 38], dir: F, dist: 260, note: 'Sarı etiketler: dönen parça ve sıkışma tehlikesi.', geo: geo('tkmuhafaza', () => { const o: P2[] = [[-150, -230], [90, -250], [130, -190], [120, 150], [60, 230], [-60, 235], [-120, 170], [-165, -170]]; return cut(prism(o, 76, { rv: 34, f: 5 }).translate([0, 0, -38]), prism(o.map(([x, y]) => [x * 0.96, y * 0.97] as P2), 76).translate([0, 0, -44])); }) });
  screwRing({ for: 'tk.muhafaza', g, node: n, at: [1650, 900, gz + 76], w: 230, h: 400, pitch: 200, dir: F, inset: 22 });
  part({ id: 'tk.disli1', name: 'Zincir dişlileri', g, node: n, mat: 'celik', src: 'VARSAYIM', pos: [1650, 900, gz + 30], dir: F, dist: 190, need: ['tk.muhafaza'], geo: geo('tkdisli', () => { const sp = (d: number, z: number): any => cut(cyl(d, 10, 1), ...ring(z, d).map(([x, y]) => tr(cyl(d * Math.PI / z * 0.55, 14), x, y, -2)), tr(cyl(24, 20), 0, 0, -4)); return comp([tr(sp(150, 26), 0, -110, 0), tr(sp(96, 17), 0, 120, 0)]); }) });
  node({ id: 'tkmotor', parent: n, pos: [1640, 1100, cz - 10], kind: 'fix' });
  part({ id: 'tk.motor', name: 'Redüktörlü konveyör motoru', g, node: n, mat: 'cinko', src: 'FOTO', pos: [1640, 1096, cz], dir: U, dist: 260, note: 'CHIP CW ileri, CHIP CCW geri çalıştırır. Geri yön yalnızca sıkışma açmak içindir.', geo: geo('tkmotor', () => { let b = fuse(cyl(150, 200, 4), tr(cyl(158, 46, 6), 0, 0, 200), tr(box(150, 130, 120, { rv: 14, f: 5 }), 0, -6, -58), tr(box(100, 60, 90, { f: 6 }), 0, 92, 90), tr(box(190, 14, 200, { f: 2 }), 0, -82, -10)); for (let i = 0; i < 28; i++) { const a = i * 360 / 28; if (a > 60 && a < 120) continue; b = cut(b, rot(tr(box(12, 5, 170), 75, 0, 108), a, [0, 0, 1])); } return tr(b, 0, 0, -20); }) });
  const b10 = shc(10, 40);
  bolts({ id: 'tk.motor.v', for: 'tk.motor', geo: b10.geo, fast: b10.fast, g, node: n, dir: U, at: [[-82, -100], [82, -100], [-82, 60], [82, 60]].map(([x, z]) => [1640 + x, 1021, cz + z] as V3) });
  part({ id: 'tk.kutu', name: 'Konveyör kumanda kutusu', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [1470, 1062, gz - 60], dir: U, dist: 160, note: 'Yerel seçici şalter ve acil duruş.', geo: geo('tkkutu', () => tr(box(170, 74, 100, { rv: 6, f: 3 }), 0, -10, 0)) });
  part({ id: 'tk.kutu.e', name: 'Konveyör acil duruşu', g, node: n, mat: 'kirmizi', pos: [1510, 1089, gz - 60], of: 'tk.kutu', geo: geo('tkestop', () => up(rev([[0, 0], [10, 0], [10, 10], [19, 14], [19, 21], [13, 26], [0, 27]]))) });
  part({ id: 'tk.kutu.s', name: 'Konveyör seçici şalteri', g, node: n, mat: 'plastik', pos: [1430, 1089, gz - 60], of: 'tk.kutu', geo: geo('tksecici', () => up(fuse(cyl(28, 8, 1), tr(box(8, 26, 14, { f: 1 }), 0, 0, 12)))) });
  // Talas arabasi
  part({ id: 'talasarabasi', name: 'Tekerlekli talaş arabası', g, node: n, mat: 'siyah', src: 'FOTO', pos: [1760, 0, cz], dir: X, dist: 420, note: 'Pirinç ve paslanmaz talaşı ayrı toplanır; karışık hurdanın değeri düşer.', geo: geo('talasarabasi', () => { const o: P2[] = [[-170, 170], [170, 170], [330, 640], [-330, 640]], b = cut(prism(o, 560).translate([0, 0, -280]), prism(o.map(([x, y]) => [x * 0.975, y + 6] as P2), 548).translate([0, 0, -274])); return fuse(b, tr(box(420, 30, 520, { f: 3 }), 0, 152, 0), tr(rot(cyl(30, 560, 2), 0, [0, 0, 1]), 352, 690, -280), ...[-262, 262].map(z => tr(rot(box(26, 80, 26), -20, [0, 0, 1]), 338, 662, z))); }) });
  for (const [i, [x, z]] of ([[-150, -200], [150, -200], [-150, 200], [150, 200]] as const).entries()) part({ id: `talasarabasi.t${i}`, name: 'Tekerlek', g, node: n, mat: 'kaucuk', pos: [1760 + x, 66, cz + z], of: 'talasarabasi', geo: geo('tkteker', () => tr(cyl(130, 38, 6), 0, 0, -19)) });
  // Sogutma tanki
  const tz = -110, tx = 1130;
  part({ id: 'tank', name: 'Bor yağı tankı', g, node: n, mat: 'siyah', src: 'FOTO', pos: [tx, 180, tz], dir: X, dist: 300, need: ['tank.kapak'], note: 'Konsantrasyon paslanmazda %8–10 tutulur; refraktometre ile ölçülür.', geo: geo('tank', () => cut(box(390, 280, 580, { rv: 6, f: 3 }), tr(box(382, 280, 572, { rv: 4 }), 0, 6, 0))) });
  part({ id: 'tank.sivi', name: 'Bor yağı', g, node: n, mat: 'sivi', pos: [tx, 250, tz], of: 'tank', geo: geo('tanksivi', () => box(380, 4, 570)) });
  part({ id: 'tank.kapak', name: 'Tank kapağı', g, node: n, mat: 'siyah', src: 'FOTO', pos: [tx, 324, tz], dir: U, dist: 180, need: ['pompa'], geo: geo('tankkapak', () => cut(box(394, 8, 584, { rv: 6 }), tr(up(cyl(130, 40)), 0, -20, 60))) });
  part({ id: 'pompa', name: 'Dikey daldırma pompa', g, node: n, mat: 'siyah', src: 'FOTO', pos: [tx, 328, tz + 60], dir: U, dist: 330, note: 'Emiş süzgeci tıkanırsa debi düşer; paslanmazda takım ömrü hemen kısalır.', geo: geo('pompa', () => { let b = fuse(cyl(170, 14, 2), tr(cyl(110, 40, 2), 0, 0, 12), tr(cyl(136, 180, 4), 0, 0, 50), tr(cyl(144, 40, 8), 0, 0, 228), tr(cyl(96, 230, 2), 0, 0, -228), tr(rot(cyl(46, 100, 2), 90, [0, 1, 0]), 20, 0, 30), tr(box(60, 70, 80, { f: 4 }), -76, 0, 150)); for (let i = 0; i < 24; i++) b = cut(b, rot(tr(box(8, 5, 160), 68, 0, 142), i * 15, [0, 0, 1])); return up(b); }) });
  const h8 = hexBolt(8, 30);
  bolts({ id: 'pompa.v', for: 'pompa', geo: h8.geo, fast: h8.fast, g, node: n, mat: 'cinko', dir: U, at: ring(4, 152, 45).map(([x, z]) => [tx + x, 342, tz + 60 + z] as V3) });
  part({ id: 'vana', name: 'Küresel vana', g, node: n, mat: 'pirinc', src: 'FOTO', pos: [tx + 150, 358, tz + 60], dir: U, dist: 200, note: 'Bor yağı debisini ayarlar.', geo: geo('vana', () => fuse(alongX(tr(cyl(38, 74, 2), 0, 0, -37)), up(cyl(16, 34, 1)))) });
  part({ id: 'vana.kol', name: 'Vana kolu', g, node: n, mat: 'kirmizi', pos: [tx + 150, 394, tz + 60], of: 'vana', geo: geo('vanakol', () => tr(box(96, 6, 18, { f: 2 }), 38, 0, 0)) });
  part({ id: 'seviye', name: 'Seviye camı', g, node: n, mat: 'cam', src: 'FOTO', pos: [tx + 199, 190, tz + 180], dir: X, dist: 80, geo: geo('seviye', () => box(14, 150, 26, { f: 3 })) });
  part({ id: 'seviye.g', name: 'Seviye camı çerçevesi', g, node: n, mat: 'aluminyum', pos: [tx + 198, 190, tz + 180], of: 'seviye', geo: geo('seviyeg', () => cut(box(10, 180, 34, { f: 2 }), box(20, 140, 18))) });
  line('h.sog1', g, 'Bor yağı basma hortumu', 'seffaf', 34, [[tx + 190, 358, tz + 60], [tx + 290, 380, tz + 20], [tx + 210, 560, tz - 60], [tx + 40, 640, tz - 40], [980, 560, tz + 20], [820, 640, 40], [600, 940, 120]], { of: 'vana', sides: 14 });

  // Memeler
  part({ id: 'meme.blok', name: 'Soğutma dağıtım bloğu', g, node: n, mat: 'siyah', src: 'FOTO', pos: [-264, AX.y + 236, AX.z + 236], dir: X, dist: 180, note: 'Sol iç duvarda, lambanın altındadır. Dört çıkışın ikisi doğrudan rakorlu, ikisi sarı kollu küresel vanalıdır. Seçim M08 (yağ) ve M07 (hava) ile yapılır.', geo: geo('memeblok', () => fuse(tr(box(62, 50, 78, { f: 1.5 }), 0, 0, -42), tr(box(62, 50, 78, { f: 1.5 }), 0, 0, 42))) });
  // Bakir borular: uclari yon verilmis sekilde kalir (FOTO). Alttaki ikisi kesme bolgesine, usttekiler takim ucuna bakar.
  const nozzle = (id: string, z: number, name: string, end: P3, ust: number, note?: string): void => {
    const x = -262, y = AX.y + 236, a: P3 = [x, y - 24, AX.z + 236 + z], pts: P3[] = [a, [x, y - 74, a[2]], [x + 6, y - 112, a[2] - 16], [x + 24, y - 118, a[2] - 52], [x + 44, y - 70, a[2] - 92], [(x + 44 + end[0]) / 2, y + ust, (a[2] - 92 + end[2]) / 2], [end[0] - 6, (y + ust + end[1]) / 2 + 14, end[2] + 12], end];
    line(id, g, name, 'bakir', 9, pts, { of: 'meme.blok', note, sides: 12 });
    part({ id: `${id}.r`, name: 'Boru rakoru', g, node: n, mat: 'oksit', pos: [x, y - 25, a[2]], rot: [90, 0, 0], of: 'meme.blok', geo: geo('memerakor', () => fuse(cyl(15, 12), hexPrism(19, 14, 12), tr(cyl(16, 12, 1.5), 0, 0, 26))) });
  };
  nozzle('meme1', 62, 'Bor yağı borusu 1', [-142, AX.y + 58, AX.z + 14], -26); nozzle('meme2', 24, 'Bor yağı borusu 2', [-134, AX.y + 56, AX.z - 4], -8);
  nozzle('meme3', -24, 'Hava borusu', [-128, AX.y + 128, AX.z + 10], 34, 'Fotoğrafta dört boru da bakırdır; hangisinin hava verdiği görülmez. Bu borunun hava olması varsayımdır.'); nozzle('meme4', -62, 'Bor yağı borusu 3', [-156, AX.y + 122, AX.z - 4], 40);
  for (const [i, z] of [-24, -62].entries()) part({ id: `meme.vana${i + 1}`, name: `Boru vanası ${i + 1}`, g, node: n, mat: 'sari', src: 'FOTO', pos: [-262, AX.y + 196, AX.z + 236 + z], of: 'meme.blok', note: 'Kol boruya dikse kapalıdır.', geo: geo('memevana', () => fuse(tr(box(8, 12, 16, { f: 2 }), 12, 0, 0), tr(rot(box(9, 74, 14, { f: 3 }), -32, [0, 0, 1]), 30, -26, 0))) });

  // ---- Parca yakalama
  g = 'parca';
  group({ id: g, name: 'Parça yakalayıcı ve parça konveyörü', dir: XL, dist: 420, note: 'Şartname: işlenmiş parça yüzeyi zarar görmeyecek. Yakalayıcı ve bant yumuşak yüzeylidir.' });
  const pz = 748, py = 820, pl = 1240, pcx = -770;
  part({ id: 'pk.govde', name: 'Parça konveyörü gövdesi', g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: [pcx, py, pz], dir: XL, dist: 420, note: 'Yavaş bant; parçalar üst üste binmeden tavaya iner.', geo: geo('pkgovde', () => cut(box(pl, 74, 142, { f: 2 }), tr(box(pl + 10, 74, 126), 0, 8, 0), box(pl - 80, 40, 200))) });
  part({ id: 'pk.bant', name: 'Yeşil konveyör bandı', g, node: n, mat: 'yesil', src: 'FOTO', pos: [pcx, py + 6, pz], dir: U, dist: 200, geo: geo('pkbant', () => { const o: P2[] = [], i: P2[] = [], R = 26, h = pl / 2 - 40; for (const [s, a0] of [[1, -90], [-1, 90]] as const) for (let k = 0; k <= 8; k++) { const a = (a0 + k * 22.5) * Math.PI / 180; o.push([s * h + Math.cos(a) * R, Math.sin(a) * R]); i.push([s * h + Math.cos(a) * (R - 3), Math.sin(a) * (R - 3)]); } return cut(poly(o).sketchOnPlane('XY', -60).extrude(120), poly(i).sketchOnPlane('XY', -62).extrude(124)); }) });
  for (const s of [-1, 1]) part({ id: `pk.tambur${s}`, name: 'Bant tamburu', g, node: n, mat: 'celik', pos: [pcx + s * (pl / 2 - 40), py + 6, pz], of: 'pk.bant', geo: geo('pktambur', () => tr(fuse(cyl(45, 118, 1), tr(cyl(14, 140), 0, 0, -11)), 0, 0, -59)) });
  part({ id: 'pk.motor', name: 'Konveyör motor muhafazası', g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: [-1290, py + 4, pz + 122], dir: F, dist: 200, geo: geo('pkmotor', () => box(150, 96, 104, { f: 3 })) });
  part({ id: 'pk.rocker', name: 'Işıklı rocker şalter', g, node: n, mat: 'led', src: 'FOTO', pos: [-1290, py + 10, pz + 176], of: 'pk.motor', note: 'Parça konveyörünü elle açar.', geo: geo('pkrocker', () => box(20, 28, 8, { rv: 2, f: 2 })) });
  part({ id: 'pk.tava', name: 'Paslanmaz parça tavası', g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: [-1520, py - 110, pz + 40], dir: XL, dist: 260, note: 'İşlenen parçalar burada toplanır; 15 dakikada bir ölçü alınır.', geo: geo('pktava', () => cut(box(330, 70, 420, { rv: 6 }), tr(box(326, 70, 416, { rv: 4 }), 0, 3, 0))) });
  part({ id: 'pk.tavaayak', name: 'Tava desteği', g, node: n, mat: 'paslanmaz', pos: [-1360, py - 100, pz], of: 'pk.tava', geo: geo('pktavaayak', () => box(40, 40, 120)) });
  // Yarikli paslanmaz oluk (FOTO): aynanin altinda bekler, mil uzayinca kesilen parcanin altina girer; parca tampona kadar kayar.
  node({ id: 'yakala', parent: n, pos: [-236, AX.y - 170, AX.z + 195], axis: [1, 0, 0], kind: 'lin' });
  node({ id: 'yakalak', parent: 'yakala', pos: [0, 0, 0], axis: [1, 0, 0], kind: 'rot' });
  part({ id: 'yk.tepsi', name: 'Yarıklı parça oluğu', g, node: 'yakalak', mat: 'paslanmaz', src: 'FOTO', pos: [0, 0, 0], dir: F, dist: 200, need: [], note: 'Kesme bitmeden önce parçanın altına uzanır. Yarıklardan bor yağı ve ince talaş süzülür, parça oluktan tampona kayar.', geo: geo('yktepsi', () => {
    const yan: P2[] = [[-176, 78], [-176, 94], [-60, 48], [60, 40], [140, 30], [172, 8], [180, -20], [180, -104], [176, -104], [150, -66]], W = 112;
    const wall = (x: number): any => tr(rot(poly(yan.map(([z, y]) => [-z, y] as P2)).sketchOnPlane('XY', 0).extrude(2), 90, [0, 1, 0]), x, 0, 0);
    let f = box(W, 2, 386); for (const [i, z] of [-120, -60, 0, 60].entries()) for (const x of [-30, 0, 30]) f = cut(f, tr(box(5, 10, 38, { rv: 2.4 }), x + (i % 2) * 3, 0, z));
    return fuse(tr(rot(f, 23.7, [1, 0, 0]), 0, 2, 1), wall(-W / 2), wall(W / 2 - 2), tr(box(W, 84, 2), 0, -62, 180));
  }) });
  part({ id: 'yk.ped', name: 'Beyaz plastik tampon', g, node: 'yakalak', mat: 'krem', src: 'FOTO', pos: [0, -26, 164], of: 'yk.tepsi', note: 'Oluktan kayan parçayı yumuşak durdurur. Ezilince değiştirilir.', geo: geo('ykped', () => rot(box(107, 16, 28, { f: 1.5 }), 14, [1, 0, 0])) });
  part({ id: 'yk.kol', name: 'Oluk mili', g, node: 'yakala', mat: 'taslanmis', src: 'FOTO', pos: [-56, -52, 40], dir: X, dist: 200, need: ['yk.tepsi'], note: 'Oluğu sağa, parçanın altına taşıyan taşlanmış mil.', geo: geo('ykkol', () => fuse(tr(alongX(cyl(22, 170, 1.5)), -172, 0, 0), tr(box(16, 60, 54, { f: 1.5 }), -8, 10, 0))) });
  part({ id: 'yk.piston', name: 'Oluk mili yatağı ve pnömatik silindiri', g, node: n, mat: 'siyah', src: 'FOTO', pos: [-297, AX.y - 222, AX.z + 235], dir: X, dist: 200, need: ['yk.kol'], note: 'Hava basıncı düşerse oluk geç gelir, parça talaşa düşer.', geo: geo('ykpiston', () => cut(fuse(tr(box(12, 112, 112, { f: 1.5 }), 6, 0, 0), tr(alongX(cyl(46, 190, 2)), -190, 0, 0), tr(alongX(cyl(36, 14, 1)), 12, 0, 0)), alongX(tr(cyl(22.4, 400), 0, 0, -180)))) });
  { const b = shc(8, 25); bolts({ id: 'yk.piston.v', for: 'yk.piston', geo: b.geo, fast: b.fast, g, node: n, dir: X, src: 'FOTO', at: [[-42, -42], [42, -42], [-42, 42], [42, 42]].map(([y, z]) => [-285, AX.y - 222 + y, AX.z + 235 + z] as V3) }); }
  part({ id: 'pk.uckapak', name: 'Konveyör uç kapağı', g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: [-130, py - 2, pz], dir: U, dist: 180, note: 'Bant tamburunu talaştan korur. Kırmızı uçlu iki sensör oluğun konumunu bildirir.', geo: geo('pkuckapak', () => cut(box(110, 104, 160, { f: 1.5 }), tr(box(130, 104, 155), -12, -3, 0))) });
  for (const s of [-1, 1]) part({ id: `pk.sensor${s}`, name: 'Oluk konum sensörü', g, node: n, mat: 'oksit', src: 'FOTO', pos: [-130, py - 34, pz + s * 56], of: 'pk.uckapak', geo: geo('pksensor', () => tr(alongX(cyl(12, 64, 1)), 10, 0, 0)) }), part({ id: `pk.sensor${s}.u`, name: 'Sensör ucu', g, node: n, mat: 'kirmizi', pos: [-58, py - 34, pz + s * 56], of: 'pk.uckapak', geo: geo('pksensoru', () => alongX(cyl(15, 20, 1.5))) });
  // Kasalar
  for (const [i, x, y, z] of [[1, -1560, 0, 820], [2, -1560, 290, 820], [3, -2050, 0, 1180]] as const) part({ id: `kasa${i}`, name: 'Plastik parça kasası', g, node: n, mat: i === 3 ? 'siyah' : 'lacivert', src: 'FOTO', pos: [x, y, z], dir: F, dist: 300, geo: geo('kasa', () => { let b = cut(tr(box(400, 280, 300, { rv: 14 }), 0, 141, 0), tr(box(388, 280, 288, { rv: 10 }), 0, 147, 0)); b = fuse(b, tr(cut(box(416, 18, 316, { rv: 14 }), box(388, 30, 288, { rv: 10 })), 0, 268, 0)); return cut(b, ...[-150, 150].map(z2 => tr(box(110, 34, 40, { rv: 0 }), 0, 226, z2))); }) });

  // ---- Hidrolik
  g = 'hidrolik';
  group({ id: g, name: 'Hidrolik ünite', dir: XL, dist: 700, note: 'Pens silindirini besler. Gösterge değeri kolondaki regülatörden ayarlanır.' });
  part({ id: 'hu.tank', name: 'Hidrolik tank', g, node: n, mat: 'siyah', src: 'FOTO', pos: [735, 130, -760], dir: B, dist: 0, note: 'Elektrik panosunun altında, yerde durur ve kulpundan arkaya çekilir. 40 L ve ISO VG 32 varsayımdır. Yağ 55 °C üstünde incelir ve pens basıncı düşer.', geo: geo('hutank', () => fuse(box(380, 220, 340, { rv: 6, f: 3 }), tr(box(384, 6, 344, { rv: 6 }), 0, 108, 0), tr(cyl(34, 14, 2), -140, 50, -183), tr(cut(box(110, 60, 14, { rv: 12 }), tr(box(86, 42, 20, { rv: 8 }), 0, 8, 0)), 20, 30, -176))) });
  part({ id: 'hu.motor', name: 'Hidrolik motor ve pompa', g, node: n, mat: 'siyah', src: 'VARSAYIM', pos: [815, 240, -740], dir: B, dist: 420, geo: geo('humotor', () => { let b = fuse(up(cyl(170, 24, 3)), tr(up(cyl(150, 190, 5)), 0, 20, 0), tr(up(cyl(156, 44, 8)), 0, 206, 0), tr(box(80, 90, 60, { f: 4 }), 90, 110, 0)); for (let i = 0; i < 24; i++) b = cut(b, rot(tr(box(9, 170, 5), 75, 118, 0), i * 15, [0, 1, 0])); return b; }) });
  part({ id: 'hu.valf', name: 'Pens yön valfi', g, node: n, mat: 'dokum', src: 'VARSAYIM', pos: [615, 298, -850], dir: B, dist: 300, note: '4/2 solenoid valf. Bobin enerjisi kesilince pens kapalı kalır.', geo: geo('huvalf', () => fuse(box(110, 110, 90, { f: 3 }), tr(alongX(cyl(46, 80, 2)), 55, 24, 0), tr(alongX(cyl(46, 80, 2)), -135, 24, 0), tr(box(40, 40, 40, { f: 3 }), 95, 64, 0))) });
  part({ id: 'hu.aku', name: 'Hidrolik akümülatör', g, node: n, mat: 'mavi', src: 'VARSAYIM', pos: [640, 242, -680], dir: B, dist: 460, need: ['hu.valf'], note: 'Enerji kesilince pens basıncını birkaç dakika korur.', geo: geo('huaku', () => up(rev([[0, 0], [20, 0], [24, 24], [48, 40], [55, 60], [55, 150], [44, 176], [0, 186]]))) });
  line('h.hid1', g, 'Pens kapama hortumu', 'kaucuk', 22, [[560, 320, -860], [470, 250, -935], [300, 160, -945], [-300, 90, -950], [-860, 160, -950], [-960, 420, -930], [-972, 900, -700], [-980, 1200, -200], [-985, 1260, 160], [-984, 1240, 350]], { of: 'hu.valf' });
  line('h.hid2', g, 'Pens açma hortumu', 'kaucuk', 22, [[560, 296, -850], [470, 210, -930], [300, 128, -935], [-300, 60, -940], [-840, 130, -935], [-930, 420, -910], [-945, 900, -680], [-965, 1170, -180], [-984, 1230, 220], [-984, 1200, 384], [-984, 1196, 384]], { of: 'hu.valf' });
  for (const [i, dz2] of [[1, 0], [2, 34], [3, 68], [4, 102]] as const) line(`h.dem${i}`, g, 'Sağ yan hidrolik hortum demeti', i === 4 ? 'krem' : 'kaucuk', i === 4 ? 46 : 26, [[1022, 2216, -150 - dz2], [1040, 2150, -190 - dz2], [1034, 1900, -400 - dz2 * 0.3], [1032, 1400, -416 - dz2 * 0.3], [1034, 860, -410 - dz2 * 0.3], [1040, 420, -430 - dz2], [1036, 200, -480 - dz2], [970, 130, -540 - dz2 * 1.2], [920, 130, -590 - dz2 * 1.3]], { of: 'hu.tank', rib: i === 4 ? 3 : 0, ribPitch: 12 });

  // ---- Yaglama
  g = 'yag';
  group({ id: g, name: 'Merkezi yağlama', dir: B, dist: 340, note: 'Kızak ve vidalı millere ölçülü yağ basar. Yağ bitince alarm verir, işleme bitince makine durur.' });
  part({ id: 'yag.pompa', name: 'Yağlama pompası', g, node: n, mat: 'siyah', src: 'FOTO', pos: [-820, 850, -936], dir: B, dist: 160, note: 'Liangsheng BE-3 (BE2232-210X), 110–140 ml/dak, 17–20 kgf/cm². Yağ ISO VG 32. Etikete göre 30 dakikada bir 15–20 saniye çalışır. Hata kodları: ERO yağ az, ERP basınç düşük, ERS süre aşımı.', geo: geo('yagpompa', () => fuse(box(190, 110, 96, { rv: 6, f: 4 }), tr(box(210, 16, 90, { f: 2 }), 0, 62, 6))) });
  part({ id: 'yag.depo', name: 'Yağ haznesi', g, node: n, mat: 'seffaf', src: 'FOTO', pos: [-820, 730, -938], of: 'yag.pompa', geo: geo('yagdepo', () => box(196, 140, 104, { rv: 14, f: 5 })) });
  part({ id: 'yag.sivi', name: 'Kızak yağı', g, node: n, mat: 'yagsari', pos: [-820, 710, -938], of: 'yag.pompa', geo: geo('yagsivi', () => box(188, 92, 96, { rv: 10 })) });
  part({ id: 'yag.kapak', name: 'Kırmızı dolum kapağı', g, node: n, mat: 'kirmizi', src: 'FOTO', pos: [-760, 920, -936], of: 'yag.pompa', geo: geo('yagkapak', () => up(cyl(44, 24, 3))) });
  part({ id: 'yag.gosterge', name: 'Yağ basınç göstergesi', g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: [-880, 926, -936], rot: [0, 180, 0], of: 'yag.pompa', geo: geo('yaggosterge', () => fuse(cyl(44, 22, 3), tr(up(cyl(12, 40)), 0, -36, 10))) });
  line('h.yag', g, 'Yağlama hattı', 'kaucuk', 8, [[-800, 900, -900], [-780, 930, -850], [-720, 910, -760], [-660, 892, -721], [-626, 890, -720]], { of: 'yag.pompa', sides: 8 });

  // ---- Pnomatik
  g = 'pnomatik';
  group({ id: g, name: 'Pnömatik şartlandırma', dir: XL, dist: 320, note: 'Kapı, yakalayıcı, hava üfleme ve labirent keçe havası buradan geçer. Çalışma basıncı 6 bar.' });
  // Yerlesim 184111 fotografindan: solda valf ve bobin, sagda manometreli regulator, altta rakorlar ve cabuk baglantilar
  const pn: V3 = [-1003, 1150, 604], W = (z: number, y: number, x = 0): V3 => [pn[0] - x, y, z];
  part({ id: 'pn.valf', name: 'Solenoid valf (5/2)', g, node: n, mat: 'aluminyum', src: 'FOTO', pos: W(604, 1146, 24), dir: XL, dist: 140, need: ['pn.bobin'], note: 'Bobin enerjilenince hava yön değiştirir. Bobin yanarsa silindir son konumunda kalır.', geo: geo('pnvalf', () => { let b = box(38, 86, 42, { f: 1.5 }); for (const y of [-24, 0, 24]) b = cut(b, tr(rot(cyl(11, 20), 90, [0, 1, 0]), -30, y, 0)); return b; }) });
  part({ id: 'pn.valf.k', name: 'Valf uç kapakları', g, node: n, mat: 'plastik', pos: W(604, 1146, 24), of: 'pn.valf', geo: geo('pnvalfk', () => fuse(tr(box(36, 24, 40, { f: 2 }), 0, 55, 0), tr(box(36, 12, 40, { f: 2 }), 0, -49, 0), tr(box(8, 60, 8), 14, 0, 0))) });
  part({ id: 'pn.bobin', name: 'Valf bobini 24 V DC', g, node: n, mat: 'plastik', src: 'FOTO', pos: W(606, 1238, 26), dir: XL, dist: 190, geo: geo('pnbobin', () => fuse(box(34, 50, 34, { f: 3 }), up(tr(cyl(15, 10, 1), 0, 0, 24)))) });
  part({ id: 'pn.fis', name: 'DIN bobin fişi', g, node: n, mat: 'plastik', src: 'FOTO', pos: W(572, 1240, 26), of: 'pn.bobin', geo: geo('pnfis', () => fuse(box(28, 40, 28, { f: 3 }), up(tr(cyl(16, 24, 1), 0, -4, -42)))) });
  line('h.kablo1', g, 'Bobin kablo spirali', 'gri', 11, [[-1029, 1198, 576], [-1024, 1120, 574], [-1016, 940, 572], [-1016, 700, 570], [-1040, 560, 540]], { of: 'pn.bobin', sides: 10, rib: 0.9, ribPitch: 5 });
  part({ id: 'pn.reg.b', name: 'Regülatör braketi', g, node: n, mat: 'oksit', src: 'FOTO', pos: W(716, 1156, 3), of: 'pn.reg', geo: geo('pnregb', () => fuse(cut(box(4, 44, 84, { rv: 3 }), tr(rot(cyl(7, 20), 90, [0, 1, 0]), -10, 10, 32)), tr(box(26, 4, 40), -12, -4, -16))) });
  part({ id: 'pn.reg', name: 'Hava basınç regülatörü', g, node: n, mat: 'plastik', src: 'FOTO', pos: W(690, 1118, 42), dir: XL, dist: 170, need: ['pn.gosterge'], note: 'Üstteki topuz çekilip çevrilir, basılınca kilitlenir. Çalışma basıncı 6 bar.', geo: geo('pnreg', () => fuse(box(50, 46, 50, { f: 5 }), up(tr(cyl(40, 16, 2), 0, 0, 22)), up(tr(cyl(44, 34, 7), 0, 0, 40)), up(tr(cyl(30, 14, 3), 0, 0, -36)))) });
  part({ id: 'pn.gosterge', name: 'Hava göstergesi', g, node: n, mat: 'plastik', src: 'FOTO', pos: W(690, 1110, 66), rot: [0, -90, 0], dir: XL, dist: 120, geo: geo('pngosterge', () => cut(cyl(60, 24, 2.5), tr(cyl(53, 6), 0, 0, 22))) });
  part({ id: 'pn.dirsek', name: 'Beyaz dirsek rakor', g, node: n, mat: 'beyaz', src: 'FOTO', pos: W(716, 1118, 42), of: 'pn.reg', geo: geo('pndirsek', () => fuse(cyl(17, 34, 1), up(tr(cyl(17, 42, 1), 0, -28, -34)), tr(cyl(21, 6, 1), 0, 0, 3))) });
  for (const [i, z, y] of [[1, 640, 1068], [2, 690, 1064], [3, 672, 986]] as const) { part({ id: `pn.rakor${i}`, name: 'Pirinç geçiş rakoru', g, node: n, mat: 'pirinc', src: 'FOTO', pos: W(z, y, 0), rot: [0, -90, 0], dir: XL, dist: 80, geo: geo('pnrakor', () => fuse(cyl(20, 10, 1), tr(cyl(14, 14, 1), 0, 0, 8))) }); part({ id: `pn.rakor${i}.m`, name: 'Rakor bileziği', g, node: n, mat: 'mavi', pos: W(z, y, 21), rot: [0, -90, 0], of: `pn.rakor${i}`, geo: geo('pnrakorm', () => cyl(13, 7, 1.5)) }); }
  line('h.valf', g, 'Valf hortumu', 'seffaf', 8, [[-1046, 1122, 604], [-1066, 1112, 600], [-1072, 1070, 612], [-1062, 1048, 648], [-1046, 1052, 684], [-1028, 1064, 690]], { of: 'pn.valf', sides: 9 });
  line('h.reg', g, 'Regülatör giriş hortumu', 'seffaf', 8, [[-1045, 1092, 744], [-1046, 1040, 744], [-1050, 960, 716], [-1052, 912, 684]], { of: 'pn.reg', sides: 9 });
  line('h.kopru', g, 'Köprü hortumu', 'seffaf', 8, [[-1030, 986, 672], [-1054, 984, 664], [-1064, 950, 636], [-1060, 906, 640], [-1052, 892, 660]], { of: 'pn.rakor3', sides: 9 });
  part({ id: 'pn.y', name: 'Y dağıtım rakoru', g, node: n, mat: 'plastik', src: 'FOTO', pos: W(672, 890, 49), rot: [28, 0, 0], dir: XL, dist: 150, geo: geo('pny', () => fuse(up(tr(cyl(17, 56, 2), 0, 0, -30)), tr(rot(cyl(16, 26, 2), 145, [1, 0, 0]), 0, 2, 0))) });
  part({ id: 'pn.y.m', name: 'Y rakor bilezikleri', g, node: n, mat: 'mavi', pos: W(672, 890, 49), rot: [28, 0, 0], of: 'pn.y', geo: geo('pnym', () => fuse(up(tr(cyl(19, 7, 1), 0, 0, 24)), up(tr(cyl(19, 7, 1), 0, 0, -36)), tr(rot(tr(cyl(18, 6, 1), 0, 0, 24), 145, [1, 0, 0]), 0, 2, 0))) });
  line('h.hava1', g, 'Hava besleme hortumu', 'mavi', 12, [[-1052, 862, 657], [-1056, 830, 640], [-1066, 780, 600], [-1080, 730, 540], [-1096, 640, 480], [-1100, 540, 460]], { of: 'pn.y', sides: 12 });
  part({ id: 'pn.cabuk', name: 'Çabuk bağlantı kaplinleri', g, node: n, mat: 'oksit', src: 'FOTO', pos: [0, 0, 0], of: 'pn.y', geo: geo('pncabuk', () => hose([[-1058, 822, 633], [-1064, 794, 611], [-1070, 768, 588], [-1076, 744, 560]], 23, { sides: 16, rib: 2.5, ribPitch: 22 })) });
  part({ id: 'h.spiral', name: 'Spiral hava hortumu ve tabanca', g, node: n, mat: 'mavi', src: 'FOTO', pos: [-1180, 330, 960], dir: F, dist: 160, geo: geo('hspiral', () => hose(helix(76, 13, 26, 10).map(([x, y, z]) => [x, z, y] as P3), 9, { sides: 7, seg: 400 })) });

  // ---- Klima, mist, isik kulesi
  g = 'cevre';
  group({ id: g, name: 'Klima, yağ buharı, chiller, regülatör', dir: U, dist: 500, note: 'Yardımcı üniteler 24 saat çalışmayı mümkün kılar.' });
  part({ id: 'klima', name: 'Pano kliması', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [1130, 1770, -715], dir: X, dist: 300, note: 'Şartname: 24 saat çalışmada pano soğutması kesintisiz olmalı. Filtresi haftalık temizlenir.', geo: geo('klima', () => { let b = tr(box(250, 580, 330, { rv: 8, f: 4 }), 0, 0, 0); for (let i = 0; i < 13; i++) b = cut(b, tr(box(20, 9, 190), 125, 40 + i * 16, 10)); return cut(b, tr(box(10, 40, 90), 125, -30, 10)); }) });
  part({ id: 'klima.t', name: 'Dijital termostat', g, node: n, mat: 'siyahduz', src: 'FOTO', pos: [1251, 1740, -705], of: 'klima', geo: geo('klimat', () => box(8, 38, 88, { f: 1 })) });
  const b8 = shc(8, 25);
  bolts({ id: 'klima.v', for: 'klima', geo: b8.geo, fast: b8.fast, g, node: n, dir: F, at: [[1024, 2020], [1024, 1520]].map(([x, y]) => [x, y, -548] as V3) });
  part({ id: 'mist', name: 'Yağ buharı toplayıcı', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [330, 2436, 210], dir: U, dist: 420, need: ['mist.dirsek'], note: 'Kabin havasındaki yağ sisini süzer. Filtre dolunca emiş düşer, kapı açılınca buhar dışarı çıkar.', geo: geo('mist', () => fuse(box(560, 440, 400, { rv: 8, f: 5 }), tr(box(568, 14, 408, { rv: 8, f: 3 }), 0, 212, 0), ...[-240, 240].map(x => tr(box(40, 30, 380), x, -222, 0)))) });
  for (const [i, x] of [[1, -200], [2, 200]] as const) part({ id: `mist.m${i}`, name: 'Kapak mandalı', g, node: n, mat: 'krom', pos: [330 + x, 2612, 414], of: 'mist', geo: geo('mistmandal', () => box(30, 60, 12, { rv: 4, f: 2 })) });
  part({ id: 'mist.dirsek', name: 'Beyaz dirsek', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [0, 0, 0], dir: U, dist: 260, need: ['mist.filtre'], geo: geo('mistdirsek', () => hose([[600, 2420, 210], [680, 2424, 210], [760, 2470, 210], [780, 2560, 210], [780, 2700, 210]], 130, { sides: 28 })) });
  part({ id: 'mist.filtre', name: 'Silindirik HEPA filtre', g, node: n, mat: 'cinko', src: 'FOTO', pos: [780, 2730, 210], dir: U, dist: 260, note: 'Son kademe filtre.', geo: geo('mistfiltre', () => up(cut(tr(cyl(300, 310, 2), 0, 0, 0), tr(cyl(200, 300), 0, 0, -10)))) });
  part({ id: 'mist.filtre.a', name: 'Filtre kapakları', g, node: n, mat: 'beyaz', pos: [780, 2700, 210], of: 'mist.filtre', geo: geo('mistfiltrea', () => up(comp([rev([[60, 0], [100, 0], [156, 24], [156, 34], [60, 34]]), tr(cyl(308, 14, 3), 0, 0, 338)]))) });
  part({ id: 'mist.hortum', name: 'Emiş hortumu', g, node: n, mat: 'seffaf', src: 'FOTO', pos: [0, 0, 0], dir: U, dist: 200, geo: geo('misthortum', () => hose([[56, 2440, 210], [-60, 2450, 230], [-230, 2430, 330], [-330, 2330, 470], [-350, 2216, 520]], 150, { sides: 26, rib: 7, ribPitch: 18 })) });
  part({ id: 'mist.agiz', name: 'Emiş ağzı flanşı', g, node: n, mat: 'beyaz', pos: [-350, 2212, 520], of: 'mist.hortum', geo: geo('mistagiz', () => up(cut(cyl(210, 14, 2), tr(cyl(140, 40), 0, 0, -10)))) });
  part({ id: 'kule.boru', name: 'Sinyal kulesi borusu', g, node: n, mat: 'krom', src: 'FOTO', pos: [742, 2000, 930], dir: U, dist: 200, geo: geo('kuleboru', () => up(fuse(cyl(60, 12, 2), cyl(20, 170, 1)))) });
  part({ id: 'kule.isik', name: 'Sinyal kulesi', g, node: n, mat: 'led', src: 'FOTO', pos: [742, 2170, 930], of: 'kule.boru', note: 'Yeşil: çevrimde. Sarı: bekliyor. Kırmızı: alarm.', geo: geo('kuleisik', () => up(cyl(36, 220, 3))) });
  part({ id: 'kule.tepe', name: 'Kule kapağı', g, node: n, mat: 'plastik', pos: [742, 2390, 930], of: 'kule.boru', geo: geo('kuletepe', () => up(cyl(38, 16, 4))) });
  // Sag ust konnektor ve kablo
  part({ id: 'konn', name: 'Konveyör enerji konnektörü', g, node: n, mat: 'siyah', src: 'FOTO', pos: [1006, 1830, 850], rot: [0, 90, 0], dir: X, dist: 120, geo: geo('konn', () => fuse(tr(box(90, 90, 12, { rv: 5, f: 2 }), 0, 0, 0), rot(tr(cyl(34, 60, 3), 0, 0, 0), 30, [1, 0, 0]))) });
  line('h.konn', g, 'Konveyör kablosu', 'kaucuk', 16, [[1060, 1800, 850], [1090, 1700, 846], [1060, 1300, 830], [1050, 900, 800], [1090, 620, 740], [1200, 600, 640], [1330, 820, 560], [1420, 1010, 500], [1450, 1040, 470]], { of: 'konn', sides: 10 });

  // Chiller
  const ch: V3 = [700, 0, -1720], cp = { g, node: n };
  part({ ...cp, id: 'chiller', name: 'Yağ soğutucu (chiller)', mat: 'beyaz', src: 'FOTO', pos: [ch[0], 420, ch[2]], dir: B, dist: 420, need: ['chiller.on'], note: 'Fener mili yağını sabit sıcaklıkta tutar; ısıl uzama azalır. Hava filtresi haftada bir temizlenir.', geo: geo('chiller', () => { let b = cut(box(420, 760, 520, { rv: 6, f: 4 }), tr(box(408, 748, 520), 0, 0, -8)); for (const h of louvers(0, 0, 9, 1, 30, 1, 12, 150)) b = cut(b, tr(box(h.w!, h.h!, 40, { rv: 5 }), h.x, 180, 250)); return b; }) });
  part({ ...cp, id: 'chiller.on', name: 'Chiller ön sacı', mat: 'beyaz', src: 'FOTO', pos: [ch[0], 420, ch[2] - 262], rot: [0, 180, 0], dir: B, dist: 180, geo: geo('chilleron', () => cut(tr(box(418, 758, 10, { rv: 6, f: 2 }), 0, 0, 0), tr(box(340, 230, 40, { rv: 4 }), 0, 0, 0), tr(box(260, 120, 5, { rv: 8 }), -18, 250, 5))) });
  screwRing({ for: 'chiller.on', g, node: n, at: [ch[0], 420, ch[2] - 267], rot: [0, 180, 0], w: 418, h: 758, pitch: 370, dir: B });
  part({ ...cp, id: 'chiller.kond', name: 'Kondenser peteği ve filtresi', mat: 'siyahduz', src: 'FOTO', pos: [ch[0], 420, ch[2] - 250], of: 'chiller.on', geo: geo('chillerkond', () => comp([box(350, 240, 6), ...Array.from({ length: 22 }, (_, i) => tr(box(346, 2, 8), 0, -110 + i * 10.5, -3))])) });
  part({ ...cp, id: 'chiller.ekran', name: 'Chiller kumanda paneli', mat: 'lacivert', src: 'FOTO', pos: [ch[0] + 18, 670, ch[2] - 266], rot: [0, 180, 0], of: 'chiller.on', note: 'SET, UP, DOWN, ON/OFF. Alarmlar: P1–P4 sensör, E01–E08 basınç ve akım, EH seviye, EL debi, LL ve HH sıcaklık.', geo: geo('chillerekran', () => box(256, 116, 6, { rv: 8, f: 1.5 })) });
  part({ ...cp, id: 'chiller.e', name: 'Chiller acil duruşu', mat: 'kirmizi', src: 'FOTO', pos: [ch[0] + 120, 210, ch[2] - 267], rot: [0, 180, 0], of: 'chiller.on', geo: geo('chillere', () => rev([[0, 0], [12, 0], [12, 12], [21, 16], [21, 24], [15, 28], [0, 29]])) });
  for (const [i, [x, z]] of ([[-170, -200], [170, -200], [-170, 200], [170, 200]] as const).entries()) part({ ...cp, id: `chiller.t${i}`, name: 'Tekerlek', mat: 'kaucuk', pos: [ch[0] + x, 22, ch[2] + z], of: 'chiller', geo: geo('kucukteker', () => tr(cyl(44, 22, 3), 0, 0, -11)) });
  // Voltaj regulatoru
  const vr: V3 = [-1230, 0, -1660];
  part({ ...cp, id: 'regul', name: 'Servo voltaj regülatörü 50 kVA', mat: 'krem', src: 'FOTO', pos: [vr[0], 640, vr[2]], dir: B, dist: 420, need: ['regul.on'], note: 'Çıkış 380 V, 50 Hz. Faz gerilimi düşerse servo sürücüler DC bara alarmı verir.', geo: geo('regul', () => { let b = cut(box(600, 1200, 620, { rv: 6, f: 5 }), tr(box(590, 1190, 620), 0, 0, -8)); for (const sx of [-1, 1]) for (const z of [-120, 60]) for (let i = 0; i < 30; i++) b = cut(b, tr(box(20, 6, 70), sx * 300, -420 + i * 28, z)); return b; }) });
  part({ ...cp, id: 'regul.on', name: 'Regülatör ön paneli', mat: 'krem', src: 'FOTO', pos: [vr[0], 640, vr[2] - 314], rot: [0, 180, 0], dir: B, dist: 200, geo: geo('regulon', () => fuse(tr(box(598, 1198, 8, { f: 2 }), 0, 0, 0), tr(box(560, 170, 20, { f: 6 }), 0, 470, 8))) });
  screwRing({ for: 'regul.on', g, node: n, at: [vr[0], 640, vr[2] - 318], rot: [0, 180, 0], w: 598, h: 1198, pitch: 580, dir: B });
  for (const [i, x] of [[1, 210], [2, 120], [3, 30]] as const) { part({ ...cp, id: `regul.g${i}`, name: `Faz göstergesi ${i}`, mat: 'siyahduz', src: 'FOTO', pos: [vr[0] + x, 1100, vr[2] - 332], rot: [0, 180, 0], of: 'regul.on', geo: geo('regulg', () => box(64, 64, 8, { f: 2 })) }); part({ ...cp, id: `regul.l${i}`, name: 'Faz lambası', mat: 'isikkirmizi', pos: [vr[0] + x, 1160, vr[2] - 332], rot: [0, 180, 0], of: 'regul.on', geo: geo('regull', () => cyl(16, 8, 2)) }); }
  part({ ...cp, id: 'regul.s', name: 'Pako şalter 1-0-2', mat: 'yesil', src: 'FOTO', pos: [vr[0] - 200, 1110, vr[2] - 332], rot: [0, 180, 0], of: 'regul.on', note: '1 regülatör, 0 kapalı, 2 şebeke.', geo: geo('reguls', () => fuse(cyl(52, 12, 2), tr(rot(box(18, 60, 20, { f: 4 }), 40, [0, 0, 1]), 0, 0, 20))) });
  for (const [i, [x, z]] of ([[-250, -250], [250, -250], [-250, 250], [250, 250]] as const).entries()) part({ ...cp, id: `regul.t${i}`, name: 'Tekerlek', mat: 'kaucuk', pos: [vr[0] + x, 22, vr[2] + z], of: 'regul', geo: geo('kucukteker', () => tr(cyl(44, 22, 3), 0, 0, -11)) });
  line('h.enerji', g, 'Ana enerji kablosu', 'kaucuk', 32, [[vr[0] + 200, 180, vr[2] + 300], [-820, 40, -1260], [-200, 24, -1180], [600, 24, -1130], [930, 90, -1060], [950, 330, -1010], [930, 420, -960]], { of: 'regul', sides: 12 });
  // Cubuk stoku (yerde pirinc cubuk demeti)
  part({ ...cp, id: 'stok', name: 'Pirinç çubuk stoku', mat: 'pirinc', src: 'FOTO', pos: [-2350, 40, -1500], rot: [0, 12, 0], dir: U, dist: 200, note: 'Çubuk uçları pahlı olmalı; çapaklı uç kılavuz burçta takılır.', geo: geo('stok', () => { const S: any[] = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 16 - j; i++) S.push(alongX(cyl(20, 1500, 1)).translate([-750 + ((i * 37 + j * 53) % 60), 10 + j * 17.5, (i - 8 + j / 2) * 20.4])); return comp(S); }) });
  for (const [i, x, z] of [[1, -550, -190], [2, 550, -190], [3, -550, 190], [4, 550, 190]] as const) part({ ...cp, id: `stok.d${i}`, name: 'Stok dikmesi', mat: 'gri', pos: [-2350 + x, 0, -1500 + z - x * 0.21], of: 'stok', geo: geo('stokd', () => fuse(tr(box(180, 14, 180), 0, 7, 0), up(cut(cyl(90, 300, 1), tr(cyl(80, 320), 0, 0, 10))), tr(box(20, 26, 420), 0, 26, i < 3 ? 0 : 0))) });

  // ---- Pano ici
  g = 'pano';
  group({ id: g, name: 'Elektrik panosu içi', dir: B, dist: 0, note: 'Sürücüler, PLC, kontaktörler. Kapak açılmadan ana şalter kapatılır ve 10 dakika kondansatör boşalması beklenir.' });
  const ez = -500, E = { g, node: n, rot: [0, 180, 0] as V3, dir: B };
  part({ ...E, id: 'pi.plaka', name: 'Montaj plakası', mat: 'cinko', src: 'VARSAYIM', pos: [770, 1180, ez], dist: 0, geo: geo('piplaka', () => plate(410, 1900, 4)) });
  const fix = (id: string, node_: V3, d: 4 | 5 | 6 | 8 | 10, l: number, at: [number, number][], dir: V3, rot?: V3): void => { const b = shc(d, l); bolts({ id: id + '.v', for: id, geo: b.geo, fast: b.fast, g, dir, rot, at: at.map(([a, c]): V3 => dir[1] ? [node_[0] + a, node_[1], node_[2] + c] : dir[0] ? [node_[0], node_[1] + c, node_[2] + a] : [node_[0] + a, node_[1] + c, node_[2]]) }); };
  const drive = (id: string, name: string, x: number, y: number, w: number, note: string): void => {
    part({ ...E, id, name, mat: 'beyaz', src: 'FOY', pos: [x, y, ez - 100], dist: 260, note, geo: geo(`surucu${w}`, () => { let b = box(w, 300, 190, { rv: 4, f: 3 }); for (let i = 0; i < 9; i++) b = cut(b, tr(box(w - 16, 3, 120), 0, 148, -40 + i * 13).rotate(0, [0, 0, 0], [0, 0, 1])); return cut(b, tr(box(w - 18, 40, 10), 0, 96, 95)); }) });
    part({ ...E, id: id + '.e', name: 'Sürücü ekranı', mat: 'led', pos: [x, y + 96, ez - 192], of: id, geo: geo(`surucuekran${w}`, () => box(w - 24, 24, 2)) });
    part({ ...E, id: id + '.k', name: 'Sürücü klemensi', mat: 'yesil', pos: [x, y - 120, ez - 198], of: id, geo: geo(`surucuklemens${w}`, () => box(w - 16, 34, 14, { f: 1 })) });
    part({ ...E, id: id + '.f', name: 'Bağlantı flanşı', mat: 'cinko', pos: [x, y, ez - 6], of: id, geo: geo(`surucuflans${w}`, () => box(w - 20, 344, 3)) });
    fix(id, [x, y, ez - 8], 5, 12, [[-w / 4, 162], [w / 4, 162], [-w / 4, -162], [w / 4, -162]], B);
  };
  drive('pi.sfm', 'Fener mili sürücüsü 7,5 kW', 660, 1880, 130, 'Fazlı frenleme direncine enerji basar; sık dur-kalkta ısınır.');
  drive('pi.sct', 'Canlı takım sürücüsü', 780, 1880, 80, 'Kılavuz çevriminde ilerleme ile eşlenir.');
  ([['pi.sx1', 'X1', 870, 1880], ['pi.sy1', 'Y1', 620, 1520], ['pi.sz1', 'Z1', 702, 1520], ['pi.sx2', 'X2', 784, 1520], ['pi.sz2', 'Z2', 866, 1520]] as const).forEach(([id, a, x, y]) => drive(id, `${a} ekseni servo sürücüsü`, x, y, 74, 'Aşırı yük, takip hatası ve enkoder alarmlarını üretir.'));
  part({ ...E, id: 'pi.plc', name: 'PLC giriş/çıkış modülü', mat: 'plastik', src: 'VARSAYIM', pos: [700, 1240, ez - 40], dist: 200, note: 'Kapı, basınç, fotosel ve pens sinyalleri buraya gelir.', geo: geo('piplc', () => cut(box(230, 110, 70, { f: 3 }), tr(box(210, 14, 20), 0, 40, 32), tr(box(210, 14, 20), 0, -40, 32))) });
  for (let i = 0; i < 6; i++) part({ ...E, id: `pi.k${i + 1}`, name: `Kontaktör K${i + 1}`, mat: 'plastik', src: 'VARSAYIM', pos: [600 + i * 56, 1040, ez - 48], dist: 170, geo: geo('pikontak', () => fuse(box(46, 86, 80, { f: 3 }), tr(box(30, 26, 14, { f: 2 }), 0, 0, 44))) });
  for (let i = 0; i < 8; i++) part({ ...E, id: `pi.f${i + 1}`, name: `Otomatik sigorta F${i + 1}`, mat: 'beyaz', src: 'VARSAYIM', pos: [630 + i * 36, 860, ez - 40], dist: 150, geo: geo('pisigorta', () => fuse(box(18 * 1.9, 82, 62, { f: 2 }), tr(box(10, 20, 14, { f: 2 }), 0, 0, 34))) });
  part({ ...E, id: 'pi.trafo', name: 'Kontrol trafosu', mat: 'dokum', src: 'VARSAYIM', pos: [680, 360, ez - 90], dist: 260, geo: geo('pitrafo', () => fuse(box(190, 170, 110, { f: 3 }), tr(up(cyl(120, 120, 8)), 0, -60, 0), tr(box(210, 14, 140), 0, -92, 0))) });
  part({ ...E, id: 'pi.guc', name: '24 V DC güç kaynağı', mat: 'aluminyum', src: 'VARSAYIM', pos: [880, 380, ez - 70], dist: 220, geo: geo('piguc', () => { let b = box(110, 200, 130, { f: 2 }); for (let i = 0; i < 40; i++) b = cut(b, tr(cyl(6, 12), -40 + (i % 8) * 11.4, -30 + Math.floor(i / 8) * 14, 60)); return b; }) });
  fix('pi.trafo', [680, 275, ez - 90], 8, 25, [[-90, -58], [90, -58], [-90, 58], [90, 58]], U);
  fix('hu.motor', [815, 264, -740], 10, 40, [[-74, -18], [74, -18], [-18, 74], [18, -74]], U);
  fix('hu.valf', [615, 353, -850], 6, 20, [[-42, -36], [42, -36], [-42, 36], [42, 36]], U);
  fix('konn', [1013, 1830, 850], 5, 12, [[-37, -37], [37, -37], [-37, 37], [37, 37]], X);
  fix('tk.kutu', [1470, 1090, gz - 60], 5, 12, [[-76, -40], [76, -40], [-76, 40], [76, 40]], U);
  fix('yag.pompa', [-820, 850, -985], 6, 20, [[-82, -42], [82, -42], [-82, 42], [82, 42]], B);
  for (const [i, y] of [[1, 1700], [2, 1340], [3, 1140], [4, 950], [5, 770]] as const) part({ ...E, id: `pi.kanal${i}`, name: 'Kablo kanalı', mat: 'aggri', src: 'VARSAYIM', pos: [770, y, ez - 34], dist: 120, geo: geo('pikanal', () => { let b = cut(box(400, 44, 62, { f: 1 }), tr(box(396, 40, 62), 0, 0, -2)); for (let k = 0; k < 24; k++) b = cut(b, tr(box(8, 60, 40), -190 + k * 16.4, 0, -14)); return b; }) });

};
