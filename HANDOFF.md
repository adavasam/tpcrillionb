# Project status, December 16, 2026

Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live beta:** https://adavasam.github.io/tpcrillionb/ with 28 days, December 15 to January 11, then it repeats.
  The owner approved the difficulty and asked for the full six months (182 days from December 15).
- **One 100 per question** (owner's rule, December 16): picked for fun, not rarity. See `content/AUTHORING.md`.
- **Approved:** 649 prompts in `content/ready.json` (553 science, the rest New York, campus and lab life).
- **In progress:** 656 new easy prompts in `content/drafts/`. `<batch>.prompts.json` has the fixed wording,
  `<batch>.bank.json` the answers. Paused near the weekly Claude limit, which resets December 19 at 9 AM Eastern.

| Batches | State |
|---|---|
| animals, campus-life, everyday-chemistry-p1, grad-life-p1, health-medicine, human-body, kitchen-science-p1, lab-objects-p1, nyc-food-shops, nyc-living-p1, nyc-places-p1 and p2, science-words-p1 | Written, not checked |
| grad-life-p2, nyc-culture-p1, science-pop-culture, scientists-inventions | Partly written |
| the other 14 | Not started |

## What is left

1. Finish writing, then blind-test and fact-check every batch. The prompts for both steps are in
   `content/drafts/build-workflow.js` (it expects the files in a scratch folder; change the path in `N`).
2. Merge the parts of each topic into `content/banks/<topic>.json` and add passing ids to `ready.json`. New topics need to be
   known to `tools/schedule.mjs` and `tools/validate.mjs`: `nyc-*` is New York; `grad-life`, `lab-objects` and
   `campus-life` are campus.
3. Needed for 182 days: 910 science, 182 New York, 182 campus or lab life; 5 easy and 2 medium a day. About 60
   easy prompts should be relabeled medium. If there are not enough good ones, shorten the schedule, do not pad.
4. Blind play-test and recheck a random 10%. Redo any topic with more than 2% wrong answers.
5. Give `tools/schedule.mjs` a way to keep the days already played, then build 182 days without `--beta`.
- Held back: `tpcb-tri-i-57` needs its credits rechecked; `nyc-upper-east-side-61` and `-62` include deaths.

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
