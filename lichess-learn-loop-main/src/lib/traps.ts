import { bareName, type LichessGame } from "./lichess";
import type { Side } from "./openings";

export const traps = [
  [
    "Abertura do Peão do Rei",
    "f3 e5 g4",
    "Qh4#",
    "A diagonal de h4 a e1 ficou aberta. A dama dá mate porque o rei está cercado pelas próprias peças.",
  ],
  [
    "Ataque ao ponto f7",
    "e4 e5 Bc4 Nc6 Qh5 Nf6",
    "Qxf7#",
    "O cavalo ataca a dama, mas deixa f7 sem defesa suficiente. O bispo de c4 protege a dama em f7.",
  ],
  [
    "Armadilha de Légal",
    "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1",
    "Bxf7+ Ke7 Nd5#",
    "O bispo atrai o rei para e7. O cavalo de c3 salta para d5 e dá mate com o apoio das outras peças leves.",
  ],
  [
    "Defesa Caro-Kann",
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6",
    "Nd6#",
    "O peão de e7 está cravado pela dama em e2. O cavalo dá xeque em d6 e as próprias peças pretas bloqueiam a fuga do rei.",
  ],
  [
    "Gambito de Budapeste",
    "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4",
    "Nd3#",
    "A captura do bispo permite o salto do cavalo de e5. A dama em e7 crava o peão de e2 e impede a captura em d3.",
  ],
  [
    "Gambito Englund",
    "d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2",
    "Bxc3 Qxc3 Qc1#",
    "A troca em c3 desvia a dama branca. Na continuação mostrada, a dama preta invade c1 e o rei fica sem saída.",
  ],
  [
    "Defesa Damiano",
    "e4 e5 Nf3 f6 Nxe5 fxe5",
    "Qh5+ g6 Qxe5+ Qe7 Qxh8",
    "O avanço do peão f abriu a diagonal para o xeque em h5. Nesta resposta com g6, a dama recupera o peão e ganha a torre de h8.",
  ],
  [
    "Armadilha de Blackburne",
    "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2",
    "Nf3#",
    "A dama de e4 prende o bispo de e2 à defesa do rei. O cavalo chega a f3 com mate.",
  ],
].map(([name = "", setup = "", solution = "", note = ""], id) => {
  const prefix = setup.split(" ");
  const moves = [...prefix, ...solution.split(" ")];
  const side: Side = prefix.length % 2 ? "black" : "white";
  return {
    name,
    setup,
    note,
    start: prefix.length,
    side,
    line: {
      id,
      eco: "Desafio " + (id + 1),
      family: name,
      variant: name,
      moves,
      pgn: moves.map((m, i) => (i % 2 ? m : i / 2 + 1 + ". " + m)).join(" "),
    },
  };
});

export function countTrap(
  t: (typeof traps)[number],
  games: LichessGame[],
  username: string,
) {
  return games.filter(
    (g) =>
      g.variant === "standard" &&
      g.players[t.side].user?.name.toLowerCase() === bareName(username) &&
      (g.moves === t.setup || g.moves?.startsWith(t.setup + " ")),
  ).length;
}
