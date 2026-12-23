// Robust 80 kinematigi, sikisma fizigi ve kok neden teshisi. Konumlar torna Z'sinde (0 = pens alni, + disari).
import { AX, BAR_LEN, FACE_X, FEED, TUBE_X } from '../spec/layout.ts';
import type { Shape } from '../machining-csg/stock.ts';

export type MatName = 'inox303' | 'inox304' | 'pirinc';
export interface Bar { shape: Shape; len: number; mat: MatName; /** Uc capagi yuksekligi, egrilik (mm/m). */ burr: number; bend: number }
export type FState = 'kapali' | 'bos' | 'yukleniyor' | 'hazir' | 'suruyor' | 'takip' | 'geri' | 'ariza';
export interface Contact { p: [number, number, number]; n: [number, number, number]; f: number; label: string }
export interface Sensor { name: string; want: string; got: string; ok: boolean }
export type FixId = 'reset' | 'manual' | 'geri' | 'capayar' | 'boyayar' | 'kilit' | 'hizala' | 'pahkir' | 'degistir' | 'pensac' | 'basinc' | 'temizle' | 'fotosel' | 'ucdegis' | 'ayir' | 'yukle' | 'auto' | 'geriCek' | 'progduzelt' | 'pensdegis';
export interface Diag { id: string; code: string; title: string; where: string; why: string; contacts: Contact[]; sensors: Sensor[]; steps: { id: FixId; t: string }[]; view: 'burc' | 'boru' | 'pens' | 'takim' | 'magazin';
  /** Gecis agzi (dunya x, yaricap) ve cubugun o kesitteki yeri: rontgende iki daire olarak cizilir. */ geo?: { x: number; r: number; y: number; z: number; rb: number };
  /** Kanala birden fazla dusen cubuklar (eksenden y, z; on yuz dunya x). */ twin?: { x: number; r: number; at: [number, number][] } }

/** 173E pens cubuga uyuyor mu. dar: cubuk pense girmez; gevsek: pens cubugu sikamaz. Acik pens cap boslugu 0,35 mm, kapanma payi 0,5 mm (VARSAYIM). */
export const colletBad = (b: Shape, c: Shape): 'dar' | 'gevsek' | null => {
  const od = (s: Shape): number => s.kind === 'altikose' ? (2 * s.d) / Math.sqrt(3) : s.d;
  if (b.kind === c.kind ? b.d > c.d + 0.35 : od(b) > c.d + 0.35) return 'dar';
  return b.kind !== c.kind || b.d < c.d - 0.5 ? 'gevsek' : null;
};
/** Kilavuz burc, cekme borusu ve pensin torna Z konumu ve delik yaricapi. */
export const GATE = { burc: { z: FEED.x1 - 40 - FACE_X, r: 24 }, boru: { z: TUBE_X - FACE_X, r: 21.3 }, pens: { z: -112, r: 0 } } as const;
/** Itici, cubugu pensin arka ucundan en az bu kadar geride birakir. */
const REMNANT = 25;
/** Pens dudaklarinin basladigi Z: kapali pense surulen cubuk burada durur. */
const GRIP = -46;

export class Feeder {
  power = true; estop = false; auto = false; lid = false; bfc = true;
  st: FState = 'bos';
  /** Dokunmatik ekran ayarlari. */
  set = { boy: 24.8, cap: 18, tork: 60, artik: REMNANT };
  bar: Bar | null = null;
  mag: Bar[] = [];
  /** Cubuk on yuzu ve itici ucu (torna Z). */
  front = -1400; push = -3000;
  v = 0; torque = 0; target = 0; made = 0;
  /** Fiziksel durumlar. */
  phys = { lock: true, dz: 0, dy: 0, dirty: false, nest: 0, slide: 0, out: false };
  diag: Diag | null = null;
  gripSlip = 0;
  /** Son kesmeden sonraki on yuz konumu (yeni cubukta null) ve cubuk bu cevrim icin suruldu mu. */
  base: number | null = null; fed = false;
  private man = { fwd: false, back: false };
  t = 0;
  onAlarm: (d: Diag) => void = () => {};
  /** Makineden okunan kosullar. */
  env: () => { open: boolean; press: number; clamped: boolean; toolZ: number; partAttached: boolean; g54: number; collet: Shape } = () => ({ open: false, press: 30, clamped: true, toolZ: 1e9, partAttached: false, g54: 33, collet: { kind: 'yuvarlak', d: 18 } });

