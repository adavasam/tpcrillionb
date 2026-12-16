# Project status, December 16, 2026

Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live beta:** https://adavasam.github.io/tpcrillionb/ with 28 days, December 15 to January 11. After that it
  repeats from day 1. Pushing to `main` deploys.
- **Questions:** the owner found the first beta too specific and hard. On December 16 it was replaced with broad
  questions from 18 checked science topics plus new TPCB and New York ones. 241 are approved in
  `content/ready.json`; 196 are scheduled.
- **Blind play-test:** two simulated first-years (biology and chemistry) guessed on 249 candidates without seeing
  answers. Of 3,942 guesses, 181 were refused and 50 of those were correct, so those were added. Eight questions
  were cut. `tpcb-tri-i-63` (any TPCB faculty member) merges three prompts that tested badly, because simulated players
  do not know the program; watch how real students do. Held back: `tpcb-tri-i-57` (campus discoveries) needs its credits
  rechecked; `nyc-upper-east-side-61` (big news) and `-62` (lockdown) include deaths.
- The phone layout was confirmed on a real phone in Chrome.

## What is left

1. **Get the owner's reaction** to the new beta before spending effort on the rest.
2. **Six months:** 182 days need 910 science, 182 New York and 182 campus or lab-life prompts. Sort the other 33
   banks by the answerable test in `content/AUTHORING.md`, reword or replace, check, blind play-test, then add to
   `ready.json`. Two medium prompts a day means 364 medium ones.
3. **Recheck a random 10%** of ready prompts with fresh reviewers. Redo any topic with more than 2% wrong answers.
4. Build 182 days without `--beta`. `tools/schedule.mjs` reshuffles every day, so do this between beta runs.

## Decisions by the project owner

- Original gel look, not a copy of Krillion's site. Pixel font, pace and play style are similar on purpose.
- The day is chosen in the browser at midnight New York time. No scheduled job.
- Broad questions students can answer; no specialist ones. Five science prompts a day, one New York, one TPCB,
  campus or lab life; five easy, two medium. New York should feel current, not historic. Solo play, nothing stored.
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
