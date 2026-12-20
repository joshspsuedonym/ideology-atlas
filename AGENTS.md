# AGENTS.md: Ideology atlas

Guide for AI coding agents (and people) changing or forking this repo. Read it before editing.

A political ideology test: 96 statements (48 in the quick test) place you on 12 axes and match you against 205 ideologies. Live at https://joshspsuedonym.github.io/ideology-atlas/.

## Layout

| File | What it is |
|---|---|
| `data.js` | `AXES` (12), `QUESTIONS`, `IDEOLOGIES`. |
| `app.js` | The test, scoring, matching and results (top matches, axis bars, map, ranked list). Answers persist in `localStorage`. |
| `index.html` | Page and styles. |
| `tests/accuracy.js` | Simulates test-takers who answer like each ideology's typical supporter and reports how often that ideology ranks 1st, top 3 and top 10. |

## Formats

- `QUESTIONS`: `[axisId, direction, statement, inQuickTest]`. `direction` is `1` if agreeing moves toward the axis's `pos` pole, `-1` toward `neg`. `inQuickTest` is `1` or `0`.
- `IDEOLOGIES`: `[name, family, positions, description]`. `positions` is **12** space-separated values on a −10…10 scale, in axis order `e s l d c n r v g f t w` (economy, state, civil liberty, democracy, culture, nation, religion, change, ecology, military, technology, workplace). `x` means the ideology has no defined position on that axis.

## Tests

```sh
node tests/accuracy.js   # after changing any position or question; compare top-1/top-3 rates with before
```

## Rules specific to this repo

- **Keep every axis balanced:** the same number of `1` and `-1` statements per axis, in the full set and in the quick set, so agreeing with everything doesn't push you to one pole.
- **Statements:** one idea each, plain words, no loaded or emotive terms, no "and/or" double-barrels.
- **Neutral descriptions:** say what an ideology holds and where it appeared, in its supporters' own terms. One or two sentences. No verdicts.
- **Positions need a basis** in what the ideology's own texts or movements argue. If unsure on an axis, use `x` rather than guess.
- Matching accuracy shouldn't fall: if `accuracy.js` top-3 drops noticeably after your change, explain why in the commit.

## Rules for every change

- **No build step, no dependencies at runtime.** Plain HTML, CSS and JavaScript loaded with `<script>` tags. Don't add a framework, bundler, CDN, analytics or any request to another site. The page must work opened as a file or from any static host.
- **Privacy:** nothing leaves the browser. State lives in `localStorage` only.
- **Run the tests before you finish** (commands above). Browser tests need Playwright (`npm i -D playwright && npx playwright install chromium`), or set `CHROME_PATH` to a Chromium you have.
- **Be honest about what was checked.** This project is AI-written and says so in the README. If you add content you could not verify, say so in the commit message; don't remove the README warning.
- **Writing style for user-facing text:** plain, short sentences; sentence case; no marketing words.
- **Licence:** MIT. Forks are welcome; keep the `LICENSE` file.
