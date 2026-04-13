import { Phone, PhoneOff, Video } from 'lucide-react'
import { useCallStore } from '../../store/callStore'
import { useUsersStore } from '../../store/usersStore'
import { acceptCall, declineCall } from '../../services/socket'

export default function IncomingCallModal() {
  const { incomingCall, clearIncoming, setActiveCall } = useCallStore()
  const { getUserById } = useUsersStore()
  if (!incomingCall) return null

  const caller = getUserById(incomingCall.callerId)
  const isVideo = incomingCall.callType === 'VIDEO'

  const handleAccept = () => {
    acceptCall({ callerId: incomingCall.callerId, callId: incomingCall.callId })
    setActiveCall({ callId: incomingCall.callId, type: incomingCall.callType, dmId: incomingCall.dmId, channelId: incomingCall.channelId, isInitiator: false, peerId: incomingCall.callerId })
    clearIncoming()
  }

  const handleDecline = () => {
    declineCall({ callerId: incomingCall.callerId, callId: incomingCall.callId })
    clearIncoming()
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
      <div className="bg-[#22252d] rounded-3xl p-8 border border-white/10 shadow-2xl w-full max-w-xs text-center">
        <div className="w-20 h-20 rounded-full bg-brand-600/20 border-2 border-brand-500/30 flex items-center justify-center mx-auto mb-4 animate-pulse">
          {isVideo ? <Video className="w-8 h-8 text-brand-400" /> : <Phone className="w-8 h-8 text-green-400" />}
        </div>
        <p className="text-white font-semibold text-lg mb-1">{caller?.name || 'Someone'}</p>
        <p className="text-gray-500 text-sm mb-8">Incoming {isVideo ? 'video' : 'voice'} call...</p>
        <div className="flex items-center justify-center gap-6">
          <button onClick={handleDecline} className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-colors">
            <PhoneOff className="w-6 h-6 text-white" />
          </button>
          <button onClick={handleAccept} className="w-14 h-14 rounded-full bg-green-500 hover:bg-green-400 flex items-center justify-center transition-colors">
            {isVideo ? <Video className="w-6 h-6 text-white" /> : <Phone className="w-6 h-6 text-white" />}
          </button>
        </div>
        <p className="text-xs text-gray-600 mt-6">Decline · Accept</p>
      </div>
    </div>
  )
}
