// Ana is parcacigi tarafi: worker'a komut yollar, kare basina bir goruntu ister.
import type { MeshData } from '../machining-csg/mesh.ts';
import type { Op } from './hmi.ts';
import type { Cmd, CutMsg, PartMsg, Snap } from './sim.ts';

export type StockMsg = MeshData & { sMax: number };
export interface Events { snap: (s: Snap) => void; stock: (s: StockMsg | null) => void; part: (p: PartMsg) => void; cut: (p: CutMsg) => void; screen: (o: Op[]) => void; transfer: (t: { name: string; text: string }) => void }
export class SimClient {
  private w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' }); private busy = false; private acc = 0; private q = 0; private wait = new Map<number, (m: string | null) => void>();
  readonly on: { [K in keyof Events]: Events[K][] } = { snap: [], stock: [], part: [], cut: [], screen: [], transfer: [] };
  s: Snap | null = null; files = new Map<string, string>(); /** Dosya listesi degistikce artar. */ fver = 0; ready: Promise<void>; ms = 0; hint = ''; error: string | null = null;
  constructor() {
    let ok: () => void; this.ready = new Promise(r => { ok = r; });
    this.w.onerror = e => { this.error = e.message; console.error('Simülasyon iş parçacığı:', e.message); };
    this.w.onmessage = (e: MessageEvent) => {
      const d = e.data; if (d.t === 'ready') { this.files = new Map(d.files); ok(); return; }
      if (d.t === 'ack') { this.hint = d.hint; this.wait.get(d.q)?.(d.msg); this.wait.delete(d.q); return; }
      this.busy = false; this.ms = d.ms; this.s = d.s; if (d.files) { this.files = new Map(d.files); this.fver++; } if (d.stock !== undefined) this.on.stock.forEach(f => f(d.stock)); if (d.screen) this.on.screen.forEach(f => f(d.screen)); for (const p of d.cuts) this.on.cut.forEach(f => f(p)); for (const p of d.parts) this.on.part.forEach(f => f(p)); for (const o of d.out) if (o.transfer) this.on.transfer.forEach(f => f(o.transfer)); this.on.snap.forEach(f => f(d.s));
    };
  }
  cmd(c: Cmd): Promise<string | null> { const q = ++this.q; return new Promise(r => { this.wait.set(q, r); this.w.postMessage({ t: 'cmd', c, q }); }); }
  frame(dt: number): void { this.acc += dt; if (this.busy) return; this.busy = true; this.w.postMessage({ t: 'frame', dt: this.acc }); this.acc = 0; }
}
