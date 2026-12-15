import test from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../site/js/local-api.mjs';
const prompts = Array.from({ length: 7 }, (_, i) => ({ id: `t-0${i + 1}`, text: `Name thing ${i}`, note: 'note', near: ['methanol'], answers: [{ answer: 'Ethanol', tier: 'well', aliases: ['EtOH'] }, { answer: 'Tryptophan', tier: 'off' }] }));
function setup(at = '2026-12-16T17:00:00Z') {
  const clock = { t: Date.parse(at) }, loads = [];
  return { clock, loads, api: createApi({ config: { start: '2026-12-16', days: 182 }, now: () => clock.t, loadDay: async f => { loads.push(f); return { prompts }; } }) };
}
test('a full game scores seven lanes and then opens the answer sheet', async () => {
  const { api, clock } = setup(); let g = await api('start');
  await assert.rejects(api('review'), /Finish/);
  assert.ok(!JSON.stringify(g.prompts).includes('Ethanol'), 'answers stay hidden');
  for (let i = 0; i < 7; i++) {
    await assert.rejects(api('answer', { round: i, answer: 'etoh' }), /not open/); clock.t += 3100;
    const r = await api('answer', { round: i, answer: i % 2 ? 'etoh' : 'tryptophan' }); assert.equal(r.result.score, i % 2 ? 10 : 100);
    assert.equal((await api('answer', { round: i, answer: 'etoh' })).alreadyScored, true); g = r.state; if (i < 6) g = await api('next');
  }
  assert.equal(g.completed, true); assert.equal(g.score, 430); assert.equal((await api('review')).prompts.length, 7);
});
test('misses can be retried and are kept for reporting', async () => {
  const { api, clock } = setup(); await api('start'); clock.t += 4000;
  assert.equal((await api('answer', { round: 0, answer: 'methanol' })).rejected, true);
  assert.equal((await api('answer', { round: 0, answer: 'tryptophen' })).correction, 'Tryptophan');
  assert.equal((await api('answer', { round: 0, answer: 'Tryptophan', confirm: true })).result.tier, 'off');
  for (let i = 1; i < 7; i++) { await api('next'); clock.t += 4000; await api('answer', { round: i, timeout: true }); }
  assert.deepEqual((await api('review')).prompts[0].rejected, ['methanol']);
});
test('time running out scores a typed correct answer and gives 0 otherwise', async () => {
  const { api, clock } = setup(); await api('start'); clock.t += 29000;
  assert.equal((await api('answer', { round: 0, answer: 'etoh', timeout: true })).result.score, 10);
  await api('next'); clock.t += 29000; const r = (await api('answer', { round: 1, answer: 'nope', timeout: true })).result; assert.equal(r.score, 0); assert.equal(r.tier, null);
});
test('pausing stops the clock', async () => {
  const { api, clock } = setup(); const a = await api('start'); clock.t += 5000; await api('pause', { paused: true });
  await assert.rejects(api('answer', { round: 0, answer: 'etoh' }), /Close the menu/); clock.t += 60000;
  assert.equal((await api('pause', { paused: false })).roundStart, a.roundStart + 60000);
});
test('a game started before midnight finishes on its own day; the next start is the new day', async () => {
  const { api, clock, loads } = setup('2026-12-17T04:59:00Z'); const g = await api('start'); assert.equal(g.dayNumber, 1); clock.t += 120000;
  assert.equal((await api('answer', { round: 0, timeout: true })).state.dayNumber, 1); assert.equal((await api('start')).dayNumber, 2); assert.deepEqual(loads, ['001', '002']);
});
