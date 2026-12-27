import React, { useState } from 'react';
import { ChevronDown, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import {
  exportRowsToCsv,
  exportRowsToExcel,
  exportRowsToPdf,
  type ExportCell,
} from '../../utils/exportTable';

interface ExportMenuProps {
  title: string;
  fileName: string;
  subtitle?: string;
  orgName?: string;
  orgLogoUrl?: string | null;
  headers: string[];
  rows: ExportCell[][] | (() => ExportCell[][]);
  disabled?: boolean;
  orientation?: 'portrait' | 'landscape';
}

export const ExportMenu: React.FC<ExportMenuProps> = ({
  title,
  fileName,
  subtitle,
  orgName,
  orgLogoUrl,
  headers,
  rows,
  disabled,
  orientation,
}) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (format: 'csv' | 'excel' | 'pdf') => {
    const resolvedRows = typeof rows === 'function' ? rows() : rows;
    if (disabled || resolvedRows.length === 0) return;
    setBusy(format);
    const options = { fileName, title, subtitle, orgName, orgLogoUrl, headers, rows: resolvedRows, orientation };
    try {
      if (format === 'csv') exportRowsToCsv(options);
      else if (format === 'excel') exportRowsToExcel(options);
      else await exportRowsToPdf(options);
    } finally {
      setBusy(null);
      setOpen(false);
    }
  };

  const itemClass = 'w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled || (typeof rows !== 'function' && rows.length === 0)}
        title={`Export ${title}`}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        {busy ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
        Export
        <ChevronDown size={13} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-40 rounded-xl border border-gray-100 bg-white shadow-xl overflow-hidden">
          <button type="button" onClick={() => void run('csv')} disabled={busy !== null} className={itemClass}>
            <FileText size={14} className="text-gray-500" /> CSV
          </button>
          <button type="button" onClick={() => void run('excel')} disabled={busy !== null} className={itemClass}>
            <FileSpreadsheet size={14} className="text-green-600" /> Excel
          </button>
          <button type="button" onClick={() => void run('pdf')} disabled={busy !== null} className={itemClass}>
            <FileText size={14} className="text-red-500" /> PDF
          </button>
        </div>
      )}
    </div>
  );
};
