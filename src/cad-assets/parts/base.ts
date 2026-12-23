// Taban, yataklar, talas teknesi, ayaklar.
import { BODY, HEAD, T1, T2 } from '../../spec/layout.ts';
import type { V3 } from '../../spec/types.ts';
import { hexBolt, nut, shc } from '../hardware.ts';
import { alongX, box, cut, cyl, fuse, prism, rot, tr } from '../kernel.ts';
import { bolts, geo, group, node, part } from '../registry.ts';

export default (): void => {
  node({ id: 'makine', pos: [0, 0, 0], kind: 'fix' });
  group({ id: 'taban', name: 'Taban ve yataklar', dir: [0, -1, 0], dist: 0, note: 'Dökme demir taban titreşimi söndürür ve bütün kızakların referans düzlemidir. Terazi bozulursa makine konik tornalar.' });
  const D = BODY.deck, g = 'taban', n = 'makine';

  // Ana govde: talas teknesi kanali saga acik, on ve arkada dokum pencereleri
  part({
    id: 'taban', name: 'Dökme demir ana taban', g, node: n, mat: 'dokum', src: 'FOTO', pos: [-20, 325, -20], dir: [0, -1, 0], dist: 0,
    note: 'Dökme demir; GG30 sınıfı varsayımdır. Ortasındaki kanal talaşı ve soğutma sıvısını sağdaki konveyöre indirir.',
    geo: geo('taban', () => {
      let b = box(1900, 410, 1760, { rv: 30, f: 8 });
      b = cut(b, tr(box(1560, 330, 420, { rv: 40 }), 260, 60, 370));
      b = cut(b, tr(box(500, 240, 380, { rv: 20 }), 800, 0, 370));
      for (const x of [-680, -230, 220, 670]) for (const z of [-880, 880]) b = cut(b, tr(rot(box(300, 190, 60, { rv: 34 }), 0, [1, 0, 0]), x, -30, z));
      b = cut(b, tr(box(480, 500, 440), 740, 0, -690)); // sag arka kose bos: hidrolik unite pano altinda yerde durur (FOTO)
      for (const z of [-520, -120]) b = cut(b, tr(rot(box(260, 190, 120, { rv: 30 }), 90, [0, 1, 0]), -950, -30, z));
      return b;
    }),
  });
  const pad = geo('ayakpabuc', () => rot(fuse(cyl(110, 14, 3), tr(cyl(62, 16, 6), 0, 0, 13)), -90, [1, 0, 0]));
  const lug = geo('ayakkulak', () => fuse(tr(box(150, 40, 130, { rv: 10, f: 3 }), 0, 0, 0), tr(box(16, 110, 110, { f: 2 }), -60, 70, 0), tr(box(16, 110, 110, { f: 2 }), 60, 70, 0)));
  const hb = hexBolt(24, 120), nt = nut(24);
  let k = 0;
  for (const [x, z] of [[-860, -820], [-860, 780], [0, -820], [0, 780], [420, -820], [860, 780]] as const) {
    const id = `ayak${++k}`;
    part({ id, name: `Terazi ayağı ${k}`, g, node: n, mat: 'oksit', geo: pad, pos: [x, 0, z], dir: [0, -1, 0], dist: 90, src: 'FOTO', note: 'Ayar cıvatası ile makine terazilenir. Hedef: iki yönde 0,02 mm/m.' });
    part({ id: id + '.kulak', name: 'Ayak kulağı', g, node: n, mat: 'dokum', geo: lug, pos: [x, 110, z], of: 'taban' });
    bolts({ id: id + '.c', for: id, geo: hb.geo, fast: hb.fast, g, node: n, mat: 'oksit', dir: [0, 1, 0], at: [[x, 148, z]], dist: 180, src: 'FOTO' });
    part({ id: id + '.somun', name: 'Ayak kontra somunu M24', g, node: n, mat: 'oksit', geo: nt.geo, pos: [x, 130, z], rot: [-90, 0, 0], of: `${id}.c.1` });
  }

  // Ust yataklar
  const bed = (id: string, name: string, w: number, h: number, d: number, pos: V3, note: string, bx: number[], bz: number[], pockets: [number, number, number, number][] = [], chan: 0 | 1 | 2 = 0, o: { mat?: 'dokum' | 'gri'; src?: 'FOTO' | 'VARSAYIM' } = {}): void => {
    part({ id, name, g, node: n, mat: o.mat ?? 'gri', pos, dir: [0, 1, 0], dist: 260, note, src: o.src ?? 'VARSAYIM', geo: geo(id, () => {
      let b = box(w, h, d, { rv: 16, f: 5 });
      for (const [x, z, pw, pd] of pockets) b = cut(b, tr(box(pw, h, pd, { rv: 14 }), x, -24, z));
      if (chan) b = cut(b, tr(chan > 1 ? box(172, 36, d + 20) : box(w + 20, 36, 172), 0, h / 2, 0));
      return b;
    }) });
    const b = shc(16, 60), at: V3[] = [];
    for (const x of bx) for (const z of bz) at.push([pos[0] + x, pos[1] + h / 2, pos[2] + z]);
    bolts({ id: id + '.v', for: id, geo: b.geo, fast: b.fast, g, node: n, dir: [0, 1, 0], at, dist: 260 });
  };
  const hT = T1.railY - D;
  bed('yatak1', 'Kule 1 kaidesi (X1)', 470, hT, 780, [-30, D + hT / 2, -360], 'Kule 1 X raylarının oturduğu taşlanmış kaide. Rayların arasındaki kanalda X vidalı mili, arka ucunda X servosu vardır.', [-207, 207], [-340, -115, 115, 340], [], 2, { mat: 'dokum', src: 'FOTO' });
  bed('yatak2', 'Kule 2 yatağı (Z2)', 760, hT, 420, [380, D + hT / 2, T2.screwZ], 'Kule 2 Z raylarının oturduğu yatak. Talaş kanalının üstünden köprü gibi geçer.', [-340, 0, 340], [-108, 108], [[-180, 0, 300, 120], [180, 0, 300, 120]], 1);
  const wH = HEAD.x1 - HEAD.x0;
  bed('yatakF', 'Fener mili kaidesi', wH + 30, 390, 400, [(HEAD.x0 + HEAD.x1) / 2, D + 195, 350], 'Fener mili kutusunu taşıyan kaide. Oturma yüzeyi eksen paralelliğini belirler.', [-157, 157], [-184, 184], [[0, 0, 230, 280]], 0, { mat: 'dokum', src: 'FOTO' });

  // Talas teknesi sacı
  part({ id: 'tekne', name: 'Talaş ve soğutma teknesi', g, node: n, mat: 'paslanmaz', pos: [160, D - 40, 350], dir: [0, 1, 0], dist: 420, src: 'VARSAYIM', note: 'Eğimli paslanmaz tekne; talaş ile bor yağını konveyöre yönlendirir.', geo: geo('tekne', () => {
    const s = prism([[-205, 45], [-202, 45], [-120, -60], [120, -60], [202, 45], [205, 45], [205, 48], [200, 48], [118, -57], [-118, -57], [-200, 48], [-205, 48]], 1300);
    return tr(alongX(s), -650, 0, 0);
  }), need: ['yatak2'] });
};
