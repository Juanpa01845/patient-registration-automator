const HEADER_SYNONYMS_ = {
  date: ['fecha'],
  documentType: ['tipo de documento', 'tipo documento', 'tipo doc', 'tipo de doc'],
  document: ['documento', 'numero de documento', 'no documento', 'n documento'],
  name: ['nombre', 'nombres', 'nombre completo', 'paciente', 'nombre paciente'],
  age: ['edad'],
  birthDate: ['fecha de nacimiento', 'fecha nacimiento', 'fecha nac', 'f nacimiento'],
  study: ['estudio', 'examen', 'motivo'],
  doctor: ['doctor', 'medico', 'dr', 'doctor a', 'medico remitente'],
  observation: ['observacion', 'observaciones', 'obs'],
  city: ['ciudad', 'municipio', 'sede'],
};
const DEFAULT_ORDER_ = ['date', 'documentType', 'document', 'name', 'age',
                        'birthDate', 'study', 'doctor', 'observation'];
const OPTIONAL_FIELDS_ = ['city'];
 
const MIN_ROW_HEIGHT_ = 40;
 
function getMonthSheet(date) {
  const year = date.getFullYear();
  const id = CONFIG.SPREADSHEETS_BY_YEAR[year];
  if (!id || /YOUR_SPREADSHEET_ID/.test(id)) {
    throw new Error('No hay Google Sheets configurado para el año ' + year +
                    '. Agrega su ID en CONFIG.SPREADSHEETS_BY_YEAR (archivo Config.gs).');
  }
  const book = SpreadsheetApp.openById(id);
  const target = normalizeText_(CONFIG.MONTH_SHEETS[date.getMonth()]);
  const sheets = book.getSheets();
  const sheet = sheets.find(s => normalizeText_(s.getName()).indexOf(target) === 0)
             || sheets.find(s => normalizeText_(s.getName()).indexOf(target) >= 0);
  if (!sheet) {
    throw new Error('No encontré la hoja "' + CONFIG.MONTH_SHEETS[date.getMonth()] + '" en el archivo de ' +
                    year + '. Crea la pestaña con la plantilla.');
  }
  return sheet;
}
 
function readLayout_(sheet) {
  const rows = Math.min(10, Math.max(1, sheet.getLastRow()));
  const width = Math.min(sheet.getMaxColumns(), Math.max(15, sheet.getLastColumn()));
  const values = sheet.getRange(1, 1, rows, width).getDisplayValues();
  for (let r = 0; r < values.length; r++) {
    const columns = {};
    values[r].forEach((cell, c) => {
      const field = fieldOfHeader_(cell);
      if (field && columns[field] === undefined) columns[field] = c + 1;
    });
    if (columns.name && columns.document) {
      DEFAULT_ORDER_.forEach(field => {
        if (columns[field] === undefined) throw new Error('Falta la columna "' + field + '" en la hoja ' + sheet.getName());
      });
      const used = Object.keys(columns).map(k => columns[k]);
      const numberCol = columns.date > 1 && !values[r][columns.date - 2] ? columns.date - 1 : null;
      return {
        headerRow: r + 1, columns: columns, numberCol: numberCol,
        firstCol: Math.min.apply(null, used.concat(numberCol || used[0])),
        lastCol: Math.max.apply(null, used),
      };
    }
  }
  const columns = {};
  DEFAULT_ORDER_.forEach((field, i) => columns[field] = i + 1);
  return { headerRow: 1, columns: columns, numberCol: null, firstCol: 1, lastCol: 9 };
}
 
function fieldOfHeader_(cell) {
  const e = normalizeText_(cell);
  if (!e) return null;
  const fields = DEFAULT_ORDER_.concat(OPTIONAL_FIELDS_);
  for (const field of fields) if (HEADER_SYNONYMS_[field].indexOf(e) >= 0) return field;
  for (const field of fields) {
    for (const s of HEADER_SYNONYMS_[field]) if (s.length >= 6 && editDistance_(e, s) <= 2) return field;
  }
  return null;
}
 
