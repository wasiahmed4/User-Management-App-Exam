import React, { useContext, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../navigation/AuthStack'
import { AuthContext } from '../context/AuthContext'
import { findUserByIdentifier } from '../storage/users'
import type { SessionUser } from '../types/models'

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>

type LoginFormState = {
  identifier: string
  password: string
}

type LoginFormErrors = Partial<LoginFormState> & { general?: string }

const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { login } = useContext(AuthContext)
  const [form, setForm] = useState<LoginFormState>({ identifier: '', password: '' })
  const [errors, setErrors] = useState<LoginFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isSubmitDisabled = useMemo(
    () =>
      form.identifier.trim().length === 0 ||
      form.password.trim().length === 0 ||
      isSubmitting,
    [form.identifier, form.password, isSubmitting],
  )

  const updateField = (field: keyof LoginFormState, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field] || errors.general) {
      setErrors(prev => ({ ...prev, [field]: undefined, general: undefined }))
    }
  }

  const handleLogin = async () => {
    const trimmedIdentifier = form.identifier.trim()
    const trimmedPassword = form.password.trim()
    const validationErrors: LoginFormErrors = {}

    if (!trimmedIdentifier) {
      validationErrors.identifier = 'Username or email is required.'
    }

    if (!trimmedPassword) {
      validationErrors.password = 'Password is required.'
    } else if (trimmedPassword.length < 6) {
      validationErrors.password = 'Password must be at least 6 characters.'
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)

    try {
      const userRecord = await findUserByIdentifier(trimmedIdentifier)

      if (!userRecord || userRecord.password !== trimmedPassword) {
        setErrors({
          identifier: 'Invalid credentials.',
          password: 'Invalid credentials.',
          general: 'The provided credentials are incorrect.',
        })
        return
      }

      const sessionUser: SessionUser = {
        name: userRecord.name,
        username: userRecord.username,
        email: userRecord.email,
        profileImage: userRecord.profileImage,
      }

      await login(sessionUser)
    } catch (err) {
      console.error('Login failed', err)
      setErrors({ general: 'Unable to log in. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.container}>
          <Text style={styles.heading}>Welcome Back</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Username or Email</Text>
            <TextInput
              style={[styles.input, errors.identifier ? styles.inputError : undefined]}
              placeholder="Enter your username or email"
              value={form.identifier}
              onChangeText={value => updateField('identifier', value)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {errors.identifier ? <Text style={styles.errorText}>{errors.identifier}</Text> : null}
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={[styles.input, errors.password ? styles.inputError : undefined]}
              placeholder="Enter your password"
              value={form.password}
              onChangeText={value => updateField('password', value)}
              secureTextEntry
              autoCapitalize="none"
            />
            {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
          </View>
          {errors.general ? <Text style={styles.errorText}>{errors.general}</Text> : null}
          <TouchableOpacity
            style={[styles.button, isSubmitDisabled ? styles.buttonDisabled : undefined]}
            onPress={handleLogin}
            disabled={isSubmitDisabled}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.link}>
              Don&apos;t have an account? <Text style={styles.linkHighlight}>Sign Up</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  )
}

export default LoginScreen

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 72,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 32,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    fontSize: 16,
  },
  inputError: {
    borderColor: '#d9534f',
  },
  errorText: {
    marginTop: 6,
    color: '#d9534f',
    fontSize: 13,
  },
  button: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
  },
  linkHighlight: {
    color: '#1d4ed8',
    fontWeight: '600',
  },
})
