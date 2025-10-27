import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Note } from '../types/models'

const NOTES_KEY_PREFIX = 'notes_'

const buildNotesKey = (username: string) => `${NOTES_KEY_PREFIX}${username}`

const parseJson = <T>(value: string | null, fallback: T): T => {
  if (!value) {
    return fallback
  }

  try {
    return JSON.parse(value) as T
  } catch (error) {
    console.warn('Failed to parse notes from storage', error)
    return fallback
  }
}

export const getNotesForUser = async (username: string): Promise<Note[]> => {
  const stored = await AsyncStorage.getItem(buildNotesKey(username))
  return parseJson<Note[]>(stored, [])
}

export const saveNotesForUser = async (username: string, notes: Note[]): Promise<void> => {
  await AsyncStorage.setItem(buildNotesKey(username), JSON.stringify(notes))
}

export const addNoteForUser = async (username: string, note: Note): Promise<void> => {
  const notes = await getNotesForUser(username)
  notes.unshift(note)
  await saveNotesForUser(username, notes)
}

export const updateNoteForUser = async (username: string, updatedNote: Note): Promise<void> => {
  const notes = await getNotesForUser(username)
  const updatedNotes = notes.map(note => (note.id === updatedNote.id ? updatedNote : note))
  await saveNotesForUser(username, updatedNotes)
}

export const deleteNoteForUser = async (username: string, noteId: string): Promise<void> => {
  const notes = await getNotesForUser(username)
  const filtered = notes.filter(note => note.id !== noteId)
  await saveNotesForUser(username, filtered)
}

export const migrateNotesToNewUsername = async (
  oldUsername: string,
  newUsername: string,
): Promise<void> => {
  if (oldUsername === newUsername) {
    return
  }

  const oldKey = buildNotesKey(oldUsername)
  const newKey = buildNotesKey(newUsername)

  const oldNotes = await AsyncStorage.getItem(oldKey)
  if (oldNotes) {
    await AsyncStorage.setItem(newKey, oldNotes)
  } else {
    await AsyncStorage.removeItem(newKey)
  }

  await AsyncStorage.removeItem(oldKey)
}
