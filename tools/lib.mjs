import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { normalize, keysOf, TIER_ORDER, distance, allowanceFor, encodeDay } from '../site/js/rules.mjs';
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const MIN_ANSWERS = 8;
/** Each day has one New York (city) prompt, one about TPCB, campus or lab life (campus), and five science prompts. */
const CAMPUS = new Set(['tpcb-tri-i', 'lab-life', 'grad-life', 'lab-objects', 'campus-life', 'campus-mix']);
export const groupOf = topic => topic.startsWith('nyc-') ? 'city' : CAMPUS.has(topic) ? 'campus' : 'science';
/** Returns { errors, warnings } for one prompt. final: it is approved, so it must have its one 100-point answer. */
export function checkPrompt(p, final = false) {
  const errors = [], warnings = [], at = p.id || p.text || '(no id)', err = m => errors.push(`${at}: ${m}`), warn = m => warnings.push(`${at}: ${m}`);
  if (!/^[a-z0-9-]+-\d{2}$/.test(p.id || '')) err('id must look like topic-slug-01');
  if (typeof p.text !== 'string' || !/^Name /.test(p.text)) err('text must start with "Name "');
  if ((p.text || '').length > 130) err(`text is ${p.text.length} characters (limit 130)`);
  if (/\.$/.test(p.text || '')) err('text must not end with a period');
  if (!DIFFICULTIES.includes(p.difficulty)) err('difficulty must be easy, medium or hard');
  if (!/^[a-z0-9-]+$/.test(p.family || '')) err('family must be a kebab-case slug');
  if (typeof p.note !== 'string' || p.note.length < 20 || p.note.length > 220) err('note must be 20 to 220 characters');
  if (!Array.isArray(p.sources) || !p.sources.length || p.sources.some(s => typeof s !== 'string' || s.length < 6)) err('needs at least one source');
  const answers = Array.isArray(p.answers) ? p.answers : [];
  if (answers.length < MIN_ANSWERS) err(`only ${answers.length} answers (need ${MIN_ANSWERS})`);
  const owner = new Map(), counts = Object.fromEntries(TIER_ORDER.map(t => [t, 0]));
  for (const a of answers) {
    if (typeof a.answer !== 'string' || !normalize(a.answer)) { err('blank answer'); continue; }
    if (!(a.tier in counts)) err(`"${a.answer}" has unknown tier ${a.tier}`); else counts[a.tier]++;
    if (a.aliases && (!Array.isArray(a.aliases) || a.aliases.some(x => typeof x !== 'string' || !normalize(x)))) err(`"${a.answer}" has a bad alias`);
    for (const k of keysOf(a)) {
      if (owner.has(k) && owner.get(k) !== a.answer) err(`"${k}" points to both "${owner.get(k)}" and "${a.answer}"`);
      else if (owner.has(k)) err(`"${a.answer}" is listed twice`);
      owner.set(k, a.answer);
    }
  }
  for (const t of TIER_ORDER) if (answers.length && !counts[t] && (final || t !== 'off')) err(`no answer in tier "${t}"`);
  if (counts.well > 5) warn(`${counts.well} answers in "well"`);
  if (final && counts.off > 1) err(`${counts.off} answers in "off" (exactly one, the fun one)`);
  if (new Set(p.sources || []).size && (p.sources || []).every(s => !/https?:\/\//.test(s) && !/^General knowledge: /.test(s))) warn('sources have no URL and are not marked "General knowledge:"');
  for (const r of p.reject || []) if (owner.has(normalize(r))) err(`"${r}" is both accepted and rejected`);
  return { errors, warnings };
}
/** ready: Set of approved ids, held to the final standard. */
export function checkBank(bank, ready = new Set()) {
  const errors = [], warnings = [], ids = new Set(), texts = new Map();
  if (!bank || !/^[a-z0-9-]+$/.test(bank.topic || '') || !Array.isArray(bank.prompts)) return { errors: ['bank needs a topic slug and a prompts array'], warnings };
  for (const p of bank.prompts) {
    const r = checkPrompt(p, ready.has(p.id)); errors.push(...r.errors); warnings.push(...r.warnings);
    if (ids.has(p.id)) errors.push(`${p.id}: duplicate id`); ids.add(p.id);
    if (p.id && !p.id.startsWith(bank.topic + '-')) errors.push(`${p.id}: id must start with ${bank.topic}-`);
    const t = normalize(p.text || ''); if (texts.has(t)) errors.push(`${p.id}: same text as ${texts.get(t)}`); texts.set(t, p.id);
  }
  return { errors, warnings };
}
export function loadBanks(dir) {
  return existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => ({ file: f, ...readJson(`${dir}/${f}`) })) : [];
}
// Letters used by a word as bits. One edit changes at most two of them, which rules out most pairs cheaply.
const maskOf = s => { let m = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); m |= 1 << (c >= 97 ? c - 97 : 26 + c % 6); } return m; };
const bits = n => { n -= (n >>> 1) & 0x55555555; n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return Math.imul((n + (n >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
const indexes = new WeakMap();
function indexOf(lexicon) {
  if (!indexes.has(lexicon)) {
    const byLength = new Map();
    for (const term of lexicon) { if (!allowanceFor(term)) continue; if (!byLength.has(term.length)) byLength.set(term.length, { terms: [], masks: [] }); const b = byLength.get(term.length); b.terms.push(term); b.masks.push(maskOf(term)); }
    indexes.set(lexicon, byLength);
  }
  return indexes.get(lexicon);
}
/** Real terms within typo range of an accepted answer, so the game never "corrects" into a different molecule. */
export function nearTerms(prompt, lexicon) {
  const keys = [...new Set(prompt.answers.flatMap(keysOf))], own = new Set(keys), near = new Set((prompt.reject || []).map(normalize)), index = indexOf(lexicon);
  for (const k of keys) {
    if (!allowanceFor(k) || k.length > LONGEST) continue;
    const mask = maskOf(k);
    for (let length = k.length - 2; length <= k.length + 2; length++) {
      const bucket = index.get(length); if (!bucket) continue;
      const allow = allowanceFor(bucket.terms[0]); if (Math.abs(length - k.length) > allow) continue;
      for (let i = 0; i < bucket.terms.length; i++) if (bits(mask ^ bucket.masks[i]) <= allow * 2 && distance(bucket.terms[i], k, allow) <= allow) near.add(bucket.terms[i]);
    }
  }
  return [...near].filter(k => k && !own.has(k)).sort();
}
// Real terms to keep apart: every displayed answer and every one-word alias. Long phrases are left out, because a
// typo never turns one into another, and there are hundreds of thousands of them.
const LONGEST = 18, oneWord = s => !/\s/.test(s.trim());
export const buildLexicon = (banks, lookalikes) => new Set([...banks.flatMap(b => b.prompts.flatMap(p => [...p.answers.flatMap(a => [a.answer, ...(a.aliases || []).filter(oneWord)]), ...(p.reject || [])])), ...lookalikes].map(normalize).filter(k => k.length <= LONGEST + 2));
export const dayPayload = (prompts, lexicon) => JSON.stringify(encodeDay({ prompts: prompts.map(p => ({ id: p.id, text: p.text, note: p.note, answers: p.answers.map(({ answer, tier, aliases }) => ({ answer, tier, ...(aliases?.length ? { aliases } : {}) })), near: nearTerms(p, lexicon) })) }));

const CITEY = /\b(table|figure|fig\.) ?\d|et al|\breview\b|\bdbPTM\b|\bannotated\b|\bUniProt\b|\bbrowse\b|\bDSSP\b|\bMedlinePlus\b|(known|reported) by (the end of )?20\d\d/i;
/** Catches edits that trade a playable question for a provable one. */
export function overreach(before, after) {
  const bad = [], norm = a => [a.answer, ...(a.aliases || [])].map(normalize); let had = 0, lost = 0;
  for (const p of before.prompts) {
    const q = after.prompts.find(x => x.id === p.id); if (!q) continue; const keys = new Set(q.answers.flatMap(norm)), gone = p.answers.filter(a => !keys.has(normalize(a.answer))).length;
    had += p.answers.length; lost += gone; if (gone > Math.max(3, p.answers.length * .3)) bad.push(`${p.id} lost ${gone} of ${p.answers.length} answers`);
    if (CITEY.test(q.text) && !CITEY.test(p.text)) bad.push(`${p.id} now cites a source or date: "${q.text}"`);
  }
  if (lost > had * .12) bad.push(`${lost} of ${had} answers removed overall`); return bad;
}
