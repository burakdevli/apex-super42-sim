import './ui-hud/base.css';
import { loadAssets } from './scene/assets.ts';
import { PartStore } from './scene/parts.ts';
import { Stage } from './scene/stage.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;

const boot = async (): Promise<void> => {
  const stage = new Stage($<HTMLCanvasElement>('#gl'), $('#view'));
  const a = await loadAssets('./assets/machine.apx', f => { $('#yuk i').style.transform = `scaleX(${f})`; });
  const store = new PartStore(a);
  stage.root.add(store.root);
  stage.ticks.push(() => { const c = store.update(stage.camera, stage.renderer.domElement.clientHeight); if (store.shadowDirty) { store.shadowDirty = false; stage.renderer.shadowMap.needsUpdate = true; } return c; });
  stage.go({ p: [2.9, 2.0, 5.2], t: [-0.35, 0.95, 0] }, 0);
  Object.assign(window, { apex: { stage, store } });
  document.body.dataset.hazir = '1';
};
boot().catch((e: unknown) => { document.body.dataset.hata = '1'; $('#yuk p').textContent = `Sahne açılamadı: ${e instanceof Error ? e.message : String(e)}`; console.error(e); });
