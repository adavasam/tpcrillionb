# Project status, December 15, 2026

Work resumed after the handoff. Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live beta:** https://adavasam.github.io/tpcrillionb/ with 28 days from 7 fully checked banks, December 15
  to January 11. After that it repeats from day 1. Pushing to `main` deploys.
- **Banks:** 46 of 51 written, 9 fully checked. `content/status.json` shows what is left per topic.
- The phone layout was confirmed on a real phone in Chrome.

## What is left

1. **Finish 5 banks.** Counts and scopes are in `content/topics.json`. Set `"written": true` and remove
   `"writing"` in `content/status.json` when one is done.
   - `food-everyday-chemistry`: 21 of 29 prompts, no hard ones yet
   - `model-organisms-genetics`: 10 of 29
   - `nyc-upper-east-side`: not started, 42 needed
   - `lab-life`, `nobel-history`: all prompts present, but stopped before the writer's final self-check
2. **Run both checks on every bank** that lacks them (see `content/status.json`). Claude agents do this now; the
   owner asked to stop using ChatGPT/Codex. Every check must pass `node tools/guard.mjs <topic> --base <copy from before>`.
3. **Recheck a random 10% of prompts** with fresh reviewers. Redo any topic with more than 2% wrong answers.
4. **Build 182 days and publish.** Keep the 28 beta days exactly as they are; `tools/schedule.mjs` reshuffles
   every day, so it first needs an option to keep existing days and append. Then drop `--beta` and the
   beta notes in `README.md`. Each bank's `content/review/<topic>-weakest.json` names the prompts to leave out
   first; add them to `content/skip.json`.

## Decisions by the project owner

- Original gel look, not a copy of Krillion's site. Pixel font, pace and play style are similar on purpose.
- The day is chosen in the browser at midnight New York time. No scheduled job.
- Mostly science, about 1 prompt in 10 TPCB-flavored, mixed difficulty each day. Solo play, nothing stored.
- No ChatGPT or Codex. Claude Opus writes, Claude Sonnet checks, so different models still write and check.

## Things learned the hard way

- **Checkers over-tighten.** One pass turned prompts into "listed in Table 1 of..." lookups and cut 1,000 good
  answers. `tools/guard.mjs` rejects that; keep using it.
- **Limits and sleep.** Long runs stop at usage limits and hang when the Mac sleeps. Save progress in files often.
- **Phones:** focus the real answer box inside the tap, never lock it, and do not resize the game around the
  keyboard. The prompt sits on top so the keyboard only covers the gel.
- `protein-structure`: seven rewrites from its missing-answer pass were undone by hand, so those prompts had
  only the accuracy check plus the original list: 06, 09, 20, 23, 26, 28, 29.

## Before pushing

`node --test && node tools/validate.mjs`
