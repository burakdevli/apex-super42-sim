// NC + PLC cekirdegi: iki kanal, bes dogrusal eksen, C ekseni, iki mil, pens, sogutma, konveyorler.
// DOM ve Three yok; Web Worker ve Node testlerinde ayni kod calisir.
import { colletBad, Feeder, GATE, type Bar, type Diag, type FixId, type MatName } from '../fault-engine/feeder.ts';
import { Stock, type Shape } from '../machining-csg/stock.ts';
import { FEED_POS, RAP_POS, SPIN_POS } from '../spec/panel.ts';
import { LIM, LIVE, STATIONS, T2_FRONT, type Station } from '../spec/stations.ts';
import { DEFAULT_SLOTS, defaultEr, erFor, icKater, needsEr, reach, sapOf, TOOL, type ToolDef, ucOfs } from '../spec/tools.ts';
import type { GType } from './dialect.ts';
import { dotless, GErr, interpret, splitPaths, type P, type Step } from './gcode.ts';

export type AxName = 'x1' | 'y1' | 'z1' | 'x2' | 'z2' | 'c';
export const AXES: AxName[] = ['x1', 'y1', 'z1', 'x2', 'z2', 'c'];
export type Mode = 'AUTO' | 'MDI' | 'HOME' | 'JOG' | 'INCJOG' | 'MPG';
export type NState = 'Not Ready' | 'Ready' | 'Busy' | 'FeedHold' | 'B-Stop';
/** Fiziksel mudahaleler: kurtarma adimlari ve cevre uniteleri. */
export type ActId = FixId | 'kapakAc' | 'kapakKapa' | 'yanacek' | 'klima' | 'panoisi' | 'yagdoldur' | 'bordoldur';
/** drv: ayni anda surucu ekraninda gorunen alarm numarasi. */
export interface Alarm { code: string; text: string; t: number; fix: string; hard: boolean; drv?: string }
export interface Offset { x: number; y: number; z: number; r: number; tip: number; wx: number; wz: number }
export interface Part { id: number; stock: Stock; ok: boolean; name: string; mat: MatName }
const RAPID = 25000 / 60, ACC = 5000, HOME: Record<AxName, number> = { x1: LIM.x1[1], y1: LIM.y1[1], z1: LIM.z1[1], x2: LIM.x2[1], z2: LIM.z2[1], c: 0 };
const KC: Record<MatName, number> = { inox303: 2100, inox304: 2450, pirinc: 850 };
const near = (a: number, to: number, d: number): number => (Math.abs(to - a) <= d ? to : a + Math.sign(to - a) * d);

interface Motion { end: Partial<Record<AxName, number>>; L: number; s: number; v: number; cap: () => number; at: (u: number) => void; rapid: boolean; line: number; comp: boolean; thread?: number; live?: boolean; exact?: boolean }
export class Channel {
  readonly id: 1 | 2; tower: 1 | 2; tool = 0; off = 0; wcs = 0; css = false; s = 0; f = 0; perRev = true;
  gen: Generator<Step, unknown, void> | null = null; mo: Motion | null = null; q: (() => Motion | null)[] = []; line = -1; st: 'bos' | 'calis' | 'bekle' | 'dur' | 'bitti' = 'bos'; wait = 0; passed = 0; dwell = 0; /** Son T kodunda yuklenen ofset; asinma sonraki T'de gecerli olur. */ o: Offset | null = null; pend: (() => boolean) | null = null; g = 0;
  constructor(id: 1 | 2) { this.id = id; this.tower = id; }
}

export class Machine {
  time = 0;
  power = true; estop = false; door = 0; doorCmd = 0; key = true; cover = 0;
  alarms: Alarm[] = []; history: Alarm[] = []; notes: { t: number; s: string }[] = [];
  mode: Mode = 'AUTO'; path: 1 | 2 = 1; spSel: 'S1' | 'S2' = 'S1';
  tg = { mpgsim: false, sbk: false, optskip: false, optstop: false, apf: true, bfc: true, cont: false, catcher: false, air: false, mist: true, belt: true, chip: 0, coolant: false, light: true };
  knob = { feed: 10, spin: 5, rap: 3 };
  ax: Record<AxName, number> = { ...HOME }; vel: Record<AxName, number> = { x1: 0, y1: 0, z1: 0, x2: 0, z2: 0, c: 0 };
  homed: Record<AxName, boolean> = { x1: true, y1: true, z1: true, x2: true, z2: true, c: true }; homing = new Set<AxName>();
  jog: Partial<Record<AxName, number>> = {}; jogT: Partial<Record<AxName, number>> = {}; rapidKey = false; mpgAx: AxName = 'x1';
  sp = { cmd: 0, rpm: 0, dir: 0, ang: 0, max: 5000, load: 0, cax: false }; lv = { cmd: 0, rpm: 0, dir: 0, ang: 0, load: 0 };
  clampCmd = true; clamp = 1; press = 30; sysPress = 30; airP = 6; catcher = 0; tilt = 0; cabTemp = 27; oil = 24; coolantLvl = 78; chipFill = 0.1; lube = 82; /** Pano klimasi calisiyor. */ ac = true;
  slots: Record<number, string | null> = { ...DEFAULT_SLOTS }; wear: Record<string, number> = {}; broken: Record<string, boolean> = {};
  offsets: Offset[] = []; wcs: { x: number; y: number; z: number }[] = Array.from({ length: 6 }, () => ({ x: 0, y: 0, z: 33 })); shift = { x: 0, z: 0 };
  ch = [new Channel(1), new Channel(2)] as const;
  state: NState = 'Ready';
  /** Pr3201: G kodu tipi. */
  gtype: GType = 'C';
  prog = ''; progName = 'O1000'; subs = new Map<string, string>(); mdiText = ''; partNo = { made: 0, want: 0, total: 0 }; cyc = { t: 0, last: 0, sum: 0 }; use = { power: 0, cycle: 0, cut: 0, spindle: 0 };
  /** PLC parametreleri: bakim ekranindan degisir, hareketlere dogrudan etki eder. */
  plc = { pens: 0.35, kapi: 1.1, yakala: 0.6, jog: 2000, yagla: 30, yagsure: 18 }; lubeOn = 0; private lubeT = 0; rel: Record<AxName, number> = { x1: 0, y1: 0, z1: 0, x2: 0, z2: 0, c: 0 };
  feeder = new Feeder(); stock: Stock | null = null; z0 = -9999; private lastBar: Bar | null = null; private lastFront = 0;
  parts: Part[] = []; onPart: (p: Part) => void = () => {}; onCut: (p: Part) => void = () => {}; caught: Part | null = null;
  cut = [{ on: 0, x: 0, y: 0, z: 0 }, { on: 0, x: 0, y: 0, z: 0 }]; peak = 0;
  private hist: number[][] = []; private hp = 0; simBudget = 0; private simBack = 0;
  dynMat: MatName = 'inox303'; diag: Diag | null = null; sbkArm = false; ver = 0; private pid = 0; private loadAcc = [0, 0]; blow = 0;

