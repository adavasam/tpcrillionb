#!/usr/bin/env node
// Builds site/data/days/*.json from the prompts listed in content/ready.json.
// Usage: node tools/schedule.mjs --days 182 --start 2026-12-15 [--keep 3] [--beta]
// --keep N leaves the first N days of content/schedule.json as they are, so days people have played never change.
// Every day: five easy prompts, then two medium. One is about New York, one about TPCB, campus or lab life.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, buildLexicon, dayPayload, groupOf } from './lib.mjs';
import { normalize } from '../site/js/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const stop = m => { console.error(m); process.exit(1); };
const DAYS = Number(arg('days', 182)), START = arg('start'), GAP = 21, MEDIUM = 2;
if (!/^\d{4}-\d\d-\d\d$/.test(START || '')) stop('Give --start YYYY-MM-DD');
let state = 20011; const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
const list = readJson(root + 'content/ready.json'), ready = new Set(list.ids), prefer = new Set(list.prefer || []), played = new Set(list.played || []), every = loadBanks(root + 'content/banks'), banks = every.filter(b => b.prompts.some(p => ready.has(p.id)));
const errors = banks.flatMap(b => checkBank(b, ready).errors); if (errors.length) stop(errors.join('\n'));
const all = banks.flatMap(b => b.prompts.filter(p => ready.has(p.id)).map(p => ({ ...p, topic: b.topic, group: groupOf(b.topic), keys: new Set(p.answers.map(a => normalize(a.answer))) })));
const hard = all.filter(p => p.difficulty === 'hard'); if (hard.length) stop(`Hard prompts cannot be scheduled: ${hard.map(p => p.id).join(', ')}`);
const lexicon = buildLexicon(every, readJson(root + 'content/lookalikes.json').terms);
const seen = new Map(); all.forEach((p, i) => { p.n = i; });
const overlap = (a, b) => { const key = a.n < b.n ? a.n * all.length + b.n : b.n * all.length + a.n; if (!seen.has(key)) { const [s, l] = a.keys.size < b.keys.size ? [a, b] : [b, a]; let n = 0; for (const k of s.keys) if (l.keys.has(k)) n++; seen.set(key, n / s.keys.size); } return seen.get(key); };
let pool = all.map(p => [random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const days = [], recent = []; let tight = 0;
const KEEP = Number(arg('keep', 0)), LEFT = DAYS - KEEP, kept = KEEP ? readJson(root + 'content/schedule.json').slice(0, KEEP).map(ids => ids.map(id => all.find(p => p.id === id) || stop(`${id} was played but is no longer approved`))) : [];
kept.forEach((today, d) => { days.push(today); today.forEach(p => recent.push([d, p])); pool = pool.filter(p => !today.includes(p)); });
// Decide each slot's level up front, so no group runs out of easy or medium prompts near the end.
const count = (g, l) => pool.filter(p => p.group === g && (!l || p.difficulty === l)).length, share = (total, d) => Math.floor((d + 1) * total / LEFT) - Math.floor(d * total / LEFT);
// Each group must supply at least the medium prompts its easy ones cannot cover; the rest is shared out by what is spare.
const needs = [['city', 1], ['campus', 1], ['science', 5]].map(([g, per]) => { const least = Math.max(0, LEFT * per - count(g, 'easy')), most = Math.min(LEFT * per, count(g, 'medium')); if (least > most) stop(`Not enough ${g} prompts: need ${LEFT * per}, have ${count(g)}`); return { least, spare: most - least }; });
let rest = LEFT * MEDIUM - needs.reduce((n, x) => n + x.least, 0); const spareAll = needs.reduce((n, x) => n + x.spare, 0); if (rest < 0 || rest > spareAll) stop(`The levels do not fit: ${LEFT * MEDIUM} medium prompts needed, ${count('city', 'medium') + count('campus', 'medium') + count('science', 'medium')} available`);
const cityMedium = needs[0].least + Math.floor(rest * needs[0].spare / spareAll), campusMedium = needs[1].least + Math.floor(rest * needs[1].spare / spareAll);
const plan = d => { const city = share(cityMedium, d), campus = share(campusMedium, LEFT - 1 - d), science = MEDIUM - city - campus; return [['city', city], ['campus', campus], ...Array.from({ length: 5 }, (_, i) => ['science', i < science])].map(([g, m]) => [g, m ? 'medium' : 'easy']); };
for (let d = KEEP; d < DAYS; d++) {
  const today = [];
  for (const [want, level] of plan(d - KEEP)) {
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
