import React, { useCallback, useContext, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { AuthContext } from '../context/AuthContext'
import type { AppStackParamList } from '../navigation/AppStack'
import type { SessionUser } from '../types/models'
import { migrateNotesToNewUsername } from '../storage/notes'
import { getAllUsers, getLoggedUser, saveAllUsers } from '../storage/users'

type Props = NativeStackScreenProps<AppStackParamList, 'Profile'>

type ProfileFormState = {
  name: string
  username: string
  email: string
  profileImage: string
}

type ProfileErrors = Partial<Record<keyof ProfileFormState, string>>

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const dummyImages = [
  'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
  'https://cdn-icons-png.flaticon.com/512/219/219969.png',
  'https://cdn-icons-png.flaticon.com/512/4140/4140048.png',
  'https://cdn-icons-png.flaticon.com/512/4333/4333609.png',
]

const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { updateUser, logout } = useContext(AuthContext)

  const [form, setForm] = useState<ProfileFormState>({
    name: '',
    username: '',
    email: '',
    profileImage: '',
  })
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [initialUsername, setInitialUsername] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [profileImage, setProfileImage] = useState(dummyImages[0])
  const [imageIndex, setImageIndex] = useState(0)

  const loadProfile = useCallback(async () => {
    setIsLoading(true)
    try {
      const loggedUser = await getLoggedUser()

      if (!loggedUser) {
        Alert.alert('No active user', 'Please log in again.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ])
        return
      }

      const storedImage = loggedUser.profileImage ?? dummyImages[0]
      const foundIndex = dummyImages.indexOf(storedImage)
      const resolvedImage = foundIndex >= 0 ? dummyImages[foundIndex] : storedImage

      setForm({
        name: loggedUser.name ?? '',
        username: loggedUser.username ?? '',
        email: loggedUser.email ?? '',
        profileImage: resolvedImage,
      })
      setProfileImage(resolvedImage)
      setImageIndex(foundIndex >= 0 ? foundIndex : 0)
      setInitialUsername(loggedUser.username)
      setErrors({})
    } catch (err) {
      console.error('Failed to load profile', err)
      Alert.alert('Error', 'Unable to load your profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [navigation])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const updateField = (field: keyof ProfileFormState, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validate = (values: ProfileFormState): ProfileErrors => {
    const validationErrors: ProfileErrors = {}

    if (!values.name.trim()) {
      validationErrors.name = 'Name is required.'
    }
    if (!values.username.trim()) {
      validationErrors.username = 'Username is required.'
    }
    if (!values.email.trim()) {
      validationErrors.email = 'Email is required.'
    } else if (!emailRegex.test(values.email.trim())) {
      validationErrors.email = 'Enter a valid email address.'
    }

    return validationErrors
  }

  const pickDummyImage = () => {
    const nextIndex = (imageIndex + 1) % dummyImages.length
    const nextImage = dummyImages[nextIndex]
    setProfileImage(nextImage)
    setImageIndex(nextIndex)
    setForm(prev => ({ ...prev, profileImage: nextImage }))
  }

  const performSave = useCallback(
    async (values: ProfileFormState, usernameChanged: boolean) => {
      if (!initialUsername) {
        Alert.alert('Error', 'Unable to determine current user.')
        return
      }

      setIsSaving(true)

      try {
        const users = await getAllUsers()
        const currentIndex = users.findIndex(user => user.username === initialUsername)

        if (currentIndex === -1) {
          Alert.alert('Error', 'Stored user record not found.')
          return
        }

        const duplicateUsername = users.some(
          user =>
            user.username.trim().toLowerCase() === values.username.trim().toLowerCase() &&
            user.username !== initialUsername,
        )
        if (duplicateUsername) {
          setErrors(prev => ({ ...prev, username: 'Username already in use.' }))
          Alert.alert('Validation', 'That username is already taken.')
          return
        }

        const duplicateEmail = users.some(
          user =>
            user.email.trim().toLowerCase() === values.email.trim().toLowerCase() &&
            user.username !== initialUsername,
        )
        if (duplicateEmail) {
          setErrors(prev => ({ ...prev, email: 'Email already in use.' }))
          Alert.alert('Validation', 'That email is already associated with another account.')
          return
        }

        const updatedRecord = {
          ...users[currentIndex],
          name: values.name.trim(),
          username: values.username.trim(),
          email: values.email.trim(),
          profileImage: values.profileImage,
        }

        users[currentIndex] = updatedRecord
        await saveAllUsers(users)

        if (usernameChanged) {
          await migrateNotesToNewUsername(initialUsername, updatedRecord.username)
        }

        const sessionUser: SessionUser = {
          name: updatedRecord.name,
          username: updatedRecord.username,
          email: updatedRecord.email,
          profileImage: updatedRecord.profileImage,
        }

        await updateUser(sessionUser)

        setForm({
          name: sessionUser.name,
          username: sessionUser.username,
          email: sessionUser.email,
          profileImage: sessionUser.profileImage ?? dummyImages[0],
        })
        const sessionImage = sessionUser.profileImage ?? dummyImages[0]
        const newIndex = dummyImages.indexOf(sessionImage)
        setProfileImage(sessionImage)
        setImageIndex(newIndex >= 0 ? newIndex : 0)
        setInitialUsername(sessionUser.username)

        Alert.alert('Profile updated', 'Your changes have been saved.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ])
      } catch (err) {
        console.error('Failed to save profile', err)
        Alert.alert('Error', 'Unable to save profile changes. Please try again.')
      } finally {
        setIsSaving(false)
      }
    },
    [initialUsername, navigation, updateUser],
  )

  const handleSave = () => {
    const trimmedValues: ProfileFormState = {
      name: form.name.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
      profileImage,
    }

    const validationErrors = validate(trimmedValues)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const usernameChanged = initialUsername !== null && trimmedValues.username !== initialUsername

    if (usernameChanged) {
      Alert.alert(
        'Change username?',
        'Changing your username will move all your existing notes to your new username. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            style: 'destructive',
            onPress: () => void performSave(trimmedValues, true),
          },
        ],
      )
    } else {
      void performSave(trimmedValues, false)
    }
  }

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          void logout()
        },
      },
    ])
  }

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
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={pickDummyImage} style={styles.imageContainer}>
          <Image source={{ uri: profileImage }} style={styles.avatar} />
          <Text style={styles.changeText}>Tap to change image</Text>
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={[styles.input, errors.name ? styles.inputError : undefined]}
            value={form.name}
            onChangeText={value => updateField('name', value)}
            placeholder="Your name"
          />
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={[styles.input, errors.username ? styles.inputError : undefined]}
            value={form.username}
            onChangeText={value => updateField('username', value)}
            autoCapitalize="none"
            placeholder="Username"
          />
          {errors.username ? <Text style={styles.errorText}>{errors.username}</Text> : null}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, errors.email ? styles.inputError : undefined]}
            value={form.email}
            onChangeText={value => updateField('email', value)}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.com"
          />
          {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
        </View>

        <TouchableOpacity
          style={[styles.saveButton, isSaving ? styles.saveButtonDisabled : undefined]}
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export default ProfileScreen

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 24,
  },
  loadingWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#e2e8f0',
  },
  changeText: {
    marginTop: 8,
    color: '#1d4ed8',
    fontSize: 13,
  },
  field: {
    marginBottom: 18,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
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
  inputError: {
    borderColor: '#dc2626',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    marginTop: 6,
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 24,
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
})
