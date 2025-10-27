import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AddOrEditNoteScreen from '../screens/AddOrEditNoteScreen'
import HomeScreen from '../screens/HomeScreen'
import NoteDetailScreen from '../screens/NoteDetailScreen'
import ProfileScreen from '../screens/ProfileScreen'

export type AddOrEditNoteParams =
  | {
      mode: 'create'
    }
  | {
      mode: 'edit'
      noteId: string
    }

export type AppStackParamList = {
  Home: undefined
  AddOrEditNote: AddOrEditNoteParams
  NoteDetail: { noteId: string }
  Profile: undefined
}

const Stack = createNativeStackNavigator<AppStackParamList>()

const AppStack = () => (
  <Stack.Navigator initialRouteName="Home">
    <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Home' }} />
    <Stack.Screen
      name="AddOrEditNote"
      component={AddOrEditNoteScreen}
      options={{ title: 'Note' }}
    />
    <Stack.Screen
      name="NoteDetail"
      component={NoteDetailScreen}
      options={{ title: 'Note Detail' }}
    />
    <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
  </Stack.Navigator>
)

export default AppStack
