import { useState } from 'react'
import { X, Hash, Lock } from 'lucide-react'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import { useUsersStore } from '../../store/usersStore'
import { useAuthStore } from '../../store/authStore'
import { joinChannel } from '../../services/socket'
import UserAvatar from '../Chat/UserAvatar'

export default function NewChannelModal({ onClose }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [isPrivate, setIsPrivate] = useState(true)
  const [memberIds, setMemberIds] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { addChannel } = useChatStore()
  const { users } = useUsersStore()
  const { user } = useAuthStore()

  const otherUsers = users.filter(u => u.id !== user?.id)

  const toggleMember = (id) =>
    setMemberIds(ids => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/channels', { name, description: desc, isPrivate, memberIds })
      addChannel(data)
      joinChannel(data.id)
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create channel')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[#22252d] rounded-2xl w-full max-w-md border border-white/10 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-white/5 flex-shrink-0">
          <h2 className="text-white font-medium">Create Channel</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleCreate} className="p-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Channel Name</label>
            <div className="relative">
              <Hash className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
              <input
                className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                placeholder="e.g. mediaverse-campaigns"
                value={name}
                onChange={e => setName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Description</label>
            <input
              className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
              placeholder="What's this channel about?"
              value={desc}
              onChange={e => setDesc(e.target.value)}
            />
          </div>

          <div
            className="flex items-center gap-3 p-3 bg-[#2a2d35] rounded-lg cursor-pointer border border-[#3f4451] hover:border-brand-500 transition-colors"
            onClick={() => setIsPrivate(!isPrivate)}
          >
            {isPrivate ? <Lock className="w-4 h-4 text-brand-400" /> : <Hash className="w-4 h-4 text-gray-500" />}
            <div className="flex-1">
              <p className="text-sm text-white">{isPrivate ? 'Private' : 'Public'} Channel</p>
              <p className="text-xs text-gray-500">{isPrivate ? 'Only invited members can join' : 'Anyone in the team can join'}</p>
            </div>
            <div className={`w-9 h-5 rounded-full transition-colors ${isPrivate ? 'bg-brand-600' : 'bg-gray-600'} relative flex-shrink-0`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isPrivate ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
          </div>

          {/* Member selection */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">
              Add Members
              {memberIds.length > 0 && <span className="ml-2 text-brand-400 text-xs">{memberIds.length} selected</span>}
            </label>
            <div className="max-h-48 overflow-y-auto bg-[#2a2d35] border border-[#3f4451] rounded-lg divide-y divide-white/5">
              {otherUsers.map(u => (
                <label key={u.id} className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-white/5 transition-colors">
                  <input
                    type="checkbox"
                    className="accent-brand-500"
                    checked={memberIds.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                  />
                  <div className="relative flex-shrink-0">
                    <UserAvatar user={u} size="xs" />
                    <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${u.status?.toLowerCase() || 'offline'}`}
                      style={{ boxShadow: '0 0 0 2px #2a2d35' }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white truncate">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.title || u.department || '@' + u.username}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-ghost border border-white/10 py-2.5 rounded-lg text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 btn-primary py-2.5 rounded-lg text-sm disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
