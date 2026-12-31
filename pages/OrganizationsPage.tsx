import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Users,
  GraduationCap,
  Upload,
  X,
  Loader2,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  Copy,
  Pencil,
  Plus,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { ExportMenu } from '../components/common/ExportMenu';
import { AdminAccountsManager } from '../components/common/AdminAccountsManager';
import { supabase } from '../services/supabase';
import {
  getGlobalOrganizations,
  refreshOrganizations,
  subscribeToOrganizations,
  updateOrganization,
  uploadOrgLogo,
} from '../utils/globalState';
import { downloadCsvTemplate, parseCsvFile } from '../utils/csv';
import type { OnboardedCredential, OrgMatrixRow } from '../types';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

interface PreviewRow {
  row: number;
  org_name: string;
  org_slug: string;
  logo_url: string;
  admin_first_name: string;
  admin_last_name: string;
  admin_email: string;
  errors: string[];
}

interface RowError {
  row: number;
  org_name?: string;
  admin_email?: string;
  reason: string;
}

async function extractFunctionError(error: unknown, data: unknown): Promise<string> {
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
    return String((data as { error: string }).error);
  }
  if (error) {
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const parsed = await ctx.json();
        if (parsed?.error) return String(parsed.error);
      }
    } catch {
      // ignore
    }
    return error instanceof Error ? error.message : 'Request failed';
  }
  return 'Request failed';
}

function credentialText(c: OnboardedCredential): string {
  return `${c.org_name}\nLogin: ${c.login_url}\nEmail: ${c.email}\nTemp password: ${c.temp_password}`;
}

