// Teknik resim bolumu: kendi cizimimiz ile kaynak fotograf yan yana; dokununca buyuk pencere acilir.
import { JOB } from '../cnc-core/programs.ts';
import { btn, fill, h, tabs } from './dom.ts';
import { konaSvg } from './kona-resim.ts';

interface Kaynak { svg: (kimlik?: string) => string; foto: string; alt: string; w: number; h: number }
const RESIM: Record<string, Kaynak> = { kona: { svg: konaSvg, foto: 'resim/kona-cizim.jpg', alt: 'Kona M28-12 kaynak çizim fotoğrafı. Firma, kişi ve kod alanları kapatılmıştır.', w: 1800, h: 1352 } };

/** Olcum panelindeki iki kucuk resim; bu iste kaynak cizim yoksa null. */
export const resimler = (id: string): HTMLElement | null => {
  const r = RESIM[id]; if (!r) return null;
  return h('div', { class: 'resimler' }, h('button', { type: 'button', id: 'resim-cizim', title: 'Teknik resmi büyüt', onclick: () => resimAc(id, 'cizim') }, h('div', { html: r.svg('p') }), h('span', null, 'Teknik çizim (simülatörün çizdiği)')), h('button', { type: 'button', id: 'resim-foto', title: 'Fotoğrafı büyüt', onclick: () => resimAc(id, 'foto') }, h('img', { src: r.foto, alt: r.alt, width: String(r.w), height: String(r.h), loading: 'lazy', decoding: 'async' }), h('span', null, 'Kaynak çizim (fotoğraf)')));
};

type Gor = 'cizim' | 'foto' | 'yan';
export const resimAc = (id: string, ilk: Gor = 'yan'): void => {
  const r = RESIM[id], j = JOB.get(id); if (!r || !j) return; let g = ilk, z = 1; const ust = h('div', { class: 'ust' }), alan = h('div', { class: 'alan' }), dlg = h('dialog', { id: 'resim-pencere', 'aria-label': `${j.name}: teknik resim` }, ust, alan);
  const olcek = (): void => { for (const k of alan.children) { const e = k as HTMLElement, c = e.firstElementChild as HTMLElement, oran = c instanceof SVGElement ? 420 / 297 : r.w / r.h, cx = (e.scrollLeft + e.clientWidth / 2) / Math.max(1, e.scrollWidth), cy = (e.scrollTop + e.clientHeight / 2) / Math.max(1, e.scrollHeight); c.style.width = `${Math.floor(Math.min(e.clientWidth, e.clientHeight * oran) * z)}px`; e.scrollTo(cx * e.scrollWidth - e.clientWidth / 2, cy * e.scrollHeight - e.clientHeight / 2); } };
  const yak = (k: number): void => { z = Math.max(1, Math.min(5, z * k)); olcek(); };
  const kutu = (t: Gor): HTMLElement => { const e = t === 'cizim' ? h('div', { class: 'kutu', 'data-r': t, html: r.svg('b') }) : h('div', { class: 'kutu', 'data-r': t }, h('img', { src: r.foto, alt: r.alt })); e.addEventListener('wheel', ev => { ev.preventDefault(); yak(ev.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false }); return e; };
  const ciz = (): void => {
    fill(ust, tabs([['yan', 'Yan yana'], ['cizim', 'Teknik çizim'], ['foto', 'Fotoğraf']], g, q => { g = q as Gor; z = 1; ciz(); }, 'Resim seçimi'), btn('−', () => yak(1 / 1.3), { c: 'dar', title: 'Uzaklaş', id: 'resim-uzak' }), btn('Sığdır', () => { z = 1; olcek(); }, { c: 'dar', id: 'resim-sigdir' }), btn('+', () => yak(1.3), { c: 'dar', title: 'Yaklaş', id: 'resim-yakin' }), btn('Kapat', () => dlg.close(), { id: 'resim-kapat' }));
    alan.className = `alan${g === 'yan' ? ' yan' : ''}`; fill(alan, ...(g === 'yan' ? ['cizim', 'foto'] as Gor[] : [g]).map(kutu)); olcek();
  };
  const boy = new ResizeObserver(() => olcek()); dlg.addEventListener('close', () => { boy.disconnect(); dlg.remove(); }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); document.body.append(dlg); dlg.showModal(); ciz(); boy.observe(alan);
};
