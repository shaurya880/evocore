import React from "react";
import Logo from "../components/Logo";
import Icon from "../components/Icon";
import { BRAND } from "../data/brand";

const features = [
  ["target", "Daily quests", "Short quizzes and coding drills that turn study time into XP and coins."],
  ["roadmap", "Guided roadmaps", "See every skill between you and your first job, and what to learn next."],
  ["projects", "Real projects", "Ship portfolio work and track it from idea to finished."],
  ["gift", "Rewards that matter", "Spend coins on coffee, course coupons and student essentials."],
  ["trophy", "University battles", "Your progress adds to your campus total on the leaderboard."],
  ["notes", "Notes in one place", "Search, edit and keep class notes beside the work they belong to."],
];

const steps = [
  ["Set up your profile", "Tell us your course, college and track. It takes about two minutes."],
  ["Complete daily quests", "Pick up a quest each day, answer the quiz or solve the problem."],
  ["Earn, spend and climb", "Collect XP and coins, unlock rewards and move up the leaderboard."],
];

function Landing({ onNext, onLogin, onSignup, themeControl }) {
  return (
    <div className="landing-v2">
      <header className="landing-header-v2">
        <Logo tagline={false} />
        <nav className="landing-nav-links" aria-label="Sections">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#battles">University battles</a>
        </nav>
        <div className="landing-actions-v2">
          {themeControl}
          <button type="button" className="landing-login-link" onClick={onLogin}>Log in</button>
          <button type="button" className="landing-signup-btn" onClick={onSignup}>Sign up</button>
        </div>
      </header>

      <main>
        <section className="landing-main-v2">
          <div className="landing-copy-v2">
            <span className="landing-eyebrow"><Icon name="sparkles" size={14} />Personal growth OS for students</span>
            <h1>Your college journey, made worth playing.</h1>
            <p>Turn everyday learning into quests, build real skills, earn rewards, and climb the leaderboard with your university.</p>
            <div className="landing-cta-row">
              <button type="button" className="landing-primary-cta" onClick={onNext}>Get started free<Icon name="next" size={16} /></button>
              <button type="button" className="landing-secondary-cta" onClick={onLogin}>I already have an account</button>
            </div>
            <ul className="landing-trust">
              <li><Icon name="check" size={14} strokeWidth={2.6} />No credit card</li>
              <li><Icon name="check" size={14} strokeWidth={2.6} />Student-first</li>
              <li><Icon name="check" size={14} strokeWidth={2.6} />Start in 2 minutes</li>
            </ul>
          </div>

          <div className="landing-preview-v2" role="img" aria-label={`${BRAND} dashboard preview`}>
            <div className="preview-glow" />
            <div className="preview-window" aria-hidden="true">
              <div className="preview-top">
                <div className="window-dots"><i /><i /><i /></div>
                <span>{BRAND} · Personal Growth OS</span>
                <b>Level 12</b>
              </div>
              <div className="preview-body">
                <div className="preview-welcome">
                  <h3>Keep learning. Keep levelling up.</h3>
                </div>
                <div className="preview-stats">
                  <div><small>Level</small><b>12</b><em>2,450 XP</em></div>
                  <div><small>Streak</small><b>14 days</b><em>Keep it going</em></div>
                  <div><small>Quests</small><b>38</b><em>+5 this week</em></div>
                </div>
                <div className="preview-content">
                  <div className="preview-quest">
                    <div className="preview-title">
                      <span><Icon name="target" size={18} /></span>
                      <div><b>Today’s quest</b><small>Solve 3 JavaScript problems</small></div>
                      <strong>+150 XP</strong>
                    </div>
                    <div className="preview-progress"><i /></div>
                    <div className="preview-foot"><span>1 / 3 completed</span><em>Continue</em></div>
                  </div>
                  <div className="preview-rank">
                    <small>University leaderboard</small>
                    <div><span>1</span><b>IIT Bombay</b><strong>2.85M XP</strong></div>
                    <div><span>2</span><b>SRM University</b><strong>2.35M XP</strong></div>
                    <div className="you"><span>3</span><b>Chitkara University</b><strong>Your campus</strong></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="preview-float" aria-hidden="true"><span><Icon name="flame" size={18} /></span><div><b>14 day streak</b><small>You’re on a roll.</small></div></div>
            <div className="preview-float coins" aria-hidden="true"><span><Icon name="coins" size={18} /></span><div><b>1,310 coins</b><small>Earned by learning.</small></div></div>
          </div>
        </section>

        <section className="landing-section" id="how-it-works" aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <p className="landing-section-lead">Three steps from signing up to your first reward.</p>
          <ol className="steps-grid">
            {steps.map(([title, text], index) => (
              <li key={title}><span className="step-number">{index + 1}</span><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>

        <section className="landing-section" id="features" aria-labelledby="features-title">
          <h2 id="features-title">Everything a student needs to stay on track</h2>
          <p className="landing-section-lead">One workspace for learning, building and getting recognised.</p>
          <div className="feature-grid">
            {features.map(([icon, title, text]) => (
              <article className="feature-card" key={title}>
                <span><Icon name={icon} size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section battles" id="battles" aria-labelledby="battles-title">
          <div>
            <h2 id="battles-title">Make your campus climb</h2>
            <p className="landing-section-lead">Every quest you finish adds XP to your university’s total. Compete with students at other colleges and see where your campus ranks.</p>
            <button type="button" className="landing-primary-cta" onClick={onSignup}>Join your campus<Icon name="next" size={16} /></button>
          </div>
          <ol className="battle-board" aria-label="Example university ranking">
            {[["IIT Bombay", "2.85M XP"], ["SRM University", "2.35M XP"], ["Chitkara University", "1.98M XP"], ["VIT University", "1.65M XP"]].map(([name, xp], index) => (
              <li key={name} className={index === 2 ? "you" : ""}><span>{index + 1}</span><b>{name}</b><strong>{xp}</strong></li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="landing-footer-v2">
        <span>Built for students who want more from college.</span>
        <nav aria-label="Footer">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#battles">University battles</a>
        </nav>
      </footer>
    </div>
  );
}

export default Landing;