export const OrganizationsPage: React.FC = () => {
  const [organizations, setOrganizations] = useState<OrgMatrixRow[]>(getGlobalOrganizations());
  const [alert, setAlert] = useState<string | null>(null);
  const alertTimer = useRef<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [credentials, setCredentials] = useState<OnboardedCredential[] | null>(null);
  const [serverErrors, setServerErrors] = useState<RowError[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editOrg, setEditOrg] = useState<OrgMatrixRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [editError, setEditError] = useState('');
  const [adminsOrg, setAdminsOrg] = useState<OrgMatrixRow | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addSlug, setAddSlug] = useState('');
  const [addSlugTouched, setAddSlugTouched] = useState(false);
  const [addLogoFile, setAddLogoFile] = useState<File | null>(null);
  const [addLogoPreview, setAddLogoPreview] = useState<string | null>(null);
  const [addAdminFirst, setAddAdminFirst] = useState('');
  const [addAdminLast, setAddAdminLast] = useState('');
  const [addAdminEmail, setAddAdminEmail] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState('');
  const [addCredential, setAddCredential] = useState<OnboardedCredential | null>(null);

  useEffect(() => subscribeToOrganizations(setOrganizations), []);
  useEffect(
    () => () => {
      if (alertTimer.current) window.clearTimeout(alertTimer.current);
    },
    [],
  );

  const notify = (msg: string) => {
    setAlert(msg);
    if (alertTimer.current) window.clearTimeout(alertTimer.current);
    alertTimer.current = window.setTimeout(() => setAlert(null), 5000);
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied.`);
    } catch {
      window.prompt(`Copy ${label}:`, text);
    }
  };

  const stats = useMemo(
    () => ({
      total: organizations.length,
      active: organizations.filter((o) => o.is_active).length,
      students: organizations.reduce((acc, o) => acc + o.student_count, 0),
      coordinators: organizations.reduce((acc, o) => acc + o.coordinator_count, 0),
    }),
    [organizations],
  );

  const handleToggleActive = async (org: OrgMatrixRow) => {
    setBusyId(org.id);
    const result = await updateOrganization(org.id, { is_active: !org.is_active });
    setBusyId(null);
    if (result.error) notify(`Could not update organization: ${result.error}`);
    else notify(`${org.name} is now ${!org.is_active ? 'active' : 'inactive'}.`);
  };

  const openEdit = (org: OrgMatrixRow) => {
    setEditOrg(org);
    setEditName(org.name);
    setEditSlug(org.slug);
    setEditLogoUrl(org.logo_url);
    setEditError('');
  };

  const handleLogoUpload = async (file: File | null) => {
    if (!file || !editOrg) return;
    setLogoUploading(true);
    setEditError('');
    const result = await uploadOrgLogo(editOrg.id, file);
    setLogoUploading(false);
    if (result.error) setEditError(result.error);
    else if (result.url) {
      setEditLogoUrl(result.url);
      notify('Logo uploaded.');
    }
  };

  const handleEditSave = async () => {
    if (!editOrg) return;
    if (!editName.trim()) {
      setEditError('Organization name is required.');
      return;
    }
    const slug = editSlug.trim().toLowerCase();
    if (!SLUG_RE.test(slug)) {
      setEditError('Slug must be lowercase letters, numbers and hyphens.');
      return;
    }
    if (organizations.some((o) => o.slug === slug && o.id !== editOrg.id)) {
      setEditError('That slug is already used by another organization.');
      return;
    }
    setEditSaving(true);
    const result = await updateOrganization(editOrg.id, {
      name: editName.trim(),
      slug,
    });
    setEditSaving(false);
    if (result.error) {
      setEditError(result.error);
      return;
    }
    setEditOrg(null);
    notify('Organization updated.');
  };

  const resetImport = () => {
    setPreview([]);
    setFileName('');
    setImportError('');
    setImporting(false);
    setCredentials(null);
    setServerErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCsvFile = async (file: File | null) => {
    if (!file) return;
    setImportError('');
    setCredentials(null);
    setServerErrors([]);
    setFileName(file.name);
    try {
      const parsed = await parseCsvFile(file);
      if (parsed.length === 0) {
        setPreview([]);
        setImportError('No rows found in this CSV file.');
        return;
      }

      const seenSlugs = new Set<string>();
      const seenEmails = new Set<string>();

      const rows: PreviewRow[] = parsed.map((rec, index) => {
        const errors: string[] = [];
        const orgName = rec.org_name ?? rec.organization_name ?? '';
        const slug = (rec.org_slug ?? rec.slug ?? '').toLowerCase();
        const logoUrl = rec.logo_url ?? '';
        const firstName = rec.admin_first_name ?? '';
        const lastName = rec.admin_last_name ?? '';
        const email = (rec.admin_email ?? '').toLowerCase();

        if (!orgName) errors.push('Missing org_name');
        if (!slug) errors.push('Missing org_slug');
        else if (!SLUG_RE.test(slug)) errors.push('Invalid slug');
        if (!firstName) errors.push('Missing admin_first_name');
        if (!lastName) errors.push('Missing admin_last_name');
        if (!email) errors.push('Missing admin_email');
        else if (!EMAIL_RE.test(email)) errors.push('Invalid admin email');

        if (slug) {
          if (seenSlugs.has(slug)) errors.push('Duplicate slug in CSV');
          seenSlugs.add(slug);
        }
        if (email) {
          if (seenEmails.has(email)) errors.push('Duplicate admin email in CSV');
          seenEmails.add(email);
        }

        return {
          row: index + 1,
          org_name: orgName,
          org_slug: slug,
          logo_url: logoUrl,
          admin_first_name: firstName,
          admin_last_name: lastName,
          admin_email: email,
          errors,
        };
      });

      setPreview(rows);
    } catch (err) {
      setPreview([]);
      setImportError(err instanceof Error ? err.message : 'Failed to parse CSV file.');
    }
  };

  const invalidCount = preview.filter((r) => r.errors.length > 0).length;
  const validCount = preview.length - invalidCount;

  const handleImportCommit = async () => {
    if (preview.length === 0 || invalidCount > 0 || validCount === 0) return;
    setImporting(true);
    setImportError('');

    const rows = preview.map((r) => ({
      org_name: r.org_name,
      org_slug: r.org_slug,
      logo_url: r.logo_url || undefined,
      admin_first_name: r.admin_first_name,
      admin_last_name: r.admin_last_name,
      admin_email: r.admin_email,
    }));

    const { data, error } = await supabase.functions.invoke('bulk-onboard-orgs', {
      body: { rows, origin: window.location.origin },
    });
    setImporting(false);

    if (error || data?.error) {
      setImportError(await extractFunctionError(error, data));
      return;
    }

    const creds: OnboardedCredential[] = data?.credentials ?? [];
    setCredentials(creds);
    setServerErrors(data?.errors ?? []);
    await refreshOrganizations();
    notify(
      `Onboarded ${creds.length} organization${creds.length === 1 ? '' : 's'}${
        (data?.errors?.length ?? 0) > 0 ? `, ${data.errors.length} failed` : ''
      }.`,
    );
  };

  const openAddOrg = () => {
    setAddName('');
    setAddSlug('');
    setAddSlugTouched(false);
    setAddLogoFile(null);
    setAddLogoPreview(null);
    setAddAdminFirst('');
    setAddAdminLast('');
    setAddAdminEmail('');
    setAddError('');
    setAddCredential(null);
    setAddOpen(true);
  };

  const handleAddNameChange = (value: string) => {
    setAddName(value);
    if (!addSlugTouched) setAddSlug(slugify(value));
  };

  const handleAddLogoChange = (file: File | null) => {
    setAddLogoFile(file);
    setAddLogoPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleAddOrgSubmit = async () => {
    setAddError('');
    const name = addName.trim();
    const slug = addSlug.trim().toLowerCase();
    const email = addAdminEmail.trim().toLowerCase();
    if (!name) return setAddError('Organization name is required.');
    if (!SLUG_RE.test(slug))
      return setAddError('Slug must be lowercase letters, numbers and hyphens.');
    if (!addAdminFirst.trim() || !addAdminLast.trim())
      return setAddError('Admin first and last name are required.');
    if (!EMAIL_RE.test(email)) return setAddError('Enter a valid admin email.');

    setAddSubmitting(true);
    try {
      let logoUrl = '';
      if (addLogoFile) {
        const ext = addLogoFile.name.split('.').pop()?.toLowerCase() || 'png';
        const path = `pending/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('org-logos')
          .upload(path, addLogoFile, { upsert: true, cacheControl: '3600' });
        if (upErr) {
          setAddError(`Logo upload failed: ${upErr.message}`);
          return;
        }
        logoUrl = supabase.storage.from('org-logos').getPublicUrl(path).data.publicUrl;
      }

      const { data, error } = await supabase.functions.invoke('bulk-onboard-orgs', {
        body: {
          rows: [
            {
              org_name: name,
              org_slug: slug,
              logo_url: logoUrl || undefined,
              admin_first_name: addAdminFirst.trim(),
              admin_last_name: addAdminLast.trim(),
              admin_email: email,
            },
          ],
          origin: window.location.origin,
        },
      });

      if (error || data?.error) {
        setAddError(await extractFunctionError(error, data));
        return;
      }
      const creds: OnboardedCredential[] = data?.credentials ?? [];
      if (creds.length === 0) {
        setAddError(data?.errors?.[0]?.reason ?? 'Organization could not be created.');
        return;
      }
      setAddCredential(creds[0]);
      await refreshOrganizations();
      notify('Organization created.');
    } finally {
      setAddSubmitting(false);
    }
  };

  const allCredentialText = (credentials ?? []).map(credentialText).join('\n\n');

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      {/* Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <div>
                  <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                    Onboard Organizations CSV
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Columns: org_name, org_slug, logo_url, admin_first_name, admin_last_name, admin_email
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setImportOpen(false);
                  resetImport();
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {importError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {importError}
                </div>
              )}

              {credentials && (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-100 text-green-800 text-sm font-medium px-4 py-3 rounded-xl flex items-start gap-2">
                    <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                    <span>
                      {credentials.length} organization{credentials.length === 1 ? '' : 's'} onboarded.
                      Share the credentials below securely — admins must change their password on
                      first login.
                    </span>
                  </div>

                  {credentials.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => void copyText(allCredentialText, 'All credentials')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700"
                      >
                        <Copy size={16} /> Copy all credentials
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(allCredentialText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700"
                      >
                        Share on WhatsApp
                      </a>
                    </div>
                  )}

                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                          <th className="px-4 py-2.5">Organization</th>
                          <th className="px-4 py-2.5">Admin Email</th>
                          <th className="px-4 py-2.5">Temp Password</th>
                          <th className="px-4 py-2.5">Login URL</th>
                          <th className="px-4 py-2.5 text-right">Copy</th>
                        </tr>
                      </thead>
                      <tbody>
                        {credentials.map((cred) => (
                          <tr key={`${cred.slug}-${cred.email}`} className="border-b border-gray-50 last:border-0">
                            <td className="px-4 py-3 font-bold text-gray-900">{cred.org_name}</td>
                            <td className="px-4 py-3 text-gray-600">{cred.email}</td>
                            <td className="px-4 py-3 font-mono text-xs font-bold text-gray-900">
                              {cred.temp_password}
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500 break-all">
                              {cred.login_url}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => void copyText(credentialText(cred), 'Credentials')}
                                className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              >
                                <Copy size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {serverErrors.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-black uppercase tracking-widest text-red-500">
                        Failed rows
                      </p>
                      <div className="border border-red-100 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-red-50/60 text-red-700 font-black uppercase tracking-wide">
                              <th className="px-4 py-2">Row</th>
                              <th className="px-4 py-2">Organization</th>
                              <th className="px-4 py-2">Email</th>
                              <th className="px-4 py-2">Reason</th>
                            </tr>
                          </thead>
                          <tbody>
                            {serverErrors.map((err, idx) => (
                              <tr key={idx} className="border-t border-red-50">
                                <td className="px-4 py-2 text-gray-500">{err.row}</td>
                                <td className="px-4 py-2 font-semibold text-gray-800">
                                  {err.org_name || '—'}
                                </td>
                                <td className="px-4 py-2 text-gray-600">{err.admin_email || '—'}</td>
                                <td className="px-4 py-2 text-red-600">{err.reason}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!credentials && (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 cursor-pointer">
                      <FileSpreadsheet size={16} />
                      Choose CSV file
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        className="hidden"
                        onChange={(e) => void handleCsvFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvTemplate(
                          'organizations-template.csv',
                          [
                            'org_name',
                            'org_slug',
                            'logo_url',
                            'admin_first_name',
                            'admin_last_name',
                            'admin_email',
                          ],
                          [
                            'Allen Grey College',
                            'allen-grey',
                            '',
                            'Naledi',
                            'Khumalo',
                            'admin@allengrey.example',
                          ],
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-50"
                    >
                      <Download size={16} /> Download template
                    </button>
                    {fileName && <span className="text-xs font-semibold text-gray-500">{fileName}</span>}
                  </div>

                  {preview.length > 0 && (
                    <>
                      <div className="flex flex-wrap gap-3 text-xs font-bold">
                        <span className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-600">
                          {preview.length} row{preview.length === 1 ? '' : 's'}
                        </span>
                        <span className="px-3 py-1.5 rounded-full bg-green-50 text-green-700">
                          {validCount} ready
                        </span>
                        <span
                          className={`px-3 py-1.5 rounded-full ${
                            invalidCount > 0 ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {invalidCount} flagged
                        </span>
                      </div>

                      {invalidCount > 0 && (
                        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 text-amber-800 text-xs font-medium px-4 py-3 rounded-xl">
                          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                          <span>Fix flagged rows before onboarding. Slugs use lowercase letters, numbers and hyphens.</span>
                        </div>
                      )}

                      <div className="border border-gray-100 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                              <th className="px-4 py-2.5">#</th>
                              <th className="px-4 py-2.5">Organization</th>
                              <th className="px-4 py-2.5">Slug</th>
                              <th className="px-4 py-2.5">Admin</th>
                              <th className="px-4 py-2.5">Admin Email</th>
                              <th className="px-4 py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {preview.map((row) => (
                              <tr
                                key={row.row}
                                className={`border-b border-gray-50 last:border-0 ${
                                  row.errors.length > 0 ? 'bg-red-50/40' : ''
                                }`}
                              >
                                <td className="px-4 py-2.5 text-xs text-gray-400">{row.row}</td>
                                <td className="px-4 py-2.5 font-semibold text-gray-900">{row.org_name || '—'}</td>
                                <td className="px-4 py-2.5 text-gray-600">{row.org_slug || '—'}</td>
                                <td className="px-4 py-2.5 text-gray-600">
                                  {row.admin_first_name} {row.admin_last_name}
                                </td>
                                <td className="px-4 py-2.5 text-gray-600">{row.admin_email || '—'}</td>
                                <td className="px-4 py-2.5">
                                  {row.errors.length === 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[10px] font-black uppercase">
                                      <CheckCircle2 size={12} /> Ready
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-start gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold">
                                      <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                                      {row.errors.join('; ')}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button
                type="button"
                onClick={() => {
                  setImportOpen(false);
                  resetImport();
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100"
              >
                {credentials ? 'Close' : 'Cancel'}
              </button>
              {!credentials && (
                <button
                  type="button"
                  disabled={importing || preview.length === 0 || invalidCount > 0 || validCount === 0}
                  onClick={() => void handleImportCommit()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {importing && <Loader2 size={16} className="animate-spin" />}
                  Onboard {validCount} organization{validCount === 1 ? '' : 's'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Organization Modal */}
      {addOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Add Organization
                </h3>
              </div>
              <button
                onClick={() => setAddOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {addError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {addError}
                </div>
              )}

              {addCredential ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-100 text-green-800 text-sm font-medium px-4 py-3 rounded-xl flex items-start gap-2">
                    <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                    <span>
                      <strong>{addCredential.org_name}</strong> created. Share these credentials
                      with the org admin — they must change the password on first login.
                    </span>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-sm font-mono text-gray-700 space-y-1">
                    <p>Login: {addCredential.login_url}</p>
                    <p>Email: {addCredential.email}</p>
                    <p>Temp password: {addCredential.temp_password}</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => void copyText(credentialText(addCredential), 'Credentials')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700"
                    >
                      <Copy size={16} /> Copy credentials
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(credentialText(addCredential))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700"
                    >
                      Share on WhatsApp
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    {addLogoPreview ? (
                      <img
                        src={addLogoPreview}
                        alt="Logo preview"
                        className="h-16 w-16 rounded-xl object-contain border border-gray-100 bg-white"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-lg">
                        {(addName || 'OR').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1">
                      <label className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 cursor-pointer">
                        <Upload size={16} /> Upload logo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAddLogoChange(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      <p className="text-[11px] text-gray-400 mt-1.5">Optional — shown on login splash.</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      value={addName}
                      onChange={(e) => handleAddNameChange(e.target.value)}
                      placeholder="e.g. Allen Grey College"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={addSlug}
                      onChange={(e) => {
                        setAddSlugTouched(true);
                        setAddSlug(slugify(e.target.value));
                      }}
                      placeholder="e.g. allen-grey"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                    />
                    {addSlug && SLUG_RE.test(addSlug) && (
                      <p className="text-[11px] text-gray-400 px-1">
                        Login link: {window.location.origin}/?org={addSlug}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-gray-100 pt-4">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 mb-3">
                      Organization Admin
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={addAdminFirst}
                        onChange={(e) => setAddAdminFirst(e.target.value)}
                        placeholder="First name"
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                      />
                      <input
                        type="text"
                        value={addAdminLast}
                        onChange={(e) => setAddAdminLast(e.target.value)}
                        placeholder="Last name"
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                      />
                    </div>
                    <input
                      type="email"
                      value={addAdminEmail}
                      onChange={(e) => setAddAdminEmail(e.target.value)}
                      placeholder="admin@organization.com"
                      className="w-full mt-3 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100"
              >
                {addCredential ? 'Close' : 'Cancel'}
              </button>
              {!addCredential && (
                <button
                  type="button"
                  disabled={addSubmitting}
                  onClick={() => void handleAddOrgSubmit()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {addSubmitting && <Loader2 size={16} className="animate-spin" />}
                  Create Organization
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Organization Modal */}
      {editOrg && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                  Edit Organization
                </h3>
              </div>
              <button
                onClick={() => setEditOrg(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {editError && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium px-4 py-2.5 rounded-xl">
                  {editError}
                </div>
              )}
              <div className="flex items-center gap-4">
                {editLogoUrl ? (
                  <img
                    src={editLogoUrl}
                    alt={editName}
                    className="h-16 w-16 rounded-xl object-contain border border-gray-100 bg-white"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-lg">
                    {(editName || 'OR').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <label className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 cursor-pointer">
                    {logoUploading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Upload size={16} />
                    )}
                    {logoUploading ? 'Uploading...' : 'Upload logo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={logoUploading}
                      onChange={(e) => void handleLogoUpload(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Stored in the public org-logos bucket.
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={editSlug}
                  onChange={(e) => setEditSlug(slugify(e.target.value))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 outline-none"
                />
                <p className="text-[11px] text-gray-400 px-1">
                  Login link: {window.location.origin}/?org={editSlug || editOrg.slug}
                </p>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOrg(null)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => void handleEditSave()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {editSaving && <Loader2 size={16} className="animate-spin" />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Organization Administrators Modal */}
      {adminsOrg && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[210] flex items-center justify-center p-4">
          <div className="bg-gray-50 rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 bg-blue-600 rounded-full" />
                <div>
                  <h3 className="font-black text-gray-900 tracking-tight uppercase text-sm">
                    Organization Administrators
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{adminsOrg.name}</p>
                </div>
              </div>
              <button
                onClick={() => setAdminsOrg(null)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <AdminAccountsManager
                targetRole="ORG_ADMIN"
                organizationId={adminsOrg.id}
                organizationName={adminsOrg.name}
                onChanged={() => void refreshOrganizations()}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Organizations</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Onboard organizations and monitor adoption across the platform
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportMenu
            title="Organizations"
            subtitle="All organizations on the platform"
            fileName="organizations"
            orgName="GeniusUp Platform"
            headers={['Organization', 'Slug', 'Org Admins', 'Primary Admin Email', 'Coordinators', 'Students', 'Active']}
            rows={organizations.map((org) => [
              org.name,
              org.slug,
              org.admin_count,
              org.admin_email || '—',
              org.coordinator_count,
              org.student_count,
              org.is_active ? 'Active' : 'Inactive',
            ])}
            disabled={organizations.length === 0}
          />
          <button
            onClick={openAddOrg}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus size={16} /> Add Organization
          </button>
          <button
            onClick={() => {
              setImportOpen(true);
              resetImport();
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors shadow-sm"
          >
            <Upload size={16} /> Import Org CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Organizations" value={stats.total} icon={Building2} color="blue" hint="All organizations on the platform." />
        <StatCard label="Active" value={stats.active} icon={CheckCircle2} color="green" hint="Organizations currently enabled." />
        <StatCard label="Students" value={stats.students} icon={Users} color="purple" hint="Total students across organizations." />
        <StatCard label="Coordinators" value={stats.coordinators} icon={GraduationCap} color="orange" hint="Total coordinator accounts across organizations." />
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {organizations.length === 0 ? (
          <div className="px-6 py-16 text-center text-gray-400 text-sm font-medium">
            No organizations yet. Import a CSV to onboard your first organization.
          </div>
        ) : (
          <div className="overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-6 py-3">Organization</th>
                  <th className="px-6 py-3">Org Admin</th>
                  <th className="px-6 py-3">Coordinators</th>
                  <th className="px-6 py-3">Students</th>
                  <th className="px-6 py-3">Active</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr
                    key={org.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {org.logo_url ? (
                          <img
                            src={org.logo_url}
                            alt={org.name}
                            className="h-10 w-10 rounded-lg object-contain border border-gray-100 bg-white"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="leading-tight">
                          <p className="text-sm font-bold text-gray-900">{org.name}</p>
                          <p className="text-xs text-gray-400">{org.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {org.admin_name || org.admin_email ? (
                        <div className="leading-tight">
                          <p className="text-sm font-semibold text-gray-800">{org.admin_name || '—'}</p>
                          <p className="text-xs text-gray-400">
                            {org.admin_email || ''}
                            {org.admin_count > 1 ? ` · +${org.admin_count - 1} more` : ''}
                          </p>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">{org.coordinator_count}</td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">{org.student_count}</td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => void handleToggleActive(org)}
                        disabled={busyId === org.id}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-60 ${
                          org.is_active ? 'bg-blue-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            org.is_active ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAdminsOrg(org)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
                        >
                          <Users size={14} /> Admins
                        </button>
                        <button
                          onClick={() => openEdit(org)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                          <Pencil size={14} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
