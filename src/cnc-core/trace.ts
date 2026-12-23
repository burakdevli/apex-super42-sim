// Programin takim yolunu makineyi calistirmadan cikarir: 22TB simulasyon sayfasi ve 3B yol cizimi.
import type { GType } from './dialect.ts';
import { interpret, splitPaths, type P } from './gcode.ts';

export interface Seg { x0: number; z0: number; x1: number; z1: number; rapid: boolean; t: number; line: number; ch: 1 | 2 }
export const tracePath = (prog: string, sub: (o: number) => string | null, type: GType): { segs: Seg[]; err: string | null } => {
  const segs: Seg[] = [], L = prog.split('\n'); let err: string | null = null;
  splitPaths(prog).forEach((idx, k) => {
    if (!idx.length || err) return; let p: P = { x: 60, y: 0, z: 30, c: 0 }, t = 0, n = 0;
    const g = interpret(L, idx, { type, optSkip: () => false, pos: () => p, sub });
    try {
      for (let r = g.next(); !r.done && n++ < 20000; r = g.next()) {
        const s = r.value;
        if (s.k === 'tool') { t = s.t; p = { ...p, x: 60, z: 30 }; } else if (s.k === 'home') p = { ...p, x: 60, z: 30 };
        else if (s.k === 'move') {
          const e = { ...p, ...s.to };
          if (s.arc) { const A = s.arc; let q = p; for (let j = 1; j <= 16; j++) { const a = A.a0 + ((A.a1 - A.a0) * j) / 16, w = { ...e, x: 2 * (A.cx + A.r * Math.cos(a)), z: A.cz + A.r * Math.sin(a) }; segs.push({ x0: q.x, z0: q.z, x1: w.x, z1: w.z, rapid: false, t, line: s.line, ch: (k + 1) as 1 | 2 }); q = w; } }
          else if (e.x !== p.x || e.z !== p.z) segs.push({ x0: p.x, z0: p.z, x1: e.x, z1: e.z, rapid: s.rapid, t, line: s.line, ch: (k + 1) as 1 | 2 });
          p = e;
        }
      }
    } catch (e) { err = `Satır ${((e as { line?: number }).line ?? 0) + 1}: ${(e as Error).message}`; }
  });
  return { segs, err };
};
