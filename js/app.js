// The home page: the story, the questions and the results.
import { SCHOLARSHIPS, SCANNED } from './data.js';
import { QUESTIONS, check, match, today, niceDate, daysBetween, calendar } from './match.js';
import { pinned, reveal } from './motion.js';
import { demo } from './demo.js';
import { tell, countVisit } from './count.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const moving = root.classList.contains('motion');
const quiz = $('match');
const result = $('result');
const answers = {};
let current = 0;
let job = 0;
let tower = null;

const wait = (ms) => new Promise((done) => setTimeout(done, moving ? ms : 0));
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) name in node ? (node[name] = value) : node.setAttribute(name, value);
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/* Questions */
QUESTIONS.forEach((q, index) => {
  const card = el('fieldset', { tabIndex: -1 }, el('legend', {}, el('span', {}, q.title), q.hint ? el('small', {}, q.hint) : null));
  const options = el('div', { className: 'opts' });
  q.options.forEach(([value, text], n) => {
    const input = el('input', { type: 'radio', name: q.id, value });
    const label = el('label', {}, input, el('span', {}, text));
    label.style.setProperty('--n', n);
    // A click also fires when the same answer is picked again after going back.
    input.addEventListener('click', () => choose(index, value));
    input.addEventListener('change', () => { if (answers[q.id] !== value) record(index, value); });
    options.append(label);
  });
  card.append(options);
  $('questions').append(card);
  $('track').append(el('i'));
});
const cards = [...$('questions').children];

/* Every question has its own colour. It floods in from the answer that was tapped. */
const TONES = ['deep', 'blue', 'gold', 'white', 'blue', 'deep', 'gold'];
const NUMBER = { deep: '#ffc61a', blue: '#ffffff', gold: '#050b3b', white: '#0f3dff' };
let touch = null;
quiz.addEventListener('pointerdown', (e) => { const box = quiz.getBoundingClientRect(); touch = [e.clientX - box.left, e.clientY - box.top]; });
function tint(tone) {
  if (quiz.dataset.tone === tone) return;
  const wash = $('wash');
  quiz.dataset.base = quiz.dataset.tone;
  quiz.dataset.tone = tone;
  tower?.ink(NUMBER[tone]);
  if (!moving) return;
  const [x, y] = touch ?? [quiz.clientWidth / 2, quiz.clientHeight / 2];
  const far = Math.hypot(quiz.clientWidth, quiz.clientHeight);
  wash.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: 1000, easing: 'cubic-bezier(.6, 0, .2, 1)' });
}
const possible = () => SCHOLARSHIPS.filter((s) => check(s, answers).verdict !== 'no').map((s) => s.id);

