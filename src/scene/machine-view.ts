// Benzetim goruntusunu sahneye uygular: eksenler, lambalar, cubuk, stok, talas, sogutma, temas oklari.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, RepeatWrapping, SRGBColorSpace, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, CatmullRomCurve3, type Material } from 'three';
import type { StockMsg } from '../cnc-core/client.ts';
import type { CutMsg, PartMsg, Snap } from '../cnc-core/sim.ts';
import type { MeshData } from '../machining-csg/mesh.ts';
import { AX, FACE_X, FEED } from '../spec/layout.ts';
import { CTLS, FEED_POS, RAP_POS, SPIN_POS } from '../spec/panel.ts';
import { STATIONS } from '../spec/stations.ts';
import { TOOL, TOOLS } from '../spec/tools.ts';
import { drawRobust } from '../ui-hud/panel2d.ts';
import type { Labels } from './labels.ts';
import { follow, mat, patch } from './materials.ts';
import type { Part, PartStore } from './parts.ts';

const METAL: Record<string, number> = { inox303: 0xb9bec2, inox304: 0xb2b8bd, pirinc: 0xd9ad4c }, D2R = Math.PI / 180;
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), V = new Vector3(), S = new Vector3(), UPV = new Vector3(0, 1, 0), HID = new Matrix4().makeScale(0, 0, 0);
type P3 = [number, number, number];
export type XrayMode = 'yok' | 'kabin' | 'besleyici' | 'tam';
interface Loose { id: number; mesh: Mesh; ok: boolean; st: 'dusuyor' | 'tepsi' | 'bant' | 'tava' | 'talas'; t: number; len: number; slot: number }

export class MachineView {
  readonly group = new Group(); private store: PartStore; private lab: Labels; s: Snap | null = null;
  private stock: Mesh; private stockMat: MeshStandardMaterial; private hu = { value: new Float32Array(32) }; private sMax = 0;
  private bar: Mesh; private hex: Mesh; private sleeve: Mesh; private barMat: MeshStandardMaterial; private mags: InstancedMesh; private magN = -1; private magD = 0;
  private ang = 0; private lang = 0; private wheel = 0; private lid = 0; private vy = 0; private loadT = 0; private slots = ''; private led = new Map<string, string>(); private loose: Loose[] = []; private trayN = 0;
  private chips: InstancedMesh; private cp = new Float32Array(130 * 11); private cn = 0; private drops: InstancedMesh; private dp = new Float32Array(170 * 7); private dn = 0; private jets: Mesh[] = []; private jetU = { value: 0 }; private air: Mesh; private lamp: PointLight; private arrows = new Group(); private gauge = new Group(); private diagId = ''; private live = 0; private burr: Mesh; private nest: Mesh;
  /** Gorunur kesim noktasi (dunya, mm); ses ve kamera kullanir. */
  readonly tip = new Vector3(FACE_X + 30, AX.y, AX.z);
  xray: XrayMode = 'yok'; screenOn = false; onXray: (m: XrayMode) => void = () => {};

