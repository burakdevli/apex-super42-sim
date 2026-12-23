// Sac kabin: on yuz, surgulu kapi, yan kapilar, arka panjurlar, pano, cati.
import { AX, BODY } from '../../spec/layout.ts';
import { CON } from '../../spec/panel.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { hinge, recessHandle, screwRing } from '../common.ts';
import { alongX, box, cut, cyl, fuse, hose, louvers, plate, poly, prism, rr, rot, tr, type Hole, type P2 } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';
import { shc } from '../hardware.ts';

type Face = 'on' | 'sag' | 'sol' | 'arka' | 'ust';
const ROT: Record<Face, V3> = { on: [0, 0, 0], sag: [0, 90, 0], sol: [0, -90, 0], arka: [0, 180, 0], ust: [-90, 0, 0] };
const DIR: Record<Face, V3> = { on: [0, 0, 1], sag: [1, 0, 0], sol: [-1, 0, 0], arka: [0, 0, -1], ust: [0, 1, 0] };
const g = 'kabin', n = 'makine';

/** Kenari kivrilmis sac panel. pos = on yuz merkezi. */
const sheet = (o: { id: string; name: string; f: Face; w: number; h: number; pos: V3; mat?: MatId; holes?: Hole[]; note?: string; screws?: number; dep?: number; r?: number; group?: string; need?: string[]; src?: 'FOTO' | 'VARSAYIM'; node?: string; dist?: number; out?: P2[] }): void => {
  const d = o.dep ?? 24;
  part({ id: o.id, name: o.name, g: o.group ?? g, node: o.node ?? n, mat: o.mat ?? 'beyaz', src: o.src ?? 'FOTO', pos: o.pos, rot: ROT[o.f], dir: DIR[o.f], dist: o.dist ?? 380, note: o.note, need: o.need, geo: geo(o.id, () => {
    let face: any = o.out ? poly(o.out) : rr(o.w - 2, o.h - 2, o.r ?? 0);
    for (const h of o.holes ?? []) face = face.cut((h.d ? plateHole(h) : rr(h.w!, h.h!, h.r ?? 0)).translate(h.x, h.y));
    let s: any = face.sketchOnPlane('XY', -2.5).extrude(2.5);
    const outline = o.out ? poly(o.out) : rr(o.w - 2, o.h - 2, o.r ?? 0);
    const inner = o.out ? null : rr(o.w - 7, o.h - 7, Math.max(0, (o.r ?? 0) - 2.5));
    if (inner && d > 3) s = fuse(s, outline.cut(inner).sketchOnPlane('XY', -d).extrude(d - 1));
    return s;
  }) });
  if (o.screws) screwRing({ for: o.id, g: o.group ?? g, node: o.node ?? n, at: o.pos, rot: ROT[o.f], w: o.w, h: o.h, pitch: o.screws, dir: DIR[o.f], inset: 16 });
};
const plateHole = (h: Hole): any => rr(h.d!, h.d!, h.d! / 2 - 0.01);

