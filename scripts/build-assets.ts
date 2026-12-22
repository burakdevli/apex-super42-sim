// Parametrik CAD hattinin derleyicisi: src/cad-assets/parts/*.ts -> public/assets/machine.apx
// Her modul ayri iscide OpenCascade ile katilanir; degismeyen moduller .cache'ten okunur.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism, freemem } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import type { Manifest, PartDef, NodeDef, GroupDef } from '../src/spec/types.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = root + 'src/cad-assets/';
const cacheDir = root + '.cache/assets/';

interface Geo { key: string; pos: Float32Array; nor: Float32Array; idx: Uint32Array; lodPos?: Float32Array; lodNor?: Float32Array; lodIdx?: Uint32Array }
interface ModOut { parts: PartDef[]; nodes: NodeDef[]; groups: GroupDef[]; geos: Geo[] }

if (!isMainThread) {
  const r = await import('replicad');
  const initOC = (await import('replicad-opencascadejs')).default as any;
  r.setOC(await initOC({ wasmBinary: readFileSync(fileURLToPath(import.meta.resolve('replicad-opencascadejs/wasm'))) }));
  const reg = await import('../src/cad-assets/registry.ts');
  const run = async (m: string, sh: number, of: number): Promise<ModOut> => {
    reg.reset();
    const mod = await import(`../src/cad-assets/parts/${m}.ts`);
    mod.default();
    const geos: Geo[] = [];
    let gi = 0;
    for (const [key, g] of reg.geos) {
      if (gi++ % of !== sh) continue;
      let s: any;
      try { s = g.make(); } catch (e) { throw new Error(`${m}/${key}: ${e instanceof Error ? e.message : String(e)}`); }
      if (s.positions) { geos.push({ key, pos: new Float32Array(s.positions), nor: new Float32Array(s.normals), idx: new Uint32Array(s.indices) }); continue; }
      const probe = s.boundingBox.bounds as [number[], number[]];
      const size = Math.hypot(probe[1][0] - probe[0][0], probe[1][1] - probe[0][1], probe[1][2] - probe[0][2]);
      const tol = g.tol ?? Math.min(0.5, Math.max(0.015, size * 0.0007)), ang = g.ang ?? (size < 40 ? 0.42 : 0.26);
      const a = s.mesh({ tolerance: tol, angularTolerance: ang });
      const o: Geo = { key, pos: new Float32Array(a.vertices), nor: new Float32Array(a.normals), idx: new Uint32Array(a.triangles) };
      if (!o.idx.length) throw new Error(`${m}/${key}: bos geometri`);
      if (o.idx.length > 240) {
        const s2 = g.make() as any; // OCC agi onbellekler; kaba surum icin yeni govde gerekir
        const b = s2.mesh({ tolerance: tol * 8, angularTolerance: 1.05 });
        if (b.triangles.length < o.idx.length * 0.7) { o.lodPos = new Float32Array(b.vertices); o.lodNor = new Float32Array(b.normals); o.lodIdx = new Uint32Array(b.triangles); }
      }
      geos.push(o);
    }
    return { parts: [...reg.parts], nodes: [...reg.nodes], groups: [...reg.groups], geos };
  };
  parentPort!.on('message', async ({ m, sh, of }: { m: string; sh: number; of: number }) => {
    try { parentPort!.postMessage({ m, out: await run(m, sh, of) }); }
    catch (e) { parentPort!.postMessage({ m, err: e instanceof Error ? e.stack : String(e) }); }
  });
  void workerData;
} else {
  const t0 = Date.now();
  mkdirSync(cacheDir, { recursive: true });
  const read = (p: string) => readFileSync(p);
  // Modul ozeti: modulun kendisi + ozyinelemeli yerel importlari
  const deps = (f: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(f)) return seen; seen.add(f);
    for (const m of read(f).toString().replace(/import type [^;]+;/g, '').matchAll(/from '(\.[^']+)'/g)) deps(fileURLToPath(new URL(m[1], pathToFileURL(f))), seen);
    return seen;
  };
  const hashOf = (m: string): string => { const h = createHash('sha1'); for (const f of [...deps(dir + 'parts/' + m + '.ts')].sort()) h.update(read(f)); return h.digest('hex').slice(0, 16); };
  const mods = readdirSync(dir + 'parts').filter(f => f.endsWith('.ts')).map(f => f.slice(0, -3)).sort();
  const res = new Map<string, ModOut>();
  const todo: string[] = [];
  const cacheOf = (m: string) => `${cacheDir}${m}-${hashOf(m)}.bin`;
  for (const m of mods) { const c = cacheOf(m); if (existsSync(c)) res.set(m, deserialize(read(c))); else todo.push(m); }
  let failed = 0;
  if (todo.length) {
    // Buyuk moduller geometri bazinda bolunur; isciler dengeli yuklenir
    const jobs = todo.flatMap(m => { const of = Math.max(1, Math.round(read(dir + 'parts/' + m + '.ts').length / 6000)); return Array.from({ length: of }, (_, sh) => ({ m, sh, of })); });
    const n = Math.max(1, Math.min(jobs.length, availableParallelism() - 1, Math.floor(freemem() / 450e6), 6)), shards = new Map<string, ModOut[]>(todo.map(m => [m, []]));
    await Promise.all(Array.from({ length: n }, () => new Promise<void>(done => {
      const w = new Worker(fileURLToPath(import.meta.url));
      const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { void w.terminate(); done(); } };
      w.on('message', (r: { m: string; out?: ModOut; err?: string }) => { if (r.err) { failed++; console.error(`HATA ${r.m}: ${r.err}`); } else shards.get(r.m)!.push(r.out!); next(); });
      w.on('error', e => { failed++; console.error('ISCI HATASI', e); done(); });
      next();
    })));
    if (!failed) for (const [m, l] of shards) {
      const o: ModOut = { ...l[0], geos: l.flatMap(x => x.geos).sort((a, b) => (a.key < b.key ? -1 : 1)) };
      res.set(m, o); writeFileSync(cacheOf(m), serialize(o)); console.log(`  ${m}: ${o.parts.length} parca, ${o.geos.length} geometri`);
    }
  }
  if (failed) process.exit(1);

  // Birlestir ve dogrula
  const man: Manifest = { version: createHash('sha1').update(mods.map(hashOf).join()).digest('hex').slice(0, 8), parts: [], nodes: [], groups: [], geos: {} };
  const geoMap = new Map<string, Geo>();
  for (const m of mods) {
    const o = res.get(m)!;
    man.parts.push(...o.parts); man.nodes.push(...o.nodes); man.groups.push(...o.groups);
    for (const g of o.geos) {
      const e = geoMap.get(g.key);
      if (e && e.idx.length !== g.idx.length) throw new Error(`Geometri adi cakisti: ${g.key} (${m})`);
      if (!e) geoMap.set(g.key, g);
    }
  }
  // Ag sadelestirme: ince surum gozle ayirt edilmeyen hatayla, kaba surum uzak gorunum icin
  const { MeshoptSimplifier: MS } = await import('meshoptimizer'); await MS.ready; let u0 = 0, u1 = 0, l0 = 0, l1 = 0;
  const simp = (pos: Float32Array, nor: Float32Array, idx: Uint32Array, ratio: number, err: number, w: number): [Float32Array, Float32Array, Uint32Array] => {
    const [q] = MS.simplifyWithAttributes(idx, pos, 3, nor, 3, [w, w, w], null, Math.floor((idx.length * ratio) / 3) * 3, err, ['ErrorAbsolute']); if (!q.length) return [pos, nor, idx];
    const use = new Uint8Array(pos.length / 3); for (const v of q) use[v] = 1; const map = new Uint32Array(use.length); let n = 0; for (let v = 0; v < use.length; v++) if (use[v]) map[v] = n++; // ozgun sira korunur: fark kodlamasi daha iyi sikisir
    const I = q.map(v => map[v]) as Uint32Array, P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let v = 0; v < use.length; v++) if (use[v]) for (let c = 0; c < 3; c++) { P[map[v] * 3 + c] = pos[v * 3 + c]; N[map[v] * 3 + c] = nor[v * 3 + c]; }
    return [P, N, I];
  };
  for (const g of geoMap.values()) {
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < g.pos.length; i++) { const k = i % 3; a[k] = Math.min(a[k], g.pos[i]); b[k] = Math.max(b[k], g.pos[i]); }
    const size = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), src: [Float32Array, Float32Array, Uint32Array] = g.lodIdx ? [g.lodPos!, g.lodNor!, g.lodIdx] : [g.pos, g.nor, g.idx]; u0 += g.idx.length / 3; l0 += src[2].length / 3;
    if (src[2].length > 240) [g.lodPos, g.lodNor, g.lodIdx] = simp(...src, 0.12, size * 0.012, size * 0.004);
    if (g.idx.length > 900) [g.pos, g.nor, g.idx] = simp(g.pos, g.nor, g.idx, 0.3, Math.min(0.05, Math.max(0.008, size * 0.00025)), Math.min(0.12, size * 0.0012));
    if (g.lodIdx && g.lodIdx.length >= g.idx.length * 0.85) { g.lodPos = g.lodNor = undefined; g.lodIdx = undefined; } u1 += g.idx.length / 3; l1 += (g.lodIdx ?? g.idx).length / 3;
  }
  console.log(`Sadelestirme: ince ${Math.round(u0 / 1000)}k -> ${Math.round(u1 / 1000)}k, kaba ${Math.round(l0 / 1000)}k -> ${Math.round(l1 / 1000)}k ucgen (tekil geometri)`);

  const ids = new Set<string>(), nodeIds = new Set(man.nodes.map(n => n.id)), groupIds = new Set(man.groups.map(g => g.id));
  const errs: string[] = [];
  for (const p of man.parts) { if (ids.has(p.id)) errs.push(`yinelenen id ${p.id}`); ids.add(p.id); }
  for (const p of man.parts) {
    if (p.node && !nodeIds.has(p.node)) errs.push(`${p.id}: dugum yok ${p.node}`);
    if (!groupIds.has(p.g)) errs.push(`${p.id}: grup yok ${p.g}`);
    if (p.of && !ids.has(p.of)) errs.push(`${p.id}: of yok ${p.of}`);
    for (const q of p.need ?? []) if (!ids.has(q)) errs.push(`${p.id}: need yok ${q}`);
  }
  for (const n of man.nodes) if (n.parent && !nodeIds.has(n.parent)) errs.push(`dugum ${n.id}: ust yok ${n.parent}`);
  if (errs.length) { console.error(errs.slice(0, 40).join('\n')); process.exit(1); }

  // Sikistirma: eksen basina delta + bayt ayirma, ardindan gzip
  const chunks: Uint8Array[] = []; let off = 0;
  const put = (b: Uint8Array) => { chunks.push(b); const o = off; off += b.length; return o; };
  const zz = (v: number) => (v << 1) ^ (v >> 31);
  const enc16 = (src: number[] | Int32Array, stride: number): Uint8Array => {
    const n = src.length, out = new Uint8Array(n * 2), k = n / stride;
    for (let s = 0; s < stride; s++) { let p = 0; for (let i = 0; i < k; i++) { const v = src[i * stride + s], d = zz(((v - p) << 16) >> 16) & 0xffff; p = v; out[s * k + i] = d & 255; out[n + s * k + i] = d >> 8; } }
    return out;
  };
  const enc32 = (src: Uint32Array): Uint8Array => {
    const n = src.length, out = new Uint8Array(n * 3); let p = 0;
    for (let i = 0; i < n; i++) { const d = zz(src[i] - p) >>> 0; p = src[i]; out[i] = d & 255; out[n + i] = (d >> 8) & 255; out[2 * n + i] = (d >> 16) & 255; }
    return out;
  };
  const table: Record<string, any> = {}; let tris = 0;
  const pack = (pos: Float32Array, nor: Float32Array, idx: Uint32Array, c: number[], h: number[]) => {
    const q = new Int32Array(pos.length), nq = new Int8Array(nor.length);
    for (let i = 0; i < pos.length; i++) q[i] = Math.round(((pos[i] - c[i % 3]) / (h[i % 3] || 1)) * 32767);
    for (let i = 0; i < nor.length; i++) nq[i] = Math.round(nor[i] * 127);
    const N = nq.length / 3, ns = new Uint8Array(nq.length);
    for (let s = 0; s < 3; s++) { let p = 0; for (let i = 0; i < N; i++) { const v = nq[i * 3 + s]; ns[s * N + i] = (v - p) & 255; p = v; } }
    return { v: pos.length / 3, i: idx.length, o: [put(enc16(q, 3)), put(ns), put(enc32(idx))] };
  };
  for (const [key, g] of geoMap) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < g.pos.length; i++) { const k = i % 3; if (g.pos[i] < mn[k]) mn[k] = g.pos[i]; if (g.pos[i] > mx[k]) mx[k] = g.pos[i]; }
    const c = mn.map((v, k) => (v + mx[k]) / 2), h = mn.map((v, k) => (mx[k] - v) / 2 + 1e-4);
    man.geos[key] = { tris: g.idx.length / 3, r: +Math.hypot(...h).toFixed(3), c: c.map(v => +v.toFixed(3)) as any, h: h.map(v => +v.toFixed(3)) as any, lod: !!g.lodIdx };
    table[key] = { c, h, a: pack(g.pos, g.nor, g.idx, c, h) };
    if (g.lodIdx) table[key].b = pack(g.lodPos!, g.lodNor!, g.lodIdx, c, h.map(v => v * 1.02));
    if (g.lodIdx) table[key].hb = h.map(v => v * 1.02);
  }
  for (const p of man.parts) tris += man.geos[p.geo].tris;
  const head = Buffer.from(JSON.stringify({ man, table }));
  const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const bin = gzipSync(Buffer.concat([len, head, ...chunks]), { level: 9 });
  mkdirSync(root + 'public/assets', { recursive: true });
  writeFileSync(root + 'public/assets/machine.apx', bin);
  const fast = man.parts.filter(p => p.fast).length;
  console.log(`Toplam ${man.parts.length} parca (${fast} baglanti elemani), ${geoMap.size} geometri, ${(tris / 1e3).toFixed(0)}k ucgen sahnede, ${(bin.length / 1e6).toFixed(2)} MB, ${((Date.now() - t0) / 1e3).toFixed(1)} sn`);
}
