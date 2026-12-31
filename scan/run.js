// The daily scan. Reads every official page, asks the AI only about pages whose dates moved,
// publishes what passes the checks in verify.js, and lists the rest for a person.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SCHOLARSHIPS } from '../js/data.js';
import { UPDATES } from '../js/updates.js';
import { today } from '../js/match.js';
import { readPage, signal } from './pages.js';
import { judge } from './verify.js';

const print = (text) => createHash('sha256').update(signal(text)).digest('hex').slice(0, 16);

/** One full scan. `read` and `ask` are passed in so the tests can run it without the internet. */
export async function scan({ items, updates, state, day, read, ask }) {
  const next = structuredClone(updates);
  const memory = structuredClone(state);
  const look = [];
  let asked = 0;
  const pages = await Promise.all(items.map(async (item) => {
    try { return { item, text: await read(item.url) }; } catch (error) { return { item, error: error.message }; }
  }));
  for (const { item, text, error } of pages) {
    const past = memory[item.id] ?? {};
    if (error) {
      memory[item.id] = { ...past, missed: (past.missed ?? 0) + 1, why: error };
      // Some sites never let robots in, so only speak up when one that used to work stops.
      if (past.print && memory[item.id].missed === 7) look.push({ id: item.id, name: item.name, url: item.url, why: `We couldn’t open the page for 7 days: ${error}.` });
      continue;
    }
    const now = print(text);
    const trouble = (why, seenByAi) => {
      look.push({ id: item.id, name: item.name, url: item.url, why });
      memory[item.id] = { ...past, changed: now, ...(seenByAi && { asked: true }) };
      // This page used to agree with us and now it may not, so the card tells people to confirm first.
      if (past.print) next.items[item.id] = { ...next.items[item.id], doubt: true };
    };
    if (past.print === now) {
      memory[item.id] = { print: now };
      next.items[item.id] = { ...next.items[item.id], seen: day, doubt: undefined };
      continue;
    }
    if (!ask) {
      if (past.changed !== now) trouble('The dates on the page changed. Read it and update js/data.js if needed.', false);
      continue;
    }
    // Already asked about this exact version, and a person has been told.
    if (past.changed === now && past.asked) continue;
    let result;
    try { asked++; result = judge(item, await ask(item, text, day), text, day); } catch (problem) {
      look.push({ id: item.id, name: item.name, url: item.url, why: `The check failed and will run again tomorrow: ${problem.message}.` });
      continue;
    }
    if (result.ok) {
      memory[item.id] = { print: now };
      next.items[item.id] = { ...next.items[item.id], ...result.patch, doubt: undefined };
    } else trouble(result.why, true);
  }
  next.checked = day;
  return { updates: next, state: memory, look, asked };
}

export const updatesFile = (updates) => `// Written by the daily scan (scan/run.js). Each entry passed the checks in scan/verify.js.\n// If you correct a scholarship by hand in data.js, delete its entry here.\nexport const UPDATES = ${JSON.stringify(updates, null, 2)};\n`;

async function main() {
  const at = (path) => new URL(path, import.meta.url);
  const day = today();
  const ai = process.env.ANTHROPIC_API_KEY ? await import('./ask.js') : null;
  if (!ai) console.log('No AI key is set. Pages are still read, and changed ones are listed for a person.');
  const done = await scan({ items: SCHOLARSHIPS, updates: UPDATES, state: JSON.parse(readFileSync(at('state.json'), 'utf8')), day, read: readPage, ask: ai?.askAboutPage });
  let found = [];
  if (ai && (new Date(`${day}T00:00:00Z`).getUTCDay() === 1 || process.argv.includes('--new'))) {
    try { found = await ai.askForNew(SCHOLARSHIPS.map((s) => s.name), day); } catch (error) { console.log(`Search for new ones failed: ${error.message}`); }
  }
  writeFileSync(at('../js/updates.js'), updatesFile(done.updates));
  writeFileSync(at('state.json'), `${JSON.stringify(done.state, null, 2)}\n`);
  const report = [
    ...(done.look.length ? ['## Please check these', ...done.look.map((l) => `- [ ] [${l.name}](${l.url}): ${l.why}`), ''] : []),
    ...(found.length ? ['## New ones we might add', 'These are suggestions. Open the official page before adding any.', ...found.map((f) => `- [ ] [${f.name}](${f.url}), ${f.funder}. Closes ${f.closes ?? 'date unknown'}. ${f.why}`), ''] : []),
  ].join('\n');
  writeFileSync(at('report.md'), report);
  const read = SCHOLARSHIPS.filter((s) => done.updates.items[s.id]?.seen === day).length;
  console.log(`${read} of ${SCHOLARSHIPS.length} confirmed today. ${done.asked} pages went to the AI. ${done.look.length} need a person. ${found.length} new ideas.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
