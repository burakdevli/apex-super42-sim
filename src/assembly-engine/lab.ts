// Sokum laboratuvari: secim, sokme/takma canlandirmasi, patlatma, ayirma ve kesit.
import { Vector3 } from 'three';
import { section, setSection } from '../scene/materials.ts';
import type { Part, PartStore } from '../scene/parts.ts';
import type { GroupDef } from '../spec/types.ts';
import { noteOf } from './notes.ts';
import { Assembly, type Step } from './graph.ts';
import { Spares, spareOf } from './spares.ts';

interface Anim { p: Part; to: 0 | 1; t: number; d: number; wait: number; from: number }
export type CutAxis = 'x' | 'y' | 'z';
const SEL = 0xffb347, HOV = 0xffe3b8, BAD = 0xff5a44, NEXT = 0xffc861;
const V = new Vector3();
/** Patlatma: grubun parca aciklik katsayisi ve kizak zincirinin eklenen otelemesi (mm). */
const SPREAD: Record<string, number> = { kabin: 2.3, kule1: 1.1, kule2: 1.1, fener: 1.1 };
const NODE: Record<string, [number, number, number]> = { t1z: [0, 260, 0], t1x: [0, 330, 0], t1y: [0, 0, 330], t2z: [0, 200, 60], t2x: [-160, 0, 260], fener: [-120, 240, 0] };
export class Lab {
  readonly asm: Assembly; readonly groups: Map<string, GroupDef>; sel: Part | null = null; hov: Part | null = null; explode = 0; keep = false; iso: Set<string> | null = null; hist: string[] = [];
  /** Vurgulanan siradaki parcalar (is emri). */
  mark = new Set<string>(); private bad = new Map<string, number>(); private anims = new Map<Part, Anim>(); private store: PartStore; cut: { ax: CutAxis; k: number; flip: boolean } | null = null;
  onChange: () => void = () => {}; onSound: (k: 'bolt' | 'put') => void = () => {};
  constructor(store: PartStore, groups: GroupDef[]) { this.store = store; for (const p of store.parts) if (!p.def.fast && !p.def.of) p.def.note ??= noteOf(p.def.id); this.asm = new Assembly(store.parts.map(p => p.def)); this.groups = new Map(groups.map(g => [g.id, g])); }
  part(id: string): Part { return this.store.byId.get(id)!; }
  get busy(): boolean { return this.anims.size > 0; }

  private paint(p: Part): void {
    const id = p.def.id, t = this.bad.has(id) ? BAD : this.sel === p ? SEL : this.mark.has(id) ? NEXT : this.hov === p ? HOV : 0xffffff, g = t === 0xffffff ? 1 : t === HOV ? 1.08 : 1.25;
    this.store.look(p, { tint: t, glow: g, hidden: this.hiddenNow(p) });
  }
  private hiddenNow(p: Part): boolean { const id = p.def.id; return (this.asm.off.has(id) && !this.anims.has(p) && !this.keep) || (!!this.iso && !this.iso.has(id)) || this.spares.gone(id); }
  readonly spares = new Spares();
  /** Sokulu parcayi raftan yenisiyle degistirir; raftaki adet azalir. */
  replace(id: string): string | null { const e = this.spares.take(id, this.asm.off.has(id)); if (!e) this.shelf(); return e; }
  restock(): void { this.spares.refill(); this.shelf(); }
  private shelf(): void { for (const id of this.asm.def.keys()) if (id.startsWith('yedek.')) this.paint(this.part(id)); this.onChange(); }
  hasSpare(id: string): boolean { return spareOf(id) !== null; }
  repaint(): void { for (const id of this.asm.def.keys()) this.paint(this.part(id)); }
  select(p: Part | null): void { const o = this.sel; this.sel = p ? this.store.owner(p) : null; if (o) this.paint(o); if (this.sel) this.paint(this.sel); if (o !== this.sel) this.onChange(); }
  hover(p: Part | null): boolean { const n = p ? this.store.owner(p) : null; if (n === this.hov) return false; const o = this.hov; this.hov = n; if (o) this.paint(o); if (n) this.paint(n); return true; }
  setMark(ids: string[]): void { const o = [...this.mark]; this.mark = new Set(ids); for (const id of new Set([...o, ...ids])) this.paint(this.part(id)); }
  /** Engelleyen parcalari kisa sure kirmizi gosterir. */
  flash(ids: string[]): void { for (const id of ids) { this.bad.set(id, 0.9); this.paint(this.part(id)); } }

