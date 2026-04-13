import { useState } from 'react'
import { X, Search } from 'lucide-react'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import { useUsersStore } from '../../store/usersStore'
import { useAuthStore } from '../../store/authStore'
import { useNavigate } from 'react-router-dom'
import UserAvatar from '../Chat/UserAvatar'

export default function NewDMModal({ onClose }) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(false)
  const { users } = useUsersStore()
  const { user } = useAuthStore()
  const { addDM, setActiveDM } = useChatStore()
  const navigate = useNavigate()

  const filtered = users.filter(u =>
    u.id !== user?.id &&
    (u.name.toLowerCase().includes(search.toLowerCase()) ||
     u.username.toLowerCase().includes(search.toLowerCase()))
  )

  const toggle = (u) => {
    setSelected(s => s.find(x => x.id === u.id) ? s.filter(x => x.id !== u.id) : [...s, u])
  }

  const handleOpen = async () => {
    if (!selected.length) return
    setLoading(true)
    try {
      const { data } = await api.post('/dm', { participantIds: selected.map(u => u.id) })
      addDM(data)
      setActiveDM(data)
      navigate(`/dm/${data.id}`)
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[#22252d] rounded-2xl w-full max-w-md border border-white/10 shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-white font-medium">New Direct Message</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
            <input
              autoFocus
              className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
              placeholder="Search team members..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {selected.map(u => (
                <span key={u.id} className="flex items-center gap-1 bg-brand-600/20 text-brand-300 rounded-full px-2.5 py-1 text-xs">
                  {u.name}
                  <button onClick={() => toggle(u)} className="hover:text-white transition-colors">×</button>
                </span>
              ))}
            </div>
          )}

          <div className="space-y-1 max-h-64 overflow-y-auto">
            {filtered.map(u => (
              <button
                key={u.id}
                onClick={() => toggle(u)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                  selected.find(x => x.id === u.id) ? 'bg-brand-600/20 border border-brand-500/30' : 'hover:bg-white/5'
                }`}
              >
                <div className="relative">
                  <UserAvatar user={u} size="sm" />
                  <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${u.status?.toLowerCase() || 'offline'}`} />
                </div>
                <div className="text-left">
                  <p className="text-sm text-white">{u.name}</p>
                  <p className="text-xs text-gray-500">{u.title || u.department || '@' + u.username}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex gap-3 mt-4">
            <button onClick={onClose} className="flex-1 btn-ghost border border-white/10 py-2.5 rounded-lg text-sm">Cancel</button>
            <button
              onClick={handleOpen}
              disabled={!selected.length || loading}
              className="flex-1 btn-primary py-2.5 rounded-lg text-sm disabled:opacity-50"
            >
              {loading ? 'Opening...' : `Open DM${selected.length > 1 ? ` (${selected.length})` : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
