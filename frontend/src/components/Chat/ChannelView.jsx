import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Hash, Lock, Video, Phone, Users, ClipboardList, UserPlus, Crown, UserMinus } from 'lucide-react'
import { useChatStore } from '../../store/chatStore'
import { useAuthStore } from '../../store/authStore'
import { useUsersStore } from '../../store/usersStore'
import { useCallStore } from '../../store/callStore'
import MessageList from './MessageList'
import MessageInput from './MessageInput'
import ThreadPanel from './ThreadPanel'
import ChannelTasksPanel from './ChannelTasksPanel'
import { initiateCall } from '../../services/socket'
import api from '../../services/api'
import UserAvatar from './UserAvatar'

// right panel modes
const PANEL = { NONE: null, MEMBERS: 'members', TASKS: 'tasks' }

export default function ChannelView() {
  const { id } = useParams()
  const { messages, fetchMessages, clearUnread, channels, setActiveChannel, updateChannel } = useChatStore()
  const { user } = useAuthStore()
  const { users } = useUsersStore()
  const { setActiveCall } = useCallStore()
  const [channel, setChannel] = useState(null)
  const [threadMsg, setThreadMsg] = useState(null)
  const [panel, setPanel] = useState(PANEL.NONE)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteIds, setInviteIds] = useState([])
  const [inviting, setInviting] = useState(false)

  const msgs = messages[id] || []

  useEffect(() => {
    if (!id) return
    const found = channels.find(c => c.id === id)
    if (found) { setChannel(found); setActiveChannel(found) }
    fetchMessages(id, null)
    clearUnread(id)
  }, [id, channels])

  const isChannelAdmin = channel?.members?.find(m => m.user?.id === user?.id)?.isAdmin || user?.role === 'ADMIN'

  const startCall = async (type) => {
    try {
      const { data } = await api.post('/calls/initiate', { type, channelId: id })
      setActiveCall({ callId: data.id, type, channelId: id, isInitiator: true })
      channel?.members?.forEach(m => {
        if (m.user?.id !== user?.id) {
          initiateCall({ targetId: m.user.id, callType: type, channelId: id, callId: data.id })
        }
      })
    } catch (err) { console.error(err) }
  }

  const handleInvite = async () => {
    if (!inviteIds.length) return
    setInviting(true)
    try {
      const { data } = await api.post(`/channels/${id}/invite`, { userIds: inviteIds })
      updateChannel(data)
      setShowInvite(false)
      setInviteIds([])
    } catch (err) { console.error(err) }
    finally { setInviting(false) }
  }

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member from the channel?')) return
    try {
      await api.delete(`/channels/${id}/members/${userId}`)
      // Refresh channel data
      const { data } = await api.get(`/channels/${id}`)
      updateChannel(data)
    } catch (err) { alert(err.response?.data?.error || 'Failed to remove member') }
  }

  const handleToggleAdmin = async (userId, currentlyAdmin) => {
    try {
      await api.put(`/channels/${id}/members/${userId}/admin`, { isAdmin: !currentlyAdmin })
      const { data } = await api.get(`/channels/${id}`)
      updateChannel(data)
    } catch (err) { alert(err.response?.data?.error || 'Failed to update role') }
  }

  // Users not already in channel
  const nonMembers = users.filter(u => !channel?.members?.find(m => m.user?.id === u.id))

  if (!channel) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const togglePanel = (mode) => setPanel(p => p === mode ? PANEL.NONE : mode)

  return (
    <div className="flex flex-1 min-h-0">
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            {channel.isPrivate ? <Lock className="w-4 h-4 text-gray-500" /> : <Hash className="w-4 h-4 text-gray-500" />}
            <div>
              <h2 className="text-white font-medium text-sm">{channel.name}</h2>
              {channel.description && <p className="text-xs text-gray-500 truncate max-w-sm">{channel.description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => startCall('VOICE')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-green-400 transition-colors" title="Voice Call">
              <Phone className="w-4 h-4" />
            </button>
            <button onClick={() => startCall('VIDEO')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-brand-400 transition-colors" title="Video Call">
              <Video className="w-4 h-4" />
            </button>
            <button onClick={() => togglePanel(PANEL.TASKS)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors ${panel === PANEL.TASKS ? 'text-brand-400 bg-brand-600/10' : 'text-gray-500'}`}
              title="Channel Tasks">
              <ClipboardList className="w-4 h-4" />
            </button>
            <button onClick={() => togglePanel(PANEL.MEMBERS)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors ${panel === PANEL.MEMBERS ? 'text-brand-400 bg-brand-600/10' : 'text-gray-500'}`}
              title="Members">
              <Users className="w-4 h-4" />
            </button>
          </div>
        </div>

        <MessageList messages={msgs} roomKey={id} onReply={setThreadMsg} channelId={id} />
        <MessageInput channelId={id} placeholder={`Message #${channel.name}`} />
      </div>

      {/* Members panel */}
      {panel === PANEL.MEMBERS && (
        <div className="w-60 border-l border-white/5 bg-[#1e2128] flex flex-col flex-shrink-0">
          <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
            <p className="text-xs font-medium text-gray-400">Members — {channel.members?.length || 0}</p>
            {isChannelAdmin && (
              <button onClick={() => setShowInvite(true)}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 text-gray-500 hover:text-brand-400 transition-colors"
                title="Add members">
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
            {channel.members?.map(m => (
              <div key={m.user?.id} className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
                <div className="relative flex-shrink-0">
                  <UserAvatar user={m.user} size="xs" />
                  <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${m.user?.status?.toLowerCase() || 'offline'}`}
                    style={{ boxShadow: '0 0 0 2px #1e2128' }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-300 truncate">{m.user?.name}</p>
                  {m.isAdmin && <p className="text-[10px] text-brand-500">Admin</p>}
                </div>
                {/* Admin controls — only visible on hover for channel admins */}
                {isChannelAdmin && m.user?.id !== user?.id && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleToggleAdmin(m.user.id, m.isAdmin)}
                      title={m.isAdmin ? 'Remove admin' : 'Make admin'}
                      className={`w-5 h-5 flex items-center justify-center rounded transition-colors hover:bg-white/10 ${m.isAdmin ? 'text-brand-400' : 'text-gray-600 hover:text-brand-400'}`}>
                      <Crown className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleRemoveMember(m.user.id)}
                      title="Remove from channel"
                      className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-gray-600 hover:text-red-400 transition-colors">
                      <UserMinus className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tasks panel */}
      {panel === PANEL.TASKS && (
        <ChannelTasksPanel
          channelId={id}
          members={channel.members}
          onClose={() => setPanel(PANEL.NONE)}
        />
      )}

      {/* Invite modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#22252d] rounded-2xl border border-white/10 w-full max-w-sm shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h3 className="text-white font-medium text-sm">Add Members to #{channel.name}</h3>
              <button onClick={() => { setShowInvite(false); setInviteIds([]) }}
                className="text-gray-500 hover:text-gray-300 transition-colors text-lg leading-none">×</button>
            </div>
            <div className="p-5">
              <div className="max-h-64 overflow-y-auto space-y-1 mb-4">
                {nonMembers.length === 0 && (
                  <p className="text-xs text-gray-600 text-center py-4">All team members are already in this channel.</p>
                )}
                {nonMembers.map(u => (
                  <label key={u.id} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-brand-500"
                      checked={inviteIds.includes(u.id)}
                      onChange={e => setInviteIds(ids =>
                        e.target.checked ? [...ids, u.id] : ids.filter(i => i !== u.id)
                      )}
                    />
                    <div className="relative">
                      <UserAvatar user={u} size="xs" />
                      <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${u.status?.toLowerCase() || 'offline'}`}
                        style={{ boxShadow: '0 0 0 2px #22252d' }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-white truncate">{u.name}</p>
                      <p className="text-[10px] text-gray-500 truncate">{u.title || u.department || '@' + u.username}</p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setShowInvite(false); setInviteIds([]) }}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-gray-300 py-2 rounded-lg text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleInvite} disabled={inviting || inviteIds.length === 0}
                  className="flex-1 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                  {inviting ? 'Adding...' : `Add ${inviteIds.length > 0 ? `(${inviteIds.length})` : ''}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {threadMsg && <ThreadPanel msg={threadMsg} onClose={() => setThreadMsg(null)} channelId={id} />}
    </div>
  )
}
