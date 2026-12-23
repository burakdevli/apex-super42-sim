// Rehber karti: adimi gosterir, durumu denetler, dogru kontrolu isaretler.
import type { Env, GStep, Task } from '../academy-tr/tasks.ts';
import { jobTask, taskOf } from '../academy-tr/tasks.ts';
import { gsay } from '../cnc-core/dialect.ts';
import { JOB } from '../cnc-core/programs.ts';
import type { Snap } from '../cnc-core/sim.ts';
import { CTL, ctlPos } from '../spec/panel.ts';
import type { App } from './app.ts';
import { btn, fill, h } from './dom.ts';
import type { Shell } from './shell.ts';

export class Guide {
  readonly el = h('section', { class: 'rehber', hidden: true, 'aria-label': 'Rehber', 'aria-live': 'polite' }); private app: App; private sh: Shell; task: Task | null = null; i = 0; private env!: Env; private ready = false; private hold = 0; private mark = h('div', { class: 'isaret' }); private markOff: (() => void) | null = null; onDone: (id: string) => void = () => {};
  constructor(app: App, sh: Shell) { this.app = app; this.sh = sh; sh.ctl.onUse = id => { this.env?.used.add(id); }; }
  startJob(id: string): void { void this.start(jobTask(JOB.get(id)!)); }
  startId(id: string): void { const t = taskOf(id); if (t) void this.start(t); }
  async start(t: Task): Promise<void> {
    const { app, sh } = this; this.stop(); sh.open(t.sec); this.task = t; this.i = 0; this.ready = false; app.view.clearParts(); sh.s2.parcalar.length = 0; if (t.sec === 2) { for (const c of t.init) await app.sim.cmd(c); if (t.fault) sh.s2.inject(t.fault); if (t.id === 'ofset' || t.id.startsWith('is-')) sh.s2.draw(); } else if (t.order) sh.s1.startOrder(t.order);
    setTimeout(() => { if (this.task !== t || !app.sim.s) return; this.env = { used: new Set(), s0: app.sim.s, parts: sh.s2.parcalar, off: app.lab.asm.off, fresh: app.lab.spares.fresh }; this.ready = true; this.show(); }, 250);
  }
  stop(): void { this.task = null; this.el.hidden = true; this.sh.dock.hint = null; this.markOff?.(); this.markOff = null; clearTimeout(this.hold); this.hold = 0; }
  private cur(): GStep { return this.task!.steps[this.i]; }
  private show(): void {
    const t = this.task!, s = this.cur(), { sh, app } = this; this.env.used.clear(); if (t.sec === 2) { if (s.slot) sh.s2.pickSlot(s.slot); if (s.tab) sh.s2.setTab(s.tab); if (s.right) sh.s2.setRight(s.right); if (s.view) sh.s2.look(s.view); if (s.tab && !s.hint) document.body.dataset.yan = 'sol'; else if (s.hint || s.right) document.body.dataset.yan = 'sag'; }
    sh.dock.hint = s.hint ?? null; sh.dock.draw(true); this.markOff?.(); this.markOff = null; if (s.hint && CTL.has(s.hint)) { const p = ctlPos(CTL.get(s.hint)!); this.markOff = app.anchor(this.mark, () => app.rcv(p)); }
    const can = !!(s.auto || s.tap), tip = app.sim.s?.gtype ?? 'C'; fill(this.el, h('header', null, h('h3', null, t.t), h('i', null, `${this.i + 1} / ${t.steps.length}`), btn('', () => this.stop(), { ic: 'kapat', c: 'dar', title: 'Rehberi kapat', id: 'rehber-kapat' })), h('p', null, gsay(s.t, tip)), s.why ? h('p', { class: 'neden' }, gsay(s.why, tip)) : null, h('div', { class: 'dugme' }, !s.ok ? btn(this.i === t.steps.length - 1 ? 'Bitir' : 'Anladım', () => this.next(), { c: 'ana', ic: 'ok', id: 'rehber-tamam' }) : null, can ? btn('Benim yerime yap', () => this.doit(s), { id: 'rehber-yap' }) : null, this.i ? btn('Önceki', () => { this.i--; this.show(); }, { ic: 'sola' }) : null), h('div', { class: 'cubuk' }, h('u', { style: `width:${((this.i + 1) / t.steps.length) * 100}%` }))); this.el.hidden = false; app.stage.dirty(3);
  }
  private did = 0;
  private doit(s: GStep): void { const { sh } = this, now = performance.now(); if (this.hold || now - this.did < 500) return; this.did = now; // cift tik kontrolu geri cevirmesin
    for (const c of s.auto ?? []) void sh.ctl.do(c, c.k); const L = s.tap === 'sbkstart' ? ['sbk', 'start'] : s.tap?.split(',') ?? []; L.forEach((id, i) => setTimeout(() => { if (id === 'sbk' && s.tap === 'sbkstart' && !this.app.sim.s?.tg.sbk) return; sh.ctl.tap(id); }, 60 + i * 420)); }
  next(): void { clearTimeout(this.hold); this.hold = 0; const t = this.task; if (!t) return; if (this.i < t.steps.length - 1) { this.i++; this.show(); return; } const id = t.id; this.stop(); this.app.toast(`Görev tamamlandı: ${t.t}`, 'tamam'); this.app.sound.ok(); this.onDone(id); }
  update(s: Snap): void { if (!this.task || !this.ready || this.hold) return; const c = this.cur(); if (c.ok?.(s, this.env)) this.hold = window.setTimeout(() => { this.hold = 0; this.next(); }, 450); }
  /** Soküm gorevlerinde benzetim durur; durum burada denetlenir. */
  poll(): void { if (this.task?.sec === 1 && this.app.sim.s) this.update(this.app.sim.s); }
}
