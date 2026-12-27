import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Loader2, Send, Paperclip, FileText, X } from 'lucide-react';

interface SubmitContext {
  organization: { name: string; slug: string; logo_url: string | null } | null;
  student: { first_name: string; last_name: string; cohort: string | null };
  token_expires_at: string | null;
}

interface AssessmentRow {
  subject: string;
  assessment_type: string;
  mark: string;
  weight: string;
  date: string;
}

const ASSESSMENT_TYPES = [
  'Test',
  'Assignment',
  'Quiz',
  'Mid-term Exam',
  'Final Exam',
  'Project',
  'Lab Report',
  'Other',
];

const SEMESTERS = [
  'Semester 1, 2026',
  'Semester 2, 2025',
  'Semester 1, 2025',
  'Other',
];

const FUNCTIONS_BASE = `${(import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''}/functions/v1`;
const ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

const emptyRow = (): AssessmentRow => ({
  subject: '',
  assessment_type: 'Test',
  mark: '',
  weight: '',
  date: new Date().toISOString().slice(0, 10),
});

async function parseResponseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return String(data.error);
  } catch {
    // ignore
  }
  return `Request failed (${res.status})`;
}

function rowTouched(row: AssessmentRow): boolean {
  return Boolean(row.subject.trim() || row.mark.trim() || row.weight.trim() || row.date);
}

