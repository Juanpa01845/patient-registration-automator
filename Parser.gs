const FIELD_SYNONYMS_ = {
  documentType: ['tipo documento', 'tipo de documento', 'tipo doc', 'tipo de doc', 'tipo id',
                 'tipo de id', 'tipo identificacion', 'tipo de identificacion', 'td'],
  document: ['documento', 'numero documento', 'numero de documento', 'no documento', 'nro documento',
             'n documento', 'num documento', 'documento de identidad', 'documento identidad',
             'identificacion', 'numero de identificacion', 'numero identificacion', 'id', 'doc',
             'cedula', 'no de documento', 'nro de documento', 'n de documento'],
  name: ['nombre', 'nombres', 'paciente', 'nombre paciente', 'nombre del paciente', 'nombre completo',
         'nombres y apellidos', 'nombre y apellido', 'nombre y apellidos'],
  age: ['edad'],
  birthDate: ['fecha nacimiento', 'fecha de nacimiento', 'f nacimiento', 'f de nacimiento',
              'fecha nac', 'f nac', 'fn', 'nacimiento', 'fecha de nac'],
  study: ['motivo', 'motivo de consulta', 'motivo consulta', 'motivo del estudio',
          'estudio', 'estudios', 'examen', 'examenes', 'estudio solicitado', 'examen solicitado',
          'tipo de estudio', 'tipo estudio', 'procedimiento', 'servicio'],
  doctor: ['doctor', 'doctora', 'dr', 'dra', 'medico', 'medica', 'radiologo', 'radiologa',
           'medico remitente', 'medico tratante', 'remitente', 'remite'],
  city: ['ciudad', 'municipio', 'ciudad de origen', 'sede', 'lugar'],
  observation: ['observacion', 'observaciones', 'obs', 'nota', 'notas', 'comentario', 'comentarios'],
};
 
const DOCUMENT_TYPES_ = {
  'cc': 'CC', 'c c': 'CC', 'cedula': 'CC', 'cedula de ciudadania': 'CC', 'cedula ciudadania': 'CC',
  'ti': 'TI', 't i': 'TI', 'tarjeta de identidad': 'TI', 'tarjeta identidad': 'TI',
};
 
const IGNORED_LINES_ = ['clave', 'contrasena', 'password', 'pass', 'usuario', 'user', 'any', 'anydesk',
                        'pin', 'codigo de acceso', 'acceso', 'link', 'enlace'];
 
const FIELDS_ = Object.keys(FIELD_SYNONYMS_);
 
function extractPatients(text, emailDate, senderName, senderCity) {
  emailDate = emailDate || new Date();
  const lines = cleanBody_(text).split('\n');
  const blocks = [];
  let current = {};
  let lastField = null;
 
  for (const line of lines) {
    if (!line.trim()) { lastField = null; continue; }
    if (isIgnoredLine_(line)) { lastField = null; continue; }
    const pairs = parseLine_(line);
    if (!pairs) {
      if ((lastField === 'study' || lastField === 'observation') && line.indexOf(':') < 0) {
        if (/[A-Za-zÁÉÍÓÚáéíóúÑñ0-9]/.test(line)) current[lastField] += ' ' + line.trim();
        continue;
      }
      const field = guessUnlabeledField_(line, current);
      if (field) { current[field] = line.trim(); lastField = field; }
      continue;
    }
    for (const [field, value] of pairs) {
      lastField = null;
      if (!value) continue;
      if (field === 'observation') {
        current.observation = current.observation ? current.observation + '; ' + value : value;
        lastField = field;
        continue;
      }
      if (current[field] !== undefined) {
        if (isSameValue_(field, current[field], value)) continue;
        if (field === 'documentType' && !current.document) { current[field] = value; continue; }
        blocks.push(current);
        current = {};
      }
      current[field] = value;
      lastField = field;
    }
  }
  blocks.push(current);
 
  const patients = blocks
    .filter(b => b.name || b.document)
    .map(b => normalizePatient_(b, emailDate, senderName, senderCity));
 
  const seen = {};
  const unique = patients.filter(p => {
    const k = patientKey(p);
    if (seen[k]) return false;
    seen[k] = true;
    return true;
  });
  return { patients: unique };
}
 
const GREETINGS_ = ['buenos', 'buenas', 'buen', 'hola', 'gracias', 'saludos', 'cordial', 'cordialmente',
                    'atentamente', 'envio', 'adjunto', 'favor', 'muchas', 'feliz', 'quedo', 'att', 'enviado'];
 