  static readonly START = FEED.x1 - 170 - FACE_X;
  get r(): number { return this.bar ? (this.bar.shape.kind === 'altikose' ? this.bar.shape.d / Math.sqrt(3) : this.bar.shape.d / 2) : 0; }
  get back(): number { return this.bar ? this.front - this.bar.len : this.front; }
  get eob(): boolean { return !this.bar || this.back > GATE.pens.z - this.set.artik; }
  /** V kanal yuksekligi (mm): cap ayarina gore eksen hizasi. */
  get vY(): number { return -(this.set.cap / 2) * Math.SQRT2; }
  /** Cubuk ekseninin fener mili ekseninden kacikligi (y, z). */
  get err(): [number, number] { const d = this.bar ? (this.bar.shape.kind === 'altikose' ? this.bar.shape.d : this.bar.shape.d) : this.set.cap; return [((d - this.set.cap) / 2) * Math.SQRT2 + this.phys.dy, this.phys.dz - this.phys.slide]; }

  press(id: string, on: boolean): void {
    if (id === 'ileri') this.man.fwd = on && !this.auto; else if (id === 'geri') this.man.back = on && !this.auto;
    if (!on || !this.power || this.estop) return;
    if (id === 'manual') { this.auto = false; if (this.st === 'suruyor') this.st = 'hazir'; }
    if (id === 'auto') { if (this.diag) return; this.auto = true; this.man.fwd = this.man.back = false; if (!this.bar) this.load(); }
    if (id === 'yukari' && !this.auto) this.load();
    if (id === 'asagi' && !this.auto) this.drop();
  }
  /** Magazinden cubuk al. */
  load(): boolean {
    if (this.bar || this.lid || !this.power || this.estop || this.st === 'yukleniyor') return false;
    if (this.phys.dirty) { this.fault('fotosel'); return false; }
    if (!this.mag.length) { this.st = 'bos'; return false; }
    if (this.set.cap > this.mag[0].shape.d * 1.55) { this.fault('cift'); return false; }
    this.st = 'yukleniyor'; this.t = 0; this.push = Feeder.START - BAR_LEN - 60; return true;
  }
  /** Artik veya hatali cubugu kanaldan disari birak. */
  drop(): boolean { if (!this.bar) return false; if (this.front > GATE.boru.z - 4 && !this.eob) return false; this.clearBar(); return true; }
  clearBar(): void { this.bar = null; this.st = 'bos'; this.front = Feeder.START; this.base = null; this.fed = false; this.gripSlip = 0; }
  /** M60: parca boyu kadar sur. */
  feed(first: number | null): void { this.target = first ?? (this.base ?? this.front) + this.set.boy; this.st = 'suruyor'; this.t = 0; }

