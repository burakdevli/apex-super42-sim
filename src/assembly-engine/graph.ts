// Montaj bagimlilik grafigi: hangi parca hangisinden once sokulur, geri takma sirasi, is emri adimlari.
import type { Fastener, PartDef } from '../spec/types.ts';

export interface Step { ids: string[]; title: string; fast?: Fastener; part?: PartDef }
/** Vida takiminin ortak kimligi: "kater.v.3" -> "kater.v". */
export const setOf = (id: string): string => id.replace(/\.\d+$/, '');

export class Assembly {
  readonly need = new Map<string, string[]>(); readonly rev = new Map<string, string[]>(); readonly def = new Map<string, PartDef>();
  /** Sokulmus parcalar. */
  readonly off = new Set<string>();
  constructor(parts: PartDef[]) {
    for (const p of parts) if (!p.of) { this.def.set(p.id, p); this.need.set(p.id, p.need ?? []); this.rev.set(p.id, []); }
    for (const [id, n] of this.need) for (const q of n) this.rev.get(q)?.push(id);
  }
  /** Donguye giren parcalar (saglam grafikte bos). */
  cycles(): string[] { const st = new Map<string, number>(), bad: string[] = []; const go = (id: string): void => { const s = st.get(id); if (s === 1) { bad.push(id); return; } if (s) return; st.set(id, 1); for (const q of this.need.get(id) ?? []) go(q); st.set(id, 2); }; for (const id of this.need.keys()) go(id); return bad; }
  /** Sokmeyi engelleyen takili parcalar. */
  blockers(id: string): string[] { return (this.need.get(id) ?? []).filter(q => !this.off.has(q)); }
  /** Takmayi engelleyen (once takilmasi gereken) sokulu parcalar. */
  waiting(id: string): string[] { return (this.rev.get(id) ?? []).filter(q => this.off.has(q)); }
  canRemove(id: string): boolean { return !this.off.has(id) && !this.blockers(id).length; }
  canInstall(id: string): boolean { return this.off.has(id) && !this.waiting(id).length; }
  /** Hedefi sokmek icin gereken sira (sokulmusler haric), hedef sonda. */
  chain(id: string): string[] { const out: string[] = [], seen = new Set<string>(); const go = (q: string): void => { if (seen.has(q) || this.off.has(q)) return; seen.add(q); for (const n of this.need.get(q) ?? []) go(n); out.push(q); }; go(id); return out; }
  installChain(id: string): string[] { const out: string[] = [], seen = new Set<string>(); const go = (q: string): void => { if (seen.has(q) || !this.off.has(q)) return; seen.add(q); for (const n of this.rev.get(q) ?? []) go(n); out.push(q); }; go(id); return out; }
  /** Butun sokuluyu dogru sirayla geri takma listesi. */
  installAll(): string[] { const out: string[] = [], seen = new Set<string>(); for (const id of [...this.off]) for (const q of this.installChain(id)) if (!seen.has(q)) { seen.add(q); out.push(q); } return out; }
  /** Sirayi is adimlarina toplar: ayni vida takimi tek adimdir. */
  steps(ids: string[]): Step[] {
    const o: Step[] = [], at = new Map<string, Step>();
    for (const id of ids) {
      const d = this.def.get(id)!; if (!d.fast) { o.push({ ids: [id], title: d.name, part: d }); continue; }
      const k = setOf(id), s = at.get(k); if (s) s.ids.push(id); else { const n: Step = { ids: [id], title: '', fast: d.fast }; at.set(k, n); o.push(n); }
    }
    for (const s of o) if (s.fast) s.title = `${s.ids.length} × ${s.fast.size} ${s.fast.std}`; return o;
  }
  remove(id: string): boolean { if (!this.canRemove(id)) return false; this.off.add(id); return true; }
  install(id: string): boolean { if (!this.canInstall(id)) return false; this.off.delete(id); return true; }
}

/** Hazir is emirleri: gercek bakim isleri. */
export const ORDERS: { id: string; t: string; target: string; why: string; view: [number, number, number, number, number, number] }[] = [
  { id: 'pens', t: 'Pens değişimi', target: 'pens', why: 'Çubuk çapı değişince pens değişir. Pens yuvası ve konik yüzey talaşsız olmalıdır.', view: [0.5, 1.45, 1.05, -0.17, 1.15, 0.35] },
  { id: 'fener', t: 'Fener mili ön rulmanı', target: 'rul1', why: 'Isınma veya yüzeyde dalga izi varsa ön rulman takımı değiştirilir. Rulmanlar yağ filmi bozulmadan, ısıtılarak takılır.', view: [0.7, 1.9, 1.5, -0.4, 1.15, 0.35] },
  { id: 'canli', t: 'Canlı takım tahrik dişlisi', target: 'cdisli1', why: 'Şartname en az 5 yedek ister. Aşınan dişli kılavuzda hatve hatası yapar.', view: [1.1, 1.5, 0.9, -0.05, 1.05, 0.2] },
  { id: 'somun', t: 'ER25 mili ve rulmanı', target: 'burun5', why: 'ER25 konik ağzı çizilirse takım salgısı artar.', view: [0.5, 1.3, 1.05, -0.12, 1.12, 0.3] },
  { id: 'x1', t: 'Kule 1 X vidalı mili', target: 'x1v.mil', why: 'Boşluk artarsa çap ölçüsü yön değişiminde kayar. Mil, somunuyla birlikte değişir.', view: [0.5, 1.75, -2.5, -0.03, 0.85, -0.5] },
  { id: 'z2', t: 'Kule 2 Z servo motoru', target: 'z2v.motor', why: 'Kaplin gevşerse Z2 konumu kayar, delik boyu değişir.', view: [1.9, 1.5, 1.5, 0.6, 0.75, 0.35] },
  { id: 'kayis', t: 'Fener mili kayışı', target: 'kayis', why: 'Kayan kayış yüksek torkta devir düşürür ve kauçuk kokusu yapar.', view: [-2.3, 1.7, 1.6, -0.85, 1.05, 0.25] },
  { id: 'rkayis', t: 'Robust itici kayışı', target: 'f.kayis', why: 'Diş atlayan kayış Parça Boyu değerini bozar.', view: [-1.6, 2.1, 2.2, -2.2, 1.1, 0.3] },
  { id: 'fotosel', t: 'Robust fotoseli', target: 'f.fotosel', why: 'Kirli mercek sahte "çubuk yok" alarmı verir.', view: [-0.8, 1.8, 1.3, -1.2, 1.2, 0.35] },
  { id: 'pano', t: 'Syntec 22TB ünitesi', target: 'tb', why: 'Ünite değişiminden önce parametre yedeği alınır.', view: [0.9, 1.6, 2.4, 0.43, 1.45, 1.05] },
  { id: 'zincir', t: 'Talaş konveyörü zinciri', target: 'tk.disli1', why: 'Gevşek zincir ses yapar ve diş atlar.', view: [2.6, 1.5, 1.9, 1.65, 0.9, 0.3] },
];
