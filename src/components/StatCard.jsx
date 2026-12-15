import React from "react";
import Icon from "./Icon";

export default function StatCard({ icon, label, value, note, tone = "accent", children }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon"><Icon name={icon} size={17} /></span>
        <small>{label}</small>
      </div>
      <strong>{value}</strong>
      {note && <em>{note}</em>}
      {children}
    </div>
  );
}
