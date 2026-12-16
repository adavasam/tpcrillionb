#!/usr/bin/env node
// Checks everything that ships: banks, day files, spacing and the site itself.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadBanks, checkBank, readJson, groupOf } from './lib.mjs';
import { decodeDay, normalize, matchAnswer, keysOf } from '../site/js/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), errors = [], fail = m => errors.push(m);
const banks = loadBanks(root + 'content/banks'), scheduled = new Set(readJson(root + 'content/schedule.json').flat()), ready = new Set(readJson(root + 'content/ready.json').ids);
// Banks that are still drafts may have problems; anything on the schedule may not.
let drafts = 0; for (const b of banks) { const e = checkBank(b, ready).errors; if (b.prompts.some(p => scheduled.has(p.id))) errors.push(...e); else if (e.length) drafts++; }
const byId = new Map(banks.flatMap(b => b.prompts.map(p => [p.id, p])));
const config = readJson(root + 'site/data/config.json'), files = readdirSync(root + 'site/data/days').sort();
if (!/^\d{4}-\d\d-\d\d$/.test(config.start)) fail('config.start is not a date');
if (files.length !== config.days) fail(`${files.length} day files, config says ${config.days}`);
const ids = new Map(), texts = new Map(), lastFamily = new Map(); let answers = 0, close = 0;
for (let d = 1; d <= config.days; d++) {
  const path = `${root}site/data/days/${String(d).padStart(3, '0')}.json`; if (!existsSync(path)) { fail(`missing day ${d}`); continue; }
  const { prompts } = decodeDay(readJson(path)); if (prompts.length !== 7) fail(`day ${d} has ${prompts.length} prompts`);
  const mix = prompts.map(p => byId.get(p.id)?.difficulty[0]).join(''); if (mix !== 'eeeeemm') fail(`day ${d} difficulty order is ${mix}`);
  const local = g => prompts.filter(p => groupOf(p.id.replace(/-\d+$/, '')) === g).length; if (local('city') !== 1 || local('campus') !== 1) fail(`day ${d} needs one New York and one campus prompt`);
  for (const p of prompts) {
    const src = byId.get(p.id); if (!src) { fail(`day ${d}: ${p.id} is not in the banks`); continue; }
    if (!ready.has(p.id)) fail(`day ${d}: ${p.id} is not in content/ready.json`); if (p.text.length > 90) fail(`${p.id} is ${p.text.length} characters, too long to read at a glance (limit 90)`);
    const gems = p.answers.filter(a => a.tier === 'off'); if (gems.length !== 1) fail(`day ${d}: ${p.id} has ${gems.length} answers worth 100, needs exactly one`);
    if (src.text !== p.text || src.answers.length !== p.answers.length || src.answers.find(a => a.tier === 'off')?.answer !== gems[0]?.answer) fail(`day ${d}: ${p.id} is out of date, run tools/schedule.mjs`);
    if (ids.has(p.id)) fail(`${p.id} is used on days ${ids.get(p.id)} and ${d}`); ids.set(p.id, d);
    const t = normalize(p.text); if (texts.has(t)) fail(`days ${texts.get(t)} and ${d} share a prompt`); texts.set(t, d);
    if (lastFamily.has(src.family) && d - lastFamily.get(src.family) < 21) close++; lastFamily.set(src.family, d);
    const owner = new Map(); for (const a of p.answers) for (const k of keysOf(a)) if (!owner.has(k)) owner.set(k, a.answer);
    for (const a of p.answers) { answers++; for (const k of keysOf(a)) if (owner.get(k) !== a.answer) fail(`${p.id}: typing "${k}" does not give "${a.answer}"`); }
    if (matchAnswer(gems[0]?.answer, p.answers, p.near)?.tier !== 'off') fail(`${p.id}: the 100 cannot be typed`);
    for (const n of p.near) if (owner.has(n)) fail(`${p.id}: near term "${n}" is also an answer`);
  }
}
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'days' ? [] : walk(`${dir}/${e.name}`)) : [`${dir}/${e.name}`]);
for (const f of walk(root + 'site')) {
  if (!/\.(html|css|mjs|svg|json)$/.test(f)) continue; const text = readFileSync(f, 'utf8');
  if (/krillion\.io|plausible|googletagmanager|clarity\.ms/i.test(text)) fail(`${f}: refers to krillion.io or analytics`);
  if (/(?:src|href)="\/|url\(['"]?\/|fetch\(['"`]\//.test(text)) fail(`${f}: has a root-absolute path, which breaks on project Pages`);
}
errors.slice(0, 60).forEach(e => console.log('ERROR ' + e));
console.log(`${config.days} days, ${ids.size} prompts, ${answers} answers, ${close} same-family repeats under 21 days, ${errors.length} errors${drafts ? `; ${drafts} unscheduled draft bank(s) need work` : ''}`);
process.exit(errors.length ? 1 : 0);
