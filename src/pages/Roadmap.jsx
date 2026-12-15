import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import PageHeader from "../components/PageHeader";
import ProgressBar from "../components/ProgressBar";
import ProgressRing from "../components/ProgressRing";
import RoadmapGenerator from "../components/RoadmapGenerator";
import RoadmapStage from "../components/RoadmapStage";
import { completeSkill, enrollRoadmap, fetchRoadmap, fetchRoadmaps } from "../state/store";

const messageOf = (failure, fallback) => failure?.message || fallback;

/**
 * Roadmaps page. Every number on it (percentages, stage status, locks, the current stage) is calculated
 * by the API from the student's saved skill completions; this component only renders what it returns.
 */
function Roadmap() {
  const dispatch = useDispatch();
  const { list, activeId, status, error, details, detailStatus, detailError } = useSelector((state) => state.roadmaps);
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState({});
  const [pendingSkill, setPendingSkill] = useState(null);
  const [justDone, setJustDone] = useState(null);
  const [notice, setNotice] = useState(null);
  const popTimer = useRef(null);

  const currentId = selectedId ?? activeId;
  const roadmap = currentId ? details[currentId] ?? null : null;
  const detailFailed = currentId && detailStatus[currentId] === "failed" ? detailError[currentId] : null;

  useEffect(() => { dispatch(fetchRoadmaps()); }, [dispatch]);
  useEffect(() => { if (currentId) dispatch(fetchRoadmap(currentId)); }, [dispatch, currentId]);
  useEffect(() => () => clearTimeout(popTimer.current), []);

  // Open whichever stage is current, including when completing a stage moves "current" to the next one.
  const currentStageId = roadmap?.currentStageId ?? null;
  useEffect(() => {
    if (currentStageId) setOpen((previous) => ({ ...previous, [currentStageId]: true }));
  }, [currentStageId, roadmap?.id]);

  const retry = useCallback(() => {
    dispatch(fetchRoadmaps());
    if (currentId) dispatch(fetchRoadmap(currentId));
  }, [dispatch, currentId]);

  const choose = (id) => {
    if (id === currentId) return;
    setSelectedId(id);
    setNotice(null);
    dispatch(enrollRoadmap(id)); // the last roadmap you opened is the one the dashboard continues
  };

  const toggle = (stageId) => setOpen((previous) => ({ ...previous, [stageId]: !previous[stageId] }));

  const complete = async (skill) => {
    if (pendingSkill) return;
    setPendingSkill(skill.id);
    setNotice(null);
    try {
      const result = await dispatch(completeSkill(skill.id)).unwrap();
      if (!result.alreadyCompleted) {
        setJustDone(skill.id);
        clearTimeout(popTimer.current);
        popTimer.current = setTimeout(() => setJustDone(null), 900);
      }
      const earned = result.awards.map((award) => `${award.label} +${award.xp} XP`).join(" · ");
      const headline = result.roadmapCompleted ? "Roadmap complete! " : result.stageCompleted ? "Stage complete! " : "";
      setNotice({ tone: "success", text: result.alreadyCompleted ? `${skill.name} was already completed.` : `${headline}${earned}` });
    } catch (failure) {
      setNotice({ tone: "warn", text: messageOf(failure, "Couldn't save your progress. Please try again.") });
      dispatch(fetchRoadmap(currentId)); // resync in case the server and the page disagree
    } finally {
      setPendingSkill(null);
    }
  };

  if (!roadmap) {
    const failure = detailFailed || (status === "failed" ? error : null);
    return (
      <div className="page-panel roadmap-page">
        <PageHeader title="Roadmaps" description="Pick a learning path and track every skill." />
        {failure
          ? <LoadError message={messageOf(failure, "Couldn't load your roadmap.")} onRetry={retry} />
          : <EmptyState icon="roadmap" title="Loading your roadmap…" description="Fetching your saved progress." />}
      </div>
    );
  }

  const currentTitle = roadmap.currentStageTitle ?? (roadmap.completed ? "All stages done" : "—");

  return (
    <div className="page-panel roadmap-page">
      <PageHeader
        title={roadmap.title}
        description={roadmap.description}
        action={<ProgressRing value={roadmap.percent} size={64} label="Roadmap progress"><b>{roadmap.percent}%</b></ProgressRing>}
      />

      <RoadmapGenerator onGenerated={(id) => { setSelectedId(id); setNotice(null); }} />

      {list.length > 1 && (
        <div className="roadmap-picker segmented" role="group" aria-label="Choose a roadmap">
          {list.map((item) => (
            <button key={item.id} type="button" className={item.id === currentId ? "active" : ""} aria-pressed={item.id === currentId} onClick={() => choose(item.id)}>
              <span>{item.title}</span><small>{item.percent}%</small>
            </button>
          ))}
        </div>
      )}

      {(detailFailed || (status === "failed" && error)) && <LoadError message={messageOf(detailFailed || error, "Couldn't refresh your roadmap.")} onRetry={retry} />}
      <div aria-live="polite">
        {notice && <div className={`action-feedback is-${notice.tone}`} role={notice.tone === "warn" ? "alert" : "status"}><Icon name={notice.tone === "warn" ? "shield" : "sparkles"} size={16} /><span>{notice.text}</span></div>}
      </div>

      <div className="roadmap-summary">
        <div><small>Stages completed</small><strong>{roadmap.stagesCompleted} / {roadmap.stageCount}</strong></div>
        <div><small>Current stage</small><strong>{currentTitle}</strong></div>
        <div><small>Skills in progress</small><strong>{roadmap.skillsInProgress}</strong></div>
      </div>

      <ol className="timeline">
        {roadmap.stages.map((stage, index) => (
          <RoadmapStage
            key={stage.id}
            stage={stage}
            index={index}
            expanded={Boolean(open[stage.id])}
            onToggle={() => toggle(stage.id)}
            onComplete={complete}
            pendingSkill={pendingSkill}
            justDone={justDone}
          />
        ))}
      </ol>
    </div>
  );
}

export default Roadmap;
