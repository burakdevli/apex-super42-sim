// Syntec torna G kodu tipleri. Kontrol, Pr3201 parametresine gore uc ayri kod tablosu kullanir.
// Cekirdek icinde tek bir tablo vardir: Tip C. Diger tipler giriste C'ye cevrilir, ekranda geri cevrilir.
export type GType = 'C' | 'A' | 'B';
/** Pr3201 degeri. */
export const PR3201: Record<GType, number> = { C: 1, A: 2, B: 3 };
export const GTYPES: GType[] = ['C', 'A', 'B'];
export interface GRow { c: number; a: number | null; b: number | null; ad: string }
/** Tipe gore degisen kodlar. Listede olmayan kodlar uc tipte de aynidir. null: o tipte karsiligi yok. */
export const GTAB: GRow[] = [
  { c: 20, a: 90, b: 77, ad: 'Boyuna basit çevrim' }, { c: 21, a: 92, b: 78, ad: 'Basit diş çevrimi' }, { c: 24, a: 94, b: 79, ad: 'Alın çevrimi' }, { c: 33, a: 32, b: 33, ad: 'Diş açma (tek paso)' },
  { c: 70, a: 20, b: 20, ad: 'İnç birim' }, { c: 71, a: 21, b: 21, ad: 'Metrik birim' },
  { c: 72, a: 70, b: 70, ad: 'Finiş çevrimi' }, { c: 73, a: 71, b: 71, ad: 'Boyuna kaba çevrimi' }, { c: 74, a: 72, b: 72, ad: 'Alın kaba çevrimi' }, { c: 75, a: 73, b: 73, ad: 'Profil tekrar çevrimi' },
  { c: 76, a: 74, b: 74, ad: 'Alından gagalamalı delik' }, { c: 77, a: 75, b: 75, ad: 'Çaptan kanal' }, { c: 78, a: 76, b: 76, ad: 'Çok pasolu diş çevrimi' },
  { c: 92, a: 50, b: 92, ad: 'Azami devir (S) / koordinat atama' }, { c: 94, a: 98, b: 94, ad: 'İlerleme mm/dak' }, { c: 95, a: 99, b: 95, ad: 'İlerleme mm/dev' },
  { c: 98, a: null, b: 98, ad: 'Delik çevrimi: başlangıç seviyesine dön' }, { c: 99, a: null, b: 99, ad: 'Delik çevrimi: R seviyesine dön' }, { c: 90, a: null, b: 90, ad: 'Mutlak ölçü' }, { c: 91, a: null, b: 91, ad: 'Artımlı ölçü' },
];
/** Uc tipte de ayni olan kodlar. */
const ORTAK = [0, 1, 2, 3, 4, 4.1, 7.1, 9, 10, 12.1, 13.1, 17, 18, 19, 28, 30, 31, 40, 41, 42, 51.2, 52, 53, 54, 55, 56, 57, 58, 59, 59.1, 59.2, 59.3, 59.4, 59.5, 59.6, 59.7, 59.8, 59.9, 65, 66, 67, 80, 83, 84, 85, 87, 88, 89, 96, 97];
const TO_C: Record<GType, Map<number, number>> = { C: new Map(), A: new Map(), B: new Map() }, FROM_C: Record<GType, Map<number, number>> = { C: new Map(), A: new Map(), B: new Map() };
for (const g of ORTAK) for (const t of GTYPES) { TO_C[t].set(g, g); FROM_C[t].set(g, g); }
for (const r of GTAB) for (const [t, g] of [['C', r.c], ['A', r.a], ['B', r.b]] as const) if (g !== null) { TO_C[t].set(g, r.c); FROM_C[t].set(r.c, g); }

/** Programdaki kodu Tip C karsiligina cevirir. null: kod bu tipte yok. */
export const toC = (t: GType, g: number): number | null => TO_C[t].get(g) ?? null;
/** Tip C kodunu ekrandaki tipe cevirir. null: karsiligi yok. */
export const fromC = (t: GType, c: number): number | null => FROM_C[t].get(c) ?? null;
export const gname = (g: number): string => { const [a, b] = String(g).split('.'); return `G${a.padStart(2, '0')}${b ? `.${b}` : ''}`; };
/** Tip C kodunun secili tipteki yazilisi. */
export const gof = (t: GType, c: number): string => { const g = fromC(t, c); return g === null ? '–' : gname(g); };

/** Tip C program metnini secili tipte yazar. Yorumlara dokunmaz; karsiligi olmayan G90/G98/G99 dusurulur. */
export const emit = (text: string, t: GType): string => t === 'C' ? text : text.replace(/\([^)]*\)|;.*|\/\/.*|G(\d+(?:\.\d+)?) ?/g, (m, d?: string) => {
  if (d === undefined) return m; const g = fromC(t, Number(d)); if (g === null) return ''; return (g === Number(d) ? m : gname(g) + (m.endsWith(' ') ? ' ' : ''));
}).replace(/[ \t]+$/gm, '');
/** Duz yazidaki Tip C kodlarini secili tipe cevirir (ders disindaki kisa metinler). */
export const gsay = (text: string, t: GType): string => t === 'C' ? text : text.replace(/\bG(\d+(?:\.\d+)?)/g, (m, d: string) => { const g = fromC(t, Number(d)); return g === null || g === Number(d) ? m : gname(g); });
