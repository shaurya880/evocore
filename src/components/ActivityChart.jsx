import React, { useState } from "react";

/** Scale with headroom, rounded up to a clean 100 so the grid lines stay readable for any XP range. */
function scaleFor(values) {
  return Math.max(100, Math.ceil((Math.max(0, ...values) * 1.1) / 100) * 100);
}

/** One-series weekly XP chart: HTML bars, hover/focus tooltips and a screen-reader table. `data` is [{ day, xp }] from the API. */
export default function ActivityChart({ data = [] }) {
  const [active, setActive] = useState(null);
  const week = data.map(({ day, xp }) => [day, xp]);
  const total = week.reduce((sum, [, xp]) => sum + xp, 0);
  const MAX = scaleFor(week.map(([, xp]) => xp));
  const ticks = [MAX, MAX / 2, 0];
  return (
    <div className="activity">
      <div className="activity-plot" onMouseLeave={() => setActive(null)}>
        {ticks.map((tick) => (
          <div className="activity-grid" style={{ bottom: `${(tick / MAX) * 100}%` }} key={tick}><span>{tick}</span></div>
        ))}
        <div className="activity-bars">
          {week.map(([day, xp], index) => (
            <div className="activity-col" key={day}>
              <button
                type="button" className={`activity-bar${active === index ? " is-active" : ""}`} style={{ height: `${Math.max((xp / MAX) * 100, xp ? 2 : 0)}%` }}
                aria-label={`${day}: ${xp} XP`} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)}
              />
              {active === index && <span className="activity-tip" role="status">{day} · {xp} XP</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="activity-days" aria-hidden="true">{week.map(([day]) => <span key={day}>{day}</span>)}</div>
      <table className="sr-only">
        <caption>XP earned this week, {total} in total</caption>
        <thead><tr><th>Day</th><th>XP</th></tr></thead>
        <tbody>{week.map(([day, xp]) => <tr key={day}><td>{day}</td><td>{xp}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
