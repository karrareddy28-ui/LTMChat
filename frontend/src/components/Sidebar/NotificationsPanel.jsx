import { useEffect, useRef } from 'react'
import { X, Bell, Check, Trash2, MessageSquare, Phone, AtSign } from 'lucide-react'
import { useNotifStore } from '../../store/notifStore'
import { formatDistanceToNow } from 'date-fns'

const ICONS = {
  MESSAGE: MessageSquare,
  MENTION: AtSign,
  CALL: Phone,
  SYSTEM: Bell
}

const TYPE_COLORS = {
  MESSAGE: 'text-brand-400',
  MENTION: 'text-yellow-400',
  CALL: 'text-green-400',
  SYSTEM: 'text-gray-400'
}

export default function NotificationsPanel({ onClose }) {
  const { notifications, markAllRead, markRead, clearRead, fetchNotifications } = useNotifStore()
  const ref = useRef(null)

  useEffect(() => {
    fetchNotifications()
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const unread = notifications.filter(n => !n.isRead)

  return (
    <div ref={ref} className="absolute top-12 right-0 w-80 bg-[#22252d] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-gray-400" />
          <h3 className="text-sm font-medium text-white">Notifications</h3>
          {unread.length > 0 && (
            <span className="text-xs bg-brand-600 text-white rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
              {unread.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unread.length > 0 && (
            <button onClick={markAllRead} title="Mark all read"
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
              <Check className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={clearRead} title="Clear read"
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Bell className="w-8 h-8 text-gray-700 mx-auto mb-2" />
            <p className="text-sm text-gray-600">No notifications yet</p>
          </div>
        ) : (
          notifications.map(n => {
            const Icon = ICONS[n.type] || Bell
            return (
              <button key={n.id} onClick={() => markRead(n.id)}
                className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left border-b border-white/[0.03] ${!n.isRead ? 'bg-brand-600/5' : ''}`}>
                <div className={`w-8 h-8 rounded-full bg-[#2a2d35] flex items-center justify-center flex-shrink-0 mt-0.5`}>
                  <Icon className={`w-3.5 h-3.5 ${TYPE_COLORS[n.type] || 'text-gray-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs leading-relaxed ${n.isRead ? 'text-gray-400' : 'text-gray-200'}`}>
                    {n.content}
                  </p>
                  <p className="text-[10px] text-gray-600 mt-0.5">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </p>
                </div>
                {!n.isRead && <div className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0 mt-1.5" />}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
