// Game loop adapted from OpenKrillion's public/app.mjs (MIT, see LICENSE):
// phases, round clock, typo confirmation, drop timing and score count-up.
import { TIERS, TIER_ORDER, BANDS, ROUND_MS, ROUNDS, REPO_URL, bandFor, shareText, decodeDay } from './rules.mjs';
import { createApi } from './local-api.mjs';
import { Gel, RUN_MS, easeRun, TRAVEL } from './gel.mjs';
import { Sound } from './sound.mjs';

const $ = id => document.getElementById(id);
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const fast = local && params.has('fast');
const clockShift = local && params.has('date') ? Date.parse(params.get('date') + 'T17:00:00Z') - Date.now() : 0;
const now = () => Date.now() + clockShift;
// Phones open the keyboard only for a focus that happens inside a tap, and some will not open it for a box
// that a script focused earlier. So on touch screens focus moves only in response to taps.
const touch = matchMedia('(pointer: coarse)').matches;
const openKeyboard = () => { if (touch) $('kb-proxy').focus({ preventScroll: true }); };
const focusAnswer = () => { if (!touch) $('answer').focus({ preventScroll: true }); };
const gel = new Gel($('gel')), sound = new Sound();
const getJson = async path => { const r = await fetch(path, { cache: 'no-cache' }); if (!r.ok) throw new Error('Could not load today’s gel. Check your connection and reload.'); return r.json(); };
let api = null, game = null, phase = 'intro', busy = false, autoSent = false, correction = null, lastTick = -1, total = 0, shown = 0, countUp = null, review = null, paused = false;

