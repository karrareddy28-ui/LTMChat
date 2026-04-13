import { useEffect, useRef, useState, useCallback } from 'react'
import MessageItem from './MessageItem'
import { useAuthStore } from '../../store/authStore'
import { useUsersStore } from '../../store/usersStore'
import { useChatStore } from '../../store/chatStore'
import { ChevronUp, ArrowDown } from 'lucide-react'
import api from '../../services/api'

export default function MessageList({ messages = [], roomKey, onReply, channelId, dmId }) {
  const { user } = useAuthStore()
  const { getUserById } = useUsersStore()
  const { typingUsers, addMessage } = useChatStore()
  const bottomRef = useRef(null)
  const containerRef = useRef(null)
  const prevLenRef = useRef(messages.length)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [showScrollBtn, setShowScrollBtn] = useState(false)

  const typingSet = typingUsers[roomKey] || new Set()
  const typingIds = [...typingSet].filter(id => id !== user?.id)

  // Scroll to bottom on new messages (only if already near bottom)
  useEffect(() => {
    if (messages.length > prevLenRef.current) {
      const container = containerRef.current
      if (container) {
        const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150
        if (nearBottom) scrollToBottom('smooth')
      }
      prevLenRef.current = messages.length
    }
  }, [messages.length])

  // Initial scroll to bottom
  useEffect(() => {
    scrollToBottom('instant')
    prevLenRef.current = messages.length
    setHasMore(true)
  }, [roomKey])

  const scrollToBottom = (behavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior })
  }

  const handleScroll = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200
    setShowScrollBtn(!nearBottom)
    // Trigger load more when near top
    if (container.scrollTop < 100 && hasMore && !loadingMore) {
      loadMore()
    }
  }, [hasMore, loadingMore])

  const loadMore = useCallback(async () => {
    if (!messages.length || loadingMore || !hasMore) return
    setLoadingMore(true)
    const oldest = messages[0]
    const container = containerRef.current
    const prevScrollHeight = container?.scrollHeight || 0

    try {
      const url = channelId
        ? `/messages/channel/${channelId}?before=${encodeURIComponent(oldest.createdAt)}&limit=40`
        : `/dm/${dmId}/messages?before=${encodeURIComponent(oldest.createdAt)}&limit=40`
      const { data } = await api.get(url)

      if (data.length < 40) setHasMore(false)

      if (data.length > 0) {
        // Prepend messages to store
        const { messages: current } = useChatStore.getState()
        const key = channelId || dmId
        const updated = [...data, ...(current[key] || [])]
        useChatStore.setState(s => ({ messages: { ...s.messages, [key]: updated } }))

        // Maintain scroll position
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevScrollHeight
          }
        })
      }
    } catch (err) {
      console.error('Load more error:', err)
    } finally {
      setLoadingMore(false)
    }
  }, [messages, channelId, dmId, loadingMore, hasMore])

  if (!messages.length) {
    return (
      <div className="flex-1 flex items-center justify-center flex-col gap-2 text-gray-600">
        <div className="w-12 h-12 rounded-full bg-[#2a2d35] flex items-center justify-center mb-1">
          <span className="text-xl">💬</span>
        </div>
        <p className="text-sm">No messages yet</p>
        <p className="text-xs">Be the first to say something!</p>
      </div>
    )
  }

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={containerRef}
        className="h-full overflow-y-auto py-4 messages-scroll"
        onScroll={handleScroll}
      >
        {/* Load more indicator */}
        {loadingMore && (
          <div className="flex items-center justify-center py-4">
            <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!hasMore && messages.length >= 40 && (
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="flex-1 h-px bg-white/5" />
            <span className="text-xs text-gray-600">Beginning of conversation</span>
            <div className="flex-1 h-px bg-white/5" />
          </div>
        )}

        {/* Message groups */}
        {messages.map((msg, i) => {
          const prevMsg = messages[i - 1]
          const isGrouped = prevMsg &&
            prevMsg.senderId === msg.senderId &&
            (new Date(msg.createdAt) - new Date(prevMsg.createdAt)) < 5 * 60 * 1000

          if (isGrouped && !msg.isDeleted) {
            return (
              <div key={msg.id} className="px-4 py-0.5 group hover:bg-white/[0.02] transition-colors relative">
                <div className="flex items-start gap-3">
                  <div className="w-8 flex-shrink-0 flex items-center justify-end">
                    <span className="text-[10px] text-gray-700 opacity-0 group-hover:opacity-100 transition-opacity">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    {!msg.isDeleted ? (
                      <MentionText content={msg.content} currentUserId={user?.id} />
                    ) : (
                      <p className="text-xs text-gray-600 italic">This message was deleted</p>
                    )}
                    {msg.files?.length > 0 && <FileAttachments files={msg.files} />}
                    {msg.reactions?.length > 0 && <ReactionBubbles reactions={msg.reactions} messageId={msg.id} />}
                  </div>
                </div>
              </div>
            )
          }

          return (
            <MessageItem
              key={msg.id}
              msg={msg}
              currentUserId={user?.id}
              onReply={onReply}
            />
          )
        })}

        {/* Typing indicator */}
        {typingIds.length > 0 && (
          <div className="px-4 py-2 flex items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-gray-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <span className="text-xs text-gray-500">
              {typingIds.map(id => getUserById(id)?.name || 'Someone').join(', ')}
              {typingIds.length === 1 ? ' is' : ' are'} typing...
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-[#2a2d35] border border-[#3f4451] shadow-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#363a44] transition-all z-10"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

// Highlight @mentions in message text
function MentionText({ content, currentUserId }) {
  if (!content) return null
  const parts = content.split(/(@[a-zA-Z0-9_]+)/g)
  return (
    <p className="text-sm text-gray-200 whitespace-pre-wrap break-words leading-relaxed">
      {parts.map((part, i) => {
        if (part.startsWith('@')) {
          return (
            <span key={i} className="text-brand-400 font-medium cursor-pointer hover:text-brand-300 transition-colors">
              {part}
            </span>
          )
        }
        return part
      })}
    </p>
  )
}

function FileAttachments({ files }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {files.map(f => (
        <a key={f.id} href={f.url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-2 bg-[#2a2d35] border border-[#3f4451] rounded-lg px-3 py-2 text-xs text-brand-400 hover:border-brand-500 transition-colors">
          {f.mimeType?.startsWith('image/')
            ? <img src={f.url} alt={f.name} className="max-w-[200px] max-h-[150px] rounded-md object-contain" />
            : <span className="truncate max-w-[200px]">📎 {f.name}</span>
          }
        </a>
      ))}
    </div>
  )
}

function ReactionBubbles({ reactions, messageId }) {
  const grouped = reactions.reduce((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = { count: 0, users: [] }
    acc[r.emoji].count++
    acc[r.emoji].users.push(r.user?.name)
    return acc
  }, {})

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {Object.entries(grouped).map(([emoji, data]) => (
        <span key={emoji} title={data.users.join(', ')}
          className="flex items-center gap-1 bg-[#2a2d35] border border-[#3f4451] rounded-full px-2 py-0.5 text-xs text-gray-300">
          <span>{emoji}</span><span className="text-gray-400">{data.count}</span>
        </span>
      ))}
    </div>
  )
}
