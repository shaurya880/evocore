import React, { useEffect, useRef, useState } from "react";
import Avatar from "../components/Avatar";
import Button from "../components/Button";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import { useTheme } from "../context/ThemeContext";
import { universities, studyYears } from "../data/projectData";

function loadPreferences() {
  try {
    return { reminders: true, leaderboard: true, compact: false, ...JSON.parse(localStorage.getItem("evocore-preferences") || "{}") };
  } catch {
    return { reminders: true, leaderboard: true, compact: false };
  }
}

function Settings({ user, setUser }) {
  const [saved, setSaved] = useState(false);
  const [preferences, setPreferences] = useState(loadPreferences);
  const { theme, toggleTheme } = useTheme();
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function updatePreference(key) {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
    setSaved(false);
  }

  function save(event) {
    event?.preventDefault?.();
    try {
      localStorage.setItem("evocore-profile", JSON.stringify({ name: user.name, email: user.email, university: user.university, year: user.year }));
      localStorage.setItem("evocore-preferences", JSON.stringify(preferences));
    } catch {
      // The profile still updates in app state if browser storage is unavailable.
    }
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 2200);
  }

  const setField = (key) => (event) => setUser((current) => ({ ...current, [key]: event.target.value }));

  const preferenceRows = [
    ["reminders", "Daily quest reminders", "Get a gentle nudge when you haven’t started today’s quest."],
    ["leaderboard", "University leaderboard", "Show your campus ranking on the home dashboard."],
    ["compact", "Compact notifications", "Keep alerts brief and focused."],
  ];

  return (
    <div className="page-panel">
      <PageHeader title="Settings" description="Keep your profile and learning preferences up to date." />
      <div className="settings-grid">
        <form className="settings-card" onSubmit={save}>
          <div className="settings-card-head"><h2>Profile</h2><p>This is the information EVOCORE uses to make your experience feel more personal.</p></div>
          <div className="profile-summary">
            <Avatar name={user.name || "Student"} size={52} />
            <div><b>{user.name || "Student"}</b><small>{user.email || "No email added yet"}</small></div>
          </div>
          <label className="form-field"><span>Display name</span><input value={user.name} onChange={setField("name")} autoComplete="name" /></label>
          <label className="form-field"><span>College email</span><input type="email" value={user.email} onChange={setField("email")} autoComplete="email" /></label>
          <div className="form-row">
            <label className="form-field"><span>University</span>
              <select value={user.university} onChange={setField("university")}>
                <option value="">Select university</option>
                {universities.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="form-field"><span>Year</span>
              <select value={user.year} onChange={setField("year")}>
                <option value="">Select year</option>
                {studyYears.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <Button type="submit" icon={saved ? "check" : "save"}>{saved ? "Saved" : "Save changes"}</Button>
        </form>

        <div className="settings-stack">
          <section className="settings-card" aria-labelledby="appearance-title">
            <div className="settings-card-head"><h2 id="appearance-title">Appearance</h2><p>Choose how EVOCORE looks. Your choice is remembered on this device.</p></div>
            <div className="theme-options" role="group" aria-label="Theme">
              {[["light", "Light", "sun"], ["dark", "Dark", "moon"]].map(([value, label, icon]) => (
                <button type="button" key={value} className={`theme-option${theme === value ? " active" : ""}`} aria-pressed={theme === value} onClick={() => theme !== value && toggleTheme()}>
                  <span className={`theme-preview preview-${value}`} aria-hidden="true"><i /><i /><i /></span>
                  <span><Icon name={icon} size={14} /> {label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-card-head"><h2>Learning preferences</h2><p>Choose how the learning workspace behaves.</p></div>
            {preferenceRows.map(([key, title, description]) => (
              <div className="setting-row" key={key}>
                <div><b>{title}</b><span>{description}</span></div>
                <button type="button" className={`toggle ${preferences[key] ? "on" : ""}`} role="switch" aria-checked={preferences[key]} aria-label={`${title}: ${preferences[key] ? "on" : "off"}`} onClick={() => updatePreference(key)}><i /></button>
              </div>
            ))}
            <Button variant="ghost" onClick={save}>Save preferences</Button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Settings;
