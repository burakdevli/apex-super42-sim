// Syntec torna G kodu tipleri (Pr3201), ondalik kurali, kanal bekleme ve program alarmlari.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emit, fromC, gof, gsay, GTAB, GTYPES, toC, type GType } from '../../src/cnc-core/dialect.ts';
import { checkProgram, dotless, GErr, interpret, splitPaths, type P, type Step } from '../../src/cnc-core/gcode.ts';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { Sim } from '../../src/cnc-core/sim.ts';
import { tracePath } from '../../src/cnc-core/trace.ts';
import { ALARMS, MLC_STD } from '../../src/spec/alarms.ts';

/** Programi makinesiz yurutur; konumu adimlardan izler. */
const steps = (text: string, type: GType = 'C', subs: Record<number, string> = {}): Step[] => {
  const L = text.split('\n'), o: Step[] = []; let p: P = { x: 50, y: 0, z: 10, c: 0 };
  const g = interpret(L, splitPaths(text)[0], { type, optSkip: () => false, pos: () => p, sub: n => subs[n] ?? null });
  for (let r = g.next(); !r.done && o.length < 5000; r = g.next()) { o.push(r.value); if (r.value.k === 'move') p = { ...p, ...r.value.to }; } return o;
};
const moves = (text: string, type?: GType): Extract<Step, { k: 'move' }>[] => steps(text, type).filter(s => s.k === 'move');
const code = (text: string, type?: GType, subs?: Record<number, string>): string => { try { steps(text, type, subs); return ''; } catch (e) { if (e instanceof GErr) return e.code; throw e; } };

describe('G kodu tipi (Pr3201)', () => {
  it('tablo tersinirdir ve bilinen örnekler doğrudur', () => {
    for (const t of GTYPES) for (const r of GTAB) { const g = fromC(t, r.c); if (g !== null) expect(toC(t, g)).toBe(r.c); }
    expect([toC('A', 71), toC('A', 21), toC('A', 98), toC('A', 50), toC('B', 71), toC('B', 21), toC('B', 95)]).toEqual([73, 71, 94, 92, 73, 71, 95]); expect(gof('A', 78)).toBe('G76'); expect(gof('A', 98)).toBe('–');
    expect(toC('C', 32)).toBeNull(); expect(toC('A', 33)).toBeNull(); expect(gsay('G73 ile kaba, G72 ile finiş', 'A')).toBe('G71 ile kaba, G70 ile finiş');
  });
  it('emit yoruma dokunmaz ve zincirleme çevirmez', () => {
    expect(emit('G71 G40 G97 G95 G80 (G71 METRIK)', 'A')).toBe('G21 G40 G97 G99 G80 (G71 METRIK)'); expect(emit('G98 G83 Z-16. R-2.', 'A')).toBe('G83 Z-16. R-2.'); expect(emit('G21 X10. ; G21', 'A')).toBe('G92 X10. ; G21');
  });
  it('bütün örnek programlar üç tipte aynı takım yolunu verir', () => {
    for (const j of JOBS) { const c = tracePath(j.prog, () => null, 'C'); expect(c.err).toBeNull(); expect(c.segs.length).toBeGreaterThan(20); for (const t of ['A', 'B'] as const) { expect(emit(j.prog, t)).not.toBe(j.prog); expect(tracePath(emit(j.prog, t), () => null, t)).toEqual(c); } }
  });
  it('örnek programlar yanlış tipte aynı yolu vermez', () => { for (const j of JOBS) expect(tracePath(j.prog, () => null, 'A')).not.toEqual(tracePath(j.prog, () => null, 'C')); });
});