function guessUnlabeledField_(line, current) {
  const t = line.trim();
  const n = normalizeText_(t);
  if (!n || GREETINGS_.indexOf(n.split(' ')[0]) >= 0) return null;
 
  if (/^[\d.\s]+$/.test(t)) {
    const digits = t.replace(/\D/g, '');
    if (!current.document && digits.length >= 6 && digits.length <= 12) return 'document';
  }
  if (/^[\d\s\/\-.]+$/.test(t) && parseDate(t) && !current.birthDate) return 'birthDate';
 
  const words = n.split(' ');
  const lettersOnly = !/\d/.test(t);
  const upperCase = t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(t);
  if (lettersOnly && upperCase && words.length >= 2 && words.length <= 6 &&
      !current.name && !current.document && !current.study) return 'name';
  if (lettersOnly && upperCase && words.length <= 5 && (current.name || current.document) &&
      (current.document || current.birthDate) && !current.doctor && !current.study) return 'doctor';
  if (words.length >= 5 && (current.name || current.document) && !current.study) return 'study';
  return null;
}
 
function patientKey(p) {
  const date = p.date instanceof Date ? formatDate(p.date) : String(p.date || '');
  return [String(p.document || normalizeText_(p.name)).toUpperCase(),
          normalizeText_(p.study || ''), date].join('|');
}
 
function cleanBody_(text) {
  let t = String(text || '').replace(/\r/g, '').replace(/\u00A0/g, ' ');
  const cut = t.search(/\n\s*(El .{5,120} escribi[oó]:|On .{5,120} wrote:|-{2,}\s*Mensaje original|-{2,}\s*Original Message)/i);
  if (cut > 0) t = t.slice(0, cut);
  return t.split('\n').filter(l => !/^\s*>/.test(l)).join('\n');
}
 
function parseLine_(line) {
  const clean = line.replace(/^[\s\-•*·>\d.)]*(?=[A-Za-zÁÉÍÓÚáéíóúÑñ])/, '').trim();
  if (!clean) return null;
 
  const m = clean.match(/^([^:=\t]{1,45}?)\s*[:=\t]\s*(.*)$/);
  if (m) {
    const label = m[1], value = m[2].trim();
    const docType = documentTypeOf_(label);
    if (docType) return [['documentType', docType], ['document', value]];
    const field = fieldOf_(label);
    if (field) return splitDocumentType_(field, value);
  }
 
  const n = normalizeText_(clean);
  const words = n.split(' ');
  for (let k = Math.min(4, words.length - 1); k >= 1; k--) {
    const label = words.slice(0, k).join(' ');
    const docType = DOCUMENT_TYPES_[label];
    const rest = removeWords_(clean, k);
    if (docType && /\d/.test(rest)) return [['documentType', docType], ['document', rest]];
    const field = exactField_(label);
    if (!field || !rest) continue;
    const originalLabel = clean.trim().split(/[\s.:,;\-\/]+/).slice(0, k).join(' ');
    const isUpper = /[A-ZÁÉÍÓÚÑ]/.test(originalLabel) && originalLabel === originalLabel.toUpperCase();
    const hasDot = new RegExp('^' + originalLabel.split(' ').join('[\\s.]+') + '\\.', 'i').test(clean.trim());
    const isNumeric = ['document', 'age', 'birthDate'].indexOf(field) >= 0 && /\d/.test(rest);
    if (isNumeric || isUpper || hasDot) return splitDocumentType_(field, rest);
  }
  return null;
}
 
function splitDocumentType_(field, value) {
  if (field === 'document') {
    const words = normalizeText_(value).split(' ');
    for (let k = Math.min(3, words.length - 1); k >= 1; k--) {
      const type = DOCUMENT_TYPES_[words.slice(0, k).join(' ')];
      if (type) return [['documentType', type], ['document', removeWords_(value, k)]];
    }
  }
  return [[field, value]];
}
 
function removeWords_(text, k) {
  let t = String(text).trim();
  for (let i = 0; i < k; i++) t = t.replace(/^[^\s.:,;\-\/]+[\s.:,;\-\/]*/, '');
  return t.trim();
}
 
function isIgnoredLine_(line) {
  const n = normalizeText_(line);
  return IGNORED_LINES_.some(w => n === w || n.indexOf(w + ' ') === 0);
}
 
function exactField_(label) {
  for (const field of FIELDS_) if (FIELD_SYNONYMS_[field].indexOf(label) >= 0) return field;
  return null;
}
 
