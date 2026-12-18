import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { dailyPlan, loadDiary, updateDiary } from "@/lib/daily";
import { loadPuzzles, type Puzzle } from "@/lib/puzzles";
import { loadReviews, type Schedule } from "@/lib/review";

export function useDaily(
  profile: string,
  puzzles: Puzzle[],
  reviews: Schedule,
) {
  const [diary, setDiary] = useState(() => loadDiary(profile));
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => {
      setDiary(loadDiary(profile));
      setNow(Date.now());
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [profile]);
  const plan = dailyPlan(puzzles, reviews, diary, now);
  const update = (change: { goal: number } | { id: string }) => {
    const time = Date.now();
    setDiary(updateDiary(profile, change, time));
    setNow(time);
  };
  return { plan, goal: diary.goal, update };
}

export function Daily({
  profile,
  username,
}: {
  profile: string;
  username: string;
}) {
  const puzzles = loadPuzzles(profile);
  const { plan, goal, update } = useDaily(
    profile,
    puzzles,
    loadReviews(profile),
  );
  const complete = plan.target > 0 && !plan.remaining;
  const label = complete
    ? "Meta cumprida"
    : plan.target
      ? "Treino de hoje"
      : "Prepare seu treino";
  return (
    <section
      className="mt-6 rounded-2xl border border-primary/30 bg-card p-5 sm:p-7"
      aria-label="Treino diário"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-bold">{label}</h2>
        <label className="text-sm text-muted-foreground">
          Meta diária
          <select
            className="ml-2 rounded-md border border-border bg-background px-2 py-2 text-foreground"
            value={goal}
            onChange={(e) => update({ goal: Number(e.target.value) })}
          >
            {[3, 5, 10].map((n) => (
              <option key={n} value={n}>
                {n} posições
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-5 grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <div>
          {plan.target > 0 ? (
            <>
              <div className="flex items-baseline gap-2">
                <strong className="text-3xl text-primary">
                  {Math.min(plan.done, plan.target)}
                </strong>{" "}
                de {plan.target} {plan.target === 1 ? "posição" : "posições"}
              </div>
              <div
                role="progressbar"
                aria-label="Treino de hoje"
                aria-valuenow={Math.min(plan.done, plan.target)}
                aria-valuemin={0}
                aria-valuemax={plan.target}
                className="my-3 h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full bg-primary"
                  style={{
                    width: Math.min(100, (100 * plan.done) / plan.target) + "%",
                  }}
                />
              </div>
              <p className="text-sm">
                {complete
                  ? "Você terminou o treino de hoje."
                  : `Para concluir: ${plan.revisions} ${plan.revisions === 1 ? "revisão" : "revisões"} e ${plan.remaining - plan.revisions} ${plan.remaining - plan.revisions === 1 ? "posição nova" : "posições novas"}.`}
              </p>
              {!complete && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Próximo tema · {plan.focus}
                </p>
              )}
              {plan.done > plan.target && (
                <p className="text-sm text-primary">
                  Posições extras: {plan.done - plan.target}
                </p>
              )}
              {plan.target < goal && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Meta ajustada às posições disponíveis hoje.
                </p>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">
              {puzzles.length
                ? "Revisões em dia. Analise outra partida para encontrar novas posições."
                : "Analise uma partida abaixo ou gere exercícios com os erros das suas partidas recentes."}
            </p>
          )}
          <Link
            to="/puzzles/$username"
            params={{ username }}
            className="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground"
          >
            {complete
              ? "Treino livre"
              : !plan.target
                ? "Abrir gerador de exercícios"
                : plan.done
                  ? "Continuar treino"
                  : "Começar treino"}
          </Link>
        </div>
        <div className="rounded-xl bg-background/60 p-4">
          <p className="font-semibold">
            {plan.streak
              ? plan.streak +
                (plan.streak === 1 ? " dia de treino" : " dias seguidos")
              : "Sua semana"}
          </p>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
            {plan.week.map(({ date, active }, i) => (
              <div
                key={i}
                aria-label={
                  date.toLocaleDateString("pt-BR") +
                  (active ? " com treino" : " sem treino")
                }
              >
                <span className="text-muted-foreground">
                  {date
                    .toLocaleDateString("pt-BR", { weekday: "short" })
                    .slice(0, 3)}
                </span>
                <div
                  className={`mx-auto mt-1 flex size-6 sm:size-7 items-center justify-center rounded-full ${active ? "bg-primary font-bold text-primary-foreground" : "bg-muted"} ${i === 6 ? "ring-1 ring-primary" : ""}`}
                >
                  {active ? "✓" : date.getDate()}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Resolva uma posição por dia para manter a sequência. Progresso salvo
            neste navegador.
          </p>
        </div>
      </div>
    </section>
  );
}
