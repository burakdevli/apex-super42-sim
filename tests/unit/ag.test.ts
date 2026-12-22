import { expect, it } from 'vitest';
import { meshStock } from '../../src/machining-csg/mesh.ts';
import { JOBS } from '../../src/cnc-core/programs.ts';
import { cycle, prepare } from './jobs.shared.ts';

/** Ucgen sarimi tepe normaliyle ayni yone bakmali; ters ucgen ekranda parcanin icini gosterir. */
it('stok ağı: bütün yüzler dışa bakar', () => {
  for (const j of JOBS.filter(q => ['ornek', 'saplama', 'flans'].includes(q.id))) {
    const m = prepare(j); cycle(m); for (let i = 0; i < 400; i++) m.tick(0.004);
    const g = meshStock(m.parts[0].stock, 60, 96), P = g.pos, N = g.nor; let ters = 0, top = 0;
    for (let i = 0; i < g.idx.length; i += 3) {
      const [a, b, c] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], A = Math.hypot(...n); if (A < 1e-4) continue;
      top += A; if (n[0] * (N[a] + N[b] + N[c]) + n[1] * (N[a + 1] + N[b + 1] + N[c + 1]) + n[2] * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) ters += A;
    }
    expect(ters / top, j.id).toBeLessThan(0.002);
  }
}, 30_000);
