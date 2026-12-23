// Parca deposu: kinematik dugumler, toplu cizim, LOD, secim ve isin testi. Birim mm.
import { BatchedMesh, Box3, Color, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Ray, Sphere, Vector3, type BufferGeometry, type PerspectiveCamera } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { MatId, NodeDef, PartDef, V3 } from '../spec/types.ts';
import type { Assets } from './assets.ts';
import { GHOST, mat } from './materials.ts';

export interface PNode { def: NodeDef; parent: PNode | null; v: number; q: Quaternion | null; local: Matrix4; world: Matrix4; kids: PNode[]; parts: Part[]; dirty: boolean }
export interface Part {
  i: number; def: PartDef; node: PNode; base: Matrix4; world: Matrix4; r: number; c: Vector3;
  /** Sokum ilerlemesi 0..1, patlatma otelemesi, gizlilik ve renk. */
  off: number; ex: Vector3; hidden: boolean; ghost: number; tint: number; glow: number; children: Part[];
  slot: number; batch: Batch | null; fast: Fast | null; lod: number; shown: boolean;
}
interface Batch { mesh: BatchedMesh; ids: Map<string, [number, number]> }
interface Fast { key: string; mat: MatId; parts: Part[]; hi: InstancedMesh; lo: InstancedMesh | null }

const M = new Matrix4(), M2 = new Matrix4(), V = new Vector3(), Q = new Quaternion(), E = new Euler(), ONE = new Vector3(1, 1, 1), C = new Color(), W = new Color(1, 1, 1);
const D2R = Math.PI / 180;

/** Kabin kapaliyken de sol kapidaki acikliktan gorunen parcalar. */
const DIS = new Set(['cekmeborusu', 'sizintikap', 'sizintikap.k1', 'sizintikap.k2', 'silindirkapak', 'silindir']);
const IC = new Set(['fener', 'kule1', 'kule2', 'takim', 'arka']);
export class PartStore {
  readonly root = new Group();
  readonly parts: Part[] = [];
  readonly byId = new Map<string, Part>();
  readonly nodes = new Map<string, PNode>();
  readonly order: PNode[] = [];
  private batches: Batch[] = [];
  private fasts: Fast[] = [];
  private bvh = new Map<string, MeshBVH>();
  private assets: Assets;
  private moved = new Set<Part>();
  private styled = new Set<Part>();
  private lodCam = new Vector3(1e9, 0, 0);
  lodDirty = true;
  /** Son guncellemede golge yenilenmeli mi. */
  shadowDirty = true; /** Bu ekran boyunun altinda kaba ag kullanilir (piksel). */ lodPx = 90; /** Kabin kapali: ic parcalar yalniz pencereden gorulebilir. */ shut = false;
  /** Her degisiklikte artar; etiketler buna bakar. */
  rev = 0;

  constructor(a: Assets) {
    this.assets = a;
    for (const n of a.man.nodes) {
      const p: PNode = { def: n, parent: null, v: 0, q: null, local: new Matrix4(), world: new Matrix4(), kids: [], parts: [], dirty: true };
      this.nodes.set(n.id, p);
    }
    for (const p of this.nodes.values()) if (p.def.parent) { p.parent = this.nodes.get(p.def.parent)!; p.parent.kids.push(p); }
    const walk = (p: PNode): void => { this.order.push(p); p.kids.forEach(walk); };
    for (const p of this.nodes.values()) if (!p.parent) walk(p);
    a.man.parts.forEach((d, i) => {
      const node = this.nodes.get(d.node ?? 'makine')!, g = a.man.geos[d.geo];
      const r = (d.rot ?? [0, 0, 0]).map(v => v * D2R) as V3;
      const p: Part = { i, def: d, node, base: new Matrix4().compose(V.set(...d.pos), Q.setFromEuler(E.set(...r)), ONE), world: new Matrix4(), r: g.r, c: new Vector3(...g.c), off: 0, ex: new Vector3(), hidden: false, ghost: 0, tint: 0xffffff, glow: 1, children: [], slot: -1, batch: null, fast: null, lod: 0, shown: true };
      this.parts.push(p); this.byId.set(d.id, p); node.parts.push(p);
    });
    for (const p of this.parts) if (p.def.of) this.byId.get(p.def.of)!.children.push(p);
    this.build();
    this.updateNodes();
  }

