const MONTH_NAMES_ = {
  ene: 1, enero: 1, feb: 2, febrero: 2, mar: 3, marzo: 3, abr: 4, abril: 4,
  may: 5, mayo: 5, jun: 6, junio: 6, jul: 7, julio: 7, ago: 8, agosto: 8,
  sep: 9, sept: 9, septiembre: 9, setiembre: 9, oct: 10, octubre: 10,
  nov: 11, noviembre: 11, dic: 12, diciembre: 12,
};
 
function parseDate(text, today) {
  if (text === null || text === undefined) return null;
  today = today || new Date();
  const t = removeAccents_(String(text).toLowerCase()).trim();
 
  let m = t.match(/(\d{1,2})\s*(?:de|-|\/|\.|\s)\s*([a-z]{3,10})\.?\s*(?:de|del|-|\/|\.|\s)\s*(\d{2,4})/);
  if (m && MONTH_NAMES_[m[2]]) {
    return buildDate_(+m[1], MONTH_NAMES_[m[2]], +m[3], m[3].length, today);
  }
 
  m = t.match(/(\d{4})\s*[\/\-\.\s_]+\s*(\d{1,2})\s*[\/\-\.\s_]+\s*(\d{1,2})(?!\d)/);
  if (m) return buildDate_(+m[3], +m[2], +m[1], 4, today);
 
  m = t.match(/(\d{1,2})\s*[\/\-\.\s_]+\s*(\d{1,2})\s*[\/\-\.\s_]+\s*(\d{2,4})(?!\d)/);
  if (m) {
    let day = +m[1], month = +m[2];
    if (month > 12 && day <= 12) { const x = day; day = month; month = x; }
    return buildDate_(day, month, +m[3], m[3].length, today);
  }
 
  m = t.match(/(?:^|\D)(\d{2})(\d{2})(\d{4})(?:\D|$)/);
  if (m) return buildDate_(+m[1], +m[2], +m[3], 4, today);
 
  return null;
}
 
function parseBirthDate(text, emailDate, statedAge) {
  const base = parseDate(text, emailDate);
  if (typeof statedAge !== 'number') return base;
  const fits = d => d && d <= emailDate && Math.abs(calculateAge(d, emailDate) - statedAge) <= 1;
  if (fits(base)) return base;
  const t = String(text);
  const m = t.match(/(\d{1,2})\D+(\d{1,2})\D+(\d{2,4})(?!\d)/);
  if (m) {
    const candidates = [];
    const a = +m[1], b = +m[2], y = +m[3];
    const years = m[3].length === 2 ? [1900 + y, 2000 + y] : [y];
    years.forEach(yr => {
      candidates.push(buildDate_(a, b, yr, 4, emailDate));
      candidates.push(buildDate_(b, a, yr, 4, emailDate));
    });
    const match = candidates.find(fits);
    if (match) return match;
  }
  return base;
}
 
function buildDate_(day, month, year, yearDigits, today) {
  if (yearDigits === 2) {
    const century = year <= today.getFullYear() % 100 ? 2000 : 1900;
    year += century;
  } else if (yearDigits === 3) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(year, month - 1, day, 12, 0, 0);
  if (d.getMonth() !== month - 1) return null;
  return d;
}
 
function calculateAge(birthDate, reference) {
  let age = reference.getFullYear() - birthDate.getFullYear();
  const m = reference.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && reference.getDate() < birthDate.getDate())) age--;
  return age;
}
 
function formatDate(d) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return dd + '/' + mm + '/' + d.getFullYear();
}
 
