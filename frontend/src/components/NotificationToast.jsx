import { useEffect } from 'react'
import { X, MessageSquare, AtSign, Phone, Bell } from 'lucide-react'
import { useNotifStore } from '../store/notifStore'
import { useNavigate } from 'react-router-dom'

const TYPE_ICON = {
  MESSAGE:  <MessageSquare className="w-4 h-4 text-brand-400" />,
  MENTION:  <AtSign className="w-4 h-4 text-yellow-400" />,
  CALL:     <Phone className="w-4 h-4 text-green-400" />,
  SYSTEM:   <Bell className="w-4 h-4 text-purple-400" />,
}

export default function NotificationToast() {
  const { toast, clearToast } = useNotifStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(clearToast, 5000)
    return () => clearTimeout(timer)
  }, [toast?.id])

  if (!toast) return null

  const handleClick = () => {
    if (toast.refId) {
      if (toast.type === 'MESSAGE') navigate(`/dm/${toast.refId}`)
      else if (toast.type === 'MENTION') navigate(`/channel/${toast.refId}`)
      else if (toast.type === 'CALL') { /* call modal handles itself */ }
    }
    clearToast()
  }

  return (
    <div
      key={toast.id}
      className="fixed bottom-5 right-5 z-[100] max-w-sm w-80 pointer-events-auto cursor-pointer"
      style={{ animation: 'slideInRight 0.3s ease-out' }}
      onClick={handleClick}
    >
      <div className="bg-[#2a2d35] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
        {/* progress bar */}
        <div className="h-0.5 bg-brand-600/40">
          <div className="h-full bg-brand-500" style={{ animation: 'shrink 5s linear forwards' }} />
        </div>
        <div className="p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1a1d23] flex items-center justify-center flex-shrink-0 mt-0.5">
            {TYPE_ICON[toast.type] || TYPE_ICON.SYSTEM}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">LTM Connect</p>
            <p className="text-xs text-white leading-relaxed break-words line-clamp-3">{toast.content}</p>
            {toast.refId && (
              <p className="text-[10px] text-brand-400 mt-1">Click to open →</p>
            )}
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); clearToast() }}
            className="text-gray-600 hover:text-gray-300 transition-colors flex-shrink-0 mt-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
