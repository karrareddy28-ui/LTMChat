import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Hash, Lock, Plus, ChevronDown, ChevronRight, Users, Search, LogOut, Settings, Bell, Shield, ClipboardList } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useChatStore } from '../../store/chatStore'
import { useUsersStore } from '../../store/usersStore'
import { useNotifStore } from '../../store/notifStore'
import { updateStatus } from '../../services/socket'
import UserAvatar from '../Chat/UserAvatar'
import NewChannelModal from './NewChannelModal'
import NewDMModal from './NewDMModal'
import SearchModal from './SearchModal'
import NotificationsPanel from './NotificationsPanel'
import SettingsModal from './SettingsModal'

const STATUS_OPTIONS = [
  { value: 'ONLINE', label: 'Active', dot: 'bg-green-400' },
  { value: 'AWAY', label: 'Away', dot: 'bg-yellow-400' },
  { value: 'DND', label: 'Do Not Disturb', dot: 'bg-red-400' },
  { value: 'OFFLINE', label: 'Appear Offline', dot: 'bg-gray-500' }
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, updateStatus: setStatus } = useAuthStore()
  const { channels, dms, unread, setActiveChannel, setActiveDM } = useChatStore()
  const { users } = useUsersStore()
  const { unreadCount, fetchNotifications, requestPermission } = useNotifStore()

  const [channelsOpen, setChannelsOpen] = useState(true)
  const [dmsOpen, setDmsOpen] = useState(true)
  const [showChannelModal, setShowChannelModal] = useState(false)
  const [showDMModal, setShowDMModal] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showStatusMenu, setShowStatusMenu] = useState(false)

  useEffect(() => {
    fetchNotifications()
    requestPermission()
    // Keyboard shortcut: Ctrl+K / Cmd+K for search
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setShowSearch(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleStatusChange = async (status) => {
    await setStatus(status)
    updateStatus({ status })
    setShowStatusMenu(false)
  }

  const handleChannelClick = (ch) => {
    setActiveChannel(ch)
    navigate(`/channel/${ch.id}`)
  }

  const handleDMClick = (dm) => {
    setActiveDM(dm)
    navigate(`/dm/${dm.id}`)
  }

  const getDMName = (dm) => {
    if (!user) return ''
    const others = dm.participants?.filter(p => p.user?.id !== user.id)
    if (others?.length === 1) return others[0].user?.name
    return others?.map(p => p.user?.name?.split(' ')[0]).join(', ') || 'Group DM'
  }

  const getDMUser = (dm) => {
    if (!user) return null
    return dm.participants?.filter(p => p.user?.id !== user.id)?.[0]?.user
  }

  const statusDot = {
    ONLINE: 'bg-green-400', AWAY: 'bg-yellow-400', DND: 'bg-red-400', OFFLINE: 'bg-gray-500'
  }

  return (
    <>
      <div className="w-64 flex-shrink-0 bg-[#22252d] border-r border-white/5 flex flex-col">
        {/* Header */}
        <div className="px-3 py-3 border-b border-white/5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-white font-semibold text-sm">LTM Connect</h1>
              <p className="text-gray-600 text-[10px]">Let's Talk Media</p>
            </div>
            <div className="flex items-center gap-1">
              {/* Notifications */}
              <div className="relative">
                <button onClick={() => setShowNotifs(!showNotifs)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors relative">
                  <Bell className="w-3.5 h-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-600 rounded-full text-[9px] text-white flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                {showNotifs && <NotificationsPanel onClose={() => setShowNotifs(false)} />}
              </div>

              {/* Settings */}
              <button onClick={() => setShowSettings(true)}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <button onClick={() => setShowSearch(true)}
            className="w-full flex items-center gap-2 bg-[#2a2d35] border border-[#3f4451] hover:border-brand-500/50 rounded-lg px-3 py-1.5 text-xs text-gray-500 transition-colors">
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
            <kbd className="ml-auto bg-white/5 text-gray-600 px-1.5 py-0.5 rounded text-[10px]">⌘K</kbd>
          </button>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto py-2 px-2">
          {user?.role === 'ADMIN' && (
          <button onClick={() => navigate('/admin')}
            className={`sidebar-item w-full text-left ${location.pathname === '/admin' ? 'active' : 'text-gray-400'}`}>
            <Shield className="w-4 h-4 flex-shrink-0 text-yellow-500" />
            <span>Admin Panel</span>
          </button>
        )}
        <button onClick={() => navigate('/members')}
            className={`sidebar-item w-full text-left ${location.pathname === '/members' ? 'active' : 'text-gray-400'}`}>
            <Users className="w-4 h-4 flex-shrink-0" />
            <span>Members</span>
            <span className="ml-auto text-xs text-gray-600">{users.length}</span>
          </button>
          <button onClick={() => navigate('/tasks')}
            className={`sidebar-item w-full text-left ${location.pathname === '/tasks' ? 'active' : 'text-gray-400'}`}>
            <ClipboardList className="w-4 h-4 flex-shrink-0" />
            <span>Tasks</span>
          </button>

          {/* Channels */}
          <div className="mt-3">
            <div className="flex items-center justify-between px-2 mb-1">
              <button onClick={() => setChannelsOpen(!channelsOpen)}
                className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-300 transition-colors">
                {channelsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                Channels
              </button>
              {user?.role === 'ADMIN' && (
              <button onClick={() => setShowChannelModal(true)}
                className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
            </div>

            {channelsOpen && channels.map(ch => {
              const isActive = location.pathname === `/channel/${ch.id}`
              const unreadCount = unread[ch.id] || 0
              return (
                <button key={ch.id} onClick={() => handleChannelClick(ch)}
                  className={`sidebar-item w-full text-left group ${isActive ? 'active' : 'text-gray-400'}`}>
                  {ch.isPrivate
                    ? <Lock className="w-3.5 h-3.5 flex-shrink-0 text-gray-600" />
                    : <Hash className="w-3.5 h-3.5 flex-shrink-0 text-gray-600" />}
                  <span className="truncate flex-1 text-sm">{ch.name}</span>
                  {unreadCount > 0 && (
                    <span className="ml-auto min-w-[18px] h-[18px] flex items-center justify-center bg-brand-600 text-white text-[10px] rounded-full px-1">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* DMs */}
          <div className="mt-3">
            <div className="flex items-center justify-between px-2 mb-1">
              <button onClick={() => setDmsOpen(!dmsOpen)}
                className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-300 transition-colors">
                {dmsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                Direct Messages
              </button>
              <button onClick={() => setShowDMModal(true)}
                className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {dmsOpen && dms.map(dm => {
              const isActive = location.pathname === `/dm/${dm.id}`
              const dmUser = getDMUser(dm)
              const unreadCount = unread[dm.id] || 0
              const status = dmUser?.status || 'OFFLINE'
              const statusLabel = { ONLINE: 'Online', AWAY: 'Away', DND: 'Do Not Disturb', OFFLINE: 'Offline' }[status]
              const statusColor = { ONLINE: 'text-green-400', AWAY: 'text-yellow-400', DND: 'text-red-400', OFFLINE: 'text-gray-600' }[status]
              return (
                <button key={dm.id} onClick={() => handleDMClick(dm)}
                  className={`sidebar-item w-full text-left ${isActive ? 'active' : 'text-gray-400'}`}>
                  <div className="relative flex-shrink-0">
                    <UserAvatar user={dmUser} size="xs" />
                    {dmUser && <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${status.toLowerCase()}`} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs leading-tight">{getDMName(dm)}</p>
                    <p className={`text-[10px] leading-tight ${statusColor}`}>{statusLabel}</p>
                  </div>
                  {unreadCount > 0 && (
                    <span className="ml-auto min-w-[18px] h-[18px] flex items-center justify-center bg-brand-600 text-white text-[10px] rounded-full px-1 flex-shrink-0">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* User footer */}
        <div className="px-3 py-3 border-t border-white/5">
          <div className="flex items-center gap-2.5 relative">
            <div className="relative cursor-pointer" onClick={() => setShowStatusMenu(!showStatusMenu)}>
              <UserAvatar user={user} size="sm" />
              <span className={`absolute -bottom-0.5 -right-0.5 status-dot ${statusDot[user?.status] || 'bg-gray-500'}`} />
            </div>
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setShowStatusMenu(!showStatusMenu)}>
              <p className="text-xs font-medium text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-gray-500 truncate">{user?.title || user?.department || '@' + user?.username}</p>
            </div>
            <button onClick={logout} title="Sign out"
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-red-400 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </button>

            {showStatusMenu && (
              <div className="absolute bottom-full left-0 mb-2 w-52 bg-[#2a2d35] border border-[#3f4451] rounded-xl shadow-2xl overflow-hidden z-50">
                <p className="text-[10px] text-gray-600 uppercase tracking-wider px-3 pt-2.5 pb-1">Set Status</p>
                {STATUS_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => handleStatusChange(opt.value)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 transition-colors ${user?.status === opt.value ? 'bg-white/5' : ''}`}>
                    <span className={`w-2.5 h-2.5 rounded-full ${opt.dot} flex-shrink-0`} />
                    {opt.label}
                    {user?.status === opt.value && <span className="ml-auto text-brand-400 text-xs">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showChannelModal && <NewChannelModal onClose={() => setShowChannelModal(false)} />}
      {showDMModal && <NewDMModal onClose={() => setShowDMModal(false)} />}
      {showSearch && <SearchModal onClose={() => setShowSearch(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </>
  )
}
