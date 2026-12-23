import * as XLSX from 'xlsx';

export type CsvRecord = Record<string, string>;

/**
 * Parse CSV text into normalized records keyed by lower_snake_case headers.
 */
export function parseCsvText(text: string): CsvRecord[] {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const workbook = XLSX.read(cleaned, { type: 'string' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  return rows
    .map((row) => {
      const normalized: CsvRecord = {};
      Object.entries(row).forEach(([key, value]) => {
        const normalizedKey = key.trim().toLowerCase().replace(/\s+/g, '_');
        normalized[normalizedKey] = String(value ?? '').trim();
      });
      return normalized;
    })
    .filter((row) => Object.values(row).some((value) => value !== ''));
}

export async function parseCsvFile(file: File): Promise<CsvRecord[]> {
  const text = await file.text();
  return parseCsvText(text);
}

export function downloadCsvTemplate(filename: string, headers: string[], exampleRow: string[]): void {
  const csv = `${headers.join(',')}\n${exampleRow.join(',')}\n`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
