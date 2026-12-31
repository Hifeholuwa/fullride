import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toText, signal } from '../scan/pages.js';
import { onPage, names, judge } from '../scan/verify.js';
import { scan } from '../scan/run.js';
import { LIST, freshen } from '../js/data.js';
import { UPDATES } from '../js/updates.js';
import { timing } from '../js/match.js';

const day = '2027-01-05';
const item = { id: 'x', name: 'Example', url: 'https://example.org/apply', windows: [{ close: '2027-02-10', note: 'Old note.' }], also: [], rules: [], first: 'Old step.', source: 'page' };
const page = 'Example Scholarship\nThe deadline has been extended to 3 March 2027.\nQuestions? Write to us.';
const moved = { status: 'changed', quote: null, windows: [{ open: null, close: '2027-03-03', quote: 'The deadline has been extended to 3 March 2027.' }], first: 'Finish the online form and upload your transcript.', rules_changed: false, note: null };
const change = (more) => ({ ...moved, windows: [{ ...moved.windows[0], ...more }] });

test('a page becomes readable text', () => {
  assert.equal(toText('<script>bad()</script><h1>Apply&nbsp;now</h1><p>Closes <b>3</b> March&#33;</p>'), 'Apply now\nCloses 3 March!');
  assert.equal(signal('Hello\nCloses 3 March 2027\nBye'), 'Closes 3 March 2027');
});

test('a quote must name the exact day, month and year', () => {
  assert.ok(names('closes 10th February 2027', '2027-02-10'));
  assert.ok(names('from January 18 to February 26, 2027', '2027-02-26'));
  assert.ok(names('1 6 October 2026 – 15 January 2027', '2027-01-15'));
  assert.ok(!names('closes 16 January 2027', '2027-01-06'));
  assert.ok(!names('closes January 15, 2027', '2027-01-01'));
  assert.ok(!names('closes 10 February 2026', '2027-02-10'));
  assert.ok(!names('closes 10 February', '2027-02-10'));
});

test('a proven new date is published', () => {
  const result = judge(item, moved, page, day);
  assert.equal(result.ok, true);
  const fresh = freshen({ ...item, next: 'Closed for now.' }, result.patch);
  assert.deepEqual(timing(fresh, day), { state: 'open', window: { close: '2027-03-03' }, days: 57 });
  assert.equal(fresh.next, undefined);
});

test('anything unproven is refused', () => {
  const refused = {
    'invented quote': change({ quote: 'Applications close on 3 March 2027 at noon.' }),
    'wrong date for the quote': change({ close: '2027-03-13' }),
    'past date': change({ close: '2026-03-03' }),
    'date that does not exist': change({ close: '2027-02-31' }),
    'opens after it closes': change({ open: '2027-04-01' }),
    'link in the text': { ...moved, first: 'Pay at https://example.com to reserve your slot.' },
    'date in the next step': { ...moved, first: 'Finish the online form before 1 March.' },
    'new rules': { ...moved, rules_changed: true },
    'no dates': { ...moved, windows: [] },
    unclear: { ...moved, status: 'unclear' },
    nonsense: { status: 'yes' },
    nothing: null,
  };
  for (const [name, answer] of Object.entries(refused)) assert.equal(judge(item, answer, page, day).ok, false, name);
  assert.equal(judge(item, { status: 'same', quote: 'Questions? Write to us.', rules_changed: false }, page, day).ok, false);
  assert.ok(!onPage('', page));
});

test('the scan asks the AI only when a page changes', async () => {
  const run = (over) => scan({ items: [item], updates: { items: {} }, state: {}, day, read: async () => page, ask: async () => moved, ...over });
  const first = await run({});
  assert.equal(first.asked, 1);
  assert.equal(first.updates.items.x.windows[0].close, '2027-03-03');
  const second = await run({ ...first, day: '2027-01-06', ask: () => assert.fail('asked again') });
  assert.equal(second.updates.items.x.seen, '2027-01-06');
  assert.equal(second.updates.items.x.windows[0].close, '2027-03-03');

  const unsure = await run({ ...first, read: async () => 'Closes 9 May 2027. Or maybe later.', ask: async () => ({ status: 'unclear', note: 'Two dates.' }) });
  assert.equal(unsure.updates.items.x.doubt, true);
  assert.equal(unsure.look.length, 1);
  const again = await run({ ...unsure, read: async () => 'Closes 9 May 2027. Or maybe later.', ask: () => assert.fail('asked again') });
  assert.equal(again.look.length, 0);

  const noKey = await run({ ...first, ask: undefined, read: async () => 'Closes 9 May 2027.' });
  assert.equal(noKey.look.length, 1);
  assert.equal(noKey.updates.items.x.windows[0].close, '2027-03-03');

  const down = await run({ ...first, day: '2027-01-07', read: async () => { throw new Error('offline'); } });
  assert.equal(down.updates.items.x.seen, day);
  const broken = await run({ ...first, read: async () => 'Closes 9 May 2027.', ask: async () => { throw new Error('busy'); } });
  assert.equal(broken.updates.items.x.windows[0].close, '2027-03-03');
});

test('published updates belong to real entries and never change a link', () => {
  for (const [id, found] of Object.entries(UPDATES.items)) {
    assert.ok(LIST.some((s) => s.id === id), id);
    assert.deepEqual(Object.keys(found).filter((k) => !['seen', 'proof', 'windows', 'first', 'doubt'].includes(k)), [], id);
  }
});

test('the website never talks to the AI service or holds a key', () => {
  for (const file of ['app', 'data', 'updates', 'match', 'demo']) assert.doesNotMatch(readFileSync(new URL(`../js/${file}.js`, import.meta.url), 'utf8'), /anthropic|api[_-]?key|sk-/i, file);
});
