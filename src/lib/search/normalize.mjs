// Arabic/English text normalisation shared by indexing and querying.
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩', FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export function normalize(input) {
  if (input == null) return '';
  let s = String(input).normalize('NFKC').toLowerCase();
  s = s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');           // diacritics, tatweel
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤ]/g, 'و').replace(/[ئ]/g, 'ي');
  s = s.replace(/[٠-٩]/g, (c) => AR_DIGITS.indexOf(c)).replace(/[۰-۹]/g, (c) => FA_DIGITS.indexOf(c));
  s = s.replace(/[^\p{L}\p{N}.]+/gu, ' ');                                   // keep letters, digits, dots (versions)
  s = s.replace(/(^|\s)\.+|\.+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}
export function tokenize(q) { return normalize(q).split(' ').filter(Boolean).slice(0, 8); }
// "2000hd" -> also split digit/letter boundaries so "starsat2000hd" matches "starsat 2000 hd".
export function splitBoundaries(tok) { return tok.replace(/(\p{L})(\p{N})/gu, '$1 $2').replace(/(\p{N})(\p{L})/gu, '$1 $2').split(' ').filter(Boolean); }
export function squash(s) { return normalize(s).replace(/ /g, ''); }
// Regex that matches a word in any Arabic spelling variant, for client-side highlighting of the original text.
export function arabicInsensitiveRegex(tokens) {
  const cls = { 'ا': '[اأإآٱ]', 'ي': '[يى]', 'ه': '[هة]', 'و': '[وؤ]' };
  const esc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = tokens.filter((t) => t.length >= 2).map((t) => [...t].map((c) => (cls[c] ? cls[c] : esc(c)) + '[\\u064B-\\u065F\\u0670\\u0640]*').join(''));
  return parts.length ? new RegExp(`(${parts.join('|')})`, 'giu') : null;
}
