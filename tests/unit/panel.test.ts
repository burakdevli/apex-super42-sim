import { describe, expect, it } from 'vitest';
import { Machine } from '../../src/cnc-core/machine.ts';
import { Sim } from '../../src/cnc-core/sim.ts';
import { CTLS } from '../../src/spec/panel.ts';

const run = (s: Sim, t: number): void => { for (let i = 0; i < t / 0.004; i++) s.m.tick(0.004); };
/** Zaman, ipucu ve not disindaki butun durum. */
const sig = (s: Sim): string => { const q = s.snap() as Record<string, unknown>; for (const k of ['t', 'note', 'cyc', 'oil', 'cab', 'lube', 'chipFill', 'press', 'sys', 'load', 'lload', 'eff']) delete q[k]; s.hmi.tips = false; return JSON.stringify(q) + JSON.stringify(s.screen().filter(o => !(o[0] === 't' && /^\d\d:\d\d:\d\d$/.test(o[3])))); };
const tap = (s: Sim, id: string): void => { s.cmd({ k: 'key', id, on: true }); run(s, 0.1); s.cmd({ k: 'key', id, on: false }); };
const mode = (id: string) => (s: Sim): void => tap(s, id);
const CTX: Record<string, (s: Sim) => void> = {
  taban: () => {}, jog: s => { mode('jog')(s); s.m.ax.x1 = 50; s.m.ax.z1 = 100; s.m.ax.y1 = 0; }, jogC: s => { mode('jog')(s); s.m.sp.cax = true; run(s, 1); }, duzenle: s => { tap(s, 'prog'); tap(s, 'down'); tap(s, 'right'); tap(s, 'right'); }, ofset: s => { tap(s, 'offset'); tap(s, 'down'); tap(s, 'k_5'); },
  kule2: s => tap(s, 'selB'), kapali: s => tap(s, 'poff'), jogMil: s => { mode('jog')(s); tap(s, 'spcw'); run(s, 1); }, calisan: s => { s.cmd({ k: 'key', id: 'start', on: true }); run(s, 3); }, mpg: s => { mode('mpg')(s); tap(s, 'jxm'); }, alarm: s => { s.m.alarm('TEST', 'x', 'y', false); }, koordinat: s => tap(s, 'pos'), menu2: s => { tap(s, 'prog'); tap(s, 'sk_F1'); }, bakim: s => { tap(s, 'sk_geri'); tap(s, 'sk_geri'); },
};

describe('pano: ölü buton yok', () => {
  it('her kontrol en az bir durumda makineyi veya ekranı değiştirir', () => {
    const dead: string[] = [];
    for (const c of CTLS) {
      let live = '';
      for (const [n, set] of Object.entries(CTX)) {
        const a = new Sim(), b = new Sim(); set(a); set(b); a.cmd({ k: 'key', id: c.id, on: true }); run(a, 0.1); run(b, 0.1); if (sig(a) !== sig(b)) { live = n; break; }
        a.cmd({ k: 'key', id: c.id, on: false }); if (sig(a) !== sig(b)) { live = n; break; }
      }
      if (!live) dead.push(c.id);
    }
    expect(CTLS.length).toBeGreaterThan(100); expect(dead).toEqual([]);
  });
  it('22TB menü ağacındaki her yazılım tuşu bir iş yapar', () => {
    const dead: string[] = [], seen = new Set<string>(); const paths: string[][] = [[]];
    const build = (p: string[]): Sim => { const s = new Sim(); s.hmi.menu = 'root'; for (const q of p) { const [m, i] = q.split('|'); s.hmi.menu = m; s.hmi.items()[+i]?.[1](); } return s; };
    while (paths.length) {
      const p = paths.pop()!, s0 = build(p), menu = s0.hmi.menu; if (seen.has(menu + s0.hmi.page)) continue; seen.add(menu + s0.hmi.page);
      s0.hmi.items().forEach((it, i) => {
        if (!it) return; let ok = false;
        for (const pre of [() => {}, (s: Sim) => { s.hmi.crow = 3; s.hmi.buf = '4'; }, (s: Sim) => { s.hmi.level = 'Machine'; s.hmi.buf = '4321'; s.m.use.power = 99; s.m.cyc.sum = 9; s.hmi.saved = JSON.stringify({ o: s.m.offsets.map(o => ({ ...o, x: 1 })), w: s.m.wcs, s: s.m.shift, p: s.m.plc }); }, (s: Sim) => { s.hmi.find = 'G00'; s.hmi.crow = s.hmi.lines.findIndex(l => l.startsWith('G00')); s.hmi.ccol = 0; s.hmi.buf = 'G01'; }, (s: Sim) => { s.hmi.crow = s.hmi.lines.findIndex(l => l.startsWith('G76 Z')); s.hmi.clip = ['G04 P1']; s.hmi.mark = [2, 3]; s.hmi.undo = [['X']]; s.hmi.arcMid = [1, 1]; s.m.rel.x1 = 5; s.m.rel.z1 = 5; }, (s: Sim) => { s.hmi.folder = 'NCFILES'; s.files.set('O7777', 'M30'); s.hmi.buf = ''; s.hmi.page = s.hmi.menu === 'files' ? 'files' : s.hmi.page; }, (s: Sim) => { tap(s, 'mdi'); s.m.mdiText = 'X'; if (s.hmi.menu === 'alarm') s.hmi.page = 'history'; }, (s: Sim) => { if (s.hmi.sim) { s.hmi.sim.i = 5; s.hmi.sim.run = false; } s.m.mount(2, null); s.m.offsets.forEach(o => { o.wx = 0.1; }); }]) {
          const a = build(p), b = build(p); pre(a); pre(b); const x = (s: Sim): string => sig(s) + JSON.stringify([s.hmi.level, s.hmi.codes, s.hmi.saved, s.hmi.clip, s.hmi.mark, s.hmi.arcMid, s.hmi.lines, [...s.files.keys()], s.hmi.buf, s.hmi.sim?.run, s.hmi.fav, s.m.use, s.m.cyc.sum, s.m.rel, s.m.offsets, s.dnc, s.m.wcs, s.out.length]);
          a.hmi.items()[i]![1](); if (x(a) !== x(b)) { ok = true; if (a.hmi.menu + a.hmi.page !== menu + s0.hmi.page && p.length < 4) paths.push([...p, `${menu}|${i}`]); break; }
        }
        if (!ok) dead.push(`${menu}/${it[0]}`);
      });
    }
    expect(seen.size).toBeGreaterThan(20); expect(dead).toEqual([]);
  });
});

