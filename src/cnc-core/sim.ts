// Simulasyon kabugu: makine + 22TB ekrani + is ve dosya yonetimi. Web Worker ve testler ayni sinifi kullanir.
import { inspect, type Reading } from '../machining-csg/gauge.ts';
import { meshStock, type MeshData } from '../machining-csg/mesh.ts';
import type { Shape } from '../machining-csg/stock.ts';
import { CTL, FEED_POS, RAP_POS, SPIN_POS } from '../spec/panel.ts';
import { DEFAULT_SLOTS, defaultEr } from '../spec/tools.ts';
import { emit, PR3201, type GType } from './dialect.ts';
import { Hmi, type Host, type Op } from './hmi.ts';
import { AXES, Machine, type ActId } from './machine.ts';
import { JOB, JOBS, type Job } from './programs.ts';

export type Cmd =
  | { k: 'key'; id: string; on: boolean } | { k: 'type'; s: string } | { k: 'knob'; id: 'feed' | 'spin' | 'rap'; i: number } | { k: 'wheel'; n: number } | { k: 'fkey'; id: string; on: boolean } | { k: 'fset'; id: 'cap' | 'boy' | 'tork'; v: number }
  | { k: 'main' } | { k: 'fest' } | { k: 'fpow' } | { k: 'lid' } | { k: 'reg'; i: 1 | 2; v: number } | { k: 'job'; id: string; keep?: boolean } | { k: 'fault'; id: string } | { k: 'act'; id: ActId; v?: number } | { k: 'mount'; slot: number; tool: string | null; er?: number } | { k: 'collet'; shape: Shape }
  | { k: 'door' } | { k: 'speed'; v: number } | { k: 'prog'; name: string; text: string } | { k: 'open'; name: string } | { k: 'stock'; shape: Shape; mat: 'inox303' | 'inox304' | 'pirinc' } | { k: 'wear'; no: number; x: number; z: number } | { k: 'fast'; line: number } | { k: 'air'; v: number } | { k: 'gtip'; v: GType };
export interface PartMsg { id: number; name: string; job: string; mat: string; ok: boolean; r: Reading[]; len: number }
/** Kesilme aninda gorunen govde. */
export interface CutMsg { id: number; ok: boolean; mat: string; mesh: MeshData; len: number }
export const SIM_DT = 0.004;

export class Sim implements Host {
  readonly m = new Machine(); files = new Map<string, string>(); dnc: string | null = null; readonly hmi: Hmi; job: Job = JOB.get('ornek')!; speed = 1; out: { transfer?: { name: string; text: string } }[] = []; parts: PartMsg[] = []; cuts: CutMsg[] = []; eff = 1;
  private acc = 0;
  constructor() {
    for (const j of JOBS) this.files.set(j.o, this.text(j)); this.m.subs = this.files; this.hmi = new Hmi(this.m, this);
    this.m.onPart = p => { const r = inspect(p.stock, this.job.feats); this.parts.push({ id: p.id, name: p.name, job: this.job.id, mat: p.mat, ok: p.ok, r, len: (p.stock.n - 1) * 0.05 }); };
    this.m.onCut = p => { const len = (p.stock.n - 1) * 0.05; this.cuts.push({ id: p.id, ok: p.ok, mat: p.mat, mesh: meshStock(p.stock, len, 72), len }); };
    this.setJob('ornek');
  }
  /** Isin programi, secili G kodu tipinde. */
  private text(j: Job): string { return emit(j.prog, this.m.gtype); }
  /** Pr3201. Degistirilmemis ornek programlar yeni tipte yeniden yazilir; kullanicinin yazdigi metne dokunulmaz. */
  setType(t: GType): string {
    const m = this.m; if (t === m.gtype) return `Pr3201 = ${PR3201[t]} (Tip ${t}) zaten seçili.`; if (m.state === 'Busy' || m.state === 'FeedHold' || m.state === 'B-Stop') return 'Çevrim sürerken G kodu tipi değişmez.';
    const own = [...this.files].filter(([k, v]) => { const j = JOBS.find(q => q.o === k); return !j || v !== this.text(j); }).map(([k]) => k); m.gtype = t; m.mdiText = '';
    for (const j of JOBS) if (!own.includes(j.o)) this.files.set(j.o, this.text(j)); m.prog = this.files.get(m.progName) ?? m.prog; this.hmi.load(this.hmi.edit); m.ver++;
    return `Pr3201 = ${PR3201[t]} (Tip ${t}). Örnek programlar çevrildi.${own.length ? ` Çevrilmeyen: ${own.join(', ')}.` : ''}`;
  }
  open(name: string): void { const t = this.files.get(name); if (t === undefined) return; this.m.prog = t; this.m.progName = name; const j = JOBS.find(q => q.o === name); if (j && j !== this.job) this.job = j; }
  transfer(name: string): void { this.out.push({ transfer: { name, text: this.files.get(name) ?? '' } }); }
  /** Isi kurar: cubuk, takimlar, G54, program. keep: takimlari kullanici takar. */
  setJob(id: string, keep = false): void {
    const j = JOB.get(id)!, m = this.m; m.reset(); m.sp.rpm = m.lv.rpm = 0; m.sp.cax = false; m.tg.catcher = false; m.caught = null; this.job = j; m.setupBar(j.shape, j.mat, j.boy, null); m.setSys = 30; m.nudgeHome();
    if (!keep) { m.slots = { ...DEFAULT_SLOTS }; m.er = defaultEr(); for (const [s, t] of Object.entries(j.tools)) { m.slots[+s] = null; m.mount(+s, t); } } m.wear = {}; m.resetOffsets();
    m.wcs[0] = { x: 0, y: 0, z: j.z }; m.shift = { x: 0, z: 0 }; this.files.set(j.o, this.text(j)); this.open(j.o); m.partNo.made = 0; m.mode = 'AUTO'; this.hmi.load(j.o); this.hmi.go('monitor'); m.ver++;
  }
  /** Isin istedigi takimlardan takili olmayanlar. */
  missing(): number[] { return Object.entries(this.job.tools).filter(([s, t]) => this.m.slots[+s] !== t).map(([s]) => +s); }

