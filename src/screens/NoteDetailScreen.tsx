import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../navigation/AppStack'
import { deleteNoteForUser, getNotesForUser } from '../storage/notes'
import { getLoggedUser } from '../storage/users'
import type { Note, SessionUser } from '../types/models'

type Props = NativeStackScreenProps<AppStackParamList, 'NoteDetail'>

const NoteDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { noteId } = route.params

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [note, setNote] = useState<Note | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadNote = useCallback(async () => {
    try {
      const loggedUser = await getLoggedUser()
      setSessionUser(loggedUser)

      if (!loggedUser) {
        Alert.alert('No active user', 'Please log in again.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ])
        setNote(null)
        return
      }

      const notes = await getNotesForUser(loggedUser.username)
      const match = notes.find(item => item.id === noteId) ?? null

      if (!match) {
        Alert.alert('Note not found', 'The note you are looking for may have been deleted.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ])
      }

      setNote(match)
    } catch (err) {
      console.error('Failed to load note', err)
      Alert.alert('Error', 'Unable to load the note. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [navigation, noteId])

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true)
      void loadNote()
    }, [loadNote]),
  )

  useEffect(() => {
    if (note) {
      navigation.setOptions({ title: note.title || 'Note Detail' })
    }
  }, [navigation, note])

  const handleDelete = () => {
    if (!note || !sessionUser) {
      return
    }

    Alert.alert(
      'Delete Note',
      `Delete "${note.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNoteForUser(sessionUser.username, note.id)
              navigation.goBack()
            } catch (err) {
              console.error('Failed to delete note', err)
              Alert.alert('Error', 'Unable to delete the note. Please try again.')
            }
          },
        },
      ],
      { cancelable: true },
    )
  }

  if (isLoading) {
    return (
      <View style={styles.loadingWrapper}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  if (!note) {
    return (
      <View style={styles.fallbackContainer}>
        <Text style={styles.fallbackTitle}>Note not found</Text>
        <Text style={styles.fallbackDescription}>
          The note you are looking for may have been deleted.
        </Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{note.title}</Text>
      <Text style={styles.description}>{note.description}</Text>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => navigation.navigate('AddOrEditNote', { mode: 'edit', noteId: note.id })}
        >
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={handleDelete}
        >
          <Text style={styles.actionButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

export default NoteDetailScreen

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    lineHeight: 22,
    color: '#1f2937',
    marginBottom: 32,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    marginRight: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  editButton: {
    backgroundColor: '#2563eb',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
  },
  fallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  fallbackTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  fallbackDescription: {
    fontSize: 16,
    color: '#4b5563',
    textAlign: 'center',
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
