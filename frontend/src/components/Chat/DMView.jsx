import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Video, Phone } from 'lucide-react'
import { useChatStore } from '../../store/chatStore'
import { useAuthStore } from '../../store/authStore'
import { useCallStore } from '../../store/callStore'
import MessageList from './MessageList'
import MessageInput from './MessageInput'
import UserAvatar from './UserAvatar'
import { initiateCall } from '../../services/socket'
import api from '../../services/api'

export default function DMView() {
  const { id } = useParams()
  const { messages, fetchMessages, clearUnread, dms, setActiveDM } = useChatStore()
  const { user } = useAuthStore()
  const { setActiveCall } = useCallStore()
  const [dm, setDm] = useState(null)
  const msgs = messages[id] || []

  useEffect(() => {
    if (!id) return
    const found = dms.find(d => d.id === id)
    if (found) { setDm(found); setActiveDM(found) }
    fetchMessages(null, id)
    clearUnread(id)
  }, [id, dms])

  const getOthers = () => dm?.participants?.filter(p => p.user?.id !== user?.id) || []
  const getName = () => {
    const others = getOthers()
    if (others.length === 1) return others[0].user?.name
    return others.map(p => p.user?.name?.split(' ')[0]).join(', ') || 'Group DM'
  }

  const startCall = async (type) => {
    const others = getOthers()
    if (!others.length) return
    try {
      const { data } = await api.post('/calls/initiate', { type, directMessageId: id })
      setActiveCall({ callId: data.id, type, dmId: id, isInitiator: true })
      others.forEach(p => initiateCall({ targetId: p.user.id, callType: type, dmId: id, callId: data.id }))
    } catch (err) { console.error(err) }
  }

  if (!dm) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const primary = getOthers()[0]?.user

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <UserAvatar user={primary} size="sm" />
            {primary && <span className={`absolute -bottom-0.5 -right-0.5 status-dot status-${primary.status?.toLowerCase() || 'offline'}`}
              style={{ boxShadow: '0 0 0 2px #1a1d23' }} />}
          </div>
          <div>
            <h2 className="text-white font-medium text-sm">{getName()}</h2>
            <p className={`text-[11px] ${{ ONLINE: 'text-green-400', AWAY: 'text-yellow-400', DND: 'text-red-400', OFFLINE: 'text-gray-500' }[primary?.status || 'OFFLINE']}`}>
              {{ ONLINE: '● Online', AWAY: '● Away', DND: '● Do Not Disturb', OFFLINE: '● Offline' }[primary?.status || 'OFFLINE']}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => startCall('VOICE')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-green-400 transition-colors" title="Voice Call"><Phone className="w-4 h-4" /></button>
          <button onClick={() => startCall('VIDEO')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-brand-400 transition-colors" title="Video Call"><Video className="w-4 h-4" /></button>
        </div>
      </div>
      <MessageList messages={msgs} roomKey={id} dmId={id} />
      <MessageInput dmId={id} placeholder={`Message ${getName()}`} />
    </div>
  )
}
