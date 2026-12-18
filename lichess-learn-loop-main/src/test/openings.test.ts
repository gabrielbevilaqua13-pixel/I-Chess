import { describe, it, expect } from "vitest";
import { book, report, priority, options, classify } from "../lib/openings";
import type { LichessGame } from "../lib/lichess";
function game(id: string, win = "white", side = "white") {
  return {
    id,
    moves: "e4 c5",
    status: "mate",
    variant: "standard",
    players: {
      white: { user: { name: side === "white" ? "Gabriel" : "other" } },
      black: { user: { name: side === "black" ? "Gabriel" : "other" } },
    },
    winner: win || undefined,
  } as LichessGame;
}
describe("Aberturas", () => {
  it("usa a sequência mais longa da biblioteca", () => {
    expect(book.length).toBe(3865);
    expect(classify("e4 e5 Nf3 Nc6 Bc4")?.family).toBe("Abertura Italiana");
    expect(classify("e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6")?.eco).toBe("B90");
  });
  it("separa as cores, empates e usuários do Chess.com", () => {
    const rows = report(
      [game("1"), game("2", ""), game("3", "black", "black")],
      "GABRIEL@chesscom",
    );
    expect(rows[0]).toMatchObject({
      side: "white",
      total: 2,
      wins: 1,
      draws: 1,
    });
    expect(rows[1]).toMatchObject({ side: "black", total: 1, wins: 1 });
    expect(options(rows[0]!)[0]?.pgn).toBe("1. e4 c5");
    expect(options(rows[0]!).length).toBeGreaterThan(1);
  });
  it("remove duplicatas, partidas abortadas e outras modalidades", () => {
    expect(
      report(
        [
          game("1"),
          game("1"),
          { ...game("2"), status: "aborted" },
          { ...game("3"), variant: "atomic" },
        ],
        "gabriel",
      )[0]?.total,
    ).toBe(1);
    expect(report([game("1")], "unknown")).toHaveLength(0);
  });
  it("só recomenda com amostra mínima e mais derrotas", () => {
    const games = [game("1", "black"), game("2", "black")];
    expect(priority(report(games, "gabriel"))).toBeUndefined();
    expect(priority(report([...games, game("3")], "gabriel"))?.family).toBe(
      "Defesa Siciliana",
    );
  });
});