  cmd(c: Cmd): string | null {
    const m = this.m, f = m.feeder;
    switch (c.k) {
      case 'key': {
        const d = CTL.get(c.id); if (!d) return null;
        if (d.unit === 'tb') { if (c.on) { this.hmi.key(c.id); } return m.power ? null : 'Kontrol kapalı.'; }
        if (c.id === 'key') { if (c.on) m.key = !m.key; return null; } if (c.id === 'cover') { if (c.on) m.coverCmd = m.coverCmd ? 0 : 1; return null; }
        if (c.id === 'hold' && c.on) m.coverCmd = 1;
        if (c.id === 'feed' || c.id === 'spin' || c.id === 'rap') { if (c.on) this.knob(c.id, m.knob[c.id] + 1); return null; } if (c.id === 'wheel') return c.on ? m.wheel(1) : null;
        return m.press_(c.id, c.on);
      }
      case 'type': for (const ch of c.s.toUpperCase()) this.hmi.typed(ch); return null;
      case 'knob': this.knob(c.id, c.i); return null;
      case 'wheel': return m.wheel(c.n);
      case 'fkey': if (!f.power || f.estop) return 'Besleyici enerjisi yok veya acil duruşu basılı.'; if (c.on && c.id === 'auto' && f.diag) return 'Önce panoda RESET ile alarmı silin.'; if (c.on && c.id !== 'manual' && c.id !== 'auto' && f.auto) return 'Elle hareket için önce MANUAL (mavi) tuşuna basın.'; if (c.on && c.id === 'ileri' && m.clamp > 0.95 && f.front >= -112) return 'Pens kapalı. Önce CLAMP ile pensi açın.'; f.press(c.id, c.on); return null;
      case 'fset': { const L = { cap: [6, 80], boy: [1, 150], tork: [20, 95] }[c.id]; f.set[c.id] = Math.round(Math.max(L[0], Math.min(L[1], c.v)) * 10) / 10; return null; }
      case 'main': return this.m.mainSwitch(); case 'fest': f.estop = !f.estop; return null; case 'fpow': f.power = !f.power; if (!f.power) f.auto = false; return null; case 'lid': f.lid = !f.lid; return null;
      case 'reg': if (c.i === 1) m.setPress = Math.max(0, Math.min(70, c.v)); else m.setSys = Math.max(0, Math.min(70, c.v)); return null;
      case 'job': this.setJob(c.id, c.keep); return null;
      case 'fault': this.setJob(this.job.id); m.inject(c.id); m.tg.cont = true; return null; // bazi arizalar ikinci cevrimde cikar: seri uretim acik
      case 'act': return m.act(c.id, c.v);
      case 'mount': return m.mount(c.slot, c.tool, c.er); case 'collet': return m.setCollet(c.shape);
      case 'door': return m.setDoor(!m.doorCmd);
      case 'speed': this.speed = c.v; return null;
      case 'prog': if (!m.key) return 'Program koruma anahtarı O konumunda. I konumuna çevirin.'; if (m.state === 'Busy' || m.state === 'FeedHold') return 'Çevrim sürerken program değiştirilemez.'; this.files.set(c.name, c.text); if (c.name === m.progName) m.prog = c.text; this.hmi.load(c.name); return null;
      case 'open': if (m.state !== 'Ready') return 'Kontrol hazır değil.'; this.open(c.name); this.hmi.load(c.name); return null;
      case 'stock': m.setupBar(c.shape, c.mat, f.set.boy, null, m.collet); return null;
      case 'wear': { const o = m.offsets[c.no - 1]; o.wx = Math.round((o.wx + c.x) * 1000) / 1000; o.wz = Math.round((o.wz + c.z) * 1000) / 1000; m.ver++; return null; }
      case 'fast': for (let t = 0; t < 400 && m.state === 'Busy' && m.ch[0].line < c.line; t += SIM_DT) m.tick(SIM_DT); return null;
      case 'air': m.airP = c.v; return null;
      case 'gtip': return this.setType(c.v);
    }
  }
  private knob(id: 'feed' | 'spin' | 'rap', i: number): void { const n = { feed: FEED_POS, spin: SPIN_POS, rap: RAP_POS }[id].length; this.m.knob[id] = ((i % n) + n) % n; }

