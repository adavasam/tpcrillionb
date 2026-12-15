#!/usr/bin/env node
// Builds site/data/days/*.json from content/banks/*.json.
// Usage: node tools/schedule.mjs --days 182 --start 2026-12-16 [--topics a,b,c] [--beta]
// --topics limits the schedule to banks that have passed their checks.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, buildLexicon, dayPayload } from './lib.mjs';
import { normalize } from '../site/js/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const DAYS = Number(arg('days', 182)), START = arg('start'), MIX = ['easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard'];
if (!/^\d{4}-\d\d-\d\d$/.test(START || '')) { console.error('Give --start YYYY-MM-DD'); process.exit(1); }
let state = 20011; const random = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
const only = arg('topics')?.split(','), every = loadBanks(root + 'content/banks'), banks = only ? every.filter(b => only.includes(b.topic)) : every, skip = new Set((() => { try { return readJson(root + 'content/skip.json').ids; } catch { return []; } })());
const errors = banks.flatMap(b => checkBank(b).errors); if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const all = banks.flatMap(b => b.prompts.filter(p => !skip.has(p.id)).map(p => ({ ...p, topic: b.topic, keys: new Set(p.answers.map(a => normalize(a.answer))) })));
const lexicon = buildLexicon(every, readJson(root + 'content/lookalikes.json').terms);
const overlap = (a, b) => { let n = 0; for (const k of a.keys) if (b.keys.has(k)) n++; return n / Math.min(a.keys.size, b.keys.size); };
const GAP = 21, pools = Object.fromEntries(['easy', 'medium', 'hard'].map(d => [d, all.filter(p => p.difficulty === d).map(p => [random(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1])]));
const days = [], recent = []; let tight = 0;
for (let d = 0; d < DAYS; d++) {
  const today = [];
  for (const level of MIX) {
    const pool = pools[level]; if (!pool.length) { console.error(`Ran out of ${level} prompts on day ${d + 1}`); process.exit(1); }
    const size = {}; for (const p of pool) size[p.topic] = (size[p.topic] || 0) + 1;
    const local = p => p.topic === 'tpcb-tri-i' || p.topic === 'nyc-upper-east-side' || p.topic === 'lab-life';
    const cost = p => {
      let c = -size[p.topic] * .6;
      for (const q of today) { if (q.topic === p.topic) c += 400; if (q.family === p.family) c += 400; if (local(q) && local(p)) c += 60; if (overlap(p, q) > .25) c += 300; }
      for (const [when, q] of recent) { const gap = d - when; if (q.family === p.family) c += 200 - gap * 3; else if (overlap(p, q) > .6) c += 200 - gap * 3; if (q.topic === p.topic) c += Math.max(0, 14 - gap * 3); }
      return c;
    };
    let best = 0, low = Infinity; for (let i = 0; i < pool.length; i++) { const c = cost(pool[i]); if (c < low) { low = c; best = i; } }
    if (low > 100) tight++; today.push(pool.splice(best, 1)[0]);
  }
  days.push(today); today.forEach(p => recent.push([d, p])); while (recent.length && d - recent[0][0] >= GAP) recent.shift();
}
const out = root + 'site/data/days'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
days.forEach((today, i) => writeFileSync(`${out}/${String(i + 1).padStart(3, '0')}.json`, dayPayload(today, lexicon)));
writeFileSync(root + 'site/data/config.json', JSON.stringify({ start: START, days: DAYS, ...(process.argv.includes('--beta') ? { beta: true } : {}) }) + '\n');
writeFileSync(root + 'content/schedule.json', JSON.stringify(days.map(t => t.map(p => p.id)), null, 0).replace(/\],\[/g, '],\n[') + '\n');
console.log(`${DAYS} days from ${all.length} prompts; unused: ${Object.entries(pools).map(([k, v]) => `${k} ${v.length}`).join(', ')}; placements that broke spacing: ${tight}`);
