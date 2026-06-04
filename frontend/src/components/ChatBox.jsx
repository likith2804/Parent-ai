import { useState, useRef, useEffect } from 'react'
import { streamMessage } from '../api/client'
import SuggestedQuestions from './SuggestedQuestions'

export default function ChatBox({ studentName, sgaStudentId = null }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi! I'm ParentAI. Ask me anything about ${studentName}'s performance, attendance, or progress.`
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return

    const userMsg = { role: 'user', content: msg }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setSuggestions([])

    setMessages(prev => [...prev, { role: 'assistant', content: '' }])

    const history = newMessages.slice(-10).map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content
    }))

    try {
      await streamMessage(
        msg,
        history,
        (chunk) => {
          setMessages(prev => {
            const updated = [...prev]
            updated[updated.length - 1] = {
              role: 'assistant',
              content: updated[updated.length - 1].content + chunk
            }
            return updated
          })
        },
        (qs) => setSuggestions(qs),
        sgaStudentId
      )
    } catch {
      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          role: 'assistant',
          content: 'Something went wrong. Please try again.'
        }
        return updated
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[520px]">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
        <p className="font-semibold text-slate-700 text-sm">Chat about {studentName}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 chat-scroll min-h-0">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words
              ${msg.role === 'user'
                ? 'bg-indigo-500 text-white rounded-br-sm'
                : 'bg-slate-100 text-slate-700 rounded-bl-sm'
              }`}>
              {msg.content}
              {loading && i === messages.length - 1 && msg.role === 'assistant' && (
                <span className="inline-block w-1.5 h-4 bg-slate-400 ml-0.5 animate-pulse rounded-sm align-middle"></span>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {!loading && suggestions.length > 0 && (
        <SuggestedQuestions questions={suggestions} onSelect={handleSend} />
      )}

      <div className="px-4 py-3 border-t border-slate-100 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
          placeholder="Ask about attendance, marks, behavior..."
          className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-200 transition"
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
          className="bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition">
          Send
        </button>
      </div>
    </div>
  )
}