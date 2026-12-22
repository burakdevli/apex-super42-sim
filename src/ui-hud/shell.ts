// Kabuk: ust cubuk, bolum gecisi, 3B sahne girdileri ve klavye kisayollari.
import type { Snap } from '../cnc-core/sim.ts';
import type { Part } from '../scene/parts.ts';
import type { App, Sec } from './app.ts';
import { Controls } from './controls.ts';
import { Dock } from './dock.ts';
import { btn, h, icon } from './dom.ts';
import { Guide } from './guide.ts';
import { Section1 } from './section1.ts';
import { Section2 } from './section2.ts';
import { Section3 } from './section3.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const HASH: Record<Sec, string> = { 1: '#sokum', 2: '#calistirma', 3: '#egitim' };
export class Shell {
  readonly ctl: Controls; readonly dock: Dock; readonly s1: Section1; readonly s2: Section2; readonly s3: Section3; readonly guide: Guide; private app: App; private nav: HTMLButtonElement[] = []; private hover = 0; private mx = 0; private my = 0;
  constructor(app: App) {
    this.app = app; this.ctl = new Controls(app); this.dock = new Dock(app, this.ctl); this.s1 = new Section1(app); this.s2 = new Section2(app, this.ctl, this.dock); this.guide = new Guide(app, this); this.s3 = new Section3(app, this); app.lab.onSound = k => app.sound[k]();
    this.s2.onGuide = id => this.guide.startJob(id); const names: [Sec, string][] = [[1, 'Söküm'], [2, 'Çalıştırma'], [3, 'Eğitim']];
    this.nav = names.map(([n, t]) => h('button', { type: 'button', id: `bolum-${n}`, onclick: () => this.open(n) }, t)); const snd = btn('', () => { const v = app.sound.toggle(); snd.replaceChildren(icon(v ? 'ses' : 'sessiz')); snd.setAttribute('aria-pressed', String(v)); }, { ic: 'sessiz', title: 'Makine sesi', id: 'ses' });
    const dlg = h('dialog', { id: 'kisa' }, h('h2', null, 'Kullanım'), h('dl', null, [['Sürükle', 'Kamerayı döndürür. Sağ tuş veya iki parmak kaydırır.'], ['Tekerlek', 'İmlecin olduğu yere yaklaşır. Çark ve seçicilerin üstünde onları döndürür.'], ['Dokun', 'Parçayı seçer; pano tuşuna basar.'], ['Çift dokun', 'Parçaya yaklaşır.'], ['1 2 3', 'Bölümler arasında geçer.'], ['G I T P B', 'Genel, iç bölge, takım ucu, pano, besleyici bakışı.'], ['R', 'Röntgen'], ['Boşluk', 'Çalıştırma bölümünde Cycle Start'], ['H', 'Feed Hold'], ['Esc', 'Acil duruş (Çalıştırma) veya seçimi bırakma (Söküm)'], ['22TB odaktayken', 'Klavye doğrudan ekrana yazar; F1–F8 yazılım tuşlarıdır.']].map(([a, b]) => [h('dt', null, a), h('dd', null, b)])), h('p', { class: 'not' }, 'Açık kaynak: Three.js, three-mesh-bvh, replicad ve OpenCascade. Bu site eğitim amaçlıdır; gerçek makinede üretici kılavuzu geçerlidir.'), h('form', { method: 'dialog' }, h('button', { class: 'b ana' }, 'Kapat'))); document.body.appendChild(dlg);
    $('#ust').append(h('div', { id: 'marka' }, 'APE', h('em', null, 'X'), h('span', null, 'SUPER42')), h('nav', { id: 'bolumler', 'aria-label': 'Bölümler' }, this.nav), h('div', { id: 'ustsag' }, snd, btn('', () => dlg.showModal(), { ic: 'menu', title: 'Kullanım ve kısayollar', id: 'yardim' }), btn('', () => { document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen(); }, { ic: 'tam', title: 'Tam ekran', id: 'tamekran' })));
    const alt = $('#alt'), y = (k: 'sol' | 'sag'): HTMLButtonElement => h('button', { type: 'button', id: `yan-${k}`, onclick: () => { document.body.dataset.yan = k; this.dock.draw(true); } }); alt.append(y('sol'), y('sag')); new MutationObserver(() => this.side()).observe(document.body, { attributes: true, attributeFilter: ['data-yan'] });
    $('#view').append(app.layer, this.s2.statusEl, this.guide.el, app.bar); this.input(); this.keys(); window.addEventListener('hashchange', () => { const n = this.fromHash(); if (n && n !== app.sec) this.open(n); });
  }
  private fromHash(): Sec | null { const e = Object.entries(HASH).find(([, v]) => location.hash.startsWith(v)); return e ? +e[0] as Sec : null; }
  start(): void { this.app.sec = 0 as Sec; const n = this.fromHash(); this.open(n ?? 1); if (!n) this.welcome(); }
  private welcome(): void {
    const c = h('div', { id: 'acilis' }, btn('', () => c.remove(), { ic: 'kapat', c: 'kap ikb', title: 'Kapat' }), h('h2', null, 'Makine hazır'), h('p', null, 'Döndürün, yaklaşın, bir parçaya dokunun. İsterseniz buradan başlayın:'), btn('Pens değiştirerek sökümü öğren', () => { c.remove(); this.open(1); this.s1.startOrder('pens'); }, { ic: 'sok', id: 'ac-1' }), btn('İlk parçayı rehberle işle', () => { c.remove(); this.guide.startJob('pim'); }, { ic: 'oynat', id: 'ac-2' }), btn('Çubuk neden sıkışır? Röntgenle gör', () => { c.remove(); this.open(2); this.s2.setTab('ariza'); this.s2.inject('cap'); }, { ic: 'ron', id: 'ac-3' })); $('#view').appendChild(c); this.wel = c;
  }
  private wel: HTMLElement | null = null;
  private side(): void { const k = document.body.dataset.yan ?? 'sol'; for (const q of ['sol', 'sag']) $(`#yan-${q}`).setAttribute('aria-pressed', String(q === k)); this.dock.draw(true); }
  open(n: Sec): void {
    const { app } = this; if (n === app.sec) return; const cur = this.sect(app.sec); cur?.leave(); if (app.sec === 1) { app.lab.select(null); if (app.lab.asm.off.size) { app.lab.installAll(true); app.toast('Sökülen parçalar yerine takıldı.'); } if (app.lab.explode) { app.lab.setExplode(0); const e = document.querySelector<HTMLInputElement>('#s1-patlat'); if (e) e.value = '0'; } if (app.lab.cut) document.querySelector<HTMLButtonElement>('#s1-kesit')?.click(); }
    app.sec = n; app.run = n !== 1; document.body.dataset.bolum = String(n); document.body.classList.remove('buyukpano'); this.nav.forEach((b, i) => i + 1 === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); const s = this.sect(n)!; $('#sol').replaceChildren(s.left); $('#sag').replaceChildren(s.right); document.querySelector('#orta > .araclar')?.remove(); if (s.tools.childElementCount) $('#orta').appendChild(s.tools); this.s2.statusEl.hidden = n !== 2; const L = { 1: ['Parça listesi', 'Parça kartı'], 2: ['Makine', 'Pano'], 3: ['Dersler', 'Ders'] }[n]; $('#yan-sol').textContent = L[0]; $('#yan-sag').textContent = L[1]; document.body.dataset.yan = n === 1 ? 'sol' : 'sag'; this.side(); if (!location.hash.startsWith(HASH[n])) history.replaceState(null, '', HASH[n]); s.enter(); app.stage.dirty(3);
    if (this.wel) { this.wel.remove(); this.wel = null; }
  }
  private sect(n: Sec): Section1 | Section2 | Section3 | null { return n === 1 ? this.s1 : n === 2 ? this.s2 : n === 3 ? this.s3 : null; }
  update(s: Snap): void { if (this.app.sec !== 1) this.s2.update(s); this.guide.update(s); this.s3.update(s); }
  frame(_dt: number, now: number): void { this.guide.poll(); if (this.app.sec !== 1 || !this.hover || now - this.hover < 40) return; this.hover = 0; const h2 = this.app.pick(this.mx, this.my); this.s1.hover(h2?.part ?? null); }

