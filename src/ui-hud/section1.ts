// Bolum 1: sokum-takma ve ic/dis inceleme.
import { ORDERS } from '../assembly-engine/graph.ts';
import type { CutAxis } from '../assembly-engine/lab.ts';
import type { Part } from '../scene/parts.ts';
import { MAT_T, SRC_T, type App } from './app.ts';
import { btn, fill, h, icon, tabs, tr } from './dom.ts';

export class Section1 {
  readonly left = h('div', { class: 'pan' }); readonly right = h('div', { class: 'pan' }); readonly tools = h('div', { class: 'araclar' }); private app: App; private tab = 'parca'; private q = ''; private open = new Set<string>(['konsol']); private mode: 'sec' | 'sok' = 'sec';
  private list = h('div', { class: 'liste' }); private order: { id: string; done: number; back: boolean; ids: string[] } | null = null; private auto = 0; private xray = false; private tags: (() => void)[] = []; private showTags = false; private tip = h('div', { class: 'ipucu' }); private tipOff: (() => void) | null = null; private at: Part | null = null; private count = h('b');
  constructor(app: App) { this.app = app; app.lab.onChange = () => { if (app.sec === 1) this.render(); }; this.buildTools(); }
  enter(): void { this.render(); this.setXray(this.xray); }
  leave(): void { this.stopAuto(); this.app.lab.setMark([]); this.clearTags(); this.tipOff?.(); this.tipOff = null; }

  private buildTools(): void {
    const { lab, stage } = this.app; const cutBox = h('div', { class: 'altkutu', hidden: true }), exp = h('input', { type: 'range', min: 0, max: 100, value: '0', 'aria-label': 'Patlatma oranı', oninput: (e: Event) => { lab.setExplode(+(e.target as HTMLInputElement).value / 100); stage.dirty(); } });
    const slider = h('input', { type: 'range', min: 0, max: 1000, value: '620', 'aria-label': 'Kesit konumu', oninput: () => upd() }); let ax: CutAxis = 'z', flip = false; const axes = h('div', { class: 'grup' });
    const upd = (): void => { lab.setCut({ ax, k: +slider.value / 1000, flip }); stage.dirty(); stage.shadows(); }, drawAx = (): void => fill(axes, (['x', 'y', 'z'] as const).map(a => h('button', { type: 'button', class: 'b dar', 'aria-pressed': a === ax ? 'true' : 'false', onclick: () => { ax = a; slider.value = a === 'z' ? '690' : a === 'x' ? '586' : '426'; drawAx(); upd(); } }, a.toUpperCase())), btn('Ters', () => { flip = !flip; upd(); }, { c: 'dar' })); drawAx();
    fill(cutBox, h('span', { class: 'et' }, 'Kesit'), axes, slider);
    const mk = (t: string, ic: string, title: string, on: (b: HTMLButtonElement) => void, id: string): HTMLButtonElement => { const b = h('button', { type: 'button', class: 'b', title, id, 'aria-pressed': 'false', onclick: () => on(b) }, icon(ic), h('span', null, t)); return b; }, tog = (b: HTMLElement, v: boolean): void => b.setAttribute('aria-pressed', String(v));
    fill(this.tools,
      h('div', { class: 'grup' }, mk('Sök', 'sok', 'Açıkken dokunduğunuz parça sökülür', b => { this.mode = this.mode === 'sok' ? 'sec' : 'sok'; tog(b, this.mode === 'sok'); if (this.mode === 'sok') this.app.toast('Söküm modu: parçaya dokunun. Engelleyen cıvatalar kırmızı görünür.'); }, 's1-sok'), btn('Geri al', () => { lab.undo(); stage.dirty(); }, { ic: 'geri', id: 's1-geri' }), btn('Tümünü tak', () => { this.stopAuto(); lab.installAll(); stage.dirty(); }, { ic: 'tak', id: 's1-tak' })),
      h('div', { class: 'grup' }, h('label', { class: 'et', for: 's1-patlat' }, 'Patlat'), Object.assign(exp, { id: 's1-patlat' })),
      h('div', { class: 'grup' }, mk('Kesit', 'kesit', 'Kesit düzlemi', b => { const v = cutBox.hidden === true; cutBox.hidden = !v; tog(b, v); if (v) upd(); else { lab.setCut(null); stage.dirty(); stage.shadows(); } }, 's1-kesit'), mk('Röntgen', 'ron', 'Kabin saclarını saydamlaştırır', b => { this.xray = !this.xray; tog(b, this.xray); this.setXray(this.xray); }, 's1-ron'), mk('Etiketler', 'etiket', 'Ana grupların adlarını gösterir', b => { this.showTags = !this.showTags; tog(b, this.showTags); this.showTags ? this.addTags() : this.clearTags(); }, 's1-etiket'), mk('Sökülenler', 'ayir', 'Sökülen parçaları havada tutar', b => { lab.setKeep(!lab.keep); tog(b, lab.keep); stage.dirty(); }, 's1-tut')), cutBox);
  }
  private setXray(v: boolean): void { this.app.view.setXray(v ? 'kabin' : 'yok'); this.app.stage.dirty(); }
  private addTags(): void { const { store, lab } = this.app; for (const g of lab.groups.values()) { const L = store.parts.filter(p => p.def.g === g.id && !p.def.fast && !p.def.of); if (!L.length) continue; const c = store.bounds(L).getCenter(store.bounds(L).min.clone()); this.tags.push(this.app.anchor(h('div', { class: 'cagri' }, h('span', null, g.name)), () => c)); } }
  private clearTags(): void { this.tags.forEach(f => f()); this.tags = []; if (this.showTags && this.app.sec !== 1) { this.showTags = false; this.tools.querySelector('#s1-etiket')?.setAttribute('aria-pressed', 'false'); } }

