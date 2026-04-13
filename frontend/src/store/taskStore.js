import { create } from 'zustand'
import api from '../services/api'

export const useTaskStore = create((set) => ({
  tasks: [],
  channelTasks: {}, // key: channelId → Task[]

  fetchTasks: async () => {
    const { data } = await api.get('/tasks/all')
    set({ tasks: data })
  },

  fetchChannelTasks: async (channelId) => {
    const { data } = await api.get(`/tasks/channel/${channelId}`)
    set(s => ({ channelTasks: { ...s.channelTasks, [channelId]: data } }))
  },

  createTask: async (payload) => {
    const { data } = await api.post('/tasks', payload)
    if (data.channelId) {
      set(s => ({
        channelTasks: {
          ...s.channelTasks,
          [data.channelId]: [data, ...(s.channelTasks[data.channelId] || [])]
        }
      }))
    } else {
      set(s => ({ tasks: [data, ...s.tasks] }))
    }
    return data
  },

  updateTask: async (id, updates) => {
    const { data } = await api.put(`/tasks/${id}`, updates)
    if (data.channelId) {
      set(s => ({
        channelTasks: {
          ...s.channelTasks,
          [data.channelId]: (s.channelTasks[data.channelId] || []).map(t => t.id === id ? data : t)
        }
      }))
    } else {
      set(s => ({ tasks: s.tasks.map(t => t.id === id ? data : t) }))
    }
    return data
  },

  deleteTask: async (id, channelId) => {
    await api.delete(`/tasks/${id}`)
    if (channelId) {
      set(s => ({
        channelTasks: {
          ...s.channelTasks,
          [channelId]: (s.channelTasks[channelId] || []).filter(t => t.id !== id)
        }
      }))
    } else {
      set(s => ({ tasks: s.tasks.filter(t => t.id !== id) }))
    }
  }
}))
