import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import TextField from "../components/TextField";
import { useNotes } from "../hooks/useNotes";

export function NotesLayout() {
  const [search, setSearch] = useState("");
  const { notes, filteredNotes, addNote, updateNote, deleteNote } = useNotes(search);
  const outletValue = useMemo(
    () => ({ notes, filteredNotes, addNote, updateNote, deleteNote, search, setSearch }),
    [notes, filteredNotes, addNote, updateNote, deleteNote, search]
  );

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onStudy = pathname.replace(/\/$/, "") === "/app/notes";

  return (
    <section className="page-panel notes-page">
      <PageHeader
        title="Notes"
        description={onStudy ? "AI-written study notes for every topic on your roadmaps." : "Capture ideas, class notes, and the things you want to remember."}
        action={<Link className="btn primary btn-md notes-new-link" to="/app/notes/new"><Icon name="plus" size={16} />New note</Link>}
      />
      <div className="segmented notes-tabs" role="group" aria-label="Notes sections">
        <button type="button" className={onStudy ? "active" : ""} aria-pressed={onStudy} onClick={() => navigate("/app/notes")}>Study notes</button>
        <button type="button" className={onStudy ? "" : "active"} aria-pressed={!onStudy} onClick={() => navigate("/app/notes/mine")}>My notes</button>
      </div>
      <Outlet context={outletValue} />
    </section>
  );
}

export function NotesIndex() {
  const { notes, filteredNotes, addNote, search, setSearch } = useOutletContext();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const createNote = useCallback(() => {
    const result = addNote({ title: "Untitled note", body: "" });
    navigate(`/app/notes/${result.payload.id}`);
  }, [addNote, navigate]);

  return (
    <div className="notes-content">
      <div className="notes-toolbar">
        <label className="notes-search">
          <Icon name="search" size={16} />
          <span className="sr-only">Search your notes</span>
          <input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your notes" />
        </label>
        <span className="notes-count" aria-live="polite">{search ? `${filteredNotes.length} of ${notes.length}` : `${notes.length} ${notes.length === 1 ? "note" : "notes"}`}</span>
        <Button variant="ghost" icon="plus" onClick={createNote}>Create a note</Button>
      </div>
      {filteredNotes.length ? (
        <div className="notes-list">
          {filteredNotes.map((note) => (
            <Link className="note-card" to={`/app/notes/${note.id}`} key={note.id}>
              <strong>{note.title || "Untitled note"}</strong>
              <p>{note.body || "No note text yet. Open to start writing."}</p>
              <small><Icon name="clock" size={12} />{new Date(note.updatedAt).toLocaleDateString()}</small>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={search ? "search" : "notes"} title={search ? "No matching notes" : "Your notes start here"} description={search ? "Try another search term." : "Create a note to keep your class ideas in one place."} />
      )}
    </div>
  );
}

export function NewNote() {
  const { addNote } = useOutletContext();
  const navigate = useNavigate();
  const titleRef = useRef(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => { titleRef.current?.focus(); }, []);

  const save = useCallback((event) => {
    event.preventDefault();
    if (!title.trim()) return;
    const result = addNote({ title: title.trim(), body: body.trim() });
    navigate(`/app/notes/${result.payload.id}`);
  }, [addNote, body, navigate, title]);

  return (
    <form className="note-editor" onSubmit={save}>
      <div className="note-editor-meta"><Link to="/app/notes/mine"><Icon name="back" size={14} />All notes</Link><span>New note</span></div>
      <TextField ref={titleRef} label="Title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="For example, React lecture notes" required />
      <TextField as="textarea" label="Note" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write something you want to remember…" rows={10} />
      <div className="note-editor-actions"><Link className="btn ghost btn-md" to="/app/notes/mine">Cancel</Link><Button type="submit" icon="save" disabled={!title.trim()}>Save note</Button></div>
    </form>
  );
}

export function NoteDetail() {
  const { noteId } = useParams();
  const { notes, updateNote, deleteNote } = useOutletContext();
  const navigate = useNavigate();
  const note = notes.find((item) => item.id === noteId);
  const [title, setTitle] = useState(note?.title || "");
  const [body, setBody] = useState(note?.body || "");
  const [confirming, setConfirming] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    setTitle(note?.title || "");
    setBody(note?.body || "");
    titleRef.current?.focus();
  }, [noteId, note?.title, note?.body]);

  useEffect(() => { setConfirming(false); }, [noteId]);

  const save = useCallback((event) => {
    event.preventDefault();
    if (!note || !title.trim()) return;
    updateNote({ id: note.id, title: title.trim(), body: body.trim() });
  }, [body, note, title, updateNote]);

  const remove = useCallback(() => {
    if (!note) return;
    deleteNote(note.id);
    navigate("/app/notes/mine");
  }, [deleteNote, navigate, note]);

  if (!note) return <EmptyState icon="notes" title="Note not found" description="This note may have been removed."><Link className="btn ghost btn-md" to="/app/notes/mine">Back to notes</Link></EmptyState>;

  return (
    <form className="note-editor" onSubmit={save}>
      <div className="note-editor-meta"><Link to="/app/notes/mine"><Icon name="back" size={14} />All notes</Link><span>Last saved {new Date(note.updatedAt).toLocaleString()}</span></div>
      <TextField ref={titleRef} label="Title" value={title} onChange={(event) => setTitle(event.target.value)} required />
      <TextField as="textarea" label="Note" value={body} onChange={(event) => setBody(event.target.value)} rows={12} placeholder="Write your note…" />
      <div className="note-editor-actions">
        {confirming ? (
          <span className="confirm-delete">
            <span>Delete this note?</span>
            <Button variant="danger" type="button" icon="trash" onClick={remove}>Delete</Button>
            <Button variant="ghost" type="button" onClick={() => setConfirming(false)}>Keep</Button>
          </span>
        ) : (
          <Button variant="ghost" type="button" icon="trash" onClick={() => setConfirming(true)}>Delete</Button>
        )}
        <Button type="submit" icon="save" disabled={!title.trim()}>Save changes</Button>
      </div>
    </form>
  );
}
