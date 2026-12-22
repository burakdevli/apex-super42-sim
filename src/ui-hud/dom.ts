// Kucuk DOM yardimcilari; cerceve kullanilmaz.
type Kid = Node | string | number | null | false | undefined | Kid[];
type Props = Record<string, unknown> | null;
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props, ...kids: Kid[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag); for (const [k, v] of Object.entries(props ?? {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'html') e.innerHTML = v as string; else if (k === 'class') e.className = v as string; else if (k in e && typeof v !== 'string') (e as Record<string, unknown>)[k] = v; else e.setAttribute(k, v === true ? '' : String(v)); }
  add(e, kids); return e;
};
const add = (e: Node, kids: Kid[]): void => { for (const k of kids) if (Array.isArray(k)) add(e, k); else if (k !== null && k !== false && k !== undefined) e.appendChild(k instanceof Node ? k : document.createTextNode(String(k))); };
export const fill = (e: HTMLElement, ...kids: Kid[]): void => { const y = e.scrollTop; e.replaceChildren(); add(e, kids); e.scrollTop = y; };
export const tr = (v: number, d = 2): string => v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

const P: Record<string, string> = {
  ara: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', sok: 'M12 3v12M7 10l5 5 5-5M4 21h16', tak: 'M12 15V3M7 8l5-5 5 5M4 21h16', geri: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3', odak: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 9v6M9 12h6', ayir: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500', kesit: 'M4 4h10v16H4zM18 3v18M18 8h3M18 13h3', patlat: 'M12 9v6M9 12h6M4 4l4 4M20 4l-4 4M4 20l4-4M20 20l-4-4', ses: 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11', sessiz: 'M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4', kapi: 'M5 3h14v18H5zM15 12h.5', ron: 'M3 12s3.500-7 9-7 9 7 9 7-3.500 7-9 7-9-7-9-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', oynat: 'M7 4l13 8-13 8z', dur: 'M7 5h3v14H7zM14 5h3v14h-3z', ileri: 'M5 5l8 7-8 7zM16 5h3v14h-3z', kapat: 'M6 6l12 12M18 6L6 18', ok: 'M4 12l6 6L20 6', menu: 'M4 6h16M4 12h16M4 18h16', tam: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', etiket: 'M3 5h10l8 7-8 7H3z', ev: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', uyari: 'M12 3l10 18H2zM12 10v5M12 18v.5', kaydet: 'M12 3v12M7 10l5 5 5-5M4 19h16', sola: 'M15 5l-7 7 7 7', saga: 'M9 5l7 7-7 7',
};
export const icon = (n: string): SVGSVGElement => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${P[n]}"/>`; return s; };
export const btn = (t: string, on: () => void, o: { ic?: string; c?: string; title?: string; id?: string; off?: boolean } = {}): HTMLButtonElement => h('button', { type: 'button', class: `b ${o.c ?? ''}${o.ic && !t ? ' ikb' : ''}`, onclick: on, title: o.title ?? null, 'aria-label': t ? null : o.title ?? null, id: o.id ?? null, disabled: !!o.off }, o.ic ? icon(o.ic) : null, t ? h('span', null, t) : null);
/** Sekme dizisi. */
export const tabs = (items: [string, string][], cur: string, on: (id: string) => void, label: string): HTMLElement => h('div', { class: 'tabs', role: 'tablist', 'aria-label': label }, items.map(([id, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': id === cur ? 'true' : 'false', 'data-t': id, onclick: () => on(id) }, t)));
