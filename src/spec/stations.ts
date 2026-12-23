// 18 takim yuvasi. Kule 1: ustte 4 radyal + 4 eksenel canli (ER25), altta 5 torna. Kule 2: 5 delik (O25), alt alta.
// Dizilim FOTO (kabin ici, 23.12.2026). Brosur 4 kater yazar, makinede 5 kater takili: besinci yuva T18'dir.
// Yuva numaralari VARSAYIM. Araliklar fotograftaki oranlarin Y strokuna oturtulmasidir: 3x54 + 87 + 4x34 = 385.
import type { V3 } from './types.ts';

export type StKind = 'torna' | 'radyal' | 'eksenel' | 'delik';
export interface Station { no: number; kind: StKind; tower: 1 | 2; node: string; /** Kule referans noktasina (takim ucu, eksen) gore konum. */ o: V3; rot: V3; name: string }

export const LIVE = { boxX0: -31, boxFront: -65, axialZ: -90, radialX: 34, nose: 40 } as const;
/** Kule 2 blok on yuzu: standart takim boyu 80. */
export const T2_FRONT = 80;

/** Yuva araliklari (mm). Kule 2: 4x50 = 200, X2 stroku 220 icinde kalir; delik katerine 10 mm pay birakir. */
export const PITCH = { live: 54, turn: 34, hole: 50 } as const;
const ly = (k: number): number => 192.5 - PITCH.live * k, ty = (k: number): number => -56.5 - PITCH.turn * k;
export const STATIONS: Station[] = [
  ...[1, 2, 3, 4, 18].map((no, k): Station => ({ no, kind: 'torna', tower: 1, node: `ist${no}`, o: [0, ty(k), 0], rot: [0, 0, 0], name: `Torna kateri yuvası ${k + 1}` })),
  ...[0, 1, 2, 3].map((k): Station => ({ no: k + 5, kind: 'radyal', tower: 1, node: `ist${k + 5}`, o: [LIVE.radialX, ly(k), LIVE.boxFront + LIVE.nose], rot: [0, 90, 0], name: `Radyal canlı takım ${k + 1}` })),
  ...[0, 1, 2, 3].map((k): Station => ({ no: k + 9, kind: 'eksenel', tower: 1, node: `ist${k + 9}`, o: [LIVE.boxX0 - LIVE.nose, ly(k), LIVE.axialZ], rot: [0, 0, 0], name: `Eksenel canlı takım ${k + 1}` })),
  ...[0, 1, 2, 3, 4].map((k): Station => ({ no: k + 13, kind: 'delik', tower: 2, node: `ist${k + 13}`, o: [T2_FRONT, (2 - k) * PITCH.hole, 0], rot: [-90, 0, 0], name: `Delik takımı yuvası ${k + 1}` })),
];
/** Eksen sinirlari (dugum degeri, mm). X1 ve X2 yaricap yonunde. */
export const LIM = { z1: [-25, 210], x1: [-90, 135], y1: [-192.5, 192.5], z2: [0, 350], x2: [-110, 110] } as const;
