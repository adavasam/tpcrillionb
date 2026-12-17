// Scoring, dates and answer matching.
// etDate, resetAt and distance come from OpenKrillion (MIT, see LICENSE).
export const TIERS = {
  well: { name: 'Stuck in the well', score: 10, emoji: '🟫', color: '#b9a78f', blurb: 'Too big to move. Everyone loads this one.' },
  high: { name: 'High band', score: 25, emoji: '🟨', color: '#f6d743', blurb: 'It entered the gel, at least.' },
  mid: { name: 'Mid-gel', score: 50, emoji: '🟧', color: '#ff9a3c', blurb: 'A clean band, right where you hoped.' },
  low: { name: 'Low band', score: 75, emoji: '🟥', color: '#ff5a36', blurb: 'Small, fast and rarely seen.' },
  off: { name: 'Ran off the gel', score: 100, emoji: '🟪', color: '#c77dff', blurb: 'The one answer that runs right off this gel. Perfect.' },
};
export const TIER_ORDER = ['well', 'high', 'mid', 'low', 'off'];
export const BANDS = [
  { min: 0, max: 120, tier: 'well', name: 'Check the leads', text: 'Was the power supply on?' },
  { min: 121, max: 230, tier: 'high', name: 'Rotation student', text: 'A respectable first gel.' },
  { min: 231, max: 350, tier: 'mid', name: 'Publishable', text: 'Supplementary figure, but publishable.' },
  { min: 351, max: 475, tier: 'low', name: 'Main-text figure', text: 'Crisp lanes. Reviewer 2 has no notes.' },
  { min: 476, max: 700, tier: 'off', name: 'Cover art', text: 'Frame this gel.' },
];
export const ROUND_MS = 25000;
export const PREVIEW_MS = 3000;
export const ROUNDS = 7;
export const SITE_URL = 'https://adavasam.github.io/tpcrillionb/';
export const REPO_URL = 'https://github.com/adavasam/tpcrillionb';
export const bandFor = score => [...BANDS].reverse().find(b => score >= b.min) || BANDS[0];

const GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ϵ: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', π: 'pi', ρ: 'rho', σ: 'sigma', ς: 'sigma', τ: 'tau', φ: 'phi', ϕ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega' };
export const normalize = value => String(value).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[Ͱ-Ͽ]/g, c => GREEK[c] || '').replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/ł/g, 'l')
  .replace(/&/g, 'and').replace(/^\s*(the|an|a)\s+(?=\S)/, '').replace(/[^a-z0-9]/g, '');

export function etDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}
export function resetAt(date) {
  const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
  const day = next.toISOString().slice(0, 10);
  const probe = new Date(day + 'T04:00:00Z');
  return etDate(probe) === day ? probe.getTime() : Date.parse(day + 'T05:00:00Z');
}
// Day 1 is config.start. After the last day the set repeats; the number keeps counting.
export function dayFor(date, config) {
  const index = Math.max(0, Math.round((Date.parse(date) - Date.parse(config.start)) / 86400000));
  return { dayNumber: index + 1, file: String(index % config.days + 1).padStart(3, '0') };
}
export function distance(a, b, limit = Infinity) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > limit) return limit + 1;
    row = next;
  }
  return row[b.length];
}
// One or two letters separate many real molecules, so typo forgiveness is tight.
export const allowanceFor = key => key.length < 6 ? 0 : key.length < 12 ? 1 : 2;
const digits = key => key.replace(/[^0-9]/g, '');
export const keysOf = answer => [...new Set([answer.answer, ...(answer.aliases || [])].map(normalize))].filter(Boolean);
// Second chance for wording: ignores plurals, filler words and word order, and reads "tide laundry detergent" as
// "laundry detergent". Anything but a plain plural is shown to the player to confirm, like a typo.
const FILLER = new Set(['the', 'a', 'an', 'some', 'my', 'your', 'their', 'of', 'and', 'or', 'in', 'on', 'for', 'with', 'to']), NEGATIVE = new Set(['no', 'not', 'non', 'without', 'fake', 'anti']);
const stem = w => w.length > 4 && /(?:ss|x|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && /[^su]s$/.test(w) ? w.slice(0, -1) : w;
const wordsOf = value => String(value).split(/[^\p{L}\p{N}\p{M}'’]+/u).map(normalize).filter(w => w && !FILLER.has(w)).map(stem);
function matchWording(input, answers) {
  const typed = wordsOf(input); if (!typed.length || typed.length > 12) return null;
  const line = typed.join(' '), sorted = [...typed].sort().join(' '), negative = typed.some(w => NEGATIVE.has(w)); let best = null, size = 0, tied = false;
  for (const a of answers) for (const text of [a.answer, ...(a.aliases || [])]) {
    const words = wordsOf(text); if (!words.length || words.length > typed.length) continue;
    const own = words.join(' '); let score = 0;
    if (own === line) score = 1000; else if (words.length === typed.length && [...words].sort().join(' ') === sorted) score = 500;
    else if (!negative && own.length > 3 && words.length < typed.length && line.endsWith(' ' + own)) score = words.length;
    if (!score || score < size) continue;
    if (score === size) { if (best.answer !== a.answer) tied = true; continue; }
    best = a; size = score; tied = false;
  }
  return best && !tied ? { ...best, correction: size < 1000 } : null;
}
/** near: normalized real terms that are close to an accepted answer but are not one. */
export function matchAnswer(input, answers, near = []) {
  const key = normalize(input);
  if (!key || key.length > 128) return null;
  const entries = answers.flatMap(a => keysOf(a).map(k => ({ a, key: k })));
  const exact = entries.find(e => e.key === key);
  if (exact) return { ...exact.a, correction: false };
  if (near.includes(key)) return null;
  const allowance = allowanceFor(key), wording = matchWording(input, answers);
  if (wording && !wording.correction) return wording;
  if (!allowance) return wording;
  const close = entries.filter(e => digits(e.key) === digits(key) && allowanceFor(e.key) > 0)
    .map(e => ({ ...e, d: distance(key, e.key, allowance) })).filter(e => e.d <= allowance).sort((x, y) => x.d - y.d);
  if (!close.length) return wording;
  const tied = close.filter(e => e.d === close[0].d);
  if (tied.some(e => e.a.answer !== tied[0].a.answer)) return null;
  return { ...tied[0].a, correction: true };
}
export function shareText(dayNumber, results) {
  const score = results.reduce((s, r) => s + r.score, 0);
  return `TPCrillionB gel #${dayNumber} 🧬\n${score}/700\n${results.map(r => TIERS[r.tier]?.emoji || '⬛').join('')}\n${SITE_URL}`;
}
export const encodeDay = day => ({ v: 1, d: bytesToBase64(new TextEncoder().encode(JSON.stringify(day))) });
export const decodeDay = file => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.d), c => c.charCodeAt(0))));
function bytesToBase64(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); }
