# RITMO 4

A Caribbean beat machine that runs in the browser: https://outerheavenx.github.io/RITMO/

- **Presets:** merengue, típico, pambiche, mambo de calle, bachata, bachata moderna, dembow, reggaetón, salsa, plena, bomba, cumbia, soca, calypso, dancehall, reggae and kompa, plus a blank beat.
- **Steps:** tap to add hits, drag to paint, set accents and ghost notes, add rolls, and write bass and melody lines on a piano roll. ¡Dale! makes a variation.
- **Pads:** play by touch, mouse or keyboard, and record into the pattern. Hold Filter, Echo, Repique or Corte while it plays.
- **Song:** chain patterns, or let RITMO arrange them.
- **Mix:** level, pan, tone, room and echo, plus swing, groove, key and scale.
- **Save and export:** beats are kept in the browser. Export a seamless loop or the full song as WAV, copy a share link, or save a beat file.
- **Your own sounds:** upload any audio file. Uploads stay in your browser.

It works offline after the first visit and can be added to a phone's home screen.

## Coming from RITMO 3

Old saved beats and custom pad sounds appear in RITMO 4 automatically. `RITMO-31.json` loop kits can no longer be imported.

## Code

There is no build step. Serve the folder over HTTP and open it.

| Path | What it does |
| --- | --- |
| `js/kit.js` | Every sound and how it plays |
| `js/presets.js` | The presets, written as text patterns |
| `js/engine.js` | Timing, groove, mixer, effects and WAV export |
| `js/store.js` | Saving, undo, share links and uploads |
| `js/app.js`, `css/app.css` | The interface |
| `samples/` | 107 one-shot sounds |
| `tools/` | The scripts that made the sounds |

To test, serve the folder on port 8123 and run `node tests/ui.test.js` (needs Playwright). Add `edit`, `touch`, `storage`, `pads` or `play` to run one suite.

To rebuild the synthesised sounds, run `python3 tools/synth_samples.py samples/`. `tools/extract_samples.py` cuts single hits out of the four practice recordings, which are not in this repository.

See `CREDITS.txt` for where the sounds and fonts come from.
