import React from "react";
import StatCard from "./StatCard";
import ProgressRing from "./ProgressRing";
import useProgress from "../hooks/useProgress";

/** Dashboard stat cards. Every number comes from the XP API (see hooks/useProgress). */
function Stats() {
  const { ready, level, rank, levelProgress: info, xp, coins, xpThisWeek, questsCompleted, questsThisWeek } = useProgress();
  const dash = "—";
  return (
    <div className="stats" aria-busy={!ready}>
      <div className="stat-card stat-level">
        <ProgressRing value={info?.percent ?? 0} size={74} label="Progress to next level"><b>{ready ? level : dash}</b></ProgressRing>
        <div>
          <small>{ready ? `Level ${level} · ${rank.title}` : "Loading level…"}</small>
          <strong>{ready ? info.into : dash} <span>/ {ready ? info.span : dash} XP</span></strong>
          <em>{ready ? `${info.remaining} XP to level ${level + 1}` : "Fetching your progress"}</em>
        </div>
      </div>
      <StatCard icon="zap" label="Total XP" value={ready ? xp.toLocaleString() : dash} note={ready ? `+${xpThisWeek.toLocaleString()} this week` : undefined} />
      <StatCard icon="coins" label="Coin balance" value={ready ? coins.toLocaleString() : dash} note="Spend them in Rewards" tone="gold" />
      <StatCard icon="done" label="Quests completed" value={ready ? questsCompleted : dash} note={ready ? `+${questsThisWeek} this week` : undefined} tone="mint" />
    </div>
  );
}

export default Stats;