function fieldOf_(rawLabel) {
  const e = normalizeText_(rawLabel);
  if (!e) return null;
  const exact = exactField_(e);
  if (exact) return exact;
  let best = null, bestDist = Infinity;
  for (const field of FIELDS_) {
    for (const s of FIELD_SYNONYMS_[field]) {
      if (s.length < 4) continue;
      const tolerance = s.length <= 6 ? 1 : s.length <= 12 ? 2 : 3;
      const d = editDistance_(e, s);
      if (d <= tolerance && d < bestDist) { best = field; bestDist = d; }
    }
  }
  return best;
}
 
function documentTypeOf_(label) {
  return DOCUMENT_TYPES_[normalizeText_(label)] || null;
}
 
function isSameValue_(field, a, b) {
  if (field === 'birthDate') {
    const da = parseDate(a), db = parseDate(b);
    if (da && db) return da.getTime() === db.getTime();
  }
  if (field === 'document') return cleanDocument_(a) === cleanDocument_(b);
  return normalizeText_(a) === normalizeText_(b);
}
 
function normalizePatient_(b, emailDate, senderName, senderCity) {
  const issues = [];
  const p = {
    date: new Date(emailDate.getFullYear(), emailDate.getMonth(), emailDate.getDate(), 12),
    documentType: '', document: '', name: '', age: '', birthDate: '',
    study: '', doctor: '', observation: '', city: '', needsReview: false, issues: issues,
  };
 
  p.documentType = b.documentType ? (DOCUMENT_TYPES_[normalizeText_(b.documentType)]
                                     || String(b.documentType).trim().toUpperCase()) : '';
  p.document = b.document ? cleanDocument_(b.document) : '';
  p.name = b.name ? formatName_(b.name) : '';
  p.study = b.study ? String(b.study).trim().replace(/\s+/g, ' ') : '';
  p.doctor = b.doctor ? formatName_(b.doctor) : '';
  p.observation = b.observation ? String(b.observation).trim() : '';
  p.city = b.city ? toTitleCase_(b.city) : (senderCity || '');
 
  if (b.birthDate) {
    const ageText = b.age ? String(b.age).match(/\d{1,3}/) : null;
    const ageNum = ageText && !/mes|dia|semana/i.test(b.age) ? +ageText[0] : undefined;
    const d = parseBirthDate(b.birthDate, emailDate, ageNum);
    if (d && d <= emailDate) p.birthDate = d;
    else issues.push('fecha de nacimiento ilegible ("' + String(b.birthDate).trim() + '")');
  }
 
  if (p.birthDate instanceof Date) {
    p.age = calculateAge(p.birthDate, emailDate);
  } else if (b.age) {
    const a = String(b.age).trim();
    const num = a.match(/^\D*(\d{1,3})\s*(a|años|anos|año|ano)?\.?\s*$/i);
    p.age = num ? +num[1] : a;
  }
 
  if (!p.documentType && p.document && typeof p.age === 'number') {
    p.documentType = p.age >= 18 ? 'CC' : 'TI';
  }
 
  if (!p.name) issues.push('falta nombre');
  if (!p.document) issues.push('falta documento');
  else if (!/\d/.test(p.document)) issues.push('documento sin números');
  if (!p.study) issues.push('falta motivo/estudio');
  if (!p.birthDate && !b.age) issues.push('falta fecha de nacimiento y edad');
  if (!p.city) issues.push('falta ciudad');
 
  if (issues.length) {
    p.needsReview = true;
    const note = CONFIG.REVIEW_MARK + ': ' + issues.join(', ');
    p.observation = p.observation ? note + ' | ' + p.observation : note;
  }
 
  if (typeof p.age === 'number') p.age = p.age + (p.age === 1 ? ' año' : ' años');
  return p;
}
 
function cleanDocument_(d) {
  return String(d).toUpperCase().replace(/^\s*(N[O°º]?\.?|NRO\.?|#)\s*/, '').replace(/[^0-9A-Z]/g, '');
}
 
function formatName_(t) {
  const clean = String(t).trim().replace(/\s+/g, ' ');
  if (CONFIG.NAME_FORMAT === 'upper') return clean.toUpperCase();
  if (CONFIG.NAME_FORMAT === 'original') return clean;
  return toTitleCase_(clean);
}
 
function toTitleCase_(t) {
  return String(t).trim().replace(/\s+/g, ' ').toLowerCase()
    .replace(/(^|[\s\-'])([a-záéíóúñü])/g, (x, a, b) => a + b.toUpperCase());
}
 
function removeAccents_(t) {
  return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '');
}
 
function normalizeText_(t) {
  return removeAccents_(String(t || '').toLowerCase())
    .replace(/[^a-z0-9ñ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
 
function editDistance_(a, b) {
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}
 