  constructor() {
    this.resetOffsets(); const f = this.feeder;
    f.env = () => ({ open: this.clamp < 0.05, press: this.press, clamped: this.clamp > 0.95, toolZ: this.blockZ(), partAttached: !!this.broken.kesme, g54: this.wcs[0].z, collet: this.collet });
    f.onAlarm = d => { this.diag = d; this.dstep = 0; this.alarm(d.code, d.title, d.why, false); };
  }
  /** Butun eksenleri referansa alir (yeni is kurulumu). */
  nudgeHome(): void { for (const a of AXES) { this.ax[a] = HOME[a]; this.homed[a] = true; } }
  /** Pano ana salteri (JDS-5). Kapaninca kontrol enerjisi de kesilir; acilinca kontrol kendiliginden acilmaz. */
  main = true;
  mainSwitch(): string | null { this.main = !this.main; if (!this.main) this.setPower(false); this.ver++; return null; }
  // ---- Takim geometrisi
  station(n: number): Station | undefined { return STATIONS.find(s => s.no === n); }
  toolAt(n: number): ToolDef | null { const id = this.slots[n]; return id ? TOOL.get(id)! : null; }
  /** Ucun dugum = 0 iken konumu: x yaricap, y, z. */
  tip(n: number): { x: number; y: number; z: number } {
    const s = this.station(n)!, t = this.toolAt(n), L = t?.L ?? 0, e = reach(t);
    if (s.kind === 'torna') return { x: 0, y: s.o[1], z: 0 };
    if (s.kind === 'radyal') return { x: -(LIVE.boxFront + LIVE.nose + e.x), y: s.o[1], z: LIVE.radialX + e.z };
    if (s.kind === 'eksenel') return { x: -LIVE.axialZ, y: s.o[1], z: LIVE.boxX0 - LIVE.nose - L };
    return { x: s.o[1] + (icKater(t) ? ucOfs(t!) : 0), y: 0, z: T2_FRONT - L };
  }
  resetOffsets(): void { this.offsets = Array.from({ length: 32 }, () => ({ x: 0, y: 0, z: 0, r: 0, tip: 3, wx: 0, wz: 0 })); for (const s of STATIONS) this.touchOff(s.no); }
  /** Takim olcme: geometri ofsetini gercek uc konumundan yazar, asinmayi sifirlar. */
  touchOff(n: number): void { const t = this.toolAt(n), g = this.tip(n), o = this.offsets[n - 1]; Object.assign(o, { x: r3(-2 * g.x), y: r3(-g.y), z: r3(-g.z), r: t?.r ?? 0, tip: icKater(t) ? 2 : 3, wx: 0, wz: 0 }); }
  /** Canli yuvalardaki ER25 pensler (anma capi) ve pens aynasindaki 173E pens. */
  er: Record<number, number> = defaultEr(); collet: Shape = { kind: 'yuvarlak', d: 18 };
  /** er verilmezse sapa uyan pens kullanilir (is kurulumu). */
  mount(slot: number, id: string | null, er?: number): string | null {
    if (this.state === 'Busy' || this.sp.rpm > 5 || this.lv.rpm > 5) return 'Çevrim veya mil çalışırken takım değiştirilemez.';
    const s = this.station(slot); if (!s) return 'Yuva yok.';
    const T = id ? TOOL.get(id)! : null; let e = 0;
    if (T) { if (!T.fits.includes(s.kind)) return `${T.name}, ${s.name} yuvasına takılamaz.`; if (this.slots[slot] && this.slots[slot] !== id) return 'Yuva dolu. Önce takılı takımı çıkarın.'; }
    if (T && needsEr(T)) { const S = sapOf(T), f = (v: number): string => String(v).replace('.', ','); e = er ?? erFor(T); if (S > e) return `Sap Ø${f(S)}, ER25 Ø${e} pense girmez. Bu pens ${e - 1}–${e} mm sıkar.`; if (S <= e - 1) return `ER25 Ø${e} pens ${e - 1}–${e} mm sıkar. Ø${f(S)} sap gevşek kalır ve takım kayar.`; }
    // Butun denetimler gectikten sonra takim eski yuvasindan alinir
    if (id) for (const k of Object.keys(this.slots)) if (this.slots[+k] === id) { this.slots[+k] = null; delete this.er[+k]; }
    if (e) this.er[slot] = e; else delete this.er[slot];
    this.slots[slot] = id; if (id) { this.broken[id] = false; this.touchOff(slot); } this.ver++; return null;
  }
  /** 173E pens degisimi. */
  setCollet(c: Shape): string | null {
    if (this.state === 'Busy' || this.state === 'FeedHold' || this.sp.rpm > 5) return 'Çevrim veya mil çalışırken pens değiştirilemez.';
    if (this.feeder.bar && this.feeder.front > GATE.pens.z - 1) return 'Çubuk pensin içinde. Pensi açın, MANUAL modda ◀◀ ile çubuğu geri çekin.';
    this.collet = { kind: c.kind, d: Math.max(4, Math.min(42, Math.round(c.d * 2) / 2)) }; this.ver++; return null;
  }
  // ---- Alarm
  alarm(code: string, text: string, fix: string, hard = true, drv?: string): void {
    if (this.alarms.some(a => a.code === code)) return; const a: Alarm = { code, text, t: this.time, fix, hard, ...(drv ? { drv } : {}) }; this.alarms.unshift(a); this.history.unshift(a); if (this.history.length > 60) this.history.pop();
    if (this.state === 'Busy' || this.state === 'FeedHold') { this.state = 'FeedHold'; }
    if (hard) { this.stopAll(); this.state = 'Not Ready'; }
  }
  note(s: string): void { this.notes.unshift({ t: this.time, s }); if (this.notes.length > 20) this.notes.pop(); }
  private stopAll(): void { this.sp.cmd = 0; this.lv.cmd = 0; this.jog = {}; this.jogT = {}; this.homing.clear(); for (const c of this.ch) { c.mo = null; c.q = []; } }
  /** Kesilen cevrimin satiri ve sutunu (Monitor: Interrupt Line / Colum NO.). */
  brk: [number, number] = [0, 0]; private ln = -1;
  /** Eksen motoru yuku, %. Duran eksen degerleri panel fotografindan: Y1 25, X2 7, Z1 3, Z2 2 (dusey eksenler agirlik tasir). Hareket ve kesme payi VARSAYIM. */
  axLoad(a: AxName): number {
    if (this.estop || !this.power) return 0; const t = a[1] === '2' ? 1 : 0, cut = a !== 'c' && this.cut[t].on ? (this.sp.load + this.lv.load) * (a[0] === 'z' ? 0.35 : 0.2) : 0;
    return { x1: 0, y1: 25, z1: 3, x2: 7, z2: 2, c: 0 }[a] + Math.min(1, Math.abs(this.vel[a]) / RAPID) * 38 + cut;
  }
  reset(): void {
    if (!this.power) return; const f = this.feeder;
    this.alarms = []; for (const c of this.ch) { c.gen = null; c.mo = null; c.q = []; c.pend = null; c.st = 'bos'; c.dwell = 0; c.wait = 0; c.line = -1; }
    this.sp.cmd = 0; this.lv.cmd = 0; this.homing.clear(); this.jog = {}; this.tg.coolant = false; this.tg.air = false; this.hist = []; this.hp = 0; this.simBudget = 0;
    if (f.diag) f.clear(); this.state = this.estop ? 'Not Ready' : 'Ready'; if (this.estop) this.alarm('MLC-100', 'Acil duruş basılı', 'Butonu çevirerek serbest bırakın, sonra RESET basın.');
  }
  /** Kurtarma adimlarinin sirasi. */
  dstep = 0; boyOk = 24.8; private pressDrop = false;
  setEstop(on: boolean): void { this.estop = on; if (on) { this.alarms = this.alarms.filter(a => a.code !== 'MLC-100'); this.alarm('MLC-100', 'Acil duruş basılı', 'Butonu çevirerek serbest bırakın, sonra RESET basın.'); this.clampCmd = true; } }
  setPower(on: boolean): void {
    if (on === this.power) return; this.power = on;
    // Kesme sirasinda enerji kesilirse: APF aciksa kuleler 5 mm uzaklasir, kapaliysa parcaya dalan uc kirilir
    if (!on && this.state === 'Busy') { if (this.tg.apf) { this.ax.x1 = Math.min(LIM.x1[1], this.ax.x1 + 5); this.ax.z2 = Math.min(LIM.z2[1], this.ax.z2 + 5); this.kesinti = 2; } else { this.kesinti = 1; for (const t of [1, 2] as const) if (this.cut[t - 1].on > 0) for (const n of this.aligned(t)) this.broken[this.slots[n]!] = true; } }
    if (!on) { this.stopAll(); this.state = 'Not Ready'; for (const a of AXES) this.homed[a] = false; this.alarms = []; for (const c of this.ch) { c.gen = null; c.st = 'bos'; } this.tg.coolant = false; this.tg.chip = 0; } else { this.state = this.estop ? 'Not Ready' : 'Ready'; if (this.estop) this.setEstop(true);
      if (this.kesinti === 2) this.alarm('OP-072', 'Enerji kesintisinde takım geri çekildi (APF)', 'Beslemeyi kontrol edin. RESET basın, eksenleri HOME ile referansa gönderin, yarım kalan parçayı ayırın.', false);
      else if (this.kesinti) this.alarm('OP-023', 'İşleme sırasında enerji kesildi', 'RESET basın, uçları kontrol edin, eksenleri HOME ile referansa gönderin.', false); this.kesinti = 0; }
  }
  /** Cevrimde enerji kesildi: 1 APF kapali, 2 APF acik. */
  private kesinti: 0 | 1 | 2 = 0;

  get feedOv(): number { return FEED_POS[this.knob.feed].v / 100; }
  get spinOv(): number { return SPIN_POS[this.knob.spin].v / 100; }
  get rapOv(): number { return RAP_POS[this.knob.rap].r / 100; }
  get step(): number { return RAP_POS[this.knob.rap].v / 1000; }
  private ax4(k: 'x' | 'y' | 'z' | 'c'): AxName | null { return k === 'c' ? 'c' : this.path === 1 ? (`${k}1` as AxName) : k === 'y' ? null : (`${k}2` as AxName); }

