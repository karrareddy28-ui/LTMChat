import { useState } from 'react'
import { format, isToday, isYesterday } from 'date-fns'
import { Pencil, Trash2, Smile, CornerDownRight, Check, X, Phone, PhoneMissed, PhoneOutgoing, Clock } from 'lucide-react'
import UserAvatar from './UserAvatar'
import { editMessage, deleteMessage, toggleReaction } from '../../services/socket'

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🎉', '🚀']

function formatTime(date) {
  const d = new Date(date)
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return `Yesterday ${format(d, 'h:mm a')}`
  return format(d, 'MMM d, h:mm a')
}

function groupReactions(reactions = []) {
  return reactions.reduce((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = { count: 0, users: [] }
    acc[r.emoji].count++
    acc[r.emoji].users.push(r.user?.name)
    return acc
  }, {})
}

export default function MessageItem({ msg, currentUserId, onReply }) {
  const [hovering, setHovering] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editVal, setEditVal] = useState(msg.content)
  const [showEmoji, setShowEmoji] = useState(false)

  const isOwn = msg.senderId === currentUserId
  const grouped = groupReactions(msg.reactions)

  const handleEdit = () => {
    if (!editVal.trim()) return
    editMessage({ messageId: msg.id, content: editVal.trim() })
    setEditing(false)
  }

  const handleDelete = () => {
    if (window.confirm('Delete this message?')) deleteMessage({ messageId: msg.id })
  }

  const handleReact = (emoji) => {
    toggleReaction({ messageId: msg.id, emoji })
    setShowEmoji(false)
  }

  if (msg.isDeleted) {
    return (
      <div className="px-4 py-1.5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 flex-shrink-0" />
          <p className="text-xs text-gray-600 italic">This message was deleted</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="px-4 py-1 group hover:bg-white/[0.02] transition-colors relative"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => { setHovering(false); setShowEmoji(false) }}
    >
      <div className={`flex items-start gap-3 ${isOwn ? 'flex-row-reverse text-right' : ''}`}>
        <div className="flex-shrink-0 mt-0.5">
          <UserAvatar user={msg.sender} size="sm" />
        </div>
        <div className={`flex-1 min-w-0 ${isOwn ? 'flex flex-col items-end' : ''}`}>
          <div className={`flex items-baseline gap-2 mb-0.5 ${isOwn ? 'flex-row-reverse' : ''}`}>
            <span className="text-sm font-medium text-white">{msg.sender?.name}</span>
            {msg.sender?.title && <span className="text-xs text-gray-600">{msg.sender.title}</span>}
            <span className="text-xs text-gray-600">{formatTime(msg.createdAt)}</span>
            {msg.isEdited && <span className="text-xs text-gray-600">(edited)</span>}
          </div>

          {editing ? (
            <div className="mt-1 w-full">
              <textarea
                className="w-full bg-[#2a2d35] border border-brand-500 rounded-lg px-3 py-2 text-sm text-gray-100 outline-none resize-none"
                value={editVal}
                onChange={e => setEditVal(e.target.value)}
                rows={2}
                autoFocus
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEdit() }
                  if (e.key === 'Escape') setEditing(false)
                }}
              />
              <div className={`flex items-center gap-2 mt-1.5 ${isOwn ? 'justify-end' : ''}`}>
                <button onClick={handleEdit} className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors">
                  <Check className="w-3 h-3" /> Save
                </button>
                <button onClick={() => setEditing(false)} className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors">
                  <X className="w-3 h-3" /> Cancel
                </button>
              </div>
            </div>
          ) : msg.type === 'CALL' ? (
            <div className={`mt-1 flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl px-5 py-3 shadow-xl backdrop-blur-md ${isOwn ? 'flex-row-reverse' : ''}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                msg.content.includes('Missed') ? 'bg-red-500/20 text-red-500' : 'bg-green-500/20 text-green-500'
              }`}>
                {msg.content.includes('Missed') ? <PhoneMissed className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
              </div>
              <div className={isOwn ? 'text-right' : ''}>
                <p className="text-sm font-semibold text-white mb-0.5">{msg.content}</p>
                <div className={`flex items-center gap-2 text-[10px] text-gray-500 ${isOwn ? 'justify-end' : ''}`}>
                  <Clock className="w-3 h-3" />
                  <span>{formatTime(msg.createdAt)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
              isOwn 
                ? 'bg-brand-600 text-white rounded-tr-none' 
                : 'bg-[#2a2d35] text-gray-200 rounded-tl-none border border-[#3f4451]'
            }`}>
              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
            </div>
          )}

          {msg.files?.length > 0 && (
            <div className={`mt-2 flex flex-wrap gap-2 ${isOwn ? 'justify-end' : ''}`}>
              {msg.files.map(f => (
                <a key={f.id} href={f.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-xs text-brand-400 hover:border-brand-500 transition-colors">
                  {f.mimeType?.startsWith('image/') ? (
                    <img src={f.url} alt={f.name} className="max-w-[200px] max-h-[150px] rounded-md object-contain" />
                  ) : (
                    <span className="truncate max-w-[200px]">📎 {f.name}</span>
                  )}
                </a>
              ))}
            </div>
          )}

          {Object.keys(grouped).length > 0 && (
            <div className={`flex flex-wrap gap-1 mt-2 ${isOwn ? 'justify-end' : ''}`}>
              {Object.entries(grouped).map(([emoji, data]) => (
                <button key={emoji} onClick={() => handleReact(emoji)} title={data.users.join(', ')}
                  className="flex items-center gap-1 bg-[#2a2d35] hover:bg-[#363a44] border border-[#3f4451] rounded-full px-2 py-0.5 text-xs text-gray-300 transition-colors">
                  <span>{emoji}</span><span className="text-gray-400">{data.count}</span>
                </button>
              ))}
            </div>
          )}

          {msg.replies?.length > 0 && (
            <button onClick={() => onReply && onReply(msg)}
              className="flex items-center gap-1.5 mt-2 text-xs text-brand-400 hover:text-brand-300 transition-colors">
              <CornerDownRight className="w-3 h-3" />
              {msg.replies.length} {msg.replies.length === 1 ? 'reply' : 'replies'}
            </button>
          )}
        </div>
      </div>

      {hovering && !editing && (
        <div className="absolute right-4 top-1 flex items-center gap-0.5 bg-[#22252d] border border-[#3f4451] rounded-lg px-1 py-0.5 shadow-lg z-10">
          <div className="relative">
            <button onClick={() => setShowEmoji(!showEmoji)}
              className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
              <Smile className="w-3.5 h-3.5" />
            </button>
            {showEmoji && (
              <div className="absolute bottom-full right-0 mb-1 bg-[#22252d] border border-[#3f4451] rounded-xl p-2 flex gap-1 shadow-2xl z-20">
                {QUICK_EMOJIS.map(em => (
                  <button key={em} onClick={() => handleReact(em)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-base transition-colors">{em}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => onReply && onReply(msg)}
            className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors" title="Reply">
            <CornerDownRight className="w-3.5 h-3.5" />
          </button>
          {isOwn && (
            <>
              <button onClick={() => { setEditing(true); setEditVal(msg.content) }}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-colors">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={handleDelete}
                className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-white/10 text-gray-500 hover:text-red-400 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
