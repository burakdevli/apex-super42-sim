// Kona M28-12 teknik resmi (A3 yatay, 420 x 297 birim). Cizgiler islenen isin profilinden (programs.ts) uretilir; olcu yazilari kaynak cizimdeki degerlerdir.
import { JOB, TIRTIL_S } from '../cnc-core/programs.ts';

type P = [number, number];
const n2 = (v: number): string => v.toFixed(2), H = 3.6, D = Math.PI / 180;
const line = (...p: P[]): string => p.map(([x, y], i) => `${i ? 'L' : 'M'}${n2(x)} ${n2(y)}`).join('');
/** Ok ucu: (x, y) noktasina a acisindan gelir. */
const ok = (x: number, y: number, a: number): string => `${line([x, y], [x - 3 * Math.cos(a - 0.17), y - 3 * Math.sin(a - 0.17)], [x - 3 * Math.cos(a + 0.17), y - 3 * Math.sin(a + 0.17)])}Z`;
const yaz = (x: number, y: number, t: string, o: { r?: number; a?: 'start' | 'middle' | 'end'; h?: number; c?: string } = {}): string => `<text x="${n2(x)}" y="${n2(y)}" font-size="${o.h ?? H}" style="text-anchor:${o.a ?? 'middle'}"${o.c ? ` class="${o.c}"` : ''}${o.r ? ` transform="rotate(${o.r} ${n2(x)} ${n2(y)})"` : ''}>${t}</text>`;
const boya = (d: string, oklar: string, t: string, k?: boolean): string => `<g class="olc${k ? ' kritik' : ''}"><path d="${d}"/><path d="${oklar}" class="ok"/>${t}</g>`;
/** Yatay olcu: a ve b uzatma cizgilerinin basladigi noktalar. */
const yatay = (a: P, b: P, y: number, t: string, k?: boolean): string => {
  const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])], w = t.length * H * 0.6, dar = x1 - x0 < w + 5, u = (p: P): string => { const s = Math.sign(y - p[1]); return line([p[0], p[1] + s], [p[0], y + s * 1.5]); };
  return boya(u(a) + u(b) + (dar ? line([x0 - 5, y], [x1 + 4 + w, y]) : line([x0, y], [x1, y])), dar ? ok(x0, y, 0) + ok(x1, y, Math.PI) : ok(x0, y, Math.PI) + ok(x1, y, 0), dar ? yaz(x1 + 4 + w / 2, y - 1, t) : yaz((x0 + x1) / 2, y - 1, t), k);
};
const dikey = (a: P, b: P, x: number, t: string, k?: boolean): string => {
  const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])], w = t.length * H * 0.6, dar = y1 - y0 < w + 5, u = (p: P): string => { const s = Math.sign(x - p[0]); return line([p[0] + s, p[1]], [x + s * 1.5, p[1]]); };
  return boya(u(a) + u(b) + (dar ? line([x, y0 - 5], [x, y1 + 4 + w]) : line([x, y0], [x, y1])), dar ? ok(x, y0, Math.PI / 2) + ok(x, y1, -Math.PI / 2) : ok(x, y0, -Math.PI / 2) + ok(x, y1, Math.PI / 2), dar ? yaz(x - 1, y1 + 4 + w / 2, t, { r: -90 }) : yaz(x - 1, (y0 + y1) / 2, t, { r: -90 }), k);
};
/** Kilavuz cizgisi: uc p, kirilma q, yazi q'nun yaninda. */
const kilavuz = (p: P, q: P, t: string): string => { const s = q[0] >= p[0] ? 1 : -1, w = t.length * H * 0.6 + 2; return boya(line(p, q, [q[0] + s * w, q[1]]), ok(p[0], p[1], Math.atan2(p[1] - q[1], p[0] - q[0])), yaz(q[0] + (s * w) / 2, q[1] - 1, t)); };
/** Aci yayi: merkez m, yaricap r, a0'dan a1'e (derece, ekranda saat yonu). */
const aci = (m: P, r: number, a0: number, a1: number, t: string, ty: P): string => { const q = (a: number): P => [m[0] + r * Math.cos(a * D), m[1] + r * Math.sin(a * D)], A = q(a0), B = q(a1); return boya(`${line(m, [m[0] + (r + 2) * Math.cos(a0 * D), m[1] + (r + 2) * Math.sin(a0 * D)])}${line(m, [m[0] + (r + 2) * Math.cos(a1 * D), m[1] + (r + 2) * Math.sin(a1 * D)])}M${n2(A[0])} ${n2(A[1])}A${r} ${r} 0 0 1 ${n2(B[0])} ${n2(B[1])}`, '', yaz(ty[0], ty[1], t)); };

