import { useState, useEffect } from 'react'
import { Shield, Users, Hash, Trash2, Crown, UserMinus, RefreshCw, Plus } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useNavigate } from 'react-router-dom'
import UserAvatar from '../components/Chat/UserAvatar'
import api from '../services/api'

export default function AdminPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [tab, setTab] = useState('users')
  const [users, setUsers] = useState([])
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, online: 0, channels: 0, messages: 0 })

  useEffect(() => {
    if (user?.role !== 'ADMIN') { navigate('/'); return }
    loadData()
  }, [user])

  const loadData = async () => {
    setLoading(true)
    try {
      const [usersRes, channelsRes] = await Promise.all([
        api.get('/users'),
        api.get('/channels')
      ])
      setUsers(usersRes.data)
      setChannels(channelsRes.data)
      setStats({
        total: usersRes.data.length,
        online: usersRes.data.filter(u => u.status === 'ONLINE').length,
        channels: channelsRes.data.length,
        messages: 0
      })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (user?.role !== 'ADMIN') return null

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2.5 mb-4">
          <Shield className="w-5 h-5 text-brand-400" />
          <h1 className="text-white font-semibold">Admin Panel</h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total Members', value: stats.total, icon: Users, color: 'text-brand-400' },
            { label: 'Online Now', value: stats.online, icon: Users, color: 'text-green-400' },
            { label: 'Channels', value: stats.channels, icon: Hash, color: 'text-purple-400' },
            { label: 'Role', value: 'Admin', icon: Shield, color: 'text-yellow-400' }
          ].map(s => (
            <div key={s.label} className="bg-[#2a2d35] rounded-xl p-3 border border-white/5">
              <p className="text-xs text-gray-500 mb-1">{s.label}</p>
              <p className={`text-lg font-semibold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          {[
            { id: 'users', label: 'Members', icon: Users },
            { id: 'channels', label: 'Channels', icon: Hash }
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors ${tab === t.id ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}>
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
          <button onClick={loadData} className="ml-auto w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/10 transition-colors" title="Refresh">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tab === 'users' ? (
          <UsersTab users={users} currentUserId={user?.id} onRefresh={loadData} />
        ) : (
          <ChannelsTab channels={channels} onRefresh={loadData} />
        )}
      </div>
    </div>
  )
}

function UsersTab({ users, currentUserId, onRefresh }) {
  const STATUS_LABELS = { ONLINE: 'Active', AWAY: 'Away', DND: 'DND', OFFLINE: 'Offline' }
  const STATUS_COLORS = { ONLINE: 'text-green-400', AWAY: 'text-yellow-400', DND: 'text-red-400', OFFLINE: 'text-gray-500' }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-500">{users.length} members total</p>
      </div>
      <div className="bg-[#1e2128] rounded-2xl border border-white/5 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Member</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Role</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Department</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr key={u.id} className={`border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors ${i === users.length - 1 ? 'border-b-0' : ''}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar user={u} size="sm" />
                    <div>
                      <p className="text-sm text-white">{u.name}</p>
                      <p className="text-xs text-gray-500">@{u.username} · {u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.role === 'ADMIN' ? 'bg-brand-600/20 text-brand-400' : 'bg-white/5 text-gray-400'}`}>
                    {u.role === 'ADMIN' ? '👑 Admin' : 'Member'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs text-gray-400">{u.department || '—'}</p>
                  <p className="text-[10px] text-gray-600">{u.title || ''}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs ${STATUS_COLORS[u.status] || 'text-gray-500'}`}>
                    {STATUS_LABELS[u.status] || 'Offline'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ChannelsTab({ channels, onRefresh }) {
  const [deleting, setDeleting] = useState(null)

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete #${name}? This will remove all messages. This cannot be undone.`)) return
    setDeleting(id)
    try {
      await api.delete(`/channels/${id}`)
      onRefresh()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete channel')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-500">{channels.length} channels</p>
      </div>
      <div className="bg-[#1e2128] rounded-2xl border border-white/5 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Channel</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Type</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Members</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((ch, i) => (
              <tr key={ch.id} className={`border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors ${i === channels.length - 1 ? 'border-b-0' : ''}`}>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm text-white">#{ch.name}</p>
                    <p className="text-xs text-gray-500 truncate max-w-xs">{ch.description || '—'}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${ch.isPrivate ? 'bg-yellow-500/10 text-yellow-500' : 'bg-green-500/10 text-green-500'}`}>
                    {ch.isPrivate ? '🔒 Private' : '# Public'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs text-gray-400">{ch.members?.length || ch._count?.members || 0} members</p>
                </td>
                <td className="px-4 py-3 text-right">
                  {ch.name !== 'general' && (
                    <button
                      onClick={() => handleDelete(ch.id, ch.name)}
                      disabled={deleting === ch.id}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-500/10 text-gray-600 hover:text-red-400 transition-colors ml-auto disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
