import RiskBadge from './RiskBadge'
import ImprovementPlan from './ImprovementPlan'

export default function StudentCard({ student, risk, onSummary, onRisk }) {
  if (!student) return null

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
            {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div>
            <p className="font-semibold text-slate-800">{student.name}</p>
            <p className="text-xs text-slate-400">Student ID: {student.id}</p>
          </div>
        </div>
        <RiskBadge risk={risk} />
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-slate-50 rounded-xl p-3 text-center">
          <p className="text-xs text-slate-400 mb-1">Attendance</p>
          <p className={`text-lg font-bold ${student.attendance < 75 ? 'text-red-500' : 'text-green-600'}`}>
            {student.attendance}%
          </p>
        </div>
        <div className="bg-slate-50 rounded-xl p-3 text-center">
          <p className="text-xs text-slate-400 mb-1">Marks</p>
          <p className={`text-lg font-bold ${student.marks < 70 ? 'text-red-500' : 'text-green-600'}`}>
            {student.marks}/100
          </p>
        </div>
        <div className="bg-slate-50 rounded-xl p-3 text-center">
          <p className="text-xs text-slate-400 mb-1">Pending</p>
          <p className={`text-lg font-bold ${student.pending_tasks?.length > 0 ? 'text-yellow-500' : 'text-green-600'}`}>
            {student.pending_tasks?.length || 0}
          </p>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-3 mb-4">
        <p className="text-xs text-slate-400 mb-1">Behavior</p>
        <p className="text-sm text-slate-600">{student.behavior}</p>
      </div>

      {student.pending_tasks?.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-slate-400 mb-2">Pending Tasks</p>
          <div className="flex flex-wrap gap-2">
            {student.pending_tasks.map((task, i) => (
              <span key={i} className="text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-2 py-1 rounded-full">
                {task}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2 mb-2">
        <button onClick={onSummary}
          className="flex-1 text-sm bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-medium py-2 px-3 rounded-xl transition">
          Weekly Summary
        </button>
        <button onClick={onRisk}
          className="flex-1 text-sm bg-slate-50 hover:bg-slate-100 text-slate-600 font-medium py-2 px-3 rounded-xl transition">
          Risk Details
        </button>
      </div>

      <ImprovementPlan studentId={student.id} studentName={student.name} />
    </div>
  )
}