import React from "react";
import Logo from "./Logo";
import Icon from "./Icon";
import Avatar from "./Avatar";

const sections = [
  { label: "Learn", items: [["home", "Home"], ["roadmap", "Roadmaps"], ["target", "Quests"], ["projects", "Projects"]] },
  { label: "Progress", items: [["zap", "XP & Levels"], ["gift", "Rewards"], ["trophy", "Leaderboard"]] },
  { label: "Workspace", items: [["library", "Resources"], ["notes", "Notes"], ["settings", "Settings"]] },
];

function Sidebar({ active, setActive, user, level = 1, rankTitle = "Explorer", collapsed = false, onToggleCollapse, mobileOpen = false, onCloseMobile, onLogout }) {
  const name = user.name || "Student";
  function go(item) {
    setActive(item);
    onCloseMobile?.();
  }
  return (
    <>
      {mobileOpen && <div className="sidebar-scrim" onClick={onCloseMobile} aria-hidden="true" />}
      <aside className={`sidebar${collapsed ? " is-collapsed" : ""}${mobileOpen ? " is-open" : ""}`} aria-label="Sidebar">
        <div className="sidebar-head">
          <Logo to="/app/home" compact={collapsed} tagline={false} />
          <button type="button" className="icon-btn sidebar-collapse" onClick={onToggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <Icon name={collapsed ? "expand" : "collapse"} size={16} />
          </button>
          <button type="button" className="icon-btn sidebar-close" onClick={onCloseMobile} aria-label="Close menu">
            <Icon name="close" size={16} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {sections.map((section) => (
            <div className="nav-section" key={section.label}>
              <span className="nav-section-label">{section.label}</span>
              {section.items.map(([icon, item]) => (
                <button
                  type="button" key={item} className={`nav-item${active === item ? " selected" : ""}`}
                  aria-current={active === item ? "page" : undefined} title={collapsed ? item : undefined} data-label={item}
                  onClick={() => go(item)}
                >
                  <Icon name={icon} size={18} />
                  <span className="nav-label">{item}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="profile-mini">
          <Avatar name={name} size={36} />
          <div className="profile-copy">
            <b>{name}</b>
            <small>Level {level} · {rankTitle}</small>
          </div>
          <button type="button" className="icon-btn profile-logout" onClick={onLogout} aria-label="Log out" title="Log out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