  tick(dt: number): void {
    const e = this.env(), P = this.phys, to = P.out ? FEED.slide : 0; this.v = 0; if (P.slide !== to) P.slide += Math.sign(to - P.slide) * Math.min(Math.abs(to - P.slide), 260 * dt);
    if (!this.power || this.estop || this.lid) { this.torque = 0; this.man.fwd = this.man.back = false; if (this.st === 'suruyor') this.fault(this.lid ? 'kapak' : 'estop'); return; }
    this.torque += ((this.st === 'suruyor' ? 14 : 3) - this.torque) * Math.min(1, dt * 12);
    if (this.st === 'yukleniyor') {
      this.t += dt;
      if (this.t > 1.6 && this.mag.length) { this.bar = this.mag.shift()!; this.front = Feeder.START; this.st = 'hazir'; }
      return;
    }
    if (!this.bar) { this.st = this.st === 'ariza' ? 'ariza' : 'bos'; this.move(Feeder.START - BAR_LEN - 60, dt, 600); return; }
    if (this.man.back) { this.v = -120; const nb = this.push + this.v * dt; this.push = Math.max(-3600, nb); if (e.open || this.front < GATE.pens.z) this.front = Math.max(Feeder.START, Math.min(this.front, this.front + this.v * dt)); if (this.front < GATE.pens.z) { this.fed = false; this.base = null; } /* pensten cikan cubuk yeniden Z0'a surulur */ return; }
    if (this.man.fwd) { this.advance(120, dt, 1e9); return; }
    if (this.st === 'suruyor') { const d = this.target - this.front, far = this.front < GATE.pens.z - 40; this.advance(Math.min(far ? 420 : 140, 8 + d * 9), dt, this.target); if (Math.abs(this.target - this.front) < 0.004) { this.front = this.target; this.st = 'takip'; this.fed = true; } return; }
    if (this.st === 'takip') this.move(this.back - 40, dt, 200);
  }
  private move(to: number, dt: number, v: number): void { const d = to - this.push; this.push += Math.sign(d) * Math.min(Math.abs(d), v * dt); }
  private advance(v: number, dt: number, lim: number): void {
    if (this.st === 'ariza') return;
    // Itici once cubuga degsin
    if (this.push < this.back - 0.5) { this.move(this.back, dt, 700); return; }
    const nf = Math.min(lim, this.front + v * dt), j = this.block(this.front, nf);
    if (j) { this.torque = this.set.tork + 25; this.fault(j); return; }
    this.v = (nf - this.front) / dt; this.front = nf; this.push = this.back;
    if (!this.phys.lock) this.phys.dz = Math.max(-7.5, this.phys.dz - this.v * dt * 0.02); // kilitsiz govde itme tepkisiyle yana kayar
    if (this.bar!.bend > 1.2) this.torque = Math.min(this.set.tork - 2, 14 + this.bar!.bend * 11);
  }
  /** Ilerleme yolundaki ilk engel. Olculer gercek bosluklardan hesaplanir. */
  private block(a: number, b: number): string | null {
    const [ey, ez] = this.err, e = Math.hypot(ey, ez), r = this.r, bar = this.bar!, env = this.env(), cross = (z: number): boolean => a < z && b >= z;
    const sag = bar.bend * (bar.len / 1000) ** 2 / 2;
    if (cross(GATE.burc.z)) { if (e + bar.burr + r > GATE.burc.r) return bar.burr > 1 && e < 1 ? 'capak' : Math.abs(ez) > Math.abs(ey) ? 'hiza' : 'cap'; }
    if (cross(GATE.boru.z)) { if (e + sag + r > GATE.boru.r) return sag > e ? 'egri' : Math.abs(ez) > Math.abs(ey) ? 'hiza' : 'cap'; }
    if (cross(GATE.pens.z)) {
      // Acik pensin giris pahi 1,6 mm, cap boslugu 0,35 mm
      if (e > 1.6) return Math.abs(ez) > Math.abs(ey) ? 'hiza' : 'cap';
      if (colletBad(bar.shape, env.collet) === 'dar') return 'pensolcu'; if (bar.burr > 0.35) return 'capak'; if (sag > 1.6) return 'egri';
    }
    if (b > GRIP && !env.open && b > a) return env.press < 18 ? 'pensbasinc' : 'penskapali';
    if (this.phys.nest > 0.6 && b > 2) return 'talas';
    if (b > env.toolZ) return env.partAttached ? 'kesmedi' : 'boy';
    return null;
  }
  fault(id: string): void { if (this.diag) return; this.diag = this.explain(id); this.st = 'ariza'; this.auto = false; this.man.fwd = this.man.back = false; this.onAlarm(this.diag); }
  clear(): void { this.diag = null; if (this.st === 'ariza') this.st = this.bar ? (this.front > GATE.pens.z ? 'takip' : 'hazir') : 'bos'; this.torque = 0; }

