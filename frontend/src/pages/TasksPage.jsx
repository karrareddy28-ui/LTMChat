import { useState, useEffect } from 'react'
import { Plus, Calendar, X, ClipboardList, Paperclip } from 'lucide-react'
import api from '../services/api'
import { useTaskStore } from '../store/taskStore'
import { useUsersStore } from '../store/usersStore'
import { useAuthStore } from '../store/authStore'
import UserAvatar from '../components/Chat/UserAvatar'

const COLUMNS = [
  { key: 'TODO',        label: 'To Do',       dot: 'bg-gray-400' },
  { key: 'IN_PROGRESS', label: 'In Progress',  dot: 'bg-yellow-400' },
  { key: 'DONE',        label: 'Done',         dot: 'bg-green-400' }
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

export default function TasksPage() {
  const { tasks, fetchTasks, createTask, updateTask, deleteTask } = useTaskStore()
  const { users } = useUsersStore()
  const { user } = useAuthStore()
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', assigneeId: '', priority: 'MEDIUM', dueDate: '', fileIds: [] })
  const [tempFiles, setTempFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'mine'

  useEffect(() => { fetchTasks() }, [])

  const visibleTasks = filter === 'mine'
    ? tasks.filter(t => t.assigneeId === user?.id || t.creatorId === user?.id)
    : tasks

  const grouped = COLUMNS.reduce((acc, col) => {
    acc[col.key] = visibleTasks.filter(t => t.status === col.key)
    return acc
  }, {})

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createTask(form)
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
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 flex-shrink-0 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-4 h-4 text-brand-400" />
          <div>
            <h1 className="text-white font-semibold text-sm">Tasks</h1>
            <p className="text-[10px] text-gray-600">{visibleTasks.length} task{visibleTasks.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#2a2d35] border border-[#3f4451] rounded-lg overflow-hidden">
            {['all', 'mine'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs transition-colors capitalize ${filter === f ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
                {f === 'all' ? 'All Tasks' : 'My Tasks'}
              </button>
            ))}
          </div>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 bg-brand-600 hover:bg-brand-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors">
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-4 p-5 h-full" style={{ minWidth: '700px' }}>
          {COLUMNS.map(col => (
            <div key={col.key} className="flex-1 flex flex-col min-w-[220px]">
              <div className="flex items-center gap-2 mb-3 px-1">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${col.dot}`} />
                <span className="text-xs font-medium text-gray-300">{col.label}</span>
                <span className="ml-auto text-[10px] text-gray-600 bg-white/5 px-1.5 py-0.5 rounded-full">
                  {grouped[col.key]?.length || 0}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {grouped[col.key]?.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    currentUser={user}
                    onStatusChange={(id, status) => updateTask(id, { status })}
                    onDelete={(id) => deleteTask(id, null)}
                  />
                ))}
                {grouped[col.key]?.length === 0 && (
                  <div className="text-center py-8 text-gray-700 text-xs">No tasks</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#22252d] rounded-2xl border border-white/10 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h3 className="text-white font-medium text-sm">Create Task</h3>
              <button onClick={() => setShowCreate(false)} className="text-gray-500 hover:text-gray-300 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Title *</label>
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
                  rows={3}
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
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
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
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tempFiles.map(f => (
                      <div key={f.id} className="flex items-center gap-1.5 bg-white/5 border border-white/5 rounded-lg px-2 py-1 text-[10px] text-gray-300">
                        <span className="truncate max-w-[100px]">{f.name}</span>
                        <button type="button" onClick={() => removeFile(f.id)} className="text-gray-500 hover:text-red-400">
                          <X className="w-2.5 h-2.5" />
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
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function TaskCard({ task, currentUser, onStatusChange, onDelete }) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE'
  const canDelete = currentUser?.id === task.creatorId || currentUser?.role === 'ADMIN'

  return (
    <div className="bg-[#22252d] border border-white/5 rounded-xl p-3 hover:border-white/10 transition-colors group">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className={`text-xs font-medium text-white leading-snug flex-1 ${task.status === 'DONE' ? 'line-through opacity-50' : ''}`}>
          {task.title}
        </p>
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium flex-shrink-0 uppercase tracking-wide ${PRIORITY_STYLE[task.priority]}`}>
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="text-[11px] text-gray-500 mb-2 line-clamp-2 leading-relaxed">{task.description}</p>
      )}

      {task.files?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2 mt-1">
          {task.files.map(f => (
            <a 
              key={f.id} 
              href={f.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 bg-white/5 border border-white/5 rounded-md px-1.5 py-0.5 text-[9px] text-brand-400 hover:border-brand-500 transition-colors max-w-full"
            >
              <Paperclip className="w-2 h-2" />
              <span className="truncate">{f.name}</span>
            </a>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
        <div className="flex items-center gap-2">
          {task.assignee ? (
            <div className="flex items-center gap-1">
              <UserAvatar user={task.assignee} size="xs" />
              <span className="text-[10px] text-gray-500">{task.assignee.name?.split(' ')[0]}</span>
            </div>
          ) : (
            <span className="text-[10px] text-gray-700">Unassigned</span>
          )}
          {task.dueDate && (
            <span className={`flex items-center gap-0.5 text-[10px] ${isOverdue ? 'text-red-400' : 'text-gray-600'}`}>
              <Calendar className="w-2.5 h-2.5" />
              {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {NEXT_STATUS[task.status]?.map(s => (
            <button key={s.value} onClick={() => onStatusChange(task.id, s.value)}
              className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 hover:bg-brand-600/30 text-gray-500 hover:text-brand-300 border border-white/5 transition-colors">
              {s.label}
            </button>
          ))}
          {canDelete && (
            <button onClick={() => onDelete(task.id)}
              className="w-4 h-4 flex items-center justify-center text-gray-700 hover:text-red-400 transition-colors ml-0.5">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      <p className="text-[9px] text-gray-700 mt-1">by {task.creator?.name}</p>
    </div>
  )
}
