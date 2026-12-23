// Ogretici isler: ham malzeme, takim dizilimi, G kodu ve olcu tablosu.
// Programlar Tip C (Pr3201 = 1) yazilir; diger tiplere dialect.emit cevirir.
// "ornek" teknik resimdeki 1/2 IC PARCA, "kona" cizim fotografindaki pirinc konadir. Digerleri egitim icin tasarlandi.
import type { MatName } from '../fault-engine/feeder.ts';
import type { Feature } from '../machining-csg/gauge.ts';
import type { Shape } from '../machining-csg/stock.ts';

export interface Job {
  id: string; o: string; name: string; short: string; level: 1 | 2 | 3; mat: MatName; shape: Shape; len: number;
  /** Robust Parca Boyu = boy + kesme ucu + alin payi. */
  boy: number; z: number; tools: Record<number, string>; desc: string; learn: string[]; prog: string; feats: Feature[];
  /** Cizim: dis ve ic profil [s, cap]. */
  out: [number, number][]; bore: [number, number][]; extra?: string[]; dual?: boolean; /** 45° egik delik: agiz ekseni s, cap d, actigi ic yaricap r. */ obl?: { s: number; d: number; r: number };
}
const cut = 2.5, face = 0.3, grip = 8.5;
const z = (len: number): number => len + cut + grip, boy = (len: number): number => Math.round((len + cut + face) * 10) / 10;
const F = (id: string, name: string, kind: Feature['kind'], nom: number, lo: number, hi: number, s: number, s2: number, tool: string, note?: string): Feature => ({ id, name, kind, nom, lo, hi, s, s2, tool, note });
/** Profil yayi: merkez (s, cap), yaricap R; aci s ekseninden (derece). */
const yay = (s: number, d: number, R: number, a0: number, a1: number, n = 6): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [s + R * Math.cos(a), d + 2 * R * Math.sin(a)]; });
/** Konadaki ic tirtil dislerinin burun tarafindaki baslangiclari. */
export const TIRTIL_S = [0.5, 1.02, 1.54, 2.06, 3.56, 4.08, 4.6, 5.12];
const FEED = 'M11 (PENS AC)\nM60 (CUBUK SUR)\nM10 (PENS KAPA)';

