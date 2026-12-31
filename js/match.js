// The matching rules. No page code in here, so it can be tested on its own.
export const QUESTIONS = [
  { id: 'degree', title: 'Where are you with your first degree?', options: [['yes', 'Finished'], ['final', 'In final year'], ['no', 'Not there yet'], ['masters', 'I have a master’s']] },
  { id: 'grade', title: 'What class of degree is it?', hint: 'Still studying? Pick the one you expect.', options: [['first', 'First Class'], ['21', '2:1'], ['22', '2:2'], ['third', 'Third or Pass'], ['unsure', 'Not sure']] },
  { id: 'age', title: 'How old are you?', options: [['u25', '24 or under'], ['a29', '25 to 29'], ['a35', '30 to 35'], ['o36', '36 or over']] },
  { id: 'work', title: 'How much paid work have you done since graduating?', options: [['none', 'None yet'], ['y1', 'Under 2 years'], ['y2', '2 to 3 years'], ['y3', 'Over 3 years']] },
  { id: 'nysc', title: 'Have you finished NYSC?', options: [['done', 'Yes'], ['serving', 'Serving now'], ['no', 'Not yet'], ['exempt', 'I’m exempt']] },
  { id: 'field', title: 'What do you want to study?', options: [['energy', 'Engineering or energy'], ['science', 'Science, tech or health'], ['business', 'Business or economics'], ['law', 'Law, politics or rights'], ['arts', 'Arts, education or other']] },
  { id: 'place', title: 'Where would you love to go?', options: [['any', 'Anywhere'], ['uk', 'The UK'], ['europe', 'Europe'], ['africa', 'Africa'], ['america', 'The USA']] },
];

/** Compare one scholarship with the answers so far. Unanswered questions never rule anything out. */
export function check(item, answers) {
  const reasons = [];
  const add = (kind, text, later = false) => reasons.push({ kind, text, later });
  if (answers.degree === 'no') add('no', 'Needs a first degree, or to be close to one', true);
  if (answers.degree === 'final' && !item.finalOk) add('check', 'Ask if final-year students can apply');
  if (answers.degree === 'masters') {
    if (item.mastersNo) add('no', 'Not open to people who already have a master’s');
    else add('check', 'Ask if people with a master’s can apply');
  }
  if (answers.place && answers.place !== 'any' && !item.places.includes(answers.place)) add('no', `Takes you to ${item.short}, not where you chose`);
  for (const rule of item.rules) {
    const answer = answers[rule.ask];
    if (!answer) continue;
    if (rule.no?.includes(answer)) add('no', `Needs ${rule.need}`, rule.later);
    else if (rule.check?.includes(answer) || answer === 'unsure') add('check', `Needs ${rule.need}`);
  }
  const verdict = reasons.some((r) => r.kind === 'no') ? 'no' : reasons.length ? 'check' : 'fit';
  return { item, verdict, reasons, later: verdict === 'no' && reasons.every((r) => r.kind !== 'no' || r.later) };
}

/** Today's date in Nigeria, as YYYY-MM-DD. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

/** Where a scholarship stands on a given day: open, soon, varies or next. */
export function timing(item, day) {
  const window = item.windows.find((w) => w.close >= day);
  if (window && (window.open ?? '') <= day && !window.expected) return { state: 'open', window, days: daysBetween(day, window.close) };
  if (window) return { state: 'soon', window, days: Math.max(0, daysBetween(day, window.open)) };
  return { state: item.varies ? 'varies' : 'next' };
}

const ORDER = { open: 0, soon: 1, varies: 2, next: 3 };

/** Every scholarship, checked and sorted: open ones first, nearest date first. */
export function match(items, answers, day) {
  const rows = items.map((item) => ({ ...check(item, answers), when: timing(item, day) }));
  const key = (row) => row.when.window ? (row.when.state === 'open' ? row.when.window.close : row.when.window.open) : '9999';
  return rows.sort((a, b) => ORDER[a.when.state] - ORDER[b.when.state] || key(a).localeCompare(key(b)) || (a.verdict === 'fit' ? 0 : 1) - (b.verdict === 'fit' ? 0 : 1));
}

export const niceDate = (iso) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

/** A calendar file with a reminder one week before. */
export function calendar(item, window) {
  const opens = window.expected || false;
  const date = (opens ? window.open : window.close).replaceAll('-', '');
  const next = new Date(Date.parse(opens ? window.open : window.close) + 864e5).toISOString().slice(0, 10).replaceAll('-', '');
  const clean = (text) => text.replace(/([\\;,])/g, '\\$1');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fullride//EN', 'BEGIN:VEVENT', `UID:${item.id}-${date}@fullride`, `DTSTAMP:${CHECK_STAMP}`,
    `DTSTART;VALUE=DATE:${date}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${clean(`${item.name} ${opens ? 'should open' : 'closes'}`)}`,
    `DESCRIPTION:${clean(`Confirm on the official page: ${item.url}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Scholarship date', 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
const CHECK_STAMP = '20261231T000000Z';
