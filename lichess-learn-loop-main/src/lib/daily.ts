import type { Puzzle } from "./puzzles";
import { dueIds, type Schedule } from "./review";

export type Diary = { goal: number; days: Record<string, string[]> };
export function dateId(now: number, offset = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}

export function loadDiary(profile: string): Diary {
  try {
    const data = JSON.parse(
      localStorage.getItem("mestre:diario:" + profile) || "null",
    );
    if (
      [3, 5, 10].includes(data?.goal) &&
      data.days &&
      typeof data.days === "object"
    )
      return data;
  } catch {
    /* Empty or inaccessible storage. */
  }
  return { goal: 5, days: {} };
}

export function updateDiary(
  profile: string,
  change: { goal: number } | { id: string },
  now = Date.now(),
) {
  const diary = loadDiary(profile);
  const today = dateId(now);
  if ("goal" in change) diary.goal = change.goal;
  else
    diary.days[today] = [...new Set([...(diary.days[today] ?? []), change.id])];
  // Retain counts for past days without storing every position indefinitely.
  for (const day of Object.keys(diary.days)) {
    if (day !== today && diary.days[day]?.length) diary.days[day] = ["done"];
  }
  localStorage.setItem("mestre:diario:" + profile, JSON.stringify(diary));
  return diary;
}

export function dailyPlan(
  puzzles: Puzzle[],
  reviews: Schedule,
  diary: Diary,
  now = Date.now(),
) {
  const today = new Set(diary.days[dateId(now)] ?? []);
  const available = puzzles.filter((p) => !today.has(p.id));
  const due = dueIds(
    available.map((p) => p.id),
    reviews,
    now,
  );
  const fresh = available.filter((p) => !reviews[p.id]);
  // Give priority to themes present in the most distinct games.
  const games = new Map<string, Set<string>>();
  for (const p of puzzles) {
    if (!games.has(p.theme)) games.set(p.theme, new Set());
    games.get(p.theme)!.add(p.gameId);
  }
  fresh.sort(
    (a, b) =>
      games.get(b.theme)!.size - games.get(a.theme)!.size ||
      a.difficulty - b.difficulty,
  );
  const queue = [...due, ...fresh.map((p) => p.id)];
  const target = Math.min(diary.goal, today.size + queue.length);
  const remaining = Math.max(0, target - today.size);
  let streak = 0;
  const start = today.size ? 0 : -1;
  while (diary.days[dateId(now, start - streak)]?.length) streak++;
  const week = Array.from({ length: 7 }, (_, i) => ({
    date: new Date(new Date(now).setDate(new Date(now).getDate() + i - 6)),
    active: Boolean(diary.days[dateId(now, i - 6)]?.length),
  }));
  return {
    queue,
    target,
    done: today.size,
    remaining,
    streak,
    week,
    focus: puzzles.find((p) => p.id === queue[0])?.theme,
    revisions: Math.min(remaining, due.length),
    pending: due.length,
  };
}
