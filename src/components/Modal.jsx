import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ModalContext = createContext((callback) => callback?.());
/** Lets content inside a modal close it with the exit animation: requestClose(callback). */
export const useModalClose = () => useContext(ModalContext);

const FOCUSABLE = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export default function Modal({ onClose, labelledBy, size = "md", className = "", children }) {
  const panelRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  const requestClose = useCallback((callback = onClose) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(() => callback?.(), 150);
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement;
    const panel = panelRef.current;
    const first = panel?.querySelector("[data-autofocus]") || panel?.querySelector(FOCUSABLE);
    first?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event) {
      if (event.key === "Escape") { event.stopPropagation(); requestClose(); return; }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) { event.preventDefault(); lastItem.focus(); }
      else if (!event.shiftKey && document.activeElement === lastItem) { event.preventDefault(); firstItem.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [requestClose]);

  return (
    <ModalContext.Provider value={requestClose}>
      <div className={`modal-backdrop${closing ? " is-closing" : ""}`}>
        <div ref={panelRef} className={`modal modal-${size} ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
          {children}
        </div>
      </div>
    </ModalContext.Provider>
  );
}
