# TPCrillionB

A daily chemical biology game for TPCB students: **https://adavasam.github.io/tpcrillionb/**

Seven prompts a day, 25 seconds each. Every answer is a band on a gel. The answer everyone gives is
stuck in the well; the rarer yours is, the farther it runs and the more it scores (700 is perfect).

**Status:** 182 days of questions, December 15, 2026 to June 14, 2027. Only prompts listed in `content/ready.json` are
in the game. Each passed a blind guessing test and a fact-check. Other prompts in `content/banks/` are retired drafts.

Each day has five easy prompts and two medium ones, including one about New York and one about TPCB, campus
or lab life. Prompts are broad on purpose: the challenge is finding a rare answer, not decoding the question.

Unofficial. Not affiliated with Krillion, TPCB, Rockefeller, Weill Cornell or Memorial Sloan Kettering.

## How the daily update works

The browser works out today's date in New York and loads that day's file from `site/data/days/`.
A new gel therefore appears at midnight Eastern with no server and no scheduled job. Day 1 is
`start` in `site/data/config.json`. After the last day the set repeats from the beginning.

Nothing about players is stored or sent. Refreshing restarts the day; only the sound setting is kept.

**Spoilers:** future answers are in this repository in plain text. Don't browse `content/` if you play.

## Report a missing or wrong answer

Finish the gel, open the lane, and follow the "should count?" link next to your answer, or open an
issue with the prompt and a source.

## Change or add questions

1. Edit or add a file in `content/banks/`. The rules and format are in `content/AUTHORING.md`.
2. `node tools/check-bank.mjs content/banks/<topic>.json`
3. Fixing a prompt that is already scheduled: `node tools/refresh.mjs` updates the day files in place.
   Building a new schedule: `node tools/schedule.mjs --days 182 --start 2026-12-15 --keep N`, where N is how many
   days have been played. Later days are reshuffled. It takes a few minutes.
4. `node --test && node tools/validate.mjs`, then push to `main`. GitHub Actions checks and deploys.

Tiers are editorial estimates of how often chemical biologists would give an answer, not player data. The one
answer worth 100 in each prompt is picked for fun, not because it is the rarest.

## Run locally

Node 24 or newer; no packages to install.

```sh
python3 -m http.server 4173 --directory site
```

On localhost, `?date=2027-03-14` previews a day and `?fast` shortens the animations.

## Credits

The game loop, date handling and audio engine are adapted from
[OpenKrillion](https://github.com/VulcanEon/openkrillion.com-service) (MIT), commit `33fdff4`.
The gel artwork, layout, colors, sound cues, text and questions are original to this project.
See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
