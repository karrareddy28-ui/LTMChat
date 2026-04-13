import { create } from 'zustand'
import api from '../services/api'

function fireNativeNotification(notif) {
  if (Notification.permission !== 'granted') return
  const n = new Notification('LTM Connect', {
    body: notif.content,
    icon: '/favicon.ico',
    tag: notif.id,
    requireInteraction: false
  })
  // Click on native notification → focus/navigate the app
  n.onclick = () => {
    window.focus()
    if (notif.refId) {
      if (notif.type === 'MESSAGE') window.location.hash = `/dm/${notif.refId}`
      else if (notif.type === 'MENTION') window.location.hash = `/channel/${notif.refId}`
    }
    n.close()
  }
}

export const useNotifStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  toast: null,

  fetchNotifications: async () => {
    const { data } = await api.get('/notifications')
    set({
      notifications: data,
      unreadCount: data.filter(n => !n.isRead).length
    })
  },

  addNotification: (notif) => {
    set(s => ({
      notifications: [notif, ...s.notifications],
      unreadCount: s.unreadCount + 1,
      toast: notif
    }))
    // Always attempt native notification (OS will suppress if window is focused on most platforms)
    fireNativeNotification(notif)
  },

  clearToast: () => set({ toast: null }),

  markAllRead: async () => {
    await api.put('/notifications/read-all')
    set(s => ({
      notifications: s.notifications.map(n => ({ ...n, isRead: true })),
      unreadCount: 0
    }))
  },

  markRead: async (id) => {
    await api.put(`/notifications/${id}/read`)
    set(s => ({
      notifications: s.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
      unreadCount: Math.max(0, s.unreadCount - 1)
    }))
  },

  clearRead: async () => {
    await api.delete('/notifications/clear')
    set(s => ({
      notifications: s.notifications.filter(n => !n.isRead)
    }))
  },

  requestPermission: async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission()
    }
  }
}))
