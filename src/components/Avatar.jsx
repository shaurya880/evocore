import React from "react";

const tones = ["#6366f1", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function Avatar({ name = "Student", size = 36, className = "" }) {
  const initial = (name.trim()[0] || "S").toUpperCase();
  const tone = tones[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length];
  return (
    <span className={`avatar ${className}`.trim()} style={{ width: size, height: size, "--avatar-tone": tone, fontSize: size * 0.4 }} aria-hidden="true">
      {initial}
    </span>
  );
}
