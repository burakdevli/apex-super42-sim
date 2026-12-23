// Pano cizimi: 3B sahnedeki lejantlar ve HUD'daki 2B pano ayni kayittan (spec/panel.ts) uretilir. Birim mm.
import type { Op } from '../cnc-core/hmi.ts';
import { CTLS, FEED_POS, OP, RAP_POS, SCREEN, SPIN_POS, TB, type Ctl, type Unit } from '../spec/panel.ts';

type G = CanvasRenderingContext2D;
const CAP = { beyaz: '#dcddd8', turkuaz: '#2596a8', gri: '#959795', mavi: '#7dbfe2', yesil: '#2f9f3f', bej: '#d8b26c' } as const, INK = '#1a1f24';
export const MONO = '"JetBrains Mono", Consolas, monospace', SANS = 'Barlow, "Segoe UI", sans-serif', COND = '"Barlow Condensed", "Arial Narrow", sans-serif';

/** Tus simgeleri: 24 x 14 kutuda cizgi yollari (pano fotografindaki sekillerin sade cizimi). */
const IC: Record<string, string> = {
  sim: 'M3 1h13l5 6-5 6H3z M9 7m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0 M9 3.5v7 M5.5 7h7', sbk: 'M3 1h13l5 6-5 6H3z M6 7h7 M10.5 4l3.5 3-3.5 3', skip: 'M3 1h13l5 6-5 6H3z M6 11L13 3', ostop: 'M3 1h13l5 6-5 6H3z M9.5 3a4 4 0 1 0 .1 0 M9.5 5v3',
  cw: 'M3 2h12v10H3z M15 4h3v6h-3 M18 1h3v12h-3z M6 9a3.5 3.5 0 0 1 6-3 M12.5 3.5v3h-3', ccw: 'M3 2h12v10H3z M15 4h3v6h-3 M18 1h3v12h-3z M12 9a3.5 3.5 0 0 0-6-3 M5.5 3.5v3h3', spstop: 'M3 2h12v10H3z M15 4h3v6h-3 M18 1h3v12h-3z M9 4.5a2.5 2.5 0 1 0 .1 0', m19: 'M3 2h12v10H3z M15 4h3v6h-3 M18 1h3v12h-3z M6 9l3-5 3 5z',
  apf: 'M12 0l8 14H4z M12.5 4l-2.5 4h4l-2.5 4', bfc: 'M2 3h7v8H2z M15 3h7v8h-7z M9 7h6 M10 1a5 5 0 0 0 0 12 M14 1a5 5 0 0 1 0 12', cont: 'M3 3h8v7H3z M9 1l2 2-2 2 M14 11l6-9 M15 13c3 0 5-2 6-5', rapid: 'M2 7c2-7 4-7 6 0s4 7 6 0 4-7 6 0',
  auto: 'M3 2h9v4h5l-0 0 M3 12h9V8 M12 7h9 M17 3l4 4-4 4', mdi: 'M4 1h13l3 3v9H4z M8 9V4.5a1 1 0 0 1 2 0V8h4v5H8z', home: 'M12 1a6 6 0 1 0 .1 0 M12 0v14 M5 7h14 M12 7V1a6 6 0 0 1 6 6z', jog: 'M2 7l2.5-5 4 10 4-10 4 10 4-10 1.5 5', inc: 'M3 5l2-3 3 6 3-6 3 6 3-6 2 3 M4 11h7 M13 11h7 M6 9l-2 2 2 2 M18 9l2 2-2 2', mpg: 'M12 1a6 6 0 1 0 .1 0 M12 7V2 M12 7l-4.5 3 M12 7l4.5 3',
  mag: 'M6 3h12v8H6z M9 3V1h6v2 M9 11v2h6v-2 M10 7h4', magcw: 'M12 2a5 5 0 1 0 5 5 M17 3.5V7h-3.5 M12 5.5a1.5 1.5 0 1 0 .1 0', chip: 'M3 12l3-7 4 7 3-7 4 7 4-7 M10 3a4 2 0 1 0 6-2', thin: 'M8 5h11v7H8z M12 8.5h7 M14 2H4 M6 0L4 2l2 2', thinc: 'M8 5h11v7H8z M4 2h5 M6 0L4 2l2 2 M20 2h-5 M18 0l2 2-2 2', thout: 'M8 5h11v7H8z M12 8.5h7 M10 2h10 M18 0l2 2-2 2',
  clamp: 'M12 2a5 5 0 1 0 .1 0 M12 5a2 2 0 1 0 .1 0 M12 0v4 M5 10l3-2 M19 10l-3-2', cool: 'M3 4h9v-2h4v2h2v4h-3v2h-3V8H3z M13 12v1.5 M16 12v1.5', light: 'M12 1a4 4 0 0 0-2 7.5V11h4V8.5A4 4 0 0 0 12 1z M10 13h4 M5 3l2 1 M19 3l-2 1',
};
const paths = new Map<string, Path2D>();
const icon = (g: G, id: string, cx: number, cy: number, s: number, c: string, w = 1.1): void => { let p = paths.get(id); if (!p) paths.set(id, (p = new Path2D(IC[id]))); g.save(); g.translate(cx - 12 * s, cy - 7 * s); g.scale(s, s); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(p); g.restore(); };
const txt = (g: G, s: string, x: number, y: number, h: number, c: string, f = SANS, w = 600, a: CanvasTextAlign = 'center', max?: number): void => { g.font = `${w} ${h}px ${f}`; g.fillStyle = c; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
const rr = (g: G, x: number, y: number, w: number, h: number, r: number): void => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/** Tus kapaklarindaki yazilar. */
export const capText = (g: G, c: Ctl): void => {
  const { u, v } = c, ink = c.col === 'turkuaz' ? '#0a2c33' : INK;
  if (c.kind === 'yazilim') { txt(g, c.t, u, v + 0.3, 5, INK, SANS, 600); return; }
  if (c.kind === 'tus') {
    if (c.id === 'reset') { g.strokeStyle = INK; g.lineWidth = 0.7; g.beginPath(); for (const d of [0, 1.6, 3.2]) { g.moveTo(u - 3.4 + d, v + 1); g.lineTo(u + 0.2 + d, v - 4.5); } g.stroke(); txt(g, 'RESET', u, v + 4.2, 3, INK); return; }
    if (c.id === 'enter') { g.strokeStyle = INK; g.lineWidth = 0.8; g.beginPath(); g.moveTo(u + 4, v - 5); g.lineTo(u + 4, v - 1.6); g.lineTo(u - 4, v - 1.6); g.moveTo(u - 2, v - 3.4); g.lineTo(u - 4, v - 1.6); g.lineTo(u - 2, v + 0.2); g.stroke(); txt(g, 'ENTER', u, v + 4, 3, INK); return; }
    if (['up', 'down', 'left', 'right'].includes(c.id)) { const r = { up: 0, right: 1, down: 2, left: 3 }[c.id]! * Math.PI / 2; g.save(); g.translate(u, v); g.rotate(r); g.fillStyle = INK; g.beginPath(); g.moveTo(0, -5); g.lineTo(4, -0.8); g.lineTo(1.4, -0.8); g.lineTo(1.4, 4.6); g.lineTo(-1.4, 4.6); g.lineTo(-1.4, -0.8); g.lineTo(-4, -0.8); g.fill(); g.restore(); return; }
    if (c.id === 'pgup' || c.id === 'pgdn') { g.strokeStyle = INK; g.lineWidth = 0.55; for (const [x, y] of [[-4.5, -2], [-1.5, -3.6], [1.5, -5.2]]) { g.fillStyle = CAP.gri; g.fillRect(u + x, v + y, 4.4, 3.4); g.strokeRect(u + x, v + y, 4.4, 3.4); } txt(g, c.t, u, v + 4.4, 3.6, INK); return; }
    if (c.id === 'shift') { g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.moveTo(u, v - 5.6); g.lineTo(u + 3, v - 2.4); g.lineTo(u + 1.3, v - 2.4); g.lineTo(u + 1.3, v + 0.8); g.lineTo(u - 1.3, v + 0.8); g.lineTo(u - 1.3, v - 2.4); g.lineTo(u - 3, v - 2.4); g.closePath(); g.stroke(); txt(g, 'SHIFT', u, v + 4.4, 3.2, INK); return; }
    if (c.id === 'space') { txt(g, 'SPACE', u, v, 3.8, INK); return; }
    if (c.id === 'back' || c.id === 'homeend' || (c.col === 'turkuaz' && c.t2)) { txt(g, c.t, u, v - 2.5, 3.1, ink, SANS, 600, 'center', 13); txt(g, c.t2!, u, v + 3, 3.1, ink, SANS, 600, 'center', 13); if (c.id !== 'back') { g.fillStyle = ink; g.fillRect(u - 5, v + 0.1, 10, 0.35); } return; }
    if (c.col === 'turkuaz') { txt(g, c.t, u, v + 0.2, 3.1, ink, SANS, 600, 'center', 13); return; }
    txt(g, c.t, u - 2, v - 1.8, 8.4, INK, SANS, 500); if (c.t2) txt(g, c.t2, u + 4.4, v + 4.2, 4, '#4a5258', SANS, 500); return;
  }
  if (c.kind === 'optus') { const y = v + 0.8; if (!c.ic) { txt(g, c.t, u, y + 0.6, /^F/.test(c.t) ? 7.6 : 7.4, INK, SANS, 600); return; } const n = c.t.length; icon(g, c.ic, u, y - 1.2, 0.46, INK); txt(g, c.t, u, y + 4, n > 6 ? 2.6 : 3, INK, SANS, 600, 'center', 13); }
};
/** On yuze basili yazi, olcek ve cerceveler. */
export const facePrint = (g: G, unit: Unit): void => {
  const W = '#e4e7e8';
  if (unit === 'tb') { g.fillStyle = W; g.beginPath(); g.moveTo(33, 8.5); g.lineTo(37, 8.5); g.lineTo(36.2, 9.8); g.lineTo(34.2, 9.8); g.lineTo(36.4, 12); g.lineTo(35, 14); g.lineTo(31, 14); g.lineTo(31.9, 12.7); g.lineTo(33.8, 12.7); g.lineTo(31.6, 10.6); g.fill(); g.font = `700 6.2px ${SANS}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('SYNTEC', 38, 11.5); txt(g, '22TB', 71, 11.6, 5, W, SANS, 600, 'left'); return; }
  txt(g, 'ST4022T', 20, 26, 8, W, SANS, 600, 'left'); txt(g, 'MPG', 53, 47, 5.5, W, SANS, 500);
  g.strokeStyle = W; g.fillStyle = W; g.lineWidth = 0.7; g.beginPath(); g.arc(53, 97, 43, -Math.PI * 0.7, -Math.PI * 0.3); g.stroke(); txt(g, '−', 26, 65, 6, W); txt(g, '+', 80.5, 65, 6, W); g.beginPath(); g.moveTo(51, 52.5); g.lineTo(55, 52.5); g.lineTo(53, 56); g.fill();
  for (const [x, y, w, h] of [[97, 63, 115, 64], [97, 130, 115, 64], [217, 63, 92, 64], [217, 130, 92, 64]] as const) { rr(g, x, y, w, h, 3); g.stroke(); }
  const dial = (cx: number, cy: number, P: { a: number; t: string; t2?: string }[], r: number): void => { g.beginPath(); g.arc(cx, cy, r, (P[0].a - 90) * Math.PI / 180, (P[P.length - 1].a - 90) * Math.PI / 180); g.lineWidth = 0.5; g.stroke(); P.forEach(p => { const a = (p.a - 90) * Math.PI / 180; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); g.lineTo(cx + Math.cos(a) * (r + 1.6), cy + Math.sin(a) * (r + 1.6)); g.stroke(); if (p.t) txt(g, p.t, cx + Math.cos(a) * (r + (p.t2 ? 9.5 : 6.5)), cy + Math.sin(a) * (r + (p.t2 ? 8.5 : 5.6)) - (p.t2 ? 2 : 0), p.t2 ? 4 : 4.2, W, SANS, 500); if (p.t2) txt(g, p.t2, cx + Math.cos(a) * (r + 9.5), cy + Math.sin(a) * (r + 8.5) + 2.3, 4, W, SANS, 500); }); };
  dial(123, 38, FEED_POS.map((p, i) => ({ a: p.a, t: i % 2 && i < 15 ? '' : String(p.v) })), 17); dial(203, 38, SPIN_POS.map(p => ({ a: p.a, t: String(p.v) })), 17); dial(281, 38, RAP_POS.map(p => ({ a: p.a, t: p.t, t2: p.t2 })), 16);
  icon(g, 'jog', 118, 59, 0.42, W, 1.4); txt(g, '%', 129, 59, 6, W); icon(g, 'cw', 198, 59, 0.42, W, 1.2); txt(g, '%', 209, 59, 6, W); icon(g, 'rapid', 276, 59, 0.5, W, 1.2); txt(g, '%', 288, 59, 6, W);
  txt(g, 'O', 348.6, 24, 6, W); txt(g, 'I', 368, 40, 6, W); txt(g, 'I', 331, 109, 6, W); txt(g, 'O', 370, 109, 5.5, W);
  for (const [x, s] of [[35.5, 'I'], [73, 'O']] as const) { g.strokeRect(x - 7, 151.5, 14, 10); txt(g, s, x, 156.7, 7, W); }
  // Acil durus halkasi yazisi
  g.save(); g.translate(356, 170); g.fillStyle = '#b3140f'; const S = 'EMERGENCY STOP'; g.font = `700 4.6px ${SANS}`; g.textAlign = 'center'; for (let i = 0; i < S.length; i++) { g.save(); g.rotate((-100 + i * (200 / 13)) * Math.PI / 180); g.fillText(S[i], 0, -21.6); g.restore(); } g.restore();
};

/** 22TB cizim komutlarini tuvale isler (800 x 600 birim). */
export const drawOps = (g: G, ops: Op[], x: number, y: number, w: number, h: number): void => {
  g.save(); g.translate(x, y); g.scale(w / 800, h / 600); g.beginPath(); g.rect(0, 0, 800, 600); g.clip(); g.textBaseline = 'alphabetic';
  for (const o of ops) {
    if (o[0] === 'r') { g.fillStyle = o[5]; g.fillRect(o[1], o[2], o[3], o[4]); }
    else if (o[0] === 't') { g.font = o[7] ? `${o[4]}px Arial, ${SANS}` : `${o[4] >= 24 ? 600 : 400} ${o[4]}px ${MONO}`; g.fillStyle = o[5]; g.textAlign = o[6] === 1 ? 'center' : o[6] === 2 ? 'right' : 'left'; g.fillText(o[3], o[1], o[2]); }
    else { const p = o[3]; g.strokeStyle = o[1]; g.lineWidth = o[2]; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
  }
  g.restore();
};

export interface PanelState { leds: Set<string>; knob: { feed: number; spin: number; rap: number }; wheel: number; key: boolean; cover: number; estop: boolean; power: boolean; down: Set<string>; hot: string | null; focus: string | null; ops: Op[] }
/** HUD panosu: birimin tamami. */
export const drawUnit = (g: G, unit: Unit, st: PanelState): void => {
  const D = unit === 'tb' ? TB : OP; g.fillStyle = '#15171a'; rr(g, 0, 0, D.w, D.h, 4); g.fill(); g.strokeStyle = '#2c3136'; g.lineWidth = 0.8; g.stroke();
  facePrint(g, unit); if (unit === 'tb') { g.fillStyle = '#05070a'; g.fillRect(SCREEN.u - 6, SCREEN.v - 6 + 3, SCREEN.w + 12, SCREEN.h + 9); drawOps(g, st.ops, SCREEN.u, SCREEN.v, SCREEN.w, SCREEN.h); }
  for (const c of CTLS) {
    if (c.unit !== unit) continue; const { u, v, w, h } = c, dn = st.down.has(c.id), on = st.leds.has(c.id);
    if (c.kind === 'tus' || c.kind === 'yazilim' || c.kind === 'optus') {
      if (c.kind === 'optus') { g.fillStyle = '#0b0d0f'; rr(g, u - 10, v - 9, 20, 18, 2); g.fill(); g.fillStyle = on ? '#ff9a3c' : '#3a2a20'; if (on) { g.shadowColor = '#ff8a2a'; g.shadowBlur = 10; } g.fillRect(u - 4.2, v - 8, 8.4, 1.9); g.shadowBlur = 0; }
      const y = v + (c.kind === 'optus' ? 0.8 : 0); g.fillStyle = CAP[c.col]; rr(g, u - w / 2, y - h / 2 + (dn ? 0.7 : 0), w, h, 1.6); g.fill(); if (dn || on) { g.fillStyle = dn ? 'rgba(0,0,0,.28)' : 'rgba(255,160,70,.22)'; g.fill(); } g.save(); if (dn) g.translate(0, 0.7); capText(g, c); g.restore();
    } else if (c.kind === 'secici') {
      const P = c.id === 'feed' ? FEED_POS[st.knob.feed] : c.id === 'spin' ? SPIN_POS[st.knob.spin] : RAP_POS[st.knob.rap]; g.fillStyle = '#26292d'; g.beginPath(); g.arc(u, v, 12.5, 0, 7); g.fill(); g.save(); g.translate(u, v); g.rotate(P.a * Math.PI / 180); g.fillStyle = '#0a0b0c'; rr(g, -3.8, -13, 7.6, 26, 2.5); g.fill(); g.fillStyle = '#e8eaea'; g.fillRect(-0.8, -12, 1.6, 11); g.restore();
    } else if (c.kind === 'cark') {
      const gr = g.createRadialGradient(u - 10, v - 14, 4, u, v, 40); gr.addColorStop(0, '#e9ebed'); gr.addColorStop(1, '#8d9296'); g.fillStyle = gr; g.beginPath(); g.arc(u, v, 39, 0, 7); g.fill(); g.save(); g.translate(u, v); g.rotate(st.wheel); g.strokeStyle = '#22262a'; for (let i = 0; i < 100; i++) { g.lineWidth = 0.4; g.beginPath(); g.moveTo(0, -38.5); g.lineTo(0, i % 10 ? -36.6 : -35.4); g.stroke(); if (i % 10 === 0) txt(g, String(i), 0, -33, 3.2, '#22262a', SANS, 600); g.rotate(-Math.PI / 50); } g.strokeStyle = '#7d8387'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, 30.2, 0, 7); g.stroke(); g.fillStyle = '#8b8985'; g.beginPath(); g.arc(0, 0, 21.5, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c9cdd0'; g.beginPath(); g.arc(0, 23, 4.6, 0, 7); g.fill(); g.fillStyle = '#6d7276'; g.beginPath(); g.arc(0, 23, 2, 0, 7); g.fill(); g.restore();
    } else if (c.kind === 'buton') {
      g.fillStyle = '#b9bdc0'; g.beginPath(); g.arc(u, v, 15, 0, 7); g.fill(); g.fillStyle = c.id === 'start' ? (on ? '#d9ffe2' : '#d8d9d4') : c.id === 'pon' ? (on ? '#fff6c8' : '#a9a68e') : c.id === 'hold' ? (on ? '#5a2018' : '#1b1d1f') : '#0f1011'; g.beginPath(); g.arc(u, v, dn ? 10.2 : 11.2, 0, 7); g.fill(); if (c.id === 'start' && on) { g.strokeStyle = '#4ed58a'; g.lineWidth = 1.6; g.stroke(); }
    } else if (c.kind === 'anahtar') { g.fillStyle = '#25282b'; rr(g, u - 14, v - 10, 28, 20, 2); g.fill(); g.fillStyle = '#c4c8ca'; g.beginPath(); g.arc(u, v, 7.5, 0, 7); g.fill(); g.save(); g.translate(u, v); g.rotate(st.key ? Math.PI / 2 : 0); g.fillStyle = '#7c8286'; rr(g, -1.6, -11, 3.2, 16, 1); g.fill(); g.restore(); }
    else if (c.kind === 'acil') { g.fillStyle = '#e9c411'; g.beginPath(); g.arc(u, v, 24, 0, 7); g.fill(); g.save(); facePrintRing(g); g.restore(); g.fillStyle = st.estop ? '#8e100b' : '#d9261c'; g.beginPath(); g.arc(u, v, st.estop ? 18 : 19.5, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(u, v, 11, -2.6, 0.6); g.stroke(); g.beginPath(); g.moveTo(u + 6.2, v + 6.5); g.lineTo(u + 9.5, v + 6); g.lineTo(u + 9.7, v + 9.5); g.stroke(); }
    if (st.focus === c.id || st.hot === c.id) { g.strokeStyle = st.focus === c.id ? '#ffd34d' : 'rgba(255,255,255,.55)'; g.lineWidth = st.focus === c.id ? 1.8 : 0.8; if (c.kind === 'optus') rr(g, u - 11, v - 10, 22, 20, 2.5); else if (w === h) { g.beginPath(); g.arc(u, v, w / 2 + 3, 0, 7); } else rr(g, u - w / 2 - 1.4, v - h / 2 - 1.4, w + 2.8, h + 2.8, 2.5); g.stroke(); }
  }
  if (unit === 'op') { const k = st.cover; g.fillStyle = `rgba(210,220,224,${k > 0.5 ? 0.1 : 0.2})`; g.strokeStyle = 'rgba(230,236,238,.5)'; g.lineWidth = 0.8; rr(g, 357, k > 0.5 ? 40 : 73, 32, k > 0.5 ? 32 : 34, 5); g.fill(); g.stroke(); }
};
const facePrintRing = (g: G): void => { g.translate(356, 170); g.fillStyle = '#b3140f'; const S = 'EMERGENCY STOP'; g.font = `700 4.6px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < S.length; i++) { g.save(); g.rotate((-100 + i * (200 / 13)) * Math.PI / 180); g.fillText(S[i], 0, -21.6); g.restore(); } };
/** Nokta altindaki kontrol; dokunmatikte pay mm cinsinden genisler. */
export const hitUnit = (unit: Unit, x: number, y: number, slack: number): Ctl | null => {
  let best: Ctl | null = null, bd = 1e9;
  for (const c of CTLS) { if (c.unit !== unit || c.kind === 'kapak') continue; const d = Math.hypot(Math.max(0, Math.abs(x - c.u) - c.w / 2), Math.max(0, Math.abs(y - c.v) - c.h / 2)); if (d <= slack && d < bd) { bd = d; best = c; } }
  return best;
};

export interface RobustState { front: number; torque: number; st: string; set: { boy: number; cap: number; tork: number }; bar: { len: number; d: number } | null; mag: number; auto: boolean; power: boolean; eob: boolean; alarm: string; home: number }
/** Robust dokunmatik ekrani, 164 x 124 mm. Alan adlari uretici ana sayfasindaki gibidir. */
export const ROBUST_FIELDS = { cap: [86, 58, 72, 15], boy: [86, 41, 72, 15], tork: [6, 58, 74, 15] } as const;
export const drawRobust = (g: G, s: RobustState, hot = ''): void => {
  g.fillStyle = '#05080b'; g.fillRect(0, 0, 164, 124); if (!s.power) return; g.fillStyle = '#dfe5e8'; g.fillRect(0, 0, 164, 124); g.fillStyle = '#26333d'; g.fillRect(0, 0, 164, 15); g.fillStyle = '#e23a2b'; g.font = `700 9px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Robust', 5, 8); txt(g, s.auto ? 'AUTO' : 'MANUAL', 146, 8, 6, s.auto ? '#5fe08d' : '#8fcdf5', SANS, 700);
  const n = (v: number, d = 1): string => v.toFixed(d).replace('.', ','), F = (x: number, y: number, w: number, h: number, t: string, v: string, set: boolean, id = ''): void => { g.fillStyle = set ? '#ffffff' : '#c9d3d8'; rr(g, x, y, w, h, 2); g.fill(); g.strokeStyle = hot === id && id ? '#d9261c' : set ? '#2f7fae' : '#9aa7ae'; g.lineWidth = hot === id && id ? 1.6 : 0.7; g.stroke(); txt(g, t, x + 3, y + h / 2, 5, '#33424b', SANS, 600, 'left'); g.font = `600 7px ${MONO}`; g.fillStyle = '#10171c'; g.textAlign = 'right'; g.fillText(v, x + w - 3, y + h / 2 + 0.3); };
  const L = s.bar?.len ?? 0; F(6, 24, 74, 15, 'Pozisyon', n(s.front - s.home), false); F(86, 24, 72, 15, 'Kalan Çubuk', n(L, 0), false); F(6, 41, 74, 15, 'Tork %', n(s.torque, 0), false); F(...ROBUST_FIELDS.boy, 'Parça Boyu', n(s.set.boy), true, 'boy'); F(...ROBUST_FIELDS.tork, 'Tork sınırı %', n(s.set.tork, 0), true, 'tork'); F(...ROBUST_FIELDS.cap, 'Çubuk Çapı', n(s.set.cap), true, 'cap');
  F(6, 75, 74, 15, 'Kalan Adet', String(s.bar ? Math.max(0, Math.floor((L - 137) / Math.max(1, s.set.boy))) : 0), false); F(86, 75, 72, 15, 'Magazin', `${s.mag} çubuk`, false);
  const al = !!s.alarm; g.fillStyle = al ? '#b8241a' : s.eob ? '#d68a10' : '#2a7d4c'; rr(g, 6, 96, 152, 20, 2); g.fill(); txt(g, al ? s.alarm : s.eob ? 'ÇUBUK SONU' : ({ bos: 'KANAL BOŞ', yukleniyor: 'ÇUBUK YÜKLENİYOR', hazir: 'HAZIR', suruyor: 'ÇUBUK SÜRÜLÜYOR', takip: 'ÇUBUK PENSTE', geri: 'İTİCİ GERİDE', ariza: 'ARIZA' } as Record<string, string>)[s.st] ?? 'HAZIR', 82, 106.4, 7, '#ffffff', SANS, 700, 'center', 144);
};
