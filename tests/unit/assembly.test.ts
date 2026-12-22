import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Assembly, ORDERS } from '../../src/assembly-engine/graph.ts';
import type { Manifest } from '../../src/spec/types.ts';

const b = gunzipSync(readFileSync('public/assets/machine.apx')), man = (JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()) as { man: Manifest }).man;

describe('montaj grafiği (gerçek model)', () => {
  it('döngü yok, bütün önkoşullar tanımlı', () => { const a = new Assembly(man.parts); expect(a.cycles()).toEqual([]); for (const n of a.need.values()) for (const q of n) expect(a.def.has(q), q).toBe(true); });
  it('bütün parçalar tek tek sökülüp geri takılabilir', () => {
    const a = new Assembly(man.parts); let n = 0; for (const id of a.def.keys()) for (const q of a.chain(id)) { expect(a.remove(q), q).toBe(true); n++; }
    expect(n).toBe(a.def.size); expect(a.off.size).toBe(a.def.size); for (const q of a.installAll()) expect(a.install(q), q).toBe(true); expect(a.off.size).toBe(0);
  });
  it('vidası sökülmemiş parça çıkmaz', () => { const a = new Assembly(man.parts); expect(a.remove('aynagovde')).toBe(false); expect(a.blockers('aynagovde')).toContain('pens'); });
  it('iş emirleri var olan parçaları hedefler', () => { const a = new Assembly(man.parts); for (const o of ORDERS) { expect(a.def.has(o.target), o.target).toBe(true); expect(a.steps(a.chain(o.target)).length, o.id).toBeGreaterThan(1); } });
});
