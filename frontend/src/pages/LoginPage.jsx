import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { initSocket } from '../services/socket'

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', name: '', username: '', department: '', title: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuthStore()

  const handle = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = isRegister ? await register(form) : await login(form.email, form.password)
      initSocket(useAuthStore.getState().token)
    } catch (err) {
      const errorMsg = err.response?.data?.error;
      setError(typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : (errorMsg || 'Something went wrong'));
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#1a1d23] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 mb-4">
            <span className="text-white font-bold text-xl">L</span>
          </div>
          <h1 className="text-2xl font-semibold text-white">LTM Connect</h1>
          <p className="text-gray-400 text-sm mt-1">Internal team communication platform</p>
        </div>

        <div className="bg-[#22252d] rounded-2xl p-8 border border-white/5">
          <h2 className="text-lg font-medium text-white mb-6">
            {isRegister ? 'Create account' : 'Sign in to your workspace'}
          </h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handle} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Full Name</label>
                  <input
                    className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                    placeholder="Anand Mohan"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Username</label>
                  <input
                    className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                    placeholder="anand"
                    value={form.username}
                    onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Department</label>
                    <input
                      className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                      placeholder="Pint AI Labs"
                      value={form.department}
                      onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Title</label>
                    <input
                      className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                      placeholder="AI Video Lead"
                      value={form.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Email</label>
              <input
                type="email"
                className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                placeholder="you@ltm.in"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Password</label>
              <input
                type="password"
                className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium transition-colors mt-2"
            >
              {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-gray-500">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button onClick={() => setIsRegister(!isRegister)} className="text-brand-400 hover:text-brand-300 transition-colors">
              {isRegister ? 'Sign in' : 'Register'}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-gray-600 mt-4">
          Internal use only · Let's Talk Media
        </p>
      </div>
    </div>
  )
}
