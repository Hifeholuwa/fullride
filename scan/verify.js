// The gate. The AI only suggests. Nothing reaches the website unless it passes every check in here.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const squeeze = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐-―]/g, '-').replace(/\s+/g, '');

/** True if the page really contains these words. Spaces are ignored, because some pages break words apart. */
export const onPage = (quote, text) => squeeze(quote).length >= 8 && squeeze(text).includes(squeeze(quote));

/** True if the quote names this exact day, month and year. */
export function names(quote, iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const q = squeeze(quote);
  const m = `(?:${MONTHS[month - 1]}|${MONTHS[month - 1].slice(0, 3)}(?![a-z]))`;
  const found = [
    ...q.matchAll(new RegExp(`(?<!\\d)0?${day}(?:st|nd|rd|th)?(?:of)?${m}[,.]?(20\\d\\d)?`, 'g')),
    ...q.matchAll(new RegExp(`${m}0?${day}(?:st|nd|rd|th)?(?!\\d(?!0\\d\\d))(?:[,.]?(20\\d\\d))?`, 'g')),
  ];
  if (q.includes(iso)) return true;
  // A year written beside the date must be the right one. Otherwise the quote has to mention it somewhere.
  return found.some((hit) => (hit[1] ? Number(hit[1]) === year : new RegExp(`(?<!\\d)${year}(?!\\d)`).test(q)));
}

const REAL = (iso) => /^\d{4}-\d\d-\d\d$/.test(iso ?? '') && new Date(`${iso}T00:00:00Z`).toISOString?.().slice(0, 10) === iso;
const valid = (iso) => { try { return REAL(iso); } catch { return false; } };
const plain = (text, max) => typeof text === 'string' && text.length > 8 && text.length <= max && !/https?:|www\.|<|>|@/.test(text);
const HAS_DATE = new RegExp(`\\b(${MONTHS.join('|')})\\b|\\b20\\d\\d\\b`, 'i');

/**
 * Compare the AI's answer with the page we read ourselves.
 * Returns { ok: true, patch } to publish, or { ok: false, why } to leave the site as it is and ask a person.
 */
export function judge(item, answer, text, day) {
  const no = (why) => ({ ok: false, why });
  if (!answer || !['same', 'changed', 'unclear'].includes(answer.status)) return no('The answer was not usable.');
  if (answer.status === 'unclear') return no(answer.note || 'The page was not clear enough.');
  if (answer.rules_changed) return no(`Who can apply may have changed. ${answer.note ?? ''}`.trim());
  const patch = { seen: day };

  if (answer.status === 'same') {
    const window = item.windows.find((w) => w.close >= day && !w.expected);
    if (!window) return { ok: true, patch };
    if (!onPage(answer.quote ?? '', text) || !names(answer.quote, window.close)) return no('It said nothing changed, but its quote does not show our closing date.');
    return { ok: true, patch: { ...patch, proof: answer.quote.trim() } };
  }

  const windows = answer.windows ?? [];
  if (!windows.length || windows.length > 3) return no(`The dates may have changed. ${answer.note ?? ''}`.trim());
  const limit = `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
  const clean = [];
  for (const w of windows) {
    if (!valid(w.close) || (w.open && !valid(w.open))) return no('A date was not a real date.');
    if (w.close < day || w.close > limit) return no(`The closing date ${w.close} is in the past or more than a year away.`);
    if (w.open && w.open >= w.close) return no('It opens after it closes.');
    if (!onPage(w.quote ?? '', text)) return no('The quote is not on the official page.');
    if (!names(w.quote, w.close)) return no(`The quote does not show the closing date ${w.close}.`);
    clean.push(w.open ? { open: w.open, close: w.close } : { close: w.close });
  }
  if (!plain(answer.first, 130) || HAS_DATE.test(answer.first)) return no('The next step was too long, or held a date we can’t keep fresh.');
  clean.sort((a, b) => a.close.localeCompare(b.close));
  return { ok: true, patch: { ...patch, windows: clean, first: answer.first.trim(), proof: windows.find((w) => w.close === clean[0].close).quote.trim() } };
}
