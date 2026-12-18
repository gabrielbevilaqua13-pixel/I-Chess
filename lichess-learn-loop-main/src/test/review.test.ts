import { describe, it, expect } from "vitest";
import { nextReview, dueIds, recordReview, loadReviews } from "../lib/review";

describe("Repetição espaçada", () => {
  const day = (n: number) => new Date(2026, 11, n).getTime();
  it("respeita o dia local, mantém a data em tentativas antecipadas e reinicia com ajuda", () => {
    const first = nextReview(undefined, false, day(1) + 60000);
    expect(first.due).toBe(day(2));
    expect(nextReview(first, false, day(1))).toEqual(first);
    const second = nextReview(first, false, day(2));
    expect(second.due).toBe(day(5));
    expect(nextReview(second, true, day(5))).toEqual({stage: 0, due: day(6)});
    expect(nextReview({stage: 5,due: day(1)}, false, day(1)).due).toBe(day(31));
  });
  it("prioriza vencidos sem incluir posições removidas ou inéditas", () => {
    const schedule = { a: {stage:1,due:day(2)}, b:{stage:1,due:day(1)} };
    expect(dueIds(["a","b","c"], schedule, day(2))).toEqual(["b","a"]);
    expect(dueIds(["a"], schedule, day(1))).toEqual([]);
  });
  it("separa os perfis", () => {
    recordReview("alice", "p", false);
    expect(loadReviews("alice")["p"]?.stage).toBe(1);
    expect(loadReviews("bob")).toEqual({});
  });
});