  private build(): void {
    const groups = new Map<MatId, Part[]>(), fast = new Map<string, Part[]>();
    for (const p of this.parts) {
      if (p.def.fast) { const k = p.def.geo + '|' + p.def.mat; (fast.get(k) ?? fast.set(k, []).get(k)!).push(p); }
      else (groups.get(p.def.mat) ?? groups.set(p.def.mat, []).get(p.def.mat)!).push(p);
    }
    for (const [m, list] of groups) {
      const keys = [...new Set(list.map(p => p.def.geo))]; let v = 0, i = 0;
      for (const k of keys) { const g = this.assets.geos.get(k)!; for (const x of [g.hi, g.lo]) if (x) { v += x.attributes.position.count; i += x.index!.count; } }
      const mesh = new BatchedMesh(list.length, v, i, mat(m));
      mesh.name = `toplu-${m}`; mesh.sortObjects = true; if (/^(beyaz|krem|aggri|siyah)$/.test(m)) mesh.renderOrder = -1; /* dis kabuk once: ic parcalar erken derinlik testinde elenir */ mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false;
      const tr = mat(m).transparent; mesh.castShadow = !tr; mesh.receiveShadow = !tr; if (tr) mesh.renderOrder = 5;
      const ids = new Map<string, [number, number]>(), b: Batch = { mesh, ids };
      for (const k of keys) { const g = this.assets.geos.get(k)!, h = mesh.addGeometry(g.hi); ids.set(k, [h, g.lo ? mesh.addGeometry(g.lo) : h]); }
      for (const p of list) { p.slot = mesh.addInstance(ids.get(p.def.geo)![0]); p.batch = b; mesh.setColorAt(p.slot, W); }
      this.batches.push(b); this.root.add(mesh);
    }
    for (const [k, list] of fast) {
      const [key, m] = k.split('|') as [string, MatId], g = this.assets.geos.get(key)!;
      const mk = (geo: BufferGeometry): InstancedMesh => {
        const im = new InstancedMesh(geo, mat(m), list.length); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
        im.instanceColor = new InstancedBufferAttribute(new Float32Array(list.length * 3).fill(1), 3); im.count = 0; im.name = `civata-${k}`; this.root.add(im); return im;
      };
      const f: Fast = { key, mat: m, parts: list, hi: mk(g.hi), lo: g.lo ? mk(g.lo) : null };
      list.forEach(p => { p.fast = f; }); this.fasts.push(f);
    }
  }

