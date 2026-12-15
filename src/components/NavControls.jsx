import React from "react";
import Icon from "./Icon";

function NavControls({ onBack, onForward, canBack, canForward }) {
  return (
    <div className="global-nav">
      <button className="nav-arrow" aria-label="Previous page" title="Previous page" onClick={onBack} disabled={!canBack}><Icon name="back" size={16} /></button>
      <button className="nav-arrow" aria-label="Next page" title="Next page" onClick={onForward} disabled={!canForward}><Icon name="next" size={16} /></button>
    </div>
  );
}

export default NavControls;
