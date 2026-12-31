import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Download, FileText, Loader2, Receipt, Save, X } from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { AlertBanner } from '../components/common/AlertBanner';
import { ExportMenu } from '../components/common/ExportMenu';
import { supabase } from '../services/supabase';
import {
  getGlobalOrganizations,
  refreshOrganizations,
  subscribeToOrganizations,
} from '../utils/globalState';
import type { Invoice, OrgMatrixRow } from '../types';
import { jsPDF } from 'jspdf';
import { imageFormat, loadImageDataUrl } from '../utils/exportTable';

const R = (cents?: number) => (cents ?? 0) / 100;
const CURRENCIES = ['ZAR', 'USD', 'NAD', 'EUR', 'GBP'];
const SYM: Record<string, string> = { ZAR: 'R', USD: '$', NAD: 'N$', EUR: '€', GBP: '£' };
const fmt = (cents: number, currency = 'ZAR') =>
  `${SYM[currency] ?? currency} ${(cents / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function logoBox(dataUrl: string, maxSize = 64): Promise<{ w: number; h: number } | null> {
  try {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const ratio = img.naturalHeight / img.naturalWidth || 1;
    let w = maxSize;
    let h = maxSize * ratio;
    if (h > maxSize) {
      h = maxSize;
      w = maxSize / ratio;
    }
    return { w, h };
  } catch {
    return null;
  }
}

function monthlyTotal(org: OrgMatrixRow): number {
  return R(org.monthly_fee_cents) + R(org.per_student_fee_cents) * org.student_count;
}

async function generateInvoicePdf(
  org: OrgMatrixRow,
  invoiceNumber: string,
  periodLabel: string,
  amountCents: number,
  currency = 'ZAR',
  status: Invoice['status'] = 'SENT',
  customRows?: [string, string][],
) {
  const geniusLogo = await loadImageDataUrl(`${window.location.origin}/logo.png`);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const BLUE: [number, number, number] = [30, 113, 184];
  const DARK: [number, number, number] = [15, 23, 42];
  const GREY: [number, number, number] = [100, 116, 139];
  const LIGHT: [number, number, number] = [248, 250, 252];
  const BORDER: [number, number, number] = [226, 232, 240];
  const statusColors: Record<Invoice['status'], { fill: [number, number, number]; text: [number, number, number] }> = {
    DRAFT: { fill: [100, 116, 139], text: [255, 255, 255] },
    SENT: { fill: [37, 99, 235], text: [255, 255, 255] },
    PAID: { fill: [22, 163, 74], text: [255, 255, 255] },
    OVERDUE: { fill: [220, 38, 38], text: [255, 255, 255] },
    CANCELLED: { fill: [225, 29, 72], text: [255, 255, 255] },
  };

  doc.setFillColor(...BLUE);
  doc.rect(0, 0, W, 150, 'F');

  let textX = 48;
  let headerLogo: { w: number; h: number } | null = null;
  if (geniusLogo) {
    headerLogo = await logoBox(geniusLogo, 64);
    if (headerLogo) {
      try {
        doc.addImage(geniusLogo, imageFormat(geniusLogo), 42, 16, headerLogo.w, headerLogo.h);
        textX = 42 + headerLogo.w + 18;
      } catch {
        textX = 48;
      }
    }
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Student Wellness & Performance Platform', textX, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('GeniusOS Billing & Invoicing', textX, 70);
  doc.setFontSize(26);
  doc.text('INVOICE', W - 48, 50, { align: 'right' });
  doc.setFontSize(10);
  doc.text(invoiceNumber, W - 48, 68, { align: 'right' });
  doc.setFontSize(10);
  doc.text(org.name, W - 48, 88, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(periodLabel, W - 48, 104, { align: 'right' });

  const statusLabel = status.replace('_', ' ');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const statusWidth = doc.getTextWidth(statusLabel.toUpperCase()) + 20;
  const statusX = W - 48 - statusWidth;
  const statusColor = statusColors[status] ?? statusColors.SENT;
  doc.setFillColor(...statusColor.fill);
  doc.rect(statusX, 116, statusWidth, 20, 'F');
  doc.setTextColor(...statusColor.text);
  doc.text(statusLabel.toUpperCase(), statusX + 10, 129);

  doc.setTextColor(...GREY);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO', 48, 196);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK);
  doc.setFontSize(14);
  doc.text(org.name, 48, 214);
  doc.setFontSize(10);
  doc.setTextColor(...GREY);
  doc.text(`Organization slug: ${org.slug}`, 48, 230);
  doc.text(`Billing period: ${periodLabel}`, 48, 244);
  doc.text(`Issued: ${new Date().toLocaleDateString('en-ZA')}`, 48, 258);
  doc.text(`Currency: ${currency}`, 48, 272);

  const y0 = 316;
  doc.setFillColor(...BLUE);
  doc.rect(48, y0 - 16, W - 96, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('DESCRIPTION', 58, y0 + 1);
  doc.text('AMOUNT', W - 58, y0 + 1, { align: 'right' });

  const rows: [string, string][] = customRows ?? [
    ['Monthly platform subscription', fmt(org.monthly_fee_cents ?? 0, currency)],
    [
      `Per-student licensing × ${org.student_count} students`,
      fmt((org.per_student_fee_cents ?? 0) * org.student_count, currency),
    ],
  ];
  let y = y0 + 26;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  rows.forEach(([label, amount], index) => {
    if (index % 2 === 1) {
      doc.setFillColor(...LIGHT);
      doc.rect(48, y - 12, W - 96, 20, 'F');
    }
    doc.setTextColor(...DARK);
    doc.text(label, 58, y);
    doc.text(amount, W - 58, y, { align: 'right' });
    y += 22;
  });

  const totalY = y + 12;
  doc.setDrawColor(...BORDER);
  doc.line(48, totalY - 6, W - 48, totalY - 6);
  const boxX = W - 260;
  doc.setFillColor(...LIGHT);
  doc.rect(boxX, totalY, 212, 54, 'F');
  doc.setDrawColor(...BORDER);
  doc.rect(boxX, totalY, 212, 54, 'S');
  doc.setTextColor(...GREY);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL DUE', boxX + 14, totalY + 20);
  doc.setTextColor(...BLUE);
  doc.setFontSize(16);
  doc.text(fmt(amountCents, currency), boxX + 198, totalY + 24, { align: 'right' });
  doc.setTextColor(...GREY);
  doc.setFontSize(8);
  doc.text('Please reference the invoice number when making payment.', 58, totalY + 34);

  const footerY = H - 52;
  doc.setDrawColor(...BORDER);
  doc.line(48, footerY, W - 48, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GREY);
  const footerText = 'Powered by GeniusOS · Student Wellness & Performance Platform';
  const footerWidth = doc.getTextWidth(footerText);
  const logoSize = 15;
  const gap = 8;
  const startX = (W - (geniusLogo ? logoSize + gap + footerWidth : footerWidth)) / 2;
  if (geniusLogo) {
    try {
      const ratio = headerLogo ? headerLogo.w / headerLogo.h : 1;
      doc.addImage(geniusLogo, imageFormat(geniusLogo), startX, footerY + 8, logoSize * ratio, logoSize);
    } catch {
      // text-only footer
    }
  }
  doc.text(footerText, startX + (geniusLogo ? logoSize + gap : 0), footerY + 20);
  doc.text('Thank you for partnering with GeniusOS.', W / 2, H - 18, { align: 'center' });

  doc.save(`${invoiceNumber}-${org.slug}.pdf`);
}

export const BillingPage: React.FC = () => {
  const [organizations, setOrganizations] = useState<OrgMatrixRow[]>(getGlobalOrganizations());
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [fees, setFees] = useState<Record<string, { monthly: string; perStudent: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [invoicingId, setInvoicingId] = useState<string | null>(null);
  const [invoiceStatusSavingId, setInvoiceStatusSavingId] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceDraft, setInvoiceDraft] = useState<{
    invoice_number: string;
    period_label: string;
    amount: string;
    currency: string;
    notes: string;
    status: Invoice['status'];
  } | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [currency, setCurrency] = useState('ZAR');
  const money = (c: number) => fmt(c, currency);

  const orgNameById = useMemo(() => {
    const m = new Map<string, string>();
    organizations.forEach((o) => m.set(o.id, o.name));
    return m;
  }, [organizations]);

  const pricingExportRows = useMemo(
    () => organizations.map((org) => {
      const f = fees[org.id] ?? { monthly: '0', perStudent: '0' };
      const monthlyCents = Math.round(Number(f.monthly || 0) * 100);
      const perStudentCents = Math.round(Number(f.perStudent || 0) * 100);
      const totalCents = monthlyCents + perStudentCents * org.student_count;
      return [org.name, org.student_count, money(monthlyCents), money(perStudentCents), money(totalCents)];
    }),
    [organizations, fees, currency],
  );

  const invoiceExportRows = useMemo(
    () => invoices.map((inv) => [
      inv.invoice_number,
      orgNameById.get(inv.organization_id) ?? '—',
      inv.period_label,
      fmt(inv.amount_cents, inv.currency || currency),
      inv.status,
      new Date(inv.issued_at).toLocaleDateString('en-ZA'),
    ]),
    [invoices, orgNameById, currency],
  );

  const totalMRR = useMemo(
    () => organizations.reduce((acc, o) => acc + monthlyTotal(o) * 100, 0),
    [organizations],
  );
  const totalCollected = useMemo(
    () => invoices.filter((i) => i.status === 'PAID').reduce((a, i) => a + i.amount_cents, 0),
    [invoices],
  );

  const loadInvoices = async () => {
    const { data } = await supabase
      .from('invoices')
      .select('*')
      .order('issued_at', { ascending: false })
      .limit(100);
    setInvoices((data as Invoice[]) ?? []);
  };

  useEffect(() => {
    subscribeToOrganizations(setOrganizations);
    void loadInvoices();
    setFees(
      Object.fromEntries(
        getGlobalOrganizations().map((o) => [
          o.id,
          {
            monthly: String(R(o.monthly_fee_cents)),
            perStudent: String(R(o.per_student_fee_cents)),
          },
        ]),
      ),
    );
  }, []);

  useEffect(() => {
    setFees((prev) => ({
      ...prev,
      ...Object.fromEntries(
        organizations
          .filter((o) => !(o.id in prev))
          .map((o) => [
            o.id,
            { monthly: String(R(o.monthly_fee_cents)), perStudent: String(R(o.per_student_fee_cents)) },
          ]),
      ),
    }));
  }, [organizations]);

  const saveFees = async (org: OrgMatrixRow) => {
    const f = fees[org.id] ?? { monthly: '0', perStudent: '0' };
    setSavingId(org.id);
    const { error } = await supabase
      .from('organizations')
      .update({
        monthly_fee_cents: Math.round(Number(f.monthly || 0) * 100),
        per_student_fee_cents: Math.round(Number(f.perStudent || 0) * 100),
      })
      .eq('id', org.id);
    setSavingId(null);
    if (error) setAlert(`Could not save fees: ${error.message}`);
    else {
      setAlert(null);
      await refreshOrganizations();
    }
  };

  const generateInvoice = async (org: OrgMatrixRow) => {
    const monthly = Math.round(Number(fees[org.id]?.monthly || R(org.monthly_fee_cents)) * 100);
    const perStudent = Math.round(
      Number(fees[org.id]?.perStudent || R(org.per_student_fee_cents)) * 100,
    );
    const amount = monthly + perStudent * org.student_count;
    const now = new Date();
    const invoiceNumber = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${org.slug.toUpperCase().slice(0, 12)}-${Date.now().toString(36).toUpperCase()}`;
    const periodLabel = now.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' });

    setInvoicingId(org.id);
    const { error } = await supabase.from('invoices').insert({
      organization_id: org.id,
      invoice_number: invoiceNumber,
      period_label: periodLabel,
      amount_cents: amount,
      currency,
      status: 'SENT',
      notes: `Monthly subscription — ${org.student_count} students`,
    });
    setInvoicingId(null);
    if (error) {
      setAlert(`Could not create invoice: ${error.message}`);
      return;
    }
    await loadInvoices();
    await generateInvoicePdf(
      { ...org, monthly_fee_cents: monthly, per_student_fee_cents: perStudent },
      invoiceNumber,
      periodLabel,
      amount,
      currency,
      'SENT',
    );
    setAlert(null);
  };

  const updateInvoiceStatus = async (inv: Invoice, status: Invoice['status']) => {
    setInvoiceStatusSavingId(inv.id);
    const { error } = await supabase.from('invoices').update({ status }).eq('id', inv.id);
    setInvoiceStatusSavingId(null);
    if (error) {
      setAlert(
        error.message.includes('invoices_status_check')
          ? 'Invoice status update failed. Run migration 20261231_invoice_cancelled_status.sql in Supabase to allow CANCELLED.'
          : `Could not update invoice: ${error.message}`,
      );
    } else {
      await loadInvoices();
    }
  };

  const downloadInvoice = async (inv: Invoice) => {
    const org = organizations.find((o) => o.id === inv.organization_id);
    if (!org) {
      setAlert('Organization not found for this invoice.');
      return;
    }
    const invCurrency = inv.currency || currency;
    await generateInvoicePdf(
      org,
      inv.invoice_number,
      inv.period_label,
      inv.amount_cents,
      invCurrency,
      inv.status,
      [[`Subscription invoice — ${inv.period_label}`, fmt(inv.amount_cents, invCurrency)]],
    );
  };

  const saveInvoiceEdits = async () => {
    if (!selectedInvoice || !invoiceDraft) return;
    const invoice_number = invoiceDraft.invoice_number.trim();
    const period_label = invoiceDraft.period_label.trim();
    const amount_cents = Math.round(Number(invoiceDraft.amount || 0) * 100);
    if (!invoice_number || !period_label || !Number.isFinite(amount_cents) || amount_cents < 0) {
      setAlert('Invoice number, period and a valid amount are required.');
      return;
    }
    setInvoiceStatusSavingId(selectedInvoice.id);
    const { error } = await supabase.from('invoices').update({
      invoice_number,
      period_label,
      amount_cents,
      currency: invoiceDraft.currency,
      notes: invoiceDraft.notes.trim() || null,
      status: invoiceDraft.status,
    }).eq('id', selectedInvoice.id);
    setInvoiceStatusSavingId(null);
    if (error) setAlert(`Could not update invoice: ${error.message}`);
    else {
      setAlert(null);
      await loadInvoices();
      setSelectedInvoice(null);
      setInvoiceDraft(null);
    }
  };

  const deleteInvoice = async () => {
    if (!selectedInvoice) return;
    if (!window.confirm(`Delete invoice ${selectedInvoice.invoice_number}? This cannot be undone.`)) return;
    setInvoiceStatusSavingId(selectedInvoice.id);
    const { error } = await supabase.from('invoices').delete().eq('id', selectedInvoice.id);
    setInvoiceStatusSavingId(null);
    if (error) setAlert(`Could not delete invoice: ${error.message}`);
    else {
      setAlert(null);
      await loadInvoices();
      setSelectedInvoice(null);
      setInvoiceDraft(null);
    }
  };

  const statusBadge = (s: Invoice['status']) => {
    const map = {
      PAID: 'bg-green-50 text-green-700',
      SENT: 'bg-blue-50 text-blue-700',
      DRAFT: 'bg-gray-50 text-gray-600',
      OVERDUE: 'bg-red-50 text-red-700',
      CANCELLED: 'bg-rose-50 text-rose-700',
    };
    return map[s];
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 pb-24 relative">
      {alert && <AlertBanner message={alert} />}

      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Billing &amp; Invoicing</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Set organization pricing and generate invoices
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-gray-500">
          Currency
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-700"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Organizations" value={organizations.length} icon={Building2} color="blue" hint="Organizations with billing settings." />
        <StatCard label="Est. Monthly Revenue" value={money(totalMRR)} icon={Receipt} color="green" hint="Expected monthly billing total." />
        <StatCard label="Collected (Paid)" value={money(totalCollected)} icon={FileText} color="purple" hint="Invoices already marked paid." />
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
              Organization Pricing
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Monthly fee + per-student fee (ZAR). Total = fee + per-student × students.
            </p>
          </div>
          <ExportMenu
            title="Organization Pricing"
            subtitle="Billing pricing across organizations"
            fileName="billing-pricing"
            orgName="GeniusOS Platform"
            headers={['Organization', 'Students', 'Monthly Fee', 'Per Student', 'Monthly Total']}
            rows={pricingExportRows}
            disabled={organizations.length === 0}
          />
        </div>
        <div className="overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                <th className="px-6 py-3">Organization</th>
                <th className="px-6 py-3">Students</th>
                <th className="px-6 py-3">Monthly Fee</th>
                <th className="px-6 py-3">Per Student</th>
                <th className="px-6 py-3">Monthly Total</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((org) => {
                const f = fees[org.id] ?? { monthly: '0', perStudent: '0' };
                const total =
                  Math.round(Number(f.monthly || 0) * 100) +
                  Math.round(Number(f.perStudent || 0) * 100) * org.student_count;
                return (
                  <tr key={org.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 shrink-0">
                          <div className="absolute inset-0 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-black text-sm">
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                          {org.logo_url && (
                            <img
                              src={org.logo_url}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 h-full w-full rounded-lg object-contain border border-gray-100 bg-white"
                              onError={(e) => e.currentTarget.remove()}
                            />
                          )}
                        </div>
                        <div className="leading-tight">
                          <p className="text-sm font-bold text-gray-900">{org.name}</p>
                          <p className="text-xs text-gray-400">{org.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">{org.student_count}</td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={f.monthly}
                        onChange={(e) =>
                          setFees((p) => ({ ...p, [org.id]: { ...f, monthly: e.target.value } }))
                        }
                        className="w-28 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium focus:bg-white focus:border-blue-500 outline-none"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={f.perStudent}
                        onChange={(e) =>
                          setFees((p) => ({ ...p, [org.id]: { ...f, perStudent: e.target.value } }))
                        }
                        className="w-28 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium focus:bg-white focus:border-blue-500 outline-none"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-black text-gray-900">{money(total)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => void saveFees(org)}
                          disabled={savingId === org.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {savingId === org.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                          Save
                        </button>
                        <button
                          onClick={() => void generateInvoice(org)}
                          disabled={invoicingId === org.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                        >
                          {invoicingId === org.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                          Invoice PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-gradient-to-b from-white to-slate-50/50 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Invoice History</h2>
          <ExportMenu
            title="Invoice History"
            subtitle="Generated invoices across organizations"
            fileName="billing-invoices"
            orgName="GeniusOS Platform"
            headers={['Invoice #', 'Organization', 'Period', 'Amount', 'Status', 'Issued']}
            rows={invoiceExportRows}
            disabled={invoices.length === 0}
          />
        </div>
        {invoices.length === 0 ? (
          <div className="px-6 py-14 text-center text-gray-400 text-sm font-medium">
            No invoices yet. Set pricing above and generate your first invoice.
          </div>
        ) : (
          <div className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 bg-gray-50/50">
                  <th className="px-3 py-2">Invoice #</th>
                  <th className="px-3 py-2">Organization</th>
                  <th className="px-3 py-2">Period</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Issued</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} onClick={() => {
                    setSelectedInvoice(inv);
                    setInvoiceDraft({
                      invoice_number: inv.invoice_number,
                      period_label: inv.period_label,
                      amount: String(R(inv.amount_cents)),
                      currency: inv.currency || 'ZAR',
                      notes: inv.notes ?? '',
                      status: inv.status,
                    });
                  }} className="border-b border-gray-50 last:border-0 hover:bg-blue-50/40 cursor-pointer">
                    <td className="px-3 py-2 font-bold text-gray-900">{inv.invoice_number}</td>
                    <td className="px-3 py-2 text-gray-600">{orgNameById.get(inv.organization_id) ?? '—'}</td>
                    <td className="px-3 py-2 text-gray-600">{inv.period_label}</td>
                    <td className="px-3 py-2 font-black text-gray-900">{fmt(inv.amount_cents, inv.currency || currency)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${statusBadge(inv.status)}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500">{new Date(inv.issued_at).toLocaleDateString('en-ZA')}</td>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <select
                          value={inv.status}
                          disabled={invoiceStatusSavingId === inv.id}
                          onChange={(e) => void updateInvoiceStatus(inv, e.target.value as Invoice['status'])}
                          className="px-1.5 py-1 rounded-md border border-gray-200 text-[11px] font-bold text-gray-700 bg-white disabled:opacity-50"
                        >
                          {(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'] as Invoice['status'][]).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => void downloadInvoice(inv)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100"
                        >
                          <Download size={12} /> PDF
                        </button>
                        {inv.status !== 'CANCELLED' && (
                          <button
                            onClick={() => void updateInvoiceStatus(inv, 'CANCELLED')}
                            className="px-2 py-1 rounded-md text-[11px] font-bold text-red-600 border border-red-200 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedInvoice && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedInvoice(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Invoice</p>
                <h3 className="text-lg font-black text-gray-900 mt-0.5">{selectedInvoice.invoice_number}</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {orgNameById.get(selectedInvoice.organization_id) ?? 'Organization'} · {selectedInvoice.period_label}
                </p>
              </div>
              <button onClick={() => setSelectedInvoice(null)} className="p-2 rounded-full bg-gray-100 hover:bg-gray-200" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-gray-400">Invoice #</span>
                  <input
                    value={invoiceDraft?.invoice_number ?? ''}
                    onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, invoice_number: e.target.value } : d))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-gray-400">Period</span>
                  <input
                    value={invoiceDraft?.period_label ?? ''}
                    onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, period_label: e.target.value } : d))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-gray-400">Amount</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={invoiceDraft?.amount ?? ''}
                    onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, amount: e.target.value } : d))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-900"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-black uppercase text-gray-400">Currency</span>
                  <select
                    value={invoiceDraft?.currency ?? 'ZAR'}
                    onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, currency: e.target.value } : d))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-900 bg-white"
                  >
                    {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="block col-span-2">
                  <span className="text-[10px] font-black uppercase text-gray-400">Status</span>
                  <select
                    value={invoiceDraft?.status ?? selectedInvoice.status}
                    onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, status: e.target.value as Invoice['status'] } : d))}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-900 bg-white"
                  >
                    {(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'] as Invoice['status'][]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-[10px] font-black uppercase text-gray-400">Notes</span>
                <textarea
                  value={invoiceDraft?.notes ?? ''}
                  onChange={(e) => setInvoiceDraft((d) => (d ? { ...d, notes: e.target.value } : d))}
                  rows={3}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-800"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => void saveInvoiceEdits()}
                  disabled={invoiceStatusSavingId === selectedInvoice.id}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {invoiceStatusSavingId === selectedInvoice.id ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save changes
                </button>
                <button
                  onClick={() => void downloadInvoice(selectedInvoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50"
                >
                  <Download size={14} /> Download PDF
                </button>
                <button
                  onClick={() => void deleteInvoice()}
                  disabled={invoiceStatusSavingId === selectedInvoice.id}
                  className="px-3 py-2 rounded-lg text-xs font-bold text-red-600 border border-red-200 hover:bg-red-50 disabled:opacity-50"
                >
                  Delete invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
