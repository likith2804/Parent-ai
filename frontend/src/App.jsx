import React, { useState, useEffect, useRef } from 'react';
import { Send, User, Bot, Loader2, FileText, AlertTriangle, CheckCircle, Clock, LogOut } from 'lucide-react';

const API_URL = 'http://127.0.0.1:5000';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [summary, setSummary] = useState(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const messagesEndRef = useRef(null);

  // Student Auth State
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [student, setStudent] = useState(null);
  const [isStudentSet, setIsStudentSet] = useState(false);
  const [loginInput, setLoginInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const savedId = localStorage.getItem('studentId');
    const savedName = localStorage.getItem('studentName');
    const savedStudent = localStorage.getItem('student');
    if (savedId && savedName && savedStudent) {
      setStudentId(savedId);
      setStudentName(savedName);
      setStudent(JSON.parse(savedStudent));
      setIsStudentSet(true);
      setMessages([
        {
          id: 1,
          sender: 'ai',
          text: `Hi ${savedName}'s parent 👋 How can I help you?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    }
    setIsCheckingSession(false);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginInput.trim()) return;
    
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_URL}/student/${loginInput}`);
      if (!response.ok) {
        throw new Error('Invalid Student ID. Please try again.');
      }
      const data = await response.json();
      
      localStorage.setItem('studentId', loginInput);
      localStorage.setItem('studentName', data.student.name);
      localStorage.setItem('student', JSON.stringify(data.student));
      
      setStudentId(loginInput);
      setStudentName(data.student.name);
      setStudent(data.student);
      setMessages([
        {
          id: 1,
          sender: 'ai',
          text: `Hi ${data.student.name}'s parent 👋 How can I help you?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
      setIsStudentSet(true);
    } catch (error) {
      setLoginError(error.message || 'Failed to connect. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('studentId');
    localStorage.removeItem('studentName');
    localStorage.removeItem('student');
    setStudentId('');
    setStudentName('');
    setStudent(null);
    setIsStudentSet(false);
    setLoginInput('');
    setMessages([]);
    setSummary(null);
  };

  const handleSendMessage = async (text) => {
    if (!text.trim()) return;

    const newUserMessage = {
      id: Date.now(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, student_id: studentId }),
      });

      const data = await response.json();

      const newAiMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: data.reply || data.error || "Sorry, I couldn't process that.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, newAiMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: '⚠️ Network error. Please check if the backend is running.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleGetSummary = async () => {
    setIsLoadingSummary(true);
    try {
      const response = await fetch(`${API_URL}/summary?student_id=${studentId}`);
      const data = await response.json();
      setSummary(data.summary || data.error);
    } catch (error) {
      setSummary('⚠️ Failed to load summary.');
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const quickSuggestions = [
    "How is my child doing?",
    "Why is performance low?",
    "What should improve?"
  ];

  if (isCheckingSession) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!isStudentSet) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 font-sans text-slate-800 p-4 transition-opacity duration-500 ease-in-out">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100 animate-in fade-in zoom-in-95 duration-500">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center shadow-inner">
              <Bot className="w-8 h-8 text-indigo-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">Welcome to ParentAI</h2>
          <p className="text-center text-slate-500 mb-8 text-sm">Enter your child's Student ID to continue</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="text"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder="Student ID (e.g., 101)"
                className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100/50 text-slate-800 rounded-xl py-3.5 px-4 outline-none transition-all shadow-sm"
                disabled={isLoggingIn}
              />
            </div>
            
            {loginError && (
              <div className="text-rose-500 text-sm font-medium flex items-center gap-2 bg-rose-50 p-3 rounded-lg border border-rose-100">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn || !loginInput.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white py-3.5 rounded-xl font-medium transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Fetching student data...
                </>
              ) : (
                'Continue'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800 animate-in fade-in duration-700 ease-out">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col hidden md:flex shadow-sm z-10">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            ParentAI
          </h2>
          <p className="text-sm text-slate-500 mt-1">Your child’s performance, simplified</p>
        </div>
        
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="mb-6 space-y-3">
            <button 
              onClick={handleGetSummary}
              disabled={isLoadingSummary}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-medium transition-all shadow-sm active:scale-95 disabled:opacity-70"
            >
              {isLoadingSummary ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
              {isLoadingSummary ? 'Generating...' : 'Get Weekly Summary'}
            </button>
            <button 
              onClick={handleLogout}
              className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-medium transition-all shadow-sm active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              Change Student
            </button>
          </div>

          {summary && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-sm text-slate-700 leading-relaxed shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
              <h3 className="font-semibold text-indigo-900 mb-2 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-indigo-600" />
                Weekly Insights
              </h3>
              <p className="whitespace-pre-wrap">{summary}</p>
            </div>
          )}

          {student && (
            <div className="mt-8 space-y-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Highlights</h3>
              
              {student.attendance < 75 && (
                <div className="flex items-start gap-3 p-3 bg-rose-50 border border-rose-100 rounded-lg text-sm shadow-sm hover:shadow transition-shadow">
                  <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-rose-900">Attendance Alert</p>
                    <p className="text-rose-700 mt-0.5">⚠️ Attendance Alert: {student.attendance}% (Needs attention)</p>
                  </div>
                </div>
              )}

              {student.pending_tasks && student.pending_tasks.length > 0 && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-lg text-sm shadow-sm hover:shadow transition-shadow">
                  <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-900">Pending Tasks</p>
                    <p className="text-amber-700 mt-0.5">📌 {student.pending_tasks.length} assignments due</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative bg-slate-50">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center shadow-inner">
                <Bot className="w-6 h-6 text-indigo-600" />
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <div>
              <h1 className="font-bold text-slate-800 text-lg">ParentAI Assistant</h1>
              <p className="text-xs text-green-600 font-medium">Online</p>
            </div>
          </div>
          
          {/* Mobile Change Student Button */}
          <button 
            onClick={handleLogout}
            className="md:hidden flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-50/80 bg-blend-overlay">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out`}
              >
                <div className={`flex gap-3 max-w-[85%] sm:max-w-[75%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${msg.sender === 'user' ? 'bg-indigo-100' : 'bg-white border border-slate-200'}`}>
                    {msg.sender === 'user' ? <User className="w-5 h-5 text-indigo-600" /> : <Bot className="w-5 h-5 text-indigo-600" />}
                  </div>
                  
                  <div className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    <div 
                      className={`px-4 py-3 rounded-2xl shadow-sm text-[15px] leading-relaxed ${
                        msg.sender === 'user' 
                          ? 'bg-indigo-600 text-white rounded-tr-none shadow-indigo-200' 
                          : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none whitespace-pre-wrap'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1.5 mx-1 font-medium">{msg.timestamp}</span>
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start animate-in fade-in duration-300">
                <div className="flex gap-3 max-w-[85%]">
                  <div className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm">
                    <Bot className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="bg-white border border-slate-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1.5 h-[46px]">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-white/90 backdrop-blur-md border-t border-slate-200 p-4">
          <div className="max-w-3xl mx-auto">
            {/* Quick Suggestions */}
            <div className="flex flex-wrap gap-2 mb-3">
              {quickSuggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(suggestion)}
                  className="text-xs font-medium bg-white border border-indigo-100 text-indigo-700 hover:bg-indigo-50 hover:border-indigo-200 px-3 py-1.5 rounded-full transition-all shadow-sm active:scale-95"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputValue);
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about your child's performance..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100/50 text-slate-800 rounded-full py-3.5 pl-5 pr-14 outline-none transition-all placeholder:text-slate-400 shadow-sm"
                disabled={isTyping}
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-md active:scale-90"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
