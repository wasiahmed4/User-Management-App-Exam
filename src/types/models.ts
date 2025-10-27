export type Note = {
  id: string
  title: string
  description: string
  createdAt: number
}

export type NoteInput = {
  title: string
  description: string
}

export type NoteFormMode = 'create' | 'edit'

export type SessionUser = {
  name: string
  username: string
  email: string
  profileImage?: string
}