  render(): void {
    const { lab } = this.app; this.count.textContent = String(lab.asm.off.size);
    fill(this.left, h('header', null, tabs([['parca', 'Parçalar'], ['emir', 'İş emirleri']], this.tab, t => { this.tab = t; this.render(); }, 'Söküm listesi'), h('p', { class: 'say' }, this.count, ` / ${lab.asm.def.size} parça sökülü`)), this.tab === 'parca' ? [h('div', { class: 'arama' }, icon('ara'), h('input', { type: 'search', id: 's1-ara', placeholder: 'Parça ara', value: this.q, 'aria-label': 'Parça ara', oninput: (e: Event) => { this.q = (e.target as HTMLInputElement).value; this.drawList(); } })), this.list] : this.orders());
    if (this.tab === 'parca') this.drawList(); this.card();
  }
  private drawList(): void {
    const { lab } = this.app, q = this.q.toLocaleLowerCase('tr'), row = (id: string): HTMLElement => { const d = lab.asm.def.get(id)!; return h('button', { type: 'button', class: `satir${lab.asm.off.has(id) ? ' sokuk' : ''}${lab.sel?.def.id === id ? ' sec' : ''}`, onclick: () => { lab.select(lab.part(id)); this.app.focus([id]); } }, h('span', null, d.name), lab.asm.off.has(id) ? h('i', null, 'sökülü') : null); };
    const by = new Map<string, string[]>(); for (const d of lab.asm.def.values()) if (!d.fast) (by.get(d.g) ?? by.set(d.g, []).get(d.g)!).push(d.id);
    if (q) { const L = [...lab.asm.def.values()].filter(d => !d.fast && (d.name.toLocaleLowerCase('tr').includes(q) || d.id.includes(q))); fill(this.list, L.length ? L.slice(0, 80).map(d => row(d.id)) : h('p', { class: 'bos' }, 'Bu adda parça yok. Daha kısa bir sözcük deneyin.')); return; }
    fill(this.list, [...lab.groups.values()].map(g => { const L = by.get(g.id) ?? [], o = this.open.has(g.id), n = L.filter(i => lab.asm.off.has(i)).length; return h('section', { class: 'gr' }, h('button', { type: 'button', class: 'grbas', 'aria-expanded': String(o), onclick: () => { o ? this.open.delete(g.id) : this.open.add(g.id); this.drawList(); } }, icon('saga'), h('span', null, g.name), h('i', null, n ? `${n} / ${L.length}` : L.length)), o ? h('div', null, g.note ? h('p', { class: 'not' }, g.note) : null, L.map(row)) : null); }));
  }
  /** Is emirleri: adim adim bakim. */
  private orders(): HTMLElement {
    const { lab, stage } = this.app; if (!this.order) return h('div', { class: 'liste' }, h('p', { class: 'not' }, 'Gerçek bakım işleri. Sıradaki parça sarı yanar; elle dokunun veya adımı ilerletin.'), ORDERS.map(o => h('button', { type: 'button', class: 'is', 'data-emir': o.id, onclick: () => this.startOrder(o.id) }, h('b', null, o.t), h('span', null, o.why), h('i', null, `${lab.asm.steps(lab.asm.chain(o.target)).length} adım`))));
    const O = ORDERS.find(q => q.id === this.order!.id)!, R = this.order, S = lab.asm.steps(R.ids), left = (i: number): string[] => S[i].ids.filter(id => R.back ? lab.asm.off.has(id) : !lab.asm.off.has(id)); R.done = S.findIndex((_, i) => left(i).length > 0); const fin = R.done < 0, cur = fin ? S.length : R.done; lab.setMark(fin ? [] : left(cur));
    return h('div', { class: 'liste' }, h('div', { class: 'emirbas' }, btn('Emirler', () => { this.stopAuto(); this.order = null; lab.setMark([]); this.render(); }, { ic: 'sola', c: 'dar' }), h('h3', null, O.t), h('p', { class: 'not' }, O.why)), h('ol', { class: 'adim' }, S.map((s, i) => h('li', { class: i < cur ? 'tamam' : i === cur ? 'simdi' : '' }, h('b', null, R.back ? 'Tak: ' : 'Sök: ', s.title), s.fast ? h('span', null, `${s.fast.tool} · ${tr(s.fast.torque, s.fast.torque % 1 ? 1 : 0)} Nm`) : null, !s.fast && i === cur && s.part?.note ? h('span', null, s.part.note) : null))),
      h('div', { class: 'emiralt' }, fin ? [h('p', { class: 'bitti' }, R.back ? 'Montaj tamam. Torkları tekrar kontrol edin.' : 'Hedef parça söküldü.'), R.back ? btn('Emri kapat', () => { this.order = null; lab.setMark([]); this.render(); }, { c: 'ana', ic: 'ok' }) : btn('Ters sırayla tak', () => { R.back = true; R.ids = lab.asm.installAll().filter(q => R.ids.includes(q)); this.render(); stage.dirty(); }, { c: 'ana', ic: 'tak', id: 's1-ters' })] : [btn('Adımı yap', () => { lab.run(left(cur), !R.back); stage.dirty(); }, { c: 'ana', ic: 'ileri', id: 's1-adim' }), btn(this.auto ? 'Durdur' : 'Oynat', () => { this.auto ? this.stopAuto() : this.play(); this.render(); }, { ic: this.auto ? 'dur' : 'oynat' })]));
  }
  startOrder(id: string): void { const { lab, stage } = this.app, O = ORDERS.find(q => q.id === id)!; lab.installAll(true); this.tab = 'emir'; this.order = { id, done: 0, back: false, ids: lab.asm.chain(O.target) }; const b = this.tools.querySelector('#s1-ron')!; if (!this.xray && !['pano', 'zincir', 'rkayis', 'fotosel'].includes(id)) { this.xray = true; b.setAttribute('aria-pressed', 'true'); this.setXray(true); } stage.go({ p: [O.view[0], O.view[1], O.view[2]], t: [O.view[3], O.view[4], O.view[5]] }); this.render(); }
  private play(): void { const go = (): void => { if (!this.order || this.app.sec !== 1) { this.stopAuto(); return; } if (!this.app.lab.busy) { const S = this.app.lab.asm.steps(this.order.ids), R = this.order, s = S.find(q => q.ids.some(id => R.back ? this.app.lab.asm.off.has(id) : !this.app.lab.asm.off.has(id))); if (!s) { this.stopAuto(); this.render(); return; } this.app.lab.run(s.ids, !R.back); this.app.stage.dirty(); } this.auto = window.setTimeout(go, 260); }; this.auto = 1; go(); }
  private stopAuto(): void { clearTimeout(this.auto); this.auto = 0; }

