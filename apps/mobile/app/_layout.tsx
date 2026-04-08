import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useAuthStore } from '@/lib/store'

export default function RootLayout() {
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage)

  useEffect(() => {
    loadFromStorage()
  }, [])

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#1A237E" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="representative/[id]"
          options={{ headerShown: true, title: '' }}
        />
        <Stack.Screen
          name="commitment/[id]"
          options={{ headerShown: true, title: 'Commitment' }}
        />
        <Stack.Screen
          name="election/[id]"
          options={{ headerShown: true, title: 'Election' }}
        />
        <Stack.Screen
          name="race/[id]"
          options={{ headerShown: true, title: 'Race' }}
        />
        <Stack.Screen
          name="ballot-measure/[id]"
          options={{ headerShown: true, title: 'Ballot Measure' }}
        />
        <Stack.Screen
          name="bill/[id]"
          options={{ headerShown: true, title: 'Bill' }}
        />
        <Stack.Screen
          name="vote/[id]"
          options={{ headerShown: true, title: 'Vote' }}
        />
      </Stack>
    </SafeAreaProvider>
  )
}
