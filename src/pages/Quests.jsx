import React, { useState } from "react";
import Badge from "../components/Badge";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import ProgressBar from "../components/ProgressBar";
import { parseProgress } from "../utils/format";

const questIcons = { js: "code", book: "book", code: "brain", video: "video", html: "layers" };
const filters = ["All", "Active", "Completed"];

function QuestCard({ quest, isComplete, startQuest, compact }) {
  const progress = parseProgress(quest.progress);
  const reward = quest.reward; // { xp, coins } from the API, null while loading
  const percent = isComplete ? 100 : progress.percent;
  return (
    <article className={`quest-card${isComplete ? " is-complete" : ""}`}>
      <span className="quest-icon"><Icon name={isComplete ? "done" : questIcons[quest.id] || "target"} size={20} /></span>
      <div className="quest-body">
        <div className="quest-title">
          <h3>{quest.title}</h3>
          {!compact && <Badge tone={isComplete ? "mint" : quest.type === "coding" ? "gold" : "accent"}>{isComplete ? "Completed" : quest.type === "coding" ? "Coding" : "Quiz"}</Badge>}
        </div>
        <p>{quest.subtitle}</p>
        <div className="quest-meta">
          <div className="quest-progress">
            <ProgressBar value={percent} size="sm" tone={isComplete ? "mint" : "accent"} label={`${quest.title} progress`} />
            <small>{isComplete ? "Done" : `${progress.done} / ${progress.total}`}</small>
          </div>
          <div className="reward-chips">
            <Badge tone="accent" icon="zap">+{reward ? reward.xp : "—"} XP</Badge>
            <Badge tone="gold" icon="coins">+{reward ? reward.coins : "—"}</Badge>
          </div>
        </div>
      </div>
      <Button variant={isComplete ? "done" : "primary"} size="sm" disabled={isComplete} onClick={() => startQuest(quest)} icon={isComplete ? "check" : undefined}>
        {isComplete ? "Completed" : quest.type === "quiz" ? "Start quiz" : "Start practice"}
      </Button>
    </article>
  );
}

function QuestsPage({ quests, completed = new Set(), startQuest, compact = false, onQuizHub }) {
  const [filter, setFilter] = useState("All");
  const visible = compact ? quests : quests.filter((quest) => {
    const done = completed.has(quest.id);
    return filter === "All" || (filter === "Completed" ? done : !done);
  });
  const doneCount = quests.filter((quest) => completed.has(quest.id)).length;

  return (
    <section className={compact ? "panel quest-panel" : "page-panel quests-page"}>
      <div className={compact ? "panel-head" : "page-head"}>
        <div>
          {compact ? <h2>Daily quests</h2> : <h1>Daily Quests</h1>}
          <p>{compact ? "Small wins that compound into real progress." : `${doneCount} of ${quests.length} quests completed. Small wins compound into real progress.`}</p>
        </div>
        <Button variant={compact ? "ghost" : "primary"} size={compact ? "sm" : "md"} icon={compact ? undefined : "brain"} onClick={onQuizHub}>{compact ? "View all" : "Open Quiz Hub"}</Button>
      </div>

      {!compact && (
        <div className="segmented" role="group" aria-label="Filter quests">
          {filters.map((item) => <button type="button" key={item} className={filter === item ? "active" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
      )}

      {visible.length ? (
        <div className="quest-list">
          {visible.map((quest) => <QuestCard key={quest.id} quest={quest} isComplete={completed.has(quest.id)} startQuest={startQuest} compact={compact} />)}
        </div>
      ) : (
        <EmptyState icon="search" title={quests.length ? "Nothing in this view" : "No matching quests"} description={quests.length ? "Switch the filter to see the rest of your quests." : "Clear the search box at the top to see every quest."} />
      )}
    </section>
  );
}

export default QuestsPage;
