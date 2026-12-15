import React from "react";
import { Link } from "react-router-dom";
import Stats from "../components/Stats";
import QuestsPage from "./Quests";
import Leaderboard from "./Leaderboard";
import Avatar from "../components/Avatar";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Icon from "../components/Icon";
import Panel from "../components/Panel";
import ProgressBar from "../components/ProgressBar";
import ActivityChart from "../components/ActivityChart";
import { starterProjects } from "../data/projectData";
import { firstName, getGreeting } from "../utils/format";
import useProgress from "../hooks/useProgress";
import useActiveRoadmap from "../hooks/useRoadmaps";
import LoadError from "../components/LoadError";

const earnedIcons = { coding: "code", quiz: "puzzle", roadmap: "roadmap" };
const quickStats = [["Problems solved", "120"], ["Submissions", "85"], ["Quizzes", "45"], ["Accuracy", "78%"]];
const FLOW_SIZE = 6;

/** A window of the roadmap's skills (around the first unfinished one) for the dashboard progress strip. */
function flowWindow(roadmap) {
  const skills = roadmap.stages.flatMap((stage) => stage.skills);
  const next = skills.findIndex((skill) => !skill.completed);
  const anchor = next === -1 ? skills.length - 1 : next;
  const start = Math.max(0, Math.min(anchor - 2, skills.length - FLOW_SIZE));
  return skills.slice(start, start + FLOW_SIZE);
}

function projectStatus(progress) {
  if (progress >= 100) return ["Completed", "mint"];
  if (progress === 0) return ["Not started", "neutral"];
  return ["In progress", "accent"];
}

function Dashboard({ user, quests, startQuest, navigateTo }) {
  const { ready, level, rank, streak, weekly, xpThisWeek, recent, completed } = useProgress();
  const { roadmap, loading: roadmapLoading, error: roadmapError, retry: retryRoadmap } = useActiveRoadmap();
  const focusStage = roadmap ? roadmap.stages.find((stage) => stage.id === roadmap.currentStageId) ?? roadmap.stages[roadmap.stages.length - 1] : null;
  const nextQuest = quests.find((quest) => !completed.has(quest.id));
  const profileLine = [user.university, user.year, user.field === "Medical / Healthcare" ? user.medicalCourse : user.specialization].filter(Boolean);

  return (
    <div className="dashboard">
      <section className="welcome" aria-labelledby="welcome-title">
        <div className="welcome-main">
          <Avatar name={user.name || "Student"} size={64} />
          <div>
            <h1 id="welcome-title">{getGreeting()}, {firstName(user.name)}.</h1>
            <p>Keep learning, keep levelling up. {nextQuest ? `Your next quest is "${nextQuest.title}".` : "You have finished every quest today."}</p>
            <div className="welcome-chips">
              <Badge tone="accent" icon="zap">{ready ? `Level ${level} · ${rank.title}` : "Loading level…"}</Badge>
              <Badge tone="gold" icon="flame">{streak > 0 ? `${streak} day streak` : "No streak yet"}</Badge>
              {profileLine.map((item) => <Badge key={item} icon={item === user.university ? "campus" : "graduation"}>{item}</Badge>)}
            </div>
          </div>
        </div>
        <div className="quick-actions" aria-label="Quick actions">
          <Button icon="play" disabled={!nextQuest} onClick={() => nextQuest && startQuest(nextQuest)}>{nextQuest ? "Continue quest" : "All quests done"}</Button>
          <Button variant="ghost" icon="roadmap" onClick={() => navigateTo("Roadmaps")}>Open roadmap</Button>
          <Link className="btn ghost btn-md" to="/app/notes/new"><Icon name="notes" size={16} />New note</Link>
          <Button variant="ghost" icon="gift" onClick={() => navigateTo("Rewards")}>Browse rewards</Button>
        </div>
      </section>

      <Stats />

      <div className="dash-grid">
        <Panel className="span-7" title="Continue your roadmap" description={roadmap?.title ?? "Your learning path"} action={roadmap ? <Badge tone="accent">{roadmap.percent}% complete</Badge> : null}>
          {roadmapError && !roadmap && <LoadError message={roadmapError.message || "Couldn't load your roadmap."} onRetry={retryRoadmap} />}
          {roadmapLoading && <p className="muted">Loading your roadmap…</p>}
          {roadmap && focusStage && (
            <>
              <ProgressBar value={roadmap.percent} label="Roadmap progress" />
              <ol className="tech-flow">
                {flowWindow(roadmap).map((skill) => {
                  const status = skill.completed ? "done" : skill.state === "current" ? "active" : "locked";
                  return (
                    <li className={`tech is-${status}`} key={skill.id}>
                      <span className="tech-icon"><Icon name={status === "done" ? "check" : status === "locked" ? "lock" : skill.icon} size={18} /></span>
                      <b>{skill.name}</b>
                      <small>{status === "done" ? "Completed" : status === "active" ? "In progress" : "Locked"}</small>
                    </li>
                  );
                })}
              </ol>
              <div className="roadmap-focus">
                <div><small>{roadmap.completed ? "Finished" : "Up next"}</small><b>{focusStage.title}</b></div>
                <ul className="skill-chips">{focusStage.skills.map((skill) => <li key={skill.id} className={`skill is-${skill.state}`}>{skill.completed && <Icon name="check" size={12} strokeWidth={2.6} />}{skill.name}</li>)}</ul>
                <ProgressBar value={focusStage.percent} size="sm" label={`${focusStage.title} progress`} />
              </div>
            </>
          )}
          <Button variant="ghost" className="full" iconRight="next" onClick={() => navigateTo("Roadmaps")}>View roadmap</Button>
        </Panel>

        <Panel className="span-5" title="Learning activity" description="XP earned this week" action={<Badge tone="mint" icon="trend">{ready ? `${xpThisWeek.toLocaleString()} XP` : "—"}</Badge>}>
          <ActivityChart data={weekly} />
          <dl className="mini-stats">
            {quickStats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </Panel>

        <div className="span-7 grid-item"><QuestsPage quests={quests.slice(0, 4)} completed={completed} startQuest={startQuest} compact onQuizHub={() => navigateTo("Quests")} /></div>

        <div className="span-5 dash-stack">
          <Panel title="Recent projects" description="Pick up where you left off" action={<Button variant="ghost" size="sm" onClick={() => navigateTo("Projects")}>View all</Button>}>
            <ul className="project-mini-list">
              {starterProjects.map((project) => {
                const [label, tone] = projectStatus(project.progress);
                return (
                  <li key={project.id}>
                    <div><b>{project.title}</b><Badge tone={tone}>{label}</Badge></div>
                    <ProgressBar value={project.progress} size="sm" label={`${project.title} progress`} />
                    <small>{project.track} · {project.progress}% complete</small>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Recently earned" description="Achievements from your latest work">
            {recent.length ? (
              <div className="badges">
                {recent.map((event) => (
                  <div className="achievement" key={event.id}>
                    <span><Icon name={earnedIcons[event.kind] || "star"} size={18} /></span>
                    <b>{event.label}</b>
                    <em>+{event.xp.toLocaleString()} XP</em>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">{ready ? "Finish a quest to earn your first XP." : "Loading your achievements…"}</p>
            )}
          </Panel>
        </div>

        <div className="span-12 grid-item"><Leaderboard compact /></div>
      </div>
    </div>
  );
}

export default Dashboard;
