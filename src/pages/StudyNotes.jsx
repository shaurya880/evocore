import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Badge from "../components/Badge";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { generateStudyNotes, getStudyNotes } from "../services/api";
import { fetchRoadmap, fetchRoadmaps } from "../state/store";

function Section({ icon, title, children }) {
  return (
    <section className="study-section">
      <h3><span><Icon name={icon} size={16} /></span>{title}</h3>
      {children}
    </section>
  );
}

/** The generated notes, one clearly headed section per part. Everything is rendered as plain text. */
function NotesBody({ notes }) {
  return (
    <div className="study-notes-body">
      <Section icon="book" title="Definition"><p className="study-definition">{notes.definition}</p></Section>
      <Section icon="notes" title="Detailed Explanation">
        {notes.explanation.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </Section>
      <Section icon="puzzle" title="Key Concepts">
        <ul className="study-cards">
          {notes.keyConcepts.map((item) => <li key={item.term}><b>{item.term}</b><span>{item.description}</span></li>)}
        </ul>
      </Section>
      <Section icon="zap" title="Advantages">
        <ul className="study-list">{notes.advantages.map((item) => <li key={item}><Icon name="check" size={14} strokeWidth={2.6} />{item}</li>)}</ul>
      </Section>
      {notes.types.length > 0 && (
        <Section icon="layers" title="Types and Categories">
          <ul className="study-cards">
            {notes.types.map((item) => <li key={item.name}><b>{item.name}</b><span>{item.description}</span></li>)}
          </ul>
        </Section>
      )}
      {notes.codeExamples.length > 0 && (
        <Section icon="code" title="Code Examples">
          {notes.codeExamples.map((example) => (
            <figure className="study-code" key={example.title}>
              <figcaption><b>{example.title}</b>{example.language && <em>{example.language}</em>}</figcaption>
              <pre><code>{example.code}</code></pre>
              {example.explanation && <p>{example.explanation}</p>}
            </figure>
          ))}
        </Section>
      )}
    </div>
  );
}

/**
 * Study Notes: subjects and topics come straight from the existing roadmaps (read only), and Gemini writes the notes
 * for whichever topic is selected. Saved notes reopen instantly; "Regenerate" asks Gemini for a fresh version.
 */
export default function StudyNotes() {
  const dispatch = useDispatch();
  const { list, activeId, status, error, details, detailStatus, detailError } = useSelector((state) => state.roadmaps);
  const [open, setOpen] = useState({});
  const [selected, setSelected] = useState(null);       // { roadmapId, roadmap, stage, skillId, name }
  const [view, setView] = useState({ status: "idle" }); // idle | loading | empty | generating | ready | error
  const requestRef = useRef(0);
  const controllerRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => { dispatch(fetchRoadmaps()); }, [dispatch]);
  useEffect(() => () => controllerRef.current?.abort(), []);

  // Start with the student's active roadmap open so topics are visible straight away.
  const openedActive = useRef(false);
  useEffect(() => {
    if (!activeId || openedActive.current) return;
    openedActive.current = true;
    setOpen((previous) => ({ ...previous, [activeId]: true }));
    if (!details[activeId]) dispatch(fetchRoadmap(activeId));
  }, [activeId, details, dispatch]);

  const toggle = (id) => {
    setOpen((previous) => ({ ...previous, [id]: !previous[id] }));
    if (!details[id] && detailStatus[id] !== "loading") dispatch(fetchRoadmap(id));
  };

  const begin = () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    requestRef.current += 1;
    return { controller, ticket: requestRef.current };
  };

  const load = useCallback(async (topic) => {
    const { controller, ticket } = begin();
    setView({ status: "loading" });
    try {
      const data = await getStudyNotes(topic.skillId, controller.signal);
      if (ticket !== requestRef.current) return;
      setView(data.notes ? { status: "ready", notes: data.notes } : { status: "empty", available: data.available });
    } catch (failure) {
      if (failure.name === "AbortError" || ticket !== requestRef.current) return;
      setView({ status: "error", message: failure.message || "Couldn't load the notes for this topic.", retry: "load" });
    }
  }, []);

  const generate = useCallback(async (topic) => {
    const { controller, ticket } = begin();
    setView((previous) => ({ status: "generating", previous: previous.status === "ready" ? previous.notes : null }));
    try {
      const data = await generateStudyNotes(topic.skillId, controller.signal);
      if (ticket !== requestRef.current) return;
      setView({ status: "ready", notes: data.notes });
    } catch (failure) {
      if (failure.name === "AbortError" || ticket !== requestRef.current) return;
      setView({ status: "error", message: failure.message || "Couldn't generate notes. Please try again.", retry: "generate" });
    }
  }, []);

  const choose = (roadmap, stage, skill) => {
    if (selected?.skillId === skill.id) return;
    const topic = { roadmapId: roadmap.id, roadmap: roadmap.title, stage: stage.title, skillId: skill.id, name: skill.name };
    setSelected(topic);
    load(topic);
    if (window.innerWidth < 900) setTimeout(() => panelRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 80);
  };

  const busy = view.status === "generating";

  return (
    <div className="study-layout">
      <aside className="study-subjects" aria-label="Subjects and topics">
        <div className="study-subjects-head"><h2>Subjects</h2><small>{list.length}</small></div>
        {status === "failed" && <LoadError message={error?.message || "Couldn't load your subjects."} onRetry={() => dispatch(fetchRoadmaps())} />}
        {status !== "failed" && !list.length && <p className="study-muted">Loading your subjects…</p>}
        <ul className="subject-list">
          {list.map((roadmap) => {
            const isOpen = Boolean(open[roadmap.id]);
            const detail = details[roadmap.id];
            return (
              <li key={roadmap.id} className={`subject${isOpen ? " is-open" : ""}`}>
                <button type="button" className="subject-toggle" aria-expanded={isOpen} aria-controls={`subject-${roadmap.id}`} onClick={() => toggle(roadmap.id)}>
                  <span className="subject-icon"><Icon name={roadmap.icon || "roadmap"} size={17} /></span>
                  <span className="subject-name"><b>{roadmap.title}</b><small>{roadmap.skillCount} topics</small></span>
                  <Icon name="down" size={16} className="subject-chevron" />
                </button>
                {isOpen && (
                  <div className="subject-topics" id={`subject-${roadmap.id}`}>
                    {!detail && detailStatus[roadmap.id] === "failed" && <LoadError message={detailError[roadmap.id]?.message || "Couldn't load these topics."} onRetry={() => dispatch(fetchRoadmap(roadmap.id))} />}
                    {!detail && detailStatus[roadmap.id] !== "failed" && <p className="study-muted">Loading topics…</p>}
                    {detail?.stages.map((stage) => (
                      <div className="topic-group" key={stage.id}>
                        <small>{stage.title}</small>
                        <ul>
                          {stage.skills.map((skill) => {
                            const isSelected = selected?.skillId === skill.id;
                            return (
                              <li key={skill.id}>
                                <button type="button" className={`topic-btn${isSelected ? " is-selected" : ""}`} aria-current={isSelected ? "true" : undefined} onClick={() => choose(detail, stage, skill)}>
                                  <span>{skill.name}</span>
                                  {skill.completed && <Icon name="check" size={13} strokeWidth={2.6} className="topic-done" />}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="study-notes-panel" ref={panelRef} aria-live="polite" aria-busy={busy || view.status === "loading"}>
        {!selected ? (
          <EmptyState icon="notes" title="Pick a topic to study" description="Expand a subject on the left and select a topic. Gemini writes clear notes for it: definition, explanation, key concepts and more." />
        ) : (
          <>
            <header className="study-notes-head">
              <div>
                <small>{selected.roadmap} <Icon name="right" size={12} /> {selected.stage}</small>
                <h2>{selected.name}</h2>
                <div className="study-badges"><Badge tone="accent" icon="sparkles">AI Generated</Badge><Badge tone="neutral">Powered by Gemini</Badge></div>
              </div>
              {view.status === "ready" && <Button variant="ghost" size="sm" icon="retry" onClick={() => generate(selected)}>Regenerate</Button>}
            </header>

            {view.status === "loading" && <div className="study-skeleton" aria-label="Loading notes"><i /><i /><i /><i /></div>}

            {view.status === "empty" && (
              <div className="study-generate">
                <span className="study-generate-icon"><Icon name="sparkles" size={26} /></span>
                <h3>No notes for {selected.name} yet</h3>
                <p>Gemini will write a definition, a detailed explanation, key concepts, advantages and, where it helps, types and code examples.</p>
                <Button icon="sparkles" onClick={() => generate(selected)} disabled={view.available === false}>Generate Learning Notes using Gemini</Button>
                {view.available === false && <small className="study-muted">The notes generator isn't available right now.</small>}
              </div>
            )}

            {busy && (
              <>
                <div className="study-working" role="status"><Icon name="sparkles" size={16} /> Gemini is writing notes for {selected.name}. This can take up to a minute.</div>
                {view.previous ? <div className="is-stale"><NotesBody notes={view.previous} /></div> : <div className="study-skeleton" aria-hidden="true"><i /><i /><i /><i /></div>}
              </>
            )}

            {view.status === "error" && <LoadError message={view.message} onRetry={() => (view.retry === "generate" ? generate(selected) : load(selected))} />}

            {view.status === "ready" && <NotesBody notes={view.notes} />}
          </>
        )}
      </section>
    </div>
  );
}
