// Montaj verisinin ortak tipleri. Hem derleme betigi hem tarayici kullanir.
export type V3 = [number, number, number];
/** Bilginin kaynagi: docs/DENETIM.md ile ayni etiketler. */
export type Src = 'FOTO' | 'FOY' | 'YAZISMA' | 'RESIM' | 'URETICI' | 'VARSAYIM';

export type MatId =
  | 'beyaz' | 'gri' | 'siyah' | 'siyahduz' | 'dokum' | 'celik' | 'taslanmis' | 'krom' | 'paslanmaz' | 'aluminyum'
  | 'pirinc' | 'bakir' | 'oksit' | 'cinko' | 'plastik' | 'kaucuk' | 'kirmizi' | 'turuncu' | 'sari' | 'yesil' | 'mavi'
  | 'lacivert' | 'cam' | 'seffaf' | 'karbur' | 'pcb' | 'isikkirmizi' | 'isikyesil' | 'isikbeyaz' | 'zemin' | 'krem' | 'aggri'
  | 'sivi' | 'yagsari' | 'led' | 'tusbeyaz' | 'tusturkuaz' | 'tusgri' | 'tusmavi' | 'tusyesil' | 'tusbej';

export interface Fastener { std: string; size: string; tool: string; torque: number }

export interface PartDef {
  id: string;
  /** Turkce parca adi. */
  name: string;
  /** Grup kimligi (groups tablosu). */
  g: string;
  mat: MatId;
  geo: string;
  pos: V3;
  /** Derece, XYZ sirasi. */
  rot?: V3;
  /** Bagli oldugu kinematik dugum. */
  node?: string;
  /** Bu parca sokulmeden once sokulmesi gereken parcalar. */
  need?: string[];
  /** Sokum yonu (dugum uzayi) ve mesafesi (mm). */
  dir?: V3;
  dist?: number;
  note?: string;
  src?: Src;
  fast?: Fastener;
  /** Etiketsiz yardimci govde; ana parcasiyla birlikte hareket eder. */
  of?: string;
}

export interface NodeDef { id: string; parent?: string; pos: V3; /** Hareket ekseni (dugum uzayi). */ axis?: V3; kind?: 'lin' | 'rot' | 'fix' }
export interface GroupDef { id: string; name: string; note: string; dir: V3; dist: number }
export interface Manifest { version: string; parts: PartDef[]; nodes: NodeDef[]; groups: GroupDef[]; geos: Record<string, { tris: number; r: number; c: V3; h: V3; lod?: boolean }> }
