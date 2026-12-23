import * as XLSX from 'xlsx';

export const PLATFORM_BRANDING = 'Generated with GeniusUp Platform';

export const exportToExcel = (sheets: { name: string; data: any[][] }[], baseFileName: string) => {
  const workbook = XLSX.utils.book_new();
  const generatedAt = new Date().toLocaleString();

  sheets.forEach((sheet, index) => {
    const isLast = index === sheets.length - 1;
    const data = isLast
      ? [...sheet.data, [], [PLATFORM_BRANDING], [`Exported: ${generatedAt}`]]
      : sheet.data;
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
  });

  const fileName = `GeniusUp_${baseFileName}.xlsx`;
  XLSX.writeFile(workbook, fileName);
};