  constructor(store: PartStore, lab: Labels) {
    this.store = store; this.lab = lab; const g = this.group;
    this.stockMat = follow(new MeshStandardMaterial({ color: METAL.inox303, metalness: 1, roughness: 0.24 })); patch(this.stockMat, { brush: 0.06, ring: true }, 'apex-stok'); const pre = this.stockMat.onBeforeCompile, hu = this.hu;
    this.stockMat.onBeforeCompile = (s, r) => { pre.call(this.stockMat, s, r); s.uniforms.uHole = hu; s.fragmentShader = s.fragmentShader.replace('uniform float uCap;', 'uniform float uCap; uniform vec4 uHole[8];').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int i = 0; i < 8; i++) { vec4 h = uHole[i]; if (h.z > 0. && -vObj.x < h.w && distance(vObj.yz, h.xy) < h.z) discard; }'); };
    // Bos geometriyle derlenen golgelendirici ilk parcada yeniden derlenir ve ~130 ms takilir; normalli kucuk ag bunu onler
    const bos = (): BufferGeometry => { const q = new PlaneGeometry(1e-6, 1e-6); q.deleteAttribute('uv'); return q; };
    this.stock = new Mesh(bos(), this.stockMat); this.stock.matrixAutoUpdate = false; this.stock.castShadow = true; this.stock.frustumCulled = false; this.stock.visible = false; g.add(this.stock);
    this.barMat = follow(new MeshStandardMaterial({ color: METAL.inox303, metalness: 1, roughness: 0.3 })); patch(this.barMat, { brush: 0.1 }, 'apex-cubuk');
    const cyl = new CylinderGeometry(1, 1, 1, 40); cyl.rotateZ(-Math.PI / 2); cyl.translate(-0.5, 0, 0); const hx = new CylinderGeometry(1, 1, 1, 6).toNonIndexed(); hx.computeVertexNormals(); hx.rotateX(Math.PI / 2 * 0); hx.rotateZ(-Math.PI / 2); hx.rotateX(Math.PI / 2); hx.translate(-0.5, 0, 0);
    this.bar = new Mesh(cyl, this.barMat); this.hex = new Mesh(hx, this.barMat); for (const m of [this.bar, this.hex]) { m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; g.add(m); }
    this.sleeve = new Mesh(bos(), follow(new MeshStandardMaterial({ color: 0xa3a9ad, metalness: 0.55, roughness: 0.42 }))); this.sleeve.matrixAutoUpdate = false; this.sleeve.visible = false; g.add(this.sleeve);
    this.mags = new InstancedMesh(cyl, this.barMat, 12); this.mags.frustumCulled = false; this.mags.count = 0; g.add(this.mags);
    // Talas: kivrik serit
    const cv = new CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const a = i * 0.75, r = 1.7 + i * 0.06; return new Vector3(Math.cos(a) * r, i * 0.42, Math.sin(a) * r); })), cg = new TubeGeometry(cv, 22, 0.42, 4, false); cg.scale(1, 1, 1);
    this.chips = new InstancedMesh(cg, new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.32, side: DoubleSide }), 130); this.chips.frustumCulled = false; this.chips.count = 130; this.chips.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < 130; i++) { this.chips.setMatrixAt(i, HID); this.chips.setColorAt(i, new Color(0xffffff)); } g.add(this.chips);
    this.drops = new InstancedMesh(new SphereGeometry(1, 8, 6), new MeshPhysicalMaterial({ color: 0xe7ecd6, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }), 170); this.drops.frustumCulled = false; this.drops.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < 170; i++) this.drops.setMatrixAt(i, HID); this.drops.visible = false; g.add(this.drops);
    const jm = new MeshStandardMaterial({ color: 0xe9eed8, roughness: 0.15, transparent: true, opacity: 0.7, depthWrite: false }); jm.onBeforeCompile = s => { s.uniforms.uT = this.jetU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; transformed.xz *= 1. + .28*sin(position.y*26. - uT*46.) * (.3 + position.y + .5);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform float uT;').replace('#include <opaque_fragment>', 'diffuseColor.a *= .55 + .35*sin(vP.y*40. - uT*60. + vP.x*3.);\n#include <opaque_fragment>'); };
    for (let i = 0; i < 2; i++) { const j = new Mesh(new CylinderGeometry(3.4, 2.6, 1, 10, 12), jm); j.matrixAutoUpdate = false; j.visible = false; j.frustumCulled = false; g.add(j); this.jets.push(j); }
    this.air = new Mesh(new ConeGeometry(16, 1, 16, 1, true), new MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide })); this.air.matrixAutoUpdate = false; this.air.visible = false; g.add(this.air);
    this.lamp = new PointLight(0xf1f6ff, 0, 2.6, 1.6); this.lamp.position.set(-190, 1665, 640); g.add(this.lamp);
    this.arrows.renderOrder = 20; g.add(this.arrows, this.gauge);
    this.burr = new Mesh(new CylinderGeometry(1, 0.86, 1.4, 24, 1, true), mat('celik')); this.nest = new Mesh(cg, new MeshStandardMaterial({ color: 0xb9bec2, metalness: 1, roughness: 0.3 })); for (const m of [this.burr, this.nest]) { m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; g.add(m); }
  }
  /** Ana dongu: goruntu geldi. */
  private sig = '';
  /** Yeni anlik goruntu. Gorunen bir sey degistiyse true: bos makinede kare cizilmez. */
  apply(s: Snap): boolean {
    this.s = s; const F = s.feeder, k = [s.ax.map(v => v.toFixed(3)), s.sA.toFixed(3), s.lA.toFixed(3), s.door, s.cover, s.clamp, s.catcher, s.tilt, s.main, s.power, s.estop, s.leds, s.keySw, s.knob.feed, s.knob.spin, s.knob.rap, s.press.toFixed(1), s.sys.toFixed(1), s.setPress, s.setSys, s.air, s.tg.light, s.cab, s.ac, s.tg.belt, s.tg.coolant, s.tg.air, s.state, s.alarms.length, s.diag?.id, s.job, s.z0, F.push, F.st, F.lid, F.power, F.estop, F.auto, F.eob, F.mag, F.set.cap, F.set.boy, F.set.tork, F.phys.dz, F.phys.slide, F.phys.lock, F.bar?.len, F.bar?.d, F.bar?.mat, Object.values(s.slots), s.collet.d, s.collet.kind].join('|');
    if (k === this.sig) return false; this.sig = k; this.live = 3; return true;
  }
  private hasStock = false;
  setStock(d: StockMsg | null): void { this.hasStock = !!d; this.stock.visible = !!d; if (!d) return; this.geo(this.stock, d); this.sMax = d.sMax; this.hu.value.set(d.holes); this.live = 3; }
  private geo(m: Mesh, d: MeshData): void { m.geometry.dispose(); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(d.pos, 3)); g.setAttribute('normal', new BufferAttribute(d.nor, 3)); g.setIndex(new BufferAttribute(d.idx, 1)); m.geometry = g; }
  wake(): void { this.live = Math.max(this.live, 2); }
  spinWheel(n: number): void { this.wheel += n * Math.PI / 50; this.live = 3; }
  /** Basili tus gorsel cokmesi. */
  press(id: string, on: boolean): void { const p = this.store.byId.get(id); if (!p) return; const z = on ? (id.startsWith('p.') ? -1.6 : /^c\.(start|hold|pon|poff)$/.test(id) ? -2.6 : -1.3) : 0; if (p.ex.z !== z) { p.ex.z = z; this.store.touch(p); } }

  private light(id: string, hex: number, glow: number): void { const k = `${hex}:${glow}`; if (this.led.get(id) === k) return; this.led.set(id, k); const p = this.store.byId.get(id); if (!p) return; p.tint = hex; p.glow = glow; this.store.style(p); }
  private n(id: string, v: number): void { this.store.setNode(id, v); }

  /** Kesilen parca: once tepsi, sonra bant ve tava. */
  onCut(c: CutMsg): void {
    const m = new Mesh(new BufferGeometry(), new MeshStandardMaterial({ color: METAL[c.mat], metalness: 1, roughness: 0.24 })); m.castShadow = true; this.geo(m, c.mesh); m.matrixAutoUpdate = false; this.group.add(m); this.loose.push({ id: c.id, mesh: m, ok: c.ok, st: 'dusuyor', t: 0, len: c.len, slot: 0 }); this.live = 5;
    const old = this.loose.filter(l => l.st === 'tava'); if (old.length > 14) this.drop(old[0]);
  }
  onPart(p: PartMsg): void { const l = this.loose.find(q => q.id === p.id); if (l) { l.st = 'bant'; l.t = 0; } }
  private drop(l: Loose): void { this.group.remove(l.mesh); l.mesh.geometry.dispose(); (l.mesh.material as Material).dispose(); this.loose.splice(this.loose.indexOf(l), 1); }
  clearParts(): void { for (const l of [...this.loose]) this.drop(l); this.trayN = 0; }

  /** Rontgen: gruplari saydamlastirir. Sokulmus parcaya dokunmaz. */
  setXray(m: XrayMode): void {
    if (m === this.xray) return; this.xray = m; this.onXray(m); const kap = 0.1;
    const ag = m === 'tam' && this.s?.diag?.view === 'pens'; this.sleeveGhost = ag; // temas pensin icinde: pens de saydam
    for (const p of this.store.parts) {
      const g = p.def.g, id = this.store.owner(p).def.id; let v = 0;
      if (m === 'kabin' || m === 'tam') { if (g === 'kabin' || g === 'konsol') v = kap; if (/^k[12]koruk/.test(id)) v = m === 'tam' ? kap : 0; }
      if (m === 'besleyici' || m === 'tam') { if (g === 'robust' && !/^f\.(vkanal|itici|burc|fotosel|kilit|ray|hmi|kumanda|kizak|kayis)/.test(id)) v = kap; if (g === 'fener' && !/^(pens|cekmeborusu)$/.test(id)) v = 0.14; if (id === 'cekmeborusu') v = 0.3; if (ag && id === 'pens') v = 0.75; if (g === 'kabin') v = kap; }
      if (p.ghost !== v) { p.ghost = v; this.store.style(p); }
    }
  }

  /** Kare islemi; hareket surerse true. */
  tick(dt: number, now: number): boolean {
    const s = this.s; if (!s) return false; const busy = this.particles(s, dt); if (this.live <= 0 && !busy && !this.moving(s)) return false; this.live--;
    this.kilif(); this.arkaHortum(); const [x1, y1, z1, x2, z2] = s.ax; this.n('t1x', x1); this.n('t1y', y1); this.n('t1z', z1); this.n('t1p', z1 / 2); this.n('t2x', x2); this.n('t2z', z2); this.n('t1k1', y1 / 3); this.n('t1k2', y1 / 2); this.n('t1k3', (2 * y1) / 3); this.n('t2k1', x2 / 2); this.n('t2k3', z2 / 3); this.n('t2k4', (2 * z2) / 3); // teleskopik kapak kademeleri
    // Gorsel mil acisi: ekran yenilemesiyle karismasin diye yuksek devirde sinirli
    if (s.rpm > 300 && !s.cax) this.ang += (s.dir || 1) * 0.62 * dt * 60; else this.ang = s.sA; this.n('mil', this.ang); this.n('fener.motor', this.ang * 190 / 134);
    if (s.lrpm > 300) this.lang += 0.71 * dt * 60; else this.lang = s.lA; for (let i = 5; i <= 12; i++) this.n(`ist${i}`, this.lang);
    this.n('kapi', s.door * 500); this.n('cekme', -2.4 * s.clamp); this.n('yakala', s.catcher * 120);
    const F = s.feeder, ease = (a: number, b: number, k: number): number => Math.abs(a - b) < 1e-3 ? b : a + (b - a) * Math.min(1, dt * k);
    this.vy = ease(this.vy || F.set.cap, F.set.cap, 6); this.n('fv', -(this.vy / 2) * Math.SQRT2); this.n('fitici', FACE_X + F.push - 1066 - (FEED.x0 + 150)); this.lid = ease(this.lid, F.lid ? 1 : 0, 4); this.hood(this.lid * -1.1);
    this.loadT = F.st === 'yukleniyor' ? this.loadT + dt : 0; this.n('ftabla', this.loadT > 0 ? Math.sin(Math.min(1, this.loadT / 1.4) * Math.PI) * 0.1 : 0);
    this.n('n.ansalter', s.main ? 0 : Math.PI / 2); this.n('n.fsalter', F.power ? 0 : Math.PI / 2); this.n('n.fkilit', F.phys.lock ? 0 : 1.1);
    this.n('n.wheel', this.wheel); this.n('n.feed', FEED_POS[s.knob.feed].a * D2R); this.n('n.spin', SPIN_POS[s.knob.spin].a * D2R); this.n('n.rap', RAP_POS[s.knob.rap].a * D2R); this.n('n.key', s.keySw ? Math.PI / 2 : 0); this.n('n.cover', s.cover * 2.5); this.n('n.estop', s.estop ? -4 : 0);
    const G = (p: number): number => (-135 + (Math.max(0, Math.min(72, p)) / 70) * 270) * D2R; this.n('n.ibre1', G(s.press)); this.n('n.ibre2', G(s.sys)); this.n('n.hava', (Math.max(0, Math.min(4.8, s.air)) - 5) * 27 * D2R); this.n('n.reg1', (s.setPress / 70) * 9); this.n('n.reg2', (s.setSys / 70) * 9);
    this.lab.drawKlima(s.cab, s.ac); this.lights(s, now); this.tools(s); this.material(s); this.parts(s, dt); this.contacts(s, now);
    this.n('fray', F.phys.slide - F.phys.dz);
    // Ekran dokulari: yakinda saniyede ~10, okunamayacak uzaklikta ~1,5 yenileme
    if (this.screenOn && now - this.scrAt > (this.far ? 700 : 90)) { const h = this.lab.screen; this.scrAt = now; if (h.dirty) { h.dirty = false; this.lab.drawScreen(h.ops, s.power); } this.robust(s); }
    return true;
  }
  private sleeveGhost = false; private scrAt = 0; /** Kamera ekranlardan uzak. */ far = false;
  private moving(s: Snap): boolean { return s.rpm > 0.5 || s.lrpm > 0.5 || this.loose.some(l => l.st !== 'tava') || s.alarms.length > 0 || !!s.diag || s.state === 'Busy' || s.feeder.st === 'yukleniyor' || Math.abs(this.lid - (s.feeder.lid ? 1 : 0)) > 1e-3; }
  private hood(a: number): void {
    this.n('fkapak', a); const y0 = AX.y, z0 = AX.z, P = [y0 + 14, z0 + 176], H = [y0 + 4, z0 - 200], w = [150, 150], c = Math.cos(a), si = Math.sin(a), hy = H[0] + w[1] * c - w[0] * si, hz = H[1] + w[1] * si + w[0] * c, dy = hy - P[0], dz = hz - P[1], L = Math.hypot(dy, dz), r = Math.atan2(dz, dy);
    for (const i of [1, 2]) { this.n(`famor${i}`, r); this.n(`famorm${i}`, L - 266); }
  }
  robustState(s: Snap): Parameters<typeof drawRobust>[1] { const F = s.feeder; return { front: F.front, torque: F.torque, st: F.st, set: F.set, bar: F.bar, mag: F.mag, auto: F.auto, power: F.power && !F.estop, eob: F.eob && !F.bar, alarm: F.st === 'ariza' && s.diag ? s.diag.code : '', home: FEED.x1 - 170 - FACE_X }; }
  private robust(s: Snap): void { const F = s.feeder; this.lab.drawHmi([F.power, F.estop, F.auto, F.st, F.eob, F.mag, F.set.boy, F.set.cap, F.set.tork, Math.round(F.torque / 4), Math.round(F.front / 4), F.bar?.len.toFixed(0), s.diag?.code].join('|'), g => drawRobust(g, this.robustState(s))); }

  private lights(s: Snap, now: number): void {
    const on = new Set(s.leds), bl = Math.floor(now / 400) % 2 === 0, al = s.alarms.length > 0;
    for (const c of CTLS) if (c.led) on.has(c.id) ? this.light(`c.${c.id}.led`, 0xff8a2a, 5) : this.light(`c.${c.id}.led`, 0x3a2416, 1);
    on.has('start') ? this.light('c.start', 0xb8ffc8, 2.6) : this.light('c.start', 0xd4d6d0, 1); s.power ? this.light('c.pon', 0xffeeaa, 2.4) : this.light('c.pon', 0x8f8c78, 1); s.power ? this.light('tabela.harf', 0xff0c18, 3.6) : this.light('tabela.harf', 0xa81414, 1);
    const li = s.power && s.tg.light; li ? this.light('lamba.isik', 0xf4f8ff, 5) : this.light('lamba.isik', 0x9aa0a3, 1); this.lamp.intensity = li ? 2.2 : 0;
    if (!s.power) this.light('kule.isik', 0x8b9094, 1); else if (al || s.estop) this.light('kule.isik', 0xff2a1a, bl ? 5 : 1.02); else if (s.state === 'Busy') this.light('kule.isik', 0x2aff6a, 4); else this.light('kule.isik', 0xffb020, 4);
    const F = s.feeder, fp = F.power && !F.estop, L = (id: string, v: unknown, c: number): void => { v && fp ? this.light(id, c, 5) : this.light(id, 0x2b2f33, 1); }; L('pl.alarm', F.st === 'ariza', 0xff2a1a); L('pl.chuck', s.clamp > 0.95, 0x2aff6a); L('pl.eob', F.eob && !F.bar, 0xff2a1a); L('pl.manual', !F.auto, 0x3ab0ff); L('pl.auto', F.auto, 0x2aff6a);
    F.eob && !F.bar && !F.mag && bl && fp ? this.light('f.sinyal', 0xff5a1a, 5) : this.light('f.sinyal', 0xb0482a, 1); s.tg.belt && s.power ? this.light('pk.rocker', 0xff2a1a, 4) : this.light('pk.rocker', 0x5a1410, 1);
    for (const d of ['sfm', 'sct', 'sx1', 'sy1', 'sz1', 'sx2', 'sz2']) s.power ? this.light(`pi.${d}.e`, 0x38e0c0, 3) : this.light(`pi.${d}.e`, 0x1c2526, 1);
  }
  private tools(s: Snap): void {
    const k = JSON.stringify(s.slots); if (k === this.slots) return; this.slots = k; const at = new Map<string, number>(); for (const [n, t] of Object.entries(s.slots)) if (t) at.set(t, +n);
    for (const t of TOOLS) { const p = this.store.byId.get(`t.${t.id}`)!, n = at.get(t.id), st = STATIONS.find(q => q.no === n), node = st ? st.node : `raf.${t.id}`; if (p.node.def.id !== node) this.store.attach(p, node, st ? st.rot : TOOL.get(t.id)!.fits[0] === 'torna' ? [0, 0, 0] : [0, 0, -90]); }
  }
  private sleeveR = 0;
  /** Cubuk, stok, pens agzi ve magazin. */
  private material(s: Snap): void {
    const F = s.feeder, b = F.bar, mil = this.store.nodes.get('mil')!, d = b?.d ?? F.magD, hexa = b?.kind === 'altikose', R = hexa ? d / Math.sqrt(3) : d / 2, col = METAL[b?.mat ?? s.mat] ?? METAL.inox303; this.barMat.color.setHex(col); this.stockMat.color.setHex(METAL[s.mat] ?? METAL.inox303);
    // Milin dugum matrisi bu karede guncellenmemis olabilir: acidan kurulur
    const spin = M.makeRotationX(this.ang).setPosition(0, AX.y, AX.z).clone(); void mil; const off = F.front <= -111 && !!b, inPens = this.hasStock && s.z0 > -9000 && !off; this.stock.visible = inPens; // cubuk pense girmeden once kaciklik ve egrilik butun cubukta gorunur
    this.stock.matrix.copy(spin).multiply(M.makeTranslation(FACE_X + s.z0, 0, 0)); this.stock.matrixWorldNeedsUpdate = true;
    const mesh = hexa ? this.hex : this.bar, other = hexa ? this.bar : this.hex; other.visible = false; mesh.visible = !!b;
    if (b) {
      const from = inPens ? this.sMax : 0, len = Math.max(1, b.len - from), x = FACE_X + (inPens ? s.z0 : F.front) - from, k = Math.max(0, Math.min(1, (F.front + 1400) / 1288)), e = F.front > -112 ? 0 : 1; void k;
      if (inPens && s.clamp > 0.5) M.copy(spin).multiply(new Matrix4().makeTranslation(x, 0, 0)); else M.makeTranslation(x, AX.y + F.err[0] * e, AX.z + F.err[1] * e).multiply(new Matrix4().makeRotationZ(e * b.bend * (b.len / 1000) * -0.004)); mesh.matrix.copy(M).scale(S.set(len, R, R)); mesh.matrixWorldNeedsUpdate = true;
    }
    this.burr.visible = !!b && b.burr > 0.3 && !inPens; if (b && this.burr.visible) { this.burr.matrix.makeTranslation(FACE_X + F.front - 0.7, AX.y + F.err[0], AX.z + F.err[1]).multiply(M.makeRotationZ(-Math.PI / 2)).scale(S.set(R + b.burr, 1, R + b.burr)); this.burr.matrixWorldNeedsUpdate = true; }
    this.nest.visible = F.phys.nest > 0.05; if (this.nest.visible) { this.nest.matrix.copy(spin).multiply(M.makeTranslation(FACE_X + 6, 0, 0)).multiply(new Matrix4().makeRotationZ(-Math.PI / 2)).scale(S.setScalar((R + 6) / 2.2 * Math.min(1, F.phys.nest + 0.3))); this.nest.matrixWorldNeedsUpdate = true; }
    // Pens agzi: cubuk capina uyan burc
    const pr = s.collet.d / 2, ph = s.collet.kind === 'altikose', pk = ph ? -pr : pr; if (Math.abs(pk - this.sleeveR) > 0.05) { this.sleeveR = pk; this.sleeve.geometry.dispose(); this.sleeve.geometry = collet(pr, ph); } const op = (1 - s.clamp) * 0.2; this.sleeve.matrix.copy(spin).multiply(M.makeTranslation(FACE_X - 2.4 * s.clamp + 0.1, 0, 0)).scale(S.set(1, 1 + op / Math.max(4, pr), 1 + op / Math.max(4, pr))); this.sleeve.matrixWorldNeedsUpdate = true; const pe = this.store.byId.get('pens')!; this.sleeve.visible = !pe.hidden && pe.off === 0 && !this.sleeveGhost;
    if (this.magN !== F.mag || this.magD !== F.magD || this.loadT > 0) {
      this.magN = F.mag; this.magD = F.magD; const r = F.magD / 2, T = this.store.nodes.get('ftabla')!; this.mags.count = Math.min(12, F.mag); const k = Math.min(1, this.loadT / 1.5);
      for (let i = 0; i < this.mags.count; i++) { M.copy(T.world); let z = -22 - r - i * (2 * r + 0.6) - (this.loadT > 0 ? 0 : 0), y = r - 6; if (i === 0 && this.loadT > 0) { z = z + (222 + r - 22) * k * 0.98; y -= Math.max(0, k - 0.3) * (36 + r); } this.mags.setMatrixAt(i, M.multiply(new Matrix4().makeTranslation(375, y, z)).scale(S.set(750, r, r))); } this.mags.instanceMatrix.needsUpdate = true;
    }
  }
  /** Kule 1 motor muhafazasindan sag arka duvara sarkan iki plastik ve iki metal spiral kilif (FOTO). Kule kimildadikca egri yeniden kurulur. */
  private kl: { m: Mesh; a: Vector3; b: Vector3; r: number; sark: number }[] = []; private klKey = '';
  private kilif(): void {
    const p = this.store.byId.get('cmotorkap')!;
    if (!this.kl.length) {
      const cv = document.createElement('canvas'); cv.width = 8; cv.height = 2; const g = cv.getContext('2d')!; const tex = (a: string, b: string): CanvasTexture => { g.fillStyle = a; g.fillRect(0, 0, 8, 2); g.fillStyle = b; g.fillRect(0, 0, 3, 2); const c = document.createElement('canvas'); c.width = 8; c.height = 2; c.getContext('2d')!.drawImage(cv, 0, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.repeat.set(150, 1); t.anisotropy = 4; return t; };
      const kara = follow(new MeshStandardMaterial({ map: tex('#2a2c2f', '#0b0c0d'), roughness: 0.5 })), celik = follow(new MeshStandardMaterial({ map: tex('#a9a89c', '#4a4a45'), metalness: 0.8, roughness: 0.38 }));
      ([[78, 38, 60, 13, 250, 0], [104, 36, 40, 13, 300, 0], [120, 30, 92, 8, 420, 1], [138, 28, 74, 8, 450, 1]] as const).forEach(([x, y, z, r, sark, k]) => { const m = new Mesh(new BufferGeometry(), k ? celik : kara); m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; this.group.add(m); this.kl.push({ m, a: new Vector3(x, y, z), b: new Vector3(640, 1120 - sark * 0.25, 60 + z), r, sark }); });
    }
    const vis = !p.hidden && p.ghost === 0 && p.world.elements.every(Number.isFinite), e = p.world.elements, key = `${vis}|${e[12].toFixed(1)}|${e[13].toFixed(1)}|${e[14].toFixed(1)}`; if (key === this.klKey) return; this.klKey = key;
    for (const k of this.kl) { k.m.visible = vis; if (!vis) continue; const A = k.a.clone().applyMatrix4(p.world), B = k.b, dip = Math.min(A.y, B.y) - k.sark * 0.35, O = new Vector3(0, 0, 0), P = [A, O.clone().set(A.x + 4, A.y * 0.7 + dip * 0.3, A.z), O.clone().set(A.x + 40, A.y * 0.3 + dip * 0.7, A.z * 0.9 + B.z * 0.1), O.clone().set(A.x * 0.68 + B.x * 0.32, dip + 26, A.z * 0.65 + B.z * 0.35), O.clone().set(A.x * 0.45 + B.x * 0.55, dip, A.z * 0.4 + B.z * 0.6), O.clone().set(A.x * 0.18 + B.x * 0.82, dip * 0.55 + B.y * 0.45, B.z + 6), B]; k.m.geometry.dispose(); k.m.geometry = new TubeGeometry(new CatmullRomCurve3(P), 44, k.r, 9, false); }
  }
  /** Arka bolmenin kiliflari ve yag hortumlari (FOTO 18-21): uclari parcalara baglidir, eksen yurudukce yeniden kurulur. */
  private ar: { m: Mesh; a: Part; b: Part | null; r: number; key: string; yol: (a: Vector3, b: Vector3) => Vector3[] }[] = [];
  private arkaHortum(): void {
    if (!this.ar.length) {
      const [spiral] = [this.kl[0].m.material], duz = follow(new MeshStandardMaterial({ color: 0x141517, roughness: 0.55 })), v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z), P = (id: string): Part => this.store.byId.get(id)!;
      const ekle = (a: string, b: string | null, r: number, mat: Material, yol: (a: Vector3, b: Vector3) => Vector3[]): void => { const m = new Mesh(new BufferGeometry(), mat); m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; this.group.add(m); this.ar.push({ m, a: P(a), b: b ? P(b) : null, r, key: '', yol }); };
      ekle('k1dirsek', null, 24, spiral as Material, a => { const x = a.x, y = a.y, z = a.z - 44; return [v(x, y - 60, z), v(x - 2, y - 300, z - 10), v(x - 20, y - 440, z - 50), v(x - 70, y - 480, z - 90), v(-280, y - 420, Math.min(z - 110, -470)), v(-300, 1500, Math.min(z - 120, -500)), v(-250, 1800, -640), v(-240, 2094, -700)]; });
      ekle('k1rakor', null, 25, spiral as Material, a => { const { x, y, z } = a; return [v(x, y, z - 30), v(x - 4, y - 40, z - 90), v(x - 30, y - 70, z - 130), v(x - 74, y + 10, z - 140), v(x - 60, y + 300, z - 110), v(x - 20, y + 520, z - 100), v(-310, 1600, -600), v(-300, 1850, -690), v(-296, 2094, -720)]; });
      ekle('yag.dagitici', 'yag.te1', 4.5, duz, (a, b) => [v(a.x - 60, a.y, a.z), v(a.x - 100, a.y + 14, a.z - 30), v(a.x * 0.5 + b.x * 0.5 - 30, a.y + 70, a.z - 60), v(b.x + 60, b.y + 60, b.z - 50), v(b.x + 34, b.y, b.z)]);
      ekle('yag.te1', 'yag.te2', 4.5, duz, (a, b) => [v(a.x - 34, a.y, a.z), v(a.x - 60, a.y - 60, a.z - 30), v((a.x + b.x) / 2 - 20, 600, (a.z + b.z) / 2), v(b.x + 60, b.y - 200, b.z + 20), v(b.x + 34, b.y, b.z)]);
      for (const [id, x, k] of [['tahliye1', 330, 332], ['tahliye2', -404, -376]] as const) ekle(id, null, 13, duz, a => [v(x + a.x, 1906, a.z - 462), v(x + a.x, 1940, a.z - 462), v(k, 1975, (a.z - 462) * 0.6 - 160), v(k, 1996, -404)]);
    }
    const A = new Vector3(), B = new Vector3();
    for (const h of this.ar) {
      const vis = !this.store.shut && !h.a.hidden && h.a.ghost === 0 && (!h.b || (!h.b.hidden && h.b.ghost === 0)) && h.a.world.elements.every(Number.isFinite); A.setFromMatrixPosition(h.a.world); if (h.b) B.setFromMatrixPosition(h.b.world);
      const key = `${vis}|${A.x.toFixed(0)}|${A.y.toFixed(0)}|${A.z.toFixed(0)}|${B.x.toFixed(0)}|${B.z.toFixed(0)}`; if (key === h.key) continue; h.key = key; h.m.visible = vis; if (!vis) continue;
      h.m.geometry.dispose(); h.m.geometry = new TubeGeometry(new CatmullRomCurve3(h.yol(A, B), false, 'centripetal'), 36, h.r, h.r > 10 ? 10 : 6, false);
    }
  }
  private parts(s: Snap, dt: number): void {
    const tr = this.store.nodes.get('yakalak')!;
    for (const l of [...this.loose]) {
      l.t += dt; const m = l.mesh.matrix, x0 = FACE_X + s.z0 + l.len + 3;
      if (l.st === 'dusuyor') { const f = Math.min(l.ok ? 46 : 620, 4900 * l.t * l.t); m.makeTranslation(x0, AX.y - f, AX.z).multiply(M.makeRotationX(l.t * 5)); if (f >= (l.ok ? 46 : 620)) { if (l.ok) { l.st = 'tepsi'; l.t = 0; } else { l.st = 'talas'; l.t = 0; } } }
      else if (l.st === 'tepsi') { const q = Math.min(1, (l.t / 0.55) ** 2), z = -165 + 300 * q; m.copy(tr.world).multiply(M.makeTranslation(0, 78 - (z + 176) * 0.439 + 10, z)).multiply(M.makeRotationX(0.41 + z / 14)); } // oluktan tampona kayar
      else if (l.st === 'talas') { if (l.t > 6) { this.drop(l); continue; } }
      else if (l.st === 'bant') { const by = 860, spd = 95, a = Math.min(1, l.t / 0.45), run = Math.max(0, l.t - 0.45) * (s.tg.belt || l.t < 3 ? spd : 0), x = -236 - run; m.makeTranslation(Math.max(x, -1420), a < 1 ? 934 - (934 - by) * a * a : by, 700 + 48 * a).multiply(M.makeRotationX(0.4)); if (x < -1385) { l.st = 'tava'; l.t = 0; l.slot = this.trayN++ % 15; } }
      else if (l.st === 'tava' && l.t < 1) { const c = l.slot % 5, r = Math.floor(l.slot / 5); m.makeTranslation(-1440 - r * 58, 724, 640 + c * 66).multiply(M.makeRotationY(0.4 + l.slot * 1.7)); }
      l.mesh.matrixWorldNeedsUpdate = true;
    }
  }
  private emit(p: Float32Array, n: number, i: number, st: number, v: number[]): void { p.set(v, (i % n) * st); }
  private jetOn = false; private airOn = false;
  /** Talas ve damla parcaciklari. */
  private particles(s: Snap, dt: number): boolean {
    const C = 130, D = 170, c0 = s.cut[0], c1 = s.cut[1], c = c0.on > c1.on ? c0 : c1, t1 = c === c0; let any = false;
    if (c.on > 0) this.tip.set(FACE_X + c.x, AX.y + (t1 ? c.y : c.z), AX.z - (t1 ? c.z : 0)); // Kule 2'de X2 dikeydir
    if (c.on > 0 && Math.random() < dt * Math.min(46, 6 + c.on * 0.12)) { const pr = s.mat === 'pirinc', a = Math.random(); this.emit(this.cp, C, this.cn++, 11, [this.tip.x, this.tip.y, this.tip.z, 90 + a * 240, 240 - Math.random() * 520, (t1 ? -1 : 1) * (60 + Math.random() * 260), Math.random() * 6, Math.random() * 6, 0, pr ? 0.5 + a * 0.4 : 0.8 + a * 1.1, 0]); this.chips.setColorAt((this.cn - 1) % C, new Color(METAL[s.mat]).multiplyScalar(0.8 + a * 0.3)); this.chips.instanceColor!.needsUpdate = true; }
    let ch = false; for (let i = 0; i < C; i++) { const o = i * 11, p = this.cp; if (!p[o + 9]) continue; const rest = p[o + 10] > 0; if (rest && !s.tg.chip) { if (p[o + 10] < 2) p[o + 10] = 2; else continue; } ch = true;
      if (!rest) { p[o + 4] -= 9800 * dt * 0.55; p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt; p[o + 6] += dt * 9; p[o + 7] += dt * 7; if (p[o + 1] < 566 + (i % 9) * 3) { p[o + 1] = 566 + (i % 9) * 3; p[o + 10] = 1; } } else { p[o] += 42 * s.tg.chip * dt; if (p[o] > 1050 || p[o] < -300) p[o + 9] = 0; }
      if (p[o + 9]) M.compose(V.set(p[o], p[o + 1], p[o + 2]), Q.setFromEuler(E.set(p[o + 6], p[o + 7], 0)), S.setScalar(p[o + 9])); else M.copy(HID); this.chips.setMatrixAt(i, M); }
    if (ch) { this.chips.instanceMatrix.needsUpdate = true; any = true; }
    const cool = s.tg.coolant && s.power && !s.estop; if (cool !== this.jetOn) { this.jetOn = cool; this.jets.forEach(j => { j.visible = cool; }); this.drops.visible = cool; if (!cool) this.dp.fill(0); any = true; }
    if (cool) {
      any = true; this.jetU.value += dt; const N: P3[] = [[-142, AX.y + 58, AX.z + 14], [-134, AX.y + 56, AX.z - 4]], T = c.on > 0 ? this.tip : V.set(FACE_X + 26, AX.y + 8, AX.z).clone(); this.jets.forEach((j, i) => this.beam(j, N[i], [T.x, T.y + (c.on > 0 ? 0 : 1), T.z], 1));
      for (let k = 0; k < 3; k++) this.emit(this.dp, D, this.dn++, 7, [T.x, T.y, T.z, (Math.random() - 0.35) * 900, Math.random() * 700 - 120, (Math.random() - 0.5) * 1000, 0.22 + Math.random() * 0.2]);
      for (let i = 0; i < D; i++) { const o = i * 7, p = this.dp; if (p[o + 6] <= 0) { this.drops.setMatrixAt(i, HID); continue; } p[o + 6] -= dt; p[o + 4] -= 9800 * dt; p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt; const z = 0.35 + (i % 4) * 0.17; this.drops.setMatrixAt(i, M.makeScale(z, z * (1.2 + Math.abs(p[o + 4]) * 0.0012), z).setPosition(p[o], p[o + 1], p[o + 2])); } this.drops.instanceMatrix.needsUpdate = true;
    }
    const ai = s.tg.air && s.power; if (ai !== this.airOn) { this.airOn = ai; this.air.visible = ai; any = true; if (ai) this.beam(this.air, [-128, AX.y + 128, AX.z + 10], [FACE_X + 20, AX.y + 6, AX.z], 1); } return any;
  }
  private beam(m: Mesh, a: P3, b: P3, r: number): void { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V.length(); Q.setFromUnitVectors(UPV, V.clone().normalize().multiplyScalar(-1)); m.matrix.compose(new Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(r, L, r)); m.matrixWorldNeedsUpdate = true; }

  showContacts = false;
  /** Sikisma: temas noktalari ve kuvvet yonleri. */
  private contacts(s: Snap, now: number): void {
    const id = this.showContacts && s.diag ? s.diag.id + s.diag.contacts.length : ''; if (id !== this.diagId) {
      this.diagId = id; for (const a of [this.arrows, this.gauge]) { a.traverse(o => { if (o instanceof Mesh && o.geometry !== this.bar.geometry) { o.geometry.dispose(); if (o.material !== this.barMat) (o.material as Material).dispose(); } }); a.clear(); }
      const ink = (color: number, opacity = 1): MeshBasicMaterial => new MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity, toneMapped: false });
      if (s.diag && id) for (const c of s.diag.contacts) {
        const L = 26 + 24 * c.f, mt = ink(c.f > 0.75 ? 0xff3a24 : 0xffa51f), a = new Group(), sh = new Mesh(new CylinderGeometry(1.1, 1.1, L - 9, 10), mt), hd = new Mesh(new ConeGeometry(3.2, 9, 16), mt), ring = new Mesh(new SphereGeometry(2, 16, 12), mt); sh.position.y = -(L - 9) / 2 - 9; hd.position.y = -4.5; for (const q of [sh, hd, ring]) { q.renderOrder = 20; a.add(q); } a.position.set(...c.p); a.quaternion.setFromUnitVectors(UPV, new Vector3(...c.n).normalize()); this.arrows.add(a);
      }
      // Gecis agzi (mavi daire ve eksen) ile cubugun gercek yeri (kirmizi daire ve eksen): kaciklik dogrudan gorunur
      const G = id ? s.diag?.geo : null, add = (m: Mesh, x: number, y: number, z: number, ax: 'x' | 'z'): void => { m.position.set(x, y, z); if (ax === 'x') m.rotation.z = Math.PI / 2; else m.rotation.y = Math.PI / 2; m.renderOrder = 19; this.gauge.add(m); };
      if (G) for (const [r, y, z, c] of [[G.r, 0, 0, 0x4fd0ff], [G.rb, G.y, G.z, 0xff3a24]] as const) { add(new Mesh(new TorusGeometry(r, 0.45, 8, 72), ink(c)), G.x, AX.y + y, AX.z + z, 'z'); add(new Mesh(new CylinderGeometry(0.3, 0.3, 230, 6), ink(c, 0.8)), G.x - 45, AX.y + y, AX.z + z, 'x'); }
      const W = id ? s.diag?.twin : null; if (W) for (const [y, z] of W.at) { const m = new Mesh(this.bar.geometry, this.barMat); m.position.set(W.x, AX.y + y, AX.z + z); m.scale.set(750, W.r, W.r); this.gauge.add(m); }
    }
    if (this.arrows.children.length) { const k = 1 + Math.sin(now / 170) * 0.09; for (const a of this.arrows.children) a.scale.setScalar(k); }
  }
}

