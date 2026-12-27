import React from 'react';
import { X, CheckCircle2, Clock, TrendingUp, Star } from 'lucide-react';
import type { StudentPerformance } from '../utils/globalState';
import type { StudentWithCoordinator } from '../types';

function msToTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatMark(mark: number) {
  if (mark <= 39) return { text: `${Math.round(mark)}%`, color: 'text-red-600 bg-red-50' };
  if (mark <= 69) return { text: `${Math.round(mark)}%`, color: 'text-amber-600 bg-amber-50' };
  return { text: `${Math.round(mark)}%`, color: 'text-green-600 bg-green-50' };
}

function wellnessTag(rating: number | null) {
  if (rating === null || rating === undefined) return (
    <span className="inline-flex px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs font-bold uppercase tracking-wide">
      No rating
    </span>
  );
  if (rating <= 2) return (
    <span className="inline-flex px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wide">
      Rating ${rating}/5
    </span>
  );
  if (rating === 3) return (
    <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-xs font-bold uppercase tracking-wide">
      Rating ${rating}/5
    </span>
  );
  return (
    <span className="inline-flex px-2 py-0.5 rounded-full bg-green-50 text-green-600 text-xs font-bold uppercase tracking-wide">
      Rating ${rating}/5
    </span>
  );
}

interface StudentMarkViewProps {
  student: StudentWithCoordinator;
  perf: StudentPerformance;
  coordinatorFullName?: string;
  onClose: () => void;
}

export const StudentMarkView: React.FC<StudentMarkViewProps> = ({
  student,
  perf,
  coordinatorFullName,
  onClose,
}) => {
  const latest = perf.latestSubmission;
  const markSummary = perf.totalSubmissions === 0 ? null : {
    average: perf.averageMark,
    wellness: perf.latestWellnessRating,
    subjects: perf.subjects.filter((s) => s.mark > 0),
    lastDate: perf.lastMarkDate,
  };

  const name = `${student.first_name} ${student.last_name}`.trim();
  const cohortLabel = student.cohort || 'No cohort';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2 h-6 bg-blue-600 rounded-full" />
            <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
              {name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cohort</span>
              <span className="font-bold text-gray-900">{cohortLabel}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email</span>
              <span className="font-medium text-gray-800">{student.email}</span>
            </div>
            {coordinatorFullName && (
              <div className="flex items-center gap-2 text-gray-600">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Coordinator</span>
                <span className="font-medium text-gray-800">{coordinatorFullName}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Submissions</span>
              <span className="text-2xl font-bold text-blue-600">{perf.totalSubmissions}</span>
            </div>
            <div className="bg-[#EAF3FB] border border-blue-100 rounded-xl p-4 flex items-center justify-between">
              <div className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-tight">
                Avg mark
              </div>
              <span className="text-2xl font-bold text-blue-600">
                {markSummary?.average !== undefined && markSummary.average !== null
                  ? `${markSummary.average.toFixed(0)}%`
                  : '—'}
              </span>
            </div>
            <div className="bg-[#EAF3FB] border border-blue-100 rounded-xl p-4 flex items-center justify-between">
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Wellness</span>
              {wellnessTag(markSummary?.wellness ?? perf.latestWellnessRating)}
            </div>
            <div className="bg-[#EAF3FB] border border-blue-100 rounded-xl p-4 flex items-center justify-between">
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Latest</span>
              <span className="text-xs font-bold text-gray-800">
                {markSummary?.lastDate ? msToTime(markSummary.lastDate) : 'No submission'}
              </span>
            </div>
          </div>

          <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Subject Marks</h4>
              {perf.subjects.length === 0 ? (
                <p className="text-xs text-gray-400 mt-2">No marks submitted yet.</p>
              ) : (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {perf.subjects
                    .filter((s) => s.mark > 0)
                    .map((subject) => {
                      const f = formatMark(subject.mark);
                      return (
                        <div
                          key={subject.subject}
                          className={`px-3 py-2 rounded-xl border ${f.color.split(' ')[1] ? 'bg-' + f.color.split(' ')[1] + '-50 border-' + f.color.split(' ')[1] + '-100' : ''} flex items-center justify-between`}
                        >
                          <span className="text-sm font-bold text-gray-800">{subject.subject}</span>
                          <span className={f.color}>{f.text}</span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>

          {latest && (
            <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Latest submission</span>
                <span className="text-xs font-bold text-gray-600">{msToTime(latest.submitted_at)}</span>
              </div>
              {latest.notes && (
                <p className="text-sm text-gray-700">{latest.notes}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {markSummary && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-600">
                    <CheckCircle2 size={12} /> Submitted
                  </span>
                )}
                {latest.marks_json ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-600">
                    <TrendingUp size={12} /> {perf.subjects.filter((s) => s.mark > 0).length} subjects
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-400">
                    <Clock size={12} /> No detail
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
