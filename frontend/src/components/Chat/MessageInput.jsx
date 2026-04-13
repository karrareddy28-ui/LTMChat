import { useState, useRef, useCallback, useEffect } from 'react'
import { Paperclip, Send, Smile } from 'lucide-react'
import { sendMessage, startTyping, stopTyping } from '../../services/socket'
import api from '../../services/api'

const EMOJIS = ['👍', '❤️', '😂', '🔥', '🎉', '👏', '🚀', '💡', '✅', '⚡', '🎯', '💪']

export default function MessageInput({ channelId, dmId, placeholder = 'Message...' }) {
  const [value, setValue] = useState('')
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const textRef = useRef(null)
  const typingTimer = useRef(null)
  const isTyping = useRef(false)

  const handleType = useCallback((e) => {
    setValue(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'

    if (!isTyping.current) {
      isTyping.current = true
      startTyping({ channelId, dmId })
    }
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => {
      isTyping.current = false
      stopTyping({ channelId, dmId })
    }, 1500)
  }, [channelId, dmId])

  useEffect(() => {
    return () => {
      clearTimeout(typingTimer.current)
      if (isTyping.current) stopTyping({ channelId, dmId })
    }
  }, [channelId, dmId])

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
      setFiles(prev => [...prev, ...data])
    } catch (err) {
      console.error('Upload failed:', err)
    } finally {
      setUploading(false)
    }
  }

  const handleSend = () => {
    if (!value.trim() && !files.length) return
    sendMessage({
      channelId,
      dmId,
      content: value.trim(),
      fileIds: files.map(f => f.id)
    })
    setValue('')
    setFiles([])
    if (textRef.current) {
      textRef.current.style.height = 'auto'
    }
    isTyping.current = false
    stopTyping({ channelId, dmId })
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const addEmoji = (emoji) => {
    setValue(v => v + emoji)
    setShowEmoji(false)
    textRef.current?.focus()
  }

  return (
    <div className="px-4 pb-4">
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 px-1">
          {files.map(f => (
            <div key={f.id} className="flex items-center gap-1.5 bg-[#2a2d35] border border-[#3f4451] rounded-lg px-2.5 py-1.5 text-xs text-gray-300">
              <span className="truncate max-w-[120px]">{f.name}</span>
              <button onClick={() => setFiles(p => p.filter(x => x.id !== f.id))} className="text-gray-500 hover:text-red-400 transition-colors">×</button>
            </div>
          ))}
        </div>
      )}

      <div className="relative bg-[#2a2d35] border border-[#3f4451] rounded-xl focus-within:border-brand-500 transition-colors">
        <textarea
          ref={textRef}
          rows={1}
          className="w-full bg-transparent px-4 pt-3 pb-3 text-sm text-gray-100 placeholder-gray-500 outline-none resize-none pr-24"
          placeholder={placeholder}
          value={value}
          onChange={handleType}
          onKeyDown={handleKey}
          style={{ minHeight: '46px', maxHeight: '120px' }}
        />
        <div className="absolute right-2 bottom-2 flex items-center gap-1">
          <div className="relative">
            <button
              onClick={() => setShowEmoji(!showEmoji)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/10 transition-colors"
            >
              <Smile className="w-4 h-4" />
            </button>
            {showEmoji && (
              <div className="absolute bottom-full right-0 mb-2 bg-[#22252d] border border-[#3f4451] rounded-xl p-2 grid grid-cols-6 gap-1 shadow-2xl z-50">
                {EMOJIS.map(em => (
                  <button key={em} onClick={() => addEmoji(em)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-base transition-colors">
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/10 transition-colors cursor-pointer">
            <Paperclip className="w-4 h-4" />
            <input type="file" multiple className="hidden" onChange={handleFileChange} />
          </label>

          <button
            onClick={handleSend}
            disabled={(!value.trim() && !files.length) || uploading}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
