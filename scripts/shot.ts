// Gelistirme goruntuleyicisi: node scripts/shot.ts <cikti.png> [px,py,pz,tx,ty,tz] [js] [WxH]
import { chromium } from '@playwright/test';
const [out, cam, js, size = '1400x900'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 600)); });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(process.env.URL ?? 'http://localhost:5173/');
await p.waitForFunction(() => document.body.dataset.hazir || document.body.dataset.hata, undefined, { timeout: 60000 });
if (cam) await p.evaluate(c => { const n = c.split(',').map(Number); (window as any).apex.stage.go({ p: n.slice(0, 3), t: n.slice(3) }, 0); }, cam);
if (js) console.log(await p.evaluate(js));
await p.waitForTimeout(Number(process.env.WAIT ?? 900));
console.log(await p.evaluate(() => { const s = (window as any).apex.stage, i = s.renderer.info.render; return `${s.gpu} | tier ${s.tier} | cagri ${i.calls} | ucgen ${i.triangles}`; }));
await p.screenshot({ path: out });
await b.close();
