// Arka bolme: Kule 1'in arkasindaki paslanmaz duvar, tasiyici cerceve, kapaklar, talas tepsileri ve hortumlar (FOTO 23.12.2026, 16-21).
// Bicim ve dizilim fotograftan, milimetreler oranla: VARSAYIM.
import type { MatId, V3 } from '../../spec/types.ts';
import { panHead, shc } from '../hardware.ts';
import { alongX, box, cut, cyl, fuse, hose, prism, rot, tr, type P3 } from '../kernel.ts';
import { bolts, geo, group, part } from '../registry.ts';

export default (): void => {
  const g = 'arka', M = 'makine', U: V3 = [0, 1, 0], B: V3 = [0, 0, -1], F: V3 = [0, 0, 1], R: V3 = [1, 0, 0], L: V3 = [-1, 0, 0];
  group({ id: g, name: 'Arka bölme ve iç duvar', dir: B, dist: 0, note: 'Geniş arka sac sökülünce görünür. Paslanmaz duvar talaşı ve bor yağını önde tutar; duvarı geçen talaş kızakların çevresindeki tepsilerde birikir.' });
  const b10 = shc(10, 25), b8 = shc(8, 16), kapak = panHead(6, 12);

  // Beyaz sac cerceve: arka aciklik x -620..350
  part({ id: 'arkacerceve', name: 'Arka açıklık çerçevesi', g, node: M, mat: 'beyaz', src: 'FOTO', pos: [-135, 0, -860], dir: B, dist: 300, need: ['arka2'], note: 'Arka sacın vidalandığı beyaz çerçeve. Alt eşiği tepsideki sıvıyı içeride tutar; X1 motoru eşiğin üstünden dışarı taşar.', geo: geo('arkacerceve', () => fuse(tr(box(970, 66, 40, { f: 2 }), 0, 567, 0), tr(box(970, 110, 40, { f: 2 }), 0, 2150, 0), tr(box(44, 1540, 40, { f: 2 }), -463, 1350, 0), tr(box(44, 1540, 40, { f: 2 }), 463, 1350, 0))) });
  bolts({ id: 'arkacerceve.v', for: 'arkacerceve', geo: b8.geo, fast: b8.fast, g, node: M, dir: B, src: 'FOTO', at: [-560, -500, 230, 290].map(x => [x, 552, -880] as V3) });
  for (const [id, x, nm] of [['arkayan1', -640, 'Arka bölme yan sacı (yağlama tarafı)'], ['arkayan2', 354, 'Elektrik panosu iç yan sacı']] as const) part({ id, name: nm, g, node: M, mat: 'beyaz', src: 'FOTO', pos: [x, 1370, x < 0 ? -360 : -660], dir: x < 0 ? R : L, dist: 160, need: ['arka2'], note: x < 0 ? 'Yağ hattı ve emiş hortumu bu sacdaki deliklerden geçer.' : 'Elektrik panosunu kızak bölmesinden ayırır. Conta kaçırırsa panoya yağ buharı girer.', geo: geo(id, () => x < 0 ? cut(box(2.5, 1660, 1000), tr(alongX(cyl(52, 20)), -10, -775, -410), tr(alongX(cyl(16, 20)), -10, -480, -360)) : box(2.5, 1660, 400)) });
  // Mil bolmesi ile kule bolmesi arasindaki saclar (FOTO 25, 26)
  for (const [i, y, h] of [[1, 865, 646], [2, 1595, 806]] as const) part({ id: `arkayan1.k${i}`, name: 'Galvaniz kaplama sacı', g, node: M, mat: 'cinko', src: 'FOTO', pos: [-642.5, y, -360], of: 'arkayan1', geo: geo(`yankaplama${i}`, () => box(2, h, 996)) });
  part({ id: 'bolmearka', name: 'Mil bölmesi arka sacı', g, node: M, mat: 'cinko', src: 'FOTO', pos: [-471, 1270, 141], dir: F, dist: 320, need: ['fkutu'], note: 'Fener mili bölmesini Kule 1 kızak bölmesinden ayırır. Üstündeki akma izi bor yağının nereden geçtiğini gösterir.', geo: geo('bolmearka', () => fuse(box(336, 1456, 2.5), tr(box(2.5, 1456, 16), -167, 0, 8), tr(box(2.5, 1456, 16), 167, 0, 8))) });
  bolts({ id: 'bolmearka.v', for: 'bolmearka', geo: kapak.geo, fast: kapak.fast, g, node: M, mat: 'cinko', dir: F, src: 'VARSAYIM', at: [-150, 150].flatMap(x => [-690, -230, 230, 690].map(y => [-471 + x, 1270 + y, 142.5] as V3)) });
  part({ id: 'panoon', name: 'Elektrik panosu ön sacı', g, node: M, mat: 'beyaz', src: 'VARSAYIM', pos: [676, 1370, -440], dir: F, dist: 160, note: 'Panoyu çalışma bölmesinden ayıran sızdırmaz sac.', geo: geo('panoon', () => box(640, 1660, 2.5)) });

  // Talas tepsileri: kaidenin iki yaninda
  for (const [id, x0, x1, e] of [['taltepsi1', -636, -268, 1], ['taltepsi2', 208, 350, -1]] as const) {
    part({ id, name: e > 0 ? 'Talaş tepsisi (ayna tarafı)' : 'Talaş tepsisi (pano tarafı)', g, node: M, mat: 'beyaz', src: 'FOTO', pos: [(x0 + x1) / 2, 546, -400], dir: B, dist: 520, need: ['arkacerceve'], note: 'Duvarı geçen talaş ve bor yağı burada toplanır. Haftalık temizlenmezse sıvı eşikten taşıp zemine akar ve talaş kızak sıyırıcılarına ulaşır.', geo: geo(id, () => { const w = x1 - x0; return fuse(box(w, 2.5, 860), tr(box(2.5, 34, 860), -w / 2 + 1.3, 16, 0), tr(box(2.5, 34, 860), w / 2 - 1.3, 16, 0), tr(box(w, 34, 2.5), 0, 16, 429)); }) });
    bolts({ id: id + '.v', for: id, geo: kapak.geo, fast: kapak.fast, g, node: M, mat: 'cinko', dir: U, src: 'FOTO', at: [-700, -150].map(z => [(x0 + x1) / 2, 547, z] as V3) });
  }

  // Tavan: katli paslanmaz saclar ve damla olugu
  part({ id: 'tavanoluk', name: 'Tavan sacı ve damla oluğu', g, node: M, mat: 'paslanmaz', src: 'FOTO', pos: [-20, 2010, -180], dir: B, dist: 520, need: ['arkacerceve', 'tahliye1', 'tahliye2'], note: 'Duvarın üst kenarı bu katlı sacın altında kayar. Yoğuşan bor yağını iki uçtaki tahliye hortumuna akıtır.', geo: geo('tavanoluk', () => { let b: any = box(720, 2.5, 480); for (const z of [-236, -150, -64, 22, 108, 194]) b = fuse(b, tr(box(720, 26, 5), 0, -12, z)); return b; }) });
  bolts({ id: 'tavanoluk.v', for: 'tavanoluk', geo: b8.geo, fast: b8.fast, g, node: M, mat: 'cinko', dir: [0, -1, 0], src: 'FOTO', at: [-290, -20, 250].flatMap(x => [-370, -200].map(z => [x, 2008, z] as V3)) });

  // Paslanmaz ic duvar: Z1 ile kayan kademeler. X1 ile birlikte derinlikte yurur.
  const sac = (id: string, nm: string, nd: string, x0: number, x1: number, z: number, need: string[] = []): void => {
    part({ id, name: nm, g, node: nd, mat: 'paslanmaz', src: 'FOTO', pos: [(x0 + x1) / 2, 1430, z], dir: F, dist: 300, need, note: 'Kule boyuna yürürken sac kademeler birbirinin üstünde kayar. Sıyırıcı aşınırsa bor yağı arkaya geçer ve sacda akma izi bırakır.', geo: geo(id, () => { const w = x1 - x0; return fuse(box(w, 1120, 2), tr(box(16, 1120, 5), -w / 2 + 8, 0, -3), tr(box(16, 1120, 5), w / 2 - 8, 0, -3)); }) });
    const at = [-w0(x0, x1), w0(x0, x1)].flatMap(x => [-500, -300, -100, 100, 300, 500].map(y => [(x0 + x1) / 2 + x, 1430 + y, z - 5.5] as V3));
    bolts({ id: id + '.v', for: id, geo: kapak.geo, fast: kapak.fast, g, node: nd, dir: B, src: 'FOTO', at });
  };
  const w0 = (a: number, b: number): number => (b - a) / 2 - 8;
  sac('duvar.sol', 'İç duvar sabit sacı (ayna tarafı)', 't1x', -390, -262, 46); sac('duvar.ara', 'İç duvar ara kademesi', 't1p', -390, -258, 54);
  sac('duvar.ksol', 'Kule yan sacı (ayna tarafı)', 't1z', -388, -260, 62); sac('duvar.ksag', 'Kule yan sacı (pano tarafı)', 't1z', 40, 300, 62); sac('duvar.sag', 'İç duvar sabit sacı (pano tarafı)', 't1x', 270, 900, 52);

  part({ id: 'duvar.etek', name: 'İç duvar alt sacı', g, node: 't1x', mat: 'paslanmaz', src: 'FOTO', pos: [38, 788, 36], dir: F, dist: 260, note: 'X1 arabasının ön yüzünü örter; talaşın raylara doğrudan düşmesini önler.', geo: geo('duvaretek', () => fuse(box(600, 164, 2), tr(box(600, 2, 14), 0, 82, 6))) });
  bolts({ id: 'duvar.etek.v', for: 'duvar.etek', geo: kapak.geo, fast: kapak.fast, g, node: 't1x', dir: F, src: 'FOTO', at: [-240, -80, 80, 240].map(x => [38 + x, 840, 37] as V3) });

  // Siyah tasiyici cerceve: X1 arabasina civatali
  const merdiven = (id: string, x: number, nm: string, y0: number, dir: V3): void => {
    part({ id, name: nm, g, node: 't1x', mat: 'siyah', src: 'FOTO', pos: [x, (y0 + 1985) / 2, -182], dir, dist: 180, need: ['k1kiris1', 'k1kiris2'], note: 'Paslanmaz iç duvarı taşıyan pencereli levha. Kule 1 X arabasıyla birlikte derinlikte yürür.', geo: geo(id, () => { const h = 1985 - y0, k = Math.round(h / 300), p = h / k; let b = box(456, h, 10); for (let i = 0; i < k; i++) b = cut(b, tr(box(330, p - 70, 40, { rv: 34 }), 0, -h / 2 + p * (i + 0.5), 0)); return rot(b, 90, [0, 1, 0]); }) });
  };
  for (const [i, y] of [[1, 1250], [2, 1890]] as const) {
    part({ id: `k1kiris${i}`, name: `Çerçeve yatay kirişi ${i}`, g, node: 't1x', mat: 'siyah', src: 'FOTO', pos: [-35, y, -432], dir: B, dist: 260, need: ['arka2'], note: 'İki yan levhayı birbirine bağlar.', geo: geo('k1kiris', () => box(716, 72, 34, { f: 3 })) });
    bolts({ id: `k1kiris${i}.v`, for: `k1kiris${i}`, geo: b10.geo, fast: b10.fast, g, node: 't1x', dir: B, src: 'FOTO', at: [-384, 314].map(x => [x, y, -449] as V3) });
  }
  merdiven('k1yan.sag', 319, 'Merdiven biçimli yan levha', 765, R); merdiven('k1yan.sol', -389, 'Yan levha (ayna tarafı)', 1040, L);
  bolts({ id: 'k1yan.sag.v', for: 'k1yan.sag', geo: b10.geo, fast: b10.fast, g, node: 't1x', dir: R, src: 'FOTO', at: [-370, -250, -130, -10].map(z => [324, 788, z] as V3) });
  for (const [i, z] of [[1, -404], [2, 14]] as const) {
    part({ id: `k1payanda${i}`, name: `Üçgen payanda ${i}`, g, node: 't1x', mat: 'siyah', src: 'FOTO', pos: [-384, 828, z], dir: U, dist: 160, need: ['k1yan.sol'], note: 'Yan levhayı X1 arabasına iki cıvatayla bağlar.', geo: geo('k1payanda', () => fuse(prism([[0, 0], [78, 0], [78, 26], [16, 300], [0, 300]], 10, {}).translate([0, 0, -5]), tr(box(78, 12, 30), 39, 6, 0))) });
    bolts({ id: `k1payanda${i}.v`, for: `k1payanda${i}`, geo: b10.geo, fast: b10.fast, g, node: 't1x', dir: U, src: 'FOTO', at: [[-366, z], [-328, z]].map(([x, q]) => [x, 840, q + (i > 1 ? -9 : 9)] as V3) });
  }

  // Borular ve hortumlar
  const boru = (id: string, nd: string, name: string, mat: MatId, d: number, pts: P3[], note: string, o: any = {}): void => { part({ id, name, g, node: nd, mat, src: 'FOTO', pos: [0, 0, 0], dir: B, dist: 240, need: o.need ?? ['arka2'], note, geo: geo(id, () => hose(pts, d, o)) }); };
  boru('tahliye1', 't1x', 'Tahliye hortumu (pano tarafı)', 'kaucuk', 26, [[330, 1900, -462], [332, 1700, -466], [330, 1300, -468], [330, 900, -468], [322, 640, -462]], 'Tavan oluğundaki sıvıyı tepsiye indirir. Tıkanırsa sıvı kızakların üstüne damlar.', { sides: 12 });
  boru('tahliye2', 't1x', 'Tahliye hortumu (ayna tarafı)', 'kaucuk', 26, [[-404, 1900, -462], [-406, 1700, -466], [-404, 1300, -468], [-404, 900, -468], [-398, 640, -462]], 'Tavan oluğundaki sıvıyı tepsiye indirir. Tıkanırsa sıvı kızakların üstüne damlar.', { sides: 12 });
  for (const [h, x] of [[1, 330], [2, -404]] as const) for (const [k, y] of [1720, 1330, 960].entries()) part({ id: `tahliye${h}.k${k + 1}`, name: 'Hortum kelepçesi', g, node: 't1x', mat: 'cinko', src: 'FOTO', pos: [x, y, -467], of: `tahliye${h}`, geo: geo('pkelepce', () => fuse(rot(cut(cyl(31, 16), tr(cyl(27, 30), 0, 0, -5)), -90, [1, 0, 0]), tr(box(2.5, 16, 30), -13, 8, 22))) });
  boru('h.emis', M, 'Telli emiş hortumu', 'yagsari', 46, [[-660, 594, -770], [-540, 612, -795], [-300, 630, -806], [0, 630, -808], [220, 622, -800], [352, 600, -780]], 'Arka eşik boyunca uzanan tel takviyeli hortum. Görevi fotoğraftan kesin anlaşılmaz; talaş teknesine bağlanan emiş hattı olduğu varsayılır.', { sides: 18, rib: 1.6, ribPitch: 11, need: ['x1v.motor'] });
  boru('h.x1motor', M, 'X1 motor kablo kılıfı', 'kaucuk', 34, [[352, 640, -640], [250, 610, -690], [150, 650, -800], [90, 760, -850], [20, 806, -858], [-10, 806, -858]], 'Servo güç ve enkoder kablolarını taşır.', { sides: 14, rib: 2, ribPitch: 9 });

  // Kule 1'e giden kiliflarin baglanti noktalari; kilif egrileri sahnede hareketle birlikte yeniden kurulur
  part({ id: 'k1dirsek', name: 'Kablo kılıfı dirseği', g, node: 't1z', mat: 'plastik', src: 'FOTO', pos: [-190, 1530, -230], dir: B, dist: 200, need: ['arka2'], note: 'Y1 motorunun ve canlı takımın kabloları kolona buradan girer.', geo: geo('k1dirsek', () => fuse(hose3(), tr(rot(cyl(56, 34, 2), 90, [1, 0, 0]), 0, -34, -44), tr(box(70, 150, 8, { rv: 4 }), 0, -20, 6))) });
  bolts({ id: 'k1dirsek.v', for: 'k1dirsek', geo: b8.geo, fast: b8.fast, g, node: 't1z', dir: B, src: 'FOTO', at: [[-216, 1450, -226], [-164, 1450, -226]] });
  part({ id: 'k1rakor', name: 'X arabası kılıf rakoru', g, node: 't1x', mat: 'plastik', src: 'FOTO', pos: [-340, 770, -428], dir: B, dist: 160, need: ['arka2'], note: 'Z1 motoru ile Kule 1 sensörlerinin kabloları.', geo: geo('k1rakor', () => fuse(tr(box(70, 60, 10, { f: 1 }), 0, 0, 12), rot(cyl(56, 46, 3), 180, [1, 0, 0]).translate([0, 0, 10]), rot(cyl(64, 12, 1), 180, [1, 0, 0]).translate([0, 0, -20]))) });

  // Merkezi yaglama: kolon tabaninda 5 cikisli dagitici (FOTO)
  const y = 'yag', dx = -65, dy = 906, dz = -399;
  part({ id: 'yag.dagitici', name: 'Yağ dağıtıcı bloğu (5 çıkış)', g: y, node: 't1z', mat: 'aluminyum', src: 'FOTO', pos: [dx, dy, dz], dir: B, dist: 160, need: ['arka2'], note: 'Kolon tabanının arka yüzündedir. Beş ölçülü çıkış Z1 arabalarını ve somununu besler. Nipel tıkanırsa o araba kuru kalır.', geo: geo('yagdagitici', () => fuse(box(112, 42, 24, { f: 2 }), tr(box(170, 26, 4), 0, 0, 13))) });
  part({ id: 'yag.dagitici.p', name: 'Dağıtıcı nipelleri', g: y, node: 't1z', mat: 'pirinc', pos: [dx, dy, dz], of: 'yag.dagitici', geo: geo('yagnipel', () => fuse(...[-44, -22, 0, 22, 44].flatMap(x => [tr(rot(cyl(13, 9, 1), -90, [1, 0, 0]), x, 20, 0), tr(rot(cyl(8, 22, 1), 90, [1, 0, 0]), x, -20, 0)]))) });
  bolts({ id: 'yag.dagitici.v', for: 'yag.dagitici', geo: shc(6, 20).geo, fast: shc(6, 20).fast, g: y, node: 't1z', dir: B, src: 'FOTO', at: [[dx - 74, dy, dz + 11], [dx + 74, dy, dz + 11]] });
  boru2('yag.hat1', 't1z', [[dx + 60, dy, dz], [dx + 110, dy + 20, dz - 30], [dx + 120, dy + 130, dz - 34], [dx + 40, dy + 260, dz - 10], [0, 1290, -262], [0, 1420, -246], [-40, 1540, -150]], 'Y1 yağ hattı');
  part({ id: 'yag.te1', name: 'Yağ dağıtım rakoru (X arabası)', g: y, node: 't1x', mat: 'aluminyum', src: 'FOTO', pos: [-300, 800, -424], dir: B, dist: 120, need: ['arka2'], note: 'Ana hattı Kule 1 dağıtıcısına ve X1 kızaklarına ayırır.', geo: geo('yagte', () => fuse(box(40, 22, 20, { f: 2 }), tr(alongX(cyl(9, 70, 1)), -35, 0, 0))) });
  part({ id: 'yag.te2', name: 'Yağ dağıtım rakoru (yan sac)', g: y, node: M, mat: 'aluminyum', src: 'FOTO', pos: [-624, 890, -720], dir: R, dist: 120, need: ['arka2'], note: 'Pompadan gelen hattın kızak bölmesine giriş noktası.', geo: geo('yagte', () => box(1, 1, 1)) });

  function boru2(id: string, nd: string, pts: P3[], name: string): void { part({ id, name, g: 'yag', node: nd, mat: 'kaucuk', src: 'FOTO', pos: [0, 0, 0], of: 'yag.dagitici', geo: geo(id, () => hose(pts, 8, { sides: 8 })) }); }
  function hose3(): any { return fuse(rot(cyl(50, 40, 3), 180, [1, 0, 0]), tr(rot(cyl(50, 34, 6), 90, [1, 0, 0]), 0, 14, -40)); }
};
