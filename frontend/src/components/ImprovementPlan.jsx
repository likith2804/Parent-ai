import { useState } from 'react'
import { getImprovementPlan } from '../api/client'

export default function ImprovementPlan({ studentId, studentName }) {
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)

  const loadPlan = async () => {
    if (plan) { setOpen(true); return }
    setLoading(true)
    try {
      const data = await getImprovementPlan(studentId)
      setPlan(data.plan)
      setOpen(true)
    } catch {
      setPlan('Could not load improvement plan. Please try again.')
      setOpen(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={loadPlan}
        disabled={loading}
        className="w-full text-sm bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 font-medium py-2 px-3 rounded-xl transition disabled:opacity-50">
        {loading ? 'Generating plan...' : '4-Week Improvement Plan'}
      </button>

      {open && plan && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4"
          onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-800">Improvement Plan</h3>
                <p className="text-xs text-slate-400">{studentName} — 4 Week Plan</p>
              </div>
              <button onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
              {plan}
            </div>
          </div>
        </div>
      )}
    </>
  )
}