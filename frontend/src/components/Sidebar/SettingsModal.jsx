import { useState, useRef } from 'react'
import { X, User, Bell, Shield, Upload, Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import api from '../../services/api'
import UserAvatar from '../Chat/UserAvatar'

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield }
]

function ProfileTab({ user, onUpdate }) {
  const [form, setForm] = useState({ name: user?.name || '', title: user?.title || '', department: user?.department || '', statusMsg: user?.statusMsg || '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef(null)
  const { updateUser } = useAuthStore()

  const save = async () => {
    setSaving(true)
    try {
      const { data } = await api.put('/users/me', form)
      updateUser(data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {}
    setSaving(false)
  }

  const uploadAvatar = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const fd = new FormData()
    fd.append('avatar', file)
    const { data } = await api.post('/users/me/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    updateUser({ avatar: data.avatar })
  }

  return (
    <div className="space-y-5">
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <UserAvatar user={user} size="xl" />
          <button onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-brand-600 hover:bg-brand-500 flex items-center justify-center transition-colors border-2 border-[#22252d]">
            <Upload className="w-3 h-3 text-white" />
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
        </div>
        <div>
          <p className="text-sm font-medium text-white">{user?.name}</p>
          <p className="text-xs text-gray-500">@{user?.username}</p>
          <button onClick={() => fileRef.current?.click()} className="text-xs text-brand-400 hover:text-brand-300 transition-colors mt-1">
            Change photo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Display Name</label>
          <input className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
            value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Job Title</label>
          <input className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
            placeholder="AI Video Lead" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Department</label>
          <input className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
            placeholder="Pint AI Labs" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Status Message</label>
          <input className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
            placeholder="In a meeting..." value={form.statusMsg} onChange={e => setForm(f => ({ ...f, statusMsg: e.target.value }))} />
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="btn-primary py-2.5 px-5 rounded-lg text-sm disabled:opacity-50">
        {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Changes'}
      </button>
    </div>
  )
}

function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    desktopNotifs: true,
    mentionsOnly: false,
    soundEnabled: true,
    dmNotifs: true
  })

  const Toggle = ({ id, label, desc }) => (
    <div className="flex items-center justify-between py-3 border-b border-white/5">
      <div>
        <p className="text-sm text-white">{label}</p>
        {desc && <p className="text-xs text-gray-500 mt-0.5">{desc}</p>}
      </div>
      <button onClick={() => setPrefs(p => ({ ...p, [id]: !p[id] }))}
        className={`w-10 h-5.5 rounded-full transition-colors relative flex-shrink-0 ${prefs[id] ? 'bg-brand-600' : 'bg-gray-600'}`}
        style={{ height: '22px', width: '40px' }}>
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${prefs[id] ? 'translate-x-[20px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  )

  return (
    <div>
      <Toggle id="desktopNotifs" label="Desktop Notifications" desc="Show browser notifications for new messages" />
      <Toggle id="dmNotifs" label="Direct Message Alerts" desc="Always notify for DMs regardless of other settings" />
      <Toggle id="mentionsOnly" label="Mentions Only" desc="Only notify when you're @mentioned" />
      <Toggle id="soundEnabled" label="Notification Sound" desc="Play a sound for new notifications" />
    </div>
  )
}

function SecurityTab() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState(null)

  const changePassword = async () => {
    if (form.newPassword !== form.confirm) { setMsg({ error: 'Passwords do not match' }); return }
    if (form.newPassword.length < 8) { setMsg({ error: 'Password must be at least 8 characters' }); return }
    try {
      await api.put('/users/me/password', { currentPassword: form.currentPassword, newPassword: form.newPassword })
      setMsg({ success: 'Password updated successfully' })
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      setMsg({ error: err.response?.data?.error || 'Failed to update password' })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Current Password</label>
        <input type={show ? 'text' : 'password'} className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
          value={form.currentPassword} onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))} />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1.5">New Password</label>
        <input type={show ? 'text' : 'password'} className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
          value={form.newPassword} onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))} />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1.5">Confirm New Password</label>
        <input type={show ? 'text' : 'password'} className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
          value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))} />
      </div>
      <button onClick={() => setShow(!show)} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors">
        {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        {show ? 'Hide' : 'Show'} passwords
      </button>
      {msg && (
        <p className={`text-xs px-3 py-2 rounded-lg ${msg.error ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
          {msg.error || msg.success}
        </p>
      )}
      <button onClick={changePassword} className="btn-primary py-2.5 px-5 rounded-lg text-sm">
        Update Password
      </button>
    </div>
  )
}

export default function SettingsModal({ onClose }) {
  const [tab, setTab] = useState('profile')
  const { user } = useAuthStore()

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70] p-4">
      <div className="bg-[#22252d] rounded-2xl w-full max-w-2xl border border-white/10 shadow-2xl overflow-hidden flex" style={{ height: '520px' }}>
        {/* Sidebar */}
        <div className="w-48 bg-[#1e2128] border-r border-white/5 flex-shrink-0 py-4">
          <p className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider px-4 mb-2">Settings</p>
          {TABS.map(t => {
            const Icon = t.icon
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${tab === t.id ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}>
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0">
            <h2 className="text-white font-medium text-sm">{TABS.find(t => t.id === tab)?.label}</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6">
            {tab === 'profile' && <ProfileTab user={user} />}
            {tab === 'notifications' && <NotificationsTab />}
            {tab === 'security' && <SecurityTab />}
          </div>
        </div>
      </div>
    </div>
  )
}
