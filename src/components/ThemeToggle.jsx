import React from "react";
import Icon from "./Icon";

export default function ThemeToggle({ theme, onToggle, showLabel = false }) {
  const next = theme === "light" ? "dark" : "light";
  return (
    <button className={`theme-toggle${showLabel ? " with-label" : ""}`} type="button" onClick={onToggle} aria-label={`Switch to ${next} mode`} aria-pressed={theme === "dark"} title={`Switch to ${next} mode`}>
      <Icon name={theme === "light" ? "moon" : "sun"} size={16} />
      {showLabel && <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>}
    </button>
  );
}
