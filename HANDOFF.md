# Project status, December 15, 2026

Work resumed after the handoff. Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live beta:** https://adavasam.github.io/tpcrillionb/ with 28 days from 7 fully checked banks, December 15
  to January 11. After that it repeats from day 1. Pushing to `main` deploys.
- **Banks:** 46 of 51 written, 9 fully checked. `content/status.json` shows what is left per topic.
- The phone layout was confirmed on a real phone in Chrome.

## What is left

The owner found the first beta too specific and hard, so the plan changed on December 15:

1. **Beta, 28 days:** broad prompts only, from the 18 checked topics plus new TPCB and New York prompts. Approved
   prompts are listed in `content/ready.json`; nothing else can be scheduled.
2. **Get the owner's reaction** to the new beta before spending effort on the rest.
3. **Six months:** 182 days need 910 science, 182 New York and 182 campus or lab-life prompts. Sort the other 33
   banks by the answerable test in `content/AUTHORING.md`, reword or replace, check, then add to `ready.json`.
4. **Recheck a random 10%** of ready prompts with fresh reviewers. Redo any topic with more than 2% wrong answers.
5. Build 182 days without `--beta`. `tools/schedule.mjs` reshuffles every day, so do this between beta runs.

## Decisions by the project owner

- Original gel look, not a copy of Krillion's site. Pixel font, pace and play style are similar on purpose.
- The day is chosen in the browser at midnight New York time. No scheduled job.
- Broad questions students can answer; no specialist ones. Five science prompts a day, one New York, one TPCB,
  campus or lab life. New York should feel current, not historic. Solo play, nothing stored.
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
