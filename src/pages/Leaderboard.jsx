import React, { useEffect, useState } from "react";
import { getLeaderboard } from "../services/api";
import useProgress from "../hooks/useProgress";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { formatXp } from "../utils/format";

const scopes = [["Universities", "universities"], ["Students", "students"]];

function Leaderboard({ compact = false }) {
  const [scope, setScope] = useState("universities");
  const [board, setBoard] = useState({ status: "loading", items: [], error: null });
  const [attempt, setAttempt] = useState(0);
  const { xp, ready } = useProgress(); // refetch when the student's own XP changes so ranks stay current

  useEffect(() => {
    const controller = new AbortController();
    setBoard((current) => ({ ...current, status: "loading", error: null }));
    getLeaderboard(scope, compact ? 5 : 10, controller.signal)
      .then((data) => setBoard({ status: "ready", items: data.items, error: null }))
      .catch((error) => { if (error.name !== "AbortError") setBoard({ status: "failed", items: [], error: error.message }); });
    return () => controller.abort();
  }, [scope, compact, attempt, ready ? xp : null]);

  const isStudents = scope === "students";
  const rows = board.items;
  const label = (row) => (isStudents && row.isYou ? "You" : row.name);
  const podium = compact || rows.length < 3 ? [] : rows.slice(0, 3);
  const rest = compact ? rows : rows.slice(podium.length);

  return (
    <section className={compact ? "panel leaderboard" : "page-panel leaderboard-page"}>
      <div className={compact ? "panel-head" : "page-head"}>
        <div>
          {compact ? <h2>Leaderboard</h2> : <h1>Leaderboard</h1>}
          <p>Students compete. Universities rise together.</p>
        </div>
        <div className="segmented" role="group" aria-label="Leaderboard view">
          {scopes.map(([name, value]) => <button type="button" key={value} className={scope === value ? "active" : ""} aria-pressed={scope === value} onClick={() => { setScope(value); setBoard((current) => ({ ...current, items: [] })); }}>{name}</button>)}
        </div>
      </div>

      {board.status === "failed" && <LoadError message={board.error} onRetry={() => setAttempt((n) => n + 1)} />}
      {board.status === "loading" && !rows.length && <EmptyState icon="trophy" title="Loading the leaderboard…" description="Fetching the latest rankings." />}

      {podium.length > 0 && (
        <div className="podium">
          {[podium[1], podium[0], podium[2]].map((row) => (
            <div className={`podium-step rank-${row.rank}${row.isYou ? " is-you" : ""}`} key={row.name}>
              <span className="podium-medal"><Icon name={row.rank === 1 ? "crown" : "medal"} size={row.rank === 1 ? 22 : 18} /></span>
              <b>{label(row)}</b>
              <small>{isStudents ? "Student" : "University"}</small>
              <strong>{formatXp(row.xp)}</strong>
              <div className="podium-block"><span>{row.rank}</span></div>
            </div>
          ))}
        </div>
      )}

      <ol className="leader-list" start={compact ? 1 : podium.length + 1} aria-busy={board.status === "loading"}>
        {rest.map((row) => (
          <li className={`leader-row${row.isYou ? " is-you" : ""}${row.rank <= 3 ? ` top-${row.rank}` : ""}`} key={`${row.rank}-${row.name}`}>
            <span className="leader-rank">{row.rank}</span>
            <div><b>{label(row)}</b><small>{isStudents ? "Student" : "University"}</small></div>
            {row.isYou && <Badge tone="accent">{isStudents ? "You" : "Your campus"}</Badge>}
            <strong>{formatXp(row.xp)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default Leaderboard;
