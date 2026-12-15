import React from "react";
import Icon from "./Icon";

/**
 * Shared button. `variant` keeps the existing class names ("primary", "ghost", ...)
 * so legacy markup and the design system stay in sync.
 */
export default function Button({ variant = "primary", size = "md", icon, iconRight, className = "", children, ...props }) {
  return (
    <button className={`btn ${variant} btn-${size} ${className}`.trim()} {...props}>
      {icon && <Icon name={icon} size={size === "sm" ? 14 : 16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === "sm" ? 14 : 16} />}
    </button>
  );
}
