import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../navigation/AuthStack'
import { registerUser } from '../storage/users'

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>

type SignupFormState = {
  fullName: string
  username: string
  email: string
  password: string
  confirmPassword: string
}

type SignupFormErrors = Partial<Record<keyof SignupFormState, string>>

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const dummyImages = [
  'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
  'https://cdn-icons-png.flaticon.com/512/219/219969.png',
  'https://cdn-icons-png.flaticon.com/512/4140/4140048.png',
  'https://cdn-icons-png.flaticon.com/512/4333/4333609.png',
]

const SignupScreen: React.FC<Props> = ({ navigation }) => {
  const [form, setForm] = useState<SignupFormState>({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<SignupFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [profileImage, setProfileImage] = useState(dummyImages[0])
  const [imageIndex, setImageIndex] = useState(0)

  const isSubmitDisabled = useMemo(
    () =>
      !form.fullName.trim() ||
      !form.username.trim() ||
      !form.email.trim() ||
      !form.password.trim() ||
      !form.confirmPassword.trim() ||
      isSubmitting,
    [
      form.confirmPassword,
      form.email,
      form.fullName,
      form.password,
      form.username,
      isSubmitting,
    ],
  )

  const updateField = (field: keyof SignupFormState, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validate = () => {
    const newErrors: SignupFormErrors = {}

    if (!form.fullName.trim()) {
      newErrors.fullName = 'Full name is required.'
    }

    if (!form.username.trim()) {
      newErrors.username = 'Username is required.'
    }

    if (!form.email.trim()) {
      newErrors.email = 'Email is required.'
    } else if (!emailRegex.test(form.email.trim())) {
      newErrors.email = 'Enter a valid email address.'
    }

    if (!form.password.trim()) {
      newErrors.password = 'Password is required.'
    } else if (form.password.trim().length < 6) {
      newErrors.password = 'Password must be at least 6 characters.'
    }

    if (!form.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Confirm your password.'
    } else if (form.confirmPassword !== form.password) {
      newErrors.confirmPassword = 'Passwords must match.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const pickDummyImage = () => {
    const nextIndex = (imageIndex + 1) % dummyImages.length
    setProfileImage(dummyImages[nextIndex])
    setImageIndex(nextIndex)
  }

  const handleSignup = async () => {
    if (!validate()) {
      return
    }

    setIsSubmitting(true)

    try {
      await registerUser({
        name: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password.trim(),
        profileImage,
      })

      navigation.navigate('Login')
    } catch (err) {
      console.error('Signup failed', err)
      if (err instanceof Error) {
        if (err.message.includes('Username')) {
          setErrors(prev => ({ ...prev, username: 'Username already exists.' }))
        } else if (err.message.includes('Email')) {
          setErrors(prev => ({ ...prev, email: 'Email already exists.' }))
        } else {
          setErrors(prev => ({ ...prev, email: 'Unable to register. Please try again.' }))
        }
      } else {
        setErrors(prev => ({ ...prev, email: 'Unable to register. Please try again.' }))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.container}>
            <Text style={styles.heading}>Create Account</Text>
            <TouchableOpacity onPress={pickDummyImage} style={styles.imageContainer}>
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
              <Text style={styles.changeText}>Tap to change image</Text>
            </TouchableOpacity>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[styles.input, errors.fullName ? styles.inputError : undefined]}
                placeholder="Your name"
                value={form.fullName}
                onChangeText={value => updateField('fullName', value)}
                autoCapitalize="words"
                textContentType="name"
              />
              {errors.fullName ? <Text style={styles.errorText}>{errors.fullName}</Text> : null}
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={[styles.input, errors.username ? styles.inputError : undefined]}
                placeholder="Username"
                value={form.username}
                onChangeText={value => updateField('username', value)}
                autoCapitalize="none"
                textContentType="username"
              />
              {errors.username ? <Text style={styles.errorText}>{errors.username}</Text> : null}
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={[styles.input, errors.email ? styles.inputError : undefined]}
                placeholder="you@example.com"
                value={form.email}
                onChangeText={value => updateField('email', value)}
                autoCapitalize="none"
                keyboardType="email-address"
                textContentType="emailAddress"
              />
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={[styles.input, errors.password ? styles.inputError : undefined]}
                placeholder="Create a password"
                value={form.password}
                onChangeText={value => updateField('password', value)}
                secureTextEntry
                autoCapitalize="none"
                textContentType="password"
              />
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={[styles.input, errors.confirmPassword ? styles.inputError : undefined]}
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChangeText={value => updateField('confirmPassword', value)}
                secureTextEntry
                autoCapitalize="none"
                textContentType="password"
              />
              {errors.confirmPassword ? (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              style={[styles.button, isSubmitDisabled ? styles.buttonDisabled : undefined]}
              onPress={handleSignup}
              disabled={isSubmitDisabled}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Create Account</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.link}>
                Already have an account? <Text style={styles.linkHighlight}>Login</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export default SignupScreen

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 32,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 24,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  imageContainer: {
    alignSelf: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  profileImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  changeText: {
    marginTop: 8,
    color: '#1d4ed8',
    fontSize: 13,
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
    backgroundColor: '#16a34a',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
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
    color: '#16a34a',
    fontWeight: '600',
  },
})
