import React from "react";
import Icon from "./Icon";

export default function Badge({ tone = "neutral", icon, children, className = "" }) {
  return (
    <span className={`badge tone-${tone} ${className}`.trim()}>
      {icon && <Icon name={icon} size={12} strokeWidth={2.2} />}
      {children}
    </span>
  );
}
