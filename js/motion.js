// Scroll movement. Decoration only: the page can be read without it.
import { phone, scenes } from './swipe.js';

const root = document.documentElement;
const moving = root.classList.contains('motion');

/** A section that stays put while scrolling moves it through its beats. Each beat holds. */
export function pinned(section, count, change) {
  const scene = scenes(section, count);
  let queued = false;
  const update = () => {
    queued = false;
    const { top, height } = section.getBoundingClientRect();
    const p = Math.max(0, Math.min(0.999, -top / (height - innerHeight)));
    const beat = String(phone.matches ? scene() : Math.floor(p * count));
    if (section.dataset.beat === beat) return;
    section.dataset.beat = beat;
    change(Number(beat));
  };
  addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }, { passive: true });
  addEventListener('resize', update);
  section.classList.add('live');
  update();
}

const watch = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    watch.unobserve(target);
    target.classList.add('in');
  }
}, { rootMargin: '0px 0px -8% 0px' });

/** Bring elements in as they scroll into view. */
export function reveal(nodes) {
  if (moving) for (const node of nodes) watch.observe(node);
}

// The big promise fills in word by word as it is read.
for (const line of moving ? document.querySelectorAll('.fill') : []) {
  for (const node of [...line.childNodes]) {
    const host = node.nodeType === Node.TEXT_NODE ? node : node.firstChild;
    host.replaceWith(...host.data.split(/(\s+)/).map((part) => {
      if (!part.trim()) return part;
      const word = document.createElement('span');
      word.textContent = part;
      return word;
    }));
  }
}
reveal(document.querySelectorAll('.rise'));

// Why we built it: the official websites scatter, then gather into one stack.
const gap = document.getElementById('gap');
if (gap && moving) {
  const sites = [...document.querySelectorAll('#sites li')];
  sites.forEach((site, i) => {
    site.style.setProperty('--n', i);
    site.style.setProperty('--tilt', `${((i * 37) % 9) - 4}deg`);
    site.style.setProperty('--fx', `${((i * 53) % 240) - 120}px`);
  });
  const aim = () => {
    const list = sites[0].parentElement;
    for (const site of sites) {
      site.style.setProperty('--x', `${list.offsetWidth / 2 - site.offsetLeft - site.offsetWidth / 2}px`);
      site.style.setProperty('--y', `${list.offsetHeight / 2 - site.offsetTop - site.offsetHeight / 2}px`);
    }
  };
  pinned(gap, 4, aim);
}
