import React, { useState } from "react";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";

const resources = [
  ["book", "Learning Library", "Short guides, cheat sheets and references for the skills in your roadmap.", "Start with the official React documentation, then keep a short summary of each topic in Notes."],
  ["video", "Video Playlists", "Curated tutorials for coding, projects and interview preparation.", "Choose one focused playlist and build along with the examples instead of only watching."],
  ["puzzle", "Practice Sets", "Quick exercises to turn a topic you just learned into actual practice.", "Try a small problem, review the solution, then solve it again without looking."],
  ["briefcase", "Career Toolkit", "Resume tips, project ideas and interview prep for your next step.", "Keep a project log with the problem, your role, tools used, and measurable outcome."],
  ["campus", "Campus Resources", "University-focused opportunities, events and learning communities.", "Check your department noticeboard and student groups for current events and clubs."],
  ["link", "Useful Links", "A handy collection of docs, tools and student-friendly platforms.", "Save trusted documentation and tools alongside your notes for quick access."],
];

function Resources() {
  const [openResource, setOpenResource] = useState(null);
  return (
    <div className="page-panel">
      <PageHeader title="Resources" description="Useful material for when you’re stuck, curious, or ready to go deeper." />
      <div className="resource-grid">
        {resources.map(([icon, title, description, detail]) => {
          const open = openResource === title;
          return (
            <article className={`resource-card${open ? " is-open" : ""}`} key={title}>
              <span className="resource-icon"><Icon name={icon} size={20} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              {open && <p className="resource-detail">{detail}</p>}
              <button type="button" className="ghost" aria-expanded={open} onClick={() => setOpenResource((current) => current === title ? null : title)}>
                {open ? "Close details" : "Explore"}<Icon name={open ? "down" : "right"} size={14} />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Resources;
