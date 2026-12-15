import React from "react";
import { Link } from "react-router-dom";
import { BRAND, TAGLINE } from "../data/brand";

export function LogoMark({ size = 32 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="evo-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b8bff" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#evo-mark)" />
      <path d="M20 19h24M20 32h17M20 45h24" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Logo({ to = "/", compact = false, tagline = true }) {
  return (
    <Link className={`logo${compact ? " is-compact" : ""}`} to={to} aria-label={`${BRAND} home`}>
      <LogoMark />
      <span className="logo-text">
        <b>{BRAND}</b>
        {tagline && <small>{TAGLINE}</small>}
      </span>
    </Link>
  );
}

export default Logo;
