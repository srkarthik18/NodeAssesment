const { parse } = require('csv-parse');
const XLSX = require('xlsx');
const fs = require('fs');

function parseFile(filePath, originalName) {
  // Use original filename for extension detection if provided
  const nameToCheck = originalName || filePath;
  if (nameToCheck.endsWith('.csv')) {
    return parseCsv(filePath);
  } else if (nameToCheck.endsWith('.xlsx') || nameToCheck.endsWith('.xls')) {
    return parseXlsx(filePath);
  }
  throw new Error('Unsupported file type');
}

function parseCsv(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(parse({ columns: true, trim: true }))
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

function parseXlsx(filePath) {
  const wb = XLSX.readFile(filePath);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: '' });
}

module.exports = { parseFile };
