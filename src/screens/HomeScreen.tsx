import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AppStackParamList } from '../navigation/AppStack'
import type { Note, SessionUser } from '../types/models'
import { deleteNoteForUser, getNotesForUser } from '../storage/notes'
import { getLoggedUser } from '../storage/users'

type Props = NativeStackScreenProps<AppStackParamList, 'Home'>

const previewDescription = (description: string) => {
  const trimmed = description.trim()
  if (trimmed.length <= 120) {
    return trimmed
  }
  return `${trimmed.slice(0, 117)}...`
}

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadNotes = useCallback(async () => {
    try {
      const loggedUser = await getLoggedUser()
      setSessionUser(loggedUser)

      if (!loggedUser) {
        setNotes([])
        return
      }

      const userNotes = await getNotesForUser(loggedUser.username)
      setNotes(userNotes)
    } catch (error) {
      console.error('Failed to load notes', error)
      Alert.alert('Error', 'Unable to load notes. Please try again.')
    }
  }, [])

  const refresh = useCallback(async () => {
    setIsLoading(true)
    try {
      await loadNotes()
    } finally {
      setIsLoading(false)
    }
  }, [loadNotes])

  useFocusEffect(
    useCallback(() => {
      void refresh()
    }, [refresh]),
  )

  const handleDelete = (note: Note) => {
    if (!sessionUser) {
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
              await refresh()
            } catch (error) {
              console.error('Failed to delete note', error)
              Alert.alert('Error', 'Unable to delete the note. Please try again.')
            }
          },
        },
      ],
      { cancelable: true },
    )
  }

  const handleAddNote = () => {
    if (!sessionUser) {
      Alert.alert('No active user', 'Please log in again to add notes.')
      return
    }

    navigation.navigate('AddOrEditNote', { mode: 'create' })
  }

  const handleEditNote = (noteId: string) => {
    if (!sessionUser) {
      Alert.alert('No active user', 'Please log in again to edit notes.')
      return
    }

    navigation.navigate('AddOrEditNote', { mode: 'edit', noteId })
  }

  const hasNotes = notes.length > 0

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Your Notes</Text>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={styles.profileButtonText}>Profile</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={item => item.id}
          contentContainerStyle={[
            styles.listContent,
            !hasNotes ? styles.listEmptyContainer : undefined,
          ]}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDescription}>{previewDescription(item.description)}</Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => navigation.navigate('NoteDetail', { noteId: item.id })}
                >
                  <Text style={styles.link}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleEditNote(item.id)}
                >
                  <Text style={styles.link}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={() => handleDelete(item)}>
                  <Text style={[styles.link, styles.deleteLink]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No notes yet. Tap + to add your first note.</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={handleAddNote} accessibilityLabel="Add note">
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  )
}

export default HomeScreen

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  profileButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#1d4ed8',
  },
  profileButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 120,
  },
  listEmptyContainer: {
    flexGrow: 1,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 12,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  actionButton: {
    marginRight: 16,
  },
  link: {
    color: '#1d4ed8',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteLink: {
    color: '#dc2626',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#475569',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 40,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
  },
})
