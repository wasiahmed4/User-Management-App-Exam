import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../navigation/AppStack'
import { addNoteForUser, getNotesForUser, updateNoteForUser } from '../storage/notes'
import { getLoggedUser } from '../storage/users'
import type { Note, SessionUser } from '../types/models'

type Props = NativeStackScreenProps<AppStackParamList, 'AddOrEditNote'>

const AddOrEditNoteScreen: React.FC<Props> = ({ navigation, route }) => {
  const { mode } = route.params
  const noteId = mode === 'edit' ? route.params.noteId : undefined

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(mode === 'edit')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [existingNote, setExistingNote] = useState<Note | null>(null)

  useEffect(() => {
    navigation.setOptions({ title: mode === 'edit' ? 'Edit Note' : 'Add Note' })
  }, [mode, navigation])

  const loadExistingNote = useCallback(
    async (user: SessionUser) => {
      if (mode !== 'edit' || !noteId) {
        return
      }

      try {
        const notes = await getNotesForUser(user.username)
        const match = notes.find(note => note.id === noteId)

        if (!match) {
          Alert.alert('Note not found', 'The note you are trying to edit could not be found.', [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ])
          return
        }

        setExistingNote(match)
        setTitle(match.title)
        setDescription(match.description)
      } catch (err) {
        console.error('Failed to load note', err)
        Alert.alert('Error', 'Unable to load the note for editing.')
      } finally {
        setIsLoading(false)
      }
    },
    [mode, navigation, noteId],
  )

  useEffect(() => {
    let isMounted = true

    const initialize = async () => {
      try {
        const loggedUser = await getLoggedUser()

        if (!loggedUser) {
          Alert.alert('No active user', 'Please log in again.', [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ])
          setIsLoading(false)
          return
        }

        if (!isMounted) {
          return
        }

        setSessionUser(loggedUser)

        if (mode === 'edit' && noteId) {
          setIsLoading(true)
          await loadExistingNote(loggedUser)
        } else {
          setExistingNote(null)
          setIsLoading(false)
        }
      } catch (err) {
        console.error('Failed to initialize note screen', err)
        Alert.alert('Error', 'Something went wrong. Please try again.')
        setIsLoading(false)
      }
    }

    void initialize()

    return () => {
      isMounted = false
    }
  }, [loadExistingNote, mode, navigation, noteId])

  useEffect(() => {
    if (error && title.trim().length > 0 && description.trim().length > 0) {
      setError(null)
    }
  }, [title, description, error])

  const handleSave = useCallback(async () => {
    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    if (!sessionUser) {
      Alert.alert('No active user', 'Please log in again.')
      return
    }

    if (!trimmedTitle) {
      setError('Title is required.')
      return
    }

    if (!trimmedDescription) {
      setError('Description is required.')
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'edit' && noteId) {
        const updatedNote: Note = {
          id: noteId,
          title: trimmedTitle,
          description: trimmedDescription,
          createdAt: existingNote?.createdAt ?? Date.now(),
        }
        await updateNoteForUser(sessionUser.username, updatedNote)
      } else {
        const newNote: Note = {
          id: Date.now().toString(),
          title: trimmedTitle,
          description: trimmedDescription,
          createdAt: Date.now(),
        }
        await addNoteForUser(sessionUser.username, newNote)
      }

      navigation.goBack()
    } catch (err) {
      console.error('Failed to save note', err)
      Alert.alert('Error', 'Unable to save the note. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }, [description, existingNote, mode, navigation, noteId, sessionUser, title])

  if (isLoading) {
    return (
      <View style={styles.loadingWrapper}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="Note title"
            value={title}
            onChangeText={setTitle}
            autoFocus
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Write your note..."
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
          />
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <TouchableOpacity
          style={[styles.saveButton, isSubmitting ? styles.saveButtonDisabled : undefined]}
          onPress={handleSave}
          disabled={isSubmitting}
        >
          <Text style={styles.saveButtonText}>{isSubmitting ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export default AddOrEditNoteScreen

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 24,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  descriptionInput: {
    minHeight: 160,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    marginBottom: 16,
  },
  saveButton: {
    backgroundColor: '#16a34a',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
})
