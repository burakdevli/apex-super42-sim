import './ui-hud/base.css'; import './ui-hud/hud.css';
import { Lab } from './assembly-engine/lab.ts';
import { SimClient } from './cnc-core/client.ts';
import { loadAssets } from './scene/assets.ts';
import { Sound } from './scene/audio.ts';
import { Labels } from './scene/labels.ts';
import { MachineView } from './scene/machine-view.ts';
import { PartStore } from './scene/parts.ts';
import { Stage } from './scene/stage.ts';
import { App } from './ui-hud/app.ts';
import { Shell } from './ui-hud/shell.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;

const boot = async (): Promise<void> => {
  const stage = new Stage($<HTMLCanvasElement>('#gl'), $('#view')), sim = new SimClient(), sound = new Sound();
  const fonts = Promise.all(['500 12px "Barlow Condensed"', '600 12px "Barlow Condensed"', '400 12px Barlow', '500 12px Barlow', '600 12px Barlow', '400 12px "JetBrains Mono"', '600 12px "JetBrains Mono"'].map(f => document.fonts.load(f, 'ABCĞİŞ')));
  const a = await loadAssets('./assets/machine.apx', f => { $('#yuk i').style.transform = `scaleX(${f})`; }); await fonts;
  const store = new PartStore(a); stage.root.add(store.root);
  const labels = new Labels(store); stage.root.add(labels.group);
  const view = new MachineView(store, labels), lab = new Lab(store, a.man.groups); stage.root.add(view.group); view.onXray = m => { stage.sun.shadow.intensity = m === 'yok' ? 1 : m === 'kabin' ? 0.35 : 0; }; // saydam parcalar golge dusurmesin
  await sim.ready; const app = new App({ stage, store, labels, view, sim, sound, lab }), shell = new Shell(app);
  sim.on.snap.push(s => { if (view.apply(s)) stage.dirty(); shell.update(s); }); sim.on.stock.push(d => { view.setStock(d); stage.dirty(); }); sim.on.cut.push(c => view.onCut(c)); sim.on.part.push(p => { view.onPart(p); stage.dirty(); }); sim.on.screen.push(o => { labels.screen.ops = o; labels.screen.dirty = true; view.wake(); stage.dirty(); });
  let sh = 0;
  stage.ticks.push((dt, now) => {
    const sh0 = view.xray === 'yok' && (sim.s?.door ?? 0) < 0.02 && !lab.asm.off.size && !lab.explode && !lab.cut && !lab.iso; if (sh0 !== store.shut) { store.shut = sh0; store.lodDirty = true; }
    const cp = stage.camera.position; view.far = Math.hypot(cp.x - 0.4, cp.y - 1.4, cp.z - 1.06) > 2.4 && Math.hypot(cp.x + 1.35, cp.y - 1.0, cp.z - 0.6) > 1.8;
    if (app.run) sim.frame(dt); const b = view.tick(dt, now), l = lab.tick(dt), c = store.update(stage.camera, stage.renderer.domElement.clientHeight); labels.update(); app.place(); shell.frame(dt, now); if (sim.s) sound.update(sim.s, stage.camera);
    const ic = app.sec === 1 || view.xray !== 'yok' || (sim.s?.door ?? 0) > 0.02; /* kabin kapaliyken icerideki hareketin golgesi gorunmez */
    if (store.shadowDirty && now - sh > (l ? 140 : b ? (ic ? 260 : 2500) : 0)) { sh = now; store.shadowDirty = false; stage.renderer.shadowMap.needsUpdate = true; } return b || c || l;
  });
  // Cizim dursa da benzetim saati ilerler
  const beat = (): void => { if (app.run && stage.idle && !document.hidden) sim.frame(0.04); setTimeout(beat, 40); }; beat();
  view.screenOn = true; sim.frame(0.02); stage.go({ p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] }, 0); shell.start();
  Object.assign(window, { apex: { stage, store, labels, view, sim, sound, lab, app, shell } }); 
  // Golgelendiriciler acilis perdesi inmeden derlenir; ilk karede donma olmaz
  await stage.renderer.compileAsync(stage.scene, stage.camera); stage.dirty(3); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); document.body.dataset.hazir = '1';
};
boot().catch((e: unknown) => { document.body.dataset.hata = '1'; $('#yuk p').textContent = `Sahne açılamadı: ${e instanceof Error ? e.message : String(e)}`; console.error(e); });