  /** 3B tuval girdileri: dokunma, basma, tekerlek. */
  private input(): void {
    const { app } = this, cv = app.stage.renderer.domElement; let dn: { x: number; y: number; t: number; id: number } | null = null, held = false, lastTap = 0, wd: { a: number; acc: number } | null = null;
    const wheelC = (): [number, number] => { const p = app.store.byId.get('c.wheel')!, r = cv.getBoundingClientRect(), v = app.rcv([p.world.elements[12], p.world.elements[13], p.world.elements[14]]).multiplyScalar(0.001).project(app.stage.camera); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (0.5 - v.y * 0.5) * r.height]; };
    cv.addEventListener('pointerdown', e => { if (dn) { dn = null; return; } dn = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; if (app.sec === 1 || e.button) return; const k = app.pick(e.clientX, e.clientY, p => app.view.xray === 'yok' || !p.ghost); if (!k) return; if (k.part.def.id.startsWith('c.wheel')) { const [x, y] = wheelC(); wd = { a: Math.atan2(e.clientY - y, e.clientX - x), acc: 0 }; app.stage.controls.enabled = false; cv.setPointerCapture(e.pointerId); return; } if (this.s2.down(k.part, e.clientX)) { held = true; app.stage.controls.enabled = false; } }, { capture: true });
    cv.addEventListener('pointermove', e => { if (wd) { const [x, y] = wheelC(), a = Math.atan2(e.clientY - y, e.clientX - x); let d = a - wd.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; wd.a = a; wd.acc += d / (Math.PI / 50); const n = Math.trunc(wd.acc); if (n) { wd.acc -= n; this.ctl.wheel(n); } return; } if (e.pointerType === 'mouse' && !e.buttons && app.sec === 1) { this.mx = e.clientX; this.my = e.clientY; if (!this.hover) this.hover = performance.now(); app.stage.dirty(); } });
    const up = (e: PointerEvent): void => { app.stage.controls.enabled = true; if (wd) { wd = null; dn = null; return; } if (held) { held = false; dn = null; this.ctl.release(); return; } if (!dn || dn.id !== e.pointerId) return; const d = Math.hypot(e.clientX - dn.x, e.clientY - dn.y), t = performance.now() - dn.t; dn = null; if (d > (e.pointerType === 'mouse' ? 5 : 12) || t > 600 || e.type === 'pointercancel') return; const k = app.pick(e.clientX, e.clientY, p => app.view.xray === 'yok' || !p.ghost), n = performance.now(); if (n - lastTap < 330 && k) { lastTap = 0; app.focus([app.store.owner(k.part).def.id]); return; } lastTap = n; app.sec === 1 ? this.s1.tap(k?.part ?? null) : this.s2.tap(k?.part ?? null); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { if (app.sec === 1) return; const k = app.pick(e.clientX, e.clientY), m = /^c\.(wheel|feed|spin|rap)/.exec(k?.part.def.id ?? '')?.[1], rg = /^regulator([12])/.exec(k?.part.def.id ?? '')?.[1]; if (!m && !rg) return; e.preventDefault(); e.stopImmediatePropagation(); const d = e.deltaY < 0 ? 1 : -1, s = app.sim.s!; if (rg) void this.ctl.do({ k: 'reg', i: +rg as 1, v: (rg === '1' ? s.setPress : s.setSys) + d }, 'reg'); else if (m === 'wheel') this.ctl.wheel(d); else this.ctl.knob(m as 'feed', d); }, { capture: true, passive: false });
  }
  private keys(): void {
    window.addEventListener('keydown', e => { const t = e.target as HTMLElement; if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(t.tagName) || t.id.startsWith('pano-') || document.querySelector('dialog[open]')) return; const { app } = this, k = e.key.toLowerCase(), v = { g: 'genel', i: 'ic', t: 'takim', p: 'pano', b: 'besleyici' }[k]; if ('123'.includes(k) && k) this.open(+k as Sec); else if (v) app.sec === 1 ? app.go(v) : this.s2.look(v); else if (k === 'r') document.querySelector<HTMLElement>(app.sec === 1 ? '#s1-ron' : '#s2-ron')?.click(); else if (app.sec === 1 && k === 'escape') { app.lab.select(null); app.stage.dirty(); } else if (app.sec !== 1 && k === ' ' && t.tagName !== 'BUTTON') { e.preventDefault(); this.ctl.tap('start'); } else if (app.sec !== 1 && k === 'h') this.ctl.tap('hold'); else if (app.sec !== 1 && k === 'escape') this.ctl.tap('estop'); });
    window.addEventListener('blur', () => this.ctl.release());
  }
}
export type PartRef = Part;
