import { useCallback, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { noteAdded, noteDeleted, noteUpdated } from "../state/store";

export function useNotes(search = "") {
  const notes = useSelector((state) => state.notes);
  const dispatch = useDispatch();

  useEffect(() => {
    try {
      localStorage.setItem("evocore-notes", JSON.stringify(notes));
    } catch {
      // Notes remain available in Redux for this session if storage is unavailable.
    }
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return notes;
    return notes.filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query));
  }, [notes, search]);

  const addNote = useCallback((note) => dispatch(noteAdded(note)), [dispatch]);
  const updateNote = useCallback((note) => dispatch(noteUpdated(note)), [dispatch]);
  const deleteNote = useCallback((id) => dispatch(noteDeleted(id)), [dispatch]);

  return { notes, filteredNotes, addNote, updateNote, deleteNote };
}
