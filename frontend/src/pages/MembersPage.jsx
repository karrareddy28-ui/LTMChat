import { useState } from 'react'
import { Search, MessageSquare } from 'lucide-react'
import { useUsersStore } from '../store/usersStore'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import { useNavigate } from 'react-router-dom'
import UserAvatar from '../components/Chat/UserAvatar'
import api from '../services/api'

export default function MembersPage() {
  const { users } = useUsersStore()
  const { user } = useAuthStore()
  const { addDM, setActiveDM } = useChatStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('all')

  const departments = ['all', ...new Set(users.filter(u => u.department).map(u => u.department))]

  const filtered = users.filter(u => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.title?.toLowerCase().includes(search.toLowerCase())
    const matchDept = dept === 'all' || u.department === dept
    return matchSearch && matchDept
  })

  const openDM = async (targetUser) => {
    const { data } = await api.post('/dm', { participantIds: [targetUser.id] })
    addDM(data)
    setActiveDM(data)
    navigate(`/dm/${data.id}`)
  }

  const grouped = filtered.reduce((acc, u) => {
    const key = u.status === 'ONLINE' ? 'Active' : u.status === 'AWAY' ? 'Away' : 'Offline'
    if (!acc[key]) acc[key] = []
    acc[key].push(u)
    return acc
  }, {})

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-6 py-4 border-b border-white/5 flex-shrink-0">
        <h1 className="text-white font-semibold text-base mb-3">Team Members</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
            <input className="bg-[#2a2d35] border border-[#3f4451] rounded-lg pl-9 pr-3 py-2 text-sm text-gray-300 placeholder-gray-600 outline-none focus:border-brand-500 transition-colors w-56"
              placeholder="Search members..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {departments.map(d => (
              <button key={d} onClick={() => setDept(d)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-colors capitalize ${dept === d ? 'bg-brand-600 text-white' : 'bg-[#2a2d35] text-gray-400 hover:text-gray-200 border border-[#3f4451]'}`}>
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {['Active', 'Away', 'Offline'].filter(g => grouped[g]?.length).map(group => (
          <div key={group} className="mb-6">
            <p className="text-xs font-medium text-gray-600 uppercase tracking-wider mb-2">{group} — {grouped[group].length}</p>
            <div className="grid grid-cols-1 gap-1">
              {grouped[group].map(u => (
                <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors group">
                  <div className="relative flex-shrink-0">
                    <UserAvatar user={u} size="md" />
                    <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${u.status?.toLowerCase() || 'offline'}`}
                      style={{ boxShadow: '0 0 0 2px #1a1d23' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white truncate">{u.name}</p>
                      {u.role === 'ADMIN' && <span className="text-[10px] px-1.5 py-0.5 bg-brand-600/20 text-brand-400 rounded-full">Admin</span>}
                      {u.status === 'ONLINE' && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-green-400/10 text-green-400 rounded-full font-medium">● Online</span>
                      )}
                      {u.status === 'AWAY' && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-yellow-400/10 text-yellow-400 rounded-full font-medium">● Away</span>
                      )}
                      {u.status === 'DND' && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-red-400/10 text-red-400 rounded-full font-medium">● DND</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">{u.title || u.department || '@' + u.username}</p>
                    {u.statusMsg && <p className="text-xs text-gray-600 truncate italic mt-0.5">"{u.statusMsg}"</p>}
                  </div>
                  {u.id !== user?.id && (
                    <button onClick={() => openDM(u)} className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-brand-400 transition-all" title="Message">
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center py-12 text-gray-600 text-sm">No members found.</div>}
      </div>
    </div>
  )
}
