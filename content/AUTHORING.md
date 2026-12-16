# Writing questions for TPCrillionB

Players are chemical biology PhD students, many in their first year. They see a prompt, have 25 seconds,
and type one answer. Any answer in the list scores. Rarer answers score more, and one fun answer per prompt scores 100. A correct answer that is
missing from the list gets rejected, which is the worst thing this game can do, so lists must be complete.

## The answerable test comes first

**Broad question, deep list.** The prompt is easy; the challenge is thinking of an answer nobody else will.
Before anything else, ask: *could a first-year student from any lab type three accepted answers in 25 seconds,
without looking anything up?* If not, broaden the prompt or throw it out.

| Too narrow | Broad enough |
|---|---|
| Name a BCR-ABL kinase-domain mutation linked to resistance to imatinib | Name a type of cancer that can be treated with a kinase inhibitor |
| Name a human Rab GTPase | Name something that gets moved around inside a cell |
| Name a software package listed on TPCB's organic chemistry page | Name a program scientists use to draw molecules or make figures |
| Name a Manhattan hospital that has closed | Name a hospital in Manhattan |

Throw out or broaden: lists only a database or web page can settle (UniProt, OMIM, KEGG, CATH, "listed on..."),
gene-family roll calls, mutation codes, residue numbers, PAM or recognition sequences, drug-approval fine print,
and anything only one lab in ten would know.

## A good prompt

- Starts with `Name ` and has no period at the end. 90 characters at most, readable in one glance.
- Sounds like something you would ask a friend. At most one short parenthetical, and none is better.
- Has a **closed, checkable answer set**. "Name an amino acid with a side chain that is charged at
  pH 7" works. "Name a useful protein" does not: nobody can list every answer.
- If the natural set is open or huge, narrow it until you can list everything a student might type
  (a class, a letter, a target, a decade, a property), or list it exhaustively (60+ answers is fine).
- Has at least 8 answers, and all five tiers are used.
- Can be answered from memory. Never ask for "an item in Table 1 of" a paper or "listed in" a database;
  sources go in `sources`. A broad set with a long, checked list beats a tiny provable one.
- Is clear without legal wording. Settle doubtful edges by accepting them, not by adding fine print.
- If a set grows over time, accept everything that fits today instead of adding a cutoff date to the prompt.
  Use a date range only when it is the point of the question ("a chemistry Nobel winner from 2015 to 2025").
- Can be answered by a person in 25 seconds. No mental arithmetic, long letter-hunting or looking
  things up. At most 4 prompts per topic may be pure spelling or letter games.
- Is fun: mix recall, wordplay (first letters, length, names after people or places), properties,
  cross-cutting links and lab culture. No two prompts in a file may be rewordings of each other.
- Is original. Do not reuse prompts from Krillion, OpenKrillion or any other game.

## Accuracy

- Every answer must be true. Wrong answers come out. If experts would argue about a borderline one, accept it
  when a reasonable student could defend it; do not add fine print to the prompt to keep it out.
- Check sets against authoritative sources (IUPAC, UniProt, PubChem, ChEMBL, FDA, RCSB PDB,
  nobelprize.org, NCBI Bookshelf, reviews, textbooks). Put what you actually used in `sources`.
  **Only list a source you opened in this session and saw the fact in**, with its URL. If a set is
  plain textbook knowledge and you opened nothing, write "General knowledge: <what and where taught>"
  instead of naming a book or page you did not read.
- Open-ended sets are where correct answers get rejected. Make the list longer, not the prompt narrower. If the
  set is too big to list, pick a different everyday angle on the same subject.
- The `note` is one true, interesting sentence shown after the round. Check it as hard as an answer.
  It must not name an answer in a way that depends on the player's choice.
- If you cannot confirm something, leave it out.

## Tiers: estimate what students would say

