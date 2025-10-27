import { createContext } from 'react'

export type Note = {
  id: string
  title: string
  description: string
}

export type NoteInput = Omit<Note, 'id'>

export type NotesContextValue = {
  notes: Note[]
  addNote: (input: NoteInput) => string
  updateNote: (id: string, input: NoteInput) => void
  deleteNote: (id: string) => void
}

export const NotesContext = createContext<NotesContextValue>({
  notes: [],
  addNote: () => '',
  updateNote: () => undefined,
  deleteNote: () => undefined,
})
