// Writes the list in all.html from js/data.js, so it can be read without JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SCHOLARSHIPS, SCANNED } from '../js/data.js';
import { niceDate } from '../js/match.js';

const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const dates = (s) => s.windows.length
  ? s.windows.map((w) => `${w.expected ? 'Usually ' : ''}${niceDate(w.open)} to ${niceDate(w.close)}`).join(', then ')
  : s.varies ?? s.next;
// Rounds that had already opened show only the closing date.
const shown = (s) => s.windows.length && (s.windows[0].open ?? '') <= SCANNED ? `Closes ${niceDate(s.windows[0].close)}.` : dates(s);

export const listHtml = () => `<ul class="plain">\n${SCHOLARSHIPS.map((s) => `    <li class="rise">
      <div><h2>${safe(s.name)}</h2><p>${safe(s.to)}. ${safe(s.covers)}.</p></div>
      <p>${safe([shown(s), s.windows[0]?.note, s.source === 'search' && 'We couldn’t open this page ourselves, so check it twice.'].filter(Boolean).map((t) => t.replace(/[.]?$/, '.')).join(' '))}</p>
      <a class="btn blue small" href="${safe(s.url)}" rel="noopener noreferrer">Official page<span class="sr"> for ${safe(s.name)}</span></a>
    </li>`).join('\n')}\n  </ul>`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../all.html', import.meta.url);
  const page = readFileSync(file, 'utf8');
  writeFileSync(file, page.replace(/<!-- day:start -->.*<!-- day:end -->/, `<!-- day:start -->${niceDate(SCANNED)}<!-- day:end -->`).replace(/<!-- list:start -->[\s\S]*<!-- list:end -->/, () => `<!-- list:start -->\n  ${listHtml()}\n  <!-- list:end -->`));
  console.log(`Wrote ${SCHOLARSHIPS.length} scholarships to all.html`);
}
