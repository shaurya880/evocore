import React from "react";
import Icon from "./Icon";

/** Accessible single-choice picker (radio semantics) used by onboarding. */
export default function ChoiceGroup({ label, options, value, onChange, icons = {}, columns = 2, scroll = false }) {
  return (
    <div className="choice-field">
      <span className="choice-label" id={`choice-${label.replace(/\s+/g, "-").toLowerCase()}`}>{label}</span>
      <div className={`choice-group cols-${columns}${scroll ? " is-scroll" : ""}`} role="radiogroup" aria-labelledby={`choice-${label.replace(/\s+/g, "-").toLowerCase()}`}>
        {options.map((option) => {
          const selected = value === option;
          return (
            <button type="button" role="radio" aria-checked={selected} key={option} className={`choice${selected ? " selected" : ""}`} onClick={() => onChange(option)}>
              {icons[option] && <span className="choice-icon"><Icon name={icons[option]} size={17} /></span>}
              <span className="choice-text">{option}</span>
              <span className="choice-check" aria-hidden="true">{selected && <Icon name="check" size={13} strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