  // ---- Pano
  press_(id: string, on: boolean): string | null {
    if (id === 'pon') { if (on && !this.main) return 'Ana şalter O-OFF konumunda. Önce elektrik panosundaki ana şalteri I-ON konumuna çevirin.'; if (on) this.setPower(true); return null; }
    if (id === 'poff') { if (on) this.setPower(false); return null; }
    if (id === 'estop') { if (on) this.setEstop(!this.estop); return null; }
    if (!this.power) return 'Kontrol kapalı. Önce I · KONTROL AÇ butonuna basın.';
    const J: Record<string, ['x' | 'y' | 'z' | 'c', number]> = { jxp: ['x', 1], jxm: ['x', -1], jyp: ['y', 1], jym: ['y', -1], jzp: ['z', 1], jzm: ['z', -1], jcp: ['c', 1], jcm: ['c', -1] };
    if (J[id]) {
      const [k, d] = J[id], a = this.ax4(k); if (!a) return on ? 'Kule 2 üzerinde Y ekseni yok.' : null;
      if (!on) { delete this.jog[a]; return null; }
      if (this.state !== 'Ready') return this.state === 'Busy' ? 'Çevrim sürerken elle hareket yapılmaz.' : 'Kontrol hazır değil. Alarmı giderip RESET basın.';
      if (a === 'c' && !this.sp.cax && this.mode !== 'HOME') return 'C ekseni için önce SP.M19 ile mili konumlayın.';
      if (this.mode === 'HOME') { this.homing.add(a); return null; }
      if (this.mode === 'JOG') { this.jog[a] = d; return null; }
      if (this.mode === 'INCJOG') { this.nudge(a, d); return null; }
      if (this.mode === 'MPG') { this.mpgAx = a; return null; }
      return 'Elle hareket için JOG, INC JOG veya MPG modunu seçin.';
    }
    if (id === 'rapid') { this.rapidKey = on; return null; }
    if (id === 'chipccw') { this.tg.chip = on ? -1 : 0; return null; }
    if (id === 'thin' || id === 'thout') return this.towerJog(id === 'thin' ? -1 : 1, on);
    if (!on) return null;
    const M: Record<string, Mode> = { auto: 'AUTO', mdi: 'MDI', home: 'HOME', jog: 'JOG', incjog: 'INCJOG', mpg: 'MPG' };
    if (M[id]) { if (this.state === 'Busy' || this.state === 'FeedHold') return 'Çevrim bitmeden mod değişmez.'; this.mode = M[id]; this.jog = {}; if (this.state === 'B-Stop' && M[id] !== 'AUTO') { /* blok duruş korunur */ } return null; }
    const manual = this.mode !== 'AUTO' && this.mode !== 'MDI';
    switch (id) {
      case 'mpgsim': case 'sbk': case 'optskip': case 'optstop': case 'apf': case 'cont': this.tg[id] = !this.tg[id]; return null;
      case 'bfc': this.tg.bfc = !this.tg.bfc; this.feeder.bfc = this.tg.bfc; return null;
      case 'spcw': case 'spccw': { if (!manual) return 'Mili elle döndürmek için JOG, INC JOG veya MPG moduna geçin.'; if (this.state === 'Not Ready') return 'Kontrol hazır değil.'; const d = id === 'spcw' ? 1 : -1, s = this.spSel === 'S1' ? this.sp : this.lv; if (this.spSel === 'S1' && this.clamp < 0.95) return 'Pens açıkken fener mili dönmez.'; if (this.spSel === 'S1' && this.door > 0.02) return 'Kapı açıkken fener mili dönmez.'; s.dir = d; s.cmd = s.cmd || 800; if (this.spSel === 'S1') this.sp.cax = false; return null; }
      case 'spstop': if (this.state === 'Busy') return 'Çevrim sürerken mil elle durdurulmaz. Feed Hold kullanın.'; (this.spSel === 'S1' ? this.sp : this.lv).cmd = 0; return null;
      case 'spm19': if (this.state === 'Busy') return 'Çevrim sürüyor.'; if (this.sp.cax) { this.sp.cax = false; return null; } this.sp.cmd = 0; this.sp.cax = true; return null;
      case 'f1': this.spSel = this.spSel === 'S1' ? 'S2' : 'S1'; return null;
      case 'f2': if (this.state === 'Busy') return 'Yakalayıcı çevrimde program tarafından yönetilir (M33/M34).'; this.tg.catcher = !this.tg.catcher; return null;
      case 'f3': this.tg.air = !this.tg.air; return null; case 'f4': this.tg.mist = !this.tg.mist; return null; case 'f5': this.tg.belt = !this.tg.belt; return null;
      case 'coolant': this.tg.coolant = !this.tg.coolant; return null; case 'light': this.tg.light = !this.tg.light; return null; case 'chipcw': this.tg.chip = this.tg.chip === 1 ? 0 : 1; return null;
      case 'selA': this.path = 1; return null; case 'selB': this.path = 2; return null;
      case 'clamp': if (this.state === 'Busy') return 'Çevrim sürerken pens elle açılmaz.'; if (this.sp.rpm > 5) return 'Mil dönerken pens açılamaz.'; this.clampCmd = !this.clampCmd; return null;
      case 'magcw': { if (!manual) return 'Takım seçmek için JOG moduna geçin.'; if (this.state !== 'Ready') return 'Kontrol hazır değil.'; const c = this.ch[this.path - 1], L = STATIONS.filter(s => s.tower === this.path), i = L.findIndex(s => s.no === c.tool); c.tower = this.path; this.toolMacro(c, L[(i + 1) % L.length].no, false); c.st = 'calis'; this.manMacro = c; return null; }
      case 'thinc': { if (!manual) return 'JOG moduna geçin.'; if (this.state !== 'Ready') return 'Kontrol hazır değil.'; this.nudge(this.path === 1 ? 'x1' : 'z2', -1); return null; }
      case 'start': return this.start();
      case 'hold': if (this.state === 'Busy') this.state = 'FeedHold'; return null;
      case 'reset': this.reset(); return null;
    }
    return null;
  }
  manMacro: Channel | null = null;
  private towerJog(d: number, on: boolean): string | null {
    // Kule 2 delik takimi tasir: guvenli yon +Z, Kule 1'de +X
    const a: AxName = this.path === 1 ? 'x1' : 'z2'; if (!on) { if (d < 0) delete this.jogT[a]; return null; } // OUT bir basista guvenli konuma kadar surer; IN basili tutulur
    if (this.state === 'Busy') return 'Çevrim sürerken kule elle çekilmez.'; if (!this.power || this.estop) return 'Kontrol hazır değil.';
    this.jogT[a] = d; return null;
  }
  private nudge(a: AxName, d: number, n = 1): void { const s = this.step * n * d * (a[0] === 'x' ? 0.5 : a === 'c' ? 10 : 1); this.goAx(a, this.ax[a] + s); }
  private goAx(a: AxName, v: number): void { if (a !== 'c') { const [lo, hi] = LIM[a]; if (v < lo - 1e-9 || v > hi + 1e-9) { const art = v > hi; this.alarm(art ? 'MOT-017' : 'MOT-018', `${a.toUpperCase()} ${art ? 'artı' : 'eksi'} yazılım stroku aşıldı`, `RESET basın ve ekseni ${art ? 'eksi' : 'artı'} yönde uzaklaştırın.`, false); v = Math.max(lo, Math.min(hi, v)); } } this.ax[a] = v; }
  wheel(n: number): string | null {
    if (!this.power) return 'Kontrol kapalı.';
    if (this.mode === 'AUTO' && this.tg.mpgsim && this.state === 'Busy') { if (n > 0) this.simBudget += n * 0.02; else this.simBack += -n * 5; return null; }
    if (this.mode !== 'MPG') return 'El çarkı için MPG modunu seçin.';
    if (this.state !== 'Ready') return 'Kontrol hazır değil.';
    if (this.mpgAx === 'c' && !this.sp.cax) return 'C ekseni için önce SP.M19 ile mili konumlayın.';
    this.nudge(this.mpgAx, Math.sign(n), Math.abs(n)); return null;
  }
  setDoor(open: boolean): string | null {
    if (open && this.state === 'Busy') { this.doorCmd = 1; this.state = 'FeedHold'; this.alarm('MLC-101', 'Çevrim sürerken kapı açıldı', 'Kapıyı kapatın, RESET basın ve programı güvenli satırdan başlatın.', false); this.sp.cmd = 0; return null; }
    if (open && this.sp.rpm > 5) return 'Mil dururken kapı kilidi açılır.'; this.doorCmd = open ? 1 : 0; return null;
  }

  // ---- Cevrim
  start(): string | null {
    if (this.state === 'FeedHold') { if (this.alarms.length) return 'Önce alarmı giderin ve RESET basın.'; if (this.door > 0.02) return 'Kapı açık.'; this.state = 'Busy'; return null; }
    if (this.state === 'B-Stop') { if (this.door > 0.02) return 'Kapı açık.'; this.state = 'Busy'; for (const c of this.ch) if (c.st === 'dur') c.st = 'calis'; return null; }
    if (this.state !== 'Ready') return this.state === 'Busy' ? 'Çevrim zaten sürüyor.' : 'Kontrol hazır değil. Alarmı giderip RESET basın.';
    if (this.mode !== 'AUTO' && this.mode !== 'MDI') return 'Cycle Start için AUTO veya MDI modunu seçin.';
    if (this.doorCmd || this.door > 0.02) return 'Kapı açık. Kapatın, sonra Cycle Start basın.';
    if (this.feeder.phys.out || this.feeder.phys.slide > 0) return 'Besleyici yana çekili. Yerine itip ray kilidini kapatın.';
    const nh = AXES.filter(a => !this.homed[a]); if (nh.length) return `Referans alınmamış eksen var: ${nh.map(a => a.toUpperCase()).join(', ')}. HOME modunda referansa gönderin.`;
    const text = this.mode === 'MDI' ? this.mdiText : this.prog; if (!text.trim()) return this.mode === 'MDI' ? 'MDI satırı boş.' : 'Program boş.';
    this.run(text); return null;
  }
  run(text: string, from = 0): void {
    const nd = dotless(text)[0]; if (nd) this.note(`Satır ${nd.line + 1}: ${nd.w} noktasız, 0,001 mm birimiyle okunur.`);
    const L = text.split('\n'), all = L.map((_, i) => i), ps = this.mode !== 'MDI' ? splitPaths(text) : this.path === 2 ? [[], all] : [all, []];
    ps.forEach((idx, k) => { const c = this.ch[k]; c.mo = null; c.q = []; c.pend = null; c.dwell = 0; c.wait = 0; c.css = false; c.line = -1; if (this.mode !== 'MDI') { c.tool = 0; c.tower = (k + 1) as 1 | 2; } c.st = idx.length ? 'calis' : 'bos'; c.gen = idx.length ? interpret(L, idx, { type: this.gtype, optSkip: () => this.tg.optskip, pos: () => this.work(c), sub: o => this.subs.get(`O${o}`) ?? this.subs.get(`O${String(o).padStart(4, '0')}`) ?? null }, 0, undefined, Math.max(0, idx.findIndex(i => i >= from))) : null; });
    this.state = 'Busy'; this.diag = null; this.cyc.t = 0; this.hist = []; this.hp = 0; this.simBudget = 0;
  }
  get dual(): boolean { return this.ch.every(c => c.st !== 'bos'); }
  offOf(c: Channel): Offset { return !c.off ? ZERO : (this.state === 'Busy' || this.state === 'FeedHold' || this.state === 'B-Stop') && c.o ? c.o : this.offsets[c.off - 1]; }
  /** Is koordinati (X cap). */
  work(c: Channel): P {
    const o = this.offOf(c), w = this.wcs[c.wcs], a = this.ax, t1 = c.tower === 1;
    return { x: 2 * (t1 ? a.x1 : a.x2) - o.x - o.wx - w.x - this.shift.x, y: t1 ? a.y1 - o.y - w.y : 0, z: (t1 ? a.z1 : a.z2) - o.z - o.wz - w.z - this.shift.z, c: a.c };
  }
  private node(c: Channel, p: Partial<P>): Partial<Record<AxName, number>> {
    const o = this.offOf(c), w = this.wcs[c.wcs], r: Partial<Record<AxName, number>> = {}, t1 = c.tower === 1;
    if (p.x !== undefined) r[t1 ? 'x1' : 'x2'] = (p.x + o.x + o.wx + w.x + this.shift.x) / 2;
    if (p.z !== undefined) r[t1 ? 'z1' : 'z2'] = p.z + o.z + o.wz + w.z + this.shift.z;
    if (p.y !== undefined && t1) r.y1 = p.y + o.y + w.y; if (p.c !== undefined) r.c = p.c;
    return r;
  }
  private motion(to: Partial<Record<AxName, number>>, x: Partial<Motion> & { rapid: boolean; line: number }): Motion | null {
    const K = (Object.keys(to) as AxName[]).filter(k => Math.abs(to[k]! - this.ax[k]) > 1e-6); if (!K.length) return null;
    for (const k of K) if (k !== 'c') { const [lo, hi] = LIM[k]; if (to[k]! < lo - 1e-6 || to[k]! > hi + 1e-6) throw new GErr(x.line, 'COR-040', `${k.toUpperCase()} strok dışı: ${to[k]!.toFixed(3)} mm (sınır ${lo}…${hi})`); }
    const fr = K.map(k => this.ax[k]), d = K.map((k, i) => to[k]! - fr[i]); let L = 0;
    if (x.rapid) L = Math.max(...d.map((v, i) => Math.abs(v) / (K[i] === 'c' ? 4 : 1))); else { let s = 0; d.forEach((v, i) => { s += (K[i] === 'c' ? (v * Math.PI / 180) * Math.max(1, Math.abs(this.ax.x1 + this.offsets[0].x)) * 0.5 : v) ** 2; }); L = Math.sqrt(s); }
    return { end: to, s: 0, v: 0, L: Math.max(L, 1e-6), cap: () => (this.rapOv ? RAPID * this.rapOv : 400 / 60), at: u => K.forEach((k, i) => { this.ax[k] = u >= 1 ? to[k]! : fr[i] + d[i] * u; }), comp: false, ...x };
  }
  private toolMacro(c: Channel, n: number, auto = true): void {
    const s = this.station(n)!, line = c.line, go = (to: Partial<Record<AxName, number>>): void => { c.q.push(() => this.motion(to, { rapid: true, line })); };
    if (auto && !this.dual) { if (s.tower === 2) { go({ x1: LIM.x1[1] }); go({ z1: LIM.z1[1], y1: LIM.y1[1] }); } else { go({ z2: LIM.z2[1] }); go({ x2: LIM.x2[1] }); } }
    if (s.tower === 1) { go({ x1: LIM.x1[1] }); go({ y1: -s.o[1] }); } else { go({ z2: LIM.z2[1] }); go({ x2: -s.o[2] }); }
    c.tower = s.tower; c.tool = n;
  }

