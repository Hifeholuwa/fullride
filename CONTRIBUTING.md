# Contributing

## Correct or add a scholarship

1. Open the funder’s own page. Blogs and lists don’t count as a source.
2. Edit the entry in `js/data.js`. The notes at the top explain each field.
3. Set `source` to `page` if you opened the official page yourself, or `search` if you only saw its text in search results.
4. Leave out anything you couldn’t confirm. Never guess a date.
5. If the scholarship has an entry in `js/updates.js`, delete it, or the older scan result will hide your correction.
6. Run `npm run build`, then `npm test`.
7. In your pull request, link the page and say what day you read it.

Only add scholarships that cover most of the cost of a master’s and are open to Nigerians.

## Change the matching

Rules live in `js/match.js`. Please add a test for any change. “Not sure” must never count as a yes.

## Change the design

Test at 360 pixels wide, with a keyboard, and with animations turned off.

No trackers, cookies, outside scripts or adverts, please.
