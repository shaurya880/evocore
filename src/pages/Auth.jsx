import React, { useState } from "react";
import Logo from "../components/Logo";
import Icon from "../components/Icon";
import Button from "../components/Button";
import { BRAND } from "../data/brand";

function Auth({ mode, setMode, user, setUser, onContinue, onBack }) {
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email.trim());

    if (mode === "signup" && !user.name.trim()) {
      setError("Tell us your name first.");
      return;
    }

    if (!emailOk) {
      setError("Enter a valid college email.");
      return;
    }

    // Quick checks for instant feedback; the server enforces the same rules and has the final say.
    if (!user.password) {
      setError("Enter your password.");
      return;
    }

    if (mode === "signup" && user.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (mode === "signup" && (!/[A-Za-z]/.test(user.password) || !/[0-9]/.test(user.password))) {
      setError("Password must include at least one letter and one number.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      await onContinue(); // starts the server session; rejects with a readable message if the API is unreachable
    } catch (failure) {
      setError(failure?.message || "Couldn't sign you in. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  const benefits = [
    ["target", "Personalized quests", "Daily missions matched to your course and goals."],
    ["trophy", "Campus competition", "Climb the leaderboard with your university."],
    ["zap", "Skill-based progress", "Roadmaps that show exactly what to learn next."],
  ];

  return (
    <div className="auth-page-v2">
      <div className="auth-layout">
        <aside className="auth-intro">
          <Logo />
          <h1>{mode === "login" ? "Good to see you again." : `Let’s build your ${BRAND}.`}</h1>
          <p>
            {mode === "login"
              ? "Pick up where you left off. Your quests, streak and progress are waiting."
              : "Create your account and we’ll shape the experience around your student journey."}
          </p>
          <ul className="auth-benefits">
            {benefits.map(([icon, title, text]) => (
              <li key={title}><span><Icon name={icon} size={18} /></span><div><b>{title}</b><small>{text}</small></div></li>
            ))}
          </ul>
        </aside>

        <form className="auth-card-v2" noValidate onSubmit={(event) => { event.preventDefault(); submit(); }}>
          <div className="auth-card-top">
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="muted auth-helper">
              {mode === "login" ? "Nice to have you back. Let’s keep the streak going." : "Start with the basics. Your academic profile comes next."}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account mode">
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>Login</button>
            <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => switchMode("signup")}>Sign up</button>
          </div>

          {mode === "signup" && (
            <label className="form-field">
              <span>Full name</span>
              <input value={user.name} autoComplete="name" onChange={(event) => setUser({ ...user, name: event.target.value })} placeholder="e.g. Sambhav Garg" />
            </label>
          )}

          <label className="form-field">
            <span>College email</span>
            <input type="email" value={user.email} autoComplete="email" onChange={(event) => setUser({ ...user, email: event.target.value })} placeholder="you@college.edu" />
          </label>

          <label className="form-field">
            <span>Password</span>
            <span className="password-wrap">
              <input type={showPassword ? "text" : "password"} value={user.password} autoComplete={mode === "login" ? "current-password" : "new-password"} onChange={(event) => setUser({ ...user, password: event.target.value })} placeholder={mode === "login" ? "Your password" : "At least 8 characters, with a number"} />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
              </button>
            </span>
          </label>

          {error && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{error}</div>}

          <div className="auth-demo-note">Your password is stored securely hashed. XP and progress are saved to your account.</div>

          <div className="flow-actions">
            <button type="button" className="flow-arrow" aria-label="Previous page" title="Previous page" onClick={onBack}><Icon name="back" size={18} /></button>
            <Button type="submit" className="auth-submit" iconRight="next" aria-label="Continue" title="Continue" disabled={busy}>{busy ? (mode === "signup" ? "Creating account…" : "Signing in…") : "Continue"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Auth;
