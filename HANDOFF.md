# Project status, December 16, 2026

Read `README.md` first, then `content/AUTHORING.md`.

## Where it stands

- **Live:** https://adavasam.github.io/tpcrillionb/ with 182 days, December 15, 2026 to June 14, 2027 (1,274 prompts,
  no repeats). After that it starts over from day 1. Pushing to `main` deploys.
- **Daily mix:** five easy and two medium; five science, one New York, one TPCB, campus or lab life.
- **One 100 per question** (owner's rule): picked for fun, not rarity. See `content/AUTHORING.md`.
- **Spare:** 16 approved prompts are not scheduled.
- **Measured error rate, December 16:** fresh reviewers rechecked 1,600 random accepted answers and flagged 62. About 38
  (2.4%) were really wrong, mostly answers that were too generous. Those were fixed; the rest of the 155,000 were not rechecked.
- **Measured error rate, December 25:** 2.3% of accepted answers are wrong (37 of a fresh random 1,600, judged by
  reviewers who had not seen them before). Of those 37, only 7 are wrong answers; the other 30 are spellings filed
  under a near-miss answer, so the player still scores but is shown the wrong label. 29 of the 30 predate the
  December 25 work. Earlier measurements: 2.4% on December 16, 2.6% after the first accuracy pass.
- **Why it is stuck at about 2.3%:** fixing the mislabelled spellings means judging the 392,717 spellings that are not
  simply a near-spelling of their own answer, which is roughly 1,100 agent runs. It was not done. A player never gets
  refused by this, so it is cosmetic; `tools/view.mjs <topic> --answers` shows the grouping.
- **Missing answers, December 25:** testers typed 91,879 unusual answers (brands, specific examples, slang) across all
  1,190 questions from December 27 on. 12,334 right ones were refused, so about 21,000 answers and spellings were added
  and 241 wrong or stale ones removed. December 16 to 26 had the same treatment on December 16.

## What is left

0. **Stale aliases.** 60 flags from the December 25 pass were left alone because the wrong part was an alias, not
   the displayed answer (for example `Moped` keeps a `Revel` alias, and `nyc-living-47` keeps `Rite Aid`). They make the
   game generous rather than refusing anyone, so they are low priority. The full list is in the commit of that date.
1. **Another accuracy pass.** The owner decided on December 25 to stop at 2.3% rather than spend hours on the
   mislabelled spellings, so this is only worth starting if the error rate matters more later. Begin with the newest
   topics and the days coming up soonest, then run `node tools/refresh.mjs`, which updates answers without moving any
   question.
2. Read the "should count?" issues players open and fix missing answers.
3. New York facts go stale (closed restaurants, rosters, office holders). Recheck those prompts every couple of months.
4. Add more days before June 14, 2027.
- Held back: `tpcb-tri-i-57` needs its credits rechecked; `nyc-upper-east-side-61` and `-62` include deaths.

## Decisions by the project owner

- **2.3% is good enough** (December 25). Answer work stops here; the remaining errors are mostly right answers shown
  under a near-miss label, which never refuses a player.
- Original gel look, not a copy of Krillion's site. Pixel font, pace and play style are similar on purpose.
- The day is chosen in the browser at midnight New York time. No scheduled job.
- Broad questions students can answer; no specialist ones. Five science prompts a day, one New York, one TPCB,
  campus or lab life; five easy, two medium. New York should feel current, not historic. Solo play, nothing stored.
- No "count it anyway" button. Refused right answers get added to the lists instead.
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
