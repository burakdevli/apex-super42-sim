// Web Worker: benzetim ana is parcaciginin disinda kosar. Ana taraf kare basina bir 'frame' gonderir, bir anlik goruntu alir.
import { Sim, type Cmd } from './sim.ts';

type In = { t: 'cmd'; c: Cmd; q: number } | { t: 'frame'; dt: number };
const sim = new Sim(); let sent = [...sim.files]; let scr = '', key = '', last = 0;
const post = (m: unknown, tr: Transferable[] = []): void => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, tr);
self.onmessage = (e: MessageEvent<In>): void => {
  const d = e.data;
  if (d.t === 'cmd') { post({ t: 'ack', q: d.q, msg: sim.cmd(d.c), hint: sim.hmi.hint }); return; }
  const t0 = performance.now(); sim.step(d.dt);
  let stock: unknown; const tr: Transferable[] = [], now = performance.now();
  if (sim.stockKey !== key && now - last > 50) { key = sim.stockKey; last = now; const g = sim.mesh(); if (g) { stock = { ...g.data, sMax: g.sMax }; tr.push(g.data.pos.buffer, g.data.nor.buffer, g.data.idx.buffer, g.data.holes.buffer); } else stock = null; }
  const parts = sim.parts.splice(0), cuts = sim.cuts.splice(0), out = sim.out.splice(0); for (const p of cuts) tr.push(p.mesh.pos.buffer, p.mesh.nor.buffer, p.mesh.idx.buffer);
  const ops = sim.screen(), s = JSON.stringify(ops); const screen = s !== scr ? ops : undefined; scr = s;
  // Dosyalar 22TB'den de degisir: fark varsa ana tarafa gonderilir
  const F = [...sim.files], files = F.length !== sent.length || F.some(([k, v], i) => sent[i][0] !== k || sent[i][1] !== v) ? (sent = F) : undefined;
  post({ t: 'snap', s: sim.snap(), stock, parts, cuts, out, screen, files, ms: performance.now() - t0 }, tr);
};
post({ t: 'ready', files: [...sim.files], prog: sim.m.prog });
