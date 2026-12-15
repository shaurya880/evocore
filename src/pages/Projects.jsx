import React, { useState } from "react";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import ProgressBar from "../components/ProgressBar";
import TextField from "../components/TextField";
import { starterProjects } from "../data/projectData";

const projectIcons = ["globe", "graduation", "bot"];

function statusOf(progress) {
  if (progress >= 100) return ["Completed", "mint"];
  if (progress === 0) return ["Not started", "neutral"];
  return ["In progress", "accent"];
}

function Projects() {
  const [projects, setProjects] = useState(starterProjects);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [openProject, setOpenProject] = useState(null);
  const [message, setMessage] = useState("");

  function createProject(event) {
    event.preventDefault();
    const newProject = { id: `${Date.now()}`, title: title.trim(), description: description.trim(), track: "Personal project", progress: 0 };
    setProjects((items) => [newProject, ...items]);
    setTitle("");
    setDescription("");
    setCreating(false);
    setMessage(`${newProject.title} added to your projects.`);
  }

  return (
    <div className="page-panel">
      <PageHeader title="Projects" description="Build proof of skill, not just progress bars." action={<Button icon={creating ? "close" : "plus"} onClick={() => setCreating((open) => !open)}>{creating ? "Cancel" : "New project"}</Button>} />
      {message && <p className="action-feedback is-success" role="status"><Icon name="done" size={16} />{message}</p>}
      {creating && (
        <form className="project-create-form" onSubmit={createProject}>
          <TextField label="Project name" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="For example, Study planner" required autoFocus />
          <TextField label="What will you build?" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A short description" required />
          <Button type="submit" disabled={!title.trim() || !description.trim()}>Add project</Button>
        </form>
      )}
      <div className="project-grid">
        {projects.map((project, index) => {
          const [label, tone] = statusOf(project.progress);
          const open = openProject === project.id;
          return (
            <article className="project-card" key={project.id}>
              <div className="project-top">
                <span className="project-icon"><Icon name={projectIcons[index % 3]} size={20} /></span>
                <Badge tone={tone}>{label}</Badge>
              </div>
              <h3>{project.title}</h3>
              <p className="project-track">{project.track}</p>
              <div className="project-progress">
                <ProgressBar value={project.progress} size="sm" tone={project.progress >= 100 ? "mint" : "accent"} label={`${project.title} progress`} />
                <small>{project.progress}% complete</small>
              </div>
              <button type="button" className="ghost project-detail-button" aria-expanded={open} onClick={() => setOpenProject((current) => current === project.id ? null : project.id)}>
                {open ? "Hide details" : "View details"}<Icon name={open ? "down" : "right"} size={14} />
              </button>
              {open && <p className="project-description">{project.description}</p>}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Projects;
