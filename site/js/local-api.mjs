// The browser-side replacement for OpenKrillion's server (src/worker.mjs, MIT).
// A run lives in memory only, so refreshing the page starts the day again.
import { TIERS, ROUND_MS, PREVIEW_MS, ROUNDS, etDate, resetAt, dayFor, matchAnswer } from './rules.mjs';

export function createApi({ config, loadDay, now = Date.now }) {
  let run = null;
  const puzzles = new Map();
  async function puzzleFor(date) {
    const { dayNumber, file } = dayFor(date, config);
    if (!puzzles.has(file)) puzzles.set(file, await loadDay(file));
    return { date, dayNumber, prompts: puzzles.get(file).prompts };
  }
  const summary = p => ({ date: p.date, dayNumber: p.dayNumber, resetsAt: resetAt(p.date), prompts: p.prompts.map(({ id, text }) => ({ id, text })) });
  const state = () => ({
    ...summary(run.puzzle), round: run.round, roundStart: run.roundStart, pausedAt: run.pausedAt, serverNow: now(),
    completed: run.completed, results: run.results.map(r => ({ ...r })), score: run.results.reduce((s, r) => s + r.score, 0),
  });
  const need = () => { if (!run) throw new Error('Load the gel first.'); };
  const routes = {
    async today() { return summary(await puzzleFor(etDate(now()))); },
    async start() {
      const date = etDate(now());
      if (!run || run.puzzle.date !== date) {
        const puzzle = await puzzleFor(date);
        run = { puzzle, round: 0, roundStart: now() + PREVIEW_MS, pausedAt: null, completed: false, results: [], rejected: puzzle.prompts.map(() => []) };
      }
      return state();
    },
    async pause({ paused }) {
      need();
      if (paused && !run.completed && run.roundStart !== null && run.pausedAt === null) run.pausedAt = now();
      else if (!paused && run.pausedAt !== null) { run.roundStart += now() - run.pausedAt; run.pausedAt = null; }
      return state();
    },
    async next() {
      need();
      if (!run.completed && run.roundStart === null) run.roundStart = now() + PREVIEW_MS;
      return state();
    },
    async answer({ round, answer = '', timeout = false, confirm = false, previewCorrection = true }) {
      need();
      if (run.completed || run.roundStart === null || round !== run.round) return { alreadyScored: true, state: state() };
      if (run.pausedAt !== null) throw new Error('Close the menu to keep going.');
      if (now() < run.roundStart) throw new Error('The wells are not open yet.');
      const prompt = run.puzzle.prompts[run.round], raw = String(answer).trim().slice(0, 128);
      const late = timeout || now() > run.roundStart + ROUND_MS;
      const match = raw ? matchAnswer(raw, prompt.answers, prompt.near) : null;
      if (raw && !match && !run.rejected[run.round].includes(raw)) run.rejected[run.round].push(raw);
      if (raw && !match && !late) return { rejected: true, message: `“${raw}” didn’t stain. Try another.` };
      if (match?.correction && !confirm && !late && previewCorrection) return { correction: match.answer, original: raw };
      const result = { round: run.round, rawAnswer: raw || null, answer: match?.answer || null, tier: match?.tier || null, score: match ? TIERS[match.tier].score : 0, note: prompt.note || null };
      run.results.push(result); run.round += 1; run.roundStart = null; run.completed = run.round === ROUNDS;
      return { result: { ...result }, state: state() };
    },
    async review() {
      need();
      if (!run.completed) throw new Error('Finish the gel before opening the answer sheet.');
      return {
        prompts: run.puzzle.prompts.map((p, i) => ({
          id: p.id, text: p.text, note: p.note || null, rejected: [...run.rejected[i]],
          answers: p.answers.map(a => ({ answer: a.answer, tier: a.tier, score: TIERS[a.tier].score })).sort((a, b) => b.score - a.score || a.answer.localeCompare(b.answer)),
        })),
      };
    },
  };
  return async (path, data = {}) => {
    if (!Object.hasOwn(routes, path)) throw new Error('Unknown request: ' + path);
    return routes[path](data);
  };
}
