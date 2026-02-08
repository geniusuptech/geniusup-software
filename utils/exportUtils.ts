import * as XLSX from 'xlsx';

export const exportToExcel = (sheets: { name: string; data: any[][] }[], baseFileName: string) => {
  const workbook = XLSX.utils.book_new();

  sheets.forEach(sheet => {
    const worksheet = XLSX.utils.aoa_to_sheet(sheet.data);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name);
  });

  const fileName = `GeniusUp_${baseFileName}.xlsx`;
  XLSX.writeFile(workbook, fileName);
};