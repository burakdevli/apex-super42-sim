// Butun fiziksel kontrollerin tek giris noktasi: 3B tuslar, 2B pano ve klavye buradan gecer.
import { CTL, FEED_POS, RAP_POS, SPIN_POS } from '../spec/panel.ts';
import type { App } from './app.ts';

const N = { feed: FEED_POS.length, spin: SPIN_POS.length, rap: RAP_POS.length };
export class Controls {
  readonly down = new Set<string>(); private app: App; focus: string | null = null; onDraw: () => void = () => {}; /** Rehber icin son basilan kontrol. */ last = ''; onUse: (id: string) => void = () => {};
  constructor(app: App) { this.app = app; }
  private used(id: string): void { this.last = id; this.onUse(id); }
  private async say(p: Promise<string | null>): Promise<void> { const m = await p; if (m) this.app.toast(m, 'uyari'); }
  press(id: string, side = 1): void {
    const c = CTL.get(id); if (!c || this.down.has(id)) return; const { sim, sound, view } = this.app;
    if (c.kind === 'secici') { this.knob(id as 'feed', side); return; } if (c.kind === 'cark') { this.wheel(side); return; }
    this.down.add(id); view.press(`c.${id}`, true); this.app.stage.dirty(); sound.click(); this.used(id); void this.say(sim.cmd({ k: 'key', id, on: true })); this.onDraw(); navigator.vibrate?.(8);
  }
  release(id?: string): void { for (const q of id ? [id] : [...this.down]) { if (!this.down.delete(q)) continue; if (CTL.has(q)) { this.app.view.press(`c.${q}`, false); void this.app.sim.cmd({ k: 'key', id: q, on: false }); } else { this.app.view.press(q, false); void this.app.sim.cmd({ k: 'fkey', id: q.slice(2), on: false }); } } this.app.stage.dirty(); this.onDraw(); }
  tap(id: string): void { this.press(id); setTimeout(() => this.release(id), 90); }
  knob(id: 'feed' | 'spin' | 'rap', d: number): void { const s = this.app.sim.s; if (!s) return; const i = Math.max(0, Math.min(N[id] - 1, s.knob[id] + d)); this.app.sound.knob(); this.used(id); void this.app.sim.cmd({ k: 'knob', id, i }); }
  wheel(n: number): void { if (!n) return; this.app.view.spinWheel(n); this.app.sound.tick(); this.used('wheel'); void this.say(this.app.sim.cmd({ k: 'wheel', n })); this.app.stage.dirty(); this.onDraw(); }
  /** Robust el kumandasi: p.<id>. */
  pend(id: string): void { const k = `p.${id}`; if (this.down.has(k)) return; this.down.add(k); this.app.view.press(k, true); this.app.sound.click(); this.used(k); void this.say(this.app.sim.cmd({ k: 'fkey', id, on: true })); this.app.stage.dirty(); }
  do(c: Parameters<App['sim']['cmd']>[0], use = c.k as string): Promise<void> { this.app.sound.click(); this.used(use); return this.say(this.app.sim.cmd(c)); }
}
