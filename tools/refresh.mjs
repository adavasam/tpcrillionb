#!/usr/bin/env node
// Rewrites the day files from the banks without changing which prompt falls on which day.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, buildLexicon, dayPayload } from './lib.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), banks = loadBanks(root + 'content/banks');
const ready = new Set(readJson(root + 'content/ready.json').ids), errors = banks.filter(b => b.prompts.some(p => ready.has(p.id))).flatMap(b => checkBank(b, ready).errors); if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const byId = new Map(banks.flatMap(b => b.prompts.map(p => [p.id, p]))), lexicon = buildLexicon(banks, readJson(root + 'content/lookalikes.json').terms);
const days = readJson(root + 'content/schedule.json');
days.forEach((ids, i) => writeFileSync(`${root}site/data/days/${String(i + 1).padStart(3, '0')}.json`, dayPayload(ids.map(id => { const p = byId.get(id); if (!p) throw new Error(`${id} is scheduled but not in the banks`); return p; }), lexicon)));
console.log(`Refreshed ${days.length} days`);
