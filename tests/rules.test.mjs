import test from 'node:test';
import assert from 'node:assert/strict';
import { etDate, resetAt, dayFor, normalize, matchAnswer, encodeDay, decodeDay, shareText, bandFor, TIERS, BANDS, SITE_URL } from '../site/js/rules.mjs';
import { nearTerms, checkPrompt } from '../tools/lib.mjs';
const A = (answer, tier = 'mid', aliases = []) => ({ answer, tier, aliases });

test('the day changes at midnight in New York, in winter and in summer', () => {
  assert.equal(etDate(Date.parse('2026-12-17T04:59:59Z')), '2026-12-16');
  assert.equal(etDate(Date.parse('2026-12-17T05:00:00Z')), '2026-12-17');
  assert.equal(etDate(Date.parse('2027-06-01T03:59:59Z')), '2027-05-31');
  assert.equal(etDate(Date.parse('2027-06-01T04:00:00Z')), '2027-06-01');
});
test('the March 14, 2027 clock change gives a 23-hour day and skips no gel', () => {
  assert.equal(new Date(resetAt('2027-03-13')).toISOString(), '2027-03-14T05:00:00.000Z');
  assert.equal(new Date(resetAt('2027-03-14')).toISOString(), '2027-03-15T04:00:00.000Z');
  const c = { start: '2026-12-16', days: 182 };
  const n = ['2027-03-13', '2027-03-14', '2027-03-15'].map(d => dayFor(d, c).dayNumber);
  assert.deepEqual(n, [n[0], n[0] + 1, n[0] + 2]);
});
test('days map to files, never run out, and never go below day 1', () => {
  const c = { start: '2026-12-16', days: 182 };
  assert.deepEqual(dayFor('2026-12-16', c), { dayNumber: 1, file: '001' });
  assert.deepEqual(dayFor('2027-06-15', c), { dayNumber: 182, file: '182' });
  assert.deepEqual(dayFor('2027-06-16', c), { dayNumber: 183, file: '001' });
  assert.deepEqual(dayFor('2026-12-01', c), { dayNumber: 1, file: '001' });
});
test('matching ignores case, accents, punctuation, articles and Greek letters', () => {
  assert.equal(normalize('The β-Lactamase'), 'betalactamase');
  assert.equal(normalize('Schrödinger & Co.'), 'schrodingerandco');
  assert.equal(matchAnswer('beta lactamase', [A('β-Lactamase')]).correction, false);
  assert.equal(matchAnswer('trp', [A('Tryptophan', 'high', ['Trp', 'W'])]).answer, 'Tryptophan');
  assert.equal(matchAnswer('w', [A('Tryptophan', 'high', ['Trp', 'W'])]).answer, 'Tryptophan');
  assert.equal(matchAnswer('', [A('X1')]), null);
});
test('typos are corrected only in longer words and only when one answer is closest', () => {
  assert.equal(matchAnswer('tryptophen', [A('Tryptophan')]).correction, true);
  assert.equal(matchAnswer('argon', [A('Arson')]), null);
  assert.equal(matchAnswer('imatinab', [A('Imatinib')]).answer, 'Imatinib');
  assert.equal(matchAnswer('cas13', [A('Cas12')]), null);
  assert.equal(matchAnswer('interleukin 7', [A('Interleukin 6')]), null, 'numbers are never typos');
  assert.equal(matchAnswer('butanal', [A('Butanol'), A('Butanil')]), null, 'ties are refused');
});
test('real look-alikes are never turned into an accepted answer', () => {
  const pairs = [['methanol', 'Ethanol'], ['nitrite', 'Nitrate'], ['cytidine', 'Cytosine'], ['histamine', 'Histidine'], ['tyramine', 'Tyrosine'], ['pyridine', 'Pyrimidine'], ['lactase', 'Lactose'], ['vinblastine', 'Vincristine']];
  for (const [typed, accepted] of pairs) {
    const p = { answers: [A(accepted)] };
    assert.equal(matchAnswer(typed, p.answers, nearTerms(p, [typed, accepted].map(normalize))), null, `${typed} -> ${accepted}`);
  }
});
test('day files survive encoding, including non-ASCII text', () => {
  const day = { prompts: [{ text: 'Name a β-lactam', answers: [A('Penicillin')] }] };
  const file = encodeDay(day); assert.deepEqual(decodeDay(file), day); assert.ok(!JSON.stringify(file).includes('Penicillin'));
});
test('score bands cover 0 to 700 with no gaps, and a perfect gel is 700', () => {
  assert.equal(TIERS.off.score * 7, 700);
  for (let s = 0; s <= 700; s++) assert.equal(BANDS.filter(b => s >= b.min && s <= b.max).length, 1, String(s));
  assert.equal(bandFor(700).tier, 'off'); assert.equal(bandFor(0).tier, 'well');
});
test('share text has the score, one mark per lane and no answers', () => {
  const t = shareText(12, [{ tier: 'off', score: 100, answer: 'Secret' }, { tier: null, score: 0 }]);
  assert.match(t, /gel #12/); assert.match(t, /100\/700/); assert.ok(t.includes('🟪⬛')); assert.ok(t.endsWith(SITE_URL)); assert.ok(!t.includes('Secret'));
});
test('the bank checker catches collisions, missing tiers and short lists', () => {
  const p = { id: 't-01', text: 'Name a thing', difficulty: 'easy', family: 'x', note: 'A note that is long enough to pass.', sources: ['a textbook'], answers: [A('One', 'well', ['uno']), A('Two', 'high', ['uno'])] };
  const { errors } = checkPrompt(p, true); assert.ok(errors.some(e => e.includes('points to both'))); assert.ok(errors.some(e => e.includes('need 8'))); assert.ok(errors.some(e => e.includes('tier "off"')));
});
test('an approved prompt has exactly one answer worth 100', () => {
  const tiers = ['well', 'high', 'mid', 'low', 'low', 'low', 'low', 'off', 'off'], p = { id: 't-01', text: 'Name a thing', difficulty: 'easy', family: 'x', note: 'A note that is long enough to pass.', sources: ['a textbook'], answers: tiers.map((t, i) => A('Answer' + i, t)) };
  assert.equal(checkPrompt(p).errors.length, 0); assert.ok(checkPrompt(p, true).errors.some(e => e.includes('exactly one'))); p.answers.pop(); assert.equal(checkPrompt(p, true).errors.length, 0);
});
test('plurals, filler words, word order and extra detail still match', () => {
  const list = [A('Laundry detergent', 'well'), A('Dog', 'mid'), A('Methanol', 'mid'), A('Glass', 'mid'), A('Queensboro Bridge', 'mid', ['59th Street Bridge'])];
  const hit = (t, near) => { const m = matchAnswer(t, list, near); return m && [m.answer, m.correction]; };
  assert.deepEqual(hit('laundry detergents'), ['Laundry detergent', false]); assert.deepEqual(hit('my dogs'), ['Dog', false]);
  assert.deepEqual(hit('Tide laundry detergent'), ['Laundry detergent', true]); assert.deepEqual(hit('bridge, queensboro'), ['Queensboro Bridge', true]);
  assert.equal(hit('non methanol'), null); assert.equal(hit('methanol dehydrogenase'), null); assert.equal(hit('ethanols', ['ethanols']), null); assert.equal(hit('zebra'), null);
});
