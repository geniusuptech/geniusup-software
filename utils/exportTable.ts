import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type ExportCell = string | number | null | undefined;

export interface ExportTableOptions {
  fileName: string;
  title: string;
  subtitle?: string;
  orgName?: string;
  orgLogoUrl?: string | null;
  headers: string[];
  rows: ExportCell[][];
  sheetName?: string;
  orientation?: 'portrait' | 'landscape';
}

const BLUE: [number, number, number] = [30, 113, 184];
const GREY: [number, number, number] = [100, 116, 139];

function safeFileName(value: string): string {
  return value.replace(/[^a-z0-9-_]+/gi, '_').replace(/^_+|_+$/g, '') || 'export';
}

function generatedAt(): string {
  return new Date().toLocaleString();
}

function metaRows(options: ExportTableOptions): ExportCell[][] {
  return [
    [options.title],
    ...(options.subtitle ? [[options.subtitle]] : []),
    ['Organization', options.orgName || 'GeniusUp Platform'],
    ['Generated', generatedAt()],
    [],
  ];
}

function footerRows(options: ExportTableOptions): ExportCell[][] {
  return [
    [],
    [`Powered by GeniusUp${options.orgName ? ` · ${options.orgName}` : ''}`],
  ];
}

export function exportRowsToCsv(options: ExportTableOptions): void {
  const rows: ExportCell[][] = [
    ...metaRows(options),
    options.headers,
    ...options.rows,
    ...footerRows(options),
  ];
  const csv = rows
    .map((row) => row.map((cell) => {
      const value = cell === null || cell === undefined ? '' : String(cell);
      return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
    }).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFileName(options.fileName)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToExcel(options: ExportTableOptions): void {
  const workbook = XLSX.utils.book_new();
  const sheetName = (options.sheetName || options.title || 'Export').slice(0, 31) || 'Export';
  const data: ExportCell[][] = [
    ...metaRows(options),
    options.headers,
    ...options.rows,
    ...footerRows(options),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  worksheet['!cols'] = options.headers.map(() => ({ wch: 18 }));
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${safeFileName(options.fileName)}.xlsx`);
}

export function imageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'PNG';
}

export async function loadImageDataUrl(url?: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function drawFooter(doc: jsPDF, geniusLogo?: string | null): void {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const logoSize = 18;
  const gap = 8;
  const text = 'Powered by GeniusUp';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GREY);
  const textWidth = doc.getTextWidth(text);
  const totalWidth = geniusLogo ? logoSize + gap + textWidth : textWidth;
  const startX = (pageWidth - totalWidth) / 2;
  const baseline = pageHeight - 24;
  if (geniusLogo) {
    try {
      doc.addImage(geniusLogo, imageFormat(geniusLogo), startX, baseline - logoSize + 4, logoSize, logoSize);
    } catch {
      // fall back to text-only footer
    }
  }
  doc.text(text, startX + (geniusLogo ? logoSize + gap : 0), baseline);
}

export async function exportRowsToPdf(options: ExportTableOptions): Promise<void> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: options.orientation ?? 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const [orgLogo, geniusLogo] = await Promise.all([
    loadImageDataUrl(options.orgLogoUrl),
    loadImageDataUrl(`${window.location.origin}/logo.png`),
  ]);

  doc.setFillColor(...BLUE);
  doc.rect(0, 0, pageWidth, 86, 'F');
  let textX = 42;
  if (orgLogo) {
    try {
      doc.addImage(orgLogo, imageFormat(orgLogo), 42, 18, 44, 44);
      textX = 98;
    } catch {
      textX = 42;
    }
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(options.orgName || 'GeniusUp Platform', textX, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(options.title, textX, 58);
  if (options.subtitle) doc.text(options.subtitle, textX, 72);
  doc.setFontSize(9);
  doc.text(`Generated ${generatedAt()}`, pageWidth - 42, 30, { align: 'right' });

  autoTable(doc, {
    head: [options.headers],
    body: options.rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : String(cell)))),
    startY: 110,
    styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: BLUE, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 36, right: 36, bottom: 48 },
    didDrawPage: () => drawFooter(doc, geniusLogo),
  });

  doc.save(`${safeFileName(options.fileName)}.pdf`);
}