  /** Gercek zamanda dt saniye ilerletir. Butce asilirsa hiz duser, kare dusmez. */
  step(dt: number, budget = 11): void {
    this.acc += Math.min(dt, 0.1) * this.speed; const want = this.acc, t0 = performance.now(); let n = 0;
    while (this.acc >= SIM_DT) { this.m.tick(SIM_DT); this.acc -= SIM_DT; if (++n % 16 === 0 && performance.now() - t0 > budget) break; }
    if (n) this.eff = this.acc > SIM_DT ? ((want - this.acc) / want) * this.speed : this.speed; if (this.acc > 0.5) this.acc = 0; this.hmi.tick();
    for (const p of this.parts) if (!this.hmi.records.some(r => r.id === p.id)) this.hmi.records.unshift({ id: p.id, name: p.name, t: this.m.cyc.t, ok: p.ok, at: this.m.time });
  }
  leds(): string[] {
    const m = this.m, o: string[] = [], t = m.tg; if (!m.power) return o; const on = (id: string, v: unknown): void => { if (v) o.push(id); }, s = m.spSel === 'S1' ? m.sp : m.lv;
    on('mpgsim', t.mpgsim); on('sbk', t.sbk); on('optskip', t.optskip); on('optstop', t.optstop); on('apf', t.apf); on('bfc', t.bfc); on('cont', t.cont); on('f1', m.spSel === 'S2'); on('f2', t.catcher); on('f3', t.air); on('f4', t.mist); on('f5', t.belt);
    on('spcw', s.cmd > 0 && s.dir > 0); on('spccw', s.cmd > 0 && s.dir < 0); on('spstop', s.rpm < 1); on('spm19', m.sp.cax); on('selA', m.path === 1); on('selB', m.path === 2); on('chipcw', t.chip === 1); on('chipccw', t.chip === -1); on('coolant', t.coolant); on('light', t.light); on('clamp', m.clampCmd); on('magcw', m.manMacro); on('rapid', m.rapidKey);
    on({ AUTO: 'auto', MDI: 'mdi', HOME: 'home', JOG: 'jog', INCJOG: 'incjog', MPG: 'mpg' }[m.mode], true); on('start', m.state === 'Busy'); on('hold', m.state === 'FeedHold' || m.state === 'B-Stop'); on('pon', true);
    const k = m.path === 1 ? { x: 'x1', y: 'y1', z: 'z1' } as const : { x: 'x2', y: null, z: 'z2' } as const; on('jxp', m.jog[k.x] === 1 || (m.homed[k.x] && Math.abs(m.ax[k.x] - (k.x === 'x1' ? 135 : 110)) < 0.01)); on('jzp', m.jog[k.z] === 1 || (m.homed[k.z] && Math.abs(m.ax[k.z] - (k.z === 'z1' ? 210 : 350)) < 0.01)); if (k.y) on('jyp', m.jog[k.y] === 1 || (m.homed[k.y] && m.ax[k.y] > 192.49)); on('jxm', m.jog[k.x] === -1); on('jzm', m.jog[k.z] === -1); if (k.y) on('jym', m.jog[k.y] === -1); on('jcp', m.jog.c === 1); on('jcm', m.jog.c === -1); on('thin', Object.values(m.jogT).includes(-1)); on('thout', Object.values(m.jogT).includes(1));
    return o;
  }
  snap() {
    const m = this.m, f = m.feeder;
    return {
      t: m.time, main: m.main, ax: AXES.map(a => m.ax[a]), homed: AXES.every(a => m.homed[a]), sA: m.sp.ang, lA: m.lv.ang, rpm: m.sp.rpm, lrpm: m.lv.rpm, dir: m.sp.dir, cax: m.sp.cax, load: m.sp.load, lload: m.lv.load, door: m.door, doorCmd: m.doorCmd, cover: m.cover, clamp: m.clamp, catcher: m.catcher, tilt: m.tilt, press: m.press, sys: m.sysPress, setPress: m.setPress, setSys: m.setSys, air: m.airP, oil: Math.round(m.oil), cab: Math.round(m.cabTemp), ac: m.ac, bor: Math.round(m.coolantLvl), lube: Math.round(m.lube), lubeOn: m.lubeOn, chipFill: m.chipFill, state: m.state, mode: m.mode, power: m.power, estop: m.estop, keySw: m.key, path: m.path, spSel: m.spSel, tg: { ...m.tg }, knob: { ...m.knob },
      alarms: m.alarms.map(a => ({ ...a })), note: m.notes[0] && m.time - m.notes[0].t < 5 ? m.notes[0].s : '', ch: m.ch.map(c => ({ tool: c.tool, off: c.off, line: c.line, st: c.st, tower: c.tower, g: c.g })), prog: m.progName, gtype: m.gtype, job: this.job.id, z0: m.z0, cut: m.cut.map(c => ({ ...c })), vol: m.vol, mat: m.dynMat,
      feeder: { front: f.front, push: f.push, st: f.st, torque: f.torque, set: { ...f.set }, auto: f.auto, lid: f.lid, power: f.power, estop: f.estop, eob: f.eob, mag: f.mag.length, def: { ...(f.bar?.shape ?? f.mag[0]?.shape ?? m.barDef.shape) }, magD: f.mag[0]?.shape.d ?? 0, bar: f.bar ? { len: f.bar.len, d: f.bar.shape.d, kind: f.bar.shape.kind, mat: f.bar.mat, bend: f.bar.bend, burr: f.bar.burr } : null, phys: { ...f.phys }, err: f.err, fed: f.fed },
      diag: m.diag, dstep: m.dstep, partNo: { ...m.partNo }, cyc: { ...m.cyc }, leds: this.leds(), slots: { ...m.slots }, er: { ...m.er }, collet: { ...m.collet }, broken: { ...m.broken }, wearP: { ...m.wear }, tapped: m.tapped, missing: this.missing(), page: this.hmi.page, eff: this.eff, speed: this.speed, offs: m.offsets.slice(0, 17).map(o => [o.x, o.y, o.z, o.wx, o.wz]), g54: m.wcs[0].z,
    };
  }
  /** Stok agi: gorunen bolum. */
  mesh(): { key: string; data: MeshData; sMax: number } | null { const m = this.m, k = m.stock; if (!k) return null; const sMax = Math.min((k.n - 1) * 0.05, Math.ceil(m.wcs[0].z + 14)); return { key: '', data: meshStock(k, sMax), sMax }; }
  get stockKey(): string { const k = this.m.stock; return k ? `${this.id(k)}:${k.ver}` : ''; }
  private ids = new WeakMap<object, number>(); private nid = 0; private id(o: object): number { let v = this.ids.get(o); if (!v) this.ids.set(o, (v = ++this.nid)); return v; }
  screen(): Op[] { return this.hmi.draw(); }
}
export type Snap = ReturnType<Sim['snap']>;
