#!/usr/bin/env node
// Views of a bank for reviewers.
//   node tools/view.mjs <topic> --prompts-only         prompts, nothing else
//   node tools/view.mjs <topic> --answers              prompts, answers, aliases, notes (no sources)
//   node tools/view.mjs <topic> --try guesses.json     guesses: { "topic-01": ["term", ...] } -> which are not accepted
import { readJson } from './lib.mjs';
import { matchAnswer, normalize } from '../site/js/rules.mjs';
const [topic, mode, file] = process.argv.slice(2), bank = readJson(new URL(`../content/banks/${topic}.json`, import.meta.url).pathname);
for (const p of bank.prompts) {
  if (mode === '--prompts-only') console.log(`${p.id} [${p.difficulty}] ${p.text}`);
  else if (mode === '--answers') console.log(`${p.id} [${p.difficulty}] ${p.text}\n  note: ${p.note}\n  ${p.answers.map(a => `${a.answer} <${a.tier}>${a.aliases?.length ? ` (${a.aliases.join('; ')})` : ''}`).join(' | ')}${p.reject?.length ? `\n  reject: ${p.reject.join('; ')}` : ''}\n`);
  else if (mode === '--try') { const g = readJson(file)[p.id] || []; console.log(`${p.id} tried ${g.length}; not accepted: ${g.filter(t => { const m = matchAnswer(t, p.answers, (p.reject || []).map(normalize)); return !m || m.correction; }).join('; ') || 'none'}`); }
  else { console.error('Unknown mode'); process.exit(1); }
}
