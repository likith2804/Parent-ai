const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
function getToken() {
  return localStorage.getItem('parentai_token')
}

function authHeaders() {
  const token = getToken()
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  }
}

export async function login(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Login failed')
  return data
}

export async function verifyToken() {
  const token = getToken()
  if (!token) return null
  const res = await fetch(`${BASE_URL}/auth/verify`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  if (!res.ok) return null
  return res.json()
}

export async function getMyStudent() {
  const res = await fetch(`${BASE_URL}/student/me`, {
    headers: authHeaders()
  })
  if (!res.ok) throw new Error('Failed to load student')
  return res.json()
}

export async function sendMessage(message, chatHistory, studentId = null) {
  const body = { message, chat_history: chatHistory }
  if (studentId) body.student_id = studentId

  const res = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error('Failed to get response')
  return res.json()
}

export async function streamMessage(message, chatHistory, onChunk, onSuggestions, studentId = null) {
  const body = { message, chat_history: chatHistory }
  if (studentId) body.student_id = studentId

  const res = await fetch(`${BASE_URL}/chat/stream`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body)
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Stream failed: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let isSuggestionsNext = false

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()

    for (const line of lines) {
      if (line.startsWith('event: suggestions')) {
        isSuggestionsNext = true
        continue
      }
      if (line.startsWith('event: done')) {
        isSuggestionsNext = false
        continue
      }
      if (line.startsWith('data: ')) {
        const chunk = line.slice(6)
        if (chunk === '[DONE]') return
        if (isSuggestionsNext) {
          try {
            const suggestions = JSON.parse(chunk)
            if (Array.isArray(suggestions)) onSuggestions(suggestions)
          } catch {}
          isSuggestionsNext = false
        } else {
          onChunk(chunk)
        }
      }
    }
  }
}

export async function getSummary(studentId = null) {
  const url = studentId
    ? `${BASE_URL}/summary?student_id=${studentId}`
    : `${BASE_URL}/summary`
  const res = await fetch(url, { headers: authHeaders() })
  if (!res.ok) {
    if (res.status === 401) throw new Error('Session expired. Please log in again.')
    throw new Error('Failed to get summary')
  }
  return res.json()
}

export async function getImprovementPlan(studentId = null) {
  const url = studentId
    ? `${BASE_URL}/improvement-plan?student_id=${studentId}`
    : `${BASE_URL}/improvement-plan`
  const res = await fetch(url, { headers: authHeaders() })
  if (!res.ok) {
    if (res.status === 401) throw new Error('Session expired. Please log in again.')
    throw new Error('Failed to get improvement plan')
  }
  return res.json()
}

export async function getRiskExplanation(studentId) {
  const res = await fetch(`${BASE_URL}/risk/${studentId}`, {
    headers: authHeaders()
  })
  if (!res.ok) {
    if (res.status === 401) throw new Error('Session expired. Please log in again.')
    throw new Error('Failed to get risk explanation')
  }
  return res.json()
}

export async function getDashboard() {
  const res = await fetch(`${BASE_URL}/dashboard`, {
    headers: authHeaders()
  })
  if (!res.ok) {
    if (res.status === 401) throw new Error('Session expired. Please log in again.')
    throw new Error('Failed to load dashboard')
  }
  return res.json()
}