import { io } from 'socket.io-client'
import { useChatStore } from '../store/chatStore'
import { useUsersStore } from '../store/usersStore'
import { useCallStore } from '../store/callStore'
import { useAuthStore } from '../store/authStore'
import { useNotifStore } from '../store/notifStore'

let socket = null

export function initSocket(token) {
  // Don't re-create if socket already exists (connecting or connected)
  if (socket) return socket

  socket = io('/', {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
  })

  // Clear existing listeners to prevent duplicates
  socket.off('connect')
  socket.off('disconnect')
  socket.off('message:new')
  socket.off('message:edit')
  socket.off('message:delete')
  socket.off('reaction:update')
  socket.off('typing:start')
  socket.off('typing:stop')
  socket.off('user:status')
  socket.off('call:incoming')
  socket.off('call:accepted')
  socket.off('call:declined')
  socket.off('call:ended')

  socket.on('connect', () => console.log('🔌 Socket connected:', socket.id))
  socket.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnected:', reason)
    // If the server closed the connection (not a client-side disconnect),
    // clear the socket reference so initSocket can reconnect fresh
    if (reason === 'io server disconnect') {
      socket = null
    }
  })

  socket.on('message:new', (msg) => {
    const { activeChannel, activeDM, addMessage, incrementUnread, messages } = useChatStore.getState()
    const key = msg.channelId || msg.directMessageId
    
    // Check if message already exists (prevent duplicates from re-emits)
    const existing = messages[key]?.find(m => m.id === msg.id)
    if (existing) return

    const isActive = (activeChannel?.id === msg.channelId) || (activeDM?.id === msg.directMessageId)
    addMessage(msg)
    if (!isActive) incrementUnread(key)
  })

  socket.on('message:edit', (msg) => {
    useChatStore.getState().updateMessage(msg)
  })

  socket.on('message:delete', ({ messageId }) => {
    // handled in updateMessage via isDeleted flag
    const { messages } = useChatStore.getState()
    for (const [key, msgs] of Object.entries(messages)) {
      if (msgs.find(m => m.id === messageId)) {
        useChatStore.getState().deleteMessage(messageId, key)
        break
      }
    }
  })

  socket.on('reaction:update', ({ messageId, reactions }) => {
    const { messages } = useChatStore.getState()
    for (const [key, msgs] of Object.entries(messages)) {
      if (msgs.find(m => m.id === messageId)) {
        useChatStore.getState().updateReactions(messageId, reactions, key)
        break
      }
    }
  })

  socket.on('typing:start', ({ userId, channelId, dmId }) => {
    useChatStore.getState().setTyping(userId, channelId || dmId, true)
  })

  socket.on('typing:stop', ({ userId, channelId, dmId }) => {
    useChatStore.getState().setTyping(userId, channelId || dmId, false)
  })

  socket.on('user:status', ({ userId, status, statusMsg }) => {
    useUsersStore.getState().updateUserStatus(userId, status, statusMsg)
    useChatStore.getState().updateMemberStatus(userId, status, statusMsg)
    const me = useAuthStore.getState().user
    if (me?.id === userId) {
      useAuthStore.getState().updateUser({ status, statusMsg })
    }
  })

  // Incoming call
  socket.on('call:incoming', (data) => {
    useCallStore.getState().setIncomingCall(data)
  })

  socket.on('call:accepted', ({ accepterId, callId }) => {
    const { activeCall } = useCallStore.getState()
    if (activeCall?.callId === callId) {
      useCallStore.getState().setActiveCall({ ...activeCall, status: 'accepted', peerId: accepterId })
    }
  })

  socket.on('call:declined', () => {
    useCallStore.getState().endCall()
  })

  socket.on('call:ended', () => {
    useCallStore.getState().endCall()
  })

  socket.on('notification:new', (notif) => {
    useNotifStore.getState().addNotification(notif)
  })

  return socket
}

export function getSocket() { return socket }

export function sendMessage(data) { socket?.emit('message:new', data) }
export function editMessage(data) { socket?.emit('message:edit', data) }
export function deleteMessage(data) { socket?.emit('message:delete', data) }
export function toggleReaction(data) { socket?.emit('reaction:toggle', data) }
export function startTyping(data) { socket?.emit('typing:start', data) }
export function stopTyping(data) { socket?.emit('typing:stop', data) }
export function updateStatus(data) { socket?.emit('status:update', data) }
export function joinChannel(channelId) { socket?.emit('channel:join', { channelId }) }

export function initiateCall(data) { socket?.emit('call:initiate', data) }
export function acceptCall(data) { socket?.emit('call:accept', data) }
export function declineCall(data) { socket?.emit('call:decline', data) }
export function endCall(data) { socket?.emit('call:end', data) }

export function sendWebRTCOffer(data) { socket?.emit('webrtc:offer', data) }
export function sendWebRTCAnswer(data) { socket?.emit('webrtc:answer', data) }
export function sendICECandidate(data) { socket?.emit('webrtc:ice-candidate', data) }