function count(node, to) {
  const from = Number(node.textContent) || 0;
  if (!moving || from === to) { node.textContent = to; return; }
  const start = performance.now();
  const run = (node.run = Symbol('count'));
  const step = (now) => {
    if (node.run !== run) return;
    const t = Math.min(1, (now - start) / 700);
    node.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function show(index) {
  current = Math.max(0, Math.min(QUESTIONS.length - 1, index));
  cards.forEach((card, i) => {
    card.dataset.at = i < current ? 'past' : i > current ? 'next' : 'now';
    card.inert = i !== current;
  });
  tint(TONES[current]);
  update();
}
function update() {
  $('progress').textContent = `${current + 1} of ${QUESTIONS.length}`;
  $('back').disabled = current === 0;
  $('skip').textContent = current === QUESTIONS.length - 1 ? 'See my matches' : answers[QUESTIONS[current].id] ? 'Next' : 'Skip';
  [...$('track').children].forEach((dot, i) => {
    dot.toggleAttribute('data-done', Boolean(answers[QUESTIONS[i].id]));
    dot.toggleAttribute('data-now', i === current);
  });
}
function go(index) {
  show(index);
  cards[current].focus({ preventScroll: true });
}

function record(index, value) {
  const before = possible().length;
  answers[QUESTIONS[index].id] = value;
  const ids = possible();
  update();
  count($('left'), ids.length);
  $('live').textContent = `${ids.length} scholarships still possible.`;
  const lost = before - ids.length;
  $('change').textContent = lost > 0 ? `still possible. ${lost} ruled out.` : lost < 0 ? `still possible. ${-lost} came back.` : 'still possible';
  if (lost) tower?.keep(ids);
  else tower?.nudge();
}

async function choose(index, value) {
  record(index, value);
  const mine = ++job;
  await wait(1350);
  if (mine !== job || index !== current) return;
  if (index === QUESTIONS.length - 1) finish();
  else go(index + 1);
}
$('questions').addEventListener('keydown', (event) => {
  if (event.key.startsWith('Arrow')) setTimeout(() => job++, 0); // browsing with the keyboard should not move on
  if (event.key === 'Enter') { event.preventDefault(); next(); }
});
function next() {
  job++;
  if (current === QUESTIONS.length - 1) finish();
  else go(current + 1);
}
$('skip').addEventListener('click', next);
$('back').addEventListener('click', () => { job++; go(current - 1); });
quiz.addEventListener('submit', (event) => event.preventDefault());

/* Results */
const GROUPS = {
  open: ['Apply', 'now', 'Nearest closing date first.'],
  soon: ['Opening', 'soon', 'Get your papers ready.'],
  varies: ['Check', 'the dates', 'Each course sets its own.'],
  next: ['Next', 'round', 'Closed for now. Use the time to prepare.'],
};

function dateLine({ when }) {
  if (when.state === 'open') return ['Closes', niceDate(when.window.close), when.days, when.days === 0 ? 'last day' : when.days === 1 ? 'day left' : 'days left'];
  if (when.state === 'soon') return [when.window.expected ? 'Usually opens' : 'Opens', niceDate(when.window.open), when.days, when.window.expected && when.days === 0 ? 'check now' : when.days === 1 ? 'day to go' : 'days to go'];
  return null;
}

const link = () => (location.protocol === 'https:' ? `\n\nFind yours: ${location.origin}${location.pathname}` : '');
const whatsapp = (text) => `https://wa.me/?text=${encodeURIComponent(`${text}\n\nConfirm every date on the official page. Nobody sells a real scholarship.${link()}`)}`;
/** How fresh this entry is, in words. Never claims more than the last scan proved. */
function fresh(item) {
  if (item.doubt) return 'This page just changed. Confirm the date first.';
  if (item.source === 'search') return 'We couldn’t open this page. Check it twice.';
  return `Checked ${niceDate(item.seen)}${daysBetween(item.seen, today()) > 10 ? '. Confirm the date' : ''}`;
}

/** A short card: just what someone needs to decide and to start. */
function ticket(row) {
  const { item, reasons, when } = row;
  const line = dateLine(row);
  const needs = [...reasons.map((r) => r.text.replace(/^Needs /, '')), ...item.also].map((t) => t[0].toUpperCase() + t.slice(1));
  const fact = (name, text) => el('div', {}, el('dt', {}, name), el('dd', {}, text));
  const send = whatsapp([`*${item.name}*`, `${line[0]} ${line[1]}`, `Where: ${item.to}`, `Pays: ${item.covers}`, `Do first: ${item.first}`, item.url].join('\n'));
  const rest = [...needs.slice(2), when.window.note].filter(Boolean);
  return el('li', { className: 'ticket' },
    el('p', { className: 'days' }, el('b', {}, String(line[2])), el('span', {}, line[3], el('small', {}, `${line[0]} ${line[1]}`))),
    el('h3', {}, item.name),
    el('dl', {}, fact('Where', item.to), fact('Pays', item.covers), needs.length ? fact('Needs', needs.slice(0, 2).join('. ')) : null, fact('Do first', item.first)),
    el('div', { className: 'go' },
      el('a', { className: 'btn', href: item.url, target: '_blank', rel: 'noopener noreferrer' }, when.state === 'open' ? 'Apply' : 'See page', el('span', { className: 'sr' }, ` for ${item.name} on the official page, opens in a new tab`)),
      el('a', { className: 'btn wa', href: send, target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp', el('span', { className: 'sr' }, `: send ${item.name}`))),
    el('details', {}, el('summary', {}, fresh(item)),
      item.proof && el('p', { className: 'quote' }, `The official page says: “${item.proof}”`),
      ...rest.map((t) => el('p', {}, /[.!?]$/.test(t) ? t : `${t}.`)),
      el('button', { className: 'text', type: 'button', onclick: () => save(item, when.window) }, 'Add to calendar')));
}

/** The cards leave the floating boxes one by one and land in place. */
async function deal(rows, mine) {
  const deck = $('deck');
  if (!moving) return;
  deck.classList.add('dealing');
  await wait(1100);
  const flights = [];
  for (const [i, node] of [...deck.children].entries()) {
    if (mine !== job) break;
    const from = tower?.release(rows[i].item.id);
    const to = node.getBoundingClientRect();
    const x = from ? from.x - to.left - to.width / 2 : 0;
    const y = from ? from.y - to.top - to.height / 2 : 160;
    node.classList.add('out');
    flights.push(node.animate([
      { transform: `translate(${x}px, ${y}px) scale(.1) rotate(-40deg)`, borderRadius: '60px' },
      { transform: `translate(${x * 0.55}px, ${y * 0.6 - 70}px) scale(.55) rotate(10deg)`, offset: 0.45 },
      { transform: 'none' },
    ], { duration: 950, easing: 'cubic-bezier(.3, .7, .2, 1)' }).finished.catch(() => {}));
    await wait(190);
  }
  await Promise.all(flights);
  deck.classList.remove('dealing');
}

function card(row) {
  const { item, verdict, reasons, when } = row;
  const line = dateLine(row);
  const list = el('ul', { className: 'ticks' });
  for (const r of reasons) list.append(el('li', { className: 'look' }, r.text));
  for (const text of item.also) list.append(el('li', {}, text));
  const note = when.window?.note ?? (when.state === 'varies' ? item.varies : when.state === 'next' ? item.next ?? 'This round has closed. Check the official page for the next one.' : null);
  const node = el('li', { className: 'card' },
    el('div', { className: 'card-top' },
      line ? el('p', { className: 'days' }, el('b', {}, String(line[2])), el('span', {}, line[3], el('small', {}, `${line[0]} ${line[1]}`)))
        : el('p', { className: 'days' }, el('span', {}, when.state === 'varies' ? 'Dates vary' : 'Next round')),
      el('span', { className: 'fit' }, item.source === 'search' ? 'Check this twice' : verdict === 'fit' ? 'Fits so far' : 'Look closer')),
    el('h4', {}, item.name),
    el('p', { className: 'to' }, item.to),
    el('p', { className: 'first' }, el('b', {}, 'Do this first'), item.first),
    el('details', {}, el('summary', {}, 'Details'),
      el('p', {}, `${item.covers}.`), list,
      note && el('p', { className: 'fine' }, note),
      el('p', { className: 'fine' }, fresh(item))),
    el('div', { className: 'go' }, el('a', { className: 'btn', href: item.url, target: '_blank', rel: 'noopener noreferrer' }, 'Official page', el('span', { className: 'sr' }, ` for ${item.name}, opens in a new tab`)),
      when.window && el('button', { className: 'text', type: 'button', onclick: () => save(item, when.window) }, 'Add to calendar')));
  node.dataset.verdict = verdict;
  node.dataset.state = when.state;
  return node;
}

function save(item, window) {
  const url = URL.createObjectURL(new Blob([calendar(item, window)], { type: 'text/calendar' }));
  el('a', { href: url, download: `${item.id}.ics` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function render() {
  const rows = match(SCHOLARSHIPS, answers, today());
  const good = rows.filter((r) => r.verdict !== 'no');
  const open = good.filter((r) => r.when.state === 'open');
  const later = good.length - open.length;
  const more = later ? ` ${later} more ${later === 1 ? 'is' : 'are'} worth planning for.` : '';
  if (open.length) {
    $('result-h').replaceChildren(el('b', {}, String(open.length)), ' open to you now');
    $('result-p').textContent = `The first one closes on ${niceDate(open[0].when.window.close)}.${more} Official pages last scanned ${niceDate(SCANNED)}.`;
  } else if (later) {
    $('result-h').replaceChildren(el('b', {}, String(later)), ' to plan for');
    $('result-p').textContent = 'None of them is open today, so you have time to prepare well.';
  } else {
    $('result-h').replaceChildren('Nothing fits ', el('em', {}, 'yet'));
    $('result-p').textContent = 'See what’s in the way below, and what you can still change.';
  }
  const dealt = open.length ? open : good.filter((r) => r.when.state === 'soon');
  $('deck').replaceChildren(...dealt.map(ticket));
  $('deck').hidden = !dealt.length;
  const body = $('groups');
  body.replaceChildren();
  for (const [state, [first, loud, text]] of Object.entries(GROUPS)) {
    const some = good.filter((r) => r.when.state === state && !dealt.includes(r));
    if (some.length) body.append(el('section', {}, el('div', { className: 'group-top rise' }, el('h3', {}, `${first} `, el('em', {}, loud)), el('p', {}, text)), el('ul', { className: 'cards' }, ...some.map(card))));
  }
  const out = rows.filter((r) => r.verdict === 'no').sort((a, b) => b.later - a.later);
  if (out.length) {
    body.append(el('details', { className: 'outs rise', open: good.length === 0 }, el('summary', {}, `${out.length} that don’t fit, and why`),
      el('ul', {}, ...out.map((r) => el('li', {}, el('b', {}, r.item.name), el('span', { className: r.later ? 'later' : '' }, r.later ? 'Not yet' : 'Not for you'), el('p', {}, `${r.reasons.filter((x) => x.kind === 'no').map((x) => x.text).join('. ')}.`))))));
  }
  const lines = good.filter((r) => r.when.state !== 'next').slice(0, 8).map((r) => { const d = dateLine(r); return `- ${r.item.name}${d ? ` (${d[0].toLowerCase()} ${d[1]})` : ''}\n  ${r.item.url}`; });
  $('share').href = whatsapp(`Master’s scholarships to check:\n${lines.join('\n')}`);
  $('share').hidden = lines.length === 0;
  reveal(body.querySelectorAll('.rise, .card'));
  return { dealt, fits: good.length > 0 };
}

async function finish() {
  const mine = ++job;
  quiz.dataset.step = 'work';
  tower?.spin();
  tint('blue');
  await wait(1900);
  if (mine !== job) return;
  const { dealt, fits } = render();
  tell(fits ? 'match' : 'none');
  $('result-3d').append($('tower'));
  quiz.hidden = true;
  result.hidden = false;
  tower?.mode('done');
  result.scrollIntoView({ block: 'start', behavior: 'instant' });
  result.focus({ preventScroll: true });
  deal(dealt, mine);
}
$('edit').addEventListener('click', () => {
  job++;
  result.hidden = true;
  quiz.hidden = false;
  quiz.dataset.step = 'ask';
  touch = null;
  $('quiz-3d').prepend($('tower'));
  tower?.mode('ask');
  tower?.keep(possible());
  show(0);
  quiz.scrollIntoView({ block: 'start', behavior: 'instant' });
  cards[0].focus({ preventScroll: true });
});
show(0);
countVisit();

/* The showcase: one scholarship at a time */
const parade = match(SCHOLARSHIPS, {}, today());
let wheel = null, front = 0;
function caption(index) {
  front = index;
  const row = parade[index];
  const line = dateLine(row);
  const { state, days } = row.when;
  const text = state === 'open' ? (days === 0 ? 'Closes today' : `Closes in ${days} ${days === 1 ? 'day' : 'days'}`) : line ? `${line[0]} ${line[1]}` : state === 'varies' ? 'Dates vary by course' : 'Next round';
  $('show-text').replaceChildren(el('h3', {}, row.item.name), el('p', {}, `${row.item.short}. ${text}.`));
}
caption(0);
const turn = (by) => (wheel ? wheel.step(by) : caption((front + by + parade.length) % parade.length));
$('prev').addEventListener('click', () => turn(-1));
$('next').addEventListener('click', () => turn(1));
for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) {
  document.querySelector('.show-now').addEventListener(on, () => wheel?.hold(true));
  document.querySelector('.show-now').addEventListener(off, () => wheel?.hold(false));
}

/* 3D. If a device can't draw it, the page keeps its flat logo and everything still works. */
try {
  const three = await import('./scene.js');
  await Promise.all([document.fonts.load('600 40px Poppins'), document.fonts.load('italic 500 40px "Libre Caslon Text"')]);
  const beats = [...document.querySelectorAll('.beat')];
  // How much of the screen the words use, from the top, as a share of its height.
  const taken = (beat) => (beats[beat].offsetTop + beats[beat].offsetHeight) / $('stack').clientHeight;
  // On phones the falling boxes appear just below the button, never behind the words.
  const edge = () => $('stack').style.setProperty('--edge', `${(taken(0) * 100).toFixed(1)}%`);
  edge();
  addEventListener('resize', edge);
  const stack = three.boxes($('stack'), taken);
  root.classList.add('has-3d');
  if (moving) pinned($('story'), 5, (beat) => stack.set(beat));
  // The other scenes are built only when the visitor gets near them.
  const near = (node, build) => new IntersectionObserver((entries, watch) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    build();
  }, { rootMargin: '900px' }).observe(node);
  near($('wheel'), () => { wheel = three.wheel($('wheel'), parade.map((r) => r.item), caption); });
  near($('demo-screen'), () => demo(three.orbit));
  near($('quiz-3d'), () => {
    tower = three.orbit($('tower'), SCHOLARSHIPS);
    tower.ink(NUMBER[quiz.dataset.tone]);
    tower.keep(possible());
    quiz.classList.add('ready');
  });
  near($('caps'), () => three.caps($('caps')));
} catch {
  root.classList.add('no-3d');
  if (moving) pinned($('story'), 5, () => {});
  demo();
}