function setPhase(value) {
  phase = value; document.body.dataset.phase = value; gel.setPhase(value);
  $('intro').hidden = value !== 'intro'; $('prompt-card').hidden = !['preview', 'answering'].includes(value);
  $('running').hidden = value !== 'running'; $('landing').hidden = value !== 'landed'; $('results').hidden = value !== 'done';
  if (value !== 'answering') document.body.classList.remove('hurry');
  placeTierLines();
}
function placeTierLines() {
  const on = ['running', 'landed'].includes(phase); $('tier-lines').hidden = !on; if (!on) return;
  $('tier-lines').querySelectorAll('span').forEach(s => { s.style.top = gel.tierTop(s.dataset.tier) + 'px'; });
}
function setGame(value) {
  game = value; total = game.results.reduce((s, r) => s + r.score, 0); gel.setResults(game.results);
}
function labelLane(round) {
  $('lane-label').textContent = round < 0 ? `Gel #${game.dayNumber}` : `Lane ${round + 1} of ${ROUNDS}`;
  document.querySelectorAll('#lane-tags span').forEach((s, i) => s.classList.toggle('on', i === round + 1 && round >= 0));
}
function setScore(v) { shown = v; $('score').textContent = Math.round(v); }
function animateScore(from, to) {
  cancelAnimationFrame(countUp); const began = performance.now(), duration = fast ? 60 : to - from >= 100 ? 1100 : 700;
  const frame = t => { const p = Math.min(1, (t - began) / duration); setScore(from + (to - from) * (1 - (1 - p) ** 4)); if (p < 1) countUp = requestAnimationFrame(frame); else setScore(to); };
  countUp = requestAnimationFrame(frame);
}
async function begin() {
  if (busy || !api) return; busy = true; $('start-btn').disabled = true; $('boot-error').hidden = true; openKeyboard(); void sound.init();
  try { setGame(await api('start')); review = null; setScore(total); sound.event('begin'); showRound(); }
  catch (e) { $('boot-error').textContent = e.message; $('boot-error').hidden = false; }
  finally { busy = false; $('start-btn').disabled = false; }
}
function showRound() {
  setPhase('preview'); correction = null; autoSent = false; lastTick = -1; status('');
  $('prompt-number').textContent = `Lane ${game.round + 1}`; $('prompt-text').textContent = game.prompts[game.round].text;
  $('answer').value = ''; $('submit-btn').disabled = true; gel.setActive(game.round); labelLane(game.round);
  $('answer').focus({ preventScroll: true }); $('bench').scrollTop = 0; tick();
}
function status(html, kind = '') { $('answer-status').className = kind; $('answer-status').innerHTML = html; }
async function submit(timeout = false) {
  if (!game || busy || paused || phase !== 'answering') return;
  const raw = $('answer').value.trim(); if (!raw && !timeout) return;
  busy = true; $('submit-btn').disabled = true;
  try {
    const r = await api('answer', { round: game.round, answer: raw, timeout, confirm: correction === raw });
    if (r.rejected) { status(escape(r.message), 'bad'); sound.event('reject'); correction = null; $('answer').select(); $('answer-form').classList.remove('shake'); void $('answer-form').offsetWidth; $('answer-form').classList.add('shake'); }
    else if (r.correction) { correction = r.correction; $('answer').value = correction; status(`Reading “${escape(raw)}” as <b>${escape(correction)}</b>. Load again to accept, or edit it.`, 'fix'); }
    else if (r.result) { const before = total; setGame(r.state); sound.event('submit'); await run(r.result, before); }
  } catch (e) { status(escape(e.message), 'bad'); }
  finally { busy = false; if (phase === 'answering') focusAnswer(); }
}
async function run(result, before) {
  setScore(before); $('running-answer').textContent = result.answer || (result.rawAnswer ? `“${result.rawAnswer}”` : 'Nothing loaded'); setPhase('running'); gel.setActive(result.round);
  document.querySelectorAll('#tier-lines span').forEach(s => s.classList.remove('passed'));
  sound.event(result.tier ? 'run' : 'miss');
  const duration = fast ? 80 : gel.reduced ? 500 : RUN_MS[result.tier || 'miss'], began = performance.now(), goal = result.tier ? TRAVEL[result.tier] : 0, passed = new Set();
  await new Promise(resolve => { const frame = t => {
    const p = Math.min(1, (t - began) / duration); gel.runBand(result.round, result.tier, p);
    if (result.tier) for (const tier of TIER_ORDER) if (!passed.has(tier) && goal * easeRun(p) >= TRAVEL[tier] - .004) { passed.add(tier); document.querySelector(`#tier-lines [data-tier="${tier}"]`).classList.add('passed'); sound.event('pass'); }
    if (p < 1) requestAnimationFrame(frame); else resolve();
  }; requestAnimationFrame(frame); });
  land(result, before);
}
function land(result, before) {
  const tier = TIERS[result.tier]; setPhase('landed'); document.documentElement.style.setProperty('--tier', tier?.color || '#9c8bbd');
  $('land-tier').textContent = tier?.name || 'Empty lane'; $('land-answer').textContent = result.answer || '';
  $('land-points').textContent = `+${result.score}`;
  $('land-quip').textContent = tier?.blurb || (result.rawAnswer ? `“${result.rawAnswer}” wasn’t on our list when time ran out.` : 'The timer beat you to the pipette.');
  $('land-note').textContent = result.note || ''; $('next-btn').textContent = game.completed ? 'Image the gel' : 'Next lane';
  gel.land(result.round, result.tier); if (result.tier) sound.event(result.tier); animateScore(before, total); if (!touch) $('next-btn').focus({ preventScroll: true });
}
async function next() {
  if (busy) return; busy = true; if (!game.completed) openKeyboard();
  try { if (game.completed) { sound.event('finish'); await showResults(); } else { setGame(await api('next')); sound.event('begin'); showRound(); } }
  finally { busy = false; }
}
function reportLink(prompt, term) {
  const q = new URLSearchParams({ title: `Should count: ${term}`, body: `Gel #${game.dayNumber}, question ${prompt.id}\n\n> ${prompt.text}\n\nAnswer that was not accepted: ${term}\n\nWhy it should count (a source helps):\n` });
  return `${REPO_URL}/issues/new?${q}`;
}
async function showResults() {
  review = await api('review'); setPhase('done'); setScore(total); gel.setActive(-1); labelLane(-1);
  const band = bandFor(total); document.documentElement.style.setProperty('--tier', TIERS[band.tier].color);
  $('results').innerHTML = `<p class="fine">Gel #${game.dayNumber} · ${escape(game.date)}</p>
    <p class="final"><b>${total}</b><span>/700</span></p><p class="verdict">${band.name}</p><p>${band.text}</p>
    <div class="actions"><button class="primary" id="copy-btn" type="button">Copy result</button>${navigator.share ? '<button class="plain" id="share-btn" type="button">Share</button>' : ''}</div>
    <h3>Lane by lane</h3><p class="fine">Open a lane to see every accepted answer.</p>
    <ol class="lanes">${game.results.map((r, i) => `<li><details data-lane="${i}" style="--c:${TIERS[r.tier]?.color || '#6b5a8c'}"><summary><i></i><span>${escape(game.prompts[i].text)}<small>${escape(r.answer || 'Empty lane')}</small></span><b>${r.score}</b></summary><div></div></details></li>`).join('')}</ol>
    <h3>Grading the gel</h3><ul class="grades">${BANDS.map(b => `<li class="${b === band ? 'here' : ''}"><span style="color:${TIERS[b.tier].color}">${b.min}–${b.max}</span> ${b.name}</li>`).join('')}</ul>
    <p id="countdown" class="fine"></p>
    <footer class="fine">Unofficial, made for TPCB students. Not affiliated with Krillion, TPCB or its institutions. Built on <a href="https://github.com/VulcanEon/openkrillion.com-service" rel="noopener">OpenKrillion</a> code (MIT). <a href="${REPO_URL}" rel="noopener">Source</a></footer>`;
  $('bench').scrollTop = 0; tick();
}
function fillLane(details) {
  const box = details.querySelector('div'); if (box.childElementCount) return;
  const i = Number(details.dataset.lane), p = review.prompts[i], mine = game.results[i].answer;
  const groups = [...TIER_ORDER].reverse().map(t => [t, p.answers.filter(a => a.tier === t)]).filter(([, a]) => a.length);
  box.innerHTML = `${p.note ? `<p class="note">${escape(p.note)}</p>` : ''}${groups.map(([t, list]) => `<p class="group" style="color:${TIERS[t].color}">${TIERS[t].name} · ${TIERS[t].score}</p><p class="answers">${list.map(a => `<span class="${a.answer === mine ? 'mine' : ''}">${escape(a.answer)}</span>`).join('')}</p>`).join('')}${p.rejected.length ? `<p class="fine">Not accepted: ${p.rejected.map(x => `<a href="${escape(reportLink(p, x))}" target="_blank" rel="noopener">${escape(x)} (should count?)</a>`).join(', ')}</p>` : ''}`;
}
async function copyResult(button) {
  const text = shareText(game.dayNumber, game.results);
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy result'; }, 2000); }
  catch { let box = $('copy-box'); if (!box) { box = document.createElement('textarea'); box.id = 'copy-box'; box.readOnly = true; box.setAttribute('aria-label', 'Result to copy'); button.parentElement.after(box); } box.value = text; box.select(); }
}
async function pause(on) {
  if (!game || on === paused || !['preview', 'answering'].includes(phase)) return;
  setGame(await api('pause', { paused: on })); paused = on; if (!on) { tick(); focusAnswer(); }
}
function tick() {
  if (game && ['preview', 'answering'].includes(phase) && !paused) {
    const t = now();
    if (t < game.roundStart) { $('timer-number').textContent = '25'; document.documentElement.style.setProperty('--time', 1); status(`Timer starts in ${Math.ceil((game.roundStart - t) / 1000)}`); }
    else {
      if (phase === 'preview') { setPhase('answering'); status(''); if (document.activeElement !== $('answer')) focusAnswer(); }
      const left = game.roundStart + ROUND_MS - t, seconds = Math.max(0, Math.ceil(left / 1000));
      $('timer-number').textContent = String(seconds).padStart(2, '0'); document.documentElement.style.setProperty('--time', Math.max(0, left / ROUND_MS));
      document.body.classList.toggle('hurry', seconds <= 5); $('submit-btn').disabled = busy || !$('answer').value.trim();
      if (seconds > 0 && seconds <= 5 && seconds !== lastTick) { sound.event('tick'); lastTick = seconds; }
      if (left <= 0 && !autoSent && !busy) { autoSent = true; void submit(true); }
    }
  }
  const c = $('countdown');
  if (c && game) { const s = Math.max(0, Math.floor((game.resetsAt - now()) / 1000)), two = n => String(n).padStart(2, '0'); c.innerHTML = s ? `Next gel in ${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : '<a href="">The next gel is ready</a>'; }
}
function applyMute() { let m = false; try { m = localStorage.getItem('tpcrillionb:muted') === '1'; } catch { /* storage can be blocked */ } setMute(m); }
function setMute(m) { sound.mute(m); $('mute-btn').setAttribute('aria-pressed', String(m)); $('mute-btn').setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); $('mute-btn').innerHTML = `<svg viewBox="0 0 14 14" width="18" height="18" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 5h3V4h1V3h1V2h1v10H6v-1H5v-1H4V9H1z"/>${m ? '<path d="M9 5h1v1h1v1h1V6h1V5h1v1h-1v1h-1v1h1v1h1v1h-1V9h-1V8h-1v1h-1v1H9V9h1V8h1V7h-1V6H9z"/>' : '<path d="M9 5h1v4H9zm2-2h1v8h-1z"/>'}</svg>`; }

const tierLines = TIER_ORDER.map(t => `<span data-tier="${t}" style="--c:${TIERS[t].color}">${TIERS[t].name} · ${TIERS[t].score}</span>`).join('');
$('tier-lines').innerHTML = tierLines; $('help-tiers').innerHTML = TIER_ORDER.map(t => `<li><b style="color:${TIERS[t].color}">${TIERS[t].score}</b> ${TIERS[t].name}</li>`).join('');
$('start-btn').addEventListener('click', begin); $('next-btn').addEventListener('click', next);
$('answer-form').addEventListener('submit', e => { e.preventDefault(); void submit(false); });
$('answer').addEventListener('input', () => { gel.type(); if (correction !== $('answer').value) { correction = null; if (phase === 'answering') status(''); } tick(); });
$('mute-btn').addEventListener('click', async () => { await sound.init(); const m = !sound.muted; setMute(m); try { localStorage.setItem('tpcrillionb:muted', m ? '1' : '0'); } catch { /* storage can be blocked */ } });
$('help-btn').addEventListener('click', () => { $('help-dialog').showModal(); void pause(true); });
$('help-dialog').addEventListener('close', () => void pause(false));
$('help-dialog').addEventListener('click', e => { if (e.target === $('help-dialog') || e.target.closest('[data-close]')) $('help-dialog').close(); });
$('results').addEventListener('toggle', e => { if (e.target.matches('details[open]')) fillLane(e.target); }, true);
$('results').addEventListener('click', e => { if (e.target.closest('#copy-btn')) void copyResult(e.target.closest('#copy-btn')); if (e.target.closest('#share-btn')) navigator.share({ text: shareText(game.dayNumber, game.results) }).catch(() => {}); });
// Fit the game to the part of the screen that is actually visible, above any on-screen keyboard.
let fullHeight = 0, lastWidth = 0;
function viewport() {
  const v = window.visualViewport, height = v?.height || innerHeight, width = innerWidth, root = document.documentElement.style;
  const typing = ['answer', 'kb-proxy'].includes(document.activeElement?.id);
  // After a rotation the old full height is useless; if the keyboard is already up, estimate it from the screen.
  if (width !== lastWidth) { fullHeight = typing ? .75 * (width >= 600 ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height)) : 0; lastWidth = width; }
  fullHeight = Math.max(fullHeight, height);
  const kb = touch && typing && height < fullHeight * .78;
  document.body.classList.toggle('kb', kb); document.body.classList.toggle('tight', kb && height < 320);
  root.setProperty('--vh', height + 'px'); root.setProperty('--vtop', (v?.offsetTop || 0) + 'px'); placeTierLines();
}
viewport(); for (const e of ['resize', 'scroll']) window.visualViewport?.addEventListener(e, viewport); addEventListener('resize', viewport);
for (const e of ['focusin', 'focusout']) document.addEventListener(e, () => setTimeout(viewport, 60));
$('submit-btn').addEventListener('mousedown', e => e.preventDefault()); // keep the keyboard open when Load is tapped
new ResizeObserver(placeTierLines).observe($('gel'));
applyMute(); setPhase('intro'); setInterval(tick, 80);
(async () => {
  try {
    const config = await getJson('data/config.json');
    api = createApi({ config, now, loadDay: async file => decodeDay(await getJson(`data/days/${file}.json`)) });
    const today = await api('today'); $('day-line').textContent = `Gel #${today.dayNumber} · same seven prompts for everyone today`; $('beta').hidden = !config.beta;
  } catch (e) { $('boot-error').textContent = e.message; $('boot-error').hidden = false; $('start-btn').disabled = true; }
})();
if (local) window.tpcb = { state: () => ({ phase, total, shown, paused, correction, game }), gel };
