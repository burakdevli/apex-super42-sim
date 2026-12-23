// Takim kutuphanesi. CAD ureticisi, talas motoru ve arayuz ayni tabloyu okur.
import type { StKind } from './stations.ts';

export type ToolType = 'torna' | 'kanal' | 'vkanal' | 'kesme' | 'dis' | 'matkap' | 'punta' | 'delikkater' | 'rayba' | 'kilavuz' | 'freze' | 'aci' | 'ickanal' | 'icprofil';
export interface ToolDef {
  id: string; name: string; type: ToolType;
  /** Takilabilecegi yuva turleri. */
  fits: StKind[];
  /** Capi (delik/freze) veya uc genisligi. */
  d: number;
  /** Uc radyusu. */
  r: number;
  /** Standart cikinti: takim ucunun yuva yuzune uzakligi (mm). Torna katerinde 0. */
  L: number;
  /** Torna ucu: kesme koseleri (derece, +X'ten eksenden uzaga). */
  a1?: number; a2?: number;
  /** ER25 pense giren sap capi (yazilmazsa d). */
  sap?: number;
  /** Matkap uc acisi, kilavuz hatvesi, delik katerinin en kucuk deligi. */
  tip?: number; pitch?: number; min?: number;
  /** Ic kanal ve ic profil kateri: ucun govde ekseninden uzakligi; ic kanal ucunun genisligi. */
  ofs?: number; w?: number;
  /** Baslangic kesme verisi: hiz (m/dak) ve ilerleme (mm/dev veya mm/dis), 304 ve pirinc icin. */
  vc: { inox: number; pirinc: number }; f: { inox: number; pirinc: number }; ap: number;
  note: string;
}

