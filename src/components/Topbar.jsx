import React, { useEffect } from "react";
import Icon from "./Icon";
import { BRAND } from "../data/brand";

export default function Topbar({
  activeNav, canGoBack, goBack, goToNextPage, search, setSearch, themeControl,
  notificationsOpen, setNotificationsOpen, coins, xpThisWeek, onOpenMenu,
}) {
  const notifications = [
    ["target", "Quest reminder", "Your daily JavaScript quest is ready."],
    ["trend", "Weekly update", typeof xpThisWeek === "number" ? `You earned ${xpThisWeek.toLocaleString()} XP this week.` : "Loading your weekly XP…"],
  ];
  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setNotificationsOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [notificationsOpen, setNotificationsOpen]);

  return (
    <header className="topbar">
      <button type="button" className="icon-btn topbar-menu" onClick={onOpenMenu} aria-label="Open menu">
        <Icon name="menu" size={18} />
      </button>
      <div className="page-nav">
        <button type="button" className="nav-arrow" onClick={goBack} disabled={!canGoBack || activeNav === "Home"} aria-label="Go back"><Icon name="back" size={16} /></button>
        <button type="button" className="nav-arrow" onClick={goToNextPage} aria-label="Go to the next page"><Icon name="next" size={16} /></button>
      </div>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>{BRAND}</span><Icon name="right" size={14} /><b aria-current="page">{activeNav}</b>
      </nav>
      <div className="top-actions">
        <label className="search">
          <Icon name="search" size={16} />
          <span className="sr-only">Search quests</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search quests…" />
        </label>
        {themeControl}
        <div className="notification-wrap">
          <button type="button" className="icon-btn" onClick={() => setNotificationsOpen((open) => !open)} aria-expanded={notificationsOpen} aria-label="Toggle notifications">
            <Icon name="bell" size={17} />
            {!notificationsOpen && <i className="notification-dot" aria-label="2 unread" />}
          </button>
          {notificationsOpen && (
            <div className="notification-popover" role="dialog" aria-label="Notifications">
              <div className="notification-head">
                <b>Notifications</b>
                <button type="button" className="notification-close" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications"><Icon name="close" size={14} /></button>
              </div>
              {notifications.map(([icon, title, text]) => (
                <p key={title}>
                  <span className="notification-icon"><Icon name={icon} size={15} /></span>
                  <span><strong>{title}</strong><span>{text}</span></span>
                </p>
              ))}
              <button type="button" className="ghost full" onClick={() => setNotificationsOpen(false)}>Done</button>
            </div>
          )}
        </div>
        <div className="coin-pill" aria-label={typeof coins === "number" ? `${coins.toLocaleString()} coins` : "Loading coins"}><Icon name="coins" size={16} /><span>{typeof coins === "number" ? coins.toLocaleString() : "—"}</span></div>
      </div>
    </header>
  );
}
