import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { Link, router } from 'expo-router'
import { useAuthStore } from '@/lib/store'
import { colors, spacing, radius, typography } from '@/lib/theme'

export default function RegisterScreen() {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { register, isLoading } = useAuthStore()

  async function handleRegister() {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Email and password are required.')
      return
    }
    try {
      await register(email, password, displayName || undefined)
      router.replace('/(tabs)')
    } catch (e) {
      Alert.alert('Registration failed', (e as Error).message)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={styles.logo}>CivicDuty</Text>
        <Text style={styles.tagline}>Create your account</Text>

        <TextInput
          style={styles.input}
          placeholder="Name (optional)"
          placeholderTextColor={colors.textDisabled}
          value={displayName}
          onChangeText={setDisplayName}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.textDisabled}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.textDisabled}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>{isLoading ? 'Creating account…' : 'Create Account'}</Text>
        </TouchableOpacity>

        <Link href="/(auth)/login" asChild>
          <TouchableOpacity style={styles.linkRow}>
            <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Sign In</Text></Text>
          </TouchableOpacity>
        </Link>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  logo: { ...typography.h1, color: colors.textInverse, textAlign: 'center', marginBottom: spacing.xs },
  tagline: { ...typography.body, color: 'rgba(255,255,255,0.75)', textAlign: 'center', marginBottom: spacing.xl },
  input: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textInverse,
    ...typography.body,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { ...typography.h4, color: colors.textInverse },
  linkRow: { alignItems: 'center', marginTop: spacing.sm },
  linkText: { ...typography.body, color: 'rgba(255,255,255,0.75)' },
  linkBold: { fontWeight: '700', color: colors.textInverse },
})
