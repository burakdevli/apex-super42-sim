// Uygulama baglami: butun bolumler ayni sahneyi, benzetimi ve bildirim alanini paylasir.
import { Raycaster, Vector2, Vector3 } from 'three';
import type { Lab } from '../assembly-engine/lab.ts';
import type { SimClient } from '../cnc-core/client.ts';
import type { Sound } from '../scene/audio.ts';
import type { Labels } from '../scene/labels.ts';
import type { MachineView } from '../scene/machine-view.ts';
import type { Part, PartStore } from '../scene/parts.ts';
import type { Stage, View } from '../scene/stage.ts';
import { h } from './dom.ts';

export type Sec = 1 | 2 | 3;
export const VIEWS: Record<string, { t: string; v: View; x?: boolean }> = {
  genel: { t: 'Genel', v: { p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] } }, ic: { t: 'İç bölge', v: { p: [0.35, 1.5, 1.25], t: [0, 1.12, 0.25] }, x: true }, takim: { t: 'Takım ucu', v: { p: [0.1, 1.24, 0.66], t: [-0.14, 1.15, 0.34] }, x: true },
  pano: { t: 'Pano', v: { p: [0.43, 1.42, 2.1], t: [0.43, 1.33, 1.06] } }, besleyici: { t: 'Besleyici', v: { p: [-1.5, 1.7, 3.6], t: [-2.1, 0.95, 0.3] } }, arka: { t: 'Arka', v: { p: [-2.6, 2.3, -4.6], t: [-0.2, 1.0, -0.2] } },
};
export class App {
  sec: Sec = 1; readonly bar = h('div', { id: 'bildirim', role: 'status', 'aria-live': 'polite' }); private anchors: { el: HTMLElement; p: () => Vector3 | null }[] = []; readonly layer = h('div', { id: 'capa', 'aria-hidden': 'true' });
  readonly rc = new Raycaster(); run = true;
  readonly stage: Stage; readonly store: PartStore; readonly labels: Labels; readonly view: MachineView; readonly sim: SimClient; readonly sound: Sound; readonly lab: Lab;
  constructor(o: { stage: Stage; store: PartStore; labels: Labels; view: MachineView; sim: SimClient; sound: Sound; lab: Lab }) { this.stage = o.stage; this.store = o.store; this.labels = o.labels; this.view = o.view; this.sim = o.sim; this.sound = o.sound; this.lab = o.lab; }
  toast(t: string, kind: 'bilgi' | 'uyari' | 'tamam' = 'bilgi'): void { const e = h('div', { class: `ti ${kind}` }, t); this.bar.appendChild(e); while (this.bar.children.length > 3) this.bar.firstChild!.remove(); setTimeout(() => e.remove(), 2600 + t.length * 45); }
  go(k: keyof typeof VIEWS): void { const v = VIEWS[k]; this.stage.go(v.v); }
  /** Parcalara yaklasir; bakis yonu korunur. */
  focus(ids: string[], zoom = 1): void {
    const L = ids.map(i => this.store.byId.get(i)!).filter(Boolean); if (!L.length) return; const b = this.store.bounds(L), c = b.getCenter(new Vector3()).multiplyScalar(0.001), r = b.getSize(new Vector3()).length() * 0.0005, d = this.stage.camera.position.clone().sub(this.stage.controls.target).normalize();
    const f = L[0].def.dir; if (f && Math.abs(d.dot(new Vector3(...f))) < 0.15) d.addScaledVector(new Vector3(...f), 0.5).normalize(); if (d.y < 0.12) { d.y = 0.25; d.normalize(); } const p = c.clone().addScaledVector(d, Math.max(0.3, r * 3.6) / zoom); this.stage.go({ p: [p.x, Math.max(0.12, p.y), p.z], t: [c.x, c.y, c.z] });
  }
  pick(x: number, y: number, only?: (p: Part) => boolean): { part: Part; point: Vector3 } | null { const r = this.stage.renderer.domElement.getBoundingClientRect(); this.rc.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.stage.camera); return this.store.pick(this.rc.ray, this.lab.cut ? this.lab.clip : undefined, only); }
  anchor(el: HTMLElement, p: () => Vector3 | null): () => void { const a = { el, p }; this.anchors.push(a); this.layer.appendChild(el); this.stage.dirty(); return () => { el.remove(); this.anchors.splice(this.anchors.indexOf(a), 1); }; }
  private pv = new Vector3(); private pw = new Vector3();
  rcv(p: [number, number, number]): Vector3 { return this.pw.set(...p); }
  /** Parcanin ekrandaki yatay konumu (piksel). */
  screenX(p: Part): number { const r = this.stage.renderer.domElement.getBoundingClientRect(); this.pv.setFromMatrixPosition(p.world).multiplyScalar(0.001).project(this.stage.camera); return r.left + (this.pv.x * 0.5 + 0.5) * r.width; }
  /** Sahne noktalarina bagli etiketleri yerlestirir. */
  place(): void { const c = this.stage.renderer.domElement, w = c.clientWidth, hh = c.clientHeight; for (const a of this.anchors) { const p = a.p(); if (!p) { a.el.hidden = true; continue; } this.pv.copy(p).multiplyScalar(0.001).project(this.stage.camera); const vis = this.pv.z < 1 && Math.abs(this.pv.x) < 1.02 && Math.abs(this.pv.y) < 1.02; a.el.hidden = !vis; if (vis) a.el.style.transform = `translate(${((this.pv.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-this.pv.y * 0.5 + 0.5) * hh).toFixed(1)}px)`; } }
}
export const FLAT = new Vector3();
export const SRC_T: Record<string, string> = { FOTO: 'Fotoğraftan', FOY: 'Teknik şartnameden', YAZISMA: 'Yazışmadan', RESIM: 'Teknik resimden', URETICI: 'Üretici verisinden', VARSAYIM: 'Varsayım' };
export const MAT_T: Record<string, string> = { beyaz: 'Elektrostatik boyalı çelik sac', gri: 'Boyalı dökme demir', siyah: 'Siyah pütürlü boyalı sac', siyahduz: 'Siyah plastik', dokum: 'Sfero döküm GGG40', celik: 'Çelik C45', taslanmis: 'Sertleştirilmiş, taşlanmış çelik', krom: 'Krom kaplı çelik', paslanmaz: 'Paslanmaz sac 304', aluminyum: 'Eloksallı alüminyum', pirinc: 'Pirinç CW614N', bakir: 'Bakır', oksit: 'Siyah oksit çelik 12.9', cinko: 'Çinko kaplı çelik', plastik: 'ABS / PA6 plastik', kaucuk: 'NBR kauçuk', kirmizi: 'Kırmızı plastik', turuncu: 'Turuncu plastik', sari: 'Sarı boyalı', yesil: 'PVC bant', mavi: 'Mavi boyalı', lacivert: 'HDPE plastik', cam: 'Lamine cam / polikarbonat', seffaf: 'Şeffaf plastik', karbur: 'TiN kaplı karbür', pcb: 'Elektronik kart', krem: 'Krem boyalı sac', aggri: 'Açık gri boyalı sac', sivi: 'Bor yağı', yagsari: 'Kızak yağı', led: 'LED aydınlatma' };
