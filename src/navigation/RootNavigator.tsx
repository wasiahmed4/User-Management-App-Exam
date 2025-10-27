import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import AuthStack from './AuthStack'
import AppStack from './AppStack'
import { AuthContext } from '../context/AuthContext'
import type { SessionUser } from '../types/models'
import {
  clearLoggedUser,
  getLoggedUser,
  setLoggedUser,
} from '../storage/users'

const RootNavigator = () => {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    setIsLoading(true)
    try {
      const storedUser = await getLoggedUser()
      setUser(storedUser)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const handleLogin = useCallback(async (sessionUser: SessionUser) => {
    await setLoggedUser(sessionUser)
    setUser(sessionUser)
  }, [])

  const handleLogout = useCallback(async () => {
    await clearLoggedUser()
    setUser(null)
  }, [])

  const handleUpdateUser = useCallback(async (updatedUser: SessionUser) => {
    await setLoggedUser(updatedUser)
    setUser(updatedUser)
  }, [])

  const authContextValue = useMemo(
    () => ({
      isLoading,
      isLoggedIn: Boolean(user),
      user,
      login: handleLogin,
      logout: handleLogout,
      refreshUser,
      updateUser: handleUpdateUser,
    }),
    [handleLogin, handleLogout, handleUpdateUser, isLoading, refreshUser, user],
  )

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  return (
    <AuthContext.Provider value={authContextValue}>
      <NavigationContainer>{user ? <AppStack /> : <AuthStack />}</NavigationContainer>
    </AuthContext.Provider>
  )
}

export default RootNavigator

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