describe('ondalık nokta', () => {
  it('noktasız ölçü 0,001 mm, noktasız mm/dev ilerleme 0,001 mm', () => {
    const [a, b, c, d] = moves('G95\nG01 X20. F0.2\nX20\nZ-5000 F150\nG94 X10. F150'); expect(a).toMatchObject({ to: { x: 20 }, f: 0.2 }); expect(b.to.x).toBeCloseTo(0.02, 9); expect(c).toMatchObject({ to: { z: -5 }, f: 0.15, perRev: true }); expect(d).toMatchObject({ f: 150, perRev: false });
    expect(steps('G04 P500').find(s => s.k === 'dwell')).toMatchObject({ t: 0.5 }); expect(steps('G04 X0.5').find(s => s.k === 'dwell')).toMatchObject({ t: 0.5 }); expect(code('G04 P0.5')).toBe('COR-023');
  });
  it('Q8.0 ile Q8000 aynı gagayı verir', () => { const h = (q: string): Step[] => moves(`G95 F0.1\nG00 X0. Z2.\nG76 R1.\nG76 Z-20. Q${q} F0.12`); expect(h('8.0')).toEqual(h('8000')); expect(h('8.').length).toBe(7); });
  it('noktasız diş hatvesi 0,0001 mm/dev, noktasız kılavuz hatvesi 0,001 mm/dev', () => {
    const h = (s: string): number[] => moves(s).filter(q => q.f && q.perRev).map(q => q.f as number);
    expect(h('G97 S500 M03\nG00 X20. Z2.\nG33 Z-10. F15000').at(-1)).toBeCloseTo(1.5, 9); expect(h('G97 S500 M03\nG00 X20. Z2.\nG33 Z-10. F1.5').at(-1)).toBeCloseTo(1.5, 9);
    expect(h('G97 S500 M03\nG00 X20. Z2.\nG21 X18. Z-10. F15000')).toContain(1.5); expect(h('G97 S500 M03\nG00 X0. Z5.\nG84 Z-10. R-3. F500')).toContain(0.5);
  });
  it('noktasız ölçüleri bulur; sayaç, bekleme ve sıfırı saymaz', () => { expect(dotless('G00 X20 Z0\nG28 U0 W0\nG04 P200\nG73 P10 Q20 U0.4\nM98 P7000 L2\nG01 Z-5')).toEqual([{ line: 0, w: 'X20' }, { line: 5, w: 'Z-5' }]); for (const j of JOBS) expect(dotless(j.prog)).toEqual([]); });
  it('T01 aynı numaralı ofseti, T0305 beşinci ofseti seçer', () => { expect(steps('T01').find(s => s.k === 'tool')).toMatchObject({ t: 1, o: 1 }); expect(steps('T0305').find(s => s.k === 'tool')).toMatchObject({ t: 3, o: 5 }); });
});

describe('delik çevrimi', () => {
  const z = (s: string): (number | undefined)[] => moves(s).map(m => m.to.z);
  it('R başlangıç seviyesinden ölçülür; G98 başlangıca, G99 R seviyesine döner', () => {
    expect(z('G94\nG00 X27. Z3.\nG98 G83 Z-16. R-2. F160.')).toEqual([3, 1, -16, 1, 3]); expect(z('G94\nG00 X27. Z3.\nG99 G83 Z-16. R-2. F160.')).toEqual([3, 1, -16, 1]);
    expect(moves('G94\nG00 X27. Z3.\nG99 G83 Z-16. R-2. F160. C0.\nC90.\nG80\nC180.').filter(m => m.to.z === -16).length).toBe(2);
  });
  it('Q ile gagalar, P ile dipte bekler, K ile tekrarlar', () => {
    expect(z('G94\nG00 X27. Z3.\nG99 G83 Z-9. R-2. Q5. F160.')).toEqual([3, 1, -4, 1, -3.5, -9, 1]); expect(steps('G94\nG00 X27. Z3.\nG83 Z-9. R-2. P1.5 F160.').find(s => s.k === 'dwell')).toMatchObject({ t: 1.5 });
    expect(moves('G94\nG00 X27. Z3. C0.\nG99 G83 Z-9. R-2. F160. H90. K4').map(m => m.to.c).filter(c => c !== undefined)).toEqual([0, 90, 180, 270, 360]);
  });
  it('yanlış R ve eksik Z alarm verir', () => { expect(code('G94\nG00 Z3.\nG83 Z-5. R-9. F100.')).toBe('MAR-011'); expect(code('G94\nG00 Z3.\nG83 C90. F100.')).toBe('MAR-012'); });
});

