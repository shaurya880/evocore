import React from "react";
import Badge from "../components/Badge";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import ProgressBar from "../components/ProgressBar";
import ProgressRing from "../components/ProgressRing";
import EmptyState from "../components/EmptyState";
import useProgress from "../hooks/useProgress";

function Levels() {
  const { ready, loading, level, rank, levelProgress: info, xp, ranks } = useProgress();
  if (!ready) {
    return (
      <section className="page-panel levels-page">
        <PageHeader title="XP & Levels" description="Your progress is built from small actions, not just grades." />
        <EmptyState icon="zap" title={loading ? "Loading your progress…" : "Couldn't load your progress"} description={loading ? "Fetching your XP from the server." : "Use the retry button above once the server is reachable."} />
      </section>
    );
  }
  return (
    <section className="page-panel levels-page">
      <PageHeader title="XP & Levels" description="Your progress is built from small actions, not just grades." action={<Badge tone="accent" icon="zap">Level {level}</Badge>} />

      <div className="level-hero-card">
        <ProgressRing value={info.percent} size={116} stroke={9} label="Progress to next level"><b>{level}</b></ProgressRing>
        <div className="level-copy">
          <span>Current rank</span>
          <h2>{rank.title}</h2>
          <p>{xp.toLocaleString()} total XP · {info.into} / {info.span} XP to level {level + 1}</p>
          <ProgressBar value={info.percent} label="Level progress" />
          <small>{info.remaining.toLocaleString()} XP remaining</small>
        </div>
      </div>

      <h2 className="section-title">Rank milestones</h2>
      <div className="levels-grid">
        {ranks.map((rank) => {
          const unlocked = level >= rank.level;
          return (
            <article className={`level-milestone ${unlocked ? "unlocked" : "locked"}`} key={rank.level}>
              <span><Icon name={unlocked ? "check" : "lock"} size={16} strokeWidth={2.4} /></span>
              <div>
                <b>Level {rank.level}</b>
                <h3>{rank.title}</h3>
                <p>{rank.description}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default Levels;
