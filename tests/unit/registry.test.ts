import { describe, expect, it } from 'vitest';
import { eul, mapAxis, AX_ROT } from '../../src/cad-assets/common.ts';
import { dirRot } from '../../src/cad-assets/registry.ts';
import type { V3 } from '../../src/spec/types.ts';

const rad = (v: V3): V3 => v.map(x => x * Math.PI / 180) as V3;
const near = (a: V3, b: V3): void => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));

describe('yön dönüşümleri', () => {
  it('cıvata başı istenen yöne bakar', () => {
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as V3[]) near(eul(rad(dirRot(d)), [0, 0, 1]), d);
  });
  it('mapAxis, AX_ROT ile aynı dönüşümü verir', () => {
    for (const a of ['x', 'y', 'z'] as const) near(eul(rad(AX_ROT[a]), [3, 5, 7]), mapAxis(a, [0, 0, 0], 3, 5, 7));
  });
});