describe('program alarmları', () => {
  const T: [string, string, GType?][] = [
    ['X', 'COM-003'], ['G01 #1', 'COM-003'], ['Ş10', 'COM-027'], ['G32 Z-5. F1.', 'COR-070'], ['G33 Z-5. F1.', 'COR-070', 'A'], ['G70', 'COR-100'], ['G74 P1 Q2', 'COR-100'], ['G65 P1', 'COR-100'], ['G01 X10.', 'COR-030'],
    ['G95\nG02 X20. Z10. R1. F0.1', 'COR-024'], ['G95\nG02 X20. Z0. R0. F0.1', 'COR-007'], ['G95\nG02 X20. Z0. I1. K1. F0.1', 'COR-008'], ['M98 P77', 'COR-002'], ['M99 P5', 'COR-017'],
    ['G95 F0.2\nG73 P10 Q20', 'COR-207'], ['G95 F0.2\nN10 G00 X8.\nG73 P10 Q20', 'COR-010'], ['G73 U1. R0.5 H3', 'MAR-018'], ['G04.1 P1 Q13', 'COR-144'], ['G78 P020060 Q0.05 R0.05\nG78 X9.85 F1.75', 'MAR-019'], ['G00 X8.\nG78 X9.85 Z-16. P1.073 Q0.2 F1.75', 'MAR-021'],
    ['G95 F0.2\nG00 X30. Z1.\nG73 P10 Q20\nN10 G00 X10.\nG01 Z-5.\nX8.\nN20 X30.', 'MAR-002'], ['G95 F0.2\nG00 X20. Z1.\nG73 P10 Q20\nN10 G00 X10.\nG01 Z-5.\nN20 X30.', 'MAR-005'],
  ];
  for (const [p, c, t] of T) it(`${p.split('\n').pop()} → ${c}`, () => { expect(code(p, t)).toBe(c); expect(ALARMS[c]).toBeTruthy(); });
  it('alt program: M99 yoksa COR-019, M99 P ile N satırına döner, H ile ortadan başlar', () => {
    expect(code('M98 P1', 'C', { 1: 'G00 X5.' })).toBe('COR-019'); expect(code('M98 P1', 'C', { 1: 'M98 P1\nM99' })).toBe('COR-011');
    const x = (t: string, s: string): (number | undefined)[] => steps(t, 'C', { 1: s }).flatMap(q => q.k === 'move' ? [q.to.x] : []); expect(x('M98 P1 L2\nG00 X9.', 'G00 X5.\nM99')).toEqual([5, 5, 9]); expect(x('M98 P1\nG00 X9.\nN7 X8.', 'G00 X5.\nM99 P7')).toEqual([5, 8]); expect(x('M98 P1 H2\nG00 X9.', 'G00 X5.\nN2 X6.\nM99')).toEqual([6, 9]);
  });
  it('// ve ; açıklama başlatır', () => { expect(checkProgram('G00 X1. // çap\nG01 Z1. ; ölçü')).toEqual([]); });
  it('kaynaktaki her Syntec kodu katalogdadır; uydurma numara yoktur', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : /\.ts$/.test(e.name) && e.name !== 'alarms.ts' ? [join(d, e.name)] : []), bad = new Set<string>(); let n = 0;
    for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(/\b(?:(OP|MOT|SPD|COM|COR|MAR|MLC)-(\d{3})|AL-[0-9][0-9A-F]{1,2})\b/g)) { n++; if (m[1] === 'MLC' ? +m[2] < 100 && !MLC_STD[m[0]] : !ALARMS[m[0]]) bad.add(m[0]); }
    expect(n).toBeGreaterThan(40); expect([...bad]).toEqual([]);
  });
});

