import { create } from 'zustand'
import * as api from './api'

interface AuthState {
  token: string | null
  user: { id: string; email: string; displayName: string | null } | null
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, displayName?: string) => Promise<void>
  logout: () => Promise<void>
  loadFromStorage: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.auth.login(email, password)
      await api.saveToken(res.token)
      set({ token: res.token, user: res.user, isLoading: false })
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false })
      throw e
    }
  },

  register: async (email, password, displayName) => {
    set({ isLoading: true, error: null })
    try {
      const res = await api.auth.register(email, password, displayName)
      await api.saveToken(res.token)
      set({ token: res.token, user: res.user, isLoading: false })
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false })
      throw e
    }
  },

  logout: async () => {
    await api.clearToken()
    set({ token: null, user: null })
  },

  loadFromStorage: async () => {
    try {
      const user = await api.auth.me()
      set({ user })
    } catch {
      // Token expired or missing — stay logged out
      await api.clearToken()
    }
  },
}))
