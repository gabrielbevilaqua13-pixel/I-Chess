import { useDaily } from "@/components/Daily";
import { dailyPlan, loadDiary } from "@/lib/daily";
import { useSession, playerStorageId } from "@/lib/session-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dueIds, loadReviews, recordReview } from "@/lib/review";
import { useEffect, useState, useRef } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { bareName, fetchGames } from "@/lib/lichess";
import { Engine } from "@/lib/engine";
import { analyzeGame } from "@/lib/analysis";
import { buildPuzzles, difficultyLabel, loadPuzzles, loadSolved, markSolved, savePuzzles, type Puzzle } from "@/lib/puzzles";

export const Route = createFileRoute("/puzzles/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `Puzzles de ${params.username} | Mestre Interior` },
      { name: "description", content: "Puzzles criados pelo Stockfish a partir das suas partidas, em dificuldade crescente." },
      { property: "og:title", content: `Puzzles de ${params.username} | Mestre Interior` },
      { property: "og:description", content: "Treine táticas com os erros das suas próprias partidas." },
    ],
  }),
  component: PuzzlesPage,
});

function PuzzlesPage() {
  const { username } = Route.useParams();
  const owner = useSession()?.user.id;
  if (!owner) return <main className="mx-auto max-w-lg p-8"><h1 className="text-2xl">Exercícios das suas partidas</h1><p className="my-4">Entre para criar exercícios e guardar seu progresso.</p><Link to="/login" className="text-primary">Entrar ou criar conta</Link></main>;
  return <PlayerPuzzles key={username} username={username} storageId={playerStorageId(owner, username)} />;
}

function startIndex(ps: Puzzle[], profile:string) {
  const id=dailyPlan(ps,loadReviews(profile),loadDiary(profile)).queue[0];
  return ps.findIndex(p=>p.id===id);
}