export default (): void => {
  group({ id: g, name: 'Kabin sacları ve kapılar', dir: [0, 0, 1], dist: 0, note: 'Talaşı, bor yağını ve gürültüyü içeride tutar. Kapı anahtarı açıkken otomatik çevrim başlamaz.' });
  const zf = 990, T = BODY.top, S = BODY.step;

  // On yuz
  const col = (id: string, name: string, x0: number, x1: number, side: 1 | -1): void => {
    const w = x1 - x0;
    part({ id, name, g, node: n, mat: 'beyaz', src: 'FOTO', pos: [(x0 + x1) / 2, 0, zf], dir: [0, 0, 1], dist: 420, need: id === 'sagkolon' ? ['gosterge1', 'gosterge2', 'regulator1', 'regulator2'] : [], note: id === 'sagkolon' ? 'Hidrolik göstergeler ve ayar kolları bu kolondadır.' : 'Sol köşe kolonu; çubuk sürücü tarafı.', geo: geo(id, () => {
      const prof: P2[] = [[-w / 2, 290], [w / 2, 290], [w / 2, S - 60], [w / 2 - side * 0 - 18, S - 18], [w / 2 - 60, S], [-w / 2 + 0, S]];
      const m: P2[] = side > 0 ? prof : prof.map(([x, y]) => [-x, y] as P2);
      let b = poly(m).sketchOnPlane('XY', -300).extrude(300); b = b.fillet(14, (e: any) => e.inPlane('XY', 0));
      b = cut(b, poly(m.map(([x, y]) => [x * ((w - 6) / w), 293 + (y - 290) * ((S - 296) / (S - 290))] as P2)).sketchOnPlane('XY', -303).extrude(300));
      if (id === 'sagkolon') b = cut(b, tr(box(130, 780, 90, { rv: 40 }), 812 - (x0 + x1) / 2, 1260, 0));
      return b;
    }) });
  };
  col('sagkolon', 'Sağ ön kolon', CON.x1, 1000, 1); col('solkolon', 'Sol ön kolon', -1000, -900, -1);
  part({ id: 'sagkolon.oyuk', name: 'Gösterge oyuğu', g, node: n, mat: 'beyaz', pos: [812, 1260, zf - 30], of: 'sagkolon', geo: geo('gostergeoyuk', () => cut(tr(box(134, 784, 62, { rv: 41 }), 0, 0, 0), tr(box(130, 780, 62, { rv: 40 }), 0, 0, 3), ...[260, 142, -80, -198].map((y, i) => tr(cyl(i % 2 ? 20 : 61.4, 90), 0, y, -60)))) });
  sheet({ id: 'solpanel', name: 'Sol ön panel', f: 'on', w: 500, h: S - 660, pos: [-650, (S - 60 + 600) / 2, zf - 50], holes: [{ x: -40, y: 140, w: 326, h: 586, r: 8 }], note: 'Kapı açılınca bu panelin önüne kayar. Bakım kapağı takılı değilse kapının camından fener mili kutusu görünür.', screws: 420, need: ['kapi'] });
  part({ id: 'bakimkapagi', name: 'Bakım kapağı', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [-690, 1410, zf - 54], dir: [0, 0, 1], dist: 200, note: 'Fener mili kutusuna, enkodere, fren kaliperine ve kayışa önden erişim.', geo: geo('bakimkapagi', () => cut(tr(box(320, 580, 14, { rv: 6, f: 2 }), 0, 0, -4), tr(box(56, 62, 20, { rv: 5 }), 0, 40, 4))) });
  part({ id: 'bakimkapagi.o', name: 'Parmak oyuğu', g, node: n, mat: 'beyaz', pos: [-690, 1450, zf - 62], of: 'bakimkapagi', geo: geo('parmakoyuk', () => cut(box(56, 62, 10, { rv: 5 }), tr(box(52, 40, 10, { rv: 4 }), 0, -12, 3))) });

  // Alt on etek: siyah serit ve beyaz etek
  part({ id: 'etek', name: 'Ön etek sacı', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [-370, 470, zf], dir: [0, 0, 1], dist: 420, note: 'Taban önünü kapatır; alt kenarı yağ damlaması için içe kıvrıktır.', geo: geo('etek', () => cut(tr(box(1060, 352, 60, { rv: 6, f: 3 }), 0, 0, -30), tr(box(1052, 344, 60, { rv: 4 }), 0, 0, -34))) });
  screwRing({ for: 'etek', g, node: n, at: [-370, 470, zf], w: 1060, h: 352, pitch: 330, dir: [0, 0, 1] });
  part({ id: 'serit', name: 'Siyah dekor şeridi', g, node: n, mat: 'siyah', src: 'FOTO', pos: [-370, 650, zf + 6], dir: [0, 0, 1], dist: 160, geo: geo('serit', () => {
    const p: P2[] = [[-530, 14], [-530, -8], [-150, -8], [-90, -52], [530, -52], [530, 14]];
    let b = prism(p, 7, { f: 1.5 });
    for (let i = 0; i < 9; i++) b = cut(b, prism([[-60 + i * 62, -36], [-44 + i * 62, -36], [-26 + i * 62, -8], [-42 + i * 62, -8]], 20).translate([0, 0, -5]));
    for (let i = 0; i < 6; i++) b = cut(b, tr(box(46, 6, 20, { rv: 2.5 }), -490 + i * 62, 3, 0));
    return b;
  }) });

  // Surgulu kapi
  node({ id: 'kapi', parent: n, pos: [0, 0, 0], axis: [-1, 0, 0], kind: 'lin' });
  const kx = -120, ky = 1310;
  part({ id: 'kapi', name: 'Sürgülü kapı', g, node: 'kapi', mat: 'siyah', src: 'FOTO', pos: [kx, ky, 1024], dir: [0, 0, 1], dist: 460, need: ['kapi.kulp'], note: 'Kapı emniyet şalteri açıkken Cycle Start kabul edilmez. Cam çiziklerinde değiştirilmelidir.', geo: geo('kapi', () => {
    let b = tr(box(558, 1290, 30, { rv: 6, f: 3 }), 0, 0, -15);
    b = cut(b, tr(box(552, 1284, 30, { rv: 4 }), 0, 0, -18), tr(box(350, 540, 80, { rv: 70 }), -20, 40, 0));
    return fuse(b, cut(tr(box(376, 566, 5, { rv: 82, f: 1.5 }), -20, 40, 1), tr(box(350, 540, 40, { rv: 70 }), -20, 40, 0)));
  }) });
  part({ id: 'kapi.cam', name: 'Lamine emniyet camı', g, node: 'kapi', mat: 'cam', src: 'FOTO', pos: [kx - 20, ky + 40, 1006], dir: [0, 0, -1], dist: 160, note: 'Polikarbon katmanlı cam. Bor yağı zamanla matlaştırır ve dayanımını düşürür.', geo: geo('kapicam', () => plate(366, 556, 10, { r: 78 })) });
  part({ id: 'kapi.fitil', name: 'Cam fitili', g, node: 'kapi', mat: 'kaucuk', pos: [kx - 20, ky + 40, 1004], of: 'kapi.cam', geo: geo('kapifitil', () => cut(plate(376, 566, 14, { r: 82 }), tr(plate(346, 536, 40, { r: 68 }), 0, 0, -10))) });
  // Tutamak: firca celik cubuk, uclarda kivrik siyah dirsek ve turuncu dis kabuk (toplam 400 mm)
  const hy = ky - 17;
  part({ id: 'kapi.kulp', name: 'Kapı kulpu', g, node: 'kapi', mat: 'aluminyum', src: 'FOTO', pos: [kx + 212, hy, 1024], dir: [0, 0, 1], dist: 170, geo: geo('kapikulp', () => tr(rot(cyl(30, 292, 1), -90, [1, 0, 0]), 0, -146, 66)) });
  for (const s of [-1, 1]) {
    part({ id: `kapi.kulp.u${s}`, name: 'Kulp dirseği', g, node: 'kapi', mat: 'plastik', pos: [kx + 212, hy, 1024], of: 'kapi.kulp', geo: geo(`kulpuc${s}`, () => fuse(tr(rot(cyl(35, 26, 3), -90, [1, 0, 0]), 0, s > 0 ? 130 : -156, 66), tr(cyl(44, 14, 3), 0, s * 178, 0), tr(cyl(36, 20, 1), 0, s * 178, 8))) });
    part({ id: `kapi.kulp.t${s}`, name: 'Turuncu dirsek kabuğu', g, node: 'kapi', mat: 'turuncu', pos: [kx + 212, hy, 1024], of: 'kapi.kulp', geo: geo(`kulpkabuk${s}`, () => hose([[0, s * 146, 66], ...[0, 22.5, 45, 67.5, 90].map(a => [0, s * (152 + 26 * Math.sin(a * Math.PI / 180)), 40 + 26 * Math.cos(a * Math.PI / 180)] as V3), [0, s * 178, 26]], 40, { sides: 24, seg: 4 })) });
  }
  const b8 = shc(8, 25);
  bolts({ id: 'kapi.kulp.v', for: 'kapi.kulp', geo: b8.geo, fast: b8.fast, g, node: 'kapi', dir: [0, 0, -1], at: [-178, 178].map(y => [kx + 212, hy + y, 1018] as V3) });
  part({ id: 'kapiray', name: 'Kapı üst rayı', g, node: n, mat: 'aluminyum', src: 'VARSAYIM', pos: [-380, S - 32, 1000], dir: [0, 1, 0], dist: 160, need: ['kapi'], geo: geo('kapiray', () => tr(alongX(cut(tr(box(26, 34, 1040), 0, 0, 520), tr(box(18, 18, 1080), 0, -4, 520))), -520, 0, 0)) });
  part({ id: 'kapisalter', name: 'Kapı emniyet şalteri', g, node: n, mat: 'sari', src: 'VARSAYIM', pos: [130, S - 80, 985], dir: [0, 0, 1], dist: 200, need: ['kapi'], note: 'Kapı kapalı bilgisini PLC girişine verir. Köprülenmesi iş güvenliği ihlalidir.', geo: geo('kapisalter', () => fuse(box(34, 90, 34, { f: 3 }), tr(cyl(20, 14), 0, -20, 16))) });
  sheet({ id: 'ustalin', name: 'Üst alın sacı', f: 'on', w: 1060, h: 60, pos: [-370, S - 30, zf + 4], screws: 500, note: 'Kapı rayını örter.' });

  // Sag yan: ust sac, cift kapi, on dikme
  const dz = (z: number): number => z, xR = 1000;
  sheet({ id: 'sagust', name: 'Sağ üst sac', f: 'sag', w: 1430, h: T - 1640, pos: [xR, (T + 1640) / 2, dz(275)], out: [[-714, -284], [714, -284], [714, 284], [-404, 284], [-404, S - 1640 - 285], [-714, S - 1640 - 285]], note: 'Basamaklı çatı hattını izleyen yan sac.', screws: 0 });
  sheet({ id: 'sagalt', name: 'Sağ alt sac', f: 'sag', w: 1430, h: 330, pos: [xR, 475, 275], holes: [{ x: 0, y: -60, w: 640, h: 190, r: 90 }], screws: 460, note: 'Soğutma hortumlarının geçtiği alt sac.' });
  for (const [k, z] of [['1', 540], ['2', -10]] as const) {
    const id = `sagkapi${k}`, sg = k === '1' ? -1 : 1;
    sheet({ id, name: `Sağ bakım kapısı ${k}`, f: 'sag', w: 548, h: 996, pos: [xR + 2, 1140, z], r: 3, need: [`${id}.m1`, `${id}.m2`], note: 'Kule servoları, yağlama dağıtıcıları ve hortumlara erişim.' });
    for (const [m, y] of [['m1', 1500], ['m2', 780]] as const) hinge({ id: `${id}.${m}`, for: id, g, at: [xR + 3, y, z - sg * 274], rot: [0, 90, 0], dir: [1, 0, 0] });
    recessHandle(`${id}.kulp`, { of: id, g, at: [xR + 3, 1130, z + sg * 236], rot: [0, 90, 0] });
  }
  for (const [id, z, w] of [['sagdikmeon', 902, 172], ['sagdikmearka', -362, 152]] as const) sheet({ id, name: 'Sağ yan dikme sacı', f: 'sag', w, h: 996, pos: [xR, 1140, z], screws: 480 });

  // Elektrik panosu (arka sag). Kapi ve ana salter arkadadir (FOTO 17)
  const zc = -715, pk = 675, sy = 1152;
  sheet({ id: 'panoyan', name: 'Elektrik panosu yan sacı', f: 'sag', w: 548, h: T - 300, pos: [xR, (T + 300) / 2, zc], mat: 'siyah', screws: 700, need: ['klima'], note: '24 saat çalışmada pano sıcaklığı 40 °C altında kalmalıdır.' });
  sheet({ id: 'panokapi', name: 'Elektrik panosu kapısı', f: 'arka', w: 648, h: T - 480, pos: [pk, (T + 480) / 2, -990], mat: 'siyah', need: ['panokapi.m1', 'panokapi.m2', 'panokapi.m3', 'ansalter'], holes: [{ x: pk - 784, y: sy - (T + 480) / 2, w: 124, h: 150, r: 2 }], note: 'Ana şalter bu kapının üstündedir; kapalı konuma çevrilmeden kapı açılmaz. İki kilitli kulpu vardır.' });
  ([2010, 1330, 660] as const).forEach((y, i) => hinge({ id: `panokapi.m${i + 1}`, for: 'panokapi', g, at: [350, y, -993], rot: [0, 180, 0], dir: [0, 0, -1] }));
  recessHandle('panokapi.kulp', { of: 'panokapi', g, at: [944, 1840, -993], rot: [0, 180, 0] }); recessHandle('panokapi.kulp2', { of: 'panokapi', g, at: [944, 775, -993], rot: [0, 180, 0] });
  part({ id: 'panokapi.anahtar', name: 'Pano anahtarı', g, node: n, mat: 'krom', src: 'FOTO', pos: [944, 738, -1000], of: 'panokapi', geo: geo('panoanahtar', () => fuse(tr(cyl(16, 10, 1), 0, 0, -6), tr(box(3, 20, 26, { f: 0.6 }), 0, 0, -18))) });
  sheet({ id: 'panoetek', name: 'Pano altı etek sacı', f: 'arka', w: 648, h: 176, pos: [pk, 390, -990], mat: 'siyah', screws: 420, note: 'Altından hidrolik ünite çekilir.' });
  part({ id: 'panotaban', name: 'Elektrik panosu taban sacı', g, node: n, mat: 'siyah', src: 'VARSAYIM', pos: [pk, 532, -716], dir: [0, -1, 0], dist: 160, note: 'Kablo geçişleri contalıdır; conta eksikse panoya yağ buharı girer.', geo: geo('panotaban', () => box(640, 3, 540)) });
  // Ana salter: kapida, egik tabanli gomme cepte, JDS-5 doner kol
  const sr: V3 = [0, 90, 0], sd: V3 = [0, 0, -1], sx = 784;
  part({ id: 'ansalter.cep', name: 'Ana şalter cebi', g, node: n, mat: 'siyah', src: 'FOTO', pos: [sx, sy, -990], rot: sr, of: 'ansalter', geo: geo('ansaltercep', () => cut(tr(box(62, 154, 128), -33.5, 0, 0), tr(box(62, 150, 124), -31, 0, 0)).fuse(rot(prism([[-60, -75], [-3, -75], [-60, -30]], 124), 0, [0, 0, 1]).translate([0, 0, -62]))) });
  part({ id: 'ansalter', name: 'Ana şalter (JDS-5)', g, node: n, mat: 'gri', src: 'FOTO', pos: [sx, sy + 14, -932], rot: sr, dir: sd, dist: 160, need: ['ansalter.kol'], note: 'Makinenin bütün enerjisini keser. Üstte I-ON, solda O-OFF; attığında TRIPPED konumuna gelir, önce RESET yönüne çevrilir. Islak elle dokunulmaz.', geo: geo('ansalter', () => fuse(box(12, 92, 92, { f: 1.5 }), tr(alongX(cyl(56, 10, 1)), 5, 0, 0))) });
  node({ id: 'n.ansalter', parent: n, pos: [sx, sy + 14, -932], axis: sd, kind: 'rot' });
  part({ id: 'ansalter.kol', name: 'Ana şalter kolu', g, node: 'n.ansalter', mat: 'siyahduz', src: 'FOTO', pos: [0, 0, -14], rot: sr, dir: sd, dist: 90, note: 'Kapalı konumda asma kilit takılır (LOTO).', geo: geo('ansalterkol', () => tr(box(30, 58, 26, { f: 3 }), 14, 6, 0)) });

  // Arka saclar (FOTO 11, 16, 17): genis panjurlu sac kizak bolmesini, dar sac yaglama gozunu kapatir. Yarik sirasi 4-3 sasirtmali.
  // Yarikli bolge ayri ve ortak geometridir: iki yuzden cok delik tek sacda kesilirse derleyicinin bellegi yetmez.
  const PY = (T + 480) / 2 + 120, yarik: Hole = { x: 0, y: 120, w: 236, h: 604 };
  const panjur = geo('panjurkume', () => plate(236, 604, 2.5, { holes: Array.from({ length: 21 }, (_, r) => (r % 2 ? [-55, 0, 55] : [-82, -27, 27, 82]).map(x => ({ x, y: 270 - r * 27, w: 40, h: 11, r: 5 }))).flat() }));
  sheet({ id: 'arka1', name: 'Yağlama gözü sacı', f: 'arka', w: 376, h: T - 480, pos: [-811, (T + 480) / 2, -990], mat: 'siyah', screws: 520, dep: 108, need: ['yag.pompa'], holes: [yarik, { x: 9, y: 800 - (T + 480) / 2, w: 236, h: 300, r: 6 }], note: 'Yağlama pompası bu sacın alt gözündedir. Panjuru sürücü tarafının ısısını atar.' });
  sheet({ id: 'arka2', name: 'Geniş arka sac', f: 'arka', w: 966, h: T - 480, pos: [-138, (T + 480) / 2, -990], mat: 'siyah', screws: 470, dep: 108, holes: [{ ...yarik, x: -300 }, yarik, { ...yarik, x: 300 }, { x: -330, y: -780, w: 70, h: 34, r: 3 }, { x: 330, y: -780, w: 70, h: 34, r: 3 }], note: 'Sökülünce Kule 1 kızaklarına, X1 ve Z1 motorlarına ve yağ dağıtıcısına ulaşılır. Altındaki iki el deliğinden kaldırılır.' });
  part({ id: 'yag.cep', name: 'Yağlama pompası gözü', g, node: n, mat: 'siyah', src: 'FOTO', pos: [-820, 800, -920], of: 'arka1', geo: geo('yagcep', () => cut(tr(box(236, 300, 136), 0, 0, 0), tr(box(232, 296, 136), 0, 0, -3))) });
  // Panjur arkasi toz elegi: fotografta yariklar koyu gorunur
  const elek = (id: string, of: string, f: Face, pos: V3, w: number, h: number): void => { part({ id, name: 'Panjur toz eleği', g, node: n, mat: 'siyahduz', src: 'VARSAYIM', pos, rot: ROT[f], dir: DIR[f], of, geo: geo(`elek${w}x${h}`, () => plate(w, h, 2)) }); };
  for (const [i, x, of] of [[1, -811, 'arka1'], [2, 162, 'arka2'], [3, -138, 'arka2'], [4, -438, 'arka2']] as const) { elek(`arka.elek${i}`, of, 'arka', [x, PY, -984], 230, 600); part({ id: `arka.panjur${i}`, name: 'Panjur bölgesi', g, node: n, mat: 'siyah', src: 'FOTO', pos: [x, PY, -987.5], rot: ROT.arka, of, geo: panjur }); }

  // Sol yan
  const xL = -1000, solW = 1980;
  sheet({ id: 'solust', name: 'Sol üst sac', f: 'sol', w: solW, h: T - 1640, pos: [xL, (T + 1640) / 2, 0], out: [[-988, -284], [988, -284], [988, S - 1640 - 285], [678, S - 1640 - 285], [678, 284], [-988, 284]], holes: [...louvers(-190, 40, 5, 14, 62, 30, 44, 12), ...louvers(280, 40, 4, 14, 62, 30, 44, 12)], note: 'Fener mili ve hidrolik bölümünün hava çıkışı.' });
  elek('solust.elek', 'solust', 'sol', [xL + 6, (T + 1640) / 2 + 40, 45], 880, 440);
  sheet({ id: 'solarka', name: 'Sol arka sac', f: 'sol', w: 318, h: 1300, pos: [xL, 990, -830], screws: 620 });
  sheet({ id: 'solkapi1', name: 'Sol bakım kapısı', f: 'sol', w: 640, h: 1090, pos: [xL - 2, 1092, -348], r: 3, need: ['solkapi1.m1', 'solkapi1.m2'], note: 'Arkaya menteşelidir. Açılınca iç yan sac, ikinci hava valfi ve fener milinin arka ucu görünür.' });
  for (const [m, y] of [['m1', 1500], ['m2', 690]] as const) hinge({ id: `solkapi1.${m}`, for: 'solkapi1', g, at: [xL - 3, y, -664], rot: [0, -90, 0], dir: [-1, 0, 0] });
  recessHandle('solkapi1.kulp', { of: 'solkapi1', g, at: [xL - 3, 1080, -66], rot: [0, -90, 0] });
  sheet({ id: 'solkapi2', name: 'Fener mili erişim kapısı', f: 'sol', w: 570, h: 1292, pos: [xL - 2, 991, 260], r: 3, holes: [{ x: 90, y: AX.y - 991, w: 180, h: 240, r: 3 }, { x: 90, y: 690 - 991, w: 300, h: 300, r: 4 }], need: ['solkapi2.m1', 'solkapi2.m2', 'solpanjur'], note: 'Tabana kadar iner. Üstteki açıklıktan çekme borusu dışarı çıkar ve çubuk içeri girer; alttaki açıklıktan motorun arka ucu panjurlu kutuya uzanır.' });
  for (const [m, y] of [['m1', 1532], ['m2', 975]] as const) hinge({ id: `solkapi2.${m}`, for: 'solkapi2', g, at: [xL - 3, y, 546], rot: [0, -90, 0], dir: [-1, 0, 0] });
  recessHandle('solkapi2.kulp', { of: 'solkapi2', g, at: [xL - 3, 1155, 10], rot: [0, -90, 0] });
  sheet({ id: 'solon', name: 'Sol ön sac', f: 'sol', w: 440, h: 1300, pos: [xL, 990, 768], screws: 620, holes: [{ x: -20, y: -170, w: 190, h: 130, r: 4 }], note: 'Parça konveyörü çıkışı ve pnömatik şartlandırıcı bu sacdadır.' });
  sheet({ id: 'solalt', name: 'Sol alt sac', f: 'sol', w: 640, h: 200, pos: [xL, 440, -348], screws: 560 });
  // Panjurlu kutu kapiya baglidir; motorun arka ucunu orter (FOTO 24)
  part({ id: 'solpanjur', name: 'Motor panjur kutusu', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [xL - 3, 690, 350], rot: [0, -90, 0], dir: [-1, 0, 0], dist: 160, note: 'Kapıdan taşan fener motorunun arka ucunu örter. Yarıkları motorun soğutma havasını geçirir; talaş tozuyla kapanırsa motor ısınır.', geo: geo('solpanjur', () => {
    const o = (e: number): P2[] => [[-210 + e, -6], [210 - e, -6], [210 - e, 10], [152 - e, 94 - e], [-210 + e, 94 - e]], ex = (q: P2[], w: number): any => poly(q).sketchOnPlane('YZ', -w / 2).extrude(w);
    let b = cut(ex(o(0), 390), tr(ex(o(2.5), 385), 0, 0, -1)); for (const h of louvers(0, -32, 5, 11, 62, 28, 42, 11)) b = cut(b, tr(box(h.w!, h.h!, 30, { rv: h.r }), h.x, h.y, 92)); return b;
  }) });
  bolts({ id: 'solpanjur.v', for: 'solpanjur', geo: shc(6, 12).geo, fast: shc(6, 12).fast, g, node: n, dir: [-1, 0, 0], src: 'VARSAYIM', at: [-172, 172].flatMap(z => [498, 826].map(y => [xL - 95, y, 350 + z] as V3)) });
  // Arka kapinin ic yuzu: iki sacdan takviye ve miknatisli tutucular (FOTO 25)
  for (const [i, z] of [[1, -520], [2, -250]] as const) part({ id: `solkapi1.t${i}`, name: 'Kapı takviye profili', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [xL + 14, 1092, z], of: 'solkapi1', geo: geo('kapitakviye', () => cut(box(24, 1060, 46, { f: 1.5 }), tr(box(24, 1070, 42), -2, 0, 0))) });
  for (const [i, y] of [[1, 1622], [2, 562]] as const) part({ id: `solkapi1.y${i}`, name: 'Mıknatıslı kapı tutucu', g, node: n, mat: 'cinko', src: 'FOTO', pos: [xL + 12, y, -52], rot: [0, -90, 0], dir: [-1, 0, 0], dist: 90, need: ['solkapi1'], note: 'Kapıyı kapalı tutar. Zayıflarsa kapı titreşimle aralanır.', geo: geo('kapimiknatis', () => fuse(cut(cyl(26, 8, 1), tr(cyl(9, 20), 0, 0, 5)), tr(box(40, 30, 2), 0, 0, -1))) });
  // Ic bolme sacinda mil bolmesinden vidalanan kapak (FOTO 27)
  part({ id: 'icsol.kapak', name: 'İç bölme erişim kapağı', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [-326, 1170, 680], dir: [-1, 0, 0], dist: 200, need: ['bakimkapagi'], note: 'Yakalayıcı milinin ve sensör kablolarının geçişini kapatır. Contası bozulursa bor yağı mil bölmesine geçer.', geo: geo('icsolkapak', () => box(3, 330, 210, { f: 0.8 })) });
  bolts({ id: 'icsol.kapak.v', for: 'icsol.kapak', geo: shc(6, 12).geo, fast: shc(6, 12).fast, g, node: n, dir: [-1, 0, 0], src: 'FOTO', at: [-92, 0, 92].flatMap(z => [-152, 152].map(y => [-327.5, 1170 + y, 680 + z] as V3)) });

  // Cati
  sheet({ id: 'cation', name: 'Ön çatı sacı', f: 'ust', w: 1990, h: 300, pos: [0, S, 835], screws: 640, need: ['ustalin'] });
  sheet({ id: 'catialin', name: 'Çatı basamak sacı', f: 'on', w: 1990, h: T - S, pos: [0, (T + S) / 2, 680], screws: 640 });
  sheet({ id: 'cati1', name: 'Arka çatı sacı sol', f: 'ust', w: 994, h: 1666, pos: [-498, T, -154], screws: 700, need: ['mist'], note: 'Yağ buharı toplayıcı bu sacın üstündedir.' });
  sheet({ id: 'cati2', name: 'Arka çatı sacı sağ', f: 'ust', w: 994, h: 1666, pos: [498, T, -154], screws: 700, need: ['mist'] });

  // Ic saclar: calisma hucresi
  sheet({ id: 'icsol', name: 'İç bölme sacı (ayna tarafı)', f: 'sag', w: 820, h: 1130, pos: [-300, 1350, 560], mat: 'beyaz', holes: [{ x: 210, y: AX.y - 1350, d: 270 }, { x: -188, y: -530, w: 152, h: 92 }], group: g, src: 'FOTO', dist: 260, need: ['kapi'], note: 'Çalışma hücresini fener mili bölmesinden ayırır.' });
  part({ id: 'lamba', name: 'Kabin LED aydınlatması (LIGHT 1)', g, node: n, mat: 'beyaz', src: 'FOTO', pos: [-300, 1665, 640], dir: [1, 0, 0], dist: 160, note: 'Sol iç duvardaki yağ geçirmez camlı LED pencere. Cam talaşla matlaşınca değiştirilir.', geo: geo('lamba', () => cut(tr(box(10, 236, 440, { f: 2 }), 5, 0, 0), tr(box(30, 180, 384), 5, 0, 0))) });
  part({ id: 'lamba.isik', name: 'LED pencere', g, node: n, mat: 'led', pos: [-296, 1665, 640], of: 'lamba', geo: geo('lambaisik', () => box(4, 178, 382)) });
  { const b5 = shc(5, 12); bolts({ id: 'lamba.v', for: 'lamba', geo: b5.geo, fast: b5.fast, g, node: n, dir: [1, 0, 0], src: 'FOTO', at: [-206, 0, 206].flatMap(z => [-104, 104].map(y => [-290, 1665 + y, 640 + z] as V3)) }); }
  // Cekirdek iskelet
  part({ id: 'iskelet', name: 'Kabin iskeleti', g, node: n, mat: 'siyah', src: 'VARSAYIM', pos: [0, 0, 0], dir: [0, 1, 0], dist: 0, note: 'Sacların bağlandığı 50×50 profil iskelet.', geo: geo('iskelet', () => {
    const P: any[] = [], v = (x: number, z: number, y1: number): number => P.push(tr(cut(box(50, y1 - 535, 50, { f: 0 }), box(44, y1, 44)), x, (y1 + 535) / 2, z));
    v(-960, 585, S - 10); v(960, 640, T - 10); v(-960, -940, T - 10); v(960, -940, T - 10); v(-960, -420, T - 10); v(960, -420, T - 10);
    for (const [z, y] of [[640, T - 30], [-940, T - 30]]) P.push(tr(box(1870, 46, 46), 0, y, z));
    for (const x of [-960, 960]) P.push(tr(box(46, 46, 1530), x, T - 30, -150));
    return fuse(...P);
  }) });
};
