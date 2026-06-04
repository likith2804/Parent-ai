import { useEffect, useState } from 'react'
import { getDashboard } from '../api/client'
import RiskBadge from './RiskBadge'

export default function Dashboard({ onSelectStudent }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="text-center py-12 text-slate-400 text-sm">Loading dashboard...</div>
  )

  if (!data) return (
    <div className="text-center py-12 text-red-400 text-sm">Failed to load dashboard. Is the backend running?</div>
  )

  return (
    <div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-red-500">{data.high_risk_count}</p>
          <p className="text-xs text-red-400 mt-1">High Risk</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-yellow-500">{data.medium_risk_count}</p>
          <p className="text-xs text-yellow-400 mt-1">Medium Risk</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-green-500">{data.low_risk_count}</p>
          <p className="text-xs text-green-400 mt-1">Low Risk</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-slate-500 font-medium">Student</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Attendance</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Marks</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Pending</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Risk</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((s, i) => (
              <tr key={s.id} className={`border-b border-slate-100 hover:bg-slate-50 transition ${i % 2 === 0 ? '' : 'bg-slate-50/30'}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold flex items-center justify-center">
                      {s.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <span className="font-medium text-slate-700">{s.name}</span>
                  </div>
                </td>
                <td className={`px-4 py-3 text-center font-medium ${s.attendance < 75 ? 'text-red-500' : 'text-green-600'}`}>
                  {s.attendance}%
                </td>
                <td className={`px-4 py-3 text-center font-medium ${s.marks < 70 ? 'text-red-500' : 'text-green-600'}`}>
                  {s.marks}
                </td>
                <td className="px-4 py-3 text-center text-slate-600">
                  {s.pending_tasks.length}
                </td>
                <td className="px-4 py-3 text-center">
                  <RiskBadge risk={s.risk} />
                </td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => onSelectStudent(s.id)}
                    className="text-xs text-indigo-500 hover:text-indigo-700 font-medium transition">
                    View →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}