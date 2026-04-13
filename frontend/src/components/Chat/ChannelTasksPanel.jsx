import { useEffect, useState } from 'react'
import { Plus, X, Calendar, ClipboardList, Paperclip } from 'lucide-react'
import api from '../../services/api'
import { useTaskStore } from '../../store/taskStore'
import { useAuthStore } from '../../store/authStore'
import UserAvatar from './UserAvatar'

const COLUMNS = [
  { key: 'TODO',        label: 'To Do',      dot: 'bg-gray-400' },
  { key: 'IN_PROGRESS', label: 'In Progress', dot: 'bg-yellow-400' },
  { key: 'DONE',        label: 'Done',        dot: 'bg-green-400' }
]

const PRIORITY_STYLE = {
  LOW:    'text-green-400 bg-green-400/10 border-green-400/20',
  MEDIUM: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  HIGH:   'text-red-400 bg-red-400/10 border-red-400/20'
}

const NEXT_STATUS = {
  TODO:        [{ value: 'IN_PROGRESS', label: 'Start' }],
  IN_PROGRESS: [{ value: 'DONE', label: 'Complete' }, { value: 'TODO', label: 'Reopen' }],
  DONE:        [{ value: 'TODO', label: 'Reopen' }]
}

export default function ChannelTasksPanel({ channelId, members, onClose }) {
  const { channelTasks, fetchChannelTasks, createTask, updateTask, deleteTask } = useTaskStore()
  const { user } = useAuthStore()

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', assigneeId: '', priority: 'MEDIUM', dueDate: '', fileIds: [] })
  const [tempFiles, setTempFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isChannelAdmin = members?.find(m => m.user?.id === user?.id)?.isAdmin || user?.role === 'ADMIN'
  const tasks = channelTasks[channelId] || []

  useEffect(() => {
    fetchChannelTasks(channelId)
  }, [channelId])

  const grouped = COLUMNS.reduce((acc, col) => {
    acc[col.key] = tasks.filter(t => t.status === col.key)
    return acc
  }, {})

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createTask({ ...form, channelId, assigneeId: form.assigneeId || null })
      setForm({ title: '', description: '', assigneeId: '', priority: 'MEDIUM', dueDate: '', fileIds: [] })
      setTempFiles([])
      setShowCreate(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handleFileChange = async (e) => {
    const selected = Array.from(e.target.files)
    if (!selected.length) return
    setUploading(true)
    try {
      const formData = new FormData()
      selected.forEach(f => formData.append('files', f))
      const { data } = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setTempFiles(prev => [...prev, ...data])
      setForm(f => ({ ...f, fileIds: [...f.fileIds, ...data.map(x => x.id)] }))
    } catch (err) {
      console.error('Upload failed:', err)
    } finally {
      setUploading(false)
    }
  }

  const removeFile = (id) => {
    setTempFiles(prev => prev.filter(f => f.id !== id))
    setForm(f => ({ ...f, fileIds: f.fileIds.filter(fid => fid !== id) }))
  }

  return (
    <div className="w-72 border-l border-white/5 bg-[#1e2128] flex flex-col flex-shrink-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-3.5 h-3.5 text-brand-400" />
          <p className="text-xs font-medium text-gray-300">Tasks</p>
          <span className="text-[10px] text-gray-600 bg-white/5 px-1.5 py-0.5 rounded-full">{tasks.length}</span>
        </div>
        <div className="flex items-center gap-1">
          {isChannelAdmin && (
            <button onClick={() => setShowCreate(true)}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 text-gray-500 hover:text-brand-400 transition-colors"
              title="Assign task">
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Task columns */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
        {COLUMNS.map(col => (
          <div key={col.key}>
            <div className="flex items-center gap-1.5 px-1 mb-1.5">
              <div className={`w-2 h-2 rounded-full ${col.dot}`} />
              <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">{col.label}</span>
              <span className="ml-auto text-[10px] text-gray-700">{grouped[col.key]?.length || 0}</span>
            </div>
            <div className="space-y-1.5">
              {grouped[col.key]?.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  currentUser={user}
                  isChannelAdmin={isChannelAdmin}
                  onStatusChange={(id, status) => updateTask(id, { status })}
                  onDelete={(id) => deleteTask(id, channelId)}
                />
              ))}
              {grouped[col.key]?.length === 0 && (
                <p className="text-[10px] text-gray-700 px-1 py-2">No tasks</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Task Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#22252d] rounded-2xl border border-white/10 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h3 className="text-white font-medium text-sm">Assign Task</h3>
              <button onClick={() => setShowCreate(false)} className="text-gray-500 hover:text-gray-300 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Task Title *</label>
                <input
                  className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors"
                  placeholder="What needs to be done?"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  required autoFocus
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Description</label>
                <textarea
                  className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500 transition-colors resize-none"
                  placeholder="Add more details..."
                  rows={2}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Assign To</label>
                  <select
                    className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
                    value={form.assigneeId}
                    onChange={e => setForm(f => ({ ...f, assigneeId: e.target.value }))}
                  >
                    <option value="">Whole Group</option>
                    {members?.map(m => (
                      <option key={m.user?.id} value={m.user?.id}>{m.user?.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Priority</label>
                  <select
                    className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
                    value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Due Date</label>
                <input
                  type="date"
                  className="w-full bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-brand-500 transition-colors"
                  value={form.dueDate}
                  onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                />
              </div>

              {/* Attachments */}
              <div>
                <label className="block text-xs text-gray-400 mb-1.5 flex items-center justify-between">
                  Attachments
                  <label className="text-brand-400 hover:text-brand-300 transition-colors cursor-pointer flex items-center gap-1 font-medium">
                    <Paperclip className="w-3 h-3" />
                     {uploading ? 'Uploading...' : 'Add Files'}
                    <input type="file" multiple className="hidden" onChange={handleFileChange} disabled={uploading} />
                  </label>
                </label>
                {tempFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tempFiles.map(f => (
                      <div key={f.id} className="flex items-center gap-1 bg-white/5 border border-white/5 rounded-lg px-2 py-1 text-[9px] text-gray-300">
                        <span className="truncate max-w-[80px]">{f.name}</span>
                        <button type="button" onClick={() => removeFile(f.id)} className="text-gray-500 hover:text-red-400">
                          <X className="w-2 h-2" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-gray-300 py-2 rounded-lg text-sm transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                  {submitting ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function TaskCard({ task, currentUser, isChannelAdmin, onStatusChange, onDelete }) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE'

  return (
    <div className="bg-[#22252d] border border-white/5 rounded-lg p-2.5 hover:border-white/10 transition-colors group">
      <div className="flex items-start justify-between gap-1.5 mb-1">
        <p className={`text-[11px] font-medium text-white leading-snug flex-1 ${task.status === 'DONE' ? 'line-through opacity-50' : ''}`}>
          {task.title}
        </p>
        <span className={`text-[8px] px-1 py-0.5 rounded-full border font-medium flex-shrink-0 uppercase tracking-wide ${PRIORITY_STYLE[task.priority]}`}>
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="text-[10px] text-gray-500 mb-1.5 line-clamp-2">{task.description}</p>
      )}

      {task.files?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {task.files.map(f => (
            <a 
              key={f.id} 
              href={f.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 bg-white/5 border border-white/5 rounded-md px-1 py-0.5 text-[8px] text-brand-400 hover:border-brand-500 transition-colors max-w-full"
            >
              <Paperclip className="w-2 h-2" />
              <span className="truncate">{f.name}</span>
            </a>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-white/5">
        <div className="flex items-center gap-1.5">
          {task.assignee ? (
            <div className="flex items-center gap-1">
              <UserAvatar user={task.assignee} size="xs" />
              <span className="text-[9px] text-gray-500">{task.assignee.name?.split(' ')[0]}</span>
            </div>
          ) : (
            <span className="text-[9px] text-gray-600 italic">Whole group</span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-0.5 text-[9px] ${isOverdue ? 'text-red-400' : 'text-gray-600'}`}>
              <Calendar className="w-2 h-2" />
              {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {NEXT_STATUS[task.status]?.map(s => (
            <button key={s.value} onClick={() => onStatusChange(task.id, s.value)}
              className="text-[8px] px-1 py-0.5 rounded-full bg-white/5 hover:bg-brand-600/30 text-gray-500 hover:text-brand-300 border border-white/5 transition-colors">
              {s.label}
            </button>
          ))}
          {isChannelAdmin && (
            <button onClick={() => onDelete(task.id)}
              className="w-4 h-4 flex items-center justify-center text-gray-700 hover:text-red-400 transition-colors">
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
