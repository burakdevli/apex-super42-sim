// Etiketler: pano lejantlari, 22TB ekrani, gostergeler, uyari levhalari. Hepsi parcaya bagli duzlemlerdir.
import { BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Euler, Group, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Ray, RepeatWrapping, SRGBColorSpace, Vector3, type Material, type Texture } from 'three';
import type { Op } from '../cnc-core/hmi.ts';
import { FEED } from '../spec/layout.ts';
import { CON, CTLS, OP, SCREEN, TB, type Unit } from '../spec/panel.ts';
import { capText, COND, drawOps, facePrint, SANS } from '../ui-hud/panel2d.ts';
import { follow } from './materials.ts';
import type { Part, PartStore } from './parts.ts';

type G = CanvasRenderingContext2D; type V = [number, number, number];
const ONE = new Vector3(1, 1, 1), D = Math.PI / 180;
export class Labels {
  readonly group = new Group(); private list: { m: Mesh; p: Part; L: Matrix4 }[] = []; private store: PartStore; private rev = -1;
  readonly screen: { c: HTMLCanvasElement; t: Texture; ops: Op[]; dirty: boolean }; readonly hmi: { c: HTMLCanvasElement; t: Texture; key: string };
  constructor(store: PartStore) {
    this.store = store; store.updateNodesNow(); const sc = this.canvas(1024, 768), hc = this.canvas(656, 496); this.screen = { c: sc, t: this.tex(sc), ops: [], dirty: true }; this.hmi = { c: hc, t: this.tex(hc), key: '' }; for (const t of [this.screen.t, this.hmi.t]) { t.generateMipmaps = false; t.minFilter = LinearFilter; }
    this.legends('tb'); this.legends('op'); const s = SCREEN; this.onPart('tb.ekran', this.front(CON.left + s.u + s.w / 2, CON.tbTop - s.v - s.h / 2, 0.5), s.w, s.h, new MeshBasicMaterial({ map: this.screen.t, toneMapped: false }));
    this.local('f.hmi.cam', [-34, 0, -1.6], [0, 0, 0], 156, 118, new MeshBasicMaterial({ map: this.hmi.t, toneMapped: false })); this.dials(); this.marks(); this.drawScreen([], false);
  }
  private canvas(w: number, h: number): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  private tex(c: HTMLCanvasElement): CanvasTexture { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
  /** mm olculu cizim yuzeyi. */
  private print(w: number, h: number, ppm: number, f: (g: G) => void, metal = 0, rough = 0.5): Material { const c = this.canvas(Math.ceil(w * ppm), Math.ceil(h * ppm)), g = c.getContext('2d')!; g.scale(ppm, ppm); f(g); return new MeshStandardMaterial({ map: this.tex(c), transparent: true, metalness: metal, roughness: rough, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  /** Dunya noktasinin onunde, +Z bakan duzlem. */
  private front(x: number, y: number, lift: number): Matrix4 { const h = this.hit([x, y, 1500], [0, 0, -1]); return new Matrix4().setPosition(x, y, (h?.point.z ?? CON.z + CON.face) + lift); }
  private hit(o: V, d: V): { part: Part; point: Vector3 } | null { return this.store.pick(new Ray(new Vector3(...o).multiplyScalar(0.001), new Vector3(...d))); }
  private bind(geo: BufferGeometry, mat: Material, p: Part, world: Matrix4): Mesh { const m = new Mesh(geo, follow(mat)); m.matrixAutoUpdate = false; m.receiveShadow = false; m.renderOrder = 2; this.group.add(m); this.list.push({ m, p, L: p.world.clone().invert().multiply(world) }); return m; }
  private onPart(id: string, world: Matrix4, w: number, h: number, mat: Material): Mesh { return this.bind(new PlaneGeometry(w, h), mat, this.store.byId.get(id)!, world); }
  private local(id: string, p: V, r: V, w: number, h: number, mat: Material): Mesh { const q = this.store.byId.get(id)!; return this.onPart(id, q.world.clone().multiply(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(r[0] * D, r[1] * D, r[2] * D)), ONE)), w, h, mat); }
  /** Isinin carptigi yuzeye etiket yapistirir. */
  private stick(o: V, d: V, w: number, h: number, mat: Material, lift = 0.6): void {
    const k = this.hit(o, d); if (!k) { console.warn('Etiket yüzeyi bulunamadı', o); return; } const ry = d[2] < -0.5 ? 0 : d[2] > 0.5 ? Math.PI : d[0] > 0.5 ? -Math.PI / 2 : Math.PI / 2;
    const P = k.point.clone().addScaledVector(new Vector3(...d), -lift); this.bind(new PlaneGeometry(w, h), mat, k.part, new Matrix4().makeRotationY(ry).setPosition(P));
  }

  /** On yuz baskisi ve tus kapagi yazilari tek dokuda; her tusun yazisi kendi kapagi ustunde durur. */
  private legends(unit: Unit): void {
    const S = unit === 'tb' ? TB : OP, m = this.print(S.w, S.h, 5, g => { facePrint(g, unit); for (const c of CTLS) if (c.unit === unit) capText(g, c); }), P: number[] = [], U: number[] = [], I: number[] = [];
    const quad = (u0: number, v0: number, u1: number, v1: number, z: number): void => { const b = P.length / 3; for (const [u, v] of [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]) { P.push(u, -v, z); U.push(u / S.w, 1 - v / S.h); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad(0, 0, S.w, S.h, 0.18); for (const c of CTLS) if (c.unit === unit && (c.kind === 'tus' || c.kind === 'yazilim' || c.kind === 'optus')) quad(c.u - c.w / 2 + 0.4, c.v - c.h / 2 + (c.kind === 'optus' ? 1.2 : 0.4), c.u + c.w / 2 - 0.4, c.v + c.h / 2 + (c.kind === 'optus' ? 0.4 : -0.4), c.kind === 'tus' ? 3.95 : c.kind === 'yazilim' ? 3.32 : 5.52);
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); geo.setIndex(I); geo.computeVertexNormals();
    this.bind(geo, m, this.store.byId.get(unit)!, new Matrix4().setPosition(CON.left, unit === 'tb' ? CON.tbTop : CON.opTop, CON.z + CON.face));
    if (unit === 'op') { const w = this.print(80, 80, 6, g => { g.translate(40, 40); g.strokeStyle = g.fillStyle = '#16191c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 3.4px ${SANS}`; for (let i = 0; i < 100; i++) { g.lineWidth = 0.35; g.beginPath(); g.moveTo(0, -38.6); g.lineTo(0, i % 10 ? -36.6 : -35.2); g.stroke(); g.rotate(Math.PI / 50); } }); this.local('c.wheel', [0, 0, 12.2], [0, 0, 0], 80, 80, w); const n = this.print(70, 70, 6, g => { g.translate(35, 35); g.fillStyle = '#16191c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 3.6px ${SANS}`; for (let i = 0; i < 100; i += 10) { g.save(); g.rotate((i * Math.PI) / 50); g.fillText(String(i), 0, -31); g.restore(); } }); this.local('c.wheel', [0, 0, 29.2], [0, 0, 0], 70, 70, n); }
  }
  private dials(): void {
    const face = this.print(62, 62, 6, g => {
      g.translate(31, 31); g.fillStyle = '#eceeea'; g.beginPath(); g.arc(0, 0, 30.6, 0, 7); g.fill(); const A = (v: number): number => (-135 + (v / 70) * 270 - 90) * D; g.lineWidth = 3.4;
      for (const [a, b, c] of [[0, 40, '#2a6fc4'], [40, 50, '#e5b80c'], [50, 70, '#c42018']] as const) { g.strokeStyle = c; g.beginPath(); g.arc(0, 0, 26.6, A(a), A(b)); g.stroke(); }
      g.strokeStyle = g.fillStyle = '#16191c'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let v = 0; v <= 70; v += 2) { const a = A(v), m = v % 10 === 0; g.lineWidth = m ? 0.7 : 0.35; g.beginPath(); g.moveTo(Math.cos(a) * 24.4, Math.sin(a) * 24.4); g.lineTo(Math.cos(a) * (m ? 20.6 : 22.4), Math.sin(a) * (m ? 20.6 : 22.4)); g.stroke(); if (m) { g.font = `600 4.6px ${SANS}`; g.fillText(String(v), Math.cos(a) * 16.6, Math.sin(a) * 16.6); } } g.font = `600 4.4px ${SANS}`; g.fillText('bar', 0, 11);
    }); for (const i of [1, 2]) this.local(`gosterge${i}`, [0, 0, 14.2], [0, 0, 0], 62, 62, face);
  }
  /** Fotograflardaki marka ve uyari levhalari. Okunmayan kucuk yazilar yazilmadi. */
  private marks(): void {
    const robust = (w: number): Material => this.print(w, w * 0.26, 640 / w, g => { const h = w * 0.26; g.scale(w / 100, w / 100); g.fillStyle = '#c3190f'; g.font = `700 25px ${SANS}`; g.textBaseline = 'middle'; g.fillText('R', 2, 14); const a = g.measureText('R').width + 3; g.fillText('bust', a + 21, 14, 74); g.lineWidth = 2.6; g.strokeStyle = '#c3190f'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(a + 9.5, 15, 7.6 - i * 2.5, i * 2.1, i * 2.1 + 4.7); g.stroke(); } void h; });
    const tri = (g: G, x: number, y: number, s: number, f: (g: G) => void): void => { g.save(); g.translate(x, y); g.fillStyle = '#f0c20c'; g.strokeStyle = '#15171a'; g.lineJoin = 'round'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(0, -s * 0.56); g.lineTo(s * 0.55, s * 0.38); g.lineTo(-s * 0.55, s * 0.38); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#15171a'; f(g); g.restore(); };
    const bolt = (s: number) => (g: G): void => { g.beginPath(); g.moveTo(s * 0.06, -s * 0.32); g.lineTo(-s * 0.12, s * 0.06); g.lineTo(0, s * 0.04); g.lineTo(-s * 0.05, s * 0.3); g.lineTo(s * 0.14, -s * 0.07); g.lineTo(s * 0.02, -s * 0.04); g.closePath(); g.fill(); }, bang = (s: number) => (g: G): void => { g.fillRect(-s * 0.035, -s * 0.24, s * 0.07, s * 0.34); g.beginPath(); g.arc(0, s * 0.22, s * 0.045, 0, 7); g.fill(); };
    const warn = (w: number, h: number, bg: string, fg: string, t: string): Material => this.print(w, h, 3, g => { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, 3); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.8; g.stroke(); tri(g, h * 0.55, h * 0.55, h * 0.8, bang(h * 0.8)); g.fillStyle = fg; g.font = `700 ${h * 0.44}px ${COND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (w + h) / 2, h * 0.53, w - h * 1.2); });
    // Kucuk yazilar fotografta okunmuyor: metin yerine satir cizgisi basilir
    const plate = (w: number, h: number, t: string, two: boolean): Material => this.print(w, h, 3, g => { const s = Math.min(h * 0.3, w * 0.2), y = s * 0.72; g.fillStyle = '#f0c20c'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); g.strokeStyle = '#15171a'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 3); g.stroke(); tri(g, s * 0.85, y, s, two ? bolt(s) : bang(s)); if (two) tri(g, w - s * 0.85, y, s, bang(s)); g.fillStyle = '#15171a'; if (t) { g.font = `700 ${s * 0.62}px ${COND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, y); } for (let q = s * 1.42, i = 0; q < h - 8; q += 7.5, i++) g.fillRect(12, q, (w - 24) * [1, 0.94, 0.7, 0.98, 0.55][i % 5], 1.8); });
    const X0 = -2270; this.stick([-1430, 1095, 1500], [0, 0, -1], 320, 83, robust(320)); this.stick([X0 - 800, 628, 1500], [0, 0, -1], 190, 116, plate(190, 116, 'DİKKAT !', true)); this.stick([X0, 640, 1500], [0, 0, -1], 90, 90, this.print(90, 90, 4, g => tri(g, 45, 52, 80, bolt(80))));
    for (const i of [0, 1, 2]) this.stick([-770, 1790 - i * 62, 1500], [0, 0, -1], 150, 54, warn(150, 54, '#c0241a', '#ffffff', 'DİKKAT')); this.stick([-1100, 1420, 350], [1, 0, 0], 170, 62, warn(170, 62, '#c0241a', '#ffffff', 'DİKKAT'));
   
    this.local('f.kapak', [0, 226.4, 180], [90, 0, 0], 122, 118, plate(122, 118, '', false)); for (const x of [-1, 1]) this.local('f.ickapak', [x * ((FEED.x1 - FEED.x0) / 2 - 250), 58.5, 66], [-90, 0, 0], 210, 46, plate(210, 46, '', false));
    // Zincir muhafazasi: donen parca ve kapma tehlikesi
    this.stick([1645, 1070, 1500], [0, 0, -1], 78, 78, this.print(78, 78, 5, g => { g.translate(39, 39); g.fillStyle = '#f2d40a'; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#15171a'; g.lineWidth = 7; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(0, 0, 21, 0.45, 2.55); g.stroke(); g.save(); g.rotate(2.55); g.translate(21, 0); g.beginPath(); g.moveTo(-10, -1); g.lineTo(10, -1); g.lineTo(0, 13); g.closePath(); g.fill(); g.restore(); g.rotate(Math.PI); } }));
    this.stick([1625, 740, 1500], [0, 0, -1], 92, 92, this.print(92, 92, 5, g => tri(g, 46, 53, 82, k => { for (const [x, y, r] of [[-7, 10, 11], [11, 0, 8.5]] as const) { for (let i = 0; i < 10; i++) { k.save(); k.translate(x, y); k.rotate(i * Math.PI / 5); k.fillRect(-1.7, -r - 2.4, 3.4, 5); k.restore(); } k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.fillStyle = '#f0c20c'; k.beginPath(); k.arc(x, y, r * 0.38, 0, 7); k.fill(); k.fillStyle = '#15171a'; } k.fillRect(-20, -5, 14, 3.2); k.fillRect(-20, -1, 11, 3.2); })));
    this.stick([330, 2400, 1500], [0, 0, -1], 400, 130, this.print(400, 130, 2.5, g => { g.fillStyle = '#23262a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '500 58px "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif'; g.fillText('油雾分离器', 200, 40, 380); g.font = `600 27px ${SANS}`; g.fillText('Oil mist purifier collector', 200, 104, 380); }));
    // Son kademe filtrenin delikli sac kilifi
    { const c = this.canvas(48, 28), g = c.getContext('2d')!; g.fillStyle = '#17191b'; g.fillRect(0, 0, 48, 28); g.strokeStyle = '#8b9093'; g.lineWidth = 5; g.beginPath(); g.moveTo(-6, 14); g.lineTo(24, -3.5); g.lineTo(54, 14); g.lineTo(24, 31.5); g.closePath(); g.stroke(); const t = this.tex(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(78, 30); this.bind(new CylinderGeometry(151, 151, 296, 64, 1, true), new MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.55 }), this.store.byId.get('mist.filtre')!, new Matrix4().setPosition(780, 2888, 210)); }
    this.local('f.kumanda', [0, 40, 17.4], [0, 0, 0], 78, 20, robust(78)); this.local('f.kumanda', [0, 80, 17.2], [0, 0, 0], 100, 40, this.print(100, 40, 8, g => { g.fillStyle = '#e8ebec'; g.font = `600 4.4px ${SANS}`; g.textAlign = 'center'; for (const [t, x, y] of [['ALARM', 22, 15], ['CHUCK', 50, 15], ['END OF BAR', 78, 15], ['MANUAL', 26, 27], ['AUTO', 74, 27]] as const) g.fillText(t, x, y); }));
    const P: [string, string, number, number][] = [['manual', 'M', -20, -8], ['auto', 'A', 20, -8], ['yukari', '▲', 0, -32], ['geri', '◀◀', -20, -56], ['ileri', '▶▶', 20, -56], ['asagi', '▼', 0, -80]]; for (const [id, t] of P) this.local(`p.${id}`, [0, 0, this.top(`p.${id}`) + 0.15], [0, 0, 0], 22, 15, this.print(22, 15, 8, g => { g.fillStyle = '#fff'; g.font = `700 ${t.length > 1 ? 7 : 9}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 11, 8); }));
  }
  private top(id: string): number { const p = this.store.byId.get(id)!, w = new Vector3().setFromMatrixPosition(p.world), h = this.store.pick(new Ray(new Vector3(w.x, w.y, 1600).multiplyScalar(0.001), new Vector3(0, 0, -1)), undefined, q => q === p); return h ? h.point.z - w.z : 3; }

  drawScreen(ops: Op[], on: boolean): void { const g = this.screen.c.getContext('2d')!; g.fillStyle = '#04070a'; g.fillRect(0, 0, 1024, 768); if (on) drawOps(g, ops, 0, 0, 1024, 768); this.screen.t.needsUpdate = true; }
  drawHmi(key: string, f: (g: G) => void): boolean { if (key === this.hmi.key) return false; this.hmi.key = key; const g = this.hmi.c.getContext('2d')!; g.setTransform(4, 0, 0, 4, 0, 0); f(g); this.hmi.t.needsUpdate = true; return true; }
  update(): void {
    if (this.rev === this.store.rev) return; this.rev = this.store.rev;
    for (const { m, p, L } of this.list) { m.visible = !p.hidden && p.ghost === 0; if (m.visible) { m.matrix.multiplyMatrices(p.world, L); m.matrixWorldNeedsUpdate = true; } }
  }
}
