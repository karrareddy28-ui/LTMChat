import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from '../components/Sidebar/Sidebar'
import ChannelView from '../components/Chat/ChannelView'
import DMView from '../components/Chat/DMView'
import WelcomeView from '../components/Chat/WelcomeView'
import MembersPage from './MembersPage'
import AdminPage from './AdminPage'
import TasksPage from './TasksPage'
import IncomingCallModal from '../components/Video/IncomingCallModal'
import ActiveCallOverlay from '../components/Video/ActiveCallOverlay'
import NotificationToast from '../components/NotificationToast'
import { useChatStore } from '../store/chatStore'
import { useUsersStore } from '../store/usersStore'
import { useCallStore } from '../store/callStore'
import { usePageTitle } from '../hooks/usePageTitle'

export default function MainLayout() {
  const { fetchChannels, fetchDMs } = useChatStore()
  const { fetchUsers } = useUsersStore()
  const { incomingCall, activeCall } = useCallStore()

  usePageTitle()

  useEffect(() => {
    fetchChannels()
    fetchDMs()
    fetchUsers()
  }, [])

  return (
    <div className="flex h-screen overflow-hidden bg-[#1a1d23]">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Routes>
          <Route path="/" element={<WelcomeView />} />
          <Route path="/channel/:id" element={<ChannelView />} />
          <Route path="/dm/:id" element={<DMView />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/tasks" element={<TasksPage />} />
        </Routes>
      </main>
      {incomingCall && <IncomingCallModal />}
      {activeCall && <ActiveCallOverlay />}
      <NotificationToast />
    </div>
  )
}
