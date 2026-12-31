// Reads an official page as plain text, and picks out the parts that matter. No AI in here.
const NAMES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', pound: '£', euro: '€', hellip: '…' };

export function toText(html) {
  return html
    .replace(/<!--[\s\S]*?-->|<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/?(p|div|li|ul|ol|h\d|tr|table|section|article|header|footer|br|dt|dd|main|nav|option|button)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(x?)([\da-f]+);/gi, (all, hex, code) => { const n = parseInt(code, hex ? 16 : 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; })
    .replace(/&(\w+);/g, (all, name) => NAMES[name] ?? all)
    .split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

const MATTERS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b20\d\d\b|deadline|clos(e|es|ed|ing)\b|opens?\b|apply by|extended/i;
/** The lines that mention dates or deadlines. If these stay the same, nothing worth checking has changed. */
export const signal = (text) => [...new Set(text.split('\n').filter((line) => MATTERS.test(line)))].join('\n');

export async function readPage(url) {
  const reply = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ScholarshipDateChecker/1.0)', Accept: 'text/html' } });
  if (!reply.ok) throw new Error(`the page answered ${reply.status}`);
  if (!/html/.test(reply.headers.get('content-type') ?? '')) throw new Error('not a web page');
  const text = toText(await reply.text());
  if (text.length < 400) throw new Error('the page came back almost empty');
  return text;
}
