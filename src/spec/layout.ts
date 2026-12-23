// Makine yerlesimi (mm). Dunya: +X fener mili ekseni (aynadan disari), +Y yukari, +Z operator yonu.
// Dis olculer FOY (3785 x 1980 x 2210); ic yerlesim fotografsiz oldugu icin VARSAYIM, stroklar FOY.
export const BODY = { x0: -1000, x1: 1000, z0: -990, z1: 990, top: 2210, step: 2000, deck: 530 } as const;
/** Fener mili ekseni. */
export const AX = { y: 1150, z: 350 } as const;
/** Pens on yuzeyi: torna Z sifirinin makine karsiligi. */
export const FACE_X = -170;
/** Fener mili kutusunun boyu (FOTO 26–28): arkasinda kasnak, fren diski, silindir ve sizinti kutusu sirayla kapiya kadar dizilir. */
export const HEAD = { x0: -600, x1: -290 } as const;
/** Cekme borusunun arka ucu; sol kapidaki acikliktan disari tasar (FOTO 24, 27). */
export const TUBE_X = -1085;
/** Kule 1: canli takim kutusu + 5 torna kateri. Strok FOY: Y385 X225 Z235. */
export const T1 = { strokeX: 225, strokeY: 385, strokeZ: 235, railY: 700, railZ: [-150, -530], railX: [-360, 530], screwZ: -340 } as const;
/** Kule 2: 5 delik takimi, sag onde dik kolon (FOTO). X2 dikeydir. Strok FOY: X220 Z350. */
export const T2 = { strokeX: 220, strokeZ: 350, railY: 700, railZ: [355, 645], railX: [20, 720], screwZ: 500 } as const;
/** Robust besleyici govdesi, x yonunde. */
export const FEED = { x0: -3420, x1: -1120, slide: 500 } as const;
export const BAR_LEN = 750;