  private next(c: Channel): void {
    let guard = 0;
    while (c.st === 'calis' && !c.mo && !c.q.length && !c.pend && c.dwell <= 0 && guard++ < 200) {
      const r = c.gen!.next(); if (r.done) { c.st = 'bitti'; return; } const s = r.value;
      switch (s.k) {
        case 'line': { const first = c.line < 0; c.line = s.line; if (this.tg.sbk && !first) { c.st = 'dur'; } break; }
        case 'move': this.setMove(c, s); break;
        case 'dwell': c.dwell = s.t; break;
        case 'wcs': c.wcs = s.i; break;
        case 'smax': this.sp.max = Math.min(5000, s.v); break;
        case 's': { c.s = s.v; c.css = s.css; if (!s.css) { if (this.lastSp === 'S2') { if (this.lv.cmd) this.lv.cmd = Math.min(5000, s.v); } else if (this.sp.cmd) this.sp.cmd = Math.min(5000, s.v); } break; }
        case 'tool': { if (!s.t) { c.off = 0; break; } const st = this.station(s.t); if (!st) throw new GErr(s.line, 'COR-125', `T${s.t} yuvası yok (1–18)`); if ((this.dual || c.id === 2) && st.tower !== c.id) throw new GErr(s.line, 'MLC-107', `T${s.t}, $${c.id} kanalının kulesinde değil`); if (!this.slots[s.t]) throw new GErr(s.line, 'MLC-105', `T${s.t} yuvasında takım yok`); this.toolMacro(c, s.t); c.off = s.o || s.t; c.o = { ...this.offsets[c.off - 1] }; break; }
        case 'home': { const t = c.tower, line = s.line; if (s.ax.includes('X')) c.q.push(() => this.motion({ [`x${t}`]: HOME[`x${t}` as AxName] }, { rapid: true, line })); if (s.ax.includes('Z')) c.q.push(() => this.motion({ [`z${t}`]: HOME[`z${t}` as AxName] }, { rapid: true, line })); if (s.ax.includes('Y') && t === 1) c.q.push(() => this.motion({ y1: HOME.y1 }, { rapid: true, line })); return this.pump(c); }
        case 'stop': if (!s.opt || this.tg.optstop) c.st = 'dur'; break;
        case 'm': this.mcode(c, s.c, s.p, s.line); break;
        case 'sync': this.sync(c, s.p, s.line); break;
        case 'end': c.st = 'bitti'; return;
      }
      if (s.k === 'tool') { this.pump(c); return; }
    }
  }
  /** G04.1 P: iki kanal ayni P sirasinda bulusunca birlikte devam eder. */
  private sync(c: Channel, p: number, line: number): void {
    const o = this.ch[c.id === 1 ? 1 : 0], bad = (s: string): never => { throw new GErr(line, 'COR-137', s); }; if (!this.dual) bad('G04.1 için ikinci kanal ($2) yok');
    c.wait = p; c.passed = 0;
    c.pend = () => {
      if (c.passed !== p) { if (o.wait === p) o.passed = p; else if (o.wait) bad(`$${c.id} G04.1 P${p}, $${o.id} G04.1 P${o.wait} bekliyor: sıra uyuşmuyor`); else if (o.st === 'bitti') bad(`$${o.id} bitti, G04.1 P${p} karşılıksız kaldı`); else return false; }
      c.wait = c.passed = 0; return true;
    };
  }
  private lastSp: 'S1' | 'S2' = 'S1';
  private pump(c: Channel): void { while (!c.mo && c.q.length) c.mo = c.q.shift()!(); }
  private setMove(c: Channel, s: Extract<Step, { k: 'move' }>): void {
    const to = this.node(c, s.to); if (to.c !== undefined && !this.sp.cax) throw new GErr(s.line, 'MLC-109', 'C ekseni bağlı değil. Önce M19 verin');
    const fcap = (): number => {
      if (s.sync) { const rp = s.live && !(this.sp.rpm > 1) ? this.lv.rpm : this.sp.rpm; return (s.sync * rp) / 60; }
      const rpm = c.tower === 1 && this.station(c.tool)?.kind !== 'torna' && this.lv.rpm > 1 ? this.lv.rpm : this.sp.rpm;
      return ((s.perRev ? s.f * rpm : s.f) / 60) * this.feedOv;
    };
    c.g = s.rapid ? 0 : s.arc ? (s.cw ? 2 : 3) : s.thread ? 33 : 1; c.f = s.sync ?? s.f; c.perRev = s.perRev;
    if (s.arc) {
      const A = s.arc, t = c.tower, xk = `x${t}` as AxName, zk = `z${t}` as AxName, L = Math.abs(A.a1 - A.a0) * A.r, end = to;
      for (const k of [xk, zk]) if (end[k] !== undefined && k !== 'c') { const [lo, hi] = LIM[k as Exclude<AxName, 'c'>]; if (end[k]! < lo || end[k]! > hi) throw new GErr(s.line, 'COR-040', `${k.toUpperCase()} strok dışı`); }
      c.mo = { end: to, L, s: 0, v: 0, rapid: false, line: s.line, comp: s.comp, cap: fcap, at: u => { const a = A.a0 + (A.a1 - A.a0) * u, n = this.node(c, { x: 2 * (A.cx + A.r * Math.cos(a)), z: A.cz + A.r * Math.sin(a) }); this.ax[xk] = n[xk]!; this.ax[zk] = n[zk]!; } };
      return;
    }
    const m = this.motion(to, { rapid: s.rapid, line: s.line, comp: s.comp, thread: s.thread ? s.sync : undefined, live: s.live }); if (!m) return;
    if (!s.rapid) m.cap = fcap; c.mo = m;
    if (s.thread) { const S = this.sp, z = c.tower === 1 ? 'z1' : 'z2', a = this.ax[z]; const at = m.at; m.at = u => { at(u); if (u >= 1 && S.rpm > 1) this.threadCut(c, a, this.ax[z], s.sync!); }; }
  }
  private mcode(c: Channel, m: number, p: number | undefined, line: number): void {
    const S = this.sp, L = this.lv, wait = (f: () => boolean): void => { c.pend = f; };
    switch (m) {
      case 3: case 4: if (this.clamp < 0.95 && !this.clampCmd) throw new GErr(line, 'MLC-055', 'Pens sıkılı değil, fener mili döndürülemez'); S.cax = false; S.dir = m === 3 ? 1 : -1; this.lastSp = 'S1'; S.cmd = c.css ? S.cmd || 500 : Math.min(5000, c.s || 500); wait(() => c.css || S.rpm >= S.cmd * this.spinOv * 0.95 - 5); break;
      case 5: S.cmd = 0; wait(() => S.rpm < 3); break;
      case 63: case 64: L.dir = m === 63 ? 1 : -1; this.lastSp = 'S2'; c.css = false; L.cmd = Math.min(5000, c.s || 500); wait(() => L.rpm >= L.cmd * this.spinOv * 0.95 - 5); break;
      case 65: L.cmd = 0; wait(() => L.rpm < 3); break;
      case 7: this.tg.air = true; break; case 8: this.tg.coolant = true; break; case 9: this.tg.coolant = this.tg.air = false; break;
      // Pens kapandiktan sonra silindir stroku denetlenir: cubuk pense gore inceyse strok sona dayanir
      case 10: this.clampCmd = true; wait(() => { if (this.clamp <= 0.98) return false; const b = this.feeder.bar; if (b && !this.feeder.diag && colletBad(b.shape, this.collet) === 'gevsek') this.feeder.fault('pensolcu'); return !this.feeder.diag; }); break;
      case 11: if (S.rpm > 250) throw new GErr(line, 'MLC-108', 'Mil dönerken pens açılamaz (M05 eksik)'); this.clampCmd = false; wait(() => this.clamp < 0.02 || this.press < 18 && this.clamp < 0.7); break;
      case 19: S.cmd = 0; S.cax = true; wait(() => S.rpm < 1 && Math.abs(this.ax.c - 0) < 1e-3); break; case 20: S.cax = false; break;
      case 33: this.tg.catcher = true; wait(() => this.catcher > 0.98); break; case 34: this.tg.catcher = false; wait(() => this.catcher < 0.02); break;
      case 60: this.barFeed(c, line); break;
      case 80: this.tg.chip = 1; break; case 81: this.tg.chip = 0; break;
      case 903: { const s = L.rpm > 1 ? L : S; const d = s.dir, cmd = s.cmd; s.cmd = 0.001; wait(() => { if (s.rpm < 5) { s.dir = -d; s.cmd = cmd; } return s.dir === -d && s.rpm >= cmd * this.spinOv * 0.9; }); break; }
      case 904: { const s = L.rpm > 1 ? L : S; s.dir = -s.dir; break; }
      default: this.note(`M${m} bu makinede tanımsız, atlandı.`);
    }
    void p;
  }
  private barFeed(c: Channel, line: number): void {
    const f = this.feeder; if (!this.tg.bfc) { this.note('BFC kapalı: çubuk sürme atlandı.'); return; }
    if (!f.auto) throw new GErr(line, 'MLC-110', 'Besleyici AUTO modda değil. Robust kumandasında yeşil tuşa basın');
    let ph = 0; const w = this.wcs[c.wcs].z;
    c.pend = () => {
      if (f.diag) return false;
      if (ph === 0) { if (f.bar && f.fed) { this.note('Çubuk zaten sürülü.'); return true; } if (f.bar && !f.eob) { f.feed(f.base === null ? w + 0.3 : null); ph = 2; } else { if (f.bar) { this.dropRemnant(); } if (!f.mag.length) { f.fault('bitti'); return false; } if (f.st !== 'yukleniyor') f.load(); ph = 1; } }
      else if (ph === 1) { if (f.st === 'hazir') { f.feed(w + 0.3); ph = 2; } }
      else if (f.st === 'takip') return true;
      return false;
    };
  }
  private dropRemnant(): void { const f = this.feeder; f.clearBar(); this.stock = null; this.note('Artık çubuk çıkarıldı.'); }

