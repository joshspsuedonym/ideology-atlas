# Ideology atlas

**Take the test online:** https://joshspsuedonym.github.io/ideology-atlas/

[![Screenshot of ideology-atlas](.github/screenshot.png)](https://joshspsuedonym.github.io/ideology-atlas/)

A political ideology test that places you on 12 axes and matches you against 205 ideologies.

> [!WARNING]
> **This project is vibe-coded.** The questions, the 205 ideology positions and descriptions, and the code were written with an AI model (Claude). No political scientist has reviewed them, so mistakes and questionable placements are likely. Treat your result as a starting point for reading, not a label, and please [open an issue](../../issues) if something looks wrong.

## Features

- **Two lengths:** a full test (96 statements, about 13 minutes) and a quick test (48 statements). You can extend a quick test into the full one.
- **12 axes:** economy, state, civil liberty, democracy, culture, nation, religion, change, ecology, military, technology and workplace (who runs firms: private owners or state managers, or the workers themselves through co-operatives and self-management).
- **Agree-bias balanced:** every axis has as many statements worded in each direction, and statements are shown in random order. Any statement can be skipped.
- **205 ideologies:** from social democracy, liberalism and conservatism to co-operative, anarchist, Marxist, libertarian, nationalist, religious, green and futurist currents, each with a short neutral description.
- **Results:** top match, top 10, your 12 axis scores next to your top match, where you differ most, a map of all ideologies and a searchable ranked list.
- **Private:** no server, no tracking, no outside requests. Fonts are bundled. Answers are kept only in your browser's local storage.

## Run it

Open `index.html` in a browser. There is no build step and nothing to install.

## How matching works

1. Answers count +1 (strongly agree), +0.5, 0, −0.5 or −1 (strongly disagree), flipped for statements worded toward the negative pole. Skipped statements are left out.
2. Each axis score is the average, scaled to −100…+100.
3. Each ideology has a typical position on each axis (`data.js`, written on a −10…10 scale; `x` means no defined position).
4. Match = 100% minus the root-mean-square distance across your answered axes. An axis where an ideology has no position counts as a fixed moderate distance.

`node tests/accuracy.js` simulates test takers who answer like each ideology's typical supporter, with and without random noise, and reports how often that ideology comes first, in the top 3 and in the top 10. This shows the profiles can be told apart; it can't show that the profiles themselves are right.

## Contributing

Corrections to ideology positions and descriptions are the most useful contribution. In `data.js`:

- `QUESTIONS`: `[axis, direction, statement, inQuickTest]`. Keep each axis balanced: the same number of `1` and `-1` directions in the full set and in the quick set.
- `IDEOLOGIES`: `[name, family, 'e s l d c n r v g f t w', description]`. Axis order is economy, state, liberty, democracy, culture, nation, religion, change, ecology, military, technology, workplace. Keep descriptions short, neutral and factual, and explain why you changed a position in your pull request.

Run `node tests/accuracy.js` after changing positions.

## License

Code and content: MIT (see `LICENSE`). Archivo font: SIL Open Font License 1.1 (see `fonts/OFL.txt`).
