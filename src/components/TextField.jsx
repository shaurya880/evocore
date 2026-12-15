import React, { forwardRef } from "react";

const TextField = forwardRef(function TextField({ label, hint, as = "input", className = "", ...props }, ref) {
  const Field = as;
  return (
    <label className={`form-field ${className}`.trim()}>
      <span>{label}</span>
      <Field ref={ref} {...props} />
      {hint && <small>{hint}</small>}
    </label>
  );
});

export default TextField;
