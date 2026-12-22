// machine.apx cozucusu (scripts/build-assets.ts ile ayni dizilis).
import { BufferAttribute, BufferGeometry } from 'three';
import type { Manifest } from '../spec/types.ts';

interface Pack { v: number; i: number; o: [number, number, number] }
export interface GeoSet { hi: BufferGeometry; lo?: BufferGeometry }
export interface Assets { man: Manifest; geos: Map<string, GeoSet> }

const unzz = (v: number): number => (v >>> 1) ^ -(v & 1);

const unpack = (b: Uint8Array, p: Pack, c: number[], h: number[]): BufferGeometry => {
  const { v, i } = p, n = v * 3;
  const pos = new Float32Array(n), nor = new Int8Array(v * 4), idx = v > 65535 ? new Uint32Array(i) : new Uint16Array(i);
  let o = p.o[0];
  for (let s = 0; s < 3; s++) { let q = 0; for (let k = 0; k < v; k++) { const a = o + s * v + k; q = ((q + unzz(b[a] | (b[a + n] << 8))) << 16) >> 16; pos[k * 3 + s] = c[s] + (q / 32767) * h[s]; } }
  o = p.o[1];
  for (let s = 0; s < 3; s++) { let q = 0; for (let k = 0; k < v; k++) { q = (q + b[o + s * v + k]) & 255; nor[k * 4 + s] = (q << 24) >> 24; } }
  o = p.o[2]; let q = 0;
  for (let k = 0; k < i; k++) { q += unzz(b[o + k] | (b[o + i + k] << 8) | (b[o + 2 * i + k] << 16)); idx[k] = q; }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 4, true));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
};

export const loadAssets = async (url: string, onProgress: (f: number) => void): Promise<Assets> => {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Model dosyası alınamadı (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 6e6; let got = 0;
  const meter = new TransformStream<Uint8Array, Uint8Array>({ transform(ch, ctl) { got += ch.byteLength; onProgress(Math.min(0.99, got / total)); ctl.enqueue(ch); } });
  const raw = await new Response(res.body.pipeThrough(meter as any).pipeThrough(new DecompressionStream('gzip') as any)).arrayBuffer();
  const len = new DataView(raw).getUint32(0, true);
  const { man, table } = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as { man: Manifest; table: Record<string, { c: number[]; h: number[]; hb?: number[]; a: Pack; b?: Pack }> };
  const bytes = new Uint8Array(raw, 4 + len), geos = new Map<string, GeoSet>();
  let k = 0;
  for (const [key, t] of Object.entries(table)) {
    geos.set(key, { hi: unpack(bytes, t.a, t.c, t.h), lo: t.b ? unpack(bytes, t.b, t.c, t.hb!) : undefined });
    if (++k % 80 === 0) await new Promise(r => setTimeout(r));
  }
  onProgress(1);
  return { man, geos };
};
