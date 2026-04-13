import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import MainLayout from './pages/MainLayout'
import LoginPage from './pages/LoginPage'
import { useEffect } from 'react'
import { initSocket } from './services/socket'

export default function App() {
  const { token, user, loadUser } = useAuthStore()

  useEffect(() => {
    if (token) {
      loadUser()
      initSocket(token)
    }
  }, [token])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={!token ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/*" element={token ? <MainLayout /> : <Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}
