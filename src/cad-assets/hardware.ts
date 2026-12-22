// ISO baglanti elemanlari. Basi +Z'de, oturma yuzeyi z = 0'da, saft -Z yonunde.
import type { Fastener } from '../spec/types.ts';
import { cut, cyl, fuse, hexPrism, rev, tr, box } from './kernel.ts';
import { geo } from './registry.ts';

// ISO 4762: d, bas capi, bas yuksekligi, alyan
const SHC: Record<number, [number, number, number, number]> = { 3: [5.5, 3, 2.5, 1.3], 4: [7, 4, 3, 3], 5: [8.5, 5, 4, 6], 6: [10, 6, 5, 10], 8: [13, 8, 6, 25], 10: [16, 10, 8, 49], 12: [18, 12, 10, 85], 16: [24, 16, 14, 210], 20: [30, 20, 17, 425] };
// ISO 4017: anahtar agzi, bas yuksekligi, tork
const HEX: Record<number, [number, number, number]> = { 6: [10, 4, 10], 8: [13, 5.3, 25], 10: [16, 6.4, 49], 12: [18, 7.5, 85], 16: [24, 10, 210], 20: [30, 12.5, 425], 24: [36, 15, 730] };

export const shc = (d: number, l: number): { geo: string; fast: Fastener } => {
  const [dk, k, s, tq] = SHC[d];
  return {
    geo: geo(`shc${d}x${l}`, () => fuse(
      cut(rev([[0, 0], [dk / 2, 0], [dk / 2, k * 0.88], [dk / 2 - k * 0.12, k], [0, k]]), hexPrism(s, k, k * 0.45)),
      rev([[0, 0.01], [d / 2, 0.01], [d / 2, -l + d * 0.12], [d / 2 - d * 0.12, -l], [0, -l]]))),
    fast: { std: 'ISO 4762 imbus civata', size: `M${d}x${l}`, tool: `${s} mm alyan`, torque: tq },
  };
};

export const hexBolt = (d: number, l: number): { geo: string; fast: Fastener } => {
  const [s, k, tq] = HEX[d];
  return {
    geo: geo(`hex${d}x${l}`, () => {
      const R = s / Math.sqrt(3);
      const head = hexPrism(s, k).intersect(rev([[0, 0], [R, 0], [R, k * 0.78], [s * 0.47, k], [0, k]]));
      return fuse(head, rev([[0, 0.01], [d / 2, 0.01], [d / 2, -l + d * 0.12], [d / 2 - d * 0.12, -l], [0, -l]]), cyl(d * 2.1, d * 0.17).translate([0, 0, -d * 0.17]));
    }),
    fast: { std: 'ISO 4017 altı köşe cıvata', size: `M${d}x${l}`, tool: `${s} mm anahtar`, torque: tq },
  };
};

/** ISO 7045 yildiz (PH) bombe basli vida: kabin saclarinda fotografta gorulen tip. */
export const panHead = (d: number, l: number): { geo: string; fast: Fastener } => ({
  geo: geo(`pan${d}x${l}`, () => {
    const dk = d * 2, k = d * 0.62;
    const head = rev([[0, 0], [dk / 2, 0], [dk / 2, k * 0.35], [dk * 0.44, k * 0.7], [dk * 0.3, k * 0.93], [0, k]]);
    const cross = fuse(box(d * 1.05, d * 0.26, k), box(d * 0.26, d * 1.05, k));
    return fuse(cut(head, tr(cross, 0, 0, k)), rev([[0, 0.01], [d / 2, 0.01], [d / 2, -l], [0, -l]]));
  }),
  fast: { std: 'ISO 7045 yıldız vida', size: `M${d}x${l}`, tool: d <= 4 ? 'PH2 tornavida' : 'PH3 tornavida', torque: d <= 4 ? 1.8 : 3.5 },
});

export const nut = (d: number): { geo: string; fast: Fastener } => {
  const s = HEX[d]?.[0] ?? d * 1.6, m = d * 0.84;
  return {
    geo: geo(`nut${d}`, () => {
      const R = s / Math.sqrt(3);
      return cut(hexPrism(s, m).intersect(rev([[0, 0], [s * 0.48, 0], [R, m * 0.18], [R, m * 0.82], [s * 0.48, m], [0, m]])), tr(cyl(d, m + 2), 0, 0, -1));
    }),
    fast: { std: 'ISO 4032 somun', size: `M${d}`, tool: `${s} mm anahtar`, torque: HEX[d]?.[2] ?? 10 },
  };
};
