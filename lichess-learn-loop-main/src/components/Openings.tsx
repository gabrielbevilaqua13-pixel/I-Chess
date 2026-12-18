import { traps, countTrap } from "@/lib/traps";
import { useMemo, useState, useRef } from "react";
import { Chess, type Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import {
  book,
  options,
  priority,
  report,
  type Line,
  type Group,
  type Side,
} from "@/lib/openings";
import type { LichessGame } from "@/lib/lichess";

const action =
  "rounded-md border border-border px-3 py-2 text-sm hover:bg-accent";
const gold =
  "rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground";
const color = (side: Side) => (side === "white" ? "Brancas" : "Pretas");

export default function Openings({
  games,
  username,
}: {
  games: LichessGame[];
  username: string;
}) {
  const data = useMemo(() => report(games, username), [games, username]);
  const [filter, setFilter] = useState<Side | "all">("all");
  const [selected, select] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const groups = data.filter((g) => filter === "all" || g.side === filter);
  const suggested = priority(groups);
  const chosen = groups.find((g) => g.side + g.family === selected);
  const [more, setMore] = useState(false);
  const open = (g: Group) => {
    select(g.side + g.family);
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ block: "start" }),
    );
  };
  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-bold">Seu repertório</h2>
        <div className="flex gap-1 rounded-lg bg-background p-1">
          {(["all", "white", "black"] as const).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              className={filter === f ? gold : action}
              onClick={() => {
                setFilter(f);
                select("");
                setMore(false);
              }}
            >
              {f === "all" ? "Todas" : color(f)}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {data.reduce((n, g) => n + g.total, 0)} de {games.length} partidas
        recentes com abertura identificada pela sequência de lances.
      </p>
      {suggested ? (
        <div className="my-4 rounded-xl border border-primary/25 bg-primary/5 p-4">
          <p className="text-sm font-semibold text-primary">
            Sugestão de treino · {color(suggested.side)}
          </p>
          <h3 className="mt-1 text-2xl">{suggested.family}</h3>
          <p className="my-2 text-sm">
            Você perdeu {suggested.losses} de {suggested.total} partidas. Revise
            a linha mais frequente e confira na análise em que momento a
            vantagem mudou.
          </p>
          <button className={gold} onClick={() => open(suggested)}>
            Treinar abertura
          </button>
        </div>
      ) : (
        <p className="my-3 text-sm">
          {groups.length
            ? "Para sugerir uma revisão, buscamos mais derrotas que vitórias em pelo menos três partidas com a mesma cor."
            : "Nenhuma partida classificada neste filtro."}
        </p>
      )}
      <div className="divide-y divide-border">
        {groups.slice(0, more ? undefined : 4).map((g) => (
          <button
            key={g.side + g.family}
            onClick={() => open(g)}
            className="flex w-full items-center justify-between gap-2 py-3 text-left hover:bg-accent"
          >
            <span className="min-w-0 break-words">
              <strong>{g.family}</strong>
              <span className="mt-1 block text-xs text-muted-foreground">
                {color(g.side)} · {g.total}{" "}
                {g.total === 1 ? "partida" : "partidas"} · {g.wins}V {g.draws}E{" "}
                {g.losses}D
              </span>
            </span>
            <span className="shrink-0 text-right text-lg font-semibold text-primary">
              {Math.round((100 * g.wins) / g.total)}%{" "}
              <span className="block text-xs font-normal">vitórias ›</span>
            </span>
          </button>
        ))}
      </div>
      {groups.length > 4 && (
        <button className={action} onClick={() => setMore(!more)}>
          {more ? "Mostrar menos" : "Ver todas (" + groups.length + ")"}
        </button>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        V = vitórias · E = empates · D = derrotas. O resultado final, por si só,
        não indica em que fase ocorreu o erro.
      </p>
      <div ref={ref} className="scroll-mt-4">
        {chosen && (
          <Trainer key={selected} group={chosen} close={() => select("")} />
        )}
      </div>
      <Refutations games={games} username={username} />
      <p className="mt-4 text-xs text-muted-foreground">
        Referência ·{" "}
        <a
          className="underline"
          href="https://github.com/lichess-org/chess-openings"
          target="_blank"
          rel="noreferrer"
        >
          {book.length.toLocaleString("pt-BR")} linhas do Lichess (CC0)
        </a>
      </p>
    </section>
  );
}
const ideas: Record<string, string> = {
  "Defesa Siciliana":
    "O peão de c5 disputa d4. Se as brancas abrirem o centro com d4, observe a troca de um peão lateral por um central e a coluna c que pode se abrir para as pretas.",
  "Abertura Italiana":
    "O bispo branco em c4 aponta para f7. Antes de atacar, veja como cada lado desenvolve as peças e prepara o roque.",
  "Abertura Espanhola":
    "O bispo em b5 pressiona o cavalo que defende e5. Calcule a resposta das pretas antes de trocar o bispo e capturar o peão.",
  "Defesa Francesa":
    "Observe como as pretas desafiam o centro com d5. Se as brancas avançarem e5, procure a ruptura c5 contra a base da cadeia de peões.",
  "Defesa Caro-Kann":
    "O peão em c6 sustenta d5. Acompanhe o bispo de c8 e veja se ele pode sair antes de as pretas jogarem e6.",
  "Gambito da Dama Recusado":
    "As pretas reforçam d5 com e6. Observe como cada lado resolve a tensão entre c4 e d5 e abre espaço para o bispo de c8.",
  "Abertura Inglesa":
    "O peão de c4 controla d5. Veja quais peças reforçam essa pressão e quando vale a pena ocupar o centro com outro peão.",
  "Defesa Escandinava":
    "As pretas atacam e4 de imediato. Se a dama recapturar em d5, veja como as brancas podem desenvolver o cavalo com ganho de tempo.",
};
function Trainer({ group, close }: { group: Group; close: () => void }) {
  const lines = useMemo(() => options(group), [group]);
  const [index, setIndex] = useState(0);
  const line = lines[index]!;
  return (
    <div className="mt-5 border-t border-primary/40 pt-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-2xl">
          {group.family} · {color(group.side)}
        </h3>
        <button className={action} onClick={close}>
          Fechar
        </button>
      </div>
      {line ? (
        <>
          <label className="my-3 block text-sm">
            Variante
            <select
              className="mt-1 block w-full min-w-0 truncate rounded-md border border-border bg-background p-3"
              value={index}
              onChange={(e) => setIndex(Number(e.target.value))}
            >
              {lines.map((l, i) => (
                <option key={l.id} value={i}>
                  {l.eco} · {l.variant} ·{" "}
                  {group.lines.has(l)
                    ? group.lines.get(l) + "× no perfil"
                    : "Explorar"}{" "}
                  · {l.pgn}
                </option>
              ))}
            </select>
          </label>
          {ideas[group.family] && (
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              <strong className="text-primary">Ideia da abertura · </strong>
              {ideas[group.family]}
            </p>
          )}
          <Board
            key={line.id}
            side={group.side}
            line={line}
            next={
              lines.length > 1
                ? () => setIndex((index + 1) % lines.length)
                : undefined
            }
          />
        </>
      ) : (
        <p>Não há lances para treinar com essa cor nesta linha.</p>
      )}
    </div>
  );
}
function Refutations({
  games,
  username,
}: {
  games: LichessGame[];
  username: string;
}) {
  const sorted = useMemo(
    () =>
      traps
        .map((t) => ({ ...t, hits: countTrap(t, games, username) }))
        .sort((a, b) => b.hits - a.hits),
    [games, username],
  );
  const [index, choose] = useState(0);
  const t = sorted[index]!;
  return (
    <details className="mt-5 rounded-xl border border-primary/30 bg-background/60 p-3 sm:p-5">
      <summary className="cursor-pointer text-lg font-semibold text-primary">
        Linhas de refutação · {sorted.length}
      </summary>
      <p className="my-3 text-sm text-muted-foreground">
        Encontre a resposta ao último lance. Posições encontradas nas suas
        partidas aparecem primeiro. Cada exercício mostra uma continuação
        possível.
      </p>
      <label className="text-sm">
        Desafio
        <select
          className="mt-1 mb-3 block w-full truncate rounded-lg border border-border bg-card p-2"
          value={index}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {sorted.map((q, i) => (
            <option key={q.line.id} value={i}>
              {q.name} · {color(q.side)}
              {q.hits ? " · " + q.hits + "× no perfil" : ""}
            </option>
          ))}
        </select>
      </label>
      <Board
        key={t.line.id}
        side={t.side}
        line={t.line}
        initial={t.start}
        note={t.note}
        next={() => choose((index + 1) % sorted.length)}
      />
    </details>
  );
}
function Board({
  side,
  line,
  next,
  initial,
  note,
}: {
  initial?: number;
  note?: string;
  side: Side;
  line: Line;
  next: (() => void) | undefined;
}) {
  const start = initial ?? Number(side === "black");
  const [ply, setPly] = useState(start);
  const [origin, setOrigin] = useState<Square | null>(null);
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState(0);
  const [help, setHelp] = useState(false);
  const c = new Chess();
  for (const move of line.moves.slice(0, ply)) c.move(move);
  const target = line.moves[ply];
  const total = Math.ceil((line.moves.length - start) / 2);
  const done = target === undefined;
  function attempt(from: string, to: string) {
    if (!target) return false;
    const copy = new Chess(c.fen());
    let m;
    try {
      m = copy.move({ from, to, promotion: "q" });
    } catch {
      setMsg("Lance ilegal. Escolha outra casa.");
      return false;
    }
    setOrigin(null);
    if (m.san !== target) {
      setErrors((n) => n + 1);
      setMsg(m.san + " não faz parte desta variante. Tente novamente.");
      return false;
    }
    setMsg(
      "Correto! " +
        m.san +
        (line.moves[ply + 1] ? " · Resposta: " + line.moves[ply + 1] : ""),
    );
    setPly(Math.min(line.moves.length, ply + 2));
    return true;
  }
  const restart = () => {
    setPly(start);
    setOrigin(null);
    setMsg("");
    setShow(false);
    setErrors(0);
    setHelp(false);
  };
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0 overflow-hidden rounded-lg">
        <Chessboard
          id={note ? "refutation" : "opening"}
          position={c.fen()}
          boardOrientation={side}
          arePiecesDraggable={!done}
          onPieceDrop={attempt}
          onSquareClick={(sq) => {
            if (done) return;
            if (c.get(sq)?.color === c.turn())
              setOrigin(sq === origin ? null : sq);
            else if (origin) attempt(origin, sq);
          }}
          customSquareStyles={
            origin ? { [origin]: { backgroundColor: "#d5a43c" } } : {}
          }
          customLightSquareStyle={{ backgroundColor: "var(--board-light)" }}
          customDarkSquareStyle={{ backgroundColor: "var(--board-dark)" }}
          animationDuration={150}
        />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-primary">
          {line.eco} · {done ? total : Math.floor((ply - start) / 2)} de {total}{" "}
          {total === 1 ? "lance" : "lances"}
        </p>
        <h4 className="mt-2 text-xl">
          {done
            ? "Variante concluída"
            : side === "white"
              ? "Jogam as brancas"
              : "Jogam as pretas"}
        </h4>
        <p className="my-2 text-sm text-muted-foreground">
          {done
            ? errors +
              (errors === 1 ? " desvio · " : " desvios · ") +
              (help ? "Com consulta" : "Sem consulta")
            : "Toque na peça e no destino ou arraste. O adversário responde automaticamente."}
        </p>
        <p role="status" className="my-3 text-sm text-primary">
          {done && note && <span className="mb-2 block">{note}</span>}
          {msg ||
            (!done && start
              ? "Último lance: " + line.moves[start - 1] + "."
              : "")}
        </p>
        <div className="flex flex-wrap gap-2">
          {!done && (
            <button
              className={gold}
              onClick={() => {
                setHelp(true);
                setMsg("Lance da variante: " + target);
              }}
            >
              Dica
            </button>
          )}
          {done && next && (
            <button className={gold} onClick={next}>
              Próxima variante
            </button>
          )}
          <button className={action} onClick={restart}>
            Recomeçar
          </button>
          {!done && (
            <button
              className={action}
              onClick={() => {
                setShow(!show);
                setHelp(true);
              }}
            >
              {show ? "Ocultar linha" : "Ver linha"}
            </button>
          )}
        </div>
        <p className="mt-4 break-words text-sm leading-6">
          {show || done
            ? line.pgn
            : c
                .history()
                .map((m, i) => (i % 2 === 0 ? i / 2 + 1 + ". " : "") + m)
                .join(" ")}
        </p>
      </div>
    </div>
  );
}
