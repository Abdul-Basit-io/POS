import ExcelJS from 'exceljs';

// NOTE: this file introduces one new dependency not used elsewhere in the
// project — `exceljs` — since generating a real, valid .xlsx binary without
// a library isn't practical. CSV needs no dependency and is hand-rolled
// below. If `exceljs` isn't already installed, add it with:
//   npm install exceljs

const escapeCsvValue = (value) => {
  if (value === null || value === undefined) return '';

  let stringValue = value;
  if (Array.isArray(value)) stringValue = value.join('; ');
  else if (value instanceof Date) stringValue = value.toISOString();
  else stringValue = String(value);

  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

/**
 * Builds a CSV string from an array of flat (or shallow-array-valued) rows.
 * `columns` is [{ key, label }] — `key` reads from each row, `label` is the
 * header text.
 */
export const buildCsv = (rows, columns) => {
  const header = columns.map((col) => escapeCsvValue(col.label)).join(',');
  const lines = rows.map((row) => columns.map((col) => escapeCsvValue(row[col.key])).join(','));
  return [header, ...lines].join('\n');
};

/**
 * Builds a .xlsx buffer from the same row/column shape as buildCsv.
 */
export const buildExcelBuffer = async (rows, columns, sheetName = 'Report') => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31)); // Excel sheet name limit

  sheet.columns = columns.map((col) => ({ header: col.label, key: col.key, width: col.width || 22 }));

  rows.forEach((row) => {
    const flatRow = {};
    columns.forEach((col) => {
      let value = row[col.key];
      if (Array.isArray(value)) value = value.join('; ');
      if (value instanceof Date) value = value.toISOString();
      flatRow[col.key] = value;
    });
    sheet.addRow(flatRow);
  });

  sheet.getRow(1).font = { bold: true };

  return workbook.xlsx.writeBuffer();
};

/**
 * Single exit point every report controller calls. Reads `?export=` off the
 * request and either streams a CSV/Excel file or falls back to the
 * project's standard JSON response shape.
 *
 * `columns` is required whenever export is supported for a given report —
 * pass it even on the JSON path so the same call site works for both.
 */
export const sendReportResponse = async (req, res, { message, data, pagination, columns, filename }) => {
  const exportFormat = String(req.query.export || '').toLowerCase();

  if (exportFormat === 'csv') {
    const csv = buildCsv(data, columns);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    return res.status(200).send(csv);
  }

  if (exportFormat === 'excel') {
    const buffer = await buildExcelBuffer(data, columns, filename);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    return res.status(200).send(Buffer.from(buffer));
  }

  return res.status(200).json({
    message,
    data,
    pagination,
  });
};