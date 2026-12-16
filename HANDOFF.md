# Handoff, December 15, 2026

Everything is stopped. Nothing runs in the background. Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live beta:** https://adavasam.github.io/tpcrillionb/ with 28 days from 7 fully checked banks, December 15
  to January 11. After that it repeats from day 1. Pushing to `main` deploys.
- **Banks:** 46 of 51 written, 9 fully checked. `node tools/codex-check.mjs --list` shows what is left per
  topic; the data is in `content/status.json`.
- The phone layout was confirmed on a real phone in Chrome.

## What is left

1. **Finish 5 banks.** Counts and scopes are in `content/topics.json`. Set `"written": true` and remove
   `"writing"` in `content/status.json` when one is done.
   - `food-everyday-chemistry`: 21 of 29 prompts, no hard ones yet
   - `model-organisms-genetics`: 10 of 29
   - `nyc-upper-east-side`: not started, 42 needed
   - `lab-life`, `nobel-history`: all prompts present, but stopped before the writer's final self-check
2. **Run both checks on every bank** that lacks them: 79 passes. `MODEL=gpt-6.1-sol JOBS=3 node tools/codex-check.mjs`.
   This is the runner that did the earlier checks, moved into the repo at handoff. Only `--list` has been run
   since the move, so watch the first topic (`ONLY=enzymes`).
3. **Recheck a random 10% of prompts** with fresh reviewers. Redo any topic with more than 2% wrong answers.
4. **Build 182 days and publish.** Keep the 28 beta days exactly as they are; `tools/schedule.mjs` reshuffles
   every day, so it first needs an option to keep existing days and append. Then drop `--beta` and the
   beta notes in `README.md`. Each bank's `content/review/<topic>-weakest.json` names the prompts to leave out
   first; add them to `content/skip.json`.

## Decisions by the project owner

- Original gel look, not a copy of Krillion's site. Pixel font, pace and play style are similar on purpose.
- The day is chosen in the browser at midnight New York time. No scheduled job.
- Mostly science, about 1 prompt in 10 TPCB-flavored, mixed difficulty each day. Solo play, nothing stored.
- Codex does the fact-checks, on GPT-6.1 Sol, to spare the Claude limit. Different models write and check.

## Things learned the hard way

- **Checkers over-tighten.** One pass turned prompts into "listed in Table 1 of..." lookups and cut 1,000 good
  answers. The runner now rejects that; keep the guard (`overreach` in `tools/codex-check.mjs`).
- **Limits.** On a ChatGPT Plus plan a 5-hour window covers roughly 3 or 4 passes, so 79 passes take days.
  The limit in force at handoff resets December 16 at 1:52 AM Eastern.
- **Sleep kills long runs.** Connections hang when the Mac sleeps. The runner restarts a check after 12 quiet minutes.
- **Phones:** focus the real answer box inside the tap, never lock it, and do not resize the game around the
  keyboard. The prompt sits on top so the keyboard only covers the gel.
- `.codex-work/` (not in git) holds partial work for `enzymes`, `cofactors-vitamins` and `central-metabolism`.
  The runner resumes from it. Delete a folder there to start that check over.
- `protein-structure`: seven rewrites from its missing-answer pass were undone by hand, so those prompts had
  only the accuracy check plus the original list: 06, 09, 20, 23, 26, 28, 29.

## Before pushing

`node --test && node tools/validate.mjs`