  /** Dugum degeri: lineer mm veya donme radyan. */
  setNode(id: string, v: number): void { const n = this.nodes.get(id); if (n && Math.abs(n.v - v) > 1e-5) { n.v = v; n.dirty = true; } }
  private updateNodes(): boolean {
    let any = false;
    for (const n of this.order) {
      if (n.parent?.dirty) n.dirty = true;
      if (!n.dirty) continue;
      any = true;
      const a = n.def.axis;
      n.local.makeTranslation(...n.def.pos);
      if (a && n.def.kind === 'lin') n.local.makeTranslation(n.def.pos[0] + a[0] * n.v, n.def.pos[1] + a[1] * n.v, n.def.pos[2] + a[2] * n.v);
      else if (a && n.def.kind === 'rot') n.local.multiply(M.makeRotationAxis(V.set(...a), n.v));
      n.parent ? n.world.multiplyMatrices(n.parent.world, n.local) : n.world.copy(n.local);
      for (const p of n.parts) this.moved.add(p);
    }
    for (const n of this.order) n.dirty = false;
    return any;
  }
  /** Dugum ve parca matrislerini hemen hesaplar (etiket yerlestirme icin). */
  updateNodesNow(): void { this.updateNodes(); for (const p of this.parts) this.place(p); }
  /** Parcayi (ve yardimci govdelerini) baska dugume tasir: takim takma ve sokme. rot derece. */
  attach(p: Part, node: string, rot: V3): void {
    const n = this.nodes.get(node)!; for (const q of [p, ...p.children]) { q.node.parts.splice(q.node.parts.indexOf(q), 1); q.node = n; n.parts.push(q); q.base.compose(V.set(...q.def.pos), Q.setFromEuler(E.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R)), ONE); this.moved.add(q); }
  }
  touch(p: Part): void { this.moved.add(p); for (const c of p.children) { c.off = p.off; c.ex.copy(p.ex); this.touch(c); } }
  style(p: Part): void { this.styled.add(p); }
  styleAll(): void { for (const p of this.parts) this.styled.add(p); }

  private place(p: Part): void {
    const own = p.def.of ? this.owner(p).def : p.def;
    const d = own.dir, k = p.off * (own.dist ?? 120);
    M2.makeTranslation(p.ex.x + (d ? d[0] * k : 0), p.ex.y + (d ? d[1] * k : 0), p.ex.z + (d ? d[2] * k : 0));
    p.world.multiplyMatrices(p.node.world, M2).multiply(p.base); if (p.def.fast && p.off > 0 && p.off < 1) p.world.multiply(M.makeRotationZ(p.off * 34));
  }
  /** Yardimci govdenin asil parcasi. */
  owner(p: Part): Part { while (p.def.of) p = this.byId.get(p.def.of)!; return p; }
  visible(p: Part): boolean { return !p.hidden; }

  private color(p: Part): Color {
    if (p.ghost > 0) return C.setRGB(GHOST + p.ghost, 1, 1);
    C.setHex(p.tint); return p.glow !== 1 ? C.multiplyScalar(p.glow) : C;
  }

  /** Kare basina bir kez. Degisiklik varsa true. */
  update(cam: PerspectiveCamera, viewH: number): boolean {
    let ch = this.updateNodes();
    if (this.moved.size) {
      ch = true; let fastMoved = false;
      for (const p of this.moved) { this.place(p); if (p.batch) { p.batch.mesh.setMatrixAt(p.slot, p.world); } else fastMoved = true; }
      this.moved.clear(); this.shadowDirty = true; if (fastMoved) this.lodDirty = true;
    }
    if (this.styled.size) {
      ch = true;
      for (const p of this.styled) if (p.batch) { p.batch.mesh.setColorAt(p.slot, this.color(p)); p.batch.mesh.setVisibleAt(p.slot, !p.hidden); } else this.lodDirty = true;
      this.styled.clear(); this.shadowDirty = true;
    }
    V.copy(cam.position).multiplyScalar(1000);
    if (this.lodDirty || V.distanceToSquared(this.lodCam) > 900) { this.lodCam.copy(V); this.lodDirty = false; this.lod(cam, viewH); ch = true; }
    if (ch) this.rev++; return ch;
  }

  private lod(cam: PerspectiveCamera, viewH: number): void {
    const f = viewH / (2 * Math.tan(cam.fov * D2R / 2)), c = this.lodCam;
    const px = (p: Part): number => { const e = p.world.elements; return (p.r * 2 * f) / Math.max(30, Math.hypot(e[12] - c.x, e[13] - c.y, e[14] - c.z)); };
    // Pencere: kapi cami. Kamera cama yakin ve onundeyse ic parcalar cizilir
    const wx = c.x + 350, wy = c.y - 1350, wz = c.z - 1000, wd = Math.hypot(wx, wy, wz), ic = this.shut && !(wd < 3600 && wz > wd * 0.35), inside = (p: Part): boolean => IC.has(p.def.g) && !DIS.has(p.def.id) && !p.node.def.id.startsWith('raf.');
    for (const p of this.parts) {
      if (!p.batch || p.hidden) continue;
      if (ic && inside(p)) { if (p.shown) { p.shown = false; p.batch.mesh.setVisibleAt(p.slot, false); } continue; }
      V.copy(p.c).applyMatrix4(p.world); const s = (p.r * 2 * f) / Math.max(30, V.distanceTo(c) - p.r);
      const l = s < this.lodPx ? 1 : 0, ids = p.batch.ids.get(p.def.geo)!;
      if (l !== p.lod && ids[0] !== ids[1]) p.batch.mesh.setGeometryIdAt(p.slot, ids[l]);
      p.lod = l;
      const sh = s > 1.1; if (sh !== p.shown) { p.shown = sh; p.batch.mesh.setVisibleAt(p.slot, sh); }
    }
    for (const g of this.fasts) {
      let h = 0, l = 0;
      for (const p of g.parts) {
        if (p.hidden || p.ghost > 0 || (ic && inside(p))) continue;
        const s = px(p); if (s < 1.6 && p.tint === 0xffffff) continue;
        const lo = g.lo && s < 26 ? g.lo : null, im = lo ?? g.hi, i = lo ? l++ : h++;
        p.world.toArray(im.instanceMatrix.array, i * 16); this.color(p).toArray(im.instanceColor!.array, i * 3);
      }
      for (const [im, n] of [[g.hi, h], [g.lo, l]] as const) if (im) { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; } }
    }
  }

  /** Dunya isini (m). En yakin gorunur parca. */
  pick(ray: Ray, clip?: (p: Vector3) => boolean, only?: (p: Part) => boolean): { part: Part; point: Vector3; dist: number } | null {
    const R = new Ray(ray.origin.clone().multiplyScalar(1000), ray.direction.clone()), L = new Ray(), S = new Sphere(), inv = new Matrix4(), hits: [number, Part][] = [], P = new Vector3();
    for (const p of this.parts) {
      if (p.hidden || p.ghost > 0 || (only && !only(p))) continue;
      S.center.copy(p.c).applyMatrix4(p.world); S.radius = p.r;
      if (!R.intersectsSphere(S)) continue;
      hits.push([Math.max(0, S.center.distanceTo(R.origin) - p.r), p]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let best: { part: Part; point: Vector3; dist: number } | null = null;
    for (const [near, p] of hits) {
      if (best && near > best.dist) break;
      const bvh = this.tree(p.def.geo); inv.copy(p.world).invert(); L.copy(R).applyMatrix4(inv);
      for (const h of clip ? bvh.raycast(L, 2) : [bvh.raycastFirst(L, 2)]) {
        if (!h) continue;
        P.copy(h.point).applyMatrix4(p.world); if (clip && !clip(P)) continue;
        const d = P.distanceTo(R.origin); if (!best || d < best.dist) best = { part: p, point: P.clone(), dist: d };
      }
    }
    return best;
  }
  private tree(k: string): MeshBVH { let b = this.bvh.get(k); if (!b) { b = new MeshBVH(this.assets.geos.get(k)!.hi, { indirect: true } as any); this.bvh.set(k, b); } return b; }

  /** Ghost, renk ve gizlilik yardimci govdelere de uygulanir. */
  look(p: Part, o: { hidden?: boolean; tint?: number; glow?: number }): void { for (const q of [p, ...p.children]) { if (o.hidden !== undefined) q.hidden = o.hidden; if (q.def.mat !== 'led') { if (o.tint !== undefined) q.tint = o.tint; if (o.glow !== undefined) q.glow = o.glow; } this.style(q); } }
  bounds(list: Iterable<Part>): Box3 { const b = new Box3(); for (const p of list) { V.copy(p.c).applyMatrix4(p.world); b.expandByPoint(V.clone().addScalar(p.r * 0.75)); b.expandByPoint(V.clone().addScalar(-p.r * 0.75)); } return b; }
}
