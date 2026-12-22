// 2B pano: 22TB ve ST4022T ayni kayittan cizilir; dokunmatikte bolge yakinlastirmasi vardir.
import type { Op } from '../cnc-core/hmi.ts';
import type { Snap } from '../cnc-core/sim.ts';
import { CTL, CTLS, OP, TB, type Unit } from '../spec/panel.ts';
import type { App } from './app.ts';
import type { Controls } from './controls.ts';
import { h } from './dom.ts';
import { drawUnit, hitUnit } from './panel2d.ts';

type R = [number, number, number, number];
const REG: Record<Unit, [string, R][]> = { tb: [['Tamı', [0, 0, 400, 218]], ['Ekran', [18, 10, 260, 202]], ['Tuşlar', [264, 14, 128, 178]]], op: [['Tamı', [0, 0, 400, 212]], ['Hareket', [96, 60, 118, 138]], ['Mod', [215, 60, 96, 138]], ['Çark ve oranlar', [8, 8, 300, 130]], ['Başlat', [312, 14, 82, 186]]] };
export class Dock {
  readonly el = h('div', { class: 'dok' }); private app: App; private ctl: Controls; private u: Record<Unit, { cv: HTMLCanvasElement; r: R; box: HTMLElement; key: string; at: number }>; private ops: Op[] = []; private hot: string | null = null; private wheel = 0; private tip = h('p', { class: 'dokipucu', 'aria-live': 'off' }); show: 'iki' | Unit = 'iki';
  constructor(app: App, ctl: Controls) {
    this.app = app; this.ctl = ctl; ctl.onDraw = () => this.draw(true); app.sim.on.screen.push(o => { this.ops = o; });
    this.u = { tb: this.make('tb'), op: this.make('op') }; this.el.append(this.u.tb.box, this.u.op.box, this.tip); this.idle();
    new ResizeObserver(() => this.draw(true)).observe(this.el);
  }
  private idle(): void { this.tip.textContent = 'Tuşun görevini görmek için üstüne gelin. El çarkı ve seçiciler tekerlekle döner.'; }
  private make(unit: Unit): { cv: HTMLCanvasElement; r: R; box: HTMLElement; key: string; at: number } {
    const cv = h('canvas', { tabindex: '0', role: 'application', 'aria-label': unit === 'tb' ? 'Syntec 22TB kontrol ünitesi' : 'Syntec ST4022T makine panosu', id: `pano-${unit}` }), o = { cv, r: REG[unit][0][1], box: h('div', { class: 'birim' }), key: '', at: 0 };
    const chips = h('div', { class: 'bolge', role: 'group', 'aria-label': 'Yakınlaştırma bölgesi' }); const dr = (): void => { chips.replaceChildren(...REG[unit].map(([t, r]) => h('button', { type: 'button', 'aria-pressed': String(o.r === r), onclick: () => { o.r = r; dr(); this.size(unit); this.draw(true); o.box.scrollIntoView({ block: 'nearest' }); } }, t))); }; dr();
    o.box.append(h('div', { class: 'birimbas' }, h('b', null, unit === 'tb' ? 'SYNTEC 22TB' : 'ST4022T'), chips), cv);
    const at = (e: PointerEvent | WheelEvent): [number, number] => { const b = cv.getBoundingClientRect(); return [o.r[0] + ((e.clientX - b.left) / b.width) * o.r[2], o.r[1] + ((e.clientY - b.top) / b.height) * o.r[3]]; };
    let drag: { id: string; a: number; acc: number } | null = null; const W = CTL.get('wheel')!;
    cv.addEventListener('pointerdown', e => { const [x, y] = at(e), c = hitUnit(unit, x, y, e.pointerType === 'mouse' ? 1.4 : 4); if (!c) return; e.preventDefault(); cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); this.ctl.focus = null; if (c.kind === 'cark') { drag = { id: c.id, a: Math.atan2(y - W.v, x - W.u), acc: 0 }; return; } this.ctl.press(c.id, x < c.u ? -1 : 1); });
    cv.addEventListener('pointermove', e => { const [x, y] = at(e); if (drag) { const a = Math.atan2(y - W.v, x - W.u); let d = a - drag.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; drag.a = a; drag.acc += d / (Math.PI / 50); const n = Math.trunc(drag.acc); if (n) { drag.acc -= n; this.turn(n); } return; } const c = hitUnit(unit, x, y, 1.4); if ((c?.id ?? null) !== this.hot) { this.hot = c?.id ?? null; cv.style.cursor = c ? 'pointer' : 'default'; c ? (this.tip.replaceChildren(h('b', null, c.t || c.id), ` ${c.help}`)) : this.idle(); this.draw(true); } });
    const up = (): void => { drag = null; this.ctl.release(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (this.hot) { this.hot = null; this.idle(); this.draw(true); } });
    cv.addEventListener('wheel', e => { const c = hitUnit(unit, ...at(e), 1.4); if (!c) return; if (c.kind === 'cark') { e.preventDefault(); this.turn(e.deltaY < 0 ? 1 : -1); } else if (c.kind === 'secici') { e.preventDefault(); this.ctl.knob(c.id as 'feed', e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    cv.addEventListener('keydown', e => this.keys(e, unit)); cv.addEventListener('keyup', e => { if ((e.key === ' ' || e.key === 'Enter') && this.ctl.focus) this.ctl.release(); }); cv.addEventListener('blur', () => { this.ctl.focus = null; this.ctl.release(); this.draw(true); }); return o;
  }
  private turn(n: number): void { this.wheel += n * Math.PI / 50; this.ctl.wheel(n); }
  /** Klavye: 22TB odaktayken yazi dogrudan gider; Ctrl+ok ile kontroller arasinda gezilir. */
  private keys(e: KeyboardEvent, unit: Unit): void {
    const go = (dx: number, dy: number): void => { const L = CTLS.filter(c => c.unit === unit && c.kind !== 'kapak'), f = CTL.get(this.ctl.focus ?? '') ?? L[0]; if (!this.ctl.focus) { this.ctl.focus = f.id; } else { let b = null as typeof f | null, bd = 1e9; for (const c of L) { const x = c.u - f.u, y = c.v - f.v, m = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (m > 3 && m + s * 2.4 < bd) { bd = m + s * 2.4; b = c; } } if (b) this.ctl.focus = b.id; } const c = CTL.get(this.ctl.focus)!; this.tip.replaceChildren(h('b', null, c.t || c.id), ` ${c.help}`); this.draw(true); };
    const ar: Record<string, [number, number, string]> = { ArrowLeft: [-1, 0, 'left'], ArrowRight: [1, 0, 'right'], ArrowUp: [0, -1, 'up'], ArrowDown: [0, 1, 'down'] }, a = ar[e.key];
    if (a) { e.preventDefault(); unit === 'op' || e.ctrlKey ? go(a[0], a[1]) : this.ctl.tap(a[2]); return; }
    if ((e.key === ' ' || e.key === 'Enter') && this.ctl.focus) { e.preventDefault(); if (!e.repeat) { const c = CTL.get(this.ctl.focus)!; this.ctl.press(c.id, e.shiftKey ? -1 : 1); } return; }
    if (unit === 'op') return; const m: Record<string, string> = { Enter: 'enter', Backspace: 'back', PageUp: 'pgup', PageDown: 'pgdn', Home: 'homeend', Escape: 'sk_geri' };
    if (/^F[1-8]$/.test(e.key)) { e.preventDefault(); this.ctl.tap(`sk_${e.key}`); } else if (m[e.key]) { e.preventDefault(); this.ctl.tap(m[e.key]); } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); void this.app.sim.cmd({ k: 'type', s: e.key }); }
  }
  private size(unit: Unit): void { const o = this.u[unit]; o.cv.style.aspectRatio = `${o.r[2]} / ${o.r[3]}`; o.cv.style.maxWidth = `min(100%, calc(var(--ph) * ${(o.r[2] / o.r[3]).toFixed(3)}))`; }
  setShow(s: 'iki' | Unit): void { this.show = s; this.el.dataset.show = s; for (const k of ['tb', 'op'] as const) this.u[k].box.hidden = s !== 'iki' && s !== k; this.draw(true); }
  /** Rehberin gosterdigi tusu cerceveler. */
  hint: string | null = null;
  draw(force = false, now = performance.now()): void {
    const s = this.app.sim.s; if (!s || !this.el.isConnected || !this.el.clientWidth) return;
    for (const unit of ['tb', 'op'] as const) {
      const o = this.u[unit]; if (o.box.hidden) continue; const k = this.sig(s, unit, now); if (!force && (k === o.key || now - o.at < (unit === 'tb' ? 90 : 40))) continue; o.key = k; o.at = now; this.size(unit);
      const w = o.cv.clientWidth, dpr = Math.min(2, devicePixelRatio), hh = w * o.r[3] / o.r[2], W = Math.round(w * dpr), H = Math.round(hh * dpr); if (o.cv.width !== W || o.cv.height !== H) { o.cv.width = W; o.cv.height = H; } const g = o.cv.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#15171a'; g.fillRect(0, 0, W, H); const z = W / o.r[2]; g.scale(z, z); g.translate(-o.r[0], -o.r[1]);
      drawUnit(g, unit, { leds: new Set(s.leds), knob: s.knob, wheel: this.wheel, key: s.keySw, cover: s.cover, estop: s.estop, power: s.power, down: this.ctl.down, hot: this.hot, focus: this.hint && CTL.get(this.hint)?.unit === unit ? (Math.floor(now / 450) % 2 ? this.hint : null) : this.ctl.focus, ops: s.power ? this.ops : [] });
    }
  }
  private opsN = 0; private last: Op[] | null = null;
  private sig(s: Snap, unit: Unit, now: number): string { if (this.ops !== this.last) { this.last = this.ops; this.opsN++; } return `${this.hint ? Math.floor(now / 450) : ''}|${this.ctl.focus}|${unit === 'tb' ? `${this.opsN}|${s.power}` : `${s.leds.join()}|${s.knob.feed},${s.knob.spin},${s.knob.rap}|${s.keySw}|${s.cover.toFixed(2)}|${s.estop}|${this.wheel.toFixed(2)}`}`; }
}
void TB; void OP;
