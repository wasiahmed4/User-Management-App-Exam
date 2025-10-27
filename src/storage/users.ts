import AsyncStorage from '@react-native-async-storage/async-storage'
import type { SessionUser } from '../types/models'

export const USERS_KEY = 'users'
export const LOGGED_USER_KEY = 'loggedUser'

export type StoredUser = {
  name: string
  username: string
  email: string
  password: string
  profileImage?: string
}

const parseJson = <T>(value: string | null, fallback: T): T => {
  if (!value) {
    return fallback
  }

  try {
    return JSON.parse(value) as T
  } catch (error) {
    console.warn('Failed to parse data from storage', error)
    return fallback
  }
}

export const getAllUsers = async (): Promise<StoredUser[]> => {
  const stored = await AsyncStorage.getItem(USERS_KEY)
  return parseJson<StoredUser[]>(stored, [])
}

export const saveAllUsers = async (users: StoredUser[]): Promise<void> => {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export const registerUser = async (newUser: StoredUser): Promise<void> => {
  const users = await getAllUsers()

  const hasDuplicateUsername = users.some(user => user.username === newUser.username)
  if (hasDuplicateUsername) {
    throw new Error('Username already exists.')
  }

  const hasDuplicateEmail = users.some(user => user.email === newUser.email)
  if (hasDuplicateEmail) {
    throw new Error('Email already exists.')
  }

  users.push({
    ...newUser,
    profileImage: newUser.profileImage,
  })
  await saveAllUsers(users)
}

export const findUserByIdentifier = async (
  identifier: string,
): Promise<StoredUser | undefined> => {
  const users = await getAllUsers()
  return users.find(
    user =>
      user.username.trim().toLowerCase() === identifier.trim().toLowerCase() ||
      user.email.trim().toLowerCase() === identifier.trim().toLowerCase(),
  )
}

export const setLoggedUser = async (user: SessionUser): Promise<void> => {
  await AsyncStorage.setItem(LOGGED_USER_KEY, JSON.stringify(user))
}

export const getLoggedUser = async (): Promise<SessionUser | null> => {
  const stored = await AsyncStorage.getItem(LOGGED_USER_KEY)
  return parseJson<SessionUser | null>(stored, null)
}

export const clearLoggedUser = async (): Promise<void> => {
  await AsyncStorage.removeItem(LOGGED_USER_KEY)
}

export const updateStoredUser = async (
  oldUsername: string,
  updates: Partial<StoredUser>,
): Promise<StoredUser | null> => {
  const users = await getAllUsers()
  const index = users.findIndex(user => user.username === oldUsername)

  if (index === -1) {
    return null
  }

  const updatedUser: StoredUser = {
    ...users[index],
    ...updates,
  }

  users[index] = updatedUser
  await saveAllUsers(users)
  return updatedUser
}