  // ---- Zaman adimi
  tick(dt: number): void {
    this.time += dt; const S = this.sp, L = this.lv, live = this.power && !this.estop;
    this.door = near(this.door, this.doorCmd, dt / this.plc.kapi);
    if (live) { this.use.power += dt; if (this.state === 'Busy') { this.use.cycle += dt; this.cyc.sum += dt; } if (S.rpm > 5) this.use.spindle += dt; this.lubeT += dt; if (this.lubeT > this.plc.yagla * 60) this.lubeT = 0; this.lubeOn = this.lubeT < this.plc.yagsure ? 1 : 0; if (this.lubeOn) this.lube = Math.max(0, this.lube - dt * 0.1); } this.cover = near(this.cover, this.coverCmd, dt * 4);
    // Hidrolik ve pens
    const pt = live ? this.setPress : this.press; this.press += (pt - this.press) * Math.min(1, dt * 3); this.sysPress += ((live ? this.setSys : 0) - this.sysPress) * Math.min(1, dt * 1.2);
    const cl = this.clampCmd ? 1 : this.press < 18 ? 0.55 : 0; this.clamp = near(this.clamp, cl, dt / this.plc.pens); this.pensOk = this.clamp;
    // Miller
    const c0 = this.ch.find(c => c.css && c.st === 'calis'); if (c0 && S.cmd && !S.cax) { const d = Math.max(0.5, Math.abs(this.work(c0).x)); S.cmd = Math.min(S.max, (1000 * c0.s) / (Math.PI * d)); }
    const hold = !live || S.cax; S.rpm = near(S.rpm, hold ? 0 : S.cmd * this.spinOv, dt * (S.cmd > S.rpm ? 1900 : 2600)); L.rpm = near(L.rpm, live ? L.cmd * this.spinOv : 0, dt * 4500);
    if (S.cax && S.rpm < 1) { const a = ((S.ang * 180) / Math.PI) % 360; if (!this.cSync) { this.ax.c = a > 180 ? a - 360 : a; this.cSync = true; this.cHome = true; } if (this.cHome) { this.ax.c = near(this.ax.c, 0, dt * 360); if (this.ax.c === 0) this.cHome = false; } S.ang = (this.ax.c * Math.PI) / 180; } else { this.cSync = false; S.ang = (S.ang + (S.dir * S.rpm * Math.PI * 2 * dt) / 60) % (Math.PI * 200); }
    L.ang = (L.ang + (L.dir * L.rpm * Math.PI * 2 * dt) / 60) % (Math.PI * 200);
    // Yardimcilar
    this.catcher = near(this.catcher, this.tg.catcher && live ? 1 : 0, dt / this.plc.yakala); this.tilt = near(this.tilt, this.caught && this.catcher < 0.02 ? 1 : 0, dt / 0.5);
    if (this.caught && this.tilt > 0.99) { const p = this.caught; this.caught = null; this.parts.push(p); if (this.parts.length > 24) this.parts.shift(); this.onPart(p); }
    // Pano: klima calisirken 29-34 C, dururken surucu isisiyla 50 C uzerine cikar (sureler simulator varsayimidir)
    { const T = !this.power ? 23 : this.ac ? (S.rpm > 100 ? 34 : 29) : S.rpm > 100 ? 66 : 58; this.cabTemp += (T - this.cabTemp) * dt * (!this.ac ? 0.006 : this.cabTemp > 36 ? 0.02 : 0.004); }
    if (this.tg.coolant && live) this.coolantLvl = Math.max(0, this.coolantLvl - dt * 5e-4); this.oil += ((S.rpm > 100 ? 27 : 23) - this.oil) * dt * 0.01;
    // Besleyici ve stok esitleme
    const f = this.feeder; f.tick(live ? dt : 0);
    if (f.bar !== this.lastBar) { this.lastBar = f.bar; this.stock = f.bar ? new Stock(f.bar.shape, Math.min(230, f.bar.len)) : null; this.z0 = f.front; this.lastFront = f.front; if (f.bar) this.dynMat = f.bar.mat; }
    else if (f.front !== this.lastFront) { this.z0 += f.front - this.lastFront; this.lastFront = f.front; }
    if (this.diag) while (this.dstep < this.diag.steps.length && this.stepDone(this.diag.steps[this.dstep].id)) this.dstep++;
    for (const k of AXES) this.vel[k] = -this.ax[k];
    if (this.state === 'Busy') this.ln = Math.max(this.ch[0].line, this.dual ? -1 : this.ch[1].line); else if (this.ln >= 0) { this.brk = [this.ln + 1, ((this.mode === 'MDI' ? this.mdiText : this.prog).split('\n')[this.ln] ?? '').length]; this.ln = -1; }
    this.cut[0].on = this.cut[1].on = 0; this.loadAcc = [0, 0];
    // Elle hareket
    if (this.power && !this.estop) {
      const jv = this.rapidKey ? RAPID * Math.max(0.05, this.rapOv) : (this.plc.jog / 60) * this.feedOv;
      if (this.state === 'Ready') for (const a of Object.keys(this.jog) as AxName[]) this.goAx(a, this.ax[a] + this.jog[a]! * (a === 'c' ? jv * 3 : jv) * dt);
      for (const a of Object.keys(this.jogT) as AxName[]) { const [lo, hi] = LIM[a as 'x1']; this.ax[a] = Math.max(Math.max(lo, a === 'x1' ? 30 : 60), Math.min(hi, this.ax[a] + this.jogT[a]! * RAPID * 0.35 * dt)); if (this.jogT[a]! > 0 && this.ax[a] >= hi) delete this.jogT[a]; }
      for (const a of [...this.homing]) { const h = HOME[a]; this.ax[a] = near(this.ax[a], h, (a === 'c' ? 180 : RAPID * 0.4) * dt); if (this.ax[a] === h) { this.homing.delete(a); this.homed[a] = true; } }
    }
    // Program
    try {
      if (this.manMacro) { const c = this.manMacro; if (!c.mo) this.pump(c); if (c.mo) this.step_(c, dt); else { c.st = 'bos'; c.off = c.tool; this.manMacro = null; } }
      else if (this.state === 'Busy') {
        this.cyc.t += dt; let d = dt; const sim = this.tg.mpgsim && this.mode === 'AUTO';
        if (sim) { if (this.simBack > 0 && this.hist.length) { this.simBack--; this.hp = Math.min(this.hist.length, this.hp + 1); this.replay(); d = 0; } else if (this.simBudget > 0) { this.simBudget -= dt; if (this.hp > 0) { this.hp--; this.replay(); d = 0; } } else d = 0; }
        if (d > 0) { for (const c of this.ch) this.runCh(c, d); if (sim) { this.hist.unshift(AXES.map(a => this.ax[a])); if (this.hist.length > 4000) this.hist.pop(); } }
        const act = this.ch.filter(c => c.st !== 'bos');
        if (act.every(c => c.st === 'bitti')) this.finish(); else if (act.some(c => c.st === 'dur') && act.every(c => c.st === 'dur' || c.st === 'bitti' || c.wait)) this.state = 'B-Stop';
      }
    } catch (e) { if (e instanceof GErr) this.alarm(e.code, `Satır ${e.line + 1}: ${e.message}`, 'Programı düzeltin, RESET basın.'); else throw e; }
    this.vol = 0;
    for (const t of [1, 2] as const) this.cutTower(t, dt);
    this.crash();
    for (const k of AXES) this.vel[k] = dt > 0 ? (this.vel[k] + this.ax[k]) / dt : 0;
    const kw = this.loadAcc[0] / 1000; S.load += ((S.rpm / 5000) * 9 + (kw / 7.5) * 100 - S.load) * Math.min(1, dt * 8); L.load += ((L.rpm / 5000) * 7 + (this.loadAcc[1] / 2400) * 100 - L.load) * Math.min(1, dt * 8);
    if (S.load > 165) { this.alarm('SPD-009', `Fener mili sürücü alarmı: aşırı yük %${Math.round(S.load)}`, 'Pasoyu veya ilerlemeyi düşürün, uç durumunu kontrol edin. Sürücü soğuyunca RESET basın.', true, 'AL-202'); S.load = 90; }
    this.chipFill = Math.min(1, this.chipFill + this.vol * 1.2e-7); if (this.tg.chip === 1) this.chipFill = Math.max(0.05, this.chipFill - dt * 2e-4);
    if (this.airP < 4 && live) this.alarm('MLC-052', 'Hava basıncı düşük', 'Hava hattını ve regülatörü kontrol edin.', false);
    if (live) {
      if (this.cabTemp > 50) this.alarm('MLC-131', `Pano sıcaklığı yüksek: ${Math.round(this.cabTemp)} °C`, 'Klimayı ve filtresini kontrol edin. Pano 45 °C altına inince RESET basın.', false);
      // Surucu sogutucusu pano havasini kullanir: 62 C siniri simulator varsayimidir
      if (this.cabTemp > 62) this.alarm('MOT-009', `Servo sürücü: IGBT aşırı ısındı (pano ${Math.round(this.cabTemp)} °C)`, 'Klimayı çalıştırın, sürücü fanlarını temizleyin. Pano 45 °C altına inince RESET basın.', true, 'AL-100');
      if (this.lube < 10) this.alarm('MLC-053', 'Kızak yağı azaldı', 'Merkezi yağlama haznesini doldurun, sonra RESET basın.', false);
      if (this.coolantLvl < 15) this.alarm('MLC-054', 'Bor yağı seviyesi düşük', 'Soğutma tankını doldurun, sonra RESET basın.', false);
    }
  }
  vol = 0; private cSync = false; private cHome = false; setPress = 30; setSys = 30; pensOk = 1; coverCmd = 0;
  private replay(): void { const h = this.hist[Math.min(this.hp, this.hist.length - 1)]; if (h) AXES.forEach((a, i) => { this.ax[a] = h[i]; }); }
  private runCh(c: Channel, dt: number): void {
    if (c.st !== 'calis' && !(c.st === 'dur' && c.mo)) return;
    if (c.dwell > 0) { c.dwell -= dt; if (c.dwell > 0) return; }
    if (c.pend) { if (!c.pend()) return; c.pend = null; }
    if (!c.mo) this.pump(c); if (!c.mo && c.st === 'calis') this.next(c);
    if (c.mo) this.step_(c, dt);
  }
  private step_(c: Channel, dt: number): void {
    const m = c.mo!, cap = m.cap(), left = m.L - m.s, a = ACC * (m.rapid ? 1 : 0.5); m.v = Math.min(m.v + a * dt, cap, Math.sqrt(2 * a * left) + 1.5); const p = Math.min(left, m.v * dt); m.s += p;
    this.mv[c.tower - 1] = { rapid: m.rapid, comp: m.comp, d: p, live: !!m.live };
    if (m.L - m.s < 1e-6) { m.at(1); c.mo = null; this.pump(c); } else m.at(m.s / m.L);
  }
  private mv: { rapid: boolean; comp: boolean; d: number; live: boolean }[] = [{ rapid: false, comp: false, d: 0, live: false }, { rapid: false, comp: false, d: 0, live: false }];
  private finish(): void {
    this.ln = -1; this.cyc.last = this.cyc.t; if (this.mode === 'AUTO' && this.feeder.fed) { this.feeder.fed = false; this.feeder.base = this.feeder.front; } const c = this.partNo.want && this.partNo.made >= this.partNo.want;
    if (this.mode === 'AUTO' && this.tg.cont && !c) { this.run(this.prog); return; }
    this.state = this.mode === 'AUTO' && c ? 'B-Stop' : 'Ready'; for (const k of this.ch) { k.st = 'bos'; k.gen = null; } if (c) { this.note('Hedef parça adedine ulaşıldı.'); this.state = 'Ready'; }
  }

