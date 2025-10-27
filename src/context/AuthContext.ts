import { createContext } from 'react'
import type { SessionUser } from '../types/models'

export type AuthContextValue = {
  isLoading: boolean
  isLoggedIn: boolean
  user: SessionUser | null
  login: (user: SessionUser) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateUser: (user: SessionUser) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue>({
  isLoading: false,
  isLoggedIn: false,
  user: null,
  login: async () => undefined,
  logout: async () => undefined,
  refreshUser: async () => undefined,
  updateUser: async () => undefined,
})