export const TOOLS: ToolDef[] = [
  { id: 'cnmg', name: 'Kaba kater PCLNR 2020 · CNMG 120408', type: 'torna', fits: ['torna'], d: 0, r: 0.8, L: 0, a1: 5, a2: 85, vc: { inox: 160, pirinc: 260 }, f: { inox: 0.18, pirinc: 0.22 }, ap: 2.5, note: '80° eşkenar uç, 95° yaklaşma. Alın ve kaba tornalama içindir; aşağı doğru kopya yapamaz.' },
  { id: 'vbmt', name: 'Finiş kater SVJBR 2020 · VBMT 160404', type: 'torna', fits: ['torna'], d: 0, r: 0.4, L: 0, a1: 52, a2: 87, vc: { inox: 180, pirinc: 300 }, f: { inox: 0.08, pirinc: 0.1 }, ap: 0.6, note: '35° sivri uç. 50 dereceye kadar iniş yapar; boyun ve koni finişinde kullanılır.' },
  { id: 'vbmt2', name: 'Finiş kater SVJBR 2020 · VBMT 160402', type: 'torna', fits: ['torna'], d: 0, r: 0.2, L: 0, a1: 52, a2: 87, vc: { inox: 180, pirinc: 300 }, f: { inox: 0.06, pirinc: 0.08 }, ap: 0.7, note: 'R0,2 uç. İç köşede R0,3 isteyen parçada kullanılır; R0,4 uç bu köşeye sığmaz.' },
  { id: 'vkanal', name: 'V kanal kateri 90° · 0,2 mm düzlük', type: 'vkanal', fits: ['torna'], d: 0.2, r: 0, L: 0, a1: 45, a2: 135, vc: { inox: 110, pirinc: 200 }, f: { inox: 0.04, pirinc: 0.06 }, ap: 1.2, note: 'İki yanı 45°, dibi 0,2 mm düz özel taşlanmış uç. O-ring kanalını tek dalışta açar.' },
  { id: 'kesme', name: 'Kesme kateri MGEHR 2020 · 2,5 mm', type: 'kesme', fits: ['torna'], d: 2.5, r: 0.2, L: 0, vc: { inox: 100, pirinc: 180 }, f: { inox: 0.05, pirinc: 0.08 }, ap: 2.5, note: 'Parçayı çubuktan ayırır. Merkeze yaklaşırken devir ve ilerleme düşürülür.' },
  { id: 'dis60', name: 'Diş kateri SER 2020 · 16ER 60°', type: 'dis', fits: ['torna'], d: 0, r: 0.1, L: 0, a1: 60, a2: 120, vc: { inox: 100, pirinc: 160 }, f: { inox: 0, pirinc: 0 }, ap: 0.2, note: 'G78 veya G21 ile diş açar. İlerleme diş hatvesine eşittir.' },
  { id: 'kanal3', name: 'Kanal kateri MGEHR 2020 · 3 mm', type: 'kanal', fits: ['torna'], d: 3, r: 0.2, L: 0, vc: { inox: 110, pirinc: 200 }, f: { inox: 0.06, pirinc: 0.09 }, ap: 3, note: 'Düz kanal ve geniş boyun boşaltma için.' },
  { id: 'kanal15', name: 'Kanal kateri MGEHR 2020 · 1,5 mm R0,2', type: 'kanal', fits: ['torna'], d: 1.5, r: 0.2, L: 0, vc: { inox: 100, pirinc: 190 }, f: { inox: 0.04, pirinc: 0.06 }, ap: 1.5, note: 'Dar segman ve conta kanalı. Uç köşeleri R0,2 olduğu için kanal dibi köşesini kendisi verir.' },
  { id: 'fr10r2', name: 'Karbür freze Ø10-R2', type: 'freze', fits: ['radyal', 'eksenel'], d: 10, r: 2, L: 25, vc: { inox: 80, pirinc: 180 }, f: { inox: 0.03, pirinc: 0.05 }, ap: 1, note: 'Teknik resim notu: anahtar ağzı Ø10-R2 freze ile açılır.' },
  { id: 'fr8', name: 'Karbür freze Ø8', type: 'freze', fits: ['radyal', 'eksenel'], d: 8, r: 0.1, L: 25, vc: { inox: 80, pirinc: 180 }, f: { inox: 0.03, pirinc: 0.05 }, ap: 1, note: 'Altıköşe ve düzlük frezeleme.' },
  { id: 'm42', name: 'Karbür matkap Ø4,2', type: 'matkap', fits: ['radyal', 'eksenel'], d: 4.2, sap: 6, r: 0, L: 25, tip: 140, vc: { inox: 45, pirinc: 110 }, f: { inox: 0.05, pirinc: 0.1 }, ap: 0, note: 'M5 kılavuz öncesi delik.' },
  { id: 'k5', name: 'Kılavuz M5 × 0,8', type: 'kilavuz', fits: ['radyal', 'eksenel'], d: 5, sap: 6, r: 0, L: 25, pitch: 0.8, vc: { inox: 8, pirinc: 20 }, f: { inox: 0.8, pirinc: 0.8 }, ap: 0, note: 'Rijit kılavuz: canlı mil devri ile ilerleme eşlenir.' },
  { id: 'aci45', name: 'Açılı kafa 45° matkap Ø5', type: 'aci', fits: ['radyal'], d: 5, r: 0, L: 25, tip: 140, vc: { inox: 45, pirinc: 110 }, f: { inox: 0.05, pirinc: 0.08 }, ap: 0, note: 'Şartname opsiyonu: canlı takım kutusuna takılan 45° ünite. X ve Z birlikte ilerler.' },
  { id: 'aci45k', name: 'Açılı kafa 45° kılavuz M6 × 1', type: 'aci', fits: ['radyal'], d: 6, r: 0, L: 25, pitch: 1, vc: { inox: 8, pirinc: 20 }, f: { inox: 1, pirinc: 1 }, ap: 0, note: 'Şartname opsiyonunun diş çekme ucu. Yol ilerlemesi = devir × hatve; tutmazsa kılavuz kırılır.' },
  { id: 'punta', name: 'Punta matkabı Ø12 90°', type: 'punta', fits: ['delik'], d: 12, r: 0, L: 80, tip: 90, vc: { inox: 50, pirinc: 120 }, f: { inox: 0.06, pirinc: 0.1 }, ap: 0, note: 'Matkabın kaçmasını önler; delik ağzına 45° pah da bırakır.' },
  { id: 'm11', name: 'Karbür matkap Ø11', type: 'matkap', fits: ['delik'], d: 11, r: 0, L: 80, tip: 140, vc: { inox: 60, pirinc: 140 }, f: { inox: 0.12, pirinc: 0.2 }, ap: 0, note: 'Ø11 deliği doğrudan verir; delik kateri (en küçük Ø10) sonra içeri girebilir.' },
  { id: 'm115', name: 'Karbür matkap Ø11,5', type: 'matkap', fits: ['delik'], d: 11.5, r: 0, L: 80, tip: 140, vc: { inox: 60, pirinc: 140 }, f: { inox: 0.12, pirinc: 0.2 }, ap: 0, note: 'Ø12 delik öncesi; delik kateri için yanakta 0,25 mm bırakır.' },
  { id: 'dk8', name: 'Delik kateri Ø8 · CCMT 060204', type: 'delikkater', fits: ['delik'], d: 8, r: 0.4, L: 80, min: 10, a1: 5, a2: 85, vc: { inox: 120, pirinc: 220 }, f: { inox: 0.06, pirinc: 0.08 }, ap: 0.5, note: 'En küçük delik Ø10. Çıkıntı 4×çapı geçerse titrer.' },
  { id: 'dk16', name: 'Delik kateri Ø16 · CCMT 09T304', type: 'delikkater', fits: ['delik'], d: 16, r: 0.4, L: 80, min: 20, a1: 5, a2: 85, vc: { inox: 140, pirinc: 260 }, f: { inox: 0.1, pirinc: 0.12 }, ap: 1, note: 'En küçük delik Ø20.' },
  { id: 'ickanal', name: 'İç kanal kateri Ø8 · 2 mm R0,3', type: 'ickanal', fits: ['delik'], d: 8, sap: 16, r: 0.3, L: 80, min: 12, ofs: 7.2, w: 2, vc: { inox: 90, pirinc: 160 }, f: { inox: 0.03, pirinc: 0.05 }, ap: 3.2, note: 'Delik arkasında kanal açar. En küçük delik Ø12, en çok 3,2 mm dalar. Çıkarken önce X eksene, sonra Z geri.' },
  { id: 'icprofil', name: 'İç tırtıl kateri Ø8 · 7°/37° R0,08', type: 'icprofil', fits: ['delik'], d: 8, sap: 16, r: 0.08, L: 80, min: 11, ofs: 5.4, vc: { inox: 80, pirinc: 120 }, f: { inox: 0.02, pirinc: 0.03 }, ap: 0.25, note: 'Özel taşlanmış profil uç: buruna bakan yan dikten 7°, aynaya bakan yan eksenden 37°. Her dalış bir diş açar.' },
  { id: 'rayba12', name: 'Rayba Ø12 H7', type: 'rayba', fits: ['delik'], d: 12, r: 0, L: 80, vc: { inox: 12, pirinc: 25 }, f: { inox: 0.15, pirinc: 0.25 }, ap: 0, note: 'Hassas delik bitirme.' },
  { id: 'm85', name: 'Karbür matkap Ø8,5', type: 'matkap', fits: ['delik'], d: 8.5, r: 0, L: 80, tip: 140, vc: { inox: 55, pirinc: 130 }, f: { inox: 0.1, pirinc: 0.18 }, ap: 0, note: 'M10 kılavuz öncesi delik.' },
  { id: 'k10', name: 'Kılavuz M10 × 1,5', type: 'kilavuz', fits: ['delik'], d: 10, r: 0, L: 80, pitch: 1.5, vc: { inox: 8, pirinc: 20 }, f: { inox: 1.5, pirinc: 1.5 }, ap: 0, note: 'Fener mili ile eşlenmiş rijit kılavuz (G84).' },
];
export const TOOL = new Map(TOOLS.map(t => [t.id, t]));
/** Fabrika cikis dizilimi: yuva no -> takim. */
export const DEFAULT_SLOTS: Record<number, string | null> = { 1: 'cnmg', 2: 'vbmt', 3: 'vkanal', 4: 'kesme', 5: 'fr10r2', 6: 'm42', 7: 'k5', 8: null, 9: null, 10: null, 11: null, 12: 'fr8', 13: 'punta', 14: 'm115', 15: 'dk8', 16: 'm85', 17: null, 18: null };
export const defaultEr = (): Record<number, number> => Object.fromEntries(Object.entries(DEFAULT_SLOTS).filter(([, t]) => t && needsEr(TOOL.get(t)!)).map(([n, t]) => [+n, erFor(TOOL.get(t!)!)]));
/** Takim arabasi rafi. */
export const RACK = { x: -1270, y: 862, z: 1560, dx: 49, dz: 92, cols: 12 } as const;
/** Araba tablasinin ortasi (dunya x, z). */
export const CART = { x: -1000, z: 1650 } as const;
/** Acili kafa: egik mil yuva yuzunden a kadar onde baslar, takim ucu L kadar uzaktadir. */
export const ACI = { a: 22, L: 52, c: Math.SQRT1_2 } as const;
/** Takim ucunun yuva yuzune gore yeri: x yuva ekseninde ileri, z aynaya dogru. */
export const reach = (t: ToolDef | null | undefined): { x: number; z: number } => t?.type === 'aci' ? { x: ACI.a + ACI.L * ACI.c, z: -ACI.L * ACI.c } : { x: t?.L ?? 0, z: 0 };
/** ER25 pensler (DIN 6499): listede Ø2-16, her pens anma capindan 1 mm asagisina kadar sikar. */
export const ER25 = Array.from({ length: 15 }, (_, i) => i + 2);
export const sapOf = (t: ToolDef): number => t.sap ?? t.d;
/** Canli yuvada pens ister mi (acili kafanin kendi pensi vardir). */
/** Delikte torna gibi calisan kater: ucu govde ekseninden kacik. */
export const icKater = (t: ToolDef | null | undefined): boolean => t?.type === 'delikkater' || t?.type === 'ickanal' || t?.type === 'icprofil';
export const ucOfs = (t: ToolDef): number => t.ofs ?? t.min! / 2 - 0.2;
export const needsEr = (t: ToolDef): boolean => t.fits.includes('eksenel');
export const erFor = (t: ToolDef): number => Math.ceil(sapOf(t));