function writePatients(sheet, patients) {
  const layout = readLayout_(sheet);
  const col = layout.columns;
  const firstRow = layout.headerRow + 1;
  const last = lastDataRow_(sheet, firstRow, [col.name, col.document]);
 
  const existing = {};
  if (last >= firstRow) {
    const n = last - firstRow + 1;
    const docs = sheet.getRange(firstRow, col.document, n, 1).getDisplayValues();
    const names = sheet.getRange(firstRow, col.name, n, 1).getDisplayValues();
    const studies = sheet.getRange(firstRow, col.study, n, 1).getDisplayValues();
    const dates = sheet.getRange(firstRow, col.date, n, 1).getValues();
    for (let i = 0; i < n; i++) {
      const d = dates[i][0] instanceof Date ? dates[i][0] : (parseDate(dates[i][0]) || dates[i][0]);
      existing[patientKey({
        document: cleanDocument_(docs[i][0]), name: names[i][0], study: studies[i][0], date: d,
      })] = true;
    }
  }
 
  let row = last + 1, written = 0, duplicates = 0;
  for (const p of patients) {
    const k = patientKey(p);
    if (existing[k]) { duplicates++; continue; }
    existing[k] = true;
    prepareRow_(sheet, row, layout);
    writeRow_(sheet, row, layout, p);
    row++; written++;
  }
  return { written: written, duplicates: duplicates };
}
 
function prepareRow_(sheet, row, layout) {
  const width = layout.lastCol - layout.firstCol + 1;
  const range = sheet.getRange(row, layout.firstCol, 1, width);
  if (range.getFormulas()[0].some(String)) sheet.insertRowBefore(row);
 
  if (row > layout.headerRow + 1 &&
      sheet.getRange(row, layout.columns.date).getBackground().toLowerCase() === '#ffffff') {
    sheet.getRange(layout.headerRow + 1, layout.firstCol, 1, width)
         .copyFormatToRange(sheet, layout.firstCol, layout.lastCol, row, row);
  }
  if (layout.numberCol) {
    const cell = sheet.getRange(row, layout.numberCol);
    if (cell.getValue() === '') cell.setValue(row - layout.headerRow);
  }
}
 
function writeRow_(sheet, row, layout, p) {
  const col = layout.columns;
  sheet.getRange(row, col.document).setNumberFormat('@');
  [col.date, col.birthDate].forEach(c => sheet.getRange(row, c).setNumberFormat('dd/mm/yyyy'));
 
  const byColumn = {};
  DEFAULT_ORDER_.concat(OPTIONAL_FIELDS_).forEach(field => {
    if (col[field] === undefined) return;
    let v = p[field];
    if (v === undefined || v === null) v = '';
          if (typeof v === 'string' && /^[=+@]/.test(v)) v = "'" + v;
    byColumn[col[field]] = v;
  });
  const cols = Object.keys(byColumn).map(Number).sort((a, b) => a - b);
  let start = 0;
  for (let i = 1; i <= cols.length; i++) {
    if (i === cols.length || cols[i] !== cols[i - 1] + 1) {
      const span = cols.slice(start, i);
      sheet.getRange(row, span[0], 1, span.length).setValues([span.map(c => byColumn[c])]);
      start = i;
    }
  }
  fitRowHeight_(sheet, row);
}
 
function fitRowHeight_(sheet, row) {
  SpreadsheetApp.flush();
  sheet.autoResizeRows(row, 1);
  if (sheet.getRowHeight(row) < MIN_ROW_HEIGHT_) sheet.setRowHeight(row, MIN_ROW_HEIGHT_);
}
 
function lastDataRow_(sheet, firstRow, columns) {
  const sheetLast = sheet.getLastRow();
  if (sheetLast < firstRow) return firstRow - 1;
  const n = sheetLast - firstRow + 1;
  const data = columns.map(c => sheet.getRange(firstRow, c, n, 1).getDisplayValues());
  for (let i = n - 1; i >= 0; i--) {
    if (data.some(d => String(d[i][0]).trim() !== '')) return firstRow + i;
  }
  return firstRow - 1;
}
 
