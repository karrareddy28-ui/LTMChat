import { create } from 'zustand'

export const useCallStore = create((set) => ({
  activeCall: null,
  incomingCall: null,
  localStream: null,
  remoteStreams: {},
  isMuted: false,
  isVideoOff: false,

  setActiveCall: (call) => set({ activeCall: call }),
  setIncomingCall: (call) => set({ incomingCall: call }),
  setLocalStream: (stream) => set({ localStream: stream }),

  addRemoteStream: (userId, stream) =>
    set(s => ({ remoteStreams: { ...s.remoteStreams, [userId]: stream } })),

  removeRemoteStream: (userId) =>
    set(s => {
      const { [userId]: _, ...rest } = s.remoteStreams
      return { remoteStreams: rest }
    }),

  toggleMute: () => set(s => {
    if (s.localStream) {
      s.localStream.getAudioTracks().forEach(t => { t.enabled = s.isMuted })
    }
    return { isMuted: !s.isMuted }
  }),

  toggleVideo: () => set(s => {
    if (s.localStream) {
      s.localStream.getVideoTracks().forEach(t => { t.enabled = s.isVideoOff })
    }
    return { isVideoOff: !s.isVideoOff }
  }),

  endCall: () => set(s => {
    s.localStream?.getTracks().forEach(t => t.stop())
    return { activeCall: null, localStream: null, remoteStreams: {}, isMuted: false, isVideoOff: false }
  }),

  clearIncoming: () => set({ incomingCall: null })
}))