  /** Kok neden aciklamasi: temas noktalari, sensorler, kurtarma. */
  explain(id: string): Diag {
    const [ey, ez] = this.err, r = this.r, e = this.env(), d = this.bar?.shape.d ?? 0, f = (v: number, n = 2): string => v.toFixed(n).replace('.', ',');
    const at = (z: number, y: number, zz: number): [number, number, number] => [z + FACE_X, AX.y + y, AX.z + zz], L = Math.hypot(ey, ez) || 1;
    const tork: Sensor = { name: 'İtici torku', want: `≤ %${this.set.tork}`, got: `%${Math.round(this.set.tork + 25)}`, ok: false }, pens: Sensor = { name: 'Pens açık (X2.1)', want: '1', got: e.open ? '1' : '0', ok: e.open }, bas: Sensor = { name: 'Pens basıncı', want: '≥ 18 bar', got: `${f(e.press, 0)} bar`, ok: e.press >= 18 };
    const foto: Sensor = { name: 'Fotosel (X3.0)', want: '1', got: '1', ok: true };
    const gate = this.front < GATE.burc.z + 6 ? 'burc' : this.front < GATE.boru.z + 6 ? 'boru' : 'pens', gz = gate === 'burc' ? GATE.burc.z : gate === 'boru' ? GATE.boru.z : GATE.pens.z, gn = { burc: 'kılavuz burç ağzı', boru: 'çekme borusu ağzı', pens: 'pens arka ağzı' }[gate];
    const gr = gate === 'burc' ? GATE.burc.r : gate === 'boru' ? GATE.boru.r : r + 0.35;
    const lip = (label: string): Contact[] => [{ p: at(gz, (ey / L) * gr, (ez / L) * gr), n: [-0.86, (-ey / L) * 0.5, (-ez / L) * 0.5], f: 1, label }, { p: at(Math.max(gz - 260, Feeder.START - 200), (-ey / L) * r + ey, (-ez / L) * r + ez), n: [0, ey / L, ez / L], f: 0.5, label: 'V kanal tepkisi' }];
    const tw = (this.mag[0]?.shape.d ?? 18) / 2, ty = ((tw * 2 - this.set.cap) / 2) * Math.SQRT2; // cift: ilk cubuk V kanalin dibinde, ikincisi arka yanakta ustune biner
    const D: Record<string, () => Diag> = {
      cap: () => ({ id, code: 'MLC-201', title: 'Çubuk yanlış çap ayarı yüzünden takıldı', where: gn, view: gate, contacts: lip(`${f(Math.abs(ey))} mm kaçık temas`), sensors: [tork, foto, pens, { name: 'Çubuk Çapı ayarı', want: `Ø${f(d, 1)}`, got: `Ø${f(this.set.cap, 1)}`, ok: false }], why: `V kanal yüksekliği çap ayarından hesaplanır. Ayar Ø${f(this.set.cap, 1)}, çubuk Ø${f(d, 1)}. 90° V kanalda eksen farkı = (${f(d, 1)} − ${f(this.set.cap, 1)}) / 2 × √2 = ${f(ey)} mm. Çubuk ekseni fener mili ekseninden ${f(Math.abs(ey))} mm ${ey > 0 ? 'yukarıda' : 'aşağıda'} kaldı ve ${gn} kenarına dayandı.`, steps: [{ id: 'reset', t: 'Panoda RESET ile alarmı sil' }, { id: 'manual', t: 'Robust kumandasında MANUAL (mavi) tuşuna bas' }, { id: 'geri', t: '◀◀ ile çubuğu burcun gerisine çek' }, { id: 'capayar', t: `Robust ekranında Çubuk Çapı değerini Ø${f(d, 1)} yap` }, { id: 'auto', t: 'AUTO (yeşil) tuşuyla çevrime dön' }] }),
      hiza: () => ({ id, code: 'MLC-202', title: 'Besleyici fener miliyle aynı eksende değil', where: gn, view: gate, contacts: lip(`${f(Math.abs(ez))} mm yanal kaçık`), sensors: [tork, foto, { name: 'Ray kilidi (X3.4)', want: '1', got: this.phys.lock ? '1' : '0', ok: this.phys.lock }], why: `Ray kilit kolu açık kaldı. İticinin tepkisiyle gövde ${f(Math.abs(ez))} mm yana kaydı. ${gn} yarıçapı ${f(gr, 1)} mm, çubuk yarıçapı ${f(r, 1)} mm; kaçıklık boşluğu aştığı için çubuk ucu ağza çarptı.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'geri', t: '◀◀ ile çubuğu geri çek' }, { id: 'hizala', t: 'Besleyiciyi fener mili eksenine hizala' }, { id: 'kilit', t: 'Kırmızı ray kilit kolunu kapat' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      capak: () => ({ id, code: 'MLC-203', title: 'Çubuk ucundaki çapak pense takıldı', where: gn, view: gate, contacts: [{ p: at(gz, r + this.bar!.burr, 0), n: [-0.8, -0.6, 0], f: 1, label: `${f(this.bar!.burr)} mm çapak` }, { p: at(gz, -r, 0), n: [-0.2, 1, 0], f: 0.4, label: 'Karşı temas' }], sensors: [tork, foto, pens], why: `Açık pensin çap boşluğu 0,35 mm'dir. Çubuk ucunda kesimden kalan ${f(this.bar!.burr)} mm çapak bu boşluktan geçemedi. Testere ile kesilen çubukların ucu pahlanmadan magazine konmuş.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'geri', t: '◀◀ ile çubuğu tamamen geri çek' }, { id: 'pahkir', t: 'Çubuk ucuna 30° pah kır' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      egri: () => ({ id, code: 'MLC-204', title: 'Eğri çubuk sıkıştı', where: gn, view: gate, contacts: [{ p: at(gz, gr, 0), n: [-0.5, -0.86, 0], f: 1, label: 'Uç teması' }, { p: at(gz - 300, -r - 2, 0), n: [0, 1, 0], f: 0.8, label: 'Orta temas' }], sensors: [tork, foto], why: `Çubuk ${f(this.bar!.bend, 1)} mm/m eğri. Boy ${f(this.bar!.len / 1000, 2)} m olduğundan uç ${f(this.bar!.bend * (this.bar!.len / 1000) ** 2 / 2, 1)} mm saptı ve üç noktadan sıkıştı. Kısa besleyicide kabul sınırı 0,5 mm/m'dir.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'geri', t: '◀◀ ile çubuğu geri çek' }, { id: 'degistir', t: 'Eğri çubuğu ▼ ile indir ve ayır' }, { id: 'yukle', t: '▲ ile düz çubuk yükle' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      penskapali: () => ({ id, code: 'MLC-205', title: 'Pens açılmadan çubuk sürüldü', where: 'pens arka ağzı', view: 'pens', contacts: [{ p: at(GRIP, r, 0), n: [0, -1, 0], f: 1, label: 'Pens sıkıyor' }, { p: at(GRIP, -r * 0.5, r * 0.86), n: [0, 0.5, -0.86], f: 1, label: 'Pens sıkıyor' }, { p: at(GRIP, -r * 0.5, -r * 0.86), n: [0, 0.5, 0.86], f: 1, label: 'Pens sıkıyor' }], sensors: [tork, pens, bas], why: 'Program M60 (çubuk sür) komutundan önce M11 (pens aç) vermedi ya da pens açma teyidi gelmedi. İtici kapalı pensin tuttuğu çubuğu itti ve tork sınırına ulaştı.', steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'pensac', t: 'CLAMP tuşu ile pensi aç' }, { id: 'auto', t: 'AUTO ile çevrime dön' }, { id: 'progduzelt', t: 'Programda M60 satırından önceye M11 ekle' }] }),
      pensbasinc: () => ({ id, code: 'MLC-206', title: 'Hidrolik basınç düşük, pens açılmadı', where: 'pens', view: 'pens', contacts: [{ p: at(GRIP, r, 0), n: [0, -1, 0], f: 0.7, label: 'Yarım açık pens' }, { p: at(GRIP, -r, 0), n: [0, 1, 0], f: 0.7, label: 'Yarım açık pens' }], sensors: [bas, pens, tork], why: `Pens basıncı ${f(e.press, 0)} bar; silindirin yayı yenmesi için en az 18 bar gerekir. Çekme borusu ileri gidemedi, pens yarım açık kaldı ve çubuk pens dudaklarına dayandı.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'basinc', t: 'Sağ kolondaki üst regülatörü 30 bara ayarla' }, { id: 'pensac', t: 'CLAMP ile pensi aç' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      pensolcu: () => {
        const b = this.bar!.shape, c = e.collet, dar = colletBad(b, c) !== 'gevsek', ad = (s: Shape): string => `${s.kind === 'altikose' ? 'AA' : 'Ø'}${f(s.d, 1)}`, cr = c.kind === 'altikose' ? c.d / 2 : c.d / 2, z = dar ? GATE.pens.z : -24;
        const olcu: Sensor = { name: '173E pens ölçüsü', want: ad(b), got: ad(c), ok: false }, son: { id: FixId; t: string }[] = [{ id: 'geri', t: '◀◀ ile çubuğu pensin gerisine çek' }, { id: 'pensdegis', t: `Pensi ${ad(b)} ölçüsüyle değiştir` }, { id: 'auto', t: 'AUTO ile çevrime dön' }];
        return { id, code: 'MLC-216', title: dar ? 'Çubuk pense girmiyor: pens küçük' : 'Pens çubuğu sıkmıyor: pens büyük', where: dar ? 'pens arka ağzı' : 'pens dudakları', view: 'pens',
          contacts: dar ? [{ p: at(z, cr, 0), n: [-1, -0.2, 0], f: 1, label: `${f(Math.max(0, r - cr))} mm binme` }, { p: at(z, -cr, 0), n: [-1, 0.2, 0], f: 1, label: 'Karşı temas' }] : [{ p: at(z, cr, 0), n: [0, -1, 0], f: 0.3, label: `${f(Math.max(0, cr - r))} mm boşluk` }, { p: at(z, -r, 0), n: [0, 1, 0], f: 0.4, label: 'Çubuk altta duruyor' }],
          sensors: dar ? [olcu, tork, foto, pens] : [olcu, { name: 'Silindir stroku (X2.2)', want: 'orta', got: 'sona dayandı', ok: false }, bas],
          why: dar ? `Çubuk ${ad(b)}, takılı pens ${ad(c)}. Açık pens anma ölçüsünden yalnız 0,35 mm büyüğünü geçirir. Çubuk çapı değişmiş ama pens değiştirilmemiş; çubuk pensin arka ağzına dayandı.` : `Çubuk ${ad(b)}, takılı pens ${ad(c)}. ${b.kind !== c.kind ? 'Kesit biçimi farklı olduğu için pens çubuğu yalnız birkaç çizgide tutar.' : 'Pens anma ölçüsünün en çok 0,5 mm altını sıkar.'} Silindir strok sonuna dayandı, çubuk tutulmadan mil başlatılmadı.`,
          steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, ...(dar ? [] : [{ id: 'pensac' as FixId, t: 'CLAMP ile pensi aç' }]), ...son] };
      },
      talas: () => ({ id, code: 'MLC-207', title: 'Pens ağzına sarılan talaş çubuğu durdurdu', where: 'pens ön ağzı', view: 'takim', contacts: [{ p: at(4, r + 1, 0), n: [-0.7, -0.7, 0], f: 1, label: 'Talaş yumağı' }, { p: at(6, -r, 4), n: [-0.7, 0.7, 0], f: 0.8, label: 'Talaş yumağı' }], sensors: [tork, { name: 'Mil torku', want: '%0', got: '%6', ok: false }, foto], why: 'Paslanmaz çelikte düşük ilerleme talaşı kırmaz. Uzun şerit talaş pens ağzına sarıldı ve sürülen çubukla pens arasında kama oldu.', steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'geriCek', t: 'T.H.OUT ile kuleyi güvenli konuma çek' }, { id: 'temizle', t: 'Mil dururken talaşı kancayla temizle' }, { id: 'auto', t: 'AUTO ile dön; ilerlemeyi 0,1 mm/dev üstüne çıkar' }] }),
      boy: () => ({ id, code: 'MLC-208', title: 'Parça Boyu fazla: çubuk takıma dayandı', where: 'takım bölgesi', view: 'takim', contacts: [{ p: at(this.front, 0, 0), n: [-1, 0, 0], f: 1, label: 'Çubuk alnı / takım' }], sensors: [tork, { name: 'Parça Boyu ayarı', want: 'parça + kesme + alın payı', got: `${f(this.set.boy, 1)} mm`, ok: false }], why: `Besleyici her çevrimde Parça Boyu kadar sürer. ${f(this.set.boy, 1)} mm ayarı, parça boyu + kesme ucu + alın payı toplamından büyük. Çubuk alnı Z0 çizgisini geçti; alın pasosuna giren kater bu payı kaldıramadı ve çubuk takıma bindi.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'geriCek', t: 'A ve B seçerek T.H.OUT ile iki kuleyi de geri çek' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'boyayar', t: 'Robust ekranında Parça Boyu değerini düzelt' }, { id: 'ayir', t: 'Fazla uzayan çubuğu MDI ile kes' }, { id: 'ucdegis', t: 'Zorlanan uçları kontrol et ve değiştir' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      kesmedi: () => ({ id, code: 'MLC-209', title: 'Parça kesilmeden çubuk sürüldü', where: 'kesme bölgesi', view: 'takim', contacts: [{ p: at(this.front, r * 0.6, 0), n: [-1, 0, 0], f: 1, label: 'Ayrılmamış parça' }], sensors: [tork, { name: 'Kesme teyidi', want: '1', got: '0', ok: false }], why: 'Kesme ucu kırık olduğu için parça çubuktan ayrılmadı. Yeni sürmede eski parça takıma çarptı.', steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'geriCek', t: 'A ve B seçerek T.H.OUT ile iki kuleyi de geri çek' }, { id: 'ucdegis', t: 'T04 kesme ucunu değiştir' }, { id: 'ayir', t: 'Kalan parçayı MDI ile kes' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      kayma: () => ({ id, code: 'MLC-210', title: 'Çubuk pens içinde kaydı', where: 'pens', view: 'pens', contacts: [{ p: at(-30, r, 0), n: [0.8, -0.6, 0], f: 0.5, label: 'Yetersiz sıkma' }, { p: at(-30, -r, 0), n: [0.8, 0.6, 0], f: 0.5, label: 'Yetersiz sıkma' }], sensors: [bas, { name: 'Çubuk konumu', want: '0,00 mm', got: `−${f(this.gripSlip)} mm`, ok: false }], why: `Pens basıncı ${f(e.press, 0)} bara düştü. Sıkma kuvveti kesme kuvvetinin altında kaldı; çubuk ${f(this.gripSlip)} mm geri kaydı. Parça boyu kısa, yüzeyde iz var.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'geriCek', t: 'A ve B seçerek T.H.OUT ile iki kuleyi de geri çek' }, { id: 'basinc', t: 'Pens basıncını 30 bara ayarla' }, { id: 'ayir', t: 'Ölçüsü bozulan yarım parçayı kes' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      cift: () => ({ id, code: 'MLC-211', title: 'Magazinden iki çubuk birden düştü', where: 'yükleme magazini', view: 'magazin', twin: { x: Feeder.START + FACE_X, r: tw, at: [[ty, 0], [ty + tw * Math.SQRT2, -tw * Math.SQRT2]] }, contacts: [{ p: at(Feeder.START - 300, ty + tw * Math.SQRT2 / 2, -tw * Math.SQRT2 / 2), n: [0, -0.7, 0.7], f: 1, label: 'İkinci çubuk' }], sensors: [{ name: 'Çubuk Çapı ayarı', want: `Ø${f(this.mag[0]?.shape.d ?? d, 1)}`, got: `Ø${f(this.set.cap, 1)}`, ok: false }, foto], why: `Ayırıcı aralığı Ø${f(this.set.cap, 1)} için açıldı. Çubuklar Ø${f(this.mag[0]?.shape.d ?? d, 1)} olduğundan iki tanesi aynı anda geçti ve V kanalda üst üste bindi.`, steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'manual', t: 'MANUAL moda geç' }, { id: 'capayar', t: 'Çubuk Çapı değerini düzelt' }, { id: 'yukle', t: '▲ ile yeniden yükle' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      fotosel: () => ({ id, code: 'MLC-212', title: 'Fotosel çubuğu görmüyor', where: 'besleyici çıkışı', view: 'burc', contacts: [{ p: [FEED.x1 - 96, AX.y + 52, AX.z], n: [0, -1, 0], f: 0.6, label: 'Kirli mercek' }], sensors: [{ name: 'Fotosel (X3.0)', want: '1', got: '0', ok: false }], why: 'Fotosel merceği bor yağıyla kaplandı. Çubuk kanalda olduğu halde sinyal gelmedi; besleyici güvenlik için sürmeyi durdurdu.', steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'fotosel', t: 'Fotosel merceğini temizle' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      kapak: () => ({ id, code: 'MLC-213', title: 'Besleyici kapağı açık', where: 'üst kapak', view: 'magazin', contacts: [], sensors: [{ name: 'Kapak anahtarı (X3.6)', want: '1', got: '0', ok: false }], why: 'Kapak sürme sırasında açıldı. Emniyet anahtarı iticiyi durdurdu.', steps: [{ id: 'reset', t: 'Kapağı kapat ve RESET ile alarmı sil' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      estop: () => ({ id, code: 'MLC-214', title: 'Besleyici acil duruşu basılı', where: 'kumanda kutusu', view: 'magazin', contacts: [], sensors: [{ name: 'E-stop (X3.7)', want: '1', got: '0', ok: false }], why: 'Besleyicinin acil duruş butonu basılı kaldı.', steps: [{ id: 'reset', t: 'E-stop butonunu çevirerek bırak, RESET ile alarmı sil' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
      bitti: () => ({ id, code: 'MLC-215', title: 'Çubuk bitti, magazin boş', where: 'yükleme magazini', view: 'magazin', contacts: [], sensors: [{ name: 'Magazin dolu (X3.2)', want: '1', got: '0', ok: false }], why: 'Kalan çubuk bir parça için yetmiyor ve magazinde yeni çubuk yok. END OF BAR lambası yandı.', steps: [{ id: 'reset', t: 'RESET ile alarmı sil' }, { id: 'yukle', t: 'Magazine çubuk koy' }, { id: 'auto', t: 'AUTO ile çevrime dön' }] }),
    };
    const q = (D[id] ?? D.boy)(); if (id === 'pensolcu') { const c = e.collet, dar = colletBad(this.bar!.shape, c) === 'dar'; q.geo = { x: (dar ? GATE.pens.z : -24) + FACE_X, r: c.d / 2, y: dar ? 0 : Math.min(0, r - c.d / 2), z: 0, rb: r }; }
    if (/^(cap|hiza|capak|egri)$/.test(id)) q.geo = { x: gz + FACE_X, r: gr, y: id === 'egri' ? this.bar!.bend * (this.bar!.len / 1000) ** 2 / 2 : ey, z: ez, rb: r + (id === 'capak' ? this.bar!.burr : 0) }; return q;
  }
}
export const FAULTS: { id: string; t: string; d: string }[] = [
  { id: 'cap', t: 'Yanlış çap ayarı', d: 'V kanal yüksekliği çubuğa uymaz' }, { id: 'hiza', t: 'Ray kilidi açık', d: 'Besleyici yana kayar' },
  { id: 'capak', t: 'Çapaklı çubuk ucu', d: 'Uç pense girmez' }, { id: 'egri', t: 'Eğri çubuk', d: 'Boruda üç noktadan sıkışır' },
  { id: 'pensbasinc', t: 'Düşük pens basıncı', d: 'Pens yarım açılır' }, { id: 'penskapali', t: 'Pens açma teyidi yok', d: 'Kapalı pense sürme' },
  { id: 'boy', t: 'Parça Boyu fazla', d: 'Çubuk takıma dayanır' }, { id: 'talas', t: 'Talaş sarması', d: 'Şerit talaş kama yapar' },
  { id: 'kesmedi', t: 'Kırık kesme ucu', d: 'Parça ayrılmaz' }, { id: 'kayma', t: 'Pens kaydırması', d: 'Kesmede çubuk geri kaçar' },
  { id: 'pensolcu', t: 'Yanlış pens ölçüsü', d: 'Çubuk pense girmez' }, { id: 'cift', t: 'Çift çubuk düşmesi', d: 'Ayırıcı aralığı geniş' }, { id: 'fotosel', t: 'Kirli fotosel', d: 'Çubuk algılanmaz' },
];
