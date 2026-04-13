import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      login: async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password })
        set({ user: data.user, token: data.token })
        return data.user
      },

      register: async (payload) => {
        const { data } = await api.post('/auth/register', payload)
        set({ user: data.user, token: data.token })
        return data.user
      },

      loadUser: async () => {
        try {
          const { data } = await api.get('/auth/me')
          set({ user: data.user })
        } catch (err) {
          // Only clear session on 401 (invalid/expired token)
          // Network errors or server errors should NOT log the user out
          if (err.response?.status === 401) {
            set({ user: null, token: null })
          }
        }
      },

      updateUser: (updates) => set(s => ({ user: { ...s.user, ...updates } })),

      logout: async () => {
        try { await api.post('/auth/logout') } catch {}
        set({ user: null, token: null })
      },

      updateStatus: async (status, statusMsg) => {
        await api.put('/auth/status', { status, statusMsg })
        set(s => ({ user: { ...s.user, status, statusMsg } }))
      }
    }),
    { name: 'ltm-auth', partialize: s => ({ token: s.token }) }
  )
)