| id | meaning | points |
|---|---|---|
| `well` | the first thing nearly everyone types | 10 |
| `high` | common | 25 |
| `mid` | takes a moment | 50 |
| `low` | few would think of it | 75 |
| `off` | the one fun answer | 100 |

Typical shape: 1-3 `well`, then roughly even `high`/`mid`, and everything rarer in `low`. Rarity means
"rarely typed", not "rarely used".

### The one answer worth 100

Every approved prompt has **exactly one** `off` answer, and it is chosen for fun, not for being the rarest.
The player should grin when they see it: "of course, why didn't I say that?" Pick it last, from the whole list.

- One specific thing, never a group label: "Surfboard", not "Surfboards and skis". Split a group if you have to.
- A student recognizes it as soon as it is revealed. An obscure compound or forgotten name is a 75, not a 100.
- Surprising, funny, vivid or a good story, and clever to think of. Not an answer many people would type.
- Short and easy to type, clearly true, and in good taste.

| Prompt | Good 100 | Poor 100 |
|---|---|---|
| Name something you might see on the subway | Surfboard | Wheelchairs and canes |
| Name an unsaturated fatty acid | a food-linked one people half remember | Paullinic acid |

## Aliases

Case, spaces, hyphens, accents, Greek letters (β = beta) and a leading "the/a/an" are ignored
automatically, and small typos in longer words are forgiven. Add everything else a student might
type: abbreviations (Trp, W), brand and generic names, gene and protein names, surname only,
singular/plural, US/UK spelling, with and without words like "acid", "reaction", "receptor".
An alias must mean **the same thing** as its answer. A family name may point to its best-known member
(FGFR to FGFR1), but a different member never may: MEK4 is not MEK1/2, and D-phenylalanine is not
phenylalanine unless the prompt makes the difference irrelevant.
One string may not point to two answers in the same prompt. If an abbreviation is ambiguous within
the prompt, leave it off both.

## `reject` (optional)

Real terms a player might type that are close in spelling to an accepted answer but wrong, such as
`methanol` where `Ethanol` is accepted. They are never auto-corrected.

## Difficulty

There are two levels. Each day has five `easy` prompts, then two `medium` ones.

`easy`: a smart friend outside science, or anyone who took college biology and chemistry, can name several.
`medium`: any first-year student in the program can name several.

There is no `hard` level for new prompts. Prompts still marked `hard` in the banks are retired drafts.

## TPCB and New York prompts

Each day has one New York prompt and one about TPCB, campus or lab life.

- **New York:** no science angle needed. Mix food, subway, neighborhoods, movies, TV, music, sports, shops and
  things newcomers notice. Keep history light: at least half should be about the city since about 2000, and
  several about the last five years. Check recent facts on the web. Prefer sets that will still be right in 2027.
- **TPCB and campus:** ask what students know from living it, never what a web page lists.

## People

Faculty prompts use only names, institutions and published research topics. Never rate, rank, joke
about or guess anything personal. Do not name students or staff.

## Format: `content/banks/<topic>.json`

```json
{ "topic": "amino-acids", "prompts": [ {
  "id": "amino-acids-01",
  "text": "Name one of the 20 standard amino acids whose side chain contains a ring",
  "difficulty": "easy",
  "family": "amino-acid-structure",
  "note": "Proline is the only one whose ring includes its own backbone nitrogen.",
  "sources": ["IUPAC-IUB nomenclature of amino acids, https://iupac.qmul.ac.uk/AminoAcid/"],
  "answers": [ { "answer": "Tryptophan", "tier": "high", "aliases": ["Trp", "W"] } ],
  "reject": ["tryptamine"]
} ] }
```

(That example has too few answers to pass; it only shows the shape.) `family` groups prompts that
draw on the same answer set, so the scheduler can keep them weeks apart.

Check a file with `node tools/check-bank.mjs content/banks/<topic>.json`. It must report 0 errors.

Only prompts listed in `content/ready.json` can be scheduled. Add an id there once its prompt passes the
answerable test, the accuracy check and the missing-answer check.
