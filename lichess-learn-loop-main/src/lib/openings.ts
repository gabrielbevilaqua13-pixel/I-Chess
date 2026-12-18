import raw from "../data/openings.tsv?raw";
import { bareName, type LichessGame } from "./lichess";

const names: Record<string, string> = {
  "Italian Game": "Abertura Italiana",
  "Sicilian Defense": "Defesa Siciliana",
  "French Defense": "Defesa Francesa",
  "Caro-Kann Defense": "Defesa Caro-Kann",
  "English Opening": "Abertura Inglesa",
  "Ruy Lopez": "Abertura Espanhola",
  "Queen's Pawn Game": "Abertura do Peão da Dama",
  "King's Pawn Game": "Abertura do Peão do Rei",
  "Queen's Gambit": "Gambito da Dama",
  "Queen's Gambit Declined": "Gambito da Dama Recusado",
  "Queen's Gambit Accepted": "Gambito da Dama Aceito",
  "Scandinavian Defense": "Defesa Escandinava",
  "King's Indian Defense": "Defesa Índia do Rei",
  "Slav Defense": "Defesa Eslava",
  "Scotch Game": "Abertura Escocesa",
  "London System": "Sistema Londres",
  "King's Gambit Accepted": "Gambito do Rei Aceito",
  "King's Gambit Declined": "Gambito do Rei Recusado",
  "Nimzo-Indian Defense": "Defesa Nimzoíndia",
  "Petrov's Defense": "Defesa Russa",
  "Pirc Defense": "Defesa Pirc",
  "Dutch Defense": "Defesa Holandesa",
};
export const book = raw
  .trim()
  .split("\n")
  .map((row, id) => {
    const [eco = "", name = "", pgn = ""] = row.split("\t");
    const [family = "", variant] = name.split(": ");
    return {
      id,
      eco,
      family: names[family] ?? family,
      variant: variant ?? "Posição inicial",
      moves: pgn.replace(/\d+\. /g, "").split(" "),
      pgn,
    };
  });
export type Line = (typeof book)[number];
const byMoves = new Map(book.map((l) => [l.moves.join(" "), l]));
const maxLength = Math.max(...book.map((l) => l.moves.length));
export function classify(moves: string) {
  const tokens = moves.trim().split(/\s+/).slice(0, maxLength);
  while (tokens.length) {
    const line = byMoves.get(tokens.join(" "));
    if (line) return line;
    tokens.pop();
  }
  return undefined;
}
export type Side = "white" | "black";
export type Group = {
  family: string;
  side: Side;
  wins: number;
  draws: number;
  losses: number;
  lines: Map<Line, number>;
  total: number;
};
export function report(games: LichessGame[], user: string) {
  const groups = new Map<string, Group>();
  const seen = new Set<string>();
  for (const g of games) {
    if (
      g.variant !== "standard" ||
      !g.moves ||
      ["aborted", "started", "created", "noStart"].includes(g.status) ||
      seen.has(g.id)
    )
      continue;
    const side = (["white", "black"] as const).find(
      (c) => g.players[c].user?.name.toLowerCase() === bareName(user),
    );
    const line = classify(g.moves);
    if (!side || !line) continue;
    seen.add(g.id);
    const key = side + line.family;
    const group: Group = groups.get(key) ?? {
      family: line.family,
      side,
      wins: 0,
      draws: 0,
      losses: 0,
      total: 0,
      lines: new Map(),
    };
    group.total++;
    if (!g.winner) group.draws++;
    else if (g.winner === side) group.wins++;
    else group.losses++;
    group.lines.set(line, (group.lines.get(line) ?? 0) + 1);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.total - a.total || b.losses - a.losses,
  );
}
export function priority(groups: Group[]) {
  return groups
    .filter((g) => g.total >= 3 && g.losses > g.wins)
    .sort(
      (a, b) => b.losses / b.total - a.losses / a.total || b.total - a.total,
    )[0];
}
export function options(group: Group) {
  const played = [...group.lines.keys()].sort(
    (a, b) => group.lines.get(b)! - group.lines.get(a)!,
  );
  const anchor = played[0]!;
  const rest = book.filter(
    (l) => !group.lines.has(l) && l.family === group.family,
  );
  const overlap = (l: Line) => {
    let n = 0;
    while (n < anchor.moves.length && l.moves[n] === anchor.moves[n]) n++;
    return n;
  };
  rest.sort(
    (a, b) => overlap(b) - overlap(a) || a.moves.length - b.moves.length,
  );
  return [...played, ...rest].filter(
    (l) => l.moves.length > Number(group.side === "black"),
  );
}
