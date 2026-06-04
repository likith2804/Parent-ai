import { useState, useEffect } from 'react'
import { verifyToken, getMyStudent, getSummary, getRiskExplanation } from './api/client'
import LoginPage from './pages/LoginPage'
import StudentCard from './components/StudentCard'
import ChatBox from './components/ChatBox'
import Dashboard from './components/Dashboard'

export default function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [view, setView] = useState('home')
  const [studentData, setStudentData] = useState(null)
  const [risk, setRisk] = useState(null)
  const [modal, setModal] = useState(null)
  const [sgaSelectedStudent, setSgaSelectedStudent] = useState(null)

  // Check existing token on load
  useEffect(() => {
    const checkAuth = async () => {
      const saved = localStorage.getItem('parentai_user')
      const token = localStorage.getItem('parentai_token')
      if (saved && token) {
        const result = await verifyToken()
        if (result?.valid) {
          const u = JSON.parse(saved)
          setUser(u)
          if (u.role === 'parent') {
            loadMyStudent()
          }
        } else {
          localStorage.removeItem('parentai_token')
          localStorage.removeItem('parentai_user')
        }
      }
      setAuthChecked(true)
    }
    checkAuth()
  }, [])

  const loadMyStudent = async () => {
    try {
      const data = await getMyStudent()
      if (data.student) {
        setStudentData(data.student)
        setRisk(data.risk)
      }
    } catch {}
  }

  const handleLogin = (u) => {
    setUser(u)
    if (u.role === 'parent') {
      loadMyStudent()
      setView('home')
    } else {
      setView('dashboard')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('parentai_token')
    localStorage.removeItem('parentai_user')
    setUser(null)
    setStudentData(null)
    setRisk(null)
    setView('home')
  }

  const handleSummary = async (sid = null) => {
    try {
      const data = await getSummary(sid)
      setModal({ title: `Weekly Summary — ${data.student_name}`, content: data.summary })
    } catch {
      setModal({ title: 'Error', content: 'Could not load summary.' })
    }
  }

  const handleRisk = async (sid) => {
    try {
      const data = await getRiskExplanation(sid)
      setModal({ title: `Risk Explanation — ${data.student_name}`, content: data.explanation })
    } catch {
      setModal({ title: 'Error', content: 'Could not load risk details.' })
    }
  }

  // Loading state while checking auth
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400 text-sm">Loading...</div>
      </div>
    )
  }

  // Not logged in
  if (!user) return <LoginPage onLogin={handleLogin} />

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">P</span>
            </div>
            <div>
              <h1 className="font-bold text-slate-800 text-lg leading-none">ParentAI</h1>
              <p className="text-xs text-slate-400">School Performance Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user.role === 'sga' && (
              <nav className="flex gap-2">
                <button onClick={() => setView('dashboard')}
                  className={`text-sm px-4 py-2 rounded-xl font-medium transition
                    ${view === 'dashboard' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                  Dashboard
                </button>
                <button onClick={() => setView('sgachat')}
                  className={`text-sm px-4 py-2 rounded-xl font-medium transition
                    ${view === 'sgachat' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                  Student Chat
                </button>
              </nav>
            )}

            <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-700">{user.name}</p>
                <p className="text-xs text-slate-400 capitalize">{user.role}</p>
              </div>
              <button onClick={handleLogout}
                className="text-xs text-slate-400 hover:text-red-500 bg-slate-50 hover:bg-red-50 px-3 py-1.5 rounded-lg transition">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">

        {/* PARENT VIEW */}
        {user.role === 'parent' && studentData && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-800">
                Welcome, {user.name}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Here's the latest on {studentData.name}'s performance
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <StudentCard
                student={studentData}
                risk={risk}
                onSummary={() => handleSummary()}
                onRisk={() => handleRisk(studentData.id)}
              />
              <ChatBox
                studentName={studentData.name}
              />
            </div>
          </div>
        )}

        {/* SGA DASHBOARD */}
        {user.role === 'sga' && view === 'dashboard' && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-800">SGA Dashboard</h2>
              <p className="text-sm text-slate-400 mt-1">Overview of all students and risk levels</p>
            </div>
            <Dashboard
              onSelectStudent={(id, name) => {
                setSgaSelectedStudent({ id, name })
                setView('sgachat')
              }}
            />
          </div>
        )}

        {/* SGA STUDENT CHAT */}
        {user.role === 'sga' && view === 'sgachat' && (
          <div>
            <div className="mb-6 flex items-center gap-3">
              <button onClick={() => setView('dashboard')}
                className="text-sm text-slate-400 hover:text-slate-600 transition">
                ← Back
              </button>
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {sgaSelectedStudent ? `Chat — ${sgaSelectedStudent.name}` : 'Select a student'}
                </h2>
                <p className="text-sm text-slate-400 mt-0.5">SGA view</p>
              </div>
            </div>
            {sgaSelectedStudent && (
              <ChatBox
                studentName={sgaSelectedStudent.name}
                sgaStudentId={sgaSelectedStudent.id}
              />
            )}
          </div>
        )}

      </main>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4"
          onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">{modal.title}</h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{modal.content}</p>
          </div>
        </div>
      )}
    </div>
  )
}