import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import type { BufferGeometry } from 'three';
import { loadAssets } from '../../src/scene/assets.ts';

/** Uretilen her geometride ucgen sarimi, tepe normaliyle ayni yone bakmali. Ters ag ekranda parcanin icini gosterir. */
it('makine modeli: hiçbir geometri ters sarılmamış', async () => {
  vi.stubGlobal('fetch', async () => new Response(readFileSync('public/assets/machine.apx')));
  const { geos } = await loadAssets('x', () => {}), kotu: string[] = [];
  const oran = (g: BufferGeometry): number => {
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index!; let ters = 0, top = 0;
    for (let i = 0; i < I.count; i += 3) {
      const [a, b, c] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], d = (k: 'getX' | 'getY' | 'getZ', j: number): number => P[k](j) - P[k](a);
      const u = [d('getX', b), d('getY', b), d('getZ', b)], v = [d('getX', c), d('getY', c), d('getZ', c)], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const A = Math.hypot(...n), s = n[0] * (N.getX(a) + N.getX(b) + N.getX(c)) + n[1] * (N.getY(a) + N.getY(b) + N.getY(c)) + n[2] * (N.getZ(a) + N.getZ(b) + N.getZ(c)); top += A; if (s < 0) ters += A;
    }
    return ters / top;
  };
  for (const [k, g] of geos) for (const [l, q] of [['ince', g.hi], ['kaba', g.lo]] as const) if (q) { const r = oran(q); if (r > 0.05) kotu.push(`${k} ${l} ${(r * 100).toFixed(0)}%`); }
  expect(kotu).toEqual([]);
}, 60_000);
