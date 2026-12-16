#!/usr/bin/env node
// Builds site/data/days/*.json from the prompts listed in content/ready.json.
// Usage: node tools/schedule.mjs --days 182 --start 2026-12-16 [--beta]
// Every day: four easy prompts, then three medium. One is about New York, one about TPCB, campus or lab life.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, buildLexicon, dayPayload } from './lib.mjs';
import { normalize } from '../site/js/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const stop = m => { console.error(m); process.exit(1); };
const DAYS = Number(arg('days', 182)), START = arg('start'), GAP = 21, EASY = 4, MEDIUM = 3;
if (!/^\d{4}-\d\d-\d\d$/.test(START || '')) stop('Give --start YYYY-MM-DD');
let state = 20011; const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
const ready = new Set(readJson(root + 'content/ready.json').ids), every = loadBanks(root + 'content/banks'), banks = every.filter(b => b.prompts.some(p => ready.has(p.id)));
const errors = banks.flatMap(b => checkBank(b).errors); if (errors.length) stop(errors.join('\n'));
const group = t => t === 'nyc-upper-east-side' ? 'city' : t === 'tpcb-tri-i' || t === 'lab-life' ? 'campus' : 'science';
const all = banks.flatMap(b => b.prompts.filter(p => ready.has(p.id)).map(p => ({ ...p, topic: b.topic, group: group(b.topic), keys: new Set(p.answers.map(a => normalize(a.answer))) })));
const hard = all.filter(p => p.difficulty === 'hard'); if (hard.length) stop(`Hard prompts cannot be scheduled: ${hard.map(p => p.id).join(', ')}`);
const lexicon = buildLexicon(every, readJson(root + 'content/lookalikes.json').terms);
const overlap = (a, b) => { let n = 0; for (const k of a.keys) if (b.keys.has(k)) n++; return n / Math.min(a.keys.size, b.keys.size); };
let pool = all.map(p => [random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const days = [], recent = []; let tight = 0;
for (let d = 0; d < DAYS; d++) {
  const today = [], left = { easy: EASY, medium: MEDIUM };
  for (const want of ['city', 'campus', 'science', 'science', 'science', 'science', 'science']) {
    const size = {}, level = { easy: 0, medium: 0 }; for (const p of pool) { size[p.topic] = (size[p.topic] || 0) + 1; if (p.group === want) level[p.difficulty]++; }
    const open = pool.filter(p => p.group === want && left[p.difficulty] > 0); if (!open.length) stop(`Ran out of ${want} prompts on day ${d + 1}`);
    const cost = p => {
      // Use up levels and topics evenly, so the last days are as varied as the first.
      let c = -size[p.topic] * .6 - 20 * level[p.difficulty] / (level.easy + level.medium);
      for (const q of today) { if (q.topic === p.topic) c += 400; if (q.family === p.family) c += 400; if (overlap(p, q) > .25) c += 300; }
      for (const [when, q] of recent) { const gap = d - when; if (q.family === p.family) c += 200 - gap * 3; else if (overlap(p, q) > .6) c += 200 - gap * 3; if (q.topic === p.topic && want === 'science') c += Math.max(0, 14 - gap * 3); }
      return c;
    };
    let best = null, low = Infinity; for (const p of open) { const c = cost(p); if (c < low) { low = c; best = p; } }
    if (low > 100) tight++; today.push(best); left[best.difficulty]--; pool = pool.filter(p => p !== best);
  }
  // Easy first; within a level the New York and campus prompts land in a different spot each day.
  const order = today.map(p => [p.difficulty === 'easy' ? 0 : 1, random(), p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  days.push(order); order.forEach(p => recent.push([d, p])); while (recent.length && d - recent[0][0] >= GAP) recent.shift();
}
const out = root + 'site/data/days'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
days.forEach((today, i) => writeFileSync(`${out}/${String(i + 1).padStart(3, '0')}.json`, dayPayload(today, lexicon)));
writeFileSync(root + 'site/data/config.json', JSON.stringify({ start: START, days: DAYS, ...(process.argv.includes('--beta') ? { beta: true } : {}) }) + '\n');
writeFileSync(root + 'content/schedule.json', JSON.stringify(days.map(t => t.map(p => p.id)), null, 0).replace(/\],\[/g, '],\n[') + '\n');
const spare = g => pool.filter(p => p.group === g).length;
console.log(`${DAYS} days from ${all.length} prompts; unused: ${spare('science')} science, ${spare('campus')} campus, ${spare('city')} New York; placements that broke spacing: ${tight}`);
