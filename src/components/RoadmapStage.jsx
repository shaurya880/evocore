import React from "react";
import Badge from "./Badge";
import Button from "./Button";
import Icon from "./Icon";
import ProgressBar from "./ProgressBar";

const BADGES = {
  done: ["mint", "Completed"],
  current: ["accent", "In progress"],
  upcoming: ["neutral", "Upcoming"],
  locked: ["neutral", "Locked"],
};

/** One stage of the roadmap timeline: the original card, now expandable to its objectives and skills. */
export default function RoadmapStage({ stage, index, expanded, onToggle, onComplete, pendingSkill, justDone }) {
  const [tone, label] = BADGES[stage.status];
  const panelId = `stage-${stage.id}`;
  const nodeIcon = stage.status === "done" ? "check" : stage.status === "current" ? "play" : "lock";

  return (
    <li className={`timeline-item is-${stage.status}`}>
      <span className="timeline-node" aria-hidden="true"><Icon name={nodeIcon} size={16} strokeWidth={2.4} /></span>
      <div className="timeline-card">
        <h3 className="timeline-head">
          <button type="button" className="timeline-toggle" aria-expanded={expanded} aria-controls={panelId} onClick={onToggle}>
            <span className="timeline-title">{index + 1}. {stage.title}</span>
            <Badge tone={tone}>{label}</Badge>
            <Icon name="down" size={18} className="timeline-chevron" />
          </button>
        </h3>

        <ul className="skill-chips">
          {stage.skills.map((skill) => (
            <li key={skill.id} className={`skill is-${skill.state}${skill.required ? "" : " is-optional"}`}>
              {skill.completed && <Icon name="check" size={12} strokeWidth={2.6} />}{skill.name}
            </li>
          ))}
        </ul>

        <div className="timeline-progress">
          <ProgressBar value={stage.percent} size="sm" tone={stage.status === "done" ? "mint" : "accent"} label={`${stage.title} progress`} />
          <b>{stage.percent}%</b>
        </div>

        <div className={`stage-details${expanded ? " is-open" : ""}`}>
          <div className="stage-details-inner" id={panelId} inert={!expanded}>
            <div className="stage-body">
              {stage.locked && <p className="stage-lock"><Icon name="lock" size={14} /> {stage.unlockHint}</p>}

              <div className="stage-objectives">
                <small>Learning objectives</small>
                <ul>{stage.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
              </div>

              <ul className="skill-rows">
                {stage.skills.map((skill) => {
                  const pending = pendingSkill === skill.id;
                  return (
                    <li key={skill.id} className={`skill-row is-${skill.state}${justDone === skill.id ? " is-popping" : ""}`}>
                      <span className="skill-row-icon"><Icon name={skill.completed ? "check" : skill.icon} size={16} strokeWidth={skill.completed ? 2.6 : 1.8} /></span>
                      <span className="skill-row-text">
                        <b>{skill.name}{!skill.required && <em>Optional</em>}</b>
                        <small>{skill.description}</small>
                      </span>
                      <span className="skill-row-xp">+{skill.xp} XP</span>
                      {skill.completed
                        ? <span className="skill-row-done"><Icon name="done" size={14} /> Done</span>
                        : <Button variant="ghost" size="sm" icon={stage.locked ? "lock" : "check"} disabled={stage.locked || Boolean(pendingSkill)} aria-busy={pending} aria-label={`Mark ${skill.name} complete`} onClick={() => onComplete(skill)}>{pending ? "Saving…" : "Mark complete"}</Button>}
                      {(skill.notes || skill.quest || skill.challenge) && (
                        <details className="skill-extra">
                          <summary>Notes, quest &amp; challenge</summary>
                          {skill.notes && <p className="skill-notes">{skill.notes}</p>}
                          {skill.quest && <div><small>Quest</small><b>{skill.quest.title}</b><p>{skill.quest.description}</p></div>}
                          {skill.challenge && <div><small>Challenge</small><b>{skill.challenge.title}</b><p>{skill.challenge.prompt}</p>{skill.challenge.hint && <p className="skill-hint">Hint: {skill.challenge.hint}</p>}</div>}
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>

              {stage.status !== "done" && <p className="stage-bonus">Finish the {stage.requiredCount === stage.totalCount ? "" : "required "}skills to complete this stage and earn +{stage.xpBonus} XP.</p>}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
