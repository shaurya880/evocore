import React from "react";
import Icon from "./Icon";
import Button from "./Button";

/** Inline notice for a failed API request, with a retry button. Reuses the shared feedback styles. */
export default function LoadError({ message, onRetry, className = "" }) {
  return (
    <div className={`action-feedback is-warn load-error ${className}`.trim()} role="alert">
      <Icon name="shield" size={16} />
      <span>{message}</span>
      {onRetry && <Button variant="ghost" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