function PlayerPuzzles({ username, storageId }: { username: string; storageId: string }) {
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [solved, setSolved] = useState<string[]>([]);
  const [round,setRound]=useState(0);
  const [idx, setIdx] = useState(0);
  const [reviews, setReviews] = useState(() => loadReviews(storageId));
  const {plan,update}=useDaily(storageId,puzzles,reviews);
  const [failure, setFailure] = useState("");
  const [gen, setGen] = useState<string | null>(null);

  useEffect(() => {
    const ps = loadPuzzles(storageId);
    const s = loadSolved(storageId);
    setPuzzles(ps);
    setSolved(s);
    const first = startIndex(ps,storageId);
    setIdx(first < 0 ? 0 : first);
  }, [storageId]);

  const generate = async () => {
    setFailure("");
    setGen("Baixando partidas…");
    const engine = new Engine();
    try {
      const games = (await fetchGames(username, 8)).filter((g) => g.variant === "standard" && g.moves);
      for (let i = 0; i < games.length; i++) {
        const g = games[i]!;
        const color = g.players.white.user?.name.toLowerCase() === bareName(username) ? "w" : "b";
        const res = await analyzeGame(g.moves.split(" ").filter(Boolean), engine, 45_000, (d, t) =>
          setGen(`Partida ${i + 1}/${games.length} · posição ${d}/${t}`),
        );
        savePuzzles(storageId, buildPuzzles(res, color, g.id));
      }
      const ps = loadPuzzles(storageId);
      setPuzzles(ps);
      const first = startIndex(ps,storageId);
      if(!ps.length) setFailure("Nenhuma posição encontrada. Analise outra partida para treinar.");
      setIdx(first < 0 ? 0 : first);
    } catch {
      setFailure("Não foi possível gerar exercícios agora. Tente novamente.");
      return;
    } finally {
      setGen(null);
      engine.terminate();
    }
  };

  const p = puzzles[idx];
  const due = dueIds(puzzles.map(q => q.id), reviews);
  const nextId=plan.queue.find(id=>id!==p?.id);
  const next=puzzles.findIndex(q=>q.id===nextId);
  const upcoming = puzzles.map(q => reviews[q.id]?.due ?? Infinity).filter(d => d > Date.now()).sort((a,b) => a-b)[0];
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link to="/jogador/$username" params={{ username }} className="text-sm text-primary">← Voltar às partidas</Link>
      <h1 className="mt-4 text-4xl font-bold">Treino de hoje</h1>
      <p className="mt-2 text-muted-foreground">
        Comece pelas revisões vencidas. Depois, treine os temas mais frequentes nas suas partidas.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button onClick={generate} disabled={!!gen} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {gen ? "Gerando…" : "Gerar puzzles das últimas partidas"}
        </button>
        {gen && <span className="text-sm text-muted-foreground">{gen}</span>}
        {puzzles.length > 0 && (
          <span className="text-sm text-muted-foreground">{solved.filter((s) => puzzles.some((x) => x.id === s)).length}/{puzzles.length} resolvidos</span>
        )}
      </div>

      {failure && <p role="alert" className="mt-3 text-destructive">{failure}</p>}
      {p && <section className="mt-6 rounded-lg border border-border bg-card p-4" aria-live="polite">
        <h2 className="text-xl font-bold">{plan.remaining ? "Progresso" : "Meta cumprida"} · {Math.min(plan.done,plan.target)} de {plan.target} {plan.target===1?"posição":"posições"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Os acertos sem ajuda voltam em 1, 3, 7, 15 e 30 dias. Se você errar ou pedir uma dica, a posição volta amanhã. Progresso salvo neste navegador.</p>
        {due.length > 0 ? <button className="mt-2 text-primary underline" onClick={() => setIdx(puzzles.findIndex(q => q.id === due[0]))}>Revisar agora ({due.length})</button>
          : upcoming && Number.isFinite(upcoming) ? <p className="mt-2 text-primary">Próxima revisão em {new Date(upcoming).toLocaleDateString("pt-BR")}</p> : null}
      </section>}
      {!p ? (
        <p className="mt-10 text-muted-foreground">Nenhum puzzle ainda. Gere puzzles acima ou analise uma partida.</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_300px]">
          <Solver
            key={p.id+":"+round}
            puzzle={p}
            onSolved={(assisted) => { setReviews(recordReview(storageId, p.id, assisted)); markSolved(storageId, p.id); setSolved(loadSolved(storageId)); update({id:p.id}); }}
            onNext={() => {setRound(n=>n+1);setIdx((i) => next >= 0 ? next : (i + 1) % puzzles.length)}}
            finish={!plan.remaining}
            username={username}
            number={idx + 1}
          />
          <aside className="max-h-[560px] overflow-auto rounded-lg border border-border bg-card">
            {puzzles.map((q, i) => (
              <button key={q.id} onClick={() => setIdx(i)} className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-accent ${i === idx ? "bg-accent" : ""}`}>
                <span>#{i + 1} · {difficultyLabel(q.difficulty)}</span>
                <span className="text-xs text-muted-foreground">{due.includes(q.id) ? "Revisar" : solved.includes(q.id) ? "✓" : q.difficulty}</span>
              </button>
            ))}
          </aside>
        </div>
      )}
    </main>
  );
}

function Solver({ puzzle, onSolved, onNext, number, finish, username }: { finish:boolean; username:string; puzzle: Puzzle; onSolved: (assisted: boolean) => void; onNext: () => void; number: number }) {
  const assisted = useRef(false);
  const [chess] = useState(() => new Chess(puzzle.fen));
  const [fen, setFen] = useState(puzzle.fen);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"play" | "wrong" | "done">("play");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const orientation = new Chess(puzzle.fen).turn() === "w" ? "white" : "black";

  const onDrop = (from: string, to: string) => {
    if (status === "done" || chess.turn() !== orientation[0]) return false;
    const expected = puzzle.solution[step]!;
    let mv;
    try {
      // The board callback does not expose a promotion picker; use the
      // promotion piece encoded in the solution (including underpromotions).
      mv = chess.move({ from, to, promotion: expected[4] ?? "q" });
    } catch {
      return false;
    }
    const uci = from + to + (mv.promotion ?? "");
    if (uci !== expected) {
      assisted.current = true;
      chess.undo();
      setStatus("wrong");
      return false;
    }
    setFen(chess.fen());
    setStatus("play");
    const next = step + 1;
    if (next >= puzzle.solution.length || chess.isCheckmate()) {
      setStep(next);
      setStatus("done");
      onSolved(assisted.current);
      return true;
    }
    setTimeout(() => {
      const r = puzzle.solution[next]!;
      chess.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: r[4] ?? "q" });
      setFen(chess.fen());
      setStep(next + 1);
    }, 400);
    return true;
  };

  const hint = () => {
    const u = puzzle.solution[step];
    if (!u) return;
    assisted.current = true;
    alert(`Dica: mova a peça em ${u.slice(0, 2)}.`);
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl">Puzzle #{number} · <span className="text-primary">{difficultyLabel(puzzle.difficulty)}</span></h2>
        <span className="text-sm text-muted-foreground">{puzzle.theme}</span>
      </div>
      {mounted ? (
        <div className="overflow-hidden rounded-lg shadow-2xl ring-1 ring-border">
          <Chessboard
            position={fen}
            boardOrientation={orientation}
            onPieceDrop={onDrop}
            customLightSquareStyle={{ backgroundColor: "var(--board-light)" }}
            customDarkSquareStyle={{ backgroundColor: "var(--board-dark)" }}
            animationDuration={200}
          />
        </div>
      ) : <div className="aspect-square w-full rounded-lg bg-muted" />}
      <p className="mt-4 text-sm">
        {status === "play" && `Jogam as ${orientation === "white" ? "brancas" : "pretas"}. Encontre o melhor lance (na partida você jogou ${puzzle.playedSan}).`}
        {status === "wrong" && <span className="text-blunder">Não é esse. Tente de novo.</span>}
        {status === "done" && <span className="text-best">Resolvido! ✓</span>}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {status !== "done" && <button onClick={hint} className="rounded-md border border-border px-4 py-2 text-sm">Dica</button>}
        {status==="done" && finish && <Link className="rounded-md border border-primary px-3 py-2 text-sm text-primary" to="/jogador/$username" params={{username}}>Ver progresso</Link>}
        <button onClick={onNext} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{finish?"Treino livre":"Próximo →"}</button>
      </div>
    </div>
  );
}
