// Syntec 22TB ekrani: menu agaci, sayfalar, veri girisi. Cizim komutu uretir; tuval ana is parcacigindadir.
// Menu adlari gercek ekrandaki gibi Ingilizce, ipuclari Turkcedir. Davranis: docs/DENETIM.md 3b.
import { emit, gof, GTYPES, PR3201, type GType } from './dialect.ts';
import { checkProgram, dotless } from './gcode.ts';
import { AXES, type AxName, type Channel, type Machine, type Offset } from './machine.ts';
import { JOBS } from './programs.ts';
import { tracePath, type Seg } from './trace.ts';

/** r: dikdortgen, t: yazi (hiza 0 sol, 1 orta, 2 sag; sondaki 1: orantili yazi tipi), p: cizgi. */
export type Op = ['r', number, number, number, number, string] | ['t', number, number, string, number, string, 0 | 1 | 2, 1?] | ['p', string, number, number[]];
type Item = [string, () => void] | null;
export interface Host { files: Map<string, string>; open: (name: string) => void; transfer: (name: string) => void; dnc: string | null; setType: (t: GType) => string }
const C = { bg: '#0d1318', pan: '#161f27', line: '#2b3a46', txt: '#dfe8ee', dim: '#8499a8', hi: '#ffd34d', ok: '#4ed58a', bad: '#ff5a48', cy: '#6cc7e6', sel: '#24506b', key: '#1d2a34' };
/** 22TB cercevesinin ve Monitor sayfasinin renkleri: panel fotografindan (23.12.2026). */
const P = { bar: '#c3d0ea', bar2: '#a9bbdd', ink: '#22304e', sep: '#8496bf', ye: '#ffe566', gr: '#3fe03f', cy: '#35d6ea', w: '#ffffff', kod: '#46e08a', inp: '#1b3f9c', inp2: '#1f74d2', hint: '#1f6b34', hint2: '#63d454', st: '#35b7dc', sk: '#f3f5fa', skg: '#8b95ad' };
const f3 = (v: number): string => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3), clock = (s: number): string => [s / 3600, (s / 60) % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
const LET = (a: AxName): string => a === 'c' ? 'C' : a[0].toUpperCase() + a[1];
/** g ve pre Tip C kodudur; ekrana secili tipte yazilir. */
interface Cyc { g: number; name: string; f: [string, string, number][]; pre?: string }
const CYC: Cyc[] = [
  { g: 73, name: 'Boyuna kaba tornalama', pre: 'G73 U1.5 R0.5', f: [['P', 'Profil ilk satır N', 10], ['Q', 'Profil son satır N', 20], ['U', 'X finiş payı (çap)', 0.4], ['W', 'Z finiş payı', 0.1], ['F', 'İlerleme', 0.2]] }, { g: 72, name: 'Finiş', f: [['P', 'Profil ilk satır N', 10], ['Q', 'Profil son satır N', 20]] },
  { g: 76, name: 'Gagalamalı delik', pre: 'G76 R1.', f: [['Z', 'Delik dibi', -20], ['Q', 'Gaga boyu', 5], ['F', 'İlerleme', 0.12]] }, { g: 77, name: 'Kanal', pre: 'G77 R0.5', f: [['X', 'Kanal dibi çapı', 12], ['Z', 'Son kanal Z', -20], ['P', 'Dalış adımı (yarıçap)', 1], ['Q', 'Yana kayma', 2], ['F', 'İlerleme', 0.05]] },
  { g: 78, name: 'Çok pasolu diş', pre: 'G78 P020060 Q0.06 R0.04', f: [['X', 'Diş dibi çapı', 9.85], ['Z', 'Diş sonu', -16], ['P', 'Diş yüksekliği', 1.073], ['Q', 'İlk paso', 0.25], ['F', 'Hatve', 1.75]] }, { g: 83, name: 'Eksenel delik (canlı)', f: [['Z', 'Delik dibi', -12], ['R', 'Başlangıçtan R seviyesine', -2], ['Q', 'Gaga boyu', 4], ['F', 'İlerleme', 120]] },
  { g: 84, name: 'Kılavuz', f: [['Z', 'Diş sonu', -12], ['F', 'Hatve', 0.8]] }, { g: 20, name: 'Boyuna basit çevrim', f: [['X', 'Çap', 16], ['Z', 'Boy sonu', -20], ['F', 'İlerleme', 0.15]] }, { g: 21, name: 'Basit diş çevrimi', f: [['X', 'Paso çapı', 11.5], ['Z', 'Diş sonu', -16], ['F', 'Hatve', 1.75]] }, { g: 24, name: 'Alın çevrimi', f: [['X', 'Son çap', 0], ['Z', 'Alın Z', 0], ['F', 'İlerleme', 0.12]] },
];
const PLC: [keyof Machine['plc'], string, string, number, number][] = [['pens', 'Pens açma/kapama süresi', 's', 0.2, 2], ['kapi', 'Kapı hareket süresi', 's', 0.5, 5], ['yakala', 'Parça yakalayıcı süresi', 's', 0.3, 3], ['jog', 'JOG hızı (%100)', 'mm/dak', 100, 5000], ['yagla', 'Kızak yağlama aralığı', 'dak', 1, 60], ['yagsure', 'Yağlama pompası süresi', 's', 1, 30]];
const PAGES: Record<string, string> = { coord: 'Coord.', prog: 'Program', find: 'Program', cyc: 'CanCycle', teach: 'Teach', sim: 'Simulation', files: 'File Manager', wear: 'Tool Wear', length: 'Tool Length', nose: 'Tool Nose', user: 'User Param.', shift: 'Working Shift', wcs: 'Workpiece Coord.', monitor: 'Monitor', partno: 'Param. Set', record: 'Work Record', alarm: 'Alarm', history: 'Alarm History', kernel: 'Kernel Server', diag: 'Fast Diag.', plc: 'PLC Param.', sys: 'Sys. Setting', backup: 'Backup Sys.', usetime: 'Use Time', login: 'Login', auth: 'Authority', about: 'About', help: 'Help' };

export class Hmi {
  page = 'monitor'; menu = 'monitor'; more = false; buf = ''; shift = false; hint = ''; row = 0; col = 0; top = 0;
  edit = 'O1000'; lines: string[] = []; crow = 0; ccol = 0; mark: [number, number] = [-1, -1]; clip: string[] = []; find = ''; undo: string[][] = [];
  coordMode = 0; half = false; graph = false; zoom = 1; rot = 0; sim: { segs: Seg[]; err: string | null; i: number; run: boolean } | null = null; folder: 'ORNEK' | 'NCFILES' = 'ORNEK';
  cyc = 0; cycV: number[] = []; cycLine = -1; arcMid: [number, number] | null = null; level: 'Operator' | 'User' | 'Machine' = 'Operator'; codes = { User: '1111', Machine: '2222' }; opEdit = true; ip = '192.168.0.10';
  fav = ['alarm', 'length', 'sim']; dec = 3; bright = 100; tips = true; saved: string | null = null; records: { id: number; name: string; t: number; ok: boolean; at: number }[] = [];
  readonly m: Machine; readonly h: Host;
  constructor(m: Machine, h: Host) { this.m = m; this.h = h; }

  load(name: string): void { this.edit = name; this.lines = (this.h.files.get(name) ?? '').split('\n'); this.crow = this.ccol = this.top = 0; this.mark = [-1, -1]; this.undo = []; this.sim = null; }
  private get lock(): string | null { if (!this.m.key) return 'Program koruma anahtarı O konumunda. Düzenlemek için I konumuna çevirin.'; if (this.level === 'Operator' && !this.opEdit) return 'Operator yetkisi düzenlemeye kapalı. Login ile giriş yapın.'; if (this.m.state === 'Busy' && this.edit === this.m.progName) return 'Çalışan program düzenlenemez.'; return null; }
  private save(): void { const t = this.lines.join('\n'); this.h.files.set(this.edit, t); if (this.edit === this.m.progName) this.m.prog = t; this.sim = null; }
  private change(fn: () => void): void { const l = this.lock; if (l) { this.hint = l; return; } this.undo.push([...this.lines]); if (this.undo.length > 40) this.undo.shift(); fn(); this.save(); }
  go(p: string, menu = p): void { this.page = p; this.menu = MENU_OF[menu] ?? menu; this.more = false; this.row = this.col = this.top = 0; this.buf = ''; this.hint = ''; if (p === 'sim') this.startSim(); }
  private sub = (o: number): string | null => this.h.files.get(`O${o}`) ?? this.h.files.get(`O${String(o).padStart(4, '0')}`) ?? null;
  private startSim(): void { const r = tracePath(this.lines.join('\n'), this.sub, this.m.gtype); this.sim = { ...r, i: 0, run: true }; if (r.err) this.hint = r.err; }
  get ch(): Channel { return this.m.ch[this.m.path - 1]; }
  private axs(): AxName[] { return this.m.path === 1 ? ['x1', 'y1', 'z1', 'c'] : ['x2', 'z2', 'c']; }
  private work(a: AxName): number { const w = this.m.work(this.ch); return a === 'c' ? this.m.ax.c : a[0] === 'x' ? w.x : a[0] === 'y' ? w.y : w.z; }
  private mach(a: AxName): number { return this.m.ax[a] * (a[0] === 'x' ? 2 : 1); }

  /** Yazilim tuslari (en fazla 16). */
  items(): Item[] {
    const m = this.m, p = (q: string): (() => void) => () => this.go(q), B = this;
    const need = (lv: 'User' | 'Machine'): boolean => { const ok = this.level === lv || this.level === 'Machine'; if (!ok) this.hint = `Bu işlem ${lv} yetkisi ister. F5 Maintain, ▶, F1 Login.`; return ok; };
    switch (this.menu) {
      case 'root': return [['Coord.', p('coord')], ['Program', p('prog')], ['Offset/Setting', p('length')], ['Monitor', p('monitor')], ['Maintain', p('alarm')], ...this.fav.map((f): Item => [`★ ${PAGES[f]}`, p(f)])];
      case 'coord': return [['Switch Coord.', () => { this.coordMode = (this.coordMode + 1) % 5; }], ['Half Coord.', () => { this.half = !this.half; this.hint = this.half ? 'X yarıçap olarak gösteriliyor.' : 'X çap olarak gösteriliyor.'; }], ['Zero Rel.', () => { const a = this.axs()[Math.min(this.row, this.axs().length - 1)]; m.rel[a] = this.mach(a); this.hint = `${LET(a)} bağıl koordinatı sıfırlandı.`; }], ['Zero All Rel.', () => { for (const a of AXES) m.rel[a] = this.mach(a); this.hint = 'Bütün bağıl koordinatlar sıfırlandı.'; }]];
      case 'prog': return [
        ['Execute', () => { if (m.state === 'Busy') { this.hint = 'Çevrim sürüyor.'; return; } const e = checkProgram(this.lines.join('\n')); if (e.length) { this.crow = e[0].line; this.ccol = 0; this.hint = `${e[0].code} Satır ${e[0].line + 1}: ${e[0].msg}`; return; } this.h.open(this.edit); this.go('monitor'); const nd = dotless(this.lines.join('\n'))[0]; this.hint = nd ? `Satır ${nd.line + 1}: ${nd.w} noktasız, 0,001 mm birimiyle okunur.` : `${this.edit} ana program seçildi.`; }],
        ['Delete Line', () => this.change(() => { this.lines.splice(this.crow, 1); if (!this.lines.length) this.lines = ['']; this.crow = Math.min(this.crow, this.lines.length - 1); this.ccol = 0; })],
        ['Search/Replace', () => { this.go('find'); this.hint = 'Aranacak metni yazın, F1 Find Next.'; }], ['CanCycle', () => { this.go('cyc'); this.cycSet(0, -1); }],
        ['Block Copy', () => { this.menu = 'block'; this.hint = 'İmleci ilk satıra getirip F1, son satıra getirip F2 basın.'; }], ['Teach', () => { this.menu = 'teach'; this.hint = 'Eksenleri JOG/MPG ile konumlayın, sonra nokta kaydedin.'; }], ['Simulation', p('sim')], ['File Manager', p('files')],
        ['Goto Line', () => { const n = parseInt(this.buf, 10); if (!n) { this.hint = 'Satır numarasını yazıp Goto Line basın.'; return; } this.crow = Math.max(0, Math.min(this.lines.length - 1, n - 1)); this.ccol = 0; this.buf = ''; }],
        ['Undo', () => { const u = this.undo.pop(); if (!u) { this.hint = 'Geri alınacak değişiklik yok.'; return; } this.lines = u; this.crow = Math.min(this.crow, u.length - 1); this.save(); }]];
      case 'find': {
        const next = (): boolean => { const q = (this.buf || this.find).toUpperCase(); if (!q) { this.hint = 'Aranacak metni yazın.'; return false; } if (this.buf) { this.find = q; this.buf = ''; } for (let k = 0; k <= this.lines.length; k++) { const i = (this.crow + k) % this.lines.length, s = this.lines[i].indexOf(q, k ? 0 : this.ccol + 1); if (s >= 0) { this.crow = i; this.ccol = s; this.hint = `"${q}" bulundu. Yeni metni yazıp F2 Replace.`; return true; } } this.hint = `"${q}" bulunamadı.`; return false; };
        return [['Find Next', next], ['Replace', () => { const q = this.find, L = this.lines[this.crow]; if (!q || !L.startsWith(q, this.ccol)) { this.hint = 'Önce F1 ile metni bulun.'; return; } this.change(() => { this.lines[this.crow] = L.slice(0, this.ccol) + this.buf + L.slice(this.ccol + q.length); }); this.buf = ''; }],
          ['Replace All', () => { const q = this.find; if (!q) { this.hint = 'Önce F1 ile metni bulun.'; return; } let n = 0; const to = this.buf; this.change(() => { this.lines = this.lines.map(l => { const k = l.split(q); n += k.length - 1; return k.join(to); }); }); this.buf = ''; if (n) this.hint = `${n} yerde değiştirildi.`; }]];
      }
      case 'cyc': return [['Insert', () => this.cycPut(false)], ['Edit', () => { const L = this.lines[this.crow] ?? '', i = CYC.findIndex(c => new RegExp(`\\b${gof(m.gtype, c.g)}\\b`).test(L)); if (i < 0) { this.hint = 'İmleç bir çevrim satırında değil.'; return; } if (this.cycLine === this.crow) { this.cycPut(true); return; } this.cycSet(i, this.crow); this.hint = 'Değerleri değiştirin, F2 Edit ile satıra yazın.'; }], ['Prev Cycle', () => this.cycSet((this.cyc + CYC.length - 1) % CYC.length, -1)], ['Next Cycle', () => this.cycSet((this.cyc + 1) % CYC.length, -1)]];
      case 'block': return [['Start Line', () => { this.mark[0] = this.crow; }], ['End Line', () => { this.mark[1] = this.crow; }], ['Cut', () => this.blk(true)], ['Copy', () => this.blk(false)], ['Paste', () => { if (!this.clip.length) { this.hint = 'Pano boş.'; return; } this.change(() => { this.lines.splice(this.crow + 1, 0, ...this.clip); this.crow += this.clip.length; }); }]];
      case 'teach': {
        const pt = (): string => { const w = m.work(this.ch), t = (v: number): string => { const s = String(Math.round(v * 1000) / 1000); return s.includes('.') ? s : s + '.'; }; return `X${t(w.x)} Z${t(w.z)}`; }, put = (l: string): void => this.change(() => { this.lines.splice(this.crow + 1, 0, l); this.crow++; });
        return [['Rapid', () => put(`G00 ${pt()}`)], ['Line Cut', () => put(`G01 ${pt()} F0.1`)], ['Arc Cut', () => {
          const w = m.work(this.ch); if (!this.arcMid) { this.arcMid = [w.x / 2, w.z]; this.hint = 'Yay orta noktası alındı. Bitiş noktasına gidip yeniden Arc Cut basın.'; return; }
          let s: [number, number] | null = null; for (let i = this.crow; i >= 0 && !s; i--) { const x = /X(-?[\d.]+)/.exec(this.lines[i]), z = /Z(-?[\d.]+)/.exec(this.lines[i]); if (x && z) s = [Number(x[1]) / 2, Number(z[1])]; }
          const [bx, bz] = this.arcMid, cx = w.x / 2, cz = w.z; this.arcMid = null; if (!s) { this.hint = 'Yaydan önce X ve Z içeren bir satır gerekir.'; return; } const [ax, az] = s, D = 2 * (ax * (bz - cz) + bx * (cz - az) + cx * (az - bz)); if (Math.abs(D) < 1e-6) { this.hint = 'Üç nokta aynı doğru üzerinde.'; return; }
          const A = ax * ax + az * az, B2 = bx * bx + bz * bz, C2 = cx * cx + cz * cz, ux = (A * (bz - cz) + B2 * (cz - az) + C2 * (az - bz)) / D, uz = (A * (cx - bx) + B2 * (ax - cx) + C2 * (bx - ax)) / D, R = Math.hypot(ax - ux, az - uz), cw = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0; put(`${cw ? 'G02' : 'G03'} ${pt()} R${R.toFixed(3)} F0.1`);
        }], ['Cancel Mid Pt.', () => { this.hint = this.arcMid ? 'Yay orta noktası silindi.' : 'Kayıtlı orta nokta yok.'; this.arcMid = null; }], ['Point', () => put(pt())]];
      }
      case 'sim': return [['Step', () => { const s = this.sim!; s.run = false; s.i = Math.min(s.segs.length, s.i + 1); }], ['Undo Step', () => { const s = this.sim!; s.run = false; s.i = Math.max(0, s.i - 1); }], ['Continue', () => { this.sim!.run = !this.sim!.run; }], ['Zoom', () => { this.zoom = this.zoom >= 4 ? 1 : this.zoom * 1.5; }], ['Graph Reset', () => { this.zoom = 1; this.startSim(); }]];
      case 'files': {
        const L = this.list(), cur = L[this.row];
        return [['New', () => { const l = this.lockNew(); if (l) { this.hint = l; return; } const n = this.buf || `O${7000 + this.h.files.size}`; if (!/^O\d{1,4}$/.test(n)) { this.hint = 'Ad O ve en çok 4 rakam olmalı (ör. O7001).'; return; } if (this.h.files.has(n)) { this.hint = `${n} zaten var.`; return; } this.h.files.set(n, `%\n${n}\n${emit('G71 G40 G97 G95', m.gtype)}\nG54\n\nM30\n%`); this.folder = 'NCFILES'; this.load(n); this.go('prog'); this.crow = 4; }],
          ['Copy', () => { const l = this.lockNew(); if (l) { this.hint = l; return; } if (!cur) return; let k = 7100; while (this.h.files.has(`O${k}`)) k++; this.h.files.set(`O${k}`, this.h.files.get(cur)!.replace(cur, `O${k}`)); this.folder = 'NCFILES'; this.hint = `${cur}, O${k} adıyla kopyalandı.`; }],
          ['Delete', () => { const l = this.lockNew(); if (l) { this.hint = l; return; } if (!cur) return; if (JOBS.some(j => j.o === cur)) { this.hint = 'Örnek programlar korumalı. Kopyasını oluşturun.'; return; } if (cur === m.progName) { this.hint = 'Seçili ana program silinemez.'; return; } this.h.files.delete(cur); this.row = 0; this.hint = `${cur} silindi.`; }],
          ['Transfer', () => { if (cur) { this.h.transfer(cur); this.hint = `${cur} bilgisayara aktarıldı (USB).`; } }], ['Execute', () => { if (!cur) return; if (m.state === 'Busy') { this.hint = 'Çevrim sürüyor.'; return; } this.h.open(cur); this.load(cur); this.go('monitor'); this.hint = `${cur} ana program seçildi.`; }],
          ['Select DNC', () => { if (!cur) return; if (m.state === 'Busy') { this.hint = 'Çevrim sürüyor.'; return; } this.h.dnc = this.h.dnc === cur ? null : cur; if (this.h.dnc) this.h.open(cur); this.hint = this.h.dnc ? `${cur} DNC kaynağı seçildi, doğrudan karttan okunur.` : 'DNC seçimi kaldırıldı.'; }], ['Folder', () => { this.folder = this.folder === 'ORNEK' ? 'NCFILES' : 'ORNEK'; this.row = 0; }]];
      }
      case 'offset': return [['Tool Wear', p('wear')], ['Tool Length', p('length')], ['Tool Nose', p('nose')], ['User Param.', p('user')], ['Working Shift', p('shift')], ['Workpiece', p('wcs')], this.page === 'length' ? ['Auto Measure', () => { if (m.state !== 'Ready') { this.hint = 'Boy ofseti çevrim sırasında değiştirilemez.'; return; } m.touchOff(this.row + 1); this.hint = `T${this.row + 1} ölçüldü, aşınma sıfırlandı.`; }] : null];
      case 'wcs': return [['Apply Machine', () => { if (this.busy()) return; const a = this.wcsAx(), c = this.ch, w = m.work(c); const g = m.wcs[this.row]; if (a === 'x') g.x += w.x; else if (a === 'z') g.z += w.z + (m.wcs[c.wcs].z - g.z); else g.y += w.y; this.hint = `Bulunulan nokta ${a.toUpperCase()}0 yapıldı.`; }], ['Apply Inc.', () => { const v = Number(this.buf); if (this.busy()) return; if (!this.buf || Number.isNaN(v)) { this.hint = 'Artım değerini yazın, sonra Apply Inc.'; return; } m.wcs[this.row][this.wcsAx()] += v; this.buf = ''; }], ['Inc. Input', () => { this.buf = 'I' + this.buf; this.hint = 'Artım değerini yazıp ENTER basın.'; }], null, null, ['Tool Length', p('length')]];
      case 'monitor': return [['Edit', () => { this.load(m.progName); this.go('prog'); if (this.ch.line >= 0) this.crow = this.ch.line; }], null, m.mode !== 'MDI' ? null : ['MDI Input', () => { this.page = 'monitor'; this.hint = 'Satırı yazıp ENTER basın, Cycle Start ile çalıştırın.'; m.mdiText = ''; }], ['Param. Set', p('partno')], ['Tool Wear Set', p('wear')], null, ['Work Record', p('record')], ['Clear Accum. Cycle Time', () => { m.cyc.sum = 0; this.hint = 'Toplam çevrim süresi sıfırlandı.'; }], ['Graph Adjust', () => { this.page = 'monitor'; this.graph = true; this.zoom = this.zoom >= 4 ? 1 : this.zoom * 1.5; }], ['Set Shift Angle', () => { this.page = 'monitor'; this.graph = true; this.rot = this.buf ? Number(this.buf) || 0 : (this.rot + 90) % 360; this.buf = ''; }], ['Sim. Switch', () => { this.graph = this.page === 'monitor' ? !this.graph : true; this.page = 'monitor'; }], ['Block Skip', () => { m.tg.optskip = !m.tg.optskip; this.hint = `OPT.SKIP ${m.tg.optskip ? 'açık' : 'kapalı'}`; }]];
      case 'maintain': return [['Alarm', () => { this.go('alarm'); this.menu = 'alarm'; }], ['Kernel Server', p('kernel')], ['Fast Diag.', p('diag')], ['PLC Param.', p('plc')], ['Sys. Setting', p('sys')], ['Backup Sys.', p('backup')], null, ['Use Time', p('usetime')],
        ['Login', () => { this.go('login'); this.hint = 'Şifreyi yazıp ENTER basın.'; }], ['Logout', () => { this.level = 'Operator'; this.hint = 'Oturum kapatıldı: Operator.'; }], ['Forget Passwd', () => { this.go('login'); this.hint = 'Eğitim şifreleri: User 1111, Machine 2222.'; this.codes = { User: '1111', Machine: '2222' }; }], ['Authority', p('auth')], ['Reset Passwd', () => { if (!need('User')) return; if (!/^\d{4}$/.test(this.buf)) { this.hint = '4 haneli yeni şifreyi yazıp yeniden basın.'; return; } this.codes[this.level === 'Machine' ? 'Machine' : 'User'] = this.buf; this.buf = ''; this.hint = 'Şifre değişti.'; }], null, null, ['About', p('about')]];
      case 'alarm': return [['Pending', () => { this.page = 'alarm'; this.top = 0; }], ['History', () => { this.page = 'history'; this.top = 0; }], ['Save', () => { this.h.files.set('O9999', m.history.map(a => `(${clock(a.t)} ${a.code} ${a.text})`).join('\n') || '(ALARM YOK)'); this.hint = 'Alarm geçmişi O9999 dosyasına yazıldı.'; }]];
      case 'backup': return [['Backup', () => { this.saved = JSON.stringify({ o: m.offsets, w: m.wcs, s: m.shift, p: m.plc }); this.hint = 'Ofset ve parametreler yedeklendi.'; }], ['Restore', () => { if (!this.saved) { this.hint = 'Yedek yok.'; return; } if (this.busy()) return; const d = JSON.parse(this.saved); m.offsets = d.o; m.wcs = d.w; m.shift = d.s; m.plc = d.p; this.hint = 'Yedek geri yüklendi.'; }]];
      case 'usetime': return [['Clear', () => { if (need('User')) { m.use = { power: 0, cycle: 0, cut: 0, spindle: 0 }; this.hint = 'Süre sayaçları sıfırlandı.'; } }]];
    }
    void B; return [];
  }
  private lockNew(): string | null { return !this.m.key ? 'Program koruma anahtarı O konumunda.' : this.level === 'Operator' && !this.opEdit ? 'Bu işlem için Login gerekir.' : null; }
  private busy(): boolean { if (this.m.state === 'Ready' || this.m.state === 'Not Ready') return false; this.hint = 'Çevrim sırasında değiştirilemez.'; return true; }
  private wcsAx(): 'x' | 'y' | 'z' { return (['x', 'y', 'z'] as const)[this.col] ?? 'x'; }
  private list(): string[] { const ex = JOBS.map(j => j.o); return [...this.h.files.keys()].filter(k => ex.includes(k) === (this.folder === 'ORNEK')); }
  private blk(cut: boolean): void { let [a, b] = this.mark; if (a < 0 || b < 0) { this.hint = 'Önce Start Line ve End Line seçin.'; return; } if (a > b) [a, b] = [b, a]; const n = b - a + 1; if (cut) this.change(() => { this.clip = this.lines.splice(a, n); if (!this.lines.length) this.lines = ['']; this.crow = Math.min(a, this.lines.length - 1); }); else this.clip = this.lines.slice(a, b + 1); if (!this.lock || !cut) this.hint = `${n} satır panoda.`; this.mark = [-1, -1]; }
  private cycSet(i: number, line: number): void { this.cyc = i; this.cycLine = line; this.row = 0; const L = line >= 0 ? this.lines[line] : ''; this.cycV = CYC[i].f.map(([l, , d]) => { const q = new RegExp(`${l}\\s*(-?[\\d.]+)`).exec(L); return q ? Number(q[1]) : d; }); }
  private cycPut(rep: boolean): void { const c = CYC[this.cyc], ad = gof(this.m.gtype, c.g), s = `${ad} ${c.f.map(([l], i) => { const v = this.cycV[i], int = (c.g === 72 || c.g === 73) && (l === 'P' || l === 'Q'); return l + (int ? Math.round(v) : Number.isInteger(v) ? `${v}.` : v); }).join(' ')}`; this.change(() => { if (rep) this.lines[this.cycLine] = s; else { const add = c.pre ? [emit(c.pre, this.m.gtype), s] : [s]; this.lines.splice(this.crow + 1, 0, ...add); this.crow += add.length; } }); if (!this.lock) { this.go('prog'); this.hint = `${ad} satırı ${rep ? 'güncellendi' : 'eklendi'}.`; } }

  /** 22TB tuslari. */
  key(id: string): void {
    const m = this.m; if (!m.power) return; if (id !== 'shift') this.hint = '';
    if (id.startsWith('sk_')) {
      if (id === 'sk_geri') { this.menu = this.menu in UP ? UP[this.menu] : 'root'; this.more = false; if (this.menu !== 'root' && !(this.page in PAGES && MENU_OF[this.page] === this.menu)) this.page = this.menu === 'maintain' ? 'alarm' : this.menu === 'offset' ? 'length' : this.menu; return; }
      const I = this.items(); if (id === 'sk_ileri') { if (I.length > 8) this.more = !this.more; else this.hint = 'Bu menünün devamı yok.'; return; }
      const it = I[Number(id[4]) - 1 + (this.more ? 8 : 0)]; if (it) it[1](); else this.hint = `${id.slice(3)} bu menüde boş.`; return;
    }
    switch (id) {
      case 'pos': this.go('coord'); return; case 'prog': if (this.page === 'prog') this.go('files'); else this.go('prog'); return; case 'offset': this.go(this.page === 'length' ? 'wear' : this.page === 'wear' ? 'wcs' : 'length'); return;
      case 'monitor': this.go('monitor'); return; case 'help': this.go('help'); return; case 'reset': m.reset(); this.buf = ''; this.arcMid = null; this.hint = m.alarms.length ? '' : 'RESET'; return;
      case 'shift': this.shift = !this.shift; return;
    }
    const ed = this.page === 'prog' || this.page === 'find', txt = this.page === 'prog';
    if (id.startsWith('k_') || id === 'space') {
      let ch = id === 'space' ? ' ' : id.slice(2); if (this.shift && id !== 'space') { ch = SEC[ch] ?? ch; this.shift = false; }
      if (txt) this.change(() => { const L = this.lines[this.crow]; this.lines[this.crow] = L.slice(0, this.ccol) + ch + L.slice(this.ccol); this.ccol++; }); else if (this.buf.length < 40) this.buf += ch; return;
    }
    const mv = (d: number): void => {
      if (ed) { this.crow = Math.max(0, Math.min(this.lines.length - 1, this.crow + d)); this.ccol = Math.min(this.ccol, this.lines[this.crow].length); return; }
      const n = this.rows(); this.row = Math.max(0, Math.min(Math.max(0, n - 1), this.row + d));
    };
    switch (id) {
      case 'up': mv(-1); return; case 'down': mv(1); return; case 'pgup': mv(-12); return; case 'pgdn': mv(12); return;
      case 'left': if (ed) { if (this.ccol) this.ccol--; else if (this.crow) { this.crow--; this.ccol = this.lines[this.crow].length; } } else this.col = Math.max(0, this.col - 1); return;
      case 'right': if (ed) { if (this.ccol < this.lines[this.crow].length) this.ccol++; else if (this.crow < this.lines.length - 1) { this.crow++; this.ccol = 0; } } else this.col = Math.min(this.cols() - 1, this.col + 1); return;
      case 'homeend': if (ed) this.ccol = this.shift ? this.lines[this.crow].length : 0; else this.row = this.shift ? Math.max(0, this.rows() - 1) : 0; this.shift = false; return;
      case 'back': if (txt) this.change(() => { const L = this.lines[this.crow]; if (this.ccol) { this.lines[this.crow] = L.slice(0, this.ccol - 1) + L.slice(this.ccol); this.ccol--; } else if (this.crow) { this.ccol = this.lines[this.crow - 1].length; this.lines[this.crow - 1] += L; this.lines.splice(this.crow, 1); this.crow--; } }); else this.buf = this.buf.slice(0, -1); return;
      case 'enter': if (txt) this.change(() => { const L = this.lines[this.crow]; this.lines.splice(this.crow, 1, L.slice(0, this.ccol), L.slice(this.ccol)); this.crow++; this.ccol = 0; }); else this.enter(); return;
    }
  }
  /** Bilgisayar klavyesinden gelen karakter. */
  typed(ch: string): void { const prim = ch in SEC || /[A-Z0-9.;\-/]/.test(ch) ? ch : null, sec = Object.keys(SEC).find(k => SEC[k] === ch); if (ch === ' ') this.key('space'); else if (sec) { this.shift = true; this.key(`k_${sec}`); } else if (prim) { this.shift = false; this.key(`k_${ch}`); } }
  private rows(): number { return this.page === 'files' ? this.list().length : this.page === 'cyc' ? CYC[this.cyc].f.length : this.page === 'plc' ? PLC.length : ({ wear: 32, length: 32, nose: 32, wcs: 6, shift: 2, partno: 3, coord: this.axs().length, user: 3, sys: 7, auth: 1, history: this.m.history.length, diag: 25 } as Record<string, number>)[this.page] ?? 1; }
  private cols(): number { return ({ wear: 2, length: 3, nose: 2, wcs: 3 } as Record<string, number>)[this.page] ?? 1; }
  private enter(): void {
    const m = this.m, B = this.buf.trim(), num = Number(B.replace(/^[AIXZY]/, '')), kind = /^[AIXZY]/.exec(B)?.[0] ?? 'A', bad = !B || Number.isNaN(num); this.buf = '';
    const set = (cur: number, lo = -999, hi = 999): number | null => { if (bad) { this.hint = 'Sayı yazıp ENTER basın.'; return null; } const v = kind === 'I' ? cur + num : num; if (v < lo || v > hi) { this.hint = `Sınır dışı: ${lo} … ${hi}`; return null; } return Math.round(v * 1000) / 1000; };
    switch (this.page) {
      case 'monitor': if (m.mode === 'MDI') { if (B) { m.mdiText += (m.mdiText ? '\n' : '') + B; this.hint = 'Cycle Start ile çalıştırın.'; } } else this.hint = 'Satır girişi için MDI modunu seçin.'; return;
      case 'wear': { const o = m.offsets[this.row], k = this.col ? 'wz' : 'wx', v = set(o[k], -9, 9); if (v === null) return; if (Math.abs(v - o[k]) > 1) { this.hint = 'Aşınma bir seferde en çok 1,000 mm değişir (Pr3245).'; return; } o[k] = v; this.hint = m.state === 'Busy' ? 'Sonraki T komutunda geçerli olur.' : 'Aşınma kaydedildi.'; return; }
      case 'length': { if (this.busy()) return; const o = m.offsets[this.row], k = (['x', 'z', 'y'] as const)[this.col]; if (/^[XZ]/.test(B) && !bad) { const c = this.ch, g = m.wcs[c.wcs], t1 = c.tower === 1, ax = B[0] === 'X' ? 'x' : 'z'; if (ax === 'x') { o.x = r3(2 * (t1 ? m.ax.x1 : m.ax.x2) - num - g.x); o.wx = 0; } else { o.z = r3((t1 ? m.ax.z1 : m.ax.z2) - num - g.z); o.wz = 0; } this.hint = `Öğretildi: ${B}. Aşınma sıfırlandı.`; return; } const v = set(o[k]); if (v !== null) o[k] = v; return; }
      case 'nose': { if (this.busy()) return; const o = m.offsets[this.row]; if (this.col) { const v = set(o.tip, 0, 9); if (v !== null) o.tip = Math.round(v); } else { const v = set(o.r, 0, 10); if (v !== null) o.r = v; } return; }
      case 'wcs': { if (this.busy()) return; const g = m.wcs[this.row], k = this.wcsAx(), v = set(g[k]); if (v !== null) g[k] = v; return; }
      case 'shift': { if (this.busy()) return; const k = this.row ? 'z' : 'x', v = set(m.shift[k], -50, 50); if (v !== null) m.shift[k] = v; return; }
      case 'partno': { const k = (['made', 'want', 'total'] as const)[this.row], v = set(m.partNo[k], 0, 99999); if (v !== null) m.partNo[k] = Math.round(v); return; }
      case 'user': { const v = set(0, 0, 100); if (v === null) return; if (this.row === 0) m.setSys = Math.min(70, v); else if (this.row === 1) m.setPress = Math.min(70, v); else m.feeder.set.tork = Math.max(20, v); return; }
      case 'cyc': { const v = set(this.cycV[this.row], -99999, 99999); if (v !== null) this.cycV[this.row] = v; return; }
      case 'plc': { if (this.level === 'Operator') { this.hint = 'PLC parametresi için Login gerekir.'; return; } const [k, , , lo, hi] = PLC[this.row], v = set(m.plc[k], lo, hi); if (v !== null) m.plc[k] = v; return; }
      case 'sys': if (this.row === 0) this.dec = this.dec === 3 ? 2 : 3; else if (this.row === 1) this.bright = this.bright === 100 ? 60 : this.bright + 20; else if (this.row === 2) this.tips = !this.tips; else if (this.row === 6) { if (this.level === 'Operator') { this.hint = 'Pr3201 için Login gerekir (F5 Maintain, ▶, F1).'; return; } this.hint = this.h.setType(GTYPES[(GTYPES.indexOf(m.gtype) + 1) % GTYPES.length]); } else { const K = Object.keys(PAGES).filter(q => !['find', 'cyc', 'teach', 'help', 'login'].includes(q)), i = this.row - 3; this.fav[i] = K[(K.indexOf(this.fav[i]) + 1) % K.length]; } return;
      case 'kernel': if (/^\d{1,3}(\.\d{1,3}){3}$/.test(B)) { this.ip = B; this.hint = 'Adres kaydedildi.'; } else this.hint = 'Adresi 192.168.0.10 biçiminde yazın.'; return;
      case 'login': { const lv = B === this.codes.Machine ? 'Machine' : B === this.codes.User ? 'User' : null; if (lv) { this.level = lv; this.go('alarm'); this.hint = `Giriş yapıldı: ${lv}.`; } else this.hint = 'Şifre yanlış. Forget Passwd ile görebilirsiniz.'; return; }
      case 'auth': if (this.level === 'Machine') this.opEdit = !this.opEdit; else this.hint = 'Yetki düzeni için Machine girişi gerekir.'; return;
      case 'files': { const c = this.list()[this.row]; if (B) { if (this.h.files.has(B)) { this.load(B); this.go('prog'); } else this.hint = `${B} bulunamadı.`; } else if (c) { this.load(c); this.go('prog'); } return; }
      case 'find': this.items()[0]![1](); return;
      default: this.hint = 'Bu sayfada veri girişi yok.';
    }
  }
  tick(): void { const s = this.sim; if (this.page === 'sim' && s?.run) s.i = Math.min(s.segs.length, s.i + Math.max(1, Math.ceil(s.segs.length / 200))); }

  // ---- Cizim (800 x 600)
  draw(): Op[] {
    const o: Op[] = [], m = this.m, c = this.ch;
    const R = (x: number, y: number, w: number, h: number, k: string): void => { o.push(['r', x, y, w, h, k]); }, T = (x: number, y: number, s: string, z = 16, k = C.txt, a: 0 | 1 | 2 = 0): void => { o.push(['t', x, y, s, z, k, a]); };
    if (!m.power) return [['r', 0, 0, 800, 600, '#030507']];
    const mon = this.page === 'monitor', S = (x: number, y: number, t: string, z: number, k: string, al: 0 | 1 | 2 = 0): void => { o.push(['t', x, y, t, z, k, al, 1]); }, d = new Date(), n2 = (v: number): string => String(v).padStart(2, '0');
    R(0, 0, 800, 600, mon ? '#000000' : C.bg); R(0, 0, 800, 58, P.bar2); R(0, 0, 468, 32, P.bar); R(470, 0, 112, 32, P.bar); R(584, 0, 86, 32, P.bar); R(672, 0, 128, 32, P.bar);
    T(234, 22, PAGES[this.page] ?? '', 17, P.ink, 1); T(526, 22, `${d.getFullYear()}/${n2(d.getMonth() + 1)}/${n2(d.getDate())}`, 16, P.ink, 1); T(627, 22, `${n2(d.getHours())}:${n2(d.getMinutes())}:${n2(d.getSeconds())}`, 16, P.ink, 1); T(736, 22, this.level === 'Operator' ? 'DEFAULT' : this.level, 16, P.ink, 1);
    const L0 = this.progL(), k2 = L0.findIndex(l => /^\s*\$2/.test(l));
    const kanal = (q: Channel, x: number, w: number): void => {
      const nm = this.page === 'prog' || this.page === 'find' ? this.edit : m.progName; let nn = 0; for (let i = q.line; i >= 0 && !nn; i--) nn = Number(/^\s*N(\d+)/.exec(L0[i] ?? '')?.[1] ?? 0);
      R(x, 34, 78, 23, P.bar); T(x + 39, 51, `G${54 + q.wcs}`, 16, P.ink, 1); R(x + 80, 34, w - 138, 23, P.bar); T(x + w - 64, 51, `${nm}, N${nn} L${Math.max(0, q.line) + 1}`, 16, P.ink, 2); R(x + w - 56, 34, 56, 23, P.ye); T(x + w - 28, 51, `$${q.id}`, 16, q.id === m.path ? '#1c1a08' : '#a8954a', 1);
    };
    if (mon) { kanal(m.ch[0], 0, 400); kanal(m.ch[1], 402, 398); } else kanal(c, 0, 800);
    const top0 = o.length;
    const u = (v: number): string => v.toFixed(this.dec);
    const table = (x: number, y: number, cw: number[], head: string[], rows: string[][], sel: number, col = -1, rh = 26): void => {
      let cx = x; const W = cw.reduce((a, b) => a + b, 0); R(x, y, W, rh, C.key); head.forEach((h, i) => { T(i ? cx + cw[i] - 10 : cx + 10, y + rh - 8, h, 14, C.cy, i ? 2 : 0); cx += cw[i]; });
      const vis = Math.floor((468 - y) / rh); if (sel >= 0) this.top = Math.max(0, Math.min(Math.max(0, rows.length - vis), Math.max(sel - vis + 1, Math.min(this.top, sel))));
      rows.slice(this.top, this.top + vis).forEach((r, k) => { const i = k + this.top, yy = y + rh * (k + 1); if (i === sel) R(x, yy, W, rh, col < 0 ? C.sel : C.pan); cx = x; r.forEach((v, j) => { if (i === sel && j === col) R(cx, yy, cw[j], rh, C.sel); T(j ? cx + cw[j] - 10 : cx + 10, yy + rh - 8, v, 15, i === sel ? '#fff' : C.txt, j ? 2 : 0); cx += cw[j]; }); });
    };
    const progWin = (x: number, y: number, w: number, h: number, L: string[], cur: number, caret = -1): void => {
      R(x, y, w, h, C.pan); const n = Math.floor((h - 8) / 23), t = Math.max(0, Math.min(L.length - n, cur - Math.floor(n / 2)));
      for (let k = 0; k < n && t + k < L.length; k++) { const i = t + k, yy = y + 4 + k * 23, a = Math.min(...this.mark), b = Math.max(...this.mark); if (caret >= 0 && this.mark[0] >= 0 && i >= (a < 0 ? this.mark[0] : a) && i <= b) R(x + 2, yy, w - 4, 23, '#3a3420'); if (i === cur) R(x + 2, yy, w - 4, 23, C.sel); T(x + 40, yy + 17, String(i + 1), 13, C.dim, 2); T(x + 50, yy + 17, L[i].slice(0, Math.floor((w - 60) / 9.6)), 16, i === cur ? '#fff' : L[i].startsWith('(') ? C.dim : C.txt); if (i === cur && caret >= 0) R(x + 50 + caret * 9.6, yy + 3, 2, 18, C.hi); }
    };
    const plot = (x: number, y: number, w: number, h: number, S: Seg[], n: number, live: boolean): void => {
      R(x, y, w, h, '#060a0d'); const cut = S.filter(s => !s.rapid); if (!cut.length) { T(x + w / 2, y + h / 2, 'Takım yolu yok', 15, C.dim, 1); return; }
      let zl = 1e9, zh = -1e9, xh = 0; for (const s of cut) { zl = Math.min(zl, s.z0, s.z1); zh = Math.max(zh, s.z0, s.z1); xh = Math.max(xh, Math.abs(s.x0), Math.abs(s.x1)); }
      const k = Math.min((w - 40) / (zh - zl + 4), (h - 40) / (xh + 4)) * this.zoom, a = (this.rot * Math.PI) / 180, zc = (zl + zh) / 2; const P = (X: number, Z: number): [number, number] => { const p = (Z - zc) * k, q = -(X / 2 - xh / 4) * k; return [Math.round(Math.max(x, Math.min(x + w, x + w / 2 + p * Math.cos(a) - q * Math.sin(a)))), Math.round(Math.max(y, Math.min(y + h, y + h / 2 + p * Math.sin(a) + q * Math.cos(a))))]; };
      o.push(['p', '#38505f', 1, [...P(0, zl - 3), ...P(0, zh + 3)]]);
      for (const rap of [true, false]) { let run: number[] = [], last: Seg | null = null; for (const s of S.slice(0, n)) { if (s.rapid !== rap || (s.rapid && (Math.abs(s.x0) > xh + 30 || Math.abs(s.x1) > xh + 30))) { last = null; continue; } if (last && last.x1 === s.x0 && last.z1 === s.z0) run.push(...P(s.x1, s.z1)); else { if (run.length > 3) o.push(['p', rap ? '#7a6420' : C.ok, rap ? 1 : 2, run]); run = [...P(s.x0, s.z0), ...P(s.x1, s.z1)]; } last = s; } if (run.length > 3) o.push(['p', rap ? '#7a6420' : C.ok, rap ? 1 : 2, run]); }
      const q = live ? m.work(c) : n ? { x: S[Math.min(n, S.length) - 1].x1, z: S[Math.min(n, S.length) - 1].z1 } : null; if (q) { const [a1, b1] = P(q.x, q.z); o.push(['p', C.hi, 2, [a1 - 7, b1, a1 + 7, b1]], ['p', C.hi, 2, [a1, b1 - 7, a1, b1 + 7]]); }
    };
    const off = (i: number): Offset => m.offsets[i], mdi = m.mode === 'MDI';
    switch (this.page) {
      case 'coord': {
        const A = this.axs(), H = (a: AxName, v: number): string => u(this.half && a[0] === 'x' ? v / 2 : v), rel = (a: AxName): number => this.mach(a) - m.rel[a], dtg = (a: AxName): number => (c.mo?.end[a] !== undefined ? (c.mo.end[a]! - m.ax[a]) * (a[0] === 'x' ? 2 : 1) : 0);
        const V: [string, (a: AxName) => number][] = [['Absolute', a => this.work(a)], ['Machine', a => this.mach(a)], ['Relative', rel], ['Distance To Go', dtg]];
        if (this.coordMode < 4) { const [n, fn] = V[this.coordMode]; T(30, 70, n, 20, C.cy); A.forEach((a, i) => { if (i === this.row) R(20, 88 + i * 82, 760, 74, C.pan); T(50, 142 + i * 82, LET(a), 44, m.homed[a] ? C.hi : C.bad); T(700, 142 + i * 82, H(a, fn(a)), 52, C.txt, 2); T(712, 142 + i * 82, a === 'c' ? '°' : 'mm', 16, C.dim); }); }
        else V.forEach(([n, fn], k) => { const x = 14 + (k % 2) * 392, y = 42 + Math.floor(k / 2) * 214; R(x, y, 380, 204, C.pan); T(x + 14, y + 26, n, 17, C.cy); A.forEach((a, i) => { T(x + 18, y + 62 + i * 38, LET(a), 24, C.hi); T(x + 362, y + 62 + i * 38, H(a, fn(a)), 26, C.txt, 2); }); }); break;
      }
      case 'prog': case 'find': progWin(10, 40, 780, 432, this.lines, this.crow, this.ccol); break;
      case 'cyc': { const y = CYC[this.cyc]; T(20, 66, `${gof(m.gtype, y.g)}  ${y.name}`, 22, C.hi); table(20, 84, [80, 420, 200], ['Adres', 'Açıklama', 'Değer'], y.f.map(([l, d], i) => [l, d, String(this.cycV[i])]), this.row); if (y.pre) T(20, 440, `İlk satır: ${emit(y.pre, m.gtype)}`, 15, C.dim); break; }
      case 'sim': { const s = this.sim!; plot(10, 40, 780, 400, s.segs, s.i, false); T(20, 462, `${this.edit}   ${s.i}/${s.segs.length} adım   ${s.i ? `Satır ${s.segs[s.i - 1].line + 1}  T${s.segs[s.i - 1].t}` : ''}`, 15, C.dim); break; }
      case 'files': table(20, 44, [180, 380, 180], [this.folder, 'Açıklama', 'Boyut'], this.list().map(k => [`${k === m.progName ? '▶ ' : ''}${k}${this.h.dnc === k ? ' DNC' : ''}`, (/\(([^)]*)\)/.exec(this.h.files.get(k)!)?.[1] ?? '').slice(0, 36), `${this.h.files.get(k)!.length} B`]), this.row); break;
      case 'wear': table(20, 44, [140, 300, 300], ['No', 'X aşınma', 'Z aşınma'], m.offsets.map((_, i) => [`W${String(i + 1).padStart(2, '0')}`, f3(off(i).wx), f3(off(i).wz)]), this.row, this.col + 1); break;
      case 'length': table(20, 44, [150, 200, 200, 200], ['No', 'X boy', 'Z boy', 'Y boy'], m.offsets.map((_, i) => [`T${String(i + 1).padStart(2, '0')}${m.slots[i + 1] ? '' : ' –'}`, f3(off(i).x), f3(off(i).z), f3(off(i).y)]), this.row, this.col + 1); break;
      case 'nose': table(20, 44, [140, 300, 300], ['No', 'Uç radyüsü R', 'Uç yönü'], m.offsets.map((_, i) => [`T${String(i + 1).padStart(2, '0')}`, f3(off(i).r), String(off(i).tip)]), this.row, this.col + 1); break;
      case 'wcs': table(20, 44, [140, 200, 200, 200], ['Sistem', 'X', 'Y', 'Z'], m.wcs.map((w, i) => [`G${54 + i}`, f3(w.x), f3(w.y), f3(w.z)]), this.row, this.col + 1, 34); T(20, 330, `Makine:  ${this.axs().map(a => `${LET(a)} ${f3(this.mach(a))}`).join('   ')}`, 16, C.dim); break;
      case 'shift': table(20, 44, [300, 300], ['Eksen', 'Kaydırma (mm)'], [['X (çap)', f3(m.shift.x)], ['Z', f3(m.shift.z)]], this.row, -1, 34); T(20, 180, 'Bütün takımların iş koordinatını birlikte kaydırır.', 15, C.dim); break;
      case 'user': table(20, 44, [500, 200], ['Kullanıcı parametresi', 'Değer'], [['Sistem basıncı ayarı (bar)', m.setSys.toFixed(0)], ['Pens basıncı ayarı (bar)', m.setPress.toFixed(0)], ['Besleyici tork sınırı (%)', m.feeder.set.tork.toFixed(0)]], this.row, -1, 34); break;
      case 'partno': table(20, 44, [500, 200], ['İş sayacı', 'Adet'], [['İşlenen parça', String(m.partNo.made)], ['Hedef parça (0 = sınırsız)', String(m.partNo.want)], ['Toplam parça', String(m.partNo.total)]], this.row, -1, 34); break;
      case 'record': table(20, 44, [90, 200, 160, 160, 140], ['No', 'Program', 'Çevrim', 'Saat', 'Sonuç'], this.records.map(r => [String(r.id), r.name, `${r.t.toFixed(1)} s`, clock(r.at), r.ok ? 'Yakalandı' : 'Tekneye']), 0); if (!this.records.length) T(400, 240, 'Henüz parça işlenmedi', 17, C.dim, 1); break;
      case 'alarm': if (!m.alarms.length) T(400, 240, 'Bekleyen alarm yok', 20, C.ok, 1); m.alarms.slice(0, 5).forEach((a, i) => { R(14, 44 + i * 84, 772, 78, C.pan); R(14, 44 + i * 84, 6, 78, C.bad); T(34, 72 + i * 84, a.code, 20, C.bad); T(150, 72 + i * 84, a.text.slice(0, a.drv ? 48 : 62), 17); if (a.drv) T(776, 72 + i * 84, `Sürücü ${a.drv}`, 15, C.hi, 2); wrap(a.fix, 88).slice(0, 2).forEach((l, j) => T(34, 96 + i * 84 + j * 18, l, 14, C.dim)); }); break;
      case 'history': table(14, 44, [120, 130, 520], ['Saat', 'Kod', 'Açıklama'], m.history.map(a => [clock(a.t), a.code, (a.drv ? `${a.drv} ` : '') + a.text.slice(0, a.drv ? 47 : 54)]), m.history.length ? this.row : -1); break;
      case 'kernel': T(30, 90, 'Kernel IP', 18, C.dim); T(200, 90, this.ip, 22); T(30, 130, 'Durum', 18, C.dim); T(200, 130, 'Yerel çekirdek (simülasyon)', 20, C.ok); T(30, 180, 'Yeni adresi yazıp ENTER basın. Simülasyon ağa bağlanmaz.', 15, C.dim); break;
      case 'diag': { const I = io(m); [0, 1].forEach(k => I.slice(k * 13, k * 13 + 13).forEach(([a, n, v], i) => { const x = 14 + k * 392, y = 42 + i * 33; R(x, y, 380, 29, i + k * 13 === this.row ? C.sel : C.pan); T(x + 10, y + 21, a, 15, C.cy); T(x + 74, y + 21, n, 15); R(x + 346, y + 7, 18, 18, v ? C.ok : '#33424d'); })); break; }
      case 'plc': table(20, 44, [470, 130, 140], ['PLC parametresi', 'Birim', 'Değer'], PLC.map(([k, n, un]) => [n, un, String(m.plc[k])]), this.row, -1, 34); break;
      case 'sys': table(20, 44, [470, 270], ['Ayar (ENTER ile değişir)', 'Değer'], [['Koordinat ondalık hane', String(this.dec)], ['Ekran parlaklığı', `%${this.bright}`], ['İpucu satırı', this.tips ? 'Açık' : 'Kapalı'], ...this.fav.map((f, i) => [`My Favor F${6 + i}`, PAGES[f]]), ['Pr3201 G kodu tipi', `${PR3201[m.gtype]} (Tip ${m.gtype})`]], this.row, -1, 34); break;
      case 'backup': T(30, 90, 'Yedek', 18, C.dim); T(200, 90, this.saved ? 'Var (bu oturum)' : 'Yok', 22, this.saved ? C.ok : C.txt); T(30, 140, 'Takım ofseti, iş koordinatı ve PLC parametrelerini kapsar.', 15, C.dim); break;
      case 'usetime': ([['Enerji süresi', m.use.power], ['Çevrim süresi', m.use.cycle], ['Fener mili süresi', m.use.spindle], ['Talaş süresi', m.use.cut]] as const).forEach(([n, v], i) => { T(40, 90 + i * 50, n, 19, C.dim); T(420, 90 + i * 50, clock(v), 26, C.txt, 2); }); break;
      case 'login': T(400, 180, 'Şifre', 20, C.dim, 1); R(290, 200, 220, 46, C.pan); T(400, 232, '•'.repeat(this.buf.length), 28, C.hi, 1); T(400, 290, `Etkin yetki: ${this.level}`, 17, C.txt, 1); break;
      case 'auth': table(20, 44, [500, 240], ['Yetki', 'Operator'], [['Program düzenleme ve dosya işlemi', this.opEdit ? 'Açık' : 'Kapalı']], this.row, -1, 34); break;
      case 'about': [['Kontrol', 'Syntec 22TB + ST4022T'], ['Makine', 'APEX SUPER42'], ['Eksen', 'X1 Y1 Z1 / X2 Z2 / C'], ['Kanal', '$1 Kule 1 · $2 Kule 2'], ['G kodu', `Tip ${m.gtype} (Pr3201 = ${PR3201[m.gtype]})`], ['Not', 'Eğitim simülasyonu. Syntec yazılımı değildir.']].forEach(([a, b], i) => { T(40, 100 + i * 44, a, 18, C.dim); T(200, 100 + i * 44, b, 19); }); break;
      case 'help': { const a = m.alarms[0]; if (a) { T(30, 80, `${a.code}  ${a.drv ? `${a.drv}  ` : ''}${a.text}`.slice(0, 72), 19, C.bad); wrap(a.fix, 74).slice(0, 14).forEach((l, i) => T(30, 118 + i * 24, l, 17)); } else ['POS  Koordinatlar          PROG  Program / dosya', 'OFFSET  Boy, aşınma, G54   MONITOR  İşleme ekranı', '', '◀  Üst menü                ▶  Menünün devamı', 'SHIFT  Tuşun sağ alt karakteri', 'A12.5  Mutlak giriş        I0.05  Artımlı giriş', 'X16.  Boy sayfasında: bulunduğun çap 16 olsun', '', 'Alarm varken bu sayfa nedeni ve çözümü gösterir.'].forEach((l, i) => T(40, 90 + i * 30, l, 17, i % 9 === 8 ? C.dim : C.txt)); break; }
      case 'monitor': {
        // Yerlesim, yazilar ve renkler makinenin panel fotografindan.
        R(400, 58, 2, 110, P.sep); R(0, 168, 800, 2, P.bar);
        ([[0, 'x1', 'y1', 'z1', 'c'], [402, 'x2', 'z2']] as [number, ...AxName[]][]).forEach(([x, ...A], q) => {
          S(x + 16, 82, 'Absolute', 19, P.gr); S(x + 208, 82, 'Loading Rate', 19, P.gr); const w = m.work(m.ch[q]);
          A.forEach((a, i) => {
            const y = 106 + i * 18.5, v = a === 'c' ? m.ax.c : a[0] === 'x' ? w.x : a[0] === 'y' ? w.y : w.z, ld = m.axLoad(a);
            S(x + 18, y, a === 'c' ? 'C1' : LET(a), 19, m.homed[a] ? P.gr : C.bad); S(x + 188, y, u(v), 19, P.w, 2);
            R(x + 210, y - 14, 118, 15, P.w); R(x + 210, y - 14, Math.min(118, ld * 0.59), 15, ld > 100 ? C.bad : '#35c435'); R(x + 269, y - 14, 2, 15, '#5a6472'); R(x + 298, y - 14, 2, 15, '#5a6472'); S(x + 366, y, String(Math.round(ld)), 18, P.w, 2); S(x + 368, y, '%', 18, P.gr);
          });
        });
        const hms = (t: number, y: number): void => { [t / 3600, (t / 60) % 60, t % 60].forEach((v, i) => { S(146 + i * 36, y, String(Math.floor(v)), 15, P.w, 2); if (i) S(120 + i * 36, y, ':', 15, P.w, 1); }); };
        S(10, 203, 'Accu. Time', 15, P.gr); hms(m.cyc.sum, 203); S(10, 228, 'Run Time', 15, P.gr); hms(m.cyc.t, 228); S(10, 253, 'Interrupt Line NO.', 15, P.gr); S(218, 253, String(m.brk[0]), 15, P.w, 2); S(10, 279, 'Interrupt Colum NO.', 15, P.gr); S(218, 279, String(m.brk[1]), 15, P.w, 2);
        S(272, 195, 'Part Count', 13, P.cy, 1); R(312, 251, 84, 21, P.ye); ([['Part No.', m.partNo.made, 218], ['Req. Parts', m.partNo.want, 242], ['Accu. Prt.', m.partNo.total, 267]] as const).forEach(([n, v, y], i) => { S(228, y, n, 15, P.gr); S(393, y, String(v), 15, i === 2 ? '#1c1a08' : P.w, 2); });
        S(278, 291, 'Param. Set', 13, P.cy, 1); S(230, 312, 'Feedrate', 15, P.gr); S(395, 312, c.f.toFixed(3), 15, P.w, 2); S(230, 333, 'Spindle', 15, P.gr); S(395, 333, String(Math.round(c.s)), 15, P.w, 2);
        S(405, 194, 'SpindleStatus', 13, P.cy); S(540, 194, 'Override', 13, P.cy, 1); S(646, 194, 'Spindle', 13, P.cy, 1); S(790, 194, 'Loading Rate', 13, P.cy, 2);
        ['1st', '2nd', '3rd', '4th', '5th', '6th'].forEach((n, i) => { const y = 217 + i * 22.2, q = i === 0 ? m.sp : i === 1 ? m.lv : null; S(405, y, `${n} Spindle`, 15, P.gr); S(558, y, String(i ? 100 : Math.round(m.spinOv * 100)), 15, P.w, 2); S(559, y, '%', 15, P.gr); S(664, y, String(Math.round(q?.rpm ?? 0)), 15, P.w, 2); S(665, y, 'RPM', 15, P.gr); S(770, y, String(Math.round(q?.load ?? 0)), 15, P.w, 2); S(771, y, '%', 15, P.gr); });
        const pen = (x: number, w: number, L: string[], cur: number): void => { R(x, 346, w, 174, P.bar); R(x + 2, 348, w - 20, 170, '#000000'); const t = Math.max(0, Math.min(L.length - 6, cur - 1)); for (let k = 0; k < 6 && t + k < L.length; k++) { const y = 348 + k * 28.3; if (t + k === cur) R(x + 2, y, w - 20, 28.3, P.ye); T(x + 5, y + 20, L[t + k].slice(0, Math.floor((w - 26) / 10.9)), 18, t + k === cur ? '#1c1a08' : P.kod); } const bh = Math.max(14, 170 * Math.min(1, 6 / Math.max(1, L.length))); R(x + w - 16, 348 + (170 - bh) * (L.length > 6 ? t / (L.length - 6) : 0), 14, bh, P.sep); };
        if (this.graph) { const src = this.live(); plot(0, 346, 800, 174, src, src.length, true); break; }
        const A1 = k2 < 0 ? L0 : L0.slice(0, k2), A2 = k2 < 0 ? ['$2'] : L0.slice(k2), bas = (L: string[]): number => Math.max(0, L.findIndex(l => /^\s*\$/.test(l)));
        const M = mdi ? (m.mdiText || '(MDI)').split('\n') : null, l1 = m.ch[0].line, l2 = m.ch[1].line;
        pen(0, 400, M && m.path === 1 ? M : A1, M && m.path === 1 ? Math.max(0, l1) : !mdi && l1 >= 0 && l1 < A1.length ? l1 : bas(A1)); pen(402, 398, M && m.path === 2 ? M : A2, M && m.path === 2 ? Math.max(0, l2) : !mdi && k2 >= 0 && l2 >= k2 ? l2 - k2 : 0); break;
      }
    }
    if (!mon) for (const q of o.slice(top0)) { if (q[0] === 'p') { for (let i = 1; i < q[3].length; i += 2) q[3][i] += 22; } else q[2] += 22; }
    // Giris, ipucu, durum, menu. Alana sigmayan ipucu ve alarm metni bir ust satirda acilir.
    R(0, 520, 800, 80, P.w); R(0, 523, 54, 25, P.inp); T(4, 541, 'Input:', 14, P.w); R(54, 523, 144, 25, P.inp2); T(60, 541, this.page === 'login' ? '' : this.buf.slice(-(this.shift ? 9 : 14)), 15, P.w); if (this.shift) T(194, 541, 'SHIFT', 12, P.ye, 2);
    const no = m.notes[0] && m.time - m.notes[0].t < 6 ? m.notes[0].s : '', hi = this.tips && this.hint ? this.hint : no, al = m.alarms[0], uz = al ? `${al.code}  ${al.text}` : hi.length > 28 ? hi : '';
    R(198, 523, 44, 25, P.hint); T(201, 541, 'Hint:', 14, P.w); R(242, 523, 212, 25, P.hint2); if (hi && hi !== uz) S(248, 541, hi.slice(0, 34), 13, '#0c2410'); if (uz) { R(0, 496, 800, 25, al ? '#b3180f' : P.hint2); S(8, 514, uz.slice(0, 112), 15, al ? P.w : '#0c2410'); }
    R(462, 523, 82, 25, m.state === 'Ready' ? P.st : m.state === 'Busy' ? '#2fae5b' : m.state === 'Not Ready' ? '#c2341f' : '#d99a12'); T(503, 541, `●${m.state}`, m.state.length > 6 ? 12 : 15, P.w, 1); R(549, 523, 86, 25, P.st); T(592, 541, m.mode === 'AUTO' ? 'Auto' : m.mode, 15, P.w, 1);
    R(635, 523, 93, 25, P.bar2); T(681, 540, [m.tg.sbk ? 'SBK' : '', m.tg.optskip ? 'SKIP' : '', m.tg.optstop ? 'M01' : ''].filter(Boolean).join(' '), 12, P.ink, 1); if (al) R(728, 523, 72, 25, '#d3261a'); T(764, 541, 'Alarm', 16, al ? P.w : P.ink, 1);
    const I = this.items().slice(this.more ? 8 : 0, this.more ? 16 : 8);
    for (let i = 0; i < 8; i++) { const it = I[i], x = i * 100 + 2; if (!it) continue; R(x, 551, 97, 47, P.skg); R(x, 551, 94, 44, P.sk); const w = wrap(it[0].replace('/', '/ '), 13); w.slice(0, 3).forEach((t, k) => S(x + 5, (w.length > 1 ? 569 : 578) + k * 16, t, 13, P.ink)); }
    if (this.more) T(1, 597, '◀', 11, P.ink); if (!this.more && this.items().length > 8) T(799, 597, '▶', 11, P.ink, 2);
    if (this.bright < 100) o.push(['r', 0, 0, 800, 600, `rgba(0,0,0,${(1 - this.bright / 100) * 0.8})`]);
    return o;
  }
  private pc: { s: string; t: GType; l: string[]; g: Seg[] | null } = { s: '', t: 'C', l: [], g: null };
  private progL(): string[] { if (this.pc.s !== this.m.prog || this.pc.t !== this.m.gtype) this.pc = { s: this.m.prog, t: this.m.gtype, l: this.m.prog.split('\n'), g: null }; return this.pc.l; }
  private live(): Seg[] { this.progL(); return (this.pc.g ??= tracePath(this.m.prog, this.sub, this.m.gtype).segs); }
}
const r3 = (v: number): number => Math.round(v * 1000) / 1000 + 0;
const wrap = (s: string, n: number): string[] => { const o: string[] = []; let l = ''; for (const w of s.split(' ')) { if ((l + ' ' + w).length > n) { o.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) o.push(l); return o; };
/** Sayfanin bagli oldugu menu. */
const MENU_OF: Record<string, string> = { wear: 'offset', length: 'offset', nose: 'offset', user: 'offset', shift: 'offset', partno: 'monitor', record: 'monitor', alarm: 'maintain', history: 'alarm', kernel: 'maintain', diag: 'maintain', plc: 'maintain', sys: 'maintain', login: 'maintain', auth: 'maintain', about: 'maintain', help: 'root' };
const UP: Record<string, string> = { find: 'prog', cyc: 'prog', block: 'prog', teach: 'prog', sim: 'prog', files: 'prog', wcs: 'offset', alarm: 'maintain', backup: 'maintain', usetime: 'maintain' };
/** SHIFT karakterleri pano fotografindan. */
export const SEC: Record<string, string> = { O: 'A', N: 'B', G: 'C', 7: '%', 8: '@', 9: '#', X: 'U', Y: 'V', Z: 'W', 4: '$', 5: ':', 6: '=', F: 'E', D: 'L', H: '[', 1: ']', 2: '<', 3: '>', M: 'I', S: 'J', T: 'K', '-': '+', 0: '\\', '.': ',', P: '(', Q: ')', R: '&', '/': '*', ';': '_' };
/** Hizli teshis sinyalleri. Adresler simulatore ozeldir. */
export const io = (m: Machine): [string, string, boolean][] => { const f = m.feeder; return [['X0.0', 'Acil duruş serbest', !m.estop], ['X0.1', 'Kapı kapalı', m.door < 0.02], ['X0.4', 'Hidrolik basınç', m.sysPress > 20], ['X0.5', 'Pens basıncı ≥ 18', m.press >= 18], ['X0.6', 'Hava basıncı', m.airP > 4], ['X0.7', 'Pano sıcaklığı < 50 °C', m.cabTemp < 50], ['X2.0', 'Pens kapalı', m.clamp > 0.95], ['X2.1', 'Pens açık', m.clamp < 0.05], ['X2.4', 'Yakalayıcı ileri', m.catcher > 0.95], ['X3.0', 'Fotosel', !f.phys.dirty && !!f.bar && f.front > -1300], ['X3.2', 'Magazin dolu', f.mag.length > 0], ['X3.4', 'Ray kilidi', f.phys.lock], ['X3.6', 'Besleyici kapağı', !f.lid], ['Y0.0', 'Fener mili çalış', m.sp.cmd > 0], ['Y0.2', 'Canlı takım çalış', m.lv.cmd > 0], ['Y1.0', 'Pens aç valfi', !m.clampCmd], ['Y1.2', 'Yakalayıcı valfi', m.tg.catcher], ['Y1.4', 'Bor yağı pompası', m.tg.coolant], ['Y1.5', 'Hava üfleme', m.tg.air], ['Y1.7', 'Kızak yağlama', !!m.lubeOn], ['Y2.0', 'Talaş konveyörü', m.tg.chip !== 0], ['Y2.1', 'Parça konveyörü', m.tg.belt], ['Y2.3', 'Yağ buharı toplayıcı', m.tg.mist], ['Y2.6', 'Kabin lambası', m.tg.light], ['Y3.0', 'Besleyici sür (M60)', f.st === 'suruyor']]; };
