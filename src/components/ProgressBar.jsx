import React from "react";

export default function ProgressBar({ value = 0, tone = "accent", size = "md", label = "Progress", className = "" }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={`progress progress-${size} tone-${tone} ${className}`.trim()} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}
