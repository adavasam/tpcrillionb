#!/usr/bin/env node
// Views of a bank for reviewers. Add --ids topic-01,topic-07 to see only some prompts.
//   node tools/view.mjs <topic> --prompts-only         prompts, nothing else
//   node tools/view.mjs <topic> --answers              prompts, answers, aliases, notes (no sources)
//   ... --answers --brief                          the same with at most four aliases each
//   node tools/view.mjs <topic> --try guesses.json     guesses: { "topic-01": ["term", ...] } -> which are not accepted
import { readJson } from './lib.mjs';
import { matchAnswer, normalize } from '../site/js/rules.mjs';
const args = process.argv.slice(2), at = args.indexOf('--ids'), only = at < 0 ? null : new Set(args.splice(at, 2)[1].split(','));
const b = args.indexOf('--brief'), brief = b >= 0; if (brief) args.splice(b, 1);
const [topic, mode, file] = args, bank = readJson(topic.endsWith('.json') ? topic : new URL(`../content/banks/${topic}.json`, import.meta.url).pathname);
for (const p of bank.prompts) {
  if (only && !only.has(p.id)) continue;
  if (mode === '--prompts-only') console.log(`${p.id} [${p.difficulty}] ${p.text}`);
  else if (mode === '--answers') console.log(`${p.id} [${p.difficulty}] ${p.text}\n  note: ${p.note}\n  ${p.answers.map(a => `${a.answer} <${a.tier}>${a.aliases?.length ? ` (${brief && a.aliases.length > 4 ? a.aliases.slice(0, 4).join('; ') + '; +' + (a.aliases.length - 4) : a.aliases.join('; ')})` : ''}`).join(' | ')}${p.reject?.length ? `\n  reject: ${p.reject.join('; ')}` : ''}\n`);
  else if (mode === '--try') { const g = readJson(file)[p.id] || []; console.log(`${p.id} tried ${g.length}; not accepted: ${g.filter(t => { const m = matchAnswer(t, p.answers, (p.reject || []).map(normalize)); return !m || m.correction; }).join('; ') || 'none'}`); }
  else { console.error('Unknown mode'); process.exit(1); }
}
