import { expect, type Page } from '@playwright/test';
/* eslint-disable @typescript-eslint/no-explicit-any */
export const errs = new WeakMap<Page, string[]>();
/** Sayfayi acar, konsol hatalarini toplar, sahne hazir olana kadar bekler. */
export const ac = async (p: Page, hash = ''): Promise<void> => {
  const L: string[] = []; errs.set(p, L); p.on('pageerror', e => L.push(e.message)); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL|shader/i.test(m.text()))) L.push(m.text().slice(0, 300)); });
  await p.goto(`./${hash}`); await p.waitForFunction(() => document.body.dataset.hazir || document.body.dataset.hata, undefined, { timeout: 45_000 }); expect(await p.evaluate(() => document.body.dataset.hata ?? null)).toBeNull();
  await p.waitForFunction(() => !!(window as any).apex.sim.s);
  await p.evaluate(() => { const c = (window as any).apex.shell.ctl, w = window as any; w.log = []; const f = c.onUse; c.onUse = (id: string) => { w.log.push(id); f(id); }; });
};
export const temiz = (p: Page): void => { expect(errs.get(p)).toEqual([]); };
export const snap = (p: Page): Promise<any> => p.evaluate(() => (window as any).apex.sim.s);
export const cmd = (p: Page, c: unknown): Promise<string | null> => p.evaluate(q => (window as any).apex.sim.cmd(q), c);
export const git = async (p: Page, v: string): Promise<void> => { await p.evaluate(k => { const a = (window as any).apex, V = a.app.go(k); return V; }, v); await p.waitForTimeout(1500); };
export const log = (p: Page): Promise<string[]> => p.evaluate(() => (window as any).log.splice(0));
