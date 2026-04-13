import { useAuthStore } from '../../store/authStore'
import { useChatStore } from '../../store/chatStore'
import { useNavigate } from 'react-router-dom'

export default function WelcomeView() {
  const { user } = useAuthStore()
  const { channels } = useChatStore()
  const navigate = useNavigate()
  const general = channels.find(c => c.name === 'general')

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center mx-auto mb-5">
          <span className="text-white font-bold text-2xl">L</span>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">Welcome back, {user?.name?.split(' ')[0]}</h2>
        <p className="text-gray-500 text-sm mb-6">Pick up where you left off — jump into a channel or start a conversation.</p>
        {general && (
          <button onClick={() => navigate(`/channel/${general.id}`)} className="btn-primary px-6 py-2.5 text-sm">
            Open #general
          </button>
        )}
      </div>
    </div>
  )
}
