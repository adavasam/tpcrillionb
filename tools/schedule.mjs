#!/usr/bin/env node
// Builds site/data/days/*.json from the prompts listed in content/ready.json.
// Usage: node tools/schedule.mjs --days 182 --start 2026-12-16 [--beta]
// Every day: five easy prompts, then two medium. One is about New York, one about TPCB, campus or lab life.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, buildLexicon, dayPayload } from './lib.mjs';
import { normalize } from '../site/js/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const stop = m => { console.error(m); process.exit(1); };
const DAYS = Number(arg('days', 182)), START = arg('start'), GAP = 21, MEDIUM = 2;
if (!/^\d{4}-\d\d-\d\d$/.test(START || '')) stop('Give --start YYYY-MM-DD');
let state = 20011; const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
const list = readJson(root + 'content/ready.json'), ready = new Set(list.ids), prefer = new Set(list.prefer || []), played = new Set(list.played || []), every = loadBanks(root + 'content/banks'), banks = every.filter(b => b.prompts.some(p => ready.has(p.id)));
const errors = banks.flatMap(b => checkBank(b, ready).errors); if (errors.length) stop(errors.join('\n'));
const group = t => t === 'nyc-upper-east-side' ? 'city' : t === 'tpcb-tri-i' || t === 'lab-life' ? 'campus' : 'science';
const all = banks.flatMap(b => b.prompts.filter(p => ready.has(p.id)).map(p => ({ ...p, topic: b.topic, group: group(b.topic), keys: new Set(p.answers.map(a => normalize(a.answer))) })));
const hard = all.filter(p => p.difficulty === 'hard'); if (hard.length) stop(`Hard prompts cannot be scheduled: ${hard.map(p => p.id).join(', ')}`);
const lexicon = buildLexicon(every, readJson(root + 'content/lookalikes.json').terms);
const overlap = (a, b) => { let n = 0; for (const k of a.keys) if (b.keys.has(k)) n++; return n / Math.min(a.keys.size, b.keys.size); };
let pool = all.map(p => [random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const days = [], recent = []; let tight = 0;
// Decide each slot's level up front, so no group runs out of easy or medium prompts near the end.
const count = (g, l) => all.filter(p => p.group === g && (!l || p.difficulty === l)).length, share = (total, d) => Math.floor((d + 1) * total / DAYS) - Math.floor(d * total / DAYS);
const extra = DAYS * MEDIUM - Math.round(DAYS * 5 * count('science', 'medium') / count('science')), cityMedium = Math.round(extra * count('city', 'medium') / (count('city', 'medium') + count('campus', 'medium')));
const plan = d => { const city = share(cityMedium, d), campus = share(extra - cityMedium, DAYS - 1 - d), science = MEDIUM - city - campus; return [['city', city], ['campus', campus], ...Array.from({ length: 5 }, (_, i) => ['science', i < science])].map(([g, m]) => [g, m ? 'medium' : 'easy']); };
for (let d = 0; d < DAYS; d++) {
  const today = [];
  for (const [want, level] of plan(d)) {
    const size = {}; for (const p of pool) size[p.topic] = (size[p.topic] || 0) + 1;
    const open = pool.filter(p => p.group === want && p.difficulty === level); if (!open.length) stop(`Ran out of ${level} ${want} prompts on day ${d + 1}`);
    const cost = p => {
      // Use up topics evenly, so the last days are as varied as the first.
      let c = -size[p.topic] * .6 - (prefer.has(p.id) ? 60 : 0) + (played.has(p.id) ? Math.max(0, 200 - d * 10) : 0);
      for (const q of today) { if (q.topic === p.topic) c += 400; if (q.family === p.family) c += 400; if (overlap(p, q) > .25) c += 300; }
      for (const [when, q] of recent) { const gap = d - when; if (q.family === p.family) c += 200 - gap * 3; else if (overlap(p, q) > .6) c += 200 - gap * 3; if (q.topic === p.topic && want === 'science') c += Math.max(0, 14 - gap * 3); }
      return c;
    };
    let best = null, low = Infinity; for (const p of open) { const c = cost(p); if (c < low) { low = c; best = p; } }
    if (low > 100) tight++; today.push(best); pool = pool.filter(p => p !== best);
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
