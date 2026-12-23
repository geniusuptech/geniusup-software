import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Loader2, Send } from 'lucide-react';

interface SubmitContext {
  organization: { name: string; slug: string; logo_url: string | null } | null;
  student: { first_name: string; last_name: string; cohort: string | null };
  token_expires_at: string | null;
}

interface SubjectRow {
  subject: string;
  mark: string;
}

const FUNCTIONS_BASE = `${(import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''}/functions/v1`;
const ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

async function parseResponseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return String(data.error);
  } catch {
    // ignore
  }
  return `Request failed (${res.status})`;
}

export const SubmitPage: React.FC<{ token: string }> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [context, setContext] = useState<SubmitContext | null>(null);
  const [subjects, setSubjects] = useState<SubjectRow[]>([{ subject: '', mark: '' }]);
  const [wellness, setWellness] = useState('3');
  const [notes, setNotes] = useState('');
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

  const updateSubject = (index: number, field: keyof SubjectRow, value: string) => {
    setSubjects((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleaned = subjects
      .map((row) => ({ subject: row.subject.trim(), mark: row.mark.trim() }))
      .filter((row) => row.subject !== '' || row.mark !== '');

    if (cleaned.length === 0) {
      setFormError('Please add at least one subject and mark.');
      return;
    }
    for (const row of cleaned) {
      if (!row.subject) {
        setFormError('Every mark needs a subject name.');
        return;
      }
      const numeric = Number(row.mark);
      if (row.mark === '' || Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
        setFormError(`Enter a mark between 0 and 100 for ${row.subject}.`);
        return;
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
            subjects: cleaned.map((row) => ({ subject: row.subject, mark: Number(row.mark) })),
            wellness_rating: Number(wellness),
          },
          notes: notes.trim(),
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
      <div className="relative z-10 w-full max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-[#DCE6F2] overflow-hidden">
          <div className="px-8 pb-10 pt-10">
            <div className="flex flex-col items-center mb-6">
              {org?.logo_url ? (
                <img
                  src={org.logo_url}
                  alt={org.name}
                  className="h-14 w-auto max-w-[180px] object-contain mb-3"
                />
              ) : (
                <img
                  src="/logo.png"
                  alt="GeniusUp"
                  className="h-10 w-auto object-contain mb-3"
                />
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
                <p className="text-xs text-gray-500">
                  Please contact your coordinator for a new submission link.
                </p>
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
                    Submit your latest marks and wellness update. No login needed.
                  </p>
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
                      Subjects & Marks (%)
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubjects((prev) => [...prev, { subject: '', mark: '' }])}
                      className="flex items-center gap-1 text-xs font-bold text-[#1E71B8] hover:text-[#155c95]"
                    >
                      <Plus size={14} /> Add subject
                    </button>
                  </div>
                  {subjects.map((row, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={row.subject}
                        onChange={(e) => updateSubject(index, 'subject', e.target.value)}
                        placeholder="Subject"
                        className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:bg-white focus:border-[#1E71B8] outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.mark}
                        onChange={(e) => updateSubject(index, 'mark', e.target.value)}
                        placeholder="Mark %"
                        className="w-28 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1E71B8]/20 focus:bg-white focus:border-[#1E71B8] outline-none"
                      />
                      {subjects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSubjects((prev) => prev.filter((_, i) => i !== index))}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          aria-label="Remove subject"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#1E71B8] text-white font-semibold hover:bg-[#155c95] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Send size={18} />
                  )}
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
