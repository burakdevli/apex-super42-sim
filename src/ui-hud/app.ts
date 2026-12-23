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
  genel: { t: 'Genel', v: { p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] } }, ic: { t: 'İç bölge', v: { p: [0.35, 1.5, 1.25], t: [0, 1.12, 0.25] }, x: true }, takim: { t: 'Takım ucu', v: { p: [0.1, 1.24, 0.66], t: [-0.14, 1.15, 0.34] }, x: true }, kule2: { t: 'Kule 2', v: { p: [-0.02, 1.3, 0.2], t: [-0.115, 1.15, 0.335] }, x: true },
  klima: { t: 'Pano kliması', v: { p: [2.25, 1.95, -0.15], t: [1.16, 1.75, -0.7] } }, pano: { t: 'Pano', v: { p: [0.43, 1.42, 2.1], t: [0.43, 1.33, 1.06] } }, besleyici: { t: 'Besleyici', v: { p: [-1.5, 1.7, 3.6], t: [-2.1, 0.95, 0.3] } }, ray: { t: 'Zemin rayı', v: { p: [-4.4, 1.7, 3.1], t: [-2.5, 0.5, 0.1] } }, arka: { t: 'Arka', v: { p: [-2.6, 2.3, -4.6], t: [-0.2, 1.0, -0.2] } },
};
export class App {
  sec: Sec = 1; readonly bar = h('div', { id: 'bildirim', role: 'status', 'aria-live': 'polite' }); private anchors: Anchor[] = []; readonly layer = h('div', { id: 'capa', 'aria-hidden': 'true' });
  readonly rc = new Raycaster(); run = true;
  readonly stage: Stage; readonly store: PartStore; readonly labels: Labels; readonly view: MachineView; readonly sim: SimClient; readonly sound: Sound; readonly lab: Lab;
  constructor(o: { stage: Stage; store: PartStore; labels: Labels; view: MachineView; sim: SimClient; sound: Sound; lab: Lab }) { this.stage = o.stage; this.store = o.store; this.labels = o.labels; this.view = o.view; this.sim = o.sim; this.sound = o.sound; this.lab = o.lab; const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('class', 'kilavuz'); v.appendChild(this.lead); this.layer.appendChild(v); }
  toast(t: string, kind: 'bilgi' | 'uyari' | 'tamam' = 'bilgi'): void { const e = h('div', { class: `ti ${kind}` }, t); this.bar.appendChild(e); while (this.bar.children.length > 3) this.bar.firstChild!.remove(); setTimeout(() => e.remove(), 2600 + t.length * 45); }
  go(k: keyof typeof VIEWS): void { const v = VIEWS[k]; this.stage.go(v.v); }
  /** Parcalara yaklasir; bakis yonu korunur. */
  focus(ids: string[], zoom = 1): void {
    const L = ids.map(i => this.store.byId.get(i)!).filter(Boolean); if (!L.length) return; const b = this.store.bounds(L), c = b.getCenter(new Vector3()).multiplyScalar(0.001), r = b.getSize(new Vector3()).length() * 0.0005, d = this.stage.camera.position.clone().sub(this.stage.controls.target).normalize();
    const f = L[0].def.dir; if (f && Math.abs(d.dot(new Vector3(...f))) < 0.15) d.addScaledVector(new Vector3(...f), 0.5).normalize(); if (d.y < 0.12) { d.y = 0.25; d.normalize(); } const p = c.clone().addScaledVector(d, Math.max(0.3, r * 3.6) / zoom); this.stage.go({ p: [p.x, Math.max(0.12, p.y), p.z], t: [c.x, c.y, c.z] });
  }
  pick(x: number, y: number, only?: (p: Part) => boolean): { part: Part; point: Vector3 } | null { const r = this.stage.renderer.domElement.getBoundingClientRect(); this.rc.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.stage.camera); return this.store.pick(this.rc.ray, this.lab.cut ? this.lab.clip : undefined, only); }
  /** yan: etiketi goruntunun kenarindaki sutuna dizer ve noktaya cizgi ceker. Digerleri noktada durur, ust uste gelirse kayar. */
  anchor(el: HTMLElement, p: () => Vector3 | null, mode: Anchor['mode'] = 'nokta'): () => void { const a: Anchor = { el, p, mode, x: 0, y: 0, w: 0, h: 0, sol: null }; this.anchors.push(a); this.layer.appendChild(el); this.stage.dirty(); return () => { el.remove(); this.anchors.splice(this.anchors.indexOf(a), 1); this.stage.dirty(); }; }
  private lead = document.createElementNS('http://www.w3.org/2000/svg', 'path'); private leadOn = false;
  private pv = new Vector3(); private pw = new Vector3();
  rcv(p: [number, number, number]): Vector3 { return this.pw.set(...p); }
  /** Parcanin ekrandaki yatay konumu (piksel). */
  screenX(p: Part): number { const r = this.stage.renderer.domElement.getBoundingClientRect(); this.pv.setFromMatrixPosition(p.world).multiplyScalar(0.001).project(this.stage.camera); return r.left + (this.pv.x * 0.5 + 0.5) * r.width; }
  /** Sahne noktalarina bagli etiketleri yerlestirir. */
  place(): void {
    const c = this.stage.renderer.domElement, w = c.clientWidth, hh = c.clientHeight, near: Anchor[] = [], side: Anchor[] = [];
    for (const a of this.anchors) {
      const p = a.p(); if (!p) { a.el.hidden = true; continue; } this.pv.copy(p).multiplyScalar(0.001).project(this.stage.camera); const vis = this.pv.z < 1 && Math.abs(this.pv.x) < 1.02 && Math.abs(this.pv.y) < 1.02; a.el.hidden = !vis; if (!vis) continue;
      a.x = (this.pv.x * 0.5 + 0.5) * w; a.y = (-this.pv.y * 0.5 + 0.5) * hh; if (a.mode === 'uc') { a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; continue; }
      if (!a.w) { const e = a.el.firstElementChild as HTMLElement | null; a.w = (e ?? a.el).offsetWidth; a.h = (e ?? a.el).offsetHeight; } (a.mode === 'yan' ? side : near).push(a);
    }
    near.sort((a, b) => a.y - b.y); for (let i = 0; i < near.length; i++) { const a = near[i]; let y = a.y; for (let k = 0; k < i; k++) { const b = near[k]; if (Math.abs(a.x - b.x) < Math.max(a.w, b.w) + 6 && y < b.y + b.h + 4) y = b.y + b.h + 4; } a.y = y; a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
    let d = ''; const cx = side.length ? side.reduce((s, a) => s + a.x, 0) / side.length : 0;
    for (const a of side) if (a.sol === null || (a.sol ? a.x > cx + 40 : a.x < cx - 40)) a.sol = a.x < cx;
    for (const sol of [true, false]) {
      const L = side.filter(a => a.sol === sol).sort((a, b) => a.y - b.y), n = L.length; if (!n) continue; const gap = Math.max(L[0].h + 4, Math.min(L[0].h + 14, (hh - 24) / n)); let prev = -1e9; const Y = L.map(a => (prev = Math.max(prev + gap, a.y, 12 + L[0].h / 2))); let max = hh - 12 - L[0].h / 2; for (let i = n - 1; i >= 0; i--) { Y[i] = Math.min(Y[i], max); max = Y[i] - gap; }
      L.forEach((a, i) => { const x = sol ? 12 + a.w / 2 : w - 12 - a.w / 2, e = sol ? 12 + a.w : w - 12 - a.w, k = e + (sol ? 14 : -14); a.el.style.transform = `translate(${x.toFixed(1)}px, ${Y[i].toFixed(1)}px)`; d += `M${e.toFixed(0)} ${Y[i].toFixed(1)}H${k.toFixed(0)}L${a.x.toFixed(1)} ${a.y.toFixed(1)}m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`; });
    }
    if (d || this.leadOn) { this.leadOn = !!d; this.lead.setAttribute('d', d); }
  }
}
interface Anchor { el: HTMLElement; p: () => Vector3 | null; mode: 'nokta' | 'yan' | 'uc'; x: number; y: number; w: number; h: number; sol: boolean | null }
export const FLAT = new Vector3();
export const SRC_T: Record<string, string> = { FOTO: 'Fotoğraftan', FOY: 'Teknik şartnameden', YAZISMA: 'Yazışmadan', RESIM: 'Teknik resimden', URETICI: 'Üretici verisinden', VARSAYIM: 'Varsayım' };
export const MAT_T: Record<string, string> = { beyaz: 'Elektrostatik boyalı çelik sac', gri: 'Boyalı dökme demir', siyah: 'Siyah pütürlü boyalı sac', siyahduz: 'Siyah plastik', dokum: 'Dökme demir', celik: 'Çelik C45', taslanmis: 'Sertleştirilmiş, taşlanmış çelik', krom: 'Krom kaplı çelik', paslanmaz: 'Paslanmaz sac 304', aluminyum: 'Eloksallı alüminyum', pirinc: 'Pirinç CW614N', bakir: 'Bakır', oksit: 'Siyah oksit çelik 12.9', cinko: 'Çinko kaplı çelik', plastik: 'ABS / PA6 plastik', kaucuk: 'NBR kauçuk', kirmizi: 'Kırmızı plastik', turuncu: 'Turuncu plastik', sari: 'Sarı boyalı', yesil: 'PVC bant', mavi: 'Mavi boyalı', lacivert: 'HDPE plastik', cam: 'Lamine cam / polikarbonat', seffaf: 'Şeffaf plastik', karbur: 'TiN kaplı karbür', pcb: 'Elektronik kart', krem: 'Krem boyalı sac', aggri: 'Açık gri boyalı sac', sivi: 'Bor yağı', yagsari: 'Kızak yağı', led: 'LED aydınlatma' };