export const konaSvg = (kimlik = 'k'): string => {
  const j = JOB.get('kona')!, L = j.len, TIR = TIRTIL_S;
  /** Gorunus: sol kenar x0, eksen y0, olcek k. Burun sagda. (s, cap, yon) -> kagit. */
  const gor = (x0: number, y0: number, k: number) => (s: number, d: number, sg = 1): P => [x0 + (L - s) * k, y0 - (sg * d * k) / 2];
  const cevre = (q: (s: number, d: number, sg?: number) => P, sg: number): string => `${line(...j.out.map(([s, d]) => q(s, d, sg)), ...[...j.bore].reverse().map(([s, d]) => q(s, d, sg)))}Z`;
  const kenar = (q: (s: number, d: number, sg?: number) => P, e: P[]): string => e.map(([s, d]) => line(q(s, d), q(s, d, -1))).join('');
  const A = gor(76, 100, 5.5), B = gor(262, 100, 5.5), tar = `url(#${kimlik}t)`;
  // Dis gorunus
  const dis = `<path class="cz" d="${line(...j.out.map(([s, d]) => A(s, d)), ...[...j.out].reverse().map(([s, d]) => A(s, d, -1)))}Z"/><path class="cz ince" d="${kenar(A, [[2.612, 14.5], [3.932, 14.5], [5.425, 13.7], [6, 24.043], [10, 21.9], [11.8, 21.9], [12, 21.4], [13.1, 21.4], [13.3, 21.9], [13.8, 21.9]])}"/>`;
  const icKenar: P[] = [...TIR.flatMap((s): P[] => [[s, 12.2], [s + 0.095, 12.6], [s + 0.387, 12.2]]), [6.298, 12.2], [7.65, 18], [9.7, 18], [10, 18], [10.5, 12.2], [13, 12.2], [13.346, 11]];
  const kes = `<path class="cz" fill="${tar}" d="${cevre(B, 1)}${cevre(B, -1)}"/><path class="cz ince" d="${kenar(B, icKenar)}"/>`;
  const eks = `<path class="eks" d="${line([68, 100], [161, 100])}${line([254, 100], [347, 100])}"/>`;
  const oA = [
    yatay(A(14, 21.5), A(0, 13.1), 16, '14', true), yatay(A(6, 24.043), A(0, 13.1), 25, '6 ±0,1'), yatay(A(14, 21.5, -1), A(10, 21.9, -1), 178, '4 ±0,1'),
    dikey(A(13.6, 21.9), A(13.6, 21.9, -1), 46, 'Ø21,9 ±0,065', true), dikey(A(5.6, 13.7), A(5.6, 13.7, -1), 60, 'Ø13,7 ±0,055', true),
    dikey(A(0, 13.1), A(0, 13.1, -1), 168, 'Ø13,1 ±0,055'), dikey(A(2.612, 14.5), A(2.612, 14.5, -1), 180, 'Ø14,5 ±0,1'), dikey(A(6, 24.043), A(6, 24.043, -1), 192, '(Ø24)'),
    kilavuz(A(5.9, 13.9), [132, 44], 'R0,3'), aci(A(10, 21.9), 26, 180, 195 - 30, '', [0, 0]).replace(/<text.*?<\/text>/, yaz(A(10, 21.9)[0] - 32, A(10, 21.9)[1] + 9, '15°')), kilavuz(A(1.2, 13.74), [160, 48], '15°'), kilavuz(A(4.8, 14.03, -1), [140, 154], '15°'),
  ].join('');
  const oB = [
    yatay(B(13, 12.2), B(0, 13.1), 16, '13 ±0,1'), yatay(B(10, 18), B(7.65, 18), 25, '2,35'), yatay(B(3.932, 14.5), B(2.612, 14.5), 50, '1,32'), yatay(B(2.612, 14.5, -1), B(0, 13.1, -1), 150, '2,61'),
    yatay(B(10, 18, -1), B(0, 13.1, -1), 180, '10'), kilavuz(B(10.25, 12.7, -1), [250, 176], '0,5×45°'),
    dikey(B(9.6, 18), B(9.6, 18, -1), 234, 'Ø18'), dikey(B(13.8, 11), B(13.8, 11, -1), 247, 'Ø11'), dikey(B(0, 12.2), B(0, 12.2, -1), 358, 'Ø12,2 ±0,055', true),
    kilavuz(B(9.93, 17.86), [258, 36], 'R0,3'), kilavuz(B(7.7, 17.95), [318, 36], 'R0,3'), kilavuz(B(13.17, 11.6), [256, 58], '30°'),
  ].join('');
  // Ayrinti C: dis kanal 20:1. Ayrinti D: tirtil 22:1
  const C = gor(36, 430, 20), E = gor(126 - 7.3 * 22, 371, 22), kir = (id: string, x: number, y: number, w: number, h: number): string => `<clipPath id="${kimlik}${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`;
  const cy = (d: number): number => C(0, d)[1], ey = (d: number): number => E(0, d)[1];
  const detC = `<g clip-path="url(#${kimlik}c)"><path class="cz" fill="${tar}" d="${cevre(C, 1)}"/></g><path class="kirik" d="${line([34, cy(20)], [92, cy(20)])}${line([92, cy(22.2)], [92, cy(20)])}"/>`;
  const oC = [yatay(C(14, 21.5), C(11.8, 21.9), cy(21.9) - 17, '2,2'), yatay(C(13.3, 21.9), C(11.8, 21.9), cy(21.9) - 8, '1,5'), dikey(C(13.6, 21.9), C(12.9, 21.4), 28, '0,25'), kilavuz(C(11.9, 21.47), [92, cy(21.9) - 14], '2×R0,2'), kilavuz(C(13.9, 21.7), [31, cy(21.9) - 11], '0,2×45°')].join('');
  const detD = `<g clip-path="url(#${kimlik}d)"><path class="cz" fill="${tar}" d="${cevre(E, 1)}"/><path class="cz ince" d="${icKenar.filter(([s]) => s < 7).map(([s, d]) => line(E(s, d), [E(s, d)[0], ey(12.2) + 14])).join('')}"/></g><path class="kirik" d="${line([128, ey(12.2) + 14], [E(0, 0)[0], ey(12.2) + 14])}"/>`;
  const alt = ey(12.2) + 14, oD = [
    yatay([E(6.298, 0)[0], alt], [E(5.5, 0)[0], alt], alt + 13, '0,8'), yatay([E(5.5, 0)[0], alt], [E(3.56, 0)[0], alt], alt + 13, '1,94'), yatay([E(3.56, 0)[0], alt], [E(2.44, 0)[0], alt], alt + 13, '1,12'), yatay([E(2.44, 0)[0], alt], [E(0, 0)[0], alt], alt + 13, '2,44'), yatay([E(6.298, 0)[0], alt], [E(0, 0)[0], alt], alt + 22, '6,3'),
    yatay(E(0.5, 12.2), E(0, 13.1), ey(14.5) - 5, '0,5'), kilavuz(E(1.595 + 0.04, 12.6), [E(3.2, 0)[0], ey(14.5) - 6], '8×R0,08 ±0,05'), dikey(E(0, 12.2), E(0.6, 12.6), E(0, 0)[0] + 8, '0,2 ±0,05'),
    yatay([E(4.08, 0)[0], alt], [E(3.947, 0)[0], alt], alt + 5, '6×0,15 ±0,05'), yatay([E(6.298, 0)[0], alt], E(6, 14.5), alt + 5, '0,3'), kilavuz([E(5.12 + 0.24, 12.4)[0], ey(12.4)], [136, ey(14.5) - 6], '8×37°'), kilavuz([E(4.6 + 0.01, 12.4)[0], ey(12.4)], [168, ey(14.5) - 6], '8×7°'), kilavuz(E(6.55, 13.3), [123, ey(13.3) + 8], '25°'),
  ].join('');
  const satir = (y: number, a: string, b: string): string => yaz(300, y, a, { a: 'start', h: 3.2, c: 'sonuk' }) + yaz(332, y, b, { a: 'start', h: 3.4 });
  const antet = `<path class="cz ince" d="M296 196H412V289H296ZM296 208H412"/>${yaz(354, 204, 'KONA M28-12', { h: 5 })}${[['Malzeme', 'CW603N, CW607N, CW608N'], ['Ham malzeme', 'Ø25 çubuk'], ['Adet', '350'], ['Çevrim notu', '60 sn'], ['Net ağırlık', 'not 18 g, hesap 17,2 g'], ['Tolerans', 'ISO 2768-mK'], ['0,5–2 mm', '±0,1'], ['2–30 mm', '±0,2'], ['Yüzey', 'ISO 1302'], ['Kaynak ölçek', '2:1']].map(([a, b], i) => satir(214.500 + i * 7.6, a, b)).join('')}`;
  const bas = [yaz(114, 190, 'Dış görünüş', { c: 'sonuk' }), yaz(300, 190, 'A–A kesiti', { c: 'sonuk' }), yaz(63, cy(20) + 9, 'Ayrıntı C: dış kanal, derinlik 0,25', { c: 'sonuk' }), yaz(202, alt + 28, 'Ayrıntı D: iç tırtıl 8 diş, diş 0,37, adım 0,52, dip Ø12,6', { c: 'sonuk' })].join('');
  return `<svg viewBox="0 0 420 297" class="resim teknik" role="img" aria-label="Kona M28-12 teknik resmi: dış görünüş, kesit, kanal ve tırtıl ayrıntıları"><defs><pattern id="${kimlik}t" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V2.4" stroke="currentColor" stroke-width=".28" opacity=".6"/></pattern>${kir('c', 34, cy(22.3), 58, cy(20) - cy(22.3))}${kir('d', 126, ey(14.7), 7.3 * 22 + 2, 60)}</defs><path class="cz ince" d="M8 5H414V292H8Z"/>${dis}${kes}${eks}${oA}${oB}${detC}${oC}${detD}${oD}${antet}${bas}</svg>`;
};