it('ana şalter enerjiyi keser; açılmadan kontrol açılmaz, açılınca kendiliğinden gelmez', () => {
  const m = new Machine(); expect(m.power).toBe(true);
  expect(m.mainSwitch()).toBeNull(); expect(m.power).toBe(false);
  expect(m.press_('pon', true)).toMatch(/Ana şalter/); expect(m.power).toBe(false);
  m.mainSwitch(); expect(m.power).toBe(false); expect(m.press_('pon', true)).toBeNull(); expect(m.power).toBe(true);
});

it('Monitor sayfası panel fotoğrafındaki gibi iki kanalı birlikte gösterir ve kesilen satırı yazar', () => {
  const s = new Sim(), yaz = (): string[] => s.screen().filter(o => o[0] === 't').map(o => String(o[3])); s.cmd({ k: 'job', id: 'burc' });
  for (const t of ['X1', 'Y1', 'Z1', 'C1', 'X2', 'Z2', '$1', '$2', 'Loading Rate', 'Interrupt Line NO.', 'SpindleStatus', '6th Spindle']) expect(yaz()).toContain(t);
  const I = s.hmi.items(); expect([0, 1, 2, 3, 4, 5, 6, 7].map(i => I[i]?.[0] ?? '')).toEqual(['Edit', '', '', 'Param. Set', 'Tool Wear Set', '', 'Work Record', 'Clear Accum. Cycle Time']);
  expect(['x1', 'y1', 'z1', 'c', 'x2', 'z2'].map(a => s.m.axLoad(a as 'x1'))).toEqual([0, 25, 3, 0, 7, 2]);
  tap(s, 'start'); run(s, 12); expect(s.m.state).toBe('Busy'); const satir = s.m.ch[0].line + 1; expect(satir).toBeGreaterThan(1); expect(s.m.brk[0]).toBe(0);
  tap(s, 'reset'); run(s, 0.1); expect(s.m.brk[0]).toBeGreaterThanOrEqual(satir); expect(yaz()).toContain(String(s.m.brk[0]));
});

it('merkezi yağlama etikete uyar: 30 dakikada bir 15–20 saniye', () => {
  const m = new Machine(); expect(m.plc.yagla).toBe(30); expect(m.plc.yagsure).toBeGreaterThanOrEqual(15); expect(m.plc.yagsure).toBeLessThanOrEqual(20);
});

it('MDI satırı seçili kanalın kulesini yürütür', () => {
  const s = new Sim(), a = s.m.ax, x1 = a.x1; tap(s, 'selB'); tap(s, 'mdi'); s.m.mdiText = 'G00 X30. Z60.\nG04 X2.\nM30'; tap(s, 'start'); run(s, 1.5);
  expect(s.m.ch[1].line).toBe(1); expect(s.m.work(s.m.ch[1])).toMatchObject({ x: 30, z: 60 }); expect(a.x1).toBe(x1); run(s, 3); expect(s.m.state).toBe('Ready');
  s.m.mdiText = 'T0101'; tap(s, 'start'); run(s, 0.5); expect(s.m.alarms[0]?.code).toBe('MLC-107');
});
