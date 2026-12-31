import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCHOLARSHIPS, LIST, CHECKED } from '../js/data.js';
import { QUESTIONS, check, match, timing, today, daysBetween, calendar } from '../js/match.js';
import { listHtml } from '../scripts/build-list.js';

// The date tests use the hand-checked list, because the daily scan can move the live dates.
const by = (id) => LIST.find((s) => s.id === id);
const strong = { degree: 'yes', grade: 'first', age: 'u25', work: 'y2', nysc: 'done', field: 'energy', place: 'any' };
const verdict = (id, changes = {}) => check(by(id), { ...strong, ...changes }).verdict;

test('every scholarship is complete and links to a secure page', () => {
  assert.ok(SCHOLARSHIPS.length >= 20);
  assert.equal(new Set(SCHOLARSHIPS.map((s) => s.id)).size, SCHOLARSHIPS.length);
  assert.equal(new Set(SCHOLARSHIPS.map((s) => s.tag)).size, SCHOLARSHIPS.length);
  for (const s of SCHOLARSHIPS) {
    assert.match(s.url, /^https:\/\//, s.id);
    assert.ok(s.tag.length <= 10, `${s.id} is too long for its block`);
    assert.ok(['page', 'search'].includes(s.source), s.id);
    for (const field of ['name', 'host', 'to', 'short', 'covers', 'first']) assert.ok(s[field], `${s.id} ${field}`);
    assert.ok(s.windows.length || s.varies || s.next, `${s.id} has no date information`);
    for (const w of s.windows) assert.ok((w.open ?? '') < w.close, s.id);
  }
});

test('rules only use real questions and real answers', () => {
  const known = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options.map((o) => o[0])]));
  for (const s of SCHOLARSHIPS) for (const rule of s.rules) {
    assert.ok(known[rule.ask], `${s.id} ${rule.ask}`);
    for (const a of [...(rule.no ?? []), ...(rule.check ?? [])]) assert.ok(known[rule.ask].includes(a), `${s.id} ${rule.ask} ${a}`);
  }
});

test('nothing is ruled out before the first answer', () => {
  assert.ok(SCHOLARSHIPS.every((s) => check(s, {}).verdict === 'fit'));
});

test('PTDF needs NYSC, and a 2:2 needs a closer look', () => {
  assert.equal(verdict('ptdf'), 'fit');
  assert.equal(verdict('ptdf', { nysc: 'serving' }), 'no');
  assert.equal(verdict('ptdf', { grade: '22' }), 'check');
  assert.equal(verdict('ptdf', { grade: 'third' }), 'no');
});

test('age limits hold', () => {
  assert.equal(verdict('turkiye', { age: 'a35' }), 'no');
  assert.equal(verdict('mandela', { age: 'a35' }), 'no');
  assert.equal(verdict('edinburgh', { age: 'a35' }), 'fit');
  assert.equal(verdict('edinburgh', { age: 'o36' }), 'no');
});

test('Rhodes asks for a First', () => {
  assert.equal(verdict('rhodes'), 'fit');
  assert.equal(verdict('rhodes', { grade: '21' }), 'no');
});

test('work experience can still change, a grade can not', () => {
  const work = check(by('casement'), { ...strong, field: 'law', work: 'none' });
  assert.equal(work.verdict, 'no');
  assert.equal(work.later, true);
  assert.equal(check(by('rhodes'), { ...strong, grade: '22' }).later, false);
});

test('"Not sure" is never treated as a pass', () => {
  for (const s of SCHOLARSHIPS.filter((x) => x.rules.some((r) => r.ask === 'grade'))) assert.notEqual(check(s, { grade: 'unsure' }).verdict, 'fit', s.id);
});

test('someone without a degree is not sent anywhere yet', () => {
  assert.ok(SCHOLARSHIPS.every((s) => check(s, { ...strong, degree: 'no' }).verdict === 'no'));
});

test('a place choice removes other places', () => {
  assert.equal(verdict('mandela', { place: 'africa' }), 'fit');
  assert.equal(verdict('chevening', { place: 'africa' }), 'no');
});

test('dates move with the day', () => {
  assert.equal(timing(by('ptdf'), '2026-12-31').state, 'open');
  assert.equal(timing(by('ptdf'), '2027-02-10').days, 0);
  assert.equal(timing(by('ptdf'), '2027-02-11').state, 'next');
  assert.equal(timing(by('jjwbgsp'), '2027-03-01').window.open, '2027-03-29');
  assert.equal(timing(by('hungary'), '2026-12-31').state, 'next');
});

test('an expected date is never shown as open', () => {
  assert.equal(timing(by('turkiye'), '2027-01-20').state, 'soon');
});

test('open scholarships come first, nearest deadline first', () => {
  const rows = match(LIST, strong, '2026-12-31');
  assert.equal(rows.length, SCHOLARSHIPS.length);
  assert.equal(rows[0].when.state, 'open');
  const open = rows.filter((r) => r.when.state === 'open').map((r) => r.when.window.close);
  assert.deepEqual(open, [...open].sort());
});

test('the day is counted in Nigerian time', () => {
  assert.equal(today(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(daysBetween('2026-12-31', '2027-01-06'), 6);
});

test('calendar files are valid and carry a reminder', () => {
  const file = calendar(by('ptdf'), by('ptdf').windows[0]);
  assert.match(file, /DTSTART;VALUE=DATE:20270210\r\n/);
  assert.match(file, /TRIGGER:-P7D/);
});

test('the public list matches the data', () => {
  const page = readFileSync(new URL('../all.html', import.meta.url), 'utf8');
  assert.ok(page.includes(listHtml()), 'Run "npm run build" to refresh all.html');
  assert.match(CHECKED, /^\d{4}-\d\d-\d\d$/);
});

test('pages keep the privacy promise', () => {
  for (const file of ['index.html', 'all.html', 'about.html']) {
    const page = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(page, /default-src 'none'/, file);
    assert.doesNotMatch(page, /<script[^>]+src="https?:/, file);
  }
  const code = ['app', 'boot', 'data', 'demo', 'footer', 'match', 'menu', 'motion', 'scene', 'swipe', 'updates'].map((f) => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('');
  assert.doesNotMatch(code, /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|document\.cookie/);
});

test('the “why” section counts the real official websites', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const { SCHOLARSHIPS: list } = await import('../js/data.js');
  const hosts = new Set(list.map((s) => new URL(s.url).hostname.replace(/^www\d?\./, '')));
  const shown = [...html.match(/id="sites">(.*?)<\/ul>/s)[1].matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(new Set(shown), hosts);
  assert.match(html, new RegExp(`<em>${hosts.size} websites</em>`));
  assert.match(html, new RegExp(`check ${list.length} scholarships`));
});
