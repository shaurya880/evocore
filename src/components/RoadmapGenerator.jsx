import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Button from "./Button";
import Icon from "./Icon";
import Panel from "./Panel";
import TextField from "./TextField";
import { getRoadmapGeneratorOptions } from "../services/api";
import { generateRoadmap } from "../state/store";

const FALLBACK = { levels: ["beginner", "intermediate", "advanced"], suggestions: [], available: true };

/**
 * "Generate a roadmap" panel: the student picks a career and experience level and the server (Gemini) builds
 * stages, skills, notes, quests and challenges. The new roadmap is saved on the server like any other one.
 */
export default function RoadmapGenerator({ onGenerated }) {
  const dispatch = useDispatch();
  const [options, setOptions] = useState(FALLBACK);
  const [career, setCareer] = useState("");
  const [level, setLevel] = useState("beginner");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let live = true;
    getRoadmapGeneratorOptions().then((data) => { if (live) setOptions(data); }).catch(() => { /* the form still works */ });
    return () => { live = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy || career.trim().length < 2) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await dispatch(generateRoadmap({ career: career.trim(), level })).unwrap();
      onGenerated(result.roadmap.id);
      setMessage({ tone: "success", text: result.reused ? `You already had “${result.roadmap.title}”, so I opened it for you.` : `“${result.roadmap.title}” is ready.` });
      setCareer("");
    } catch (failure) {
      setMessage({ tone: "warn", text: failure?.message || "Couldn't generate that roadmap. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="roadmap-generator" title="Generate a custom roadmap" description="Pick a career and your level. Evo builds the stages, skills, notes, quests and challenges for you.">
      <form onSubmit={submit} className="generator-form">
        <TextField label="Career" value={career} onChange={(event) => setCareer(event.target.value)} maxLength={60} placeholder="e.g. Data Analyst" disabled={busy} required />
        <div className="generator-level">
          <span>Experience level</span>
          <div className="segmented" role="group" aria-label="Experience level">
            {options.levels.map((item) => (
              <button key={item} type="button" className={item === level ? "active" : ""} aria-pressed={item === level} onClick={() => setLevel(item)} disabled={busy}>{item[0].toUpperCase() + item.slice(1)}</button>
            ))}
          </div>
        </div>
        <Button type="submit" icon="sparkles" disabled={busy || career.trim().length < 2 || !options.available} aria-busy={busy}>{busy ? "Generating…" : "Generate roadmap"}</Button>
      </form>

      {options.suggestions.length > 0 && (
        <div className="generator-suggestions" aria-label="Suggested careers">
          {options.suggestions.map((name) => <button key={name} type="button" onClick={() => setCareer(name)} disabled={busy}>{name}</button>)}
        </div>
      )}
      {busy && <p className="generator-note">This can take a minute or two. Please keep this page open.</p>}
      {!options.available && <p className="generator-note">The roadmap generator isn't available right now.</p>}
      <div aria-live="polite">
        {message && <div className={`action-feedback is-${message.tone}`} role={message.tone === "warn" ? "alert" : "status"}><Icon name={message.tone === "warn" ? "shield" : "sparkles"} size={16} /><span>{message.text}</span></div>}
      </div>
    </Panel>
  );
}
