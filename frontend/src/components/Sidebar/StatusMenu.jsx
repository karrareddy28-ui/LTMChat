import { useEffect, useRef } from 'react'
import { useAuthStore } from '../../store/authStore'
import { updateStatus } from '../../services/socket'

const STATUSES = [
  { value: 'ONLINE', label: 'Active', color: 'bg-green-400', desc: 'Show as available' },
  { value: 'AWAY', label: 'Away', color: 'bg-yellow-400', desc: 'Show as away' },
  { value: 'DND', label: 'Do not disturb', color: 'bg-red-400', desc: 'Mute notifications' },
  { value: 'OFFLINE', label: 'Appear offline', color: 'bg-gray-500', desc: 'Hide from others' },
]

export default function StatusMenu({ onClose }) {
  const { user, updateStatus: storeUpdateStatus } = useAuthStore()
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  const handleStatus = async (status) => {
    updateStatus({ status })
    await storeUpdateStatus(status)
    onClose()
  }

  return (
    <div ref={ref} className="absolute bottom-16 left-3 w-56 bg-[#2a2d35] rounded-xl border border-white/10 shadow-xl overflow-hidden z-50 animate-fade-in">
      <div className="p-2">
        <p className="text-[11px] text-gray-500 uppercase tracking-wider px-2 py-1 font-semibold">Set status</p>
        {STATUSES.map(s => (
          <button
            key={s.value}
            onClick={() => handleStatus(s.value)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors ${user?.status === s.value ? 'bg-white/5' : ''}`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${s.color} flex-shrink-0`} />
            <div className="text-left">
              <p className="text-sm text-white">{s.label}</p>
              <p className="text-xs text-gray-500">{s.desc}</p>
            </div>
            {user?.status === s.value && <span className="ml-auto text-brand-400 text-xs">✓</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
