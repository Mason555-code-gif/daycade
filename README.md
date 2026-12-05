# Daycade

A little arcade of five original daily web games, each with its own look, plus an unlimited mode for every game.

| Game | File | What it is |
|---|---|---|
| Anglerithm | `daycade/anglerithm.html` | An AI lantern asks a chain of questions; answer them for rarity points |
| Odd Fish | `daycade/oddfish.html` | Spot the stray word-fish swimming with the wrong shoal |
| Parallax | `daycade/parallax.html` | Five quick readings from a starship viewscreen |
| Cipher | `daycade/cipher.html` | Crack the 4-glyph access code in six attempts |
| Bloom | `daycade/bloom.html` | Watch the flowers bloom in order, then echo the sequence |

The hub is `daycade/index.html`. `shoal.html` redirects to Odd Fish (its old name).

## How the dailies work

There is no database and nothing to upload each day. Every game seeds its random generator with the current **UTC day number** (day #1 = 2 Dec 2026), so:

- everyone in the world gets the same puzzle on the same day
- a new daily appears automatically every 24 hours at **12am GMT (00:00 UTC)**
- progress and stats are saved in the player's browser (`localStorage`)

Unlimited mode uses a random seed instead, so it never runs out.

## Project layout

```
daycade/            the website (plain HTML, CSS and JavaScript, no build step)
  assets/core.js    shared helpers: daily clock, seeded RNG, storage, stats, sounds, modals
  assets/<game>.*   one script + stylesheet per game
api/anglerithm.js      serverless function that asks Claude for Anglerithm's questions
vercel.json         tells Vercel to serve the daycade/ folder
.claude/            local dev server used while building
```

## Run it locally

Needs Python 3:

```
python .claude/devserver.py 8766
```

Then open http://localhost:8766. The dev server also fakes the `/api/anglerithm` endpoint, so Anglerithm works offline with canned questions.

## Deploy

The site is static except for Anglerithm's AI endpoint. On [Vercel](https://vercel.com):

1. Import this repository as a new project (no build settings needed; `vercel.json` handles it).
2. Add an environment variable `ANTHROPIC_API_KEY` with your Anthropic API key.
3. Optional: set `ANGLERITHM_MODEL` to change the model (default `claude-opus-5-5`; `claude-haiku-5-5` is cheaper).

If the endpoint is unavailable, Anglerithm falls back to its built-in offline questions.

## Credits

- Echo's music in Liminality (`daycade/echo/liminal-ambience.mp3`) is a looped excerpt of "liminal spaces // dark ambient music mix" by dreamscape, used with permission. It is not covered by this repository's code licence.
- Echo's lore for layers −5 and −6 quotes the [Backrooms Wiki](https://backrooms-wiki.wikidot.com/) ("Level 0" by DivineAtlas, DrAkimoto and RobertGoerman; "Level 37" by egglord), licensed CC BY-SA 3.0.
