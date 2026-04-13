import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Video, VideoOff, PhoneOff, Maximize2, Minimize2, Monitor, MonitorOff } from 'lucide-react'
import { useCallStore } from '../../store/callStore'
import { useAuthStore } from '../../store/authStore'
import { useUsersStore } from '../../store/usersStore'
import { endCall as emitEndCall, sendWebRTCOffer, sendWebRTCAnswer, sendICECandidate, getSocket } from '../../services/socket'
import api from '../../services/api'
import UserAvatar from '../Chat/UserAvatar'

function RemoteVideo({ stream, userId }) {
  const videoRef = useRef(null)
  const { getUserById } = useUsersStore()
  const remoteUser = getUserById(userId)

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream
  }, [stream])

  return (
    <div className="relative bg-[#22252d] rounded-2xl overflow-hidden flex items-center justify-center min-h-[200px]">
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      {!stream && (
        <div className="absolute inset-0 flex items-center justify-center">
          <UserAvatar user={remoteUser} size="xl" />
        </div>
      )}
      <div className="absolute bottom-3 left-3 bg-black/50 rounded-lg px-2 py-1">
        <span className="text-white text-xs font-medium">{remoteUser?.name || 'Participant'}</span>
      </div>
    </div>
  )
}

export default function ActiveCallOverlay() {
  const { activeCall, localStream, setLocalStream, addRemoteStream, removeRemoteStream,
    remoteStreams, isMuted, isVideoOff, toggleMute, toggleVideo, endCall: stopCall } = useCallStore()
  const { user } = useAuthStore()
  const localVideoRef = useRef(null)
  const peerConnections = useRef({})
  const screenTrackRef = useRef(null)
  const [minimized, setMinimized] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const isVideo = activeCall?.type === 'VIDEO'

  useEffect(() => {
    if (!activeCall) return
    startMedia()
    const socket = getSocket()
    if (!socket) return

    const handleOffer = async ({ fromId, offer }) => {
      const pc = await createPeerConnection(fromId, false)
      await pc.setRemoteDescription(offer)
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      sendWebRTCAnswer({ targetId: fromId, answer, callId: activeCall.callId })
    }

    const handleAnswer = async ({ fromId, answer }) => {
      const pc = peerConnections.current[fromId]
      if (pc) await pc.setRemoteDescription(answer)
    }

    const handleICE = async ({ fromId, candidate }) => {
      const pc = peerConnections.current[fromId]
      if (pc) await pc.addIceCandidate(candidate)
    }

    const handleAccepted = ({ accepterId }) => {
      createPeerConnection(accepterId, true)
    }

    socket.on('webrtc:offer', handleOffer)
    socket.on('webrtc:answer', handleAnswer)
    socket.on('webrtc:ice-candidate', handleICE)
    socket.on('call:accepted', handleAccepted)

    return () => {
      socket.off('webrtc:offer', handleOffer)
      socket.off('webrtc:answer', handleAnswer)
      socket.off('webrtc:ice-candidate', handleICE)
      socket.off('call:accepted', handleAccepted)
    }
  }, [activeCall?.callId])

  useEffect(() => {
    if (localVideoRef.current && localStream && isVideo) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream, isVideo])

  const startMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true })
      setLocalStream(stream)
      // Removed the unsafe timeout; createPeerConnection now waits for the stream
    } catch (err) {
      console.error('Media access error:', err)
    }
  }

  const createPeerConnection = async (targetId, isInitiator) => {
    if (peerConnections.current[targetId]) return peerConnections.current[targetId]

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    })
    peerConnections.current[targetId] = pc

    // Helper to wait for localStream to be available in the store
    const getStream = () => {
      return new Promise((resolve) => {
        const s = useCallStore.getState().localStream
        if (s) return resolve(s)
        const interval = setInterval(() => {
          const s2 = useCallStore.getState().localStream
          if (s2) {
            clearInterval(interval)
            resolve(s2)
          }
        }, 100)
      })
    }

    const stream = await getStream()
    stream.getTracks().forEach(track => pc.addTrack(track, stream))

    pc.ontrack = (e) => { if (e.streams[0]) addRemoteStream(targetId, e.streams[0]) }
    pc.onicecandidate = (e) => {
      if (e.candidate) sendICECandidate({ targetId, candidate: e.candidate, callId: activeCall.callId })
    }
    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        removeRemoteStream(targetId)
      }
    }

    if (isInitiator) {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      sendWebRTCOffer({ targetId, offer, callId: activeCall.callId })
    }
    return pc
  }

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const screenTrack = screenStream.getVideoTracks()[0]
      screenTrackRef.current = screenTrack

      // Replace video track in all active peer connections
      Object.values(peerConnections.current).forEach(pc => {
        const videoSender = pc.getSenders().find(s => s.track?.kind === 'video')
        if (videoSender) videoSender.replaceTrack(screenTrack)
      })

      // Show screen in local preview
      if (localVideoRef.current) {
        const previewStream = new MediaStream([screenTrack])
        localVideoRef.current.srcObject = previewStream
      }

      setIsScreenSharing(true)

      // Auto-stop when user clicks browser's "Stop sharing" button
      screenTrack.onended = () => stopScreenShare()
    } catch (err) {
      if (err.name !== 'NotAllowedError') console.error('Screen share error:', err)
    }
  }

  const stopScreenShare = () => {
    if (!screenTrackRef.current) return
    screenTrackRef.current.stop()
    screenTrackRef.current = null

    // Restore camera video track in all peer connections
    const cameraTrack = localStream?.getVideoTracks()[0]
    Object.values(peerConnections.current).forEach(pc => {
      const videoSender = pc.getSenders().find(s => s.track?.kind === 'video')
      if (videoSender && cameraTrack) videoSender.replaceTrack(cameraTrack)
    })

    // Restore camera in local preview
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }

    setIsScreenSharing(false)
  }

  const handleEnd = async () => {
    // Stop screen share if active
    if (screenTrackRef.current) {
      screenTrackRef.current.stop()
      screenTrackRef.current = null
    }
    Object.values(peerConnections.current).forEach(pc => pc.close())
    peerConnections.current = {}
    emitEndCall({ callId: activeCall.callId, participants: Object.keys(remoteStreams) })
    try { await api.post(`/calls/${activeCall.callId}/leave`) } catch {}
    stopCall()
  }

  const remoteEntries = Object.entries(remoteStreams)

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-[90]">
        <div className="bg-[#22252d] rounded-2xl border border-white/10 shadow-2xl p-3 flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-sm text-white">{isVideo ? 'Video' : 'Voice'} call active</span>
          <button onClick={() => setMinimized(false)} className="text-gray-400 hover:text-white transition-colors ml-1">
            <Maximize2 className="w-4 h-4" />
          </button>
          <button onClick={handleEnd} className="w-7 h-7 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-colors">
            <PhoneOff className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-[#0f1117] z-[90] flex flex-col">
      <div className="flex-1 p-4 overflow-hidden" style={{
        display: 'grid',
        gridTemplateColumns: remoteEntries.length > 1 ? 'repeat(2, 1fr)' : '1fr',
        gap: '8px'
      }}>
        {remoteEntries.length === 0 ? (
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="w-24 h-24 rounded-full bg-brand-600/20 border-2 border-brand-500/30 flex items-center justify-center mx-auto mb-4 animate-pulse">
                <UserAvatar user={user} size="xl" />
              </div>
              <p className="text-white text-lg font-medium">Calling...</p>
              <p className="text-gray-500 text-sm mt-1">Waiting for others to join</p>
            </div>
          </div>
        ) : (
          remoteEntries.map(([uid, stream]) => (
            <RemoteVideo key={uid} stream={stream} userId={uid} />
          ))
        )}
      </div>

      {isVideo && (
        <div className="absolute top-4 right-4 w-40 h-28 rounded-xl overflow-hidden border-2 border-white/10 bg-black shadow-2xl">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          {isVideoOff && (
            <div className="absolute inset-0 bg-[#1a1d23] flex items-center justify-center">
              <UserAvatar user={user} size="sm" />
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-center gap-4 py-6 bg-[#1a1d23] border-t border-white/5 flex-shrink-0">
        <button onClick={toggleMute}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-red-500 hover:bg-red-400' : 'bg-white/10 hover:bg-white/20'}`}>
          {isMuted ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
        </button>
        {isVideo && (
          <button onClick={toggleVideo}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isVideoOff ? 'bg-red-500 hover:bg-red-400' : 'bg-white/10 hover:bg-white/20'}`}>
            {isVideoOff ? <VideoOff className="w-5 h-5 text-white" /> : <Video className="w-5 h-5 text-white" />}
          </button>
        )}
        {isVideo && (
          <button onClick={isScreenSharing ? stopScreenShare : startScreenShare}
            title={isScreenSharing ? 'Stop sharing screen' : 'Share screen'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isScreenSharing ? 'bg-brand-600 hover:bg-brand-500' : 'bg-white/10 hover:bg-white/20'}`}>
            {isScreenSharing ? <MonitorOff className="w-5 h-5 text-white" /> : <Monitor className="w-5 h-5 text-white" />}
          </button>
        )}
        <button onClick={handleEnd}
          className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center transition-colors">
          <PhoneOff className="w-6 h-6 text-white" />
        </button>
        <button onClick={() => setMinimized(true)}
          className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
          <Minimize2 className="w-5 h-5 text-white" />
        </button>
      </div>
    </div>
  )
}
