// The demo: a small copy of the test that plays by itself, using the real questions and rules.
import { SCHOLARSHIPS } from './data.js';
import { QUESTIONS, check, match, today, niceDate } from './match.js';

const EXAMPLE = [['grade', '21', 'deep'], ['work', 'y2', 'blue'], ['place', 'uk', 'gold']];
const INK = { deep: '#ffc61a', blue: '#ffffff', gold: '#050b3b' };
const $ = (id) => document.getElementById(id);
const moving = document.documentElement.classList.contains('motion');
const screen = $('demo-screen'), ask = $('demo-ask'), hand = $('demo-hand'), left = $('demo-left'), said = $('demo-said');
const steps = [...$('demo-steps').children];
let scene = null, seen = false, paused = false;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
/** Waits, but only counts time while the demo is on screen and not paused. */
async function hold(ms) {
  for (let spent = 0; spent < ms;) {
    await new Promise((done) => setTimeout(done, 80));
    if (seen && !paused && !document.hidden) spent += 80;
  }
}
const step = (n) => steps.forEach((s, i) => s.toggleAttribute('data-on', i === n));
const fits = (answers) => SCHOLARSHIPS.filter((s) => check(s, answers).verdict !== 'no').map((s) => s.id);

function tint(tone, x = screen.clientWidth / 2, y = screen.clientHeight / 2) {
  if (screen.dataset.tone === tone) return;
  screen.dataset.base = screen.dataset.tone;
  screen.dataset.tone = tone;
  scene?.ink(INK[tone]);
  const far = Math.hypot(screen.clientWidth, screen.clientHeight);
  if (moving) $('demo-wash').animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: 800, easing: 'cubic-bezier(.6, 0, .2, 1)' });
}
function spot(node) {
  const a = screen.getBoundingClientRect(), b = node.getBoundingClientRect();
  return [b.left - a.left + b.width * 0.86, b.top - a.top + b.height * 0.8];
}
const point = (x, y) => { hand.style.transform = `translate(${x}px, ${y}px)`; };

function question(id) {
  const q = QUESTIONS.find((item) => item.id === id);
  const options = q.options.map(([value, text]) => { const node = el('div', {}, el('span', { textContent: text })); node.dataset.value = value; return node; });
  ask.replaceChildren(el('p', { className: 'demo-q', textContent: q.title }), el('div', { className: 'opts' }, ...options));
}
function results(answers) {
  const good = match(SCHOLARSHIPS, answers, today()).filter((r) => r.verdict !== 'no');
  const open = good.filter((r) => r.when.state === 'open');
  const some = open.length ? open : good;
  ask.replaceChildren(
    el('p', { className: 'demo-q' }, el('em', { textContent: some.length }), open.length ? ' open now' : ' to plan for'),
    el('ul', { className: 'demo-list' }, ...some.slice(0, 3).map((r) => el('li', {}, el('b', { textContent: r.item.name }), el('span', { textContent: open.length ? `Closes ${niceDate(r.when.window.close)}` : r.item.short })))));
}

async function play() {
  for (;;) {
    const answers = {};
    let ids = fits(answers);
    scene?.mode('ask');
    scene?.keep(ids);
    left.textContent = ids.length;
    said.textContent = 'scholarships';
    tint(EXAMPLE[0][2]);
    for (const [i, [id, value]] of EXAMPLE.entries()) {
      step(0);
      question(id);
      await hold(1500);
      const chosen = ask.querySelector(`[data-value="${value}"]`);
      const [x, y] = spot(chosen);
      hand.classList.add('in');
      point(x, y);
      await hold(950);
      hand.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(.7)' }, { transform: 'scale(1)' }], 320);
      chosen.classList.add('on');
      step(1);
      answers[id] = value;
      const next = fits(answers);
      const lost = ids.length - next.length;
      ids = next;
      left.textContent = ids.length;
      said.textContent = `still possible. ${lost} ruled out.`;
      scene?.keep(ids);
      await hold(2300);
      if (EXAMPLE[i + 1]) tint(EXAMPLE[i + 1][2], x, y);
      else {
        hand.classList.remove('in');
        ask.replaceChildren();
        scene?.spin();
        tint('blue', x, y);
        await hold(1500);
      }
    }
    step(2);
    said.textContent = '';
    results(answers);
    scene?.mode('done');
    await hold(5200);
  }
}

/** `build` makes the 3D ring, or is left out when the device can't draw it. */
export function demo(build) {
  if (build) {
    scene = build($('demo-3d'), SCHOLARSHIPS);
    scene.ink(INK.deep);
    screen.classList.add('ready');
  }
  if (!moving) {
    const answers = Object.fromEntries(EXAMPLE);
    screen.dataset.tone = 'blue';
    results(answers);
    left.textContent = fits(answers).length;
    said.textContent = 'still possible';
    scene?.keep(fits(answers));
    scene?.mode('done');
    return;
  }
  const button = $('demo-pause');
  button.hidden = false;
  button.addEventListener('click', () => { paused = !paused; button.textContent = paused ? 'Play' : 'Pause'; });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }, { threshold: 0.35 }).observe(screen);
  point(screen.clientWidth * 0.6, screen.clientHeight + 40);
  play();
}