describe('makinede', () => {
  const run = (s: Sim, t: number, u: () => boolean = () => false): void => { for (let i = 0; i < t / 0.004 && !u(); i++) s.m.tick(0.004); };
  const mdi = (s: Sim, text: string): void => { s.m.mode = 'MDI'; s.m.mdiText = text; expect(s.m.start()).toBeNull(); run(s, 30, () => s.m.state !== 'Busy'); };
  const auto = (text: string): Sim => { const s = new Sim(); s.m.prog = text; expect(s.m.start()).toBeNull(); run(s, 60, () => s.m.state !== 'Busy'); return s; };
  it('G04.1: aynı sırada buluşur; sıra veya sayı uyuşmazsa COR-137', () => {
    const ok = auto('$1\nG04 X0.5\nG04.1 P1\nG04.1 P2\nM30\n$2\nG04.1 P1\nG04 X0.5\nG04.1 P2\nM99'); expect(ok.m.alarms).toEqual([]); expect(ok.m.cyc.last).toBeGreaterThan(1);
    for (const p of ['$1\nG04.1 P1\nM30\n$2\nG04.1 P2\nM99', '$1\nG04.1 P1\nM30\n$2\nM99', 'G04.1 P1\nM30']) expect(auto(p).m.alarms.map(a => a.code)).toEqual(['COR-137']);
  });
  it('M98 dosya listesindeki alt programı çağırır', () => { const s = new Sim(); s.files.set('O0055', 'G04 X0.2\nM99'); mdi(s, 'M98 P55 L2'); expect(s.m.alarms).toEqual([]); expect(s.m.cyc.last).toBeGreaterThan(0.4); mdi(s, 'M98 P56'); expect(s.m.alarms[0].code).toBe('COR-002'); });
  it('Pr3201 değişince yalnız değişmemiş örnekler çevrilir', () => {
    const s = new Sim(); s.files.set('O7777', 'G71\nM30'); s.files.set('O2000', '(BENIM)\nM30'); const c = s.files.get('O1000')!;
    expect(s.cmd({ k: 'gtip', v: 'A' })).toMatch(/Pr3201 = 2 .*O2000, O7777/); expect(s.files.get('O1000')).toBe(emit(c, 'A')); expect(s.m.prog).toBe(emit(c, 'A')); expect([s.files.get('O7777'), s.files.get('O2000')]).toEqual(['G71\nM30', '(BENIM)\nM30']); expect(s.snap().gtype).toBe('A');
    s.cmd({ k: 'job', id: 'pim' }); expect(s.m.prog).toContain('G71 P10 Q20'); s.cmd({ k: 'gtip', v: 'C' }); expect(s.m.prog).toContain('G73 P10 Q20'); s.m.start(); expect(s.cmd({ k: 'gtip', v: 'A' })).toMatch(/Çevrim sürerken/); expect(s.m.gtype).toBe('C');
  });
  it('22TB: çevrim ekleme ve düzeltme seçili tipte yazar', () => {
    for (const [t, g] of [['C', 'G78'], ['A', 'G76'], ['B', 'G76']] as const) {
      const s = new Sim(), H = s.hmi; s.cmd({ k: 'gtip', v: t }); H.go('prog'); H.crow = 3; const put = (n: string): void => H.items().find(i => i?.[0] === n)![1](); put('CanCycle'); for (let i = 0; i < 4; i++) put('Next Cycle'); put('Insert');
      expect(H.lines.slice(4, 6)).toEqual([`${g} P020060 Q0.06 R0.04`, `${g} X9.85 Z-16. P1.073 Q0.25 F1.75`]); H.go('cyc'); put('Edit'); H.buf = '9.8'; s.cmd({ k: 'key', id: 'enter', on: true }); put('Edit'); expect(H.lines[5]).toBe(`${g} X9.8 Z-16. P1.073 Q0.25 F1.75`);
    }
  });
  it('sürücü numarası: çarpışma AL-521, aşırı yük AL-202, sıcak pano AL-100', () => {
    const s = new Sim(); s.m.sp.load = 400; run(s, 0.004); expect(s.m.alarms.find(a => a.code === 'SPD-009')?.drv).toBe('AL-202'); s.m.reset(); s.m.cabTemp = 64; run(s, 0.02); expect(s.m.alarms.find(a => a.code === 'MOT-009')?.drv).toBe('AL-100'); expect(s.m.state).toBe('Not Ready');
    const c = new Sim(); c.cmd({ k: 'job', id: 'pim' }); c.m.prog = c.m.prog.replace('G00 X22. Z0.', 'G00 X22. Z0.\nX-1.6'); c.m.start(); run(c, 60, () => c.m.state !== 'Busy'); expect(c.m.alarms.find(a => a.code === 'MOT-023')?.drv).toBe('AL-521');
  });
  it('enerji kesintisi: APF açıkken OP-072, kapalıyken OP-023', () => {
    for (const [apf, k] of [[true, 'OP-072'], [false, 'OP-023']] as const) { const s = new Sim(); s.m.tg.apf = apf; s.m.start(); run(s, 1); s.m.setPower(false); s.m.setPower(true); expect(s.m.alarms.map(a => a.code)).toEqual([k]); s.m.reset(); expect(s.m.alarms).toEqual([]); }
    const s = new Sim(); s.m.setPower(false); s.m.setPower(true); expect(s.m.alarms).toEqual([]);
  });
});