  // ---- Kesme
  private crashAlarm(msg: string, tool: string | null): void {
    if (tool) this.broken[tool] = true; const long = this.stock && this.z0 - this.stock.front() > this.wcs[0].z + 3;
    if (long && this.broken.kesme && tool !== 'kesme') { this.feeder.fault('kesmedi'); } else if (long) this.feeder.fault('boy');
    this.alarm('MOT-023', msg, 'Çarpışma: eksen komutu izleyemedi. RESET basın, kuleyi JOG ile uzaklaştırın, ucu değiştirip programı kontrol edin.', true, 'AL-521');
  }
  /** Kesen uclarin en yakin Z'si: cubuk surmede engel. */
  private blockZ(): number { let z = 1e9; for (const t of [1, 2] as const) for (const n of this.aligned(t)) { const g = this.tip(n), x = (t === 1 ? this.ax.x1 : this.ax.x2) + g.x, tl = this.toolAt(n); if (Math.abs(x) - (t === 2 ? (tl?.d ?? 0) / 2 : 0) < this.feeder.r) z = Math.min(z, (t === 1 ? this.ax.z1 : this.ax.z2) + g.z); } return z; }
  /** Eksene hizali takim. */
  aligned(t: 1 | 2): number[] { return STATIONS.filter(s => s.tower === t && this.slots[s.no] && (t === 1 ? Math.abs(this.ax.y1 + s.o[1]) < (s.kind === 'torna' ? 12 : 29) : Math.abs(this.ax.x2 + s.o[1]) < 14)).map(s => s.no); }
  /** Kule basina son torna ucu konumu: ayni yuva ve ayni cubuk konumunda iki adim arasi supurulur. */
  private last: ({ n: number; z0: number; t: number; x: number; s: number } | null)[] = [null, null];
  private sweep(t: 1 | 2, n: number, x: number, s: number): { x: number; s: number } | undefined { const p = this.last[t - 1]; this.last[t - 1] = { n, z0: this.z0, t: this.time, x, s }; return p && p.n === n && p.z0 === this.z0 && this.time - p.t < 0.03 && Math.hypot(p.x - x, p.s - s) < 3 ? p : undefined; }
  private cutTower(t: 1 | 2, dt: number): void { const mv = this.mv[t - 1]; for (const n of this.aligned(t)) this.cutSt(t, n, mv.rapid, mv.comp, dt); this.mv[t - 1] = { rapid: false, comp: false, d: 0, live: false }; }
  private cutSt(t: 1 | 2, n: number, rapid: boolean, comp: boolean, dt: number): void {
    const k = this.stock; if (!k) return; const s = this.station(n)!, tl = this.toolAt(n)!; if (this.broken[tl.id]) return;
    const g = this.tip(n), x = (t === 1 ? this.ax.x1 : this.ax.x2) + g.x, y = t === 1 ? this.ax.y1 + g.y : 0, z = (t === 1 ? this.ax.z1 : this.ax.z2) + g.z, sp = this.z0 - z;
    if (sp < -14 || this.z0 < -20) return; let v = 0; const S = this.sp, L = this.lv, R = this.feeder.r;
    if (s.kind === 'torna') { if (x > R + 0.01) return; const xt = Math.max(x, tl.type === 'kesme' ? 0 : -0.8); v = k.turn(tl, xt, sp, comp, this.sweep(t, n, xt, sp)); if (v > 1e-4 && S.rpm < 30) return this.crashAlarm(`T${n} dönmeyen çubuğa çarptı`, tl.id); }
    else if (s.kind === 'delik') {
      if (sp <= 0) return;
      if (tl.ofs) { if (x > 0.2) { if (this.govdeSigmaz(k, tl, x, sp)) return this.crashAlarm(`T${n} kater gövdesi delik ağzına değdi (X${(2 * x).toFixed(2)})`, tl.id); v = k.turn(tl, x, sp, comp); } }
      else if (tl.type === 'delikkater') { if (x > 0.2) { const bz = k.bore(Math.min(sp - 1, k.front() + 0.5)); if (sp > k.front() + 1.5 && bz < tl.d / 2 - 0.3) return this.crashAlarm(`T${n} kater gövdesi deliğe sığmıyor`, tl.id); v = k.turn(tl, x, sp, comp, this.sweep(t, n, x, sp)); } }
      else { if (Math.abs(x) > 0.15) { if (k.rad(sp) > 0) return this.crashAlarm(`T${n} eksen dışında parçaya girdi (X${(2 * x).toFixed(2)})`, tl.id); return; } v = k.drill(tl, sp); if (tl.type === 'kilavuz') this.tapWork(k, tl, sp, S.rpm, rapid, n); }
      if (v > 1e-4 && S.rpm < 30) return this.crashAlarm(`T${n} dönmeyen çubuğa girdi`, tl.id);
    } else {
      const th = -Math.PI / 2 - S.ang; if (s.kind === 'radyal') { if (x > R + 0.01) return; if (tl.type === 'aci') { v = k.angled(tl, x, sp, th, y); if (v < 0) return this.crashAlarm(`T${n} kılavuz için ön delik yok`, tl.id); if (tl.pitch && v > 0 && this.tapFeed(tl, L.rpm, dt)) return this.crashAlarm(`T${n} kılavuz kırıldı: ilerleme devir × hatve değil`, tl.id); } else v = k.radial(tl, x, sp, th, y); }
      else { if (sp <= 0) return; const a = S.ang, wy = y, wz = -x; if (Math.hypot(wy, wz) - tl.d / 2 > R) return; v = k.axial(tl, wy * Math.cos(a) + wz * Math.sin(a), -wy * Math.sin(a) + wz * Math.cos(a), sp); }
      if (v > 1e-4) { if (L.rpm < 30) return this.crashAlarm(`T${n} canlı takım dönmeden parçaya girdi (M63 eksik)`, tl.id); if (S.rpm > 60) return this.crashAlarm(`T${n} fener mili dönerken daldı`, tl.id); }
    }
    if (v <= 0) return; this.use.cut += dt;
    if (rapid && v > 0.4) return this.crashAlarm(`T${n} hızlı harekette (G00) malzemeye girdi`, tl.id);
    if (tl.type === 'torna' && this.z0 - k.front() > this.wcs[0].z + 3 && this.feeder.bar) return this.crashAlarm(`Alın payı ${(this.z0 - k.front() - this.wcs[0].z).toFixed(1).replace('.', ',')} mm: T${n} çubuğa bindi`, tl.id);
    if (this.pressDrop) { this.setPress = 13; }
    this.vol += v; const rate = v / Math.max(dt, 1e-6), W = (KC[this.dynMat] * rate) / 1000, liveT = s.kind === 'radyal' || s.kind === 'eksenel'; this.loadAcc[liveT ? 1 : 0] += W;
    this.cut[t - 1] = { on: rate, x: z, y, z: x }; this.wear[tl.id] = (this.wear[tl.id] ?? 0) + v * (this.tg.coolant || this.tg.air ? 1 : 2.5) * (this.dynMat === 'pirinc' ? 0.3 : 1) * 4e-6;
    if (this.press < 20 && this.clamp > 0.5 && W > 60) { const d = dt * (20 - this.press) * 0.6; this.feeder.gripSlip += d; this.feeder.front -= d; if (this.feeder.gripSlip > 0.8) { this.pressDrop = false; this.sp.cmd = 0; this.feeder.fault('kayma'); } }
    if (tl.type === 'kesme' || x < k.bore(sp) + 0.05) this.checkOff(k, tl, sp);
  }
  /** Ic kanal kateri: Ø d boynun on yuzden uca kadar gectigi her kesitte iki yandan da delige sigmasi gerekir. */
  private govdeSigmaz(k: Stock, t: ToolDef, x: number, sp: number): boolean { const c = x - ucOfs(t), q = Math.abs(c) + t.d / 2; for (let s = k.front() + 0.05; s < sp - (t.w ?? 0.2); s += 0.2) { if (k.rad(s) > 0 && k.bore(s) < q - 0.02) return true; } return false; }
  /** Acili kafada kilavuz: yol ilerlemesi devir x hatveden %15'ten cok, 0,3 s'den uzun saparsa dogru doner. */
  private tapBad = 0;
  private tapFeed(t: ToolDef, rpm: number, dt: number): boolean { const e = this.mv[0].d / dt / ((rpm / 60) * t.pitch!); this.tapBad = Math.abs(e - 1) > 0.15 ? this.tapBad + dt : 0; return this.tapBad > 0.3; }
  private tapWork(k: Stock, t: ToolDef, s: number, rpm: number, rapid: boolean, n: number): void { if (s <= k.front()) return; const b = k.bore(Math.max(0, s - 1)); if (b < t.d / 2 - t.pitch! * 0.62 - 0.05 && k.rad(s) > 0) return this.crashAlarm(`T${n} kılavuz için ön delik yok`, t.id); if (rapid || rpm < 5) return; if (!this.tapped || this.tapped.d !== t.d || s > this.tapped.s) this.tapped = { d: t.d, p: t.pitch!, s }; }
  tapped: { d: number; p: number; s: number } | null = null;
  private threadCut(c: Channel, a: number, b: number, pitch: number): void { const k = this.stock, n = c.tool; if (!k || !n) return; const g = this.tip(n), x = (c.tower === 1 ? this.ax.x1 : this.ax.x2) + g.x, z = [this.z0 - (a + g.z), this.z0 - (b + g.z)].sort((p, q) => p - q); if (c.tower === 1) k.thread(Math.max(0, x), Math.max(0, z[0]), z[1], pitch); }
  private checkOff(k: Stock, t: ToolDef, s: number): void {
    const f = k.front(), cutS = k.severed(f); if (cutS < 0 || cutS > s + 1 || t.type !== 'kesme') return;
    // Kesme araligi bos: kalan cubugun ilk dolu kesitini yeni on yuz yap
    let sh = Math.round(cutS / 0.05); while (sh < k.n - 1 && k.r[sh] <= k.b[sh] + 1e-3) sh++;
    const adv = sh * 0.05, len = cutS - f, rest = Math.min(230, this.feeder.bar!.len - adv), nk = new Stock(k.shape, Math.max(20, rest)), km = Math.round(adv / 0.1);
    for (let i = 0; i < nk.n && i + sh < k.n; i++) { nk.r[i] = k.r[i + sh]; nk.b[i] = k.b[i + sh]; }
    if (!k.hexRow) nk.mill.clear(); for (const [q, m] of k.mill) if (q >= km && m !== k.hexRow) nk.mill.set(q - km, m.slice());
    const p = k.split(cutS); this.stock = nk; this.z0 -= adv; this.feeder.bar!.len -= adv; this.feeder.front = this.feeder.base = this.z0; this.feeder.fed = false; this.lastFront = this.z0;
    const part: Part = { id: ++this.pid, stock: p, ok: this.catcher > 0.9, name: this.progName, mat: this.dynMat };
    this.partNo.total++; if (part.ok) { this.partNo.made++; this.caught = part; } else this.note('Yakalayıcı kapalıydı: parça talaş teknesine düştü.');
    this.offLen = len; this.ver++; this.onCut(part);
  }
  offLen = 0;
  // ---- Carpisma kutulari (torna Z, dunya y, dunya z)
  private crash(): void {
    const a = this.ax; if (this.lastCrash && Math.abs(a.x1 - this.lastCrash[0]) + Math.abs(a.z1 - this.lastCrash[1]) + Math.abs(a.x2 - this.lastCrash[2]) + Math.abs(a.z2 - this.lastCrash[3]) < 0.02) return;
    const B1: number[][] = [], z1 = a.z1, zf = -a.x1, y = a.y1; // z ekseni: fener mili ekseni = 0
    // Kule 1: torna blogu (on govde ve arka flans), canli kutu
    B1.push([z1 + 1, z1 + 47, y - 218, y - 30, zf - 190, zf - 38], [z1 + 47, z1 + 88, y - 206, y - 27, zf - 190, zf - 150], [z1 + LIVE.boxX0, z1 + LIVE.boxX0 + 147, y - 25, y + 270, zf - 195, zf - 65]);
    for (const s of STATIONS) {
      const t = this.toolAt(s.no), e = t ? t.L : 0, Y = y + s.o[1];
      if (s.kind === 'radyal') { if (t?.type === 'aci') { const q = reach(t); B1.push([z1 + LIVE.radialX + q.z - 3, z1 + LIVE.radialX + 21, Y - 23, Y + 23, zf - 25, zf - 25 + q.x]); } B1.push([z1 + LIVE.radialX - 21, z1 + LIVE.radialX + 21, Y - 21, Y + 21, zf - 65, zf - 25]); if (e && t!.type !== 'aci') B1.push([z1 + LIVE.radialX - t!.d / 2, z1 + LIVE.radialX + t!.d / 2, Y - t!.d / 2, Y + t!.d / 2, zf - 25, zf - 25 + e]); }
      if (s.kind === 'eksenel') { const x0 = z1 + LIVE.boxX0 - LIVE.nose; B1.push([x0, z1 + LIVE.boxX0, Y - 21, Y + 21, zf + LIVE.axialZ - 21, zf + LIVE.axialZ + 21]); if (e) B1.push([x0 - e, x0, Y - t!.d / 2, Y + t!.d / 2, zf + LIVE.axialZ - t!.d / 2, zf + LIVE.axialZ + t!.d / 2]); }
      if (s.kind === 'torna' && this.slots[s.no]) B1.push([z1 + 0.5, z1 + 24, Y - 20, Y, zf - 38, zf - 1]);
    }
    // Kule 2: takim blogu, one uzanan plaka ve kolon (hepsi eksenin operator tarafinda)
    const z2 = a.z2, x2 = a.x2, B2: number[][] = [[z2 + 80, z2 + 152, x2 - 130, x2 + 130, -28, 28], [z2 + 120, z2 + 180, x2 - 205, x2 + 170, 28, 298]];
    for (const s of STATIONS) if (s.kind === 'delik') { const t = this.toolAt(s.no), Y = x2 + s.o[1]; if (t) B2.push([z2 + 80 - t.L, z2 + 80, Y - t.d / 2, Y + t.d / 2, -t.d / 2, t.d / 2]); }
    for (const p of B1) for (const q of B2) if (p[0] < q[1] && q[0] < p[1] && p[2] < q[3] && q[2] < p[3] && p[4] < q[5] && q[4] < p[5]) { this.lastCrash = [a.x1, a.z1, a.x2, a.z2]; this.stopAll(); this.alarm('MOT-023', 'Kule 1 ile Kule 2 çarpıştı', 'RESET basın, kuleleri T.H.OUT ile ayırın. Programda G04.1 P bekleme kodu kullanın.', true, 'AL-521'); return; }
    // Pens aynasi: burun R56, konik gecis, govde R75
    const hit = (b: number[]): boolean => { if (b[0] > -0.2) return false; const R = b[0] > -34 ? 57 : b[0] > -54 ? 62 + (-34 - b[0]) * 0.65 : 75, cy = Math.max(b[2], Math.min(0, b[3])), cz = Math.max(b[4], Math.min(0, b[5])); return Math.hypot(cy, cz) < R; };
    for (const [k, B] of [[1, B1], [2, B2]] as const) for (const b of B) if (hit(b)) { this.lastCrash = [a.x1, a.z1, a.x2, a.z2]; this.crashAlarm(`Kule ${k} aynaya çarptı`, null); return; }
    this.lastCrash = null;
  }
  private lastCrash: number[] | null = null;

