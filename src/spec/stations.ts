// 17 takim yuvasi. Kule 1: 4 torna + 4 radyal + 4 eksenel canli (ER25). Kule 2: 5 delik (O25).
// Duzen VARSAYIM; sayi ve olculer FOY. y ofsetleri toplami tam Y stroku: 3x41 + 82 + 3x60 = 385.
// 82 mm bosluk: radyal takim calisirken T4 kateri pens burnuna (R56) degmez.
import type { V3 } from './types.ts';

export type StKind = 'torna' | 'radyal' | 'eksenel' | 'delik';
export interface Station { no: number; kind: StKind; tower: 1 | 2; node: string; /** Kule referans noktasina (takim ucu, eksen) gore konum. */ o: V3; rot: V3; name: string }

export const LIVE = { boxX0: -31, boxFront: -65, axialZ: -90, radialX: 34, nose: 40 } as const;
/** Kule 2 blok on yuzu: standart takim boyu 80. */
export const T2_FRONT = 80;

const ty = (k: number): number => 192.5 - 41 * k, ly = (k: number): number => -12.5 - 60 * k;
export const STATIONS: Station[] = [
  ...[0, 1, 2, 3].map((k): Station => ({ no: k + 1, kind: 'torna', tower: 1, node: `ist${k + 1}`, o: [0, ty(k), 0], rot: [0, 0, 0], name: `Torna kateri yuvası ${k + 1}` })),
  ...[0, 1, 2, 3].map((k): Station => ({ no: k + 5, kind: 'radyal', tower: 1, node: `ist${k + 5}`, o: [LIVE.radialX, ly(k), LIVE.boxFront + LIVE.nose], rot: [0, 90, 0], name: `Radyal canlı takım ${k + 1}` })),
  ...[0, 1, 2, 3].map((k): Station => ({ no: k + 9, kind: 'eksenel', tower: 1, node: `ist${k + 9}`, o: [LIVE.boxX0 - LIVE.nose, ly(k), LIVE.axialZ], rot: [0, 0, 0], name: `Eksenel canlı takım ${k + 1}` })),
  ...[0, 1, 2, 3, 4].map((k): Station => ({ no: k + 13, kind: 'delik', tower: 2, node: `ist${k + 13}`, o: [T2_FRONT, 0, (k - 2) * 45], rot: [0, 0, 0], name: `Delik takımı yuvası ${k + 1}` })),
];
/** Eksen sinirlari (dugum degeri, mm). X1 ve X2 yaricap yonunde. */
export const LIM = { z1: [-25, 210], x1: [-90, 135], y1: [-192.5, 192.5], z2: [0, 350], x2: [-110, 110] } as const;
