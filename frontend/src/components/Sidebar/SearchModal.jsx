import { useState, useEffect, useRef } from 'react'
import { Search, Hash, Lock, MessageSquare, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useChatStore } from '../../store/chatStore'
import { useUsersStore } from '../../store/usersStore'
import UserAvatar from '../Chat/UserAvatar'
import api from '../../services/api'

export default function SearchModal({ onClose }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState({ messages: [], users: [], channels: [] })
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const { setActiveChannel, channels, addDM, setActiveDM } = useChatStore()

  useEffect(() => { inputRef.current?.focus() }, [])

  useEffect(() => {
    if (!query.trim() || query.length < 2) { setResults({ messages: [], users: [], channels: [] }); return }
    const timer = setTimeout(doSearch, 300)
    return () => clearTimeout(timer)
  }, [query])

  const doSearch = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/search?q=${encodeURIComponent(query)}`)
      setResults(data)
    } catch {}
    setLoading(false)
  }

  const goChannel = (ch) => {
    const found = channels.find(c => c.id === ch.id)
    if (found) setActiveChannel(found)
    navigate(`/channel/${ch.id}`)
    onClose()
  }

  const goUser = async (user) => {
    const { data } = await api.post('/dm', { participantIds: [user.id] })
    addDM(data); setActiveDM(data)
    navigate(`/dm/${data.id}`)
    onClose()
  }

  const goMessage = (msg) => {
    if (msg.channel) navigate(`/channel/${msg.channel.id}`)
    onClose()
  }

  const hasResults = results.messages.length || results.users.length || results.channels.length
  const showEmpty = query.length >= 2 && !loading && !hasResults

  return (
    <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-[80] pt-[10vh] px-4" onClick={onClose}>
      <div
        className="w-full max-w-xl bg-[#22252d] rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/5">
          <Search className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 outline-none"
            placeholder="Search messages, members, channels..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && onClose()}
          />
          {loading && <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />}
          <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors flex-shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {!query && (
            <div className="px-4 py-8 text-center text-gray-600 text-sm">
              Start typing to search across LTM Connect
            </div>
          )}

          {showEmpty && (
            <div className="px-4 py-8 text-center text-gray-600 text-sm">
              No results for "<span className="text-gray-400">{query}</span>"
            </div>
          )}

          {/* Members */}
          {results.users.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-1.5 text-[10px] font-semibold text-gray-600 uppercase tracking-wider">Members</p>
              {results.users.map(u => (
                <button key={u.id} onClick={() => goUser(u)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors text-left">
                  <div className="relative flex-shrink-0">
                    <UserAvatar user={u} size="sm" />
                    <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${u.status?.toLowerCase() || 'offline'}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.title || u.department || '@' + u.username}</p>
                  </div>
                  <span className="ml-auto text-[10px] text-gray-600">Message</span>
                </button>
              ))}
            </div>
          )}

          {/* Channels */}
          {results.channels.length > 0 && (
            <div className="py-2 border-t border-white/5">
              <p className="px-4 py-1.5 text-[10px] font-semibold text-gray-600 uppercase tracking-wider">Channels</p>
              {results.channels.map(ch => (
                <button key={ch.id} onClick={() => goChannel(ch)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors text-left">
                  <div className="w-8 h-8 rounded-lg bg-[#2a2d35] flex items-center justify-center flex-shrink-0">
                    {ch.isPrivate ? <Lock className="w-3.5 h-3.5 text-gray-500" /> : <Hash className="w-3.5 h-3.5 text-gray-500" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">#{ch.name}</p>
                    {ch.description && <p className="text-xs text-gray-500 truncate">{ch.description}</p>}
                  </div>
                  <span className="ml-auto text-[10px] text-gray-600">{ch._count?.members} members</span>
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          {results.messages.length > 0 && (
            <div className="py-2 border-t border-white/5">
              <p className="px-4 py-1.5 text-[10px] font-semibold text-gray-600 uppercase tracking-wider">Messages</p>
              {results.messages.map(msg => (
                <button key={msg.id} onClick={() => goMessage(msg)}
                  className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors text-left">
                  <UserAvatar user={msg.sender} size="sm" className="flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-white">{msg.sender?.name}</span>
                      {msg.channel && <span className="text-[10px] text-gray-600">in #{msg.channel.name}</span>}
                    </div>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{msg.content}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2.5 border-t border-white/5 flex items-center gap-4 text-[10px] text-gray-600">
          <span><kbd className="bg-white/10 px-1.5 py-0.5 rounded text-gray-500">↵</kbd> to select</span>
          <span><kbd className="bg-white/10 px-1.5 py-0.5 rounded text-gray-500">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  )
}
