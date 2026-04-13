import { create } from 'zustand'
import api from '../services/api'

export const useChatStore = create((set, get) => ({
  channels: [],
  dms: [],
  activeChannel: null,
  activeDM: null,
  messages: {},
  typingUsers: {},
  unread: {},

  fetchChannels: async () => {
    const { data } = await api.get('/channels')
    set({ channels: data })
  },

  fetchDMs: async () => {
    const { data } = await api.get('/dm')
    set({ dms: data })
  },

  setActiveChannel: (channel) => set({ activeChannel: channel, activeDM: null }),
  setActiveDM: (dm) => set({ activeDM: dm, activeChannel: null }),

  fetchMessages: async (channelId, dmId) => {
    const key = channelId || dmId
    const url = channelId ? `/messages/channel/${channelId}` : `/dm/${dmId}/messages`
    const { data } = await api.get(url)
    set(s => ({ messages: { ...s.messages, [key]: data } }))
  },

  addMessage: (msg) => {
    const key = msg.channelId || msg.directMessageId
    set(s => ({
      messages: {
        ...s.messages,
        [key]: [...(s.messages[key] || []), msg]
      }
    }))
  },

  updateMessage: (msg) => {
    const key = msg.channelId || msg.directMessageId
    set(s => ({
      messages: {
        ...s.messages,
        [key]: (s.messages[key] || []).map(m => m.id === msg.id ? msg : m)
      }
    }))
  },

  deleteMessage: (msgId, key) => {
    set(s => ({
      messages: {
        ...s.messages,
        [key]: (s.messages[key] || []).map(m =>
          m.id === msgId ? { ...m, isDeleted: true, content: 'This message was deleted' } : m
        )
      }
    }))
  },

  updateReactions: (messageId, reactions, key) => {
    set(s => ({
      messages: {
        ...s.messages,
        [key]: (s.messages[key] || []).map(m =>
          m.id === messageId ? { ...m, reactions } : m
        )
      }
    }))
  },

  setTyping: (userId, roomKey, isTyping) => {
    set(s => {
      const current = new Set(s.typingUsers[roomKey] || [])
      isTyping ? current.add(userId) : current.delete(userId)
      return { typingUsers: { ...s.typingUsers, [roomKey]: current } }
    })
  },

  incrementUnread: (key) => {
    set(s => ({ unread: { ...s.unread, [key]: (s.unread[key] || 0) + 1 } }))
  },

  clearUnread: (key) => {
    set(s => ({ unread: { ...s.unread, [key]: 0 } }))
  },

  addChannel: (channel) => set(s => ({ channels: [...s.channels, channel] })),
  updateChannel: (channel) => set(s => ({
    channels: s.channels.map(c => c.id === channel.id ? { ...c, ...channel } : c)
  })),
  addDM: (dm) => set(s => ({ dms: [dm, ...s.dms] })),
  updateDM: (dm) => set(s => ({ dms: s.dms.map(d => d.id === dm.id ? dm : d) })),

  // Propagate real-time status updates into embedded channel members and DM participants
  updateMemberStatus: (userId, status, statusMsg) => {
    set(s => ({
      channels: s.channels.map(ch => ({
        ...ch,
        members: ch.members?.map(m =>
          m.user?.id === userId
            ? { ...m, user: { ...m.user, status, statusMsg: statusMsg ?? m.user.statusMsg } }
            : m
        )
      })),
      dms: s.dms.map(dm => ({
        ...dm,
        participants: dm.participants?.map(p =>
          p.user?.id === userId
            ? { ...p, user: { ...p.user, status, statusMsg: statusMsg ?? p.user.statusMsg } }
            : p
        )
      }))
    }))
  },
}))
