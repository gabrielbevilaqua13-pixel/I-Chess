import { Chess } from "chess.js";
import { expect, it } from "vitest";
import { traps, countTrap } from "../lib/traps";
import type { LichessGame } from "../lib/lichess";

for (const trap of traps)
  it("valida " + trap.name, () => {
    const c = new Chess();
    trap.line.moves.forEach((san, i) => {
      if (i === trap.start) expect(c.turn()).toBe(trap.side[0]);
      expect(c.move(san).san).toBe(san);
    });
    if (trap.name === "Defesa Damiano") expect(c.get("h8")?.type).toBe("q");
    else expect(c.isCheckmate()).toBe(true);
  });
it("só identifica a posição quando o jogador pode refutar", () => {
  const g = {
    variant: "standard",
    players: {
      black: { user: { name: "teste" } },
      white: { user: { name: "outro" } },
    },
    moves: "f3 e5 g4 Qh4#",
  } as LichessGame;
  expect(countTrap(traps[0]!, [g], "Teste@chesscom")).toBe(1);
  expect(countTrap(traps[0]!, [g], "outro")).toBe(0);
});