  // ---- Fiziksel mudahaleler (kurtarma adimlari)
  act(id: ActId, v?: number): string | null {
    const f = this.feeder, F = f.phys;
    switch (id) {
      case 'yanacek': if (F.lock) return 'Ray kilidi kapalı. Önce kırmızı kilit kolunu açın.'; if (v === undefined ? !F.out : v > 0) { if (f.bar && f.front > GATE.boru.z - 4) return 'Çubuk fener milinin içinde. Önce MANUAL ve ◀◀ ile geri çekin.'; if (this.state === 'Busy' || this.state === 'FeedHold') return 'Çevrim sürerken besleyici çekilmez.'; F.out = true; } else F.out = false; break; // v: 1 cek, 0 it, yoksa degistir
      case 'klima': this.ac = v === undefined ? !this.ac : v > 0; break; case 'panoisi': this.cabTemp = v ?? 29; break;
      case 'yagdoldur': this.lube = v ?? 100; break; case 'bordoldur': this.coolantLvl = v ?? 95; break;
      case 'capayar': f.set.cap = v ?? f.bar?.shape.d ?? f.mag[0]?.shape.d ?? f.set.cap; break;
      case 'boyayar': f.set.boy = v ?? this.boyOk; break;
      case 'kilit': if (!F.lock && (F.out || F.slide > 0)) return 'Besleyici yana çekili. Önce yerine itin.'; F.lock = v === undefined ? !F.lock : v > 0; if (F.lock && !this.diag) F.dz = 0; break; // ariza yoksa kilit pimi govdeyi eksene oturtur; acikken kayma surme sirasinda olusur (Feeder.advance)
      case 'hizala': F.dz = 0; F.dy = 0; break;
      case 'pahkir': if (f.bar) f.bar.burr = 0; f.mag.forEach(b => { b.burr = 0; }); break;
      case 'degistir': if (!f.drop()) return 'Çubuk hâlâ boruda. Önce ◀◀ ile geri çekin.'; break;
      case 'temizle': if (this.sp.rpm > 1) return 'Mil dönerken talaş temizlenmez.'; F.nest = 0; break;
      case 'fotosel': F.dirty = false; break; case 'ucdegis': for (const k of Object.keys(this.broken)) this.broken[k] = false; for (const k of Object.keys(this.wear)) this.wear[k] = 0; break;
      case 'basinc': this.setPress = Math.max(0, Math.min(70, v ?? 30)); break;
      case 'pensdegis': return this.setCollet(f.bar?.shape ?? f.mag[0]?.shape ?? this.barDef.shape);
      case 'yukle': f.mag.push(...this.newBars(6)); break;
      case 'ayir': if (this.sp.rpm > 1) return 'Önce mili durdurun.'; if (this.stock && f.bar) { const to = this.wcs[0].z + 0.3 - this.boyOk; f.bar.len -= Math.max(0, f.front - to); this.stock = new Stock(this.stock.shape, 200); f.front = f.base = this.z0 = this.lastFront = to; f.fed = false; } break;
      case 'progduzelt': this.prog = this.prog.replace('(M11 YOK)', 'M11 (PENS AC)'); break;
      case 'kapakAc': f.lid = true; break; case 'kapakKapa': f.lid = false; break;
    }
    this.ver++; return null;
  }
  barDef: { shape: Shape; mat: MatName } = { shape: { kind: 'yuvarlak', d: 18 }, mat: 'inox303' };
  newBars(n: number): Bar[] { return Array.from({ length: n }, () => ({ shape: { ...this.barDef.shape }, len: 750, mat: this.barDef.mat, burr: 0, bend: 0.2 })); }
  /** Cubuk stogunu ve besleyici ayarini ise gore hazirlar. */
  setupBar(shape: Shape, mat: MatName, boy: number, fed: number | null, pens: Shape = shape): void {
    this.barDef = { shape, mat }; this.collet = { ...pens }; this.ac = true; this.cabTemp = Math.min(this.cabTemp, 34); const f = this.feeder; f.mag = this.newBars(8); f.set.cap = shape.d; f.set.boy = this.boyOk = boy; f.clearBar(); f.push = Feeder.START - 900; f.diag = null; this.pressDrop = false; this.setPress = 30; this.broken = {}; this.tapped = null; f.phys = { lock: true, dz: 0, dy: 0, dirty: false, nest: 0, slide: 0, out: false }; f.gripSlip = 0; f.auto = true; this.lastBar = null; this.stock = null; this.diag = null; this.dynMat = mat;
    if (fed !== null) { f.bar = f.mag.shift()!; f.front = f.base = fed; f.push = f.back; f.st = 'takip'; }
  }
  /** Kurtarma adimi yapildi mi (durumdan okunur). */
  stepDone(id: FixId): boolean {
    const f = this.feeder, d = f.bar?.shape.d ?? f.mag[0]?.shape.d ?? f.set.cap;
    switch (id) {
      case 'reset': return !this.alarms.length && !f.diag; case 'manual': return !f.auto; case 'auto': return f.auto; case 'geri': return !f.bar || f.front < Feeder.START + 30;
      case 'capayar': return Math.abs(f.set.cap - d) < 0.11; case 'boyayar': return Math.abs(f.set.boy - this.boyOk) < 0.31; case 'kilit': return f.phys.lock; case 'hizala': return f.phys.dz === 0;
      case 'pahkir': return !(f.bar?.burr || f.mag.some(b => b.burr)); case 'degistir': return !f.bar || f.bar.bend < 1; case 'pensac': return !this.clampCmd; case 'basinc': return this.setPress >= 25; case 'pensdegis': return !colletBad(f.bar?.shape ?? f.mag[0]?.shape ?? this.barDef.shape, this.collet);
      case 'temizle': return f.phys.nest === 0; case 'fotosel': return !f.phys.dirty; case 'ucdegis': return !Object.values(this.broken).some(Boolean); case 'ayir': return !f.fed; case 'yukle': return f.mag.length > 0; case 'geriCek': return this.ax.x1 > 100 && this.ax.z2 > 150; // iki kule de: Kule 2 delikte kalirsa surulen cubuk ona carpar
      case 'progduzelt': return !this.prog.includes('(M11 YOK)'); default: return true;
    }
  }
  /** Arizanin fiziksel nedenini kurar. Alarm, cevrim o noktaya gelince kendiliginden olusur. */
  inject(id: string): void {
    const f = this.feeder, d = this.barDef.shape.d, fresh = (): void => { f.clearBar(); this.stock = null; this.lastBar = null; if (!f.mag.length) f.mag = this.newBars(4); };
    this.reset(); this.diag = null; f.auto = true;
    switch (id) {
      case 'cap': fresh(); f.set.cap = d + 4; break;
      case 'hiza': fresh(); f.phys.lock = false; f.phys.dz = -7.5; break;
      case 'capak': fresh(); f.mag.forEach(b => { b.burr = 0.8; }); break;
      case 'egri': fresh(); f.mag[0].bend = 7; if (f.mag.length < 2) f.mag.push(...this.newBars(2)); break;
      case 'pensolcu': fresh(); this.collet = { kind: this.barDef.shape.kind, d: d - 2 }; break;
      case 'pensbasinc': fresh(); this.setPress = 12; break;
      case 'penskapali': fresh(); this.prog = this.prog.replace(/^M11 \(PENS AC\)/m, '(M11 YOK)'); break;
      case 'talas': fresh(); f.phys.nest = 1; break;
      case 'cift': fresh(); f.set.cap = Math.round(d * 17) / 10; break;
      case 'fotosel': fresh(); f.phys.dirty = true; break;
      case 'boy': case 'kesmedi': case 'kayma': {
        fresh(); f.bar = f.mag.shift()!; f.front = f.base = this.wcs[0].z + 0.3 - this.boyOk; f.push = f.back; f.st = 'takip';
        if (id === 'boy') f.set.boy = this.boyOk + 12; else if (id === 'kesmedi') this.broken.kesme = true; else this.pressDrop = true; break;
      }
    }
    this.ver++;
  }
}
const ZERO: Offset = { x: 0, y: 0, z: 0, r: 0, tip: 3, wx: 0, wz: 0 };
const r3 = (v: number): number => Math.round(v * 1000) / 1000 + 0;
