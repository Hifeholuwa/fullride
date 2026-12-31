# Fullride

**Live site: [fullride.pages.dev](https://fullride.pages.dev)**

A “full ride” pays for everything: tuition, living costs and flights. That’s what the three boxes in the logo stand for.

Find a funded master’s that fits you. Seven quick questions, 22 scholarships, and a clear reason for every match.

Fullride is a free, open-source website for students and graduates in Nigeria. There’s no login and nothing to pay. It counts daily totals, such as visits, with nothing about the visitor.

## The problem

Good information about scholarships is scattered, and many lists are out of date. People spend weeks on awards they could never win, or miss a date that applies only to Nigerians. Others pay strangers for a “guaranteed slot” that doesn’t exist.

## What it does

- Asks about your degree, age, work, NYSC, field and where you’d like to go.
- Rules out scholarships whose fixed rules you don’t meet, and tells you why.
- Sorts the rest by closing date, with the first thing to do for each one.
- Turns every open match into a short card: where, what it pays, what it needs and what to do first.
- Sends a card to WhatsApp, links to the official page and saves the date to your calendar.
- Scans the official pages every day and shows when each one was last checked.

It never says you’ll win. A match only means nothing you told it rules you out.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. The website has nothing to install.

```
npm start      # opens on http://localhost:4174
npm test       # checks the rules, the dates and the privacy promise
npm run build  # rewrites the list in all.html after you edit js/data.js
```

The website is plain HTML, CSS and JavaScript, so any static host can serve it. The daily totals need Cloudflare Pages and a D1 database (`db/schema.sql`). Without them, nothing is counted and the rest still works.

## The daily scan

Scholarship lists go out of date. Fullride checks itself every morning with `.github/workflows/scan.yml`:

1. It reads each official page and compares its dates with the last visit. No AI is needed for this.
2. If the dates moved, an AI model reads the page and suggests an update, with a word-for-word quote.
3. `scan/verify.js` checks the suggestion. The quote must be on the official page and must name the exact day, month and year.
4. What passes is tested and published. What doesn’t opens an issue for a person, and the card tells visitors to confirm the date first.
5. Every Monday it also looks for new scholarships. Those are only suggestions. A person adds them.

The AI sees public scholarship pages. It never sees visitors or their answers.

**Status:** steps that need AI are built and tested against a stand-in, but not switched on yet because they cost money to run. We’re looking for funding. Today the scan reads the pages and opens an issue when one changes, and a person makes the update.

To turn the AI on, add a repository secret named `ANTHROPIC_API_KEY`. Without a key, the scan still reads the pages and opens an issue when one changes. Some official sites don’t let robots in, and their cards say so.

```
npm ci --ignore-scripts --prefix scan   # once
node scan/run.js                        # a scan on your own computer
```

## Where things are

| File | What it holds |
| --- | --- |
| `js/data.js` | The scholarships: rules, dates and official links |
| `js/updates.js` | What the daily scan confirmed or changed |
| `scan/` | The daily scan and its safety checks |
| `js/match.js` | The matching rules, with no page code |
| `js/app.js` | The questions and results |
| `js/demo.js` | The demo that plays before the test |
| `js/scene.js` | The 3D scenes |
| `js/footer.js` | The animated name at the bottom |
| `js/motion.js` | Scroll movement |
| `js/vendor/three.js` | The parts of [three.js](https://threejs.org) 0.188 we use, bundled |
| `docs/SOURCES.md` | Where each fact came from |

## Help out

The most useful thing you can do is correct a date. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Code: [MIT](LICENSE). Fonts: Poppins and Libre Caslon Text, both under the SIL Open Font License (see `assets/fonts`). 3D: three.js, MIT (see `js/vendor`). Scholarship names belong to their owners. Fullride isn’t linked to any of them.
