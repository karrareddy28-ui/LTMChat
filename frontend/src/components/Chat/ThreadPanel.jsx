import { useState } from 'react'
import { X } from 'lucide-react'
import UserAvatar from './UserAvatar'
import { format } from 'date-fns'
import { sendMessage } from '../../services/socket'
import { Send } from 'lucide-react'

export default function ThreadPanel({ msg, onClose, channelId, dmId }) {
  const [reply, setReply] = useState('')

  const handleReply = () => {
    if (!reply.trim()) return
    sendMessage({ channelId, dmId, content: reply.trim(), parentId: msg.id })
    setReply('')
  }

  return (
    <div className="w-80 border-l border-white/5 bg-[#1e2128] flex flex-col flex-shrink-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <h3 className="text-sm font-medium text-white">Thread</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Original message */}
        <div className="p-3 bg-[#22252d] rounded-xl border border-white/5">
          <div className="flex items-start gap-2.5">
            <UserAvatar user={msg.sender} size="xs" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-xs font-medium text-white">{msg.sender?.name}</span>
                <span className="text-[10px] text-gray-600">{format(new Date(msg.createdAt), 'h:mm a')}</span>
              </div>
              <p className="text-xs text-gray-300 whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        </div>

        {/* Replies */}
        {msg.replies?.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex-1 h-px bg-white/5" />
              <span className="text-xs text-gray-600">{msg.replies.length} {msg.replies.length === 1 ? 'reply' : 'replies'}</span>
              <div className="flex-1 h-px bg-white/5" />
            </div>
            <div className="space-y-3">
              {msg.replies.map(r => (
                <div key={r.id} className="flex items-start gap-2.5">
                  <UserAvatar user={r.sender} size="xs" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-xs font-medium text-white">{r.sender?.name}</span>
                      <span className="text-[10px] text-gray-600">{format(new Date(r.createdAt), 'h:mm a')}</span>
                    </div>
                    <p className="text-xs text-gray-300 whitespace-pre-wrap">{r.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Reply input */}
      <div className="p-3 border-t border-white/5">
        <div className="flex items-end gap-2 bg-[#2a2d35] border border-[#3f4451] rounded-xl px-3 py-2 focus-within:border-brand-500 transition-colors">
          <textarea
            rows={1}
            className="flex-1 bg-transparent text-sm text-gray-100 placeholder-gray-600 outline-none resize-none"
            placeholder="Reply in thread..."
            value={reply}
            onChange={e => setReply(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleReply() } }}
            style={{ minHeight: '22px', maxHeight: '80px' }}
          />
          <button onClick={handleReply} disabled={!reply.trim()}
            className="w-7 h-7 flex items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white transition-colors flex-shrink-0">
            <Send className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  )
}
