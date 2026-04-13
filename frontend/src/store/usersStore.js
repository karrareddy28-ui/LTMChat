import { create } from 'zustand'
import api from '../services/api'

export const useUsersStore = create((set, get) => ({
  users: [],

  fetchUsers: async () => {
    const { data } = await api.get('/users')
    set({ users: data })
  },

  updateUserStatus: (userId, status, statusMsg) => {
    set(s => ({
      users: s.users.map(u =>
        u.id === userId ? { ...u, status, statusMsg: statusMsg ?? u.statusMsg } : u
      )
    }))
  },

  getUserById: (id) => get().users.find(u => u.id === id)
}))