  /** Verilen sirayi soker veya takar; ayni vida takimi pes pese baslar. */
  run(ids: string[], off: boolean): number {
    const steps = this.asm.steps(ids), k = Math.min(1, 8 / Math.max(1, steps.length)); let t = 0, n = 0;
    for (const s of steps) { const d = (s.fast ? 0.55 : 0.75) * Math.max(0.35, k); let i = 0; for (const id of s.ids) { if (!(off ? this.asm.remove(id) : this.asm.install(id))) continue; n++; const p = this.part(id); if (off) { this.hist.push(id); this.spares.fresh.delete(id); } else { const q = this.hist.lastIndexOf(id); if (q >= 0) this.hist.splice(q, 1); }
      const a = this.anims.get(p); this.anims.set(p, { p, to: off ? 1 : 0, t: 0, d, wait: t + i++ * Math.min(0.05, 0.5 / s.ids.length), from: a ? p.off : off ? 0 : 1 }); if (!off) { p.off = 1; this.store.touch(p); } this.paint(p); } t += d * 0.8 + 0.08; }
    if (n) this.onChange(); return n;
  }
  remove(id: string): string[] { const b = this.asm.blockers(id); if (b.length) { this.flash(b); return b; } this.run([id], true); return []; }
  install(id: string): string[] { const b = this.asm.waiting(id); if (b.length) return b; this.run([id], false); return []; }
  undo(): void { const id = this.hist[this.hist.length - 1]; if (!id) return; const s = this.asm.def.get(id)!.fast ? this.hist.filter(q => q.replace(/\.\d+$/, '') === id.replace(/\.\d+$/, '')) : [id]; this.run(s, false); }
  installAll(now = false): void { const l = this.asm.installAll(); if (!now) { this.run(l, false); return; } for (const id of l) { this.asm.install(id); const p = this.part(id); p.off = 0; this.store.touch(p); } this.anims.clear(); this.hist = []; this.iso = null; this.mark.clear(); this.repaint(); this.onChange(); }
  setKeep(v: boolean): void { this.keep = v; for (const id of this.asm.off) this.paint(this.part(id)); }
  setIso(ids: Iterable<string> | null): void { this.iso = ids ? new Set(ids) : null; this.repaint(); this.onChange(); }

  /** Patlatilmis gorunus: 0..1. Grup otesi + dugum zinciri otesi + parcanin kendi sokum yonu. */
  setExplode(k: number): void {
    this.explode = k; const v = new Vector3(); for (const id of this.asm.def.keys()) {
      const p = this.part(id), d = p.def, g = this.groups.get(d.g), o = d.fast ? this.owner(id) : null, m = SPREAD[d.g] ?? 0.85; v.set(0, 0, 0);
      if (o?.def.dir) v.addScaledVector(V.set(...o.def.dir), (o.def.dist ?? 120) * m * k); if (d.dir) v.addScaledVector(V.set(...d.dir), (d.dist ?? 120) * (d.fast ? 1.5 : m) * k);
      if (g) v.addScaledVector(V.set(...g.dir), g.dist * (d.g === 'konsol' ? 2.6 : 1.25) * k); for (let n: typeof p.node | null = p.node; n; n = n.parent) { const e = NODE[n.def.id]; if (e) v.addScaledVector(V.set(...e), k); } const e = d.g === 'fener' ? NODE.fener : null; if (e) v.addScaledVector(V.set(...e), k);
      p.ex.copy(v); this.store.touch(p);
    }
  }
  private own = new Map<string, Part | null>();
  /** Vidanin bagladigi parca. */
  owner(id: string): Part | null { let o = this.own.get(id); if (o === undefined) { const r = this.asm.rev.get(id)?.find(q => !this.asm.def.get(q)!.fast); o = r ? this.part(r) : null; this.own.set(id, o); } return o; }

  /** Kesit duzlemi. k: 0..1 makine boyunca. */
  setCut(c: { ax: CutAxis; k: number; flip: boolean } | null): void {
    const was = !!this.cut; this.cut = c; if (c) { const R = { x: [-3.5, 2.2], y: [0, 2.7], z: [-1.6, 1.2] }[c.ax], v = R[0] + (R[1] - R[0]) * c.k, s = c.flip ? 1 : -1; section.normal.set(c.ax === 'x' ? s : 0, c.ax === 'y' ? s : 0, c.ax === 'z' ? s : 0); section.constant = -s * v; } if (was !== !!c) setSection(!!c);
  }
  clip = (p: Vector3): boolean => !this.cut || section.normal.x * p.x * 0.001 + section.normal.y * p.y * 0.001 + section.normal.z * p.z * 0.001 + section.constant >= 0;

  tick(dt: number): boolean {
    for (const [id, t] of this.bad) { if (t - dt <= 0) { this.bad.delete(id); this.paint(this.part(id)); } else this.bad.set(id, t - dt); }
    for (const a of [...this.anims.values()]) { if (a.wait > 0) { a.wait -= dt; if (a.wait <= 0) this.onSound(a.p.def.fast ? 'bolt' : 'put'); continue; } a.t += dt; const k = Math.min(1, a.t / a.d), e = a.to ? k * k * (3 - 2 * k) : 1 - (1 - k) ** 3; a.p.off = a.from + (a.to - a.from) * e; this.store.touch(a.p); if (k >= 1) { this.anims.delete(a.p); this.paint(a.p); } }
    return this.anims.size > 0 || this.bad.size > 0;
  }
}
export type { Step };
