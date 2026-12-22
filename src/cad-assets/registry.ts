// Parca, geometri, dugum ve grup kaydi.
import type { Fastener, GroupDef, MatId, NodeDef, PartDef, Src, V3 } from '../spec/types.ts';
import type { RawMesh, Solid } from './kernel.ts';

export interface GeoDef { make: () => Solid | RawMesh; tol?: number; ang?: number }
export const geos = new Map<string, GeoDef>();
export const parts: PartDef[] = [];
export const nodes: NodeDef[] = [];
export const groups: GroupDef[] = [];
const ids = new Set<string>();

export const reset = (): void => { geos.clear(); parts.length = nodes.length = groups.length = 0; ids.clear(); };
export const geo = (key: string, make: () => Solid | RawMesh, o: { tol?: number; ang?: number } = {}): string => { if (!geos.has(key)) geos.set(key, { make, ...o }); return key; };
export const node = (n: NodeDef): string => { nodes.push(n); return n.id; };
export const group = (g: GroupDef): void => { groups.push(g); };

export const part = (p: PartDef): string => {
  if (ids.has(p.id)) throw new Error(`Yinelenen parca: ${p.id}`);
  if (!geos.has(p.geo)) throw new Error(`Geometri yok: ${p.geo} (${p.id})`);
  ids.add(p.id); parts.push(p); return p.id;
};

/** Sokme yonu ekseninde vida grubu; ait oldugu parcanin sokum onkosuluna eklenir. */
export const bolts = (o: {
  id: string; for: string; geo: string; fast: Fastener; mat?: MatId; g: string; node?: string; src?: Src;
  at: V3[]; dir: V3; rot?: V3; dist?: number; name?: string;
}): void => {
  const owner = parts.find(p => p.id === o.for);
  if (!owner) throw new Error(`Vida sahibi yok: ${o.for}`);
  owner.need ??= [];
  o.at.forEach((pos, i) => {
    const id = `${o.id}.${i + 1}`;
    part({
      id, name: o.name ?? `${o.fast.size} ${o.fast.std}`, g: o.g, mat: o.mat ?? 'oksit', geo: o.geo, pos,
      rot: o.rot ?? dirRot(o.dir), node: o.node, dir: o.dir, dist: o.dist ?? 90, fast: o.fast, src: o.src,
    });
    owner.need!.push(id);
  });
};

/** Bas kismi +Z'ye bakan civatayi verilen yone cevirir (XYZ Euler, derece). */
export const dirRot = (d: V3): V3 => {
  const [x, y, z] = d;
  if (z > 0.5) return [0, 0, 0];
  if (z < -0.5) return [180, 0, 0];
  if (x > 0.5) return [0, 90, 0];
  if (x < -0.5) return [0, -90, 0];
  return y > 0 ? [-90, 0, 0] : [90, 0, 0];
};
