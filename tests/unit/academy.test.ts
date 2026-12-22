import { expect, test } from 'vitest';
import { LESSONS, MODULES } from '../../src/academy-tr/lessons.ts';
import { TASK_IDS, taskOf } from '../../src/academy-tr/tasks.ts';
import { CTL } from '../../src/spec/panel.ts';
import { JOBS } from '../../src/cnc-core/programs.ts';

test('dersler: kimlikler tekil, moduller dolu, gorev ve sinavlar gecerli', () => {
  expect(new Set(LESSONS.map(l => l.id)).size).toBe(LESSONS.length);
  for (const m of MODULES) expect(LESSONS.some(l => l.m === m.id), m.id).toBe(true);
  for (const l of LESSONS) {
    expect(MODULES.some(m => m.id === l.m), l.id).toBe(true); expect(l.html.length, l.id).toBeGreaterThan(800);
    for (const g of l.gorev ?? []) expect(taskOf(g), `${l.id}: ${g}`).not.toBeNull();
    for (const q of l.sinav ?? []) { expect(q.c[q.d], `${l.id}: ${q.s}`).toBeDefined(); expect(new Set(q.c).size).toBe(q.c.length); expect(q.n.length).toBeGreaterThan(10); }
  }
});
test('her gorev en az bir derste geciyor ve ipucu verdigi kontrol panoda var', () => {
  const used = new Set(LESSONS.flatMap(l => l.gorev ?? [])), all = [...TASK_IDS, ...JOBS.map(j => `is-${j.id}`)];
  expect(all.filter(id => !used.has(id))).toEqual([]);
  for (const id of all) for (const s of taskOf(id)!.steps) { if (s.hint) expect(CTL.has(s.hint), `${id}: ${s.hint}`).toBe(true); for (const t of s.tap?.split(',') ?? []) if (t !== 'sbkstart') expect(CTL.has(t), `${id}: ${t}`).toBe(true); }
});