export const JOBS: Job[] = [
  {
    id: 'pim', o: 'O2000', name: 'Kademeli pim', short: 'Pirinç · Ø20 · 4 takım', level: 1, mat: 'pirinc', shape: { kind: 'yuvarlak', d: 20 }, len: 30, boy: boy(30), z: z(30),
    tools: { 1: 'cnmg', 2: 'vbmt', 4: 'kesme' }, desc: 'İlk parça. Alın, G73 kaba, G72 finiş ve kesme sırasını öğretir.',
    learn: ['Çubuk sürme ve sıkma', 'G73 kaba tornalama', 'G72 finiş', 'Parça kesme ve yakalama'],
    prog: `%
O2000 (KADEMELI PIM  PIRINC D20)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S4000
N1 T0101 (KABA KATER)
G96 S260 M03
M08
G00 X22. Z0.
G01 X-1.6 F0.15
G00 X21. Z1.
G73 U1.5 R0.5
G73 P10 Q20 U0.4 W0.1 F0.22
N10 G00 X8.
G01 Z0. F0.1
X10. Z-1.
Z-10.
X14.
Z-20.
X18.
Z-33.
N20 X21.
M01
N2 T0202 (FINIS KATER)
G96 S300 M03
G00 X21. Z1.
G42
G72 P10 Q20
G40
M01
N3 T0404 (KESME 2.5)
G97 S2200 M03
M33 (YAKALAYICI GEL)
G00 X21. Z-32.5
G01 X12. F0.08
G00 X19.
Z-32.
G01 X18.
X17. Z-32.5
X-0.4 F0.06
G00 X22.
M34 (YAKALAYICI GIT)
M09
M05
G28 U0 W0
M30
%`,
    feats: [F('d10', 'Ø10 uç', 'cap', 10, 9.95, 10.05, 2, 9, 'vbmt'), F('d14', 'Ø14 kademe', 'cap', 14, 13.95, 14.05, 11, 19, 'vbmt'), F('d18', 'Ø18 baş', 'cap', 18, 17.95, 18.05, 21, 29, 'vbmt'), F('L', 'Toplam boy', 'boy', 30, 29.9, 30.1, 0, 30, 'kesme')],
    out: [[0, 8], [1, 10], [10, 10], [10, 14], [20, 14], [20, 18], [29.5, 18], [30, 17]], bore: [],
  },
  {
    id: 'ornek', o: 'O1000', name: '1/2 İç Parça (teknik resim)', short: 'AISI 303 · Ø18 · 8 takım', level: 3, mat: 'inox303', shape: { kind: 'yuvarlak', d: 18 }, len: 22, boy: boy(22), z: z(22) + 5,
    tools: { 1: 'cnmg', 2: 'vbmt', 3: 'vkanal', 4: 'kesme', 5: 'fr10r2', 13: 'punta', 14: 'm115', 15: 'dk8' },
    desc: 'Klasördeki teknik resmin birebir işlenmesi: V kanal, 30° geçiş, Ø10-R2 freze ile 13,90 anahtar ağzı ve Ø12 delik.',
    learn: ['Kule 2 ile delik ve delik tornalama', 'V kanal ve boyun boşaltma', 'M19 ile C ekseni ve canlı takım', 'Resme göre ölçü kontrolü'],
    prog: `%
O1000 (1/2 IC PARCA  R-01  AISI 303 D18)
(Z0 = BITMIS SAG ALIN)
(G54 Z38: ER25 SOMUNU PENSE DEGMESIN)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S4500
N1 T0101 (ALIN)
G96 S160 M03
M08
G00 X20. Z0.
G01 X-1.6 F0.12
G00 X22. Z2.
M01
N2 T1313 (PUNTA)
G97 S1500 M03
G00 X0. Z2.
G01 Z-2.5 F0.06
G00 Z5.
N3 T1414 (MATKAP 11.5)
G97 S1600 M03
G00 X0. Z2.
G76 R1.
G76 Z-27.3 Q8.0 F0.12
G00 Z5.
N4 T1515 (DELIK KATERI D12)
G97 S3000 M03
G00 X12.4 Z1.
G41
G01 Z0. F0.1
X12. Z-0.2 F0.05
Z-23. F0.06
G40
G00 X11.
Z5.
M01
N5 T0202 (DIS FINIS)
G96 S180 M03
G00 X17.1 Z1.
G42
G01 Z0. F0.08
X17.2 Z-0.05 (SADECE KESKIN KOSE)
Z-1.2
X17.4
Z-7.5
X17.75
Z-24.8
G40
G00 X21.
Z2.
N6 T0303 (V KANAL 45)
G97 S2000 M03
G00 X19. Z-2.5
G01 X15. F0.04
G04 P200
G00 X21.
N7 T0404 (BOYUN VE KONI)
G97 S1900 M03
G00 X19. Z-13.
G01 X15.1 F0.05
G00 X19.
Z-15.3
G01 X15.1
G00 X19.
Z-17.6
G01 X15.1
G00 X19.
Z-19.9
G01 X15.1
G00 X19.
Z-11.7
G01 X17.75
X15. Z-12.494
Z-20.
X19. F0.1
G00 X21.
M05
M01
N8 T0505 (FREZE 10 R2  ANAHTAR AGZI)
M19 (C EKSENI)
G97 S2500 M63
G94
G00 X24. Z-15. C0.
G01 X13.9 F60.
G04 P300
G00 X24.
C180.
G01 X13.9 F60.
G04 P300
G00 X24.
G95
M65
M20
N9 T0404 (PAH VE KESME)
G97 S1900 M03
M33 (YAKALAYICI GEL)
G00 X20. Z-24.5
G01 X15. F0.05
G00 X18.4
Z-24.3
G01 X17.75
X17.35 Z-24.5
X11. F0.04
G00 X21.
M34 (YAKALAYICI GIT)
M09
M05
G28 U0 W0
M30
%`,
    feats: [
      F('d172', 'Sağ bilezik Ø17,20', 'cap', 17.2, 17.1, 17.3, 0.4, 1, 'vbmt'), F('vk', 'V kanal dibi Ø15', 'kanal', 15, 14.9, 15.1, 1.5, 3.4, 'vkanal', 'Prob ile ölçülür. Kumpas kanala girmez, 15,25 gibi okur. Tolerans varsayım.'),
      F('d174', 'Gövde Ø17,40', 'cap', 17.4, 17.3, 17.5, 4.2, 7.1, 'vbmt', 'Resimde tolerans yok; ±0,10 varsayıldı.'), F('d1775b', 'Bilezik Ø17,75', 'cap', 17.75, 17.65, 17.85, 7.8, 8.9, 'vbmt'),
      F('d15', 'Boyun Ø15', 'cap', 15, 14.9, 15.1, 10.6, 19.4, 'kesme', 'Resimde tolerans yok; ±0,10 varsayıldı.'), F('d1775a', 'Flanş Ø17,75', 'cap', 17.75, 17.65, 17.85, 20.4, 21.5, 'vbmt'),
      F('d12', 'Delik Ø12', 'delik', 12, 11.95, 12.1, 1, 21, 'dk8'), F('af', 'Anahtar ağzı 13,90', 'duzluk', 13.9, 13.8, 14, 13.5, 16.5, 'fr10r2'), F('L', 'Toplam boy', 'boy', 22, 21.9, 22.1, 0, 22, 'kesme', 'Resimde tolerans yok; ±0,10 varsayıldı.'),
    ],
    out: [[0, 17.1], [0.05, 17.2], [1.2, 17.2], [2.3, 15], [2.5, 15], [3.7, 17.4], [7.5, 17.4], [7.5, 17.75], [9.2, 17.75], [9.994, 15], [20, 15], [20, 17.75], [21.8, 17.75], [22, 17.35]], bore: [[0, 12.4], [0.2, 12], [22, 12]],
    extra: ['Anahtar ağzı 13,90 ±0,1: karşılıklı iki düzlük, Ø10-R2 freze, tek dalış.', 'Arka delik ağzı pahı 0,2×45° bu programda yok; yıkama öncesi çapak alma ile yapılır.', 'Yıkama var. Sağ uçta yalnız keskin köşe alınır.'],
  },
  {
    id: 'saplama', o: 'O3000', name: 'M12 saplama', short: 'AISI 304 · Ø14 · diş', level: 2, mat: 'inox304', shape: { kind: 'yuvarlak', d: 14 }, len: 40, boy: boy(40), z: z(40),
    tools: { 1: 'cnmg', 2: 'vbmt', 3: 'dis60', 4: 'kesme' }, desc: '304 paslanmazda diş açma. T03 yuvasına diş kateri takmanız gerekir.',
    learn: ['Magazinde takım değiştirme', 'Diş boşaltma kanalı', 'G78 çok pasolu diş çevrimi', '304 için talaş kontrolü'],
    prog: `%
O3000 (M12X1.75 SAPLAMA  AISI 304 D14)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S4000
N1 T0101 (ALIN VE KABA)
G96 S150 M03
M08
G00 X16. Z0.
G01 X-1.6 F0.12
G00 X15. Z1.
G73 U1. R0.5
G73 P10 Q20 U0.3 W0.05 F0.18
N10 G00 X8.9
G01 Z0. F0.08
X11.9 Z-1.5
Z-18.
X13.
Z-43.
N20 X15.
M01
N2 T0202 (FINIS)
G96 S170 M03
G00 X15. Z1.
G42
G72 P10 Q20
G40
N3 T0404 (DIS BOSALTMA)
G97 S1800 M03
G00 X14. Z-17.5
G01 X9.7 F0.05
G00 X14.
Z-18.
G01 X9.6 F0.05
Z-17.5
X14. F0.1
G00 X16.
M01
N4 T0303 (M12X1.75)
G97 S1200 M03
G00 X14. Z4.
G78 P020060 Q0.06 R0.04
G78 X9.85 Z-16.3 P1.073 Q0.26 F1.75
G00 X16.
N5 T0404 (KESME)
G97 S1700 M03
M33
G00 X15. Z-42.5
G01 X9. F0.05
G00 X13.4
Z-42.
G01 X13.
X12. Z-42.5
X-0.4 F0.04
G00 X17.
M34
M09
M05
G28 U0 W0
M30
%`,
    feats: [F('m12', 'M12 diş üstü', 'cap', 11.9, 11.7, 11.97, 3, 14, 'vbmt'), F('m12r', 'M12 diş dibi', 'dis', 9.85, 9.6, 9.86, 3, 14, 'dis60'), F('bos', 'Diş boşaltma Ø9,6', 'kanal', 9.6, 9.5, 9.7, 15.8, 17.8, 'kesme'), F('d13', 'Gövde Ø13', 'cap', 13, 12.95, 13.05, 19, 39, 'vbmt'), F('L', 'Toplam boy', 'boy', 40, 39.9, 40.1, 0, 40, 'kesme')],
    out: [[0, 8.9], [1.5, 11.9], [15, 11.9], [15, 9.6], [18, 9.6], [18, 13], [39.5, 13], [40, 12]], bore: [], extra: ['M12 × 1,75 · 6g, etkin diş 14 mm'],
  },
  {
    id: 'nipel', o: 'O4000', name: 'Altıköşe nipel', short: 'Pirinç · AA22 altıköşe', level: 2, mat: 'pirinc', shape: { kind: 'altikose', d: 22 }, len: 26, boy: boy(26), z: z(26),
    tools: { 1: 'cnmg', 2: 'vbmt', 3: 'dis60', 4: 'kesme', 13: 'punta', 16: 'm85', 15: 'dk8' }, desc: 'Altıköşe çubuktan nipel: kesintili talaş, Ø8,5 delik, Ø12 fatura ve M16×1,5 diş.',
    learn: ['Altıköşe çubuk ve altıköşe pens', 'Kesintili talaşta ilerleme', 'Delik faturası', 'G21 ile diş'],
    prog: `%
O4000 (NIPEL M16X1.5  PIRINC AA22)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S3500
N1 T0101 (ALIN VE KABA)
G97 S2200 M03
M08
G00 X28. Z0.
G01 X-1.6 F0.12
G00 X27. Z1.
G73 U1.5 R0.5
G73 P10 Q20 U0.4 W0.1 F0.18
N10 G00 X12.9
G01 Z0. F0.1
X15.9 Z-1.5
Z-14.
X20.5
N20 X27. Z-15.876
M01
N2 T0202 (FINIS)
G97 S2800 M03
G00 X27. Z1.
G42
G72 P10 Q20
G40
N3 T1313 (PUNTA)
G97 S2200 M03
G00 X0. Z2.
G01 Z-3. F0.1
G00 Z5.
N4 T1616 (MATKAP 8.5)
G97 S3000 M03
G00 X0. Z2.
G76 R1.
G76 Z-30.5 Q10.0 F0.18
G00 Z5.
N5 T1515 (FATURA D12)
G97 S3200 M03
G00 X10. Z1.
G01 Z-7.95 F0.08
G00 X9. Z1.
X12.6
G41
G01 Z0. F0.08
X12. Z-0.3
Z-8.
X9.
G40
G00 Z5.
N6 T0404 (DIS BOSALTMA)
G97 S1800 M03
G00 X28. Z-14.
G01 X17. F0.2
X13.8 F0.06
G00 X28.
M01
N7 T0303 (M16X1.5)
G97 S1200 M03
G00 X18. Z4.
G21 X15.3 Z-12.3 F1.5
X14.8
X14.5
X14.25
X14.12
X14.06
G00 X28.
N8 T0404 (PAH VE KESME)
G97 S1600 M03
M33
G00 X28. Z-28.5
G01 X17. F0.06
G00 X27.
Z-26.624
G01 X27. F0.2
X20.5 Z-28.5 F0.08
X7.5 F0.06
G00 X28.
M34
M09
M05
G28 U0 W0
M30
%`,
    feats: [F('m16', 'M16 diş üstü', 'cap', 15.9, 15.7, 15.97, 3, 10.5, 'vbmt'), F('m16r', 'M16 diş dibi', 'dis', 14.06, 13.85, 14.16, 3, 10.5, 'dis60'), F('fat', 'Fatura Ø12', 'delik', 12, 11.95, 12.05, 1, 7, 'dk8'), F('d85', 'Delik Ø8,5', 'delik', 8.5, 8.45, 8.6, 9, 25, 'm85'), F('aa', 'Altıköşe AA22', 'duzluk', 22, 21.8, 22.05, 17, 23, 'cnmg'), F('L', 'Toplam boy', 'boy', 26, 25.9, 26.1, 0, 26, 'kesme')],
    out: [[0, 12.9], [1.5, 15.9], [11.5, 15.9], [11.5, 13.8], [14, 13.8], [14, 20.5], [15.4, 25.4], [24.6, 25.4], [26, 20.5]], bore: [[0, 12.6], [0.3, 12], [8, 12], [8, 8.5], [26, 8.5]], extra: ['M16 × 1,5 · 6g', 'Altıköşe 22 mm (AA), iki tarafta 30° pah'],
  },
  {
    id: 'flans', o: 'O5000', name: 'Delikli flanş', short: 'AISI 304 · Ø40 · C ve Y ekseni', level: 3, mat: 'inox304', shape: { kind: 'yuvarlak', d: 40 }, len: 14, boy: boy(14), z: z(14),
    tools: { 1: 'cnmg', 2: 'vbmt', 4: 'kesme', 12: 'fr8', 10: 'm42', 11: 'k5', 13: 'punta', 14: 'm115', 15: 'dk8' }, desc: 'Eksenel canlı takımla 4×M5 delik, Y ekseni ile 36 mm karşılıklı düzlük ve Ø12 delik.',
    learn: ['Eksenel canlı takım', 'G83 ve G84 delik çevrimleri', 'C ekseni ile bölme', 'Y ekseni ile düzlük frezeleme'],
    prog: `%
O5000 (FLANS 4XM5  AISI 304 D40)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S3000
N1 T0101 (ALIN VE DIS)
G96 S150 M03
M08
G00 X42. Z0.
G01 X-1.6 F0.15
G00 X39.4 Z1.
G01 Z-17. F0.18
G00 X42. Z2.
N2 T1313 (PUNTA)
G97 S1300 M03
G00 X0. Z2.
G01 Z-3. F0.06
G00 Z5.
N3 T1414 (MATKAP 11.5)
G97 S1500 M03
G00 X0. Z2.
G76 R1.
G76 Z-19.3 Q8.0 F0.12
G00 Z5.
N4 T1515 (DELIK D12)
G97 S3000 M03
G00 X13. Z1.
G41
G01 Z0. F0.08
X12. Z-0.5
Z-15. F0.06
G40
G00 X11.
Z5.
M01
N5 T0202 (DIS FINIS)
G96 S170 M03
G00 X37. Z1.
G42
G01 Z0. F0.08
X39. Z-1.
Z-17.
G40
G00 X44.
M05
M01
N6 T1212 (FREZE 8  DUZLUK 36)
M19
G97 S3000 M63
G94
G00 X44. Y-22. Z5. C0.
Z-6.
G01 Y22. F200.
G00 Z5.
Y-22. C180.
Z-6.
G01 Y22. F200.
G00 Z5.
Y0.
M65
N7 T1010 (MATKAP 4.2)
G97 S3200 M63
G00 X27. Y0. Z3. C45.
G98 G83 Z-16. R-2. Q4.0 F160.
C135.
C225.
C315.
G80
G00 Z5.
M65
N8 T1111 (KILAVUZ M5)
G97 S500 M63
G00 X27. Y0. Z4. C45.
G98 G84 Z-15.5 R-2. F0.8
C135.
C225.
C315.
G80
G00 Z5.
M65
M20
G95
N9 T0404 (KESME)
G92 S2200
G96 S100 M03
M33
G00 X42. Z-16.5
G01 X30. F0.05
G00 X39.4
Z-16.
G01 X39. F0.1
X38. Z-16.5 F0.05
X11. F0.05
G00 X44.
M34
M09
M05
G28 U0 W0
M30
%`,
    feats: [F('d39', 'Dış çap Ø39', 'cap', 39, 38.95, 39.05, 7, 13, 'vbmt'), F('d12', 'Delik Ø12', 'delik', 12, 11.95, 12.05, 1.5, 13, 'dk8'), F('af', 'Düzlük 36', 'duzluk', 36, 35.9, 36.1, 1.5, 5.5, 'fr8'), F('m5', 'M5 delik adedi', 'adet', 4, 4, 4, 0, 14, 'm42'), F('L', 'Toplam boy', 'boy', 14, 13.9, 14.1, 0, 14, 'kesme')],
    out: [[0, 37], [1, 39], [13.5, 39], [14, 38]], bore: [[0, 13], [0.5, 12], [14, 12]], extra: ['4 × M5 boydan boya, bölüm dairesi Ø27, 45°’den başlayarak 90° aralık', 'Karşılıklı iki düzlük 36 mm, derinlik 6 mm'],
  },
  {
    id: 'burc', o: 'O6000', name: 'Burç (çift kanal)', short: 'Pirinç · Ø32 · $1 + $2', level: 3, mat: 'pirinc', shape: { kind: 'yuvarlak', d: 32 }, len: 20, boy: boy(20), z: z(20), dual: true,
    tools: { 1: 'cnmg', 2: 'vbmt', 4: 'kesme', 13: 'm115' }, desc: 'İki kule aynı anda çalışır: Kule 1 dış çapı tornalarken Kule 2 deliği açar. G04.1 P1 ve P2 kodları iki kanalı buluşturur. Matkap T13 yuvasına takılır; başka yuvada komşu takım kater sapına değer.',
    learn: ['$1 ve $2 kanalları', 'G04.1 P ile kanalları buluşturma', 'Çevrim süresini kısaltma', 'Kule çarpışmasından kaçınma'],
    prog: `%
O6000 (BURC  PIRINC D32  CIFT KANAL)
$1
G71 G40 G97 G95 G80
G54
${FEED}
G92 S3500
N1 T0101 (ALIN VE KABA)
G97 S2200 M03
M08
G00 X34. Z0.
G01 X-1.6 F0.15
G00 X30.4 Z1.
G04.1 P1 (MATKAP BASLASIN)
G01 Z-23. F0.22
G00 X34.
N2 T0202 (FINIS)
G00 X28. Z1.
G42
G01 Z0. F0.12
X30. Z-1.
Z-23.
G40
G00 X34.
G04.1 P2 (KULE 2 GERIDE)
N3 T0404 (KESME)
G97 S2000 M03
M33
G00 X34. Z-22.5
G01 X24. F0.08
G00 X30.4
Z-22.
G01 X30.
X29. Z-22.5
X11. F0.06
G00 X34.
M34
M09
M05
G28 U0 W0
M30
$2
G71 G97 G95
G54
N1 T1313 (MATKAP 11.5)
G00 X0. Z40.
G04.1 P1
G00 Z2.
G01 Z-24.8 F0.12
G00 Z40.
G28 U0 W0
G04.1 P2
M99
%`,
    feats: [F('d30', 'Dış çap Ø30', 'cap', 30, 29.95, 30.05, 2, 19, 'vbmt'), F('d115', 'Delik Ø11,5', 'delik', 11.5, 11.45, 11.6, 2, 19, 'm115'), F('L', 'Toplam boy', 'boy', 20, 19.9, 20.1, 0, 20, 'kesme')],
    out: [[0, 28], [1, 30], [19.5, 30], [20, 29]], bore: [[0, 11.5], [20, 11.5]],
  },
  {
    id: 'gres', o: 'O7000', name: 'Gresörlük burcu (45° delik)', short: 'Pirinç · Ø20 · açılı kafa', level: 3, mat: 'pirinc', shape: { kind: 'yuvarlak', d: 20 }, len: 28, boy: boy(28), z: z(28),
    tools: { 1: 'cnmg', 2: 'vbmt', 4: 'kesme', 5: 'aci45', 6: 'aci45k', 13: 'punta', 16: 'm85' }, desc: 'Şartnamedeki 45° açılı kafa ile eğik yağ deliği ve M6 gresörlük dişi. X ve Z birlikte ilerler.',
    learn: ['45° açılı kafa', 'X ve Z ile eğik delme', 'Eğik eksende kılavuz: F = S × hatve', 'Canlı mili ters döndürüp geri çıkma'],
    prog: `%
O7000 (GRESORLUK BURCU  PIRINC D20)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S4000
N1 T0101 (ALIN VE DIS)
G96 S250 M03
M08
G00 X22. Z0.
G01 X-1.6 F0.15
G00 X18.4 Z1.
G01 Z-31. F0.2
G00 X22. Z2.
N2 T1313 (PUNTA)
G97 S2200 M03
G00 X0. Z2.
G01 Z-3. F0.1
G00 Z5.
N3 T1616 (MATKAP 8.5)
G97 S3000 M03
G00 X0. Z2.
G76 R1.
G76 Z-33. Q10.0 F0.18
G00 Z5.
M01
N4 T0202 (DIS FINIS)
G96 S300 M03
G00 X16. Z1.
G42
G01 Z0. F0.1
X18. Z-1.
Z-31.
G40
G00 X24.
M05
M01
N5 T0505 (ACILI KAFA 45  MATKAP 5)
M19 (C EKSENI)
G97 S3000 M63
G94
G00 X50. Z2. C0.
G01 X22. Z-12. F1200.
X4. Z-21. F200. (X VE Z BIRLIKTE: 45 DERECE)
X22. Z-12. F1200.
X50. Z2.
M65
N6 T0606 (ACILI KAFA 45  KILAVUZ M6X1)
G97 S400 M63
G00 X50. Z2. C0.
G01 X22. Z-12. F1200.
X4. Z-21. F400. (F = S X HATVE)
M64 (TERS DON)
X22. Z-12. F400.
X50. Z2. F1200.
M65
G95
M20
N7 T0404 (PAH VE KESME)
G97 S2200 M03
M33
G00 X21. Z-30.5
G01 X15. F0.06
G00 X18.4
Z-30.
G01 X18.
X17. Z-30.5
X7. F0.05
G00 X22.
M34
M09
M05
G28 U0 W0
M30
%`,
    feats: [F('d18', 'Dış çap Ø18', 'cap', 18, 17.95, 18.05, 2, 8, 'vbmt'), F('d85', 'Delik Ø8,5', 'delik', 8.5, 8.45, 8.6, 2, 27, 'm85'), F('egz', '45° delik ağzı', 'egik', 14, 13.9, 14.1, 14, 14, 'aci45'), F('egd', 'Eğik diş M6', 'egikdis', 6, 6, 6, 14, 14, 'aci45k'), F('L', 'Toplam boy', 'boy', 28, 27.9, 28.1, 0, 28, 'kesme')],
    out: [[0, 16], [1, 18], [27.5, 18], [28, 17]], bore: [[0, 8.5], [28, 8.5]], obl: { s: 14, d: 6, r: 4.25 }, extra: ['45° eğik delik Ø5, M6 × 1, deliğe açılır. Ağız ekseni alından 14 mm.'],
  },
  {
    id: 'kona', o: 'O8000', name: 'Kona M28-12 (teknik resim)', short: 'CW603N / 607N / 608N · Ø25 · 9 takım', level: 3, mat: 'pirinc', shape: { kind: 'yuvarlak', d: 25 }, len: 14, boy: boy(14), z: z(14),
    tools: { 1: 'cnmg', 2: 'vbmt2', 3: 'kanal15', 4: 'kesme', 13: 'punta', 14: 'm11', 15: 'dk8', 16: 'ickanal', 17: 'icprofil' },
    desc: 'Çizim fotoğrafındaki pirinç kona. Ø18 iç kanal yalnız Ø12,2 delikten girilerek açılır; bu yüzden ince burun dışarıda, geniş uç aynada kalır.',
    learn: ['Delik arkasında iç kanal açma', 'Uç radyüsünü elle telafi etme', 'Özel profil uçla iç tırtıl', 'İnce cidarı bozmadan işlem sırası'],
    prog: `%
O8000 (KONA M28-12  PIRINC D25)
(Z0 = BURUN ALNI  GENIS UC AYNA TARAFINDA)
G71 G40 G97 G95 G80
G54
${FEED}
G92 S4500
N1 T0101 (ALIN VE KABA)
G96 S260 M03
M08
G00 X27. Z0.
G01 X-1.6 F0.15
G00 X24.5 Z1.
G01 Z-17. F0.22
G00 X26. Z1.
X20.
G01 Z-5.9
G00 X21. Z1.
X15.
G01 Z-5.9
X24.6
G00 X27. Z2.
N2 T1313 (PUNTA)
G97 S3500 M03
G00 X0. Z2.
G01 Z-3. F0.1
G00 Z5.
N3 T1414 (MATKAP 11)
G97 S4000 M03
G00 X0. Z2.
G01 Z-18.6 F0.2
G00 Z5.
N4 T1515 (DELIK 12.2 VE 30 DERECE DIP)
G97 S4000 M03
G00 X11.7 Z1.
G01 Z-13. F0.12
G00 X11.
Z1.
X12.2
G41
G01 Z-13. F0.08
X11. Z-13.346
G40
G00 X10.6
Z5.
N5 T1616 (IC KANAL D18  UC 2 MM R0.3)
(KOSE R0.3 PROGRAMDA TELAFI EDILDI)
G97 S2800 M03
G00 X11.8 Z2.
Z-9.9
G01 X17.8 F0.05
G00 X11.8
Z-9.
G01 X14.6
G00 X11.8
Z-8.142
G01 X12. F0.1
X18. Z-9.541 F0.05 (25 DERECE KONI)
Z-10.
X13.552
X12.376 Z-10.588 (PAH 0.5X45)
X12. Z-10.776
G00 X11.8
Z5.
N6 T1717 (IC TIRTIL 8 DIS)
G97 S2800 M03
G00 X11.8 Z2.
${TIRTIL_S.map((s, i) => `Z-${(s + 0.095).toFixed(3)}\nG01 X12.6${i ? '' : ' F0.03'}\nG00 X11.8`).join('\n')}
Z5.
M01
N7 T0202 (DIS FINIS  UC R0.2)
G96 S300 M03
G00 X26. Z-7.
G42
G01 X24.5 Z-7.574 F0.2
X23.2 Z-10. F0.1
Z-17.
G00 X26.
Z1.
X13.1
G01 Z0. F0.08
X14.5 Z-2.612
Z-3.932
X13.7 Z-5.425
Z-5.7
G02 X14.3 Z-6. R0.3
G01 X24.043
X21.9 Z-10.
Z-17.
G40
G00 X27.
Z2.
N8 T0303 (KANAL 1.5  D21.4)
G97 S2800 M03
G00 X24. Z-13.3
G01 X21.4 F0.05
G04 P100
G00 X26.
N9 T0404 (PAH VE KESME)
G97 S2600 M03
M33 (YAKALAYICI GEL)
G00 X26. Z-16.5
G01 X20. F0.08
G00 X22.4
Z-16.3
G01 X21.9 F0.05
X21.5 Z-16.5
X10.6 F0.06
G00 X27.
M34 (YAKALAYICI GIT)
M09
M05
G28 U0 W0
M30
%`,
    feats: [
      F('d131', 'Burun ucu Ø13,10', 'cap', 13.1, 13.045, 13.155, 0, 0, 'vbmt2'), F('d145', 'Burun sırtı Ø14,50', 'cap', 14.5, 14.4, 14.6, 2.8, 3.8, 'vbmt2'), F('d137', 'Boyun Ø13,70', 'kanal', 13.7, 13.645, 13.755, 5, 5.9, 'vbmt2'),
      F('d24', 'Omuz Ø24', 'tepe', 24, 23.8, 24.2, 6, 6.5, 'vbmt2', 'Resimde parantez içinde: bilgi ölçüsü. 15° koni ile 4 mm boydan Ø24,04 çıkar.'), F('d219', 'Arka silindir Ø21,90', 'cap', 21.9, 21.835, 21.965, 10.3, 11.6, 'vbmt2'), F('d214', 'Dış kanal dibi Ø21,40', 'kanal', 21.4, 21.3, 21.5, 11.9, 13.2, 'kanal15', 'Resim derinliği 0,25 verir, tolerans yazmaz. Yarıçapta ±0,05 varsayıldı.'),
      { ...F('w15', 'Dış kanal genişliği 1,50', 'gen', 1.5, 1.4, 1.6, 11.4, 13.7, 'kanal15'), at: 21.85 }, F('L', 'Toplam boy 14', 'boy', 14, 13.8, 14.2, 0, 14, 'kesme', 'Tolerans resimdeki ISO 2768-m tablosundan: ±0,2.'), { ...F('l6', 'Omuz yeri 6', 'yer', 6, 5.9, 6.1, 5, 7, 'vbmt2'), at: 19 },
      { ...F('l4', 'Arka silindir boyu 4', 'kesisim', 4, 3.9, 4.1, 7, 9, 'vbmt2', 'Koni doğrusunun Ø21,90 silindiri kestiği yer, arka alından.'), at: 21.9, arka: true }, F('a15', 'Burun konisi 15°', 'aci', 15, 14, 16, 0.4, 2.4, 'vbmt2', 'Açı toleransı ISO 2768-m: ±1°.'), F('a15b', 'Arka koni 15°', 'aci', 15, 14, 16, 7, 9.5, 'vbmt2'),
      F('d122', 'Delik Ø12,20', 'delik', 12.2, 12.145, 12.255, 2.6, 3.4, 'dk8', 'İki tırtıl grubunun arasındaki düz yerden ölçülür.'), F('d122b', 'Arka delik Ø12,20', 'delik', 12.2, 12, 12.4, 10.8, 12.7, 'dk8', 'Bu çap resimde yazılı değil. Çizim ölçeğinden Ø12,2 alındı.'), F('d18', 'İç kanal Ø18', 'delik', 18, 17.8, 18.2, 8.2, 9.5, 'ickanal'),
      { ...F('w10', 'İç kanal duvarı 10', 'yer', 10, 9.8, 10.2, 9, 10.4, 'ickanal'), at: 15, ic: true }, { ...F('l765', 'Kanalın koni kenarı 7,65', 'kesisim', 7.65, 7.45, 7.85, 6.6, 7.3, 'ickanal', '10 − 2,35 = 7,65: koni doğrusunun Ø18’i kestiği yer.'), at: 18, ic: true }, { ...F('a25', 'İç koni 25°', 'aci', 25, 24, 26, 6.6, 7.3, 'ickanal', 'Eksene dik düzlemden ölçülür.'), ic: true, dik: true },
      { ...F('l13', 'Dip konisi yeri 13', 'kesisim', 13, 12.9, 13.1, 13.05, 13.3, 'dk8'), at: 12.2, ic: true }, F('d11', 'Arka ağız Ø11', 'delik', 11, 10.8, 11.2, 13.5, 13.9, 'm11'), F('tn', 'Tırtıl diş adedi', 'tirtil', 8, 8, 8, 0.2, 5.8, 'icprofil'),
      F('td', 'Tırtıl dibi Ø12,60', 'tirtildip', 12.6, 12.5, 12.7, 0.2, 5.8, 'icprofil', 'Diş derinliği 0,2 ±0,05: çapta ±0,10.'), F('tp', 'Tırtıl adımı 0,52', 'tirtiladim', 0.52, 0.47, 0.57, 0.2, 5.8, 'icprofil', 'İlk dört dişin ortalaması. Resimde adım toleransı yok; ±0,05 varsayıldı.'),
    ],
    out: [[0, 13.1], [2.612, 14.5], [3.932, 14.5], [5.425, 13.7], ...yay(5.7, 14.3, 0.3, -90, 0), [6, 24.043], [10, 21.9], [11.8, 21.9], ...yay(12, 21.8, 0.2, 180, 270), ...yay(13.1, 21.8, 0.2, 270, 360), [13.3, 21.9], [13.8, 21.9], [14, 21.5]],
    bore: [[0, 12.2], ...TIRTIL_S.flatMap((s): [number, number][] => [[s, 12.2], ...yay(s + 0.095, 12.44, 0.08, 173, 53), [s + 0.387, 12.2]]), [6.298, 12.2], ...yay(7.841, 17.4, 0.3, 155, 90), ...yay(9.7, 17.4, 0.3, 90, 0), [10, 13.2], [10.5, 12.2], [13, 12.2], [13.346, 11], [14, 11]],
    extra: ['Tolerans yazılmayan ölçüler: ISO 2768-m (0,5–2: ±0,1; 2–30: ±0,2).', 'El yazısı notlar: 350 adet, ham malzeme Ø25, 60 sn, net 18 g.', 'Resim ölçülerinden hesaplanan hacim 2022 mm³; 8,5 g/cm³ ile 17,2 g.', '10,5 ile 13 mm arasındaki delik çapı resimde yazılı değil; ölçekten Ø12,2 alındı.'],
  },
];
export const JOB = new Map(JOBS.map(j => [j.id, j]));
