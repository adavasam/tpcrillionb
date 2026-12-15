# Writing questions for TPCrillionB

Players are chemical biology PhD students. They see a prompt, have 25 seconds, and type one answer.
Any answer in the list scores. Rarer answers score more. A correct answer that is missing from the
list gets rejected, which is the worst thing this game can do to an expert, so lists must be complete.

## A good prompt

- Starts with `Name ` and has no period at the end. 130 characters at most, readable in 3 seconds.
- Has a **closed, checkable answer set**. "Name an amino acid with a side chain that is charged at
  pH 7" works. "Name a useful protein" does not: nobody can list every answer.
- If the natural set is open or huge, narrow it until you can list everything a student might type
  (a class, a letter, a target, a decade, a property), or list it exhaustively (60+ answers is fine).
- Has at least 8 answers, and all five tiers are used.
- Is unambiguous. State the convention when it matters ("one of the 20 standard amino acids",
  "human", "FDA-approved by the end of 2025").
- Any set that grows over time carries a cutoff date, no later than the end of 2025.
- Is fun: mix recall, wordplay (first letters, length, names after people or places), properties,
  cross-cutting links and lab culture. No two prompts in a file may be rewordings of each other.
- Is original. Do not reuse prompts from Krillion, OpenKrillion or any other game.

## Accuracy

- Every answer must be right under a strict reading of the prompt. If experts would argue, reword
  the prompt so they would not, or drop the answer.
- Check sets against authoritative sources (IUPAC, UniProt, PubChem, ChEMBL, FDA, RCSB PDB,
  nobelprize.org, NCBI Bookshelf, reviews, textbooks). Put what you actually used in `sources`.
  Never cite something you did not open or do not know to contain the fact.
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
| `off` | the rare gem | 100 |

Typical shape: 1-3 `well`, then roughly even `high`/`mid`/`low`, and 1-4 `off`. Rarity means
"rarely typed", not "rarely used": a boring but overlooked answer can be `off`.

## Aliases

Case, spaces, hyphens, accents, Greek letters (β = beta) and a leading "the/a/an" are ignored
automatically, and small typos in longer words are forgiven. Add everything else a student might
type: abbreviations (Trp, W), brand and generic names, gene and protein names, surname only,
singular/plural, US/UK spelling, with and without words like "acid", "reaction", "receptor".
One string may not point to two answers in the same prompt. If an abbreviation is ambiguous within
the prompt, leave it off both.

## `reject` (optional)

Real terms a player might type that are close in spelling to an accepted answer but wrong, such as
`methanol` where `Ethanol` is accepted. They are never auto-corrected.

## Difficulty

`easy`: any incoming student. `medium`: after first-year courses. `hard`: specialist, but a curious
fifth-year can still name one thing. Even hard prompts need a `well` answer most players can reach.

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
