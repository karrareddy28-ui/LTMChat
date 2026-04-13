import { useState } from 'react'
import { Phone, Video, ChevronDown } from 'lucide-react'
import { useCallStore } from '../../store/callStore'
import { useAuthStore } from '../../store/authStore'
import { initiateCall } from '../../services/socket'
import api from '../../services/api'

export default function CallButton({ peerId, dmId, channelId, participantIds = [] }) {
  const [showMenu, setShowMenu] = useState(false)
  const { setActiveCall, setLocalStream, activeCall } = useCallStore()
  const { user } = useAuthStore()

  const startCall = async (callType) => {
    setShowMenu(false)
    if (activeCall) return alert('You are already in a call.')

    try {
      const constraints = { audio: true, ...(callType === 'VIDEO' ? { video: true } : {}) }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setLocalStream(stream)

      const { data } = await api.post('/calls/initiate', {
        type: callType,
        ...(dmId ? { directMessageId: dmId } : {}),
        ...(channelId ? { channelId } : {})
      })

      const targets = participantIds.filter(id => id !== user.id)
      targets.forEach(targetId => {
        initiateCall({ targetId, callType, dmId, channelId, callId: data.id })
      })

      if (peerId) {
        initiateCall({ targetId: peerId, callType, dmId, channelId, callId: data.id })
      }

      setActiveCall({
        callId: data.id,
        callType,
        peerId: peerId || null,
        dmId,
        channelId,
        status: 'calling',
        isInitiator: true
      })
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        alert('Please allow camera/microphone access to make calls.')
      } else {
        console.error('Call error:', err)
      }
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center">
        <button
          onClick={() => startCall('VOICE')}
          className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
          title="Voice call"
        >
          <Phone size={17} />
        </button>
        <button
          onClick={() => startCall('VIDEO')}
          className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
          title="Video call"
        >
          <Video size={17} />
        </button>
      </div>
    </div>
  )
}
