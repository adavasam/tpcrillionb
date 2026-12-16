// The gel: one ladder lane and seven sample lanes on a UV transilluminator.
// Drawn small on a canvas and scaled up without smoothing, so every band is chunky.
import { TIERS, TIER_ORDER } from './rules.mjs';
export const RUN_MS = { well: 1900, high: 2500, mid: 3000, low: 3600, off: 4400, miss: 900 };
export const easeRun = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
export const easeOut = t => 1 - (1 - t) ** 3;
// How far down the gel each band ends, as a fraction of the running distance.
export const TRAVEL = { well: .015, high: .24, mid: .48, low: .73, off: 1 };
const LADDER = [.05, .12, .19, .27, .36, .44, .53, .63, .74, .86];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const noise = n => { const v = Math.sin(n * 91.7 + 17.3) * 24634.634; return v - Math.floor(v); };

export class Gel {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.phase = 'intro'; this.results = []; this.active = -1; this.running = null; this.sparks = []; this.flash = 0; this.time = 0; this.last = 0; this.typed = 0;
    new ResizeObserver(() => this.resize()).observe(canvas); this.resize();
    requestAnimationFrame(t => this.tick(t));
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.px = w < 520 ? 2 : 3; this.w = Math.ceil(w / this.px); this.h = Math.ceil(h / this.px);
    this.canvas.width = this.w; this.canvas.height = this.h; this.ctx.imageSmoothingEnabled = false; this.draw();
  }
  box() {
    const padX = Math.round(this.w * .05), small = this.h * this.px < 90, top = small ? Math.ceil(23 / this.px) : Math.max(Math.round(this.h * .1), Math.ceil(34 / this.px)), bottom = this.h - (small ? 5 : Math.max(6, Math.round(this.h * .07)));
    const left = padX, width = this.w - padX * 2, lane = width / 8, wellH = Math.max(3, Math.round(this.h * .022));
    return { left, width, top, bottom, lane, wellH, start: top + wellH + 2, run: bottom - top - wellH - 8 };
  }
  laneX(i) { const b = this.box(); return b.left + b.lane * (i + 1) + b.lane / 2; }
  /** CSS-pixel height of a tier line inside the canvas, for the HTML labels. */
  tierTop(tier) { const b = this.box(); return (b.start + b.run * Math.min(.965, TRAVEL[tier])) * this.px; }
  setPhase(phase) { this.phase = phase; if (phase !== 'running') this.running = null; }
  setResults(results) { this.results = results.map(r => ({ round: r.round, tier: r.tier })); }
  setActive(round) { this.active = round; this.typed = 0; }
  runBand(round, tier, progress) { this.running = { round, tier, progress }; }
  type() { this.typed = 1; if (!this.reduced) this.spark(this.laneX(this.active), this.box().top, '#ffcf9a', 2, 14); }
  spark(x, y, color, n = 16, speed = 46) {
    if (this.reduced) return;
    for (let i = 0; i < n; i++) this.sparks.push({ x, y, vx: (Math.random() - .5) * speed, vy: (Math.random() - .7) * speed, life: 1, color });
  }
  land(round, tier) {
    if (!tier) return;
    const b = this.box(), n = { well: 4, high: 8, mid: 14, low: 22, off: 44 }[tier];
    this.spark(this.laneX(round), b.start + b.run * Math.min(.97, TRAVEL[tier]), TIERS[tier].color, n, tier === 'off' ? 90 : 50);
    if (tier === 'low' || tier === 'off') this.flash = 1;
  }
  tick(now) {
    const dt = Math.min(.05, (now - this.last) / 1000 || .016); this.last = now;
    if (!document.hidden) {
      this.time += this.reduced ? 0 : dt; this.flash = Math.max(0, this.flash - dt * 1.6); this.typed = Math.max(0, this.typed - dt * 4);
      for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; s.life -= dt * 1.1; }
      this.sparks = this.sparks.filter(s => s.life > 0); this.draw();
    }
    requestAnimationFrame(t => this.tick(t));
  }
  band(x, y, width, color, strength = 1, smear = 0) {
    const c = this.ctx, w = Math.max(3, Math.round(width)), h = Math.max(2, Math.round(this.h * .012)), l = Math.round(x - w / 2), top = Math.round(y);
    if (smear) for (let i = 1; i < smear; i++) { c.globalAlpha = strength * .2 * (1 - i / smear); c.fillStyle = color; c.fillRect(l + 1, top - i, w - 2, 1); }
    c.globalAlpha = strength * .22; c.fillStyle = color; c.fillRect(l - 2, top - 2, w + 4, h + 4);
    c.globalAlpha = strength; c.fillRect(l, top, w, h);
    c.globalAlpha = strength * .85; c.fillStyle = '#fff1dc'; c.fillRect(l + 1, top + Math.floor(h / 2) - (h > 2 ? 1 : 0), w - 2, Math.max(1, h - 2)); c.globalAlpha = 1;
  }
  draw() {
    const c = this.ctx, b = this.box(), t = this.time, flicker = this.reduced ? 0 : Math.sin(t * 2.1) * .03 + (noise(Math.floor(t * 9)) > .97 ? -.07 : 0);
    c.globalAlpha = 1; c.fillStyle = '#0d0818'; c.fillRect(0, 0, this.w, this.h);
    // UV tubes glowing under the glass.
    for (let i = 0; i < 4; i++) { const x = this.w * (.14 + i * .24), w = this.w * .12; c.globalAlpha = .34 + flicker + this.flash * .25; c.fillStyle = '#3b1b7a'; c.fillRect(x - w, 0, w * 2, this.h); c.globalAlpha = .4 + flicker + this.flash * .3; c.fillStyle = '#5a2bb5'; c.fillRect(x - w * .35, 0, w * .7, this.h); }
    // Gel slab.
    c.globalAlpha = .8; c.fillStyle = '#1c1036'; c.fillRect(b.left - 3, b.top - 5, b.width + 6, b.bottom - b.top + 8);
    c.globalAlpha = .5; c.fillStyle = '#8a62d8'; c.fillRect(b.left - 3, b.top - 5, b.width + 6, 1); c.fillRect(b.left - 3, b.top - 5, 1, b.bottom - b.top + 8);
    c.globalAlpha = .07; c.fillStyle = '#cdb6ff'; for (let i = 0; i < this.w * this.h / 260; i++) c.fillRect(Math.floor(noise(i) * b.width + b.left), Math.floor(noise(i + 999) * (b.bottom - b.top) + b.top), 1, 1);
    // Electrode wires.
    c.globalAlpha = 1; c.fillStyle = '#16131c'; c.fillRect(b.left - 3, b.top - 9, b.width + 6, 1); c.fillStyle = '#d8443a'; c.fillRect(b.left - 3, b.bottom + 4, b.width + 6, 1);
    if (this.phase === 'running') for (let i = 0; i < 16; i++) { const p = (t * 1.6 + noise(i + 5)) % 1; c.globalAlpha = .5 * (1 - p); c.fillStyle = '#d9c8ff'; c.fillRect(Math.round(b.left + noise(i + 40) * b.width), Math.round(b.bottom + 3 - p * 5), 1, 1); }
    // Tier guide lines while a band is moving.
    if (this.phase === 'running' || this.phase === 'landed') for (const tier of TIER_ORDER) { const y = Math.round(b.start + b.run * Math.min(.965, TRAVEL[tier])); c.globalAlpha = .28; c.fillStyle = TIERS[tier].color; for (let x = b.left; x < b.left + b.width; x += 6) c.fillRect(Math.round(x), y, 3, 1); }
    const laneW = b.lane * .62;
    for (let i = -1; i < 7; i++) {
      const x = this.laneX(i), current = i === this.active && ['preview', 'answering', 'running', 'landed'].includes(this.phase);
      if (current) { c.globalAlpha = .1 + (this.reduced ? 0 : Math.sin(t * 4) * .03); c.fillStyle = '#ffb27a'; c.fillRect(Math.round(x - b.lane / 2 + 1), b.top, Math.round(b.lane - 2), b.bottom - b.top); }
      c.globalAlpha = 1; c.fillStyle = '#07040d'; c.fillRect(Math.round(x - laneW / 2), b.top, Math.round(laneW), b.wellH);
      c.globalAlpha = .6; c.fillStyle = '#9a77e0'; c.fillRect(Math.round(x - laneW / 2), b.top + b.wellH, Math.round(laneW), 1);
      if (current && ['preview', 'answering'].includes(this.phase)) { c.globalAlpha = .55 + this.typed * .45; c.fillStyle = '#3aa0ff'; const fill = Math.max(1, b.wellH - 1 - (this.reduced ? 0 : Math.round((Math.sin(t * 5) + 1) / 2))); c.fillRect(Math.round(x - laneW / 2) + 1, b.top + b.wellH - fill, Math.round(laneW) - 2, fill); }
    }
    // Ladder.
    LADDER.forEach((p, i) => this.band(this.laneX(-1), b.start + b.run * p, laneW * .8, '#ff8a3d', i === 3 || i === 7 ? .9 : .5));
    // On the start page a made-up gel keeps running in the background.
    if (this.phase === 'intro') for (let i = 0; i < 7; i++) { const p = this.reduced ? .2 + noise(i + 3) * .7 : (t * (.035 + noise(i + 60) * .05) + noise(i + 3)) % 1; this.band(this.laneX(i), b.start + b.run * p, laneW * .9, '#ff7a2f', .75 * Math.min(1, p * 8, (1 - p) * 8), 8); }
    for (const r of this.results) {
      if (this.running?.round === r.round) continue;
      const x = this.laneX(r.round); if (!r.tier) { c.globalAlpha = .5; c.fillStyle = '#6b5a8c'; for (let k = -2; k <= 2; k++) { c.fillRect(Math.round(x) + k, Math.round(b.start + b.run * .5) + k, 1, 1); c.fillRect(Math.round(x) + k, Math.round(b.start + b.run * .5) - k, 1, 1); } continue; }
      const y = b.start + b.run * TRAVEL[r.tier]; this.band(x, y, laneW, TIERS[r.tier].color, 1, r.tier === 'well' ? 0 : 10);
      if (r.tier === 'off') { c.globalAlpha = .7; c.fillStyle = TIERS.off.color; for (let k = 0; k < 3; k++) { const p = this.reduced ? .5 : (t * .7 + k / 3) % 1; c.globalAlpha = .7 * (1 - p); c.fillRect(Math.round(x - 3 + k * 3), Math.round(y + 3 + p * this.h * .06), 1, 2); } }
    }
    if (this.running?.tier) { const r = this.running, e = easeRun(clamp(r.progress, 0, 1)), y = b.start + b.run * TRAVEL[r.tier] * e, wobble = r.tier === 'well' && !this.reduced ? Math.sin(r.progress * 40) * 2 * (1 - r.progress) : 0; this.band(this.laneX(r.round) + wobble, y, laneW, TIERS[r.tier].color, 1, Math.round(6 + 26 * Math.sin(Math.PI * r.progress))); }
    for (const s of this.sparks) { c.globalAlpha = clamp(s.life, 0, 1); c.fillStyle = s.color; c.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); }
    c.globalAlpha = 1;
  }
}
