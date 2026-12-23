// Operator konsolu: APEX isikli tabela, Syntec 22TB, ST4022T, basinc gostergeleri.
import { CON, CTLS, OP, TB, ctlPos, SCREEN } from '../../spec/panel.ts';
import type { MatId, V3 } from '../../spec/types.ts';
import { recessHandle, screwRing } from '../common.ts';
import { box, comp, cut, cyl, fuse, plate, poly, rev, ring, rot, tr, type P2 } from '../kernel.ts';
import { geo, group, node, part } from '../registry.ts';

const W = CON.x1 - CON.x0, CX = (CON.x0 + CON.x1) / 2, Z = CON.z;

export default (): void => {
  const g = 'konsol', n = 'makine', F: V3 = [0, 0, 1];
  group({ id: g, name: 'Operatör konsolu (Syntec 22TB + ST4022T)', dir: F, dist: 420, note: 'Üstte 22TB ekran ve MDI tuş takımı, altta ST4022T makine kumandası.' });

  part({ id: 'konsolkasa', name: 'Konsol gövdesi', g, node: n, mat: 'siyah', src: 'FOTO', pos: [CX, 1155, Z - 60], dir: F, dist: 0, note: 'Panoyu, kablo kanallarını ve ekranı taşıyan sac gövde.', geo: geo('konsolkasa', () => {
    let b = box(W, 1690, 114, { rv: 12 });
    b = cut(b, tr(box(W - 6, 1684, 114, { rv: 9 }), 0, 0, 4), tr(rot(box(W + 20, 120, 160), -35, [1, 0, 0]), 0, -870, 50));
    return b;
  }) });
  // On sac: ust kutu, orta pano, iki alt pano
  const face = (id: string, name: string, y0: number, y1: number, z: number, hole: any[], note: string, pitch = 170): void => {
    const h = y1 - y0;
    part({ id, name, g, node: n, mat: 'siyah', src: 'FOTO', pos: [CX, (y0 + y1) / 2, z], dir: F, dist: 170, note, geo: geo(id, () => { let b = tr(box(W - 2, h - 2, 26, { rv: 10, f: 2 }), 0, 0, -13); b = cut(b, tr(box(W - 8, h - 8, 26, { rv: 7 }), 0, 0, -16)); return cut(b, ...hole.map(f => f())); }) });
    screwRing({ for: id, g, node: n, at: [CX, (y0 + y1) / 2, z], w: W, h, pitch, dir: F, mat: 'cinko' });
  };
  face('k.tabela', 'APEX tabela kutusu', 1600, 2000, Z, [() => tr(box(380, 150, 60, { rv: 6 }), 0, 10, 0)], 'Kırmızı aydınlatmalı marka tabelası.', 260);
  face('k.pano', 'Kumanda panosu', 1080, 1600, Z, [() => tr(box(376, 196, 60), 2, 1556 - 109 - 1340, 0), () => tr(box(376, 190, 60), 2, 1333 - 106 - 1340, 0)], 'Syntec birimlerini taşıyan ana pano sacı.', 270);
  face('k.alt1', 'Orta alt kapak', 830, 1080, Z, [], 'Arkasında terminal ve röle grubu bulunur.', 250);
  face('k.alt2', 'Alt kapak', 372, 830, Z, [() => tr(box(210, 120, 60, { rv: 4 }), 60, 90, 0)], 'Kablo giriş kapağı.', 220);
  part({ id: 'k.bolme', name: 'Evrak bölmesi kapağı', g, node: n, mat: 'siyah', src: 'FOTO', pos: [CX + 60, 691, Z - 2], of: 'k.alt2', geo: geo('k.bolme', () => cut(box(207, 117, 8, { rv: 4, f: 1 }), tr(box(52, 26, 6, { rv: 4 }), 0, 38, 4))) });
  recessHandle('k.mandal', { of: 'konsolkasa', g, node: n, at: [CON.x1, 1230, Z - 40], rot: [0, 90, 0] });

  // Isikli APEX tabelasi (sablon harfler)
  part({ id: 'tabela', name: 'APEX ışıklı tabela', g, node: n, mat: 'siyahduz', src: 'FOTO', pos: [CX, 1810, Z - 4], dir: F, dist: 90, note: 'Kontrol enerjisi varken yanar.', geo: geo('tabela', () => plate(400, 170, 6, { r: 4, f: 1 })) });
  screwRing({ for: 'tabela', g, node: n, at: [CX, 1810, Z + 2], w: 400, h: 170, pitch: 190, dir: F, d: 5, inset: 11 });
  part({ id: 'tabela.harf', name: 'APEX harfleri', g, node: n, mat: 'led', pos: [CX - 163, 1772, Z + 2], of: 'tabela', geo: geo('apexharf', () => {
    const L: any[] = [], add = (x: number, ...ps: P2[][]): void => { for (const p of ps) L.push(poly(p.map(([a, b]) => [a + x, b])).sketchOnPlane('XY').extrude(3)); };
    add(0, [[0, 0], [16, 0], [33.5, 50], [33.5, 80], [27, 80]], [[40.500, 80], [40.5, 50], [46, 34], [32, 34], [28, 22], [50, 22], [58, 0], [74, 0], [47, 80]]);
    add(86, [[0, 0], [15, 0], [15, 80], [0, 80]], [[20, 80], [48, 80], [60, 68], [60, 38], [48, 26], [20, 26], [20, 39], [42, 39], [46, 43], [46, 63], [42, 67], [20, 67]]);
    add(158, [[0, 0], [15, 0], [15, 80], [0, 80]], [[20, 0], [58, 0], [58, 13], [20, 13]], [[20, 33.5], [52, 33.5], [52, 46.5], [20, 46.5]], [[20, 67], [58, 67], [58, 80], [20, 80]]);
    add(232, [[0, 0], [18, 0], [76, 80], [58, 80]], [[0, 80], [18, 80], [34, 58], [25, 45.5]], [[76, 0], [58, 0], [42, 22], [51, 34.5]]);
    const arc = (r: number, a0: number, a1: number, t: number): any => { const o: P2[] = [], i: P2[] = []; for (let k = 0; k <= 14; k++) { const a = (a0 + ((a1 - a0) * k) / 14) * Math.PI / 180, w = t * Math.sin((k / 14) * Math.PI) + 0.3; o.push([296 + Math.cos(a) * r, 48 + Math.sin(a) * r]); i.unshift([296 + Math.cos(a) * (r - w), 48 + Math.sin(a) * (r - w)]); } return poly([...o, ...i]).sketchOnPlane('XY').extrude(3); };
    L.push(arc(32, -60, 118, 4), arc(28, 130, 290, 4));
    return comp(L);
  }) });

  // Syntec 22TB
  const tb: V3 = [CON.left + TB.w / 2, CON.tbTop - TB.h / 2, Z], sc = { x: SCREEN.u + SCREEN.w / 2 - TB.w / 2, y: TB.h / 2 - SCREEN.v - SCREEN.h / 2 };
  part({ id: 'tb', name: 'Syntec 22TB kontrol ünitesi', g, node: n, mat: 'plastik', src: 'FOTO', pos: tb, dir: F, dist: 130, note: '10,4" ekranlı torna kontrol ünitesi. Program, ofset, alarm ve parametre işlemleri buradan yapılır.', geo: geo('tb', () => cut(tr(box(TB.w, TB.h, 16, { rv: 4, f: 1.5 }), 0, 0, 0), tr(box(SCREEN.w + 14, SCREEN.h + 14, 6, { rv: 2 }), sc.x, sc.y, 8), tr(box(27, 66, 2, { rv: 1 }), -TB.w / 2 + 17, 8, 8))) });
  part({ id: 'tb.ekran', name: 'Ekran camı', g, node: n, mat: 'siyahduz', pos: [tb[0] + sc.x, tb[1] + sc.y, Z + 5.2], of: 'tb', geo: geo('tbekran', () => plate(SCREEN.w + 13, SCREEN.h + 13, 1)) });
  part({ id: 'tb.kart', name: 'Kontrol kartı ve arka kasa', g, node: n, mat: 'cinko', pos: [tb[0], tb[1], Z - 32], of: 'tb', geo: geo('tbkasa', () => { let b = box(364, 184, 44, { f: 2 }); for (let i = 0; i < 16; i++) b = cut(b, tr(box(4, 60, 10), -120 + i * 16, 40, -22)); return b; }) });
  screwRing({ for: 'tb', g, node: n, at: [tb[0], tb[1], Z + 8], w: TB.w, h: TB.h, pitch: 135, dir: F, d: 4, mat: 'oksit', inset: 5 });
  // ST4022T
  const op: V3 = [CON.left + OP.w / 2, CON.opTop - OP.h / 2, Z];
  part({ id: 'op', name: 'Syntec ST4022T makine kumandası', g, node: n, mat: 'plastik', src: 'FOTO', pos: op, dir: F, dist: 130, note: 'Mod seçimi, jog, oran anahtarları, el çarkı, çevrim başlatma ve acil duruş.', geo: geo('op', () => fuse(cut(box(OP.w, OP.h, 16, { rv: 4, f: 1.5 }), tr(box(OP.w - 20, OP.h - 20, 6, { rv: 4 }), 0, 0, 9.4)), tr(box(OP.w - 21, OP.h - 21, 13, { rv: 4 }), 0, 0, 0.9)) ) });
  screwRing({ for: 'op', g, node: n, at: [op[0], op[1], Z + 8], w: OP.w, h: OP.h, pitch: 135, dir: F, d: 4, mat: 'oksit', inset: 4.5 });
  part({ id: 'op.kart', name: 'Tuş takımı PCB', g, node: n, mat: 'pcb', pos: [op[0], op[1], Z - 14], of: 'op', geo: geo('oppcb', () => comp([plate(372, 186, 1.6), ...Array.from({ length: 12 }, (_, i) => tr(box(16, 10, 5), -150 + (i % 6) * 58, i < 6 ? -50 : 50, -3))])) });

  // Tuslar ve butonlar
  const capMat: Record<string, MatId> = { beyaz: 'tusbeyaz', turkuaz: 'tusturkuaz', gri: 'tusgri', mavi: 'tusmavi', yesil: 'tusyesil', bej: 'tusbej' };
  const gK = geo('mdikap', () => tr(box(14, 14.5, 4, { rv: 1.6, f: 0.7 }), 0, 0, 1.8)), gS = geo('skkap', () => tr(box(16.4, 7, 3.4, { rv: 1.2, f: 0.6 }), 0, 0, 1.5));
  const gC = geo('opkap', () => tr(box(14.4, 12.800, 4, { rv: 1.6, f: 0.7 }), 0, -0.8, 3.4)), gB = geo('opcerceve', () => tr(box(20, 18, 4.4, { rv: 2, f: 0.9 }), 0, 0, 1.6)), gL = geo('opled', () => tr(box(8.5, 1.8, 1, { f: 0.3 }), 0, 7, 3.9));
  for (const c of CTLS) {
    const p = ctlPos(c), base = { g, node: n, pos: p, dir: F, src: 'FOTO' as const };
    if (c.kind === 'tus' || c.kind === 'yazilim') part({ ...base, id: `c.${c.id}`, name: `${c.t}${c.t2 ? ' / ' + c.t2 : ''} tuşu`, mat: capMat[c.col], geo: c.kind === 'tus' ? gK : gS, of: 'tb', note: c.help });
    else if (c.kind === 'optus') {
      part({ ...base, id: `c.${c.id}`, name: `${c.t} tuşu`, mat: capMat[c.col], geo: gC, of: 'op', note: c.help });
      part({ ...base, id: `c.${c.id}.f`, name: 'Tuş çerçevesi', mat: 'plastik', geo: gB, of: 'op' });
      part({ ...base, id: `c.${c.id}.led`, name: `${c.t} LED`, mat: 'led', geo: gL, of: 'op' });
    } else if (c.kind === 'secici') {
      node({ id: `n.${c.id}`, parent: n, pos: p, axis: [0, 0, -1], kind: 'rot' });
      part({ ...base, id: `c.${c.id}`, name: `${c.t} seçicisi`, mat: 'plastik', node: `n.${c.id}`, pos: [0, 0, 0], geo: geo('secici', () => fuse(rev([[0, 0], [12.5, 0], [12.5, 3], [10.500, 6], [9.5, 13], [0, 13]]), tr(box(7, 27, 15, { f: 1.6 }), 0, 0, 10))), of: 'op', note: c.help });
      part({ ...base, id: `c.${c.id}.ok`, name: 'Seçici işareti', mat: 'tusbeyaz', node: `n.${c.id}`, pos: [0, 0, 0], geo: geo('seciciok', () => tr(box(1.6, 12, 0.8), 0, 7, 17.7)), of: 'op' });
    } else if (c.kind === 'cark') {
      node({ id: 'n.wheel', parent: n, pos: p, axis: [0, 0, -1], kind: 'rot' });
      part({ ...base, id: 'c.wheel.taban', name: 'El çarkı gövdesi', mat: 'aluminyum', geo: geo('carktaban', () => cyl(80, 5, 1)), of: 'op' });
      part({ ...base, id: 'c.wheel', name: 'MPG el çarkı (100 bölüntü)', mat: 'aluminyum', node: 'n.wheel', pos: [0, 0, 0], geo: geo('cark', () => { let b = rev([[0, 5], [39, 5], [39, 12], [30.5, 12], [30.5, 26], [29.5, 27], [0, 27]]); for (const [x, y] of ring(60, 61.4)) b = cut(b, tr(cyl(1.3, 12), x, y, 13.5)); return b; }), of: 'op', note: c.help });
      part({ ...base, id: 'c.wheel.yuz', name: 'Çark göbeği', mat: 'paslanmaz', node: 'n.wheel', pos: [0, 0, 0], geo: geo('carkyuz', () => tr(cyl(43, 1.4, 0.3), 0, 0, 26.2)), of: 'op' });
      part({ ...base, id: 'c.wheel.kol', name: 'Çark kolu', mat: 'krom', node: 'n.wheel', pos: [0, 0, 0], geo: geo('carkkol', () => tr(rev([[0, 0], [4.6, 0], [4.6, 1.5], [4, 2], [4.3, 21], [3.6, 22], [2, 22], [2, 19], [0, 19]]), 0, -23, 27)), of: 'op' });
    } else if (c.kind === 'buton') {
      const lamp = c.id === 'start' || c.id === 'pon';
      part({ ...base, id: `c.${c.id}.h`, name: 'Buton bileziği', mat: 'krom', geo: geo('butonhalka', () => cut(rev([[0, 0], [15.5, 0], [15.5, 2], [13.5, 7], [0, 7]]), tr(cyl(22.4, 20), 0, 0, -1))), of: 'op' });
      part({ ...base, id: `c.${c.id}`, name: `${c.t} butonu`, mat: lamp ? 'led' : 'plastik', geo: geo('butonkap', () => rev([[0, 0], [11, 0], [11, 7.6], [10, 8.6], [0, 9.2]])), of: 'op', note: c.help });
    } else if (c.kind === 'kapak') {
      node({ id: 'n.cover', parent: n, pos: [p[0], p[1] - 0, p[2]], axis: [-1, 0, 0], kind: 'rot' });
      part({ ...base, id: 'c.cover', name: 'Şeffaf koruma kapağı', mat: 'cam', node: 'n.cover', pos: [0, 0, 0], geo: geo('butonkapak', () => tr(cut(box(33, 36, 17, { rv: 6, f: 2 }), tr(box(30, 33, 17, { rv: 5 }), 0, 0, -2)), 0, -18, 9.500)), of: 'op', note: c.help });
      part({ ...base, id: 'c.cover.m', name: 'Kapak menteşesi', mat: 'plastik', geo: geo('kapakmentese', () => tr(rot(cyl(5, 30), 90, [0, 1, 0]), -15, 1, 3)), of: 'op' });
    } else if (c.kind === 'anahtar') {
      node({ id: 'n.key', parent: n, pos: p, axis: [0, 0, -1], kind: 'rot' });
      part({ ...base, id: 'c.key.g', name: 'Anahtar kilidi gövdesi', mat: 'plastik', geo: geo('kilitgovde', () => box(28, 20, 18, { rv: 2, f: 1 })), of: 'op' });
      part({ ...base, id: 'c.key.s', name: 'Kilit silindiri', mat: 'krom', node: 'n.key', pos: [0, 0, 0], geo: geo('kilitsilindir', () => rev([[0, 8], [7.6, 8], [7.6, 11.5], [6.4, 12.500], [0, 12.5]])), of: 'op' });
      part({ ...base, id: 'c.key', name: 'Anahtar', mat: 'krom', node: 'n.key', pos: [0, 0, 0], geo: geo('anahtar', () => fuse(tr(box(1.8, 6.5, 16), 0, 0, 18), tr(cut(rot(cyl(19, 1.8, 0.4), 90, [0, 1, 0]), tr(rot(cyl(5, 6), 90, [0, 1, 0]), -2, 0, -4.5)), -0.9, 0, 33))), of: 'op', note: c.help });
      part({ ...base, id: 'c.key.h', name: 'Anahtar halkası', mat: 'krom', geo: geo('anahtarhalka', () => tr(cut(rot(cyl(24, 1.6), 0, [0, 0, 1]), tr(cyl(21, 6), 0, 0, -1)), 0, -19, 27)), of: 'op' });
    } else if (c.kind === 'acil') {
      node({ id: 'n.estop', parent: n, pos: p, axis: [0, 0, 1], kind: 'lin' });
      part({ ...base, id: 'c.estop.halka', name: 'Sarı acil duruş halkası', mat: 'sari', geo: geo('estophalka', () => cut(cyl(48, 1.4, 0.3), tr(cyl(22, 5), 0, 0, -1))), of: 'op' });
      part({ ...base, id: 'c.estop.g', name: 'Acil duruş gövdesi', mat: 'pirinc', geo: geo('estopgovde', () => cyl(23, 17, 1)), of: 'op' });
      part({ ...base, id: 'c.estop', name: 'EMERGENCY STOP', mat: 'kirmizi', node: 'n.estop', pos: [0, 0, 0], geo: geo('estop', () => rev([[0, 15], [12, 15], [14, 17], [20, 18.5], [21, 22], [20, 27], [14, 30.5], [0, 31.500]])), of: 'op', note: c.help });
    }
  }

  // Sag kolon gostergeleri: iki gliserinli 0-70 bar gosterge + iki regulator
  const gauge = (i: number, y: number, name: string): void => {
    const p: V3 = [812, y, 962], id = `gosterge${i}`;
    node({ id: `n.ibre${i}`, parent: n, pos: [p[0], p[1], p[2] + 15], axis: [0, 0, -1], kind: 'rot' });
    node({ id: `n.reg${i}`, parent: n, pos: [812, y - 118, 962], axis: [0, 0, -1], kind: 'rot' });
    part({ id, name, g, node: n, mat: 'paslanmaz', src: 'FOTO', pos: p, dir: F, dist: 130, note: '0–70 bar gliserinli gösterge. Mavi bölge 0–40, sarı 40–50, kırmızı 50–70 bar.', geo: geo('gosterge', () => cut(rev([[0, -30], [30, -30], [31, 14], [38, 14], [38, 18], [34, 21], [0, 21]]), tr(cyl(62, 10), 0, 0, 14))) });
    part({ id: id + '.cam', name: 'Gösterge camı', g, node: n, mat: 'cam', pos: p, of: id, geo: geo('gostergecam', () => tr(cyl(62, 1.4), 0, 0, 19)) });
    part({ id: id + '.ibre', name: 'İbre', g, node: `n.ibre${i}`, mat: 'siyahduz', pos: [0, 0, 0], of: id, geo: geo('ibre', () => fuse(cyl(6, 2), poly([[-1.6, -8], [1.6, -8], [0.4, 25], [-0.4, 25]]).sketchOnPlane('XY').extrude(1))) });
    part({ id: `regulator${i}`, name: `Basınç ayar kolu ${i}`, g, node: `n.reg${i}`, mat: 'plastik', src: 'FOTO', pos: [0, 0, 0], dir: F, dist: 90, note: 'Saat yönü basıncı artırır. Ayardan önce kontra somunu gevşetilir.', geo: geo('regkol', () => { let b = rev([[0, 0], [9, 0], [9, 12], [21, 13], [22, 16], [22, 34], [20, 37], [0, 37]]); for (const [x, y2] of ring(10, 47)) b = cut(b, tr(cyl(8, 40), x, y2, 12.500)); return b; }) });
    part({ id: `regulator${i}.s`, name: 'Kontra somunu', g, node: n, mat: 'pirinc', pos: [812, y - 118, 962], of: `regulator${i}`, geo: geo('regsomun', () => cyl(26, 6, 1)) });
  };
  gauge(1, 1520, 'Ayna (pens) basınç göstergesi'); gauge(2, 1180, 'Sistem basınç göstergesi');
};
