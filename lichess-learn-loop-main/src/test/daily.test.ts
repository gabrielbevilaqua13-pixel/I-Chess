import { it, expect } from "vitest";
import { dailyPlan, updateDiary, loadDiary } from "../lib/daily";
import type { Puzzle } from "../lib/puzzles";
const now = new Date(2026, 11, 18, 23, 59).getTime();
const ps = ["A", "B", "B", "C"].map(
  (theme, i) =>
    ({ id: String(i), theme, gameId: String(i), difficulty: i }) as Puzzle,
);
it("prioriza revisão, repetição entre partidas e exclui revisão futura", () => {
  const r = dailyPlan(
    ps,
    { "3": { stage: 2, due: now }, "2": { stage: 1, due: now + 1 } },
    loadDiary("a"),
    now,
  );
  expect(r.queue).toEqual(["3", "1", "0"]);
  expect([r.revisions, r.target]).toEqual([1, 3]);
});
it("conta uma única vez e separa perfis e dias locais", () => {
  updateDiary("b", { id: "1" }, now);
  const d = updateDiary("b", { id: "1" }, now);
  expect(dailyPlan(ps, {}, d, now).done).toBe(1);
  expect(dailyPlan(ps, {}, loadDiary("c"), now).done).toBe(0);
  const tomorrow = now + 120000;
  expect(dailyPlan(ps, {}, d, tomorrow).done).toBe(0);
  expect(dailyPlan(ps, {}, d, tomorrow).streak).toBe(1);
  const after = updateDiary("b", { id: "2" }, tomorrow);
  expect(dailyPlan(ps, {}, after, tomorrow).streak).toBe(2);
  expect(dailyPlan(ps, {}, after, now + 4 * 86400000).streak).toBe(0);
});
it("limita a meta, permite treino extra e trata a lista vazia", () => {
  const diary = updateDiary("d", { goal: 3 }, now);
  expect(dailyPlan([], {}, diary, now).target).toBe(0);
  expect(dailyPlan(ps, {}, diary, now).target).toBe(3);
  for (const p of ps) updateDiary("d", { id: p.id }, now);
  expect(dailyPlan(ps, {}, loadDiary("d"), now).remaining).toBe(0);
});
