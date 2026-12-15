import React from "react";
import Icon from "./Icon";

export default function EmptyState({ title, description, icon = "sparkles", children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={22} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
      {children}
    </div>
  );
}