export const SubmitPage: React.FC<{ token: string }> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [context, setContext] = useState<SubmitContext | null>(null);
  const [rows, setRows] = useState<AssessmentRow[]>([emptyRow()]);
  const [semester, setSemester] = useState(SEMESTERS[0]);
  const [wellness, setWellness] = useState('3');
  const [notes, setNotes] = useState('');
  const [proof, setProof] = useState('');
  const [proofName, setProofName] = useState('');
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      if (!FUNCTIONS_BASE.startsWith('http')) throw new Error('Supabase is not configured.');
      const res = await fetch(
        `${FUNCTIONS_BASE}/submit-student-marks?token=${encodeURIComponent(token)}`,
        {
          headers: {
            apikey: ANON_KEY,
            Authorization: `Bearer ${ANON_KEY}`,
          },
        },
      );
      if (!res.ok) throw new Error(await parseResponseError(res));
      const data = (await res.json()) as SubmitContext;
      setContext(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load this submission link.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateRow = (index: number, field: keyof AssessmentRow, value: string) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const handleProofFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setFormError('Proof file must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProof(String(reader.result ?? ''));
      setProofName(file.name);
    };
    reader.readAsDataURL(file);
    if (proofInputRef.current) proofInputRef.current.value = '';
  };

  const subjectSummary = useMemo(() => {
    const map = new Map<string, number[]>();
    rows.forEach((row) => {
      const subject = row.subject.trim();
      const mark = Number(row.mark);
      if (!subject || row.mark.trim() === '' || Number.isNaN(mark)) return;
      map.set(subject, [...(map.get(subject) ?? []), mark]);
    });
    return Array.from(map.entries()).map(([subject, marks]) => ({
      subject,
      mark: marks.reduce((a, b) => a + b, 0) / marks.length,
    }));
  }, [rows]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleaned = rows.filter(rowTouched).map((row) => ({
      subject: row.subject.trim(),
      assessment_type: row.assessment_type,
      mark: row.mark.trim(),
      weight: row.weight.trim(),
      date: row.date,
    }));

    if (cleaned.length === 0) {
      setFormError('Please add at least one assessment mark.');
      return;
    }
    for (const row of cleaned) {
      if (!row.subject) {
        setFormError('Every assessment needs a subject name.');
        return;
      }
      const mark = Number(row.mark);
      if (row.mark === '' || Number.isNaN(mark) || mark < 0 || mark > 100) {
        setFormError(`Enter a percentage between 0 and 100 for ${row.subject}.`);
        return;
      }
      if (row.weight !== '') {
        const weight = Number(row.weight);
        if (Number.isNaN(weight) || weight < 0 || weight > 100) {
          setFormError(`Weight must be between 0 and 100 for ${row.subject}.`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${FUNCTIONS_BASE}/submit-student-marks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: ANON_KEY,
          Authorization: `Bearer ${ANON_KEY}`,
        },
        body: JSON.stringify({
          token,
          marks_json: {
            semester,
            wellness_rating: Number(wellness),
            assessments: cleaned.map((row) => ({
              subject: row.subject,
              assessment_type: row.assessment_type,
              mark: Number(row.mark),
              weight: row.weight === '' ? 0 : Number(row.weight),
              date: row.date || null,
            })),
            subjects: subjectSummary.map((row) => ({ subject: row.subject, mark: row.mark })),
          },
          notes: notes.trim(),
          proof: proof || null,
        }),
      });
      if (!res.ok) throw new Error(await parseResponseError(res));
      setSubmitted(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const org = context?.organization;

  return (
    <div className="min-h-screen bg-[#1E71B8] relative overflow-hidden flex items-center justify-center p-6">
      <div className="relative z-10 w-full max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE6F2] overflow-hidden">
          <div className="px-8 pb-10 pt-10">
            <div className="flex flex-col items-center mb-6">
              {org?.logo_url ? (
                <img src={org.logo_url} alt={org.name} className="h-14 w-auto max-w-[180px] object-contain mb-3" />
              ) : (
                <img src="/logo.png" alt="GeniusUp" className="h-10 w-auto object-contain mb-3" />
              )}
              {org && <p className="text-sm font-bold text-[#1E71B8]">{org.name}</p>}
            </div>

            {loading && (
              <div className="py-16 flex flex-col items-center gap-3 text-gray-500">
                <Loader2 className="animate-spin text-[#1E71B8]" size={28} />
                <p className="text-sm font-medium">Loading your submission form...</p>
              </div>
            )}

            {!loading && loadError && (
              <div className="py-10 text-center space-y-3">
                <p className="text-lg font-bold text-gray-900">This link isn't available</p>
                <p className="text-sm text-red-600 font-medium">{loadError}</p>
                <p className="text-xs text-gray-500">Please contact your coordinator for a new submission link.</p>
              </div>
            )}

            {!loading && !loadError && context && submitted && (
              <div className="py-10 text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
                  <CheckCircle2 size={32} />
                </div>
                <h1 className="text-2xl font-bold text-gray-900">Thank you, {context.student.first_name}!</h1>
                <p className="text-sm text-gray-600 max-w-md mx-auto">
                  Your marks and wellness update have been submitted to {org?.name ?? 'your organization'}.
                </p>
              </div>
            )}

            {!loading && !loadError && context && !submitted && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Hi {context.student.first_name} {context.student.last_name}
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Add your latest tests, assignments, exams and wellness update. No login needed.
                  </p>
                  {context.student.cohort && <p className="text-xs text-gray-400 mt-1">Cohort: {context.student.cohort}</p>}
                  {context.token_expires_at && (
                    <p className="text-[11px] text-gray-400 mt-1">
                      Link valid until {new Date(context.token_expires_at).toLocaleDateString()}
                    </p>
                  )}
                </div>

                {formError && (
                  <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-3 rounded-xl text-center">
                    {formError}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Assessments & marks (%)
                    </label>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => [...prev, emptyRow()])}
                      className="flex items-center gap-1 text-xs font-bold text-[#1E71B8] hover:text-[#155c95]"
                    >
                      <Plus size={14} /> Add assessment
                    </button>
                  </div>

                  {rows.map((row, index) => (
                    <div key={index} className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <input
                          type="text"
                          value={row.subject}
                          onChange={(e) => updateRow(index, 'subject', e.target.value)}
                          placeholder="Subject"
                          className="md:col-span-4 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8] outline-none"
                        />
                        <select
                          value={row.assessment_type}
                          onChange={(e) => updateRow(index, 'assessment_type', e.target.value)}
                          className="md:col-span-3 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8] outline-none"
                        >
                          {ASSESSMENT_TYPES.map((type) => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.mark}
                          onChange={(e) => updateRow(index, 'mark', e.target.value)}
                          placeholder="Mark %"
                          className="md:col-span-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8] outline-none"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.weight}
                          onChange={(e) => updateRow(index, 'weight', e.target.value)}
                          placeholder="Weight %"
                          className="md:col-span-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8] outline-none"
                        />
                        <input
                          type="date"
                          value={row.date}
                          onChange={(e) => updateRow(index, 'date', e.target.value)}
                          className="md:col-span-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:border-[#1E71B8] outline-none"
                        />
                      </div>
                      {rows.length > 1 && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                            className="flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-red-500 transition-colors"
                            aria-label="Remove assessment"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  <p className="text-[11px] text-gray-400 px-1">
                    Weight is optional — leave blank for equal weighting. You can add tests, assignments, quizzes and exams for different subjects.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Semester</label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:bg-white focus:border-[#1E71B8] outline-none"
                  >
                    {SEMESTERS.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    How are you feeling this week?
                  </label>
                  <div className="flex items-center gap-2">
                    {['1', '2', '3', '4', '5'].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setWellness(value)}
                        className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${
                          wellness === value
                            ? 'bg-[#1E71B8] text-white border-[#1E71B8]'
                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-[#1E71B8]/40'
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-400 px-1">1 = struggling, 5 = thriving</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Notes for your coordinator (optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Anything you'd like your coordinator to know..."
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:bg-white focus:border-[#1E71B8] outline-none resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    Proof of assessment (optional)
                  </label>
                  <p className="text-[11px] text-gray-400 px-1">
                    Upload a screenshot/photo of your marks or assessment, or a PDF. Staff will see it with this submission.
                  </p>
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => handleProofFile(e.target.files?.[0] ?? null)}
                  />
                  {proof ? (
                    <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-3 flex items-center gap-3">
                      {proof.startsWith('data:image/') ? (
                        <img src={proof} alt="Proof preview" className="h-14 w-14 rounded-lg object-cover border border-gray-100" />
                      ) : (
                        <div className="h-14 w-14 rounded-lg bg-white border border-gray-100 flex items-center justify-center text-[#1E71B8]">
                          <FileText size={22} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900 truncate">{proofName || 'Proof attached'}</p>
                        <p className="text-[11px] text-gray-500">{proof.startsWith('data:image/') ? 'Image proof' : 'PDF proof'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setProof(''); setProofName(''); }}
                        className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50"
                        aria-label="Remove proof"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => proofInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 text-sm font-bold text-gray-600 hover:border-[#1E71B8]/50 hover:text-[#1E71B8] transition-colors"
                    >
                      <Paperclip size={16} /> Choose proof file
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#1E71B8] text-white font-semibold hover:bg-[#155c95] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  {submitting ? 'Submitting...' : 'Submit update'}
                </button>
              </form>
            )}

            <div className="text-center text-sm text-gray-500 mt-10">Powered by GeniusUp</div>
          </div>
        </div>
      </div>
    </div>
  );
};
