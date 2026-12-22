// Gelistirme goruntuleyicisi: node scripts/shot.ts <cikti.jpg> "px,py,pz,tx,ty,tz;..." [js] [WxH]
// Tek sayfa yuklemesinde birden fazla kamera; cikti 2 sutunlu tek goruntu.
import { chromium } from '@playwright/test';
const [out, cams = '', js, size = '960x640'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
const seen = new Set<string>();
p.on('console', m => { const t = m.text().slice(0, 600); if ((m.type() === 'error' || m.type() === 'warning') && !seen.has(t)) { seen.add(t); console.log(m.type(), t); } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(process.env.URL ?? 'http://127.0.0.1:5173/');
await p.waitForFunction(() => document.body.dataset.hazir || document.body.dataset.hata, undefined, { timeout: 40000 });
if (js) console.log(await p.evaluate(js));
const imgs: string[] = [];
for (const c of cams ? cams.split(';') : ['']) {
  if (c) await p.evaluate(s => { const n = s.split(',').map(Number); (window as any).apex.stage.go({ p: n.slice(0, 3), t: n.slice(3) }, 0); }, c);
  await p.waitForTimeout(Number(process.env.WAIT ?? 250));
  imgs.push((await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'));
}
console.log(await p.evaluate(() => { const s = (window as any).apex.stage, i = s.renderer.info.render; return `${s.gpu.slice(0, 40)} | ${s.tier} | cagri ${i.calls} | ucgen ${i.triangles}`; }));
const col = imgs.length > 1 ? 2 : 1, q = await b.newPage({ viewport: { width: w * col, height: h * Math.ceil(imgs.length / col) } });
await q.setContent(`<body style="margin:0;font-size:0">${imgs.map(i => `<img width=${w} height=${h} src="data:image/jpeg;base64,${i}">`).join('')}</body>`);
await q.waitForTimeout(150);
await q.screenshot({ path: out, type: 'jpeg', quality: 86 });
await b.close();