/** Uc yarikli pens agzi: delik capi cubuga gore. */
const collet = (r: number, hexa: boolean): BufferGeometry => {
  const P: number[] = [], I: number[] = [], n = 96, R = 23.5, L = 46, rim = (a: number): number => { if (!hexa) return r; const q = ((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6; return r / Math.cos(((q + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6); };
  const slit = (a: number): boolean => { const q = a % ((2 * Math.PI) / 3); return q < 0.045 || q > (2 * Math.PI) / 3 - 0.045; };
  for (let i = 0; i < n; i++) { const a0 = (i / n) * 2 * Math.PI, a1 = ((i + 1) / n) * 2 * Math.PI; if (slit((a0 + a1) / 2)) continue; const b = P.length / 3; for (const a of [a0, a1]) { const c = Math.cos(a), s = Math.sin(a), q = rim(a); P.push(0, c * (q + 0.8), s * (q + 0.8), 0, c * R, s * R, -0.8, c * q, s * q, -L, c * q, s * q); } const f = (x: number, y: number, z: number, w: number): void => { I.push(x, y, z, x, z, w); }; f(b, b + 1, b + 5, b + 4); f(b + 2, b, b + 4, b + 6); f(b + 3, b + 2, b + 6, b + 7); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const u = g.toNonIndexed(); u.computeVertexNormals(); return u;
};
