function processEmails() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const log = getLogSheet_();
    const processedIds = getProcessedIds_(log);
    const processedLabel = getLabel_(CONFIG.PROCESSED_LABEL);
    const reviewLabel = getLabel_(CONFIG.REVIEW_LABEL);
    const senders = Object.keys(getRadiologists_());
    if (!senders.length) throw new Error('No hay radiólogos configurados en CONFIG.RADIOLOGISTS.');
 
    const query = 'in:inbox category:primary from:(' + senders.join(' OR ') + ')' +
                  ' after:' + CONFIG.START_DATE + ' newer_than:' + CONFIG.LOOKBACK_DAYS + 'd';
    const threads = GmailApp.search(query, 0, 100);
 
    for (const thread of threads) {
      let threadHasIssues = false, threadProcessed = false;
      for (const msg of thread.getMessages()) {
        const id = msg.getId();
        if (processedIds[id]) continue;
        const from = msg.getFrom();
        const email = (from.match(/<([^>]+)>/) || [null, from])[1].trim().toLowerCase();
        if (senders.indexOf(email) < 0) continue;
        if (msg.getDate() < new Date(CONFIG.START_DATE.replace(/\//g, '-') + 'T00:00:00')) continue;
 
        const result = processMessage_(msg, from, getRadiologists_()[email]);
        log.appendRow([new Date(), id, msg.getDate(), from, msg.getSubject(),
                       result.written, result.duplicates, result.status, result.details]);
        processedIds[id] = true;
        if (result.status !== 'OK') threadHasIssues = true;
        threadProcessed = true;
      }
      if (threadProcessed) thread.addLabel(processedLabel);
      if (threadHasIssues) thread.addLabel(reviewLabel);
    }
  } catch (e) {
    sendAlert_('Error en el automatizador de pacientes', e && e.stack ? e.stack : String(e));
    throw e;
  } finally {
    lock.releaseLock();
  }
}
 
function processMessage_(msg, from, senderCity) {
  const senderName = (from.split('<')[0] || '').replace(/"/g, '').trim();
  const r = extractPatients(msg.getPlainBody(), msg.getDate(), senderName, senderCity);
  if (!r.patients.length) {
    return { written: 0, duplicates: 0, status: 'REVISAR',
             details: 'No se encontró ningún paciente en el correo' };
  }
  const sheet = getMonthSheet(msg.getDate());
  const res = writePatients(sheet, r.patients);
  const withIssues = r.patients.filter(p => p.needsReview);
  return {
    written: res.written, duplicates: res.duplicates,
    status: withIssues.length ? 'REVISAR' : 'OK',
    details: withIssues.map(p => (p.name || p.document || '?') + ': ' + p.issues.join(', ')).join(' | '),
  };
}
 
function getRadiologists_() {
  const map = {};
  CONFIG.RADIOLOGISTS.forEach(r => {
    const email = String(typeof r === 'string' ? r : r.email || '').trim().toLowerCase();
    if (email) map[email] = typeof r === 'string' ? '' : String(r.city || '').trim();
  });
  return map;
}
 
function getLogSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ID_REGISTRO');
  let book;
  if (id) {
    try { book = SpreadsheetApp.openById(id); } catch (e) { book = null; }
  }
  if (!book) {
    book = SpreadsheetApp.create('Automatizador pacientes - Registro');
    props.setProperty('ID_REGISTRO', book.getId());
    const s = book.getSheets()[0];
    s.setName('Registro');
    s.appendRow(['Procesado el', 'ID del correo', 'Fecha del correo', 'Remitente', 'Asunto',
                 'Pacientes escritos', 'Duplicados omitidos', 'Estado', 'Detalle']);
    s.setFrozenRows(1);
  }
  return book.getSheetByName('Registro');
}
 
function getProcessedIds_(log) {
  const last = log.getLastRow();
  const ids = {};
  if (last < 2) return ids;
  const start = Math.max(2, last - 5000);
  log.getRange(start, 2, last - start + 1, 1).getValues().forEach(r => ids[r[0]] = true);
  return ids;
}
 
function getLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}
 
function sendAlert_(subject, body) {
  const props = PropertiesService.getScriptProperties();
  const last = +(props.getProperty('ULTIMA_ALERTA') || 0);
  if (Date.now() - last < 60 * 60 * 1000) return;
  props.setProperty('ULTIMA_ALERTA', String(Date.now()));
  const to = CONFIG.ALERT_EMAIL || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(to, subject, body + '\n\nRevisa el registro: ' +
                    'https://docs.google.com/spreadsheets/d/' + props.getProperty('ID_REGISTRO'));
}
 
