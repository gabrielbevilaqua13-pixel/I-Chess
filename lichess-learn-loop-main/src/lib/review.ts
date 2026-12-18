export type Review = { stage: number; due: number };
export type Schedule = Record<string, Review>;
const intervals = [1, 3, 7, 15, 30];

export function nextReview(previous: Review | undefined, assisted: boolean, now = Date.now()): Review {
  // Replaying a solved puzzle early must not push the next revision back.
  if (!assisted && previous && previous.due > now) return previous;
  const stage = assisted ? 0 : Math.min((previous?.stage ?? 0) + 1, intervals.length);
  const due = new Date(now);
  due.setDate(due.getDate() + intervals[Math.max(0, stage - 1)]!);
  due.setHours(0, 0, 0, 0);
  return { stage, due: due.getTime() };
}

export function dueIds(ids: string[], schedule: Schedule, now = Date.now()) {
  return ids.filter(id => schedule[id] && schedule[id]!.due <= now)
    .sort((a,b) => schedule[a]!.due - schedule[b]!.due);
}

export function loadReviews(user: string): Schedule {
  try { return JSON.parse(localStorage.getItem("mestre:reviews:" + user) || "{}") ?? {}; }
  catch { return {}; }
}

export function recordReview(user: string, id: string, assisted: boolean) {
  const reviews = loadReviews(user);
  reviews[id] = nextReview(reviews[id], assisted);
  localStorage.setItem("mestre:reviews:" + user, JSON.stringify(reviews));
  return reviews;
}
