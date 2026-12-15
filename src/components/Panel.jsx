import React from "react";

/** Surface with an optional header. Used by every dashboard and page section. */
export default function Panel({ as: Tag = "section", title, description, action, className = "", children, ...props }) {
  return (
    <Tag className={`panel ${className}`.trim()} {...props}>
      {(title || action) && (
        <div className="panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Tag>
  );
}
