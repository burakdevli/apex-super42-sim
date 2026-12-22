// Bolum 3: egitim merkezi. Ders listesi, okuma paneli, sinav ve 3B gorev baglantilari.
import { LESSONS, MODULES, type Lesson } from '../academy-tr/lessons.ts';
import { taskOf } from '../academy-tr/tasks.ts';
import type { Snap } from '../cnc-core/sim.ts';
import type { App } from './app.ts';
import { btn, fill, h, icon } from './dom.ts';
import type { Shell } from './shell.ts';

const KEY = 'apex-egitim';
interface Prog { oku: string[]; gorev: string[]; sinav: Record<string, number> }
export class Section3 {
  readonly left = h('div', { class: 'pan' }); readonly right = h('div', { class: 'pan ders' }); readonly tools = h('div'); private app: App; private sh: Shell; private cur: Lesson = LESSONS[0]; private p: Prog = { oku: [], gorev: [], sinav: {} }; private ans = new Map<number, number>();
  constructor(app: App, sh: Shell) { this.app = app; this.sh = sh; try { this.p = { ...this.p, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* kayit yoksa bos baslar */ } sh.guide.onDone = id => { if (!this.p.gorev.includes(id)) this.p.gorev.push(id); this.save(); if (this.back) { const l = this.back; this.back = null; this.sh.open(3); this.show(l); } }; }
  private back: Lesson | null = null;
  private save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.p)); } catch { /* ozel pencere */ } if (this.app.sec === 3) this.list(); }
  enter(): void { const id = location.hash.split('/')[1], l = LESSONS.find(q => q.id === id); if (l) this.cur = l; this.list(); this.show(this.cur); }
  leave(): void { this.app.view.setXray('yok'); }
  update(_s: Snap): void { /* dersler benzetimden bagimsizdir */ }
  private done(l: Lesson): boolean { return this.p.oku.includes(l.id) && (l.gorev ?? []).every(g => this.p.gorev.includes(g)) && (!l.sinav || this.p.sinav[l.id] === l.sinav.length); }
  private list(): void { const n = LESSONS.filter(l => this.done(l)).length; fill(this.left, h('header', null, h('p', { class: 'say' }, h('b', null, n), ` / ${LESSONS.length} ders tamam`)), h('div', { class: 'liste' }, MODULES.map((m, i) => h('section', { class: 'mod' }, h('h3', null, `${i + 1}. ${m.t}`), LESSONS.filter(l => l.m === m.id).map(l => h('button', { type: 'button', class: `satir${l === this.cur ? ' sec' : ''}`, 'data-ders': l.id, onclick: () => { this.show(l); document.body.dataset.yan = 'sag'; } }, h('span', null, l.t), this.done(l) ? icon('ok') : h('i', null, `${l.dk} dk`))))))); }
  show(l: Lesson): void {
    this.cur = l; this.ans.clear(); history.replaceState(null, '', `#egitim/${l.id}`); this.list(); const i = LESSONS.indexOf(l), m = MODULES.find(q => q.id === l.m)!; if (l.bak) { this.app.view.setXray(l.ron ? 'kabin' : 'yok'); this.app.stage.go({ p: [l.bak[0], l.bak[1], l.bak[2]], t: [l.bak[3], l.bak[4], l.bak[5]] }, 1100); }
    const body = h('article', { class: 'metin', html: l.html }); body.querySelectorAll('table').forEach(t => { const w = h('div', { class: 'tkay' }); t.replaceWith(w); w.appendChild(t); });
    fill(this.right, h('div', { class: 'liste' }, h('p', { class: 'alt' }, m.t), h('h2', null, l.t), body, l.gorev?.length ? h('section', { class: 'gorevler' }, h('h3', null, '3B görev'), l.gorev.map(g => { const t = taskOf(g)!; return h('div', { class: 'gorevs' }, h('span', null, t.t, this.p.gorev.includes(g) ? h('em', null, ' tamamlandı') : null), btn(this.p.gorev.includes(g) ? 'Tekrarla' : 'Makinede yap', () => { this.back = l; this.sh.guide.startId(g); }, { c: 'ana', ic: 'oynat' })); })) : null, l.sinav ? this.quiz(l) : null,
      h('div', { class: 'dugme' }, btn(this.p.oku.includes(l.id) ? 'Okundu' : 'Dersi okudum', () => { if (!this.p.oku.includes(l.id)) this.p.oku.push(l.id); this.save(); this.show(l); }, { ic: 'ok', id: 'ders-okudum', c: this.p.oku.includes(l.id) ? '' : 'ana' }), i < LESSONS.length - 1 ? btn('Sonraki ders', () => { if (!this.p.oku.includes(l.id)) this.p.oku.push(l.id); this.save(); this.show(LESSONS[i + 1]); }, { ic: 'saga', id: 'ders-sonraki' }) : null))); this.right.firstElementChild!.scrollTop = 0; this.app.stage.dirty(3);
  }
  private quiz(l: Lesson): HTMLElement { const box = h('section', { class: 'sinav' }), dr = (): void => { const ok = l.sinav!.filter((q, i) => this.ans.get(i) === q.d).length; fill(box, h('h3', null, 'Kendinizi sınayın'), l.sinav!.map((q, i) => { const a = this.ans.get(i); return h('fieldset', null, h('legend', null, q.s), q.c.map((c, k) => h('button', { type: 'button', class: `sec${a === undefined ? '' : k === q.d ? ' dogru' : a === k ? ' yanlis' : ''}`, onclick: () => { if (this.ans.has(i)) return; this.ans.set(i, k); if (this.ans.size === l.sinav!.length) { this.p.sinav[l.id] = Math.max(this.p.sinav[l.id] ?? 0, l.sinav!.filter((z, y) => this.ans.get(y) === z.d).length); this.save(); } dr(); } }, c)), a !== undefined ? h('p', null, q.n) : null); }), this.ans.size === l.sinav!.length ? h('p', { class: `sonuc ${ok === l.sinav!.length ? 'iyi' : 'kotu'}` }, `${ok} / ${l.sinav!.length} doğru`, ok < l.sinav!.length ? btn('Yeniden dene', () => { this.ans.clear(); dr(); }, { c: 'dar' }) : null) : null); }; dr(); return box; }
}