  /** Secili parcanin karti. */
  private card(): void {
    const { lab, stage } = this.app, p = lab.sel; if (!p) { fill(this.right, h('div', { class: 'boskart' }, h('h2', null, 'Parça seçin'), h('p', null, 'Makinede bir parçaya dokunun. Adı, görevi, malzemesi, cıvataları ve söküm sırası burada görünür.'), h('p', null, 'Çift dokunuş parçaya yaklaşır.'))); return; }
    const d = p.def, off = lab.asm.off.has(d.id), blk = off ? lab.asm.waiting(d.id) : lab.asm.blockers(d.id), S = lab.asm.steps(blk), all = lab.asm.steps(off ? lab.asm.installChain(d.id) : lab.asm.chain(d.id)), g = lab.groups.get(d.g), own = d.fast ? lab.owner(d.id) : null, fs = lab.asm.steps((d.need ?? []).filter(q => lab.asm.def.get(q)?.fast)), dep = (lab.asm.rev.get(d.id) ?? []).filter(q => !lab.asm.def.get(q)!.fast);
    const act = (f: () => void) => () => { f(); stage.dirty(); };
    fill(this.right, h('div', { class: 'kart' }, h('header', null, h('p', { class: 'yol' }, g?.name ?? ''), h('h2', null, d.name)), h('div', { class: 'dugme' },
      off ? btn(all.length > 1 ? `Sırayla tak (${all.length} adım)` : 'Tak', act(() => lab.run(lab.asm.installChain(d.id), false)), { c: 'ana', ic: 'tak', id: 's1-ptak' }) : btn(all.length > 1 ? `Sırayla sök (${all.length} adım)` : 'Sök', act(() => lab.run(lab.asm.chain(d.id), true)), { c: 'ana', ic: 'sok', id: 's1-psok' }), btn('Yaklaş', () => this.app.focus([d.id]), { ic: 'odak' }), btn(lab.iso ? 'Tümünü göster' : 'Yalnız bunu göster', act(() => lab.setIso(lab.iso ? null : [d.id, ...(d.need ?? []).filter(q => lab.asm.def.get(q)?.fast)])), { ic: 'ayir', id: 's1-iso' })),
      d.note ? h('p', { class: 'gorev' }, d.note) : own ? h('p', { class: 'gorev' }, `${own.def.name} parçasını bağlar.`) : g?.note ? h('p', { class: 'gorev' }, g.note) : null,
      h('dl', { class: 'ozel' }, [['Malzeme', MAT_T[d.mat] ?? d.mat], ...(d.fast ? [['Standart', d.fast.std], ['Ölçü', d.fast.size], ['Takım', d.fast.tool], ['Sıkma torku', `${tr(d.fast.torque, d.fast.torque % 1 ? 1 : 0)} Nm`]] : []), ['Bilgi kaynağı', SRC_T[d.src ?? 'VARSAYIM']], ['Parça kodu', d.id]].map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
      fs.length ? [h('h3', null, 'Bağlantı elemanları'), h('table', null, h('thead', null, h('tr', null, ['Adet', 'Ölçü', 'Takım', 'Nm'].map(t => h('th', null, t)))), h('tbody', null, fs.map(s => h('tr', null, h('td', null, s.ids.length), h('td', null, s.fast!.size), h('td', null, s.fast!.tool), h('td', null, tr(s.fast!.torque, s.fast!.torque % 1 ? 1 : 0))))))] : null,
      S.length ? [h('h3', null, off ? 'Önce takılacaklar' : 'Önce sökülecekler'), h('ul', { class: 'once' }, S.map(s => h('li', null, h('button', { type: 'button', onclick: () => { lab.select(lab.part(s.ids[0])); this.app.focus(s.ids); } }, s.title))))] : null,
      dep.length && !off ? h('p', { class: 'not' }, `Bu parça ${dep.length === 1 ? lab.asm.def.get(dep[0])!.name + ' sökümünden' : dep.length + ' parçanın sökümünden'} önce çıkarılır.`) : null));
  }

  // ---- 3B etkilesim
  tap(p: Part | null): void {
    const { lab, stage } = this.app; if (!p) { lab.select(null); stage.dirty(); return; } const o = this.app.store.owner(p), id = o.def.id; if (this.mode === 'sok' || lab.mark.has(id)) { const off = lab.asm.off.has(id); const b = off ? lab.install(id) : lab.remove(id); if (b.length) { const s = lab.asm.steps(b); this.app.toast(`Önce ${off ? 'takın' : 'sökün'}: ${s.slice(0, 3).map(q => q.title).join(', ')}${s.length > 3 ? ` ve ${s.length - 3} adım daha` : ''}`, 'uyari'); } } lab.select(o); stage.dirty();
  }
  hover(p: Part | null): void { const { lab } = this.app; if (!lab.hover(p)) return; const o = lab.hov; this.at = o; if (o) { const s = o.def.fast; this.tip.textContent = s ? `${s.size} · ${s.tool}` : o.def.name; if (!this.tipOff) this.tipOff = this.app.anchor(this.tip, () => this.at ? this.app.store.bounds([this.at]).getCenter(this.at.c.clone()) : null); } this.app.stage.dirty(); }
}
