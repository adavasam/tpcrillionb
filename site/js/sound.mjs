// Audio engine from OpenKrillion (MIT, see LICENSE). All cues below are new: a power
// supply, a pipette, a bench timer and a small bell-like scale for the five bands.
const bell = (notes, gap = .09, volume = .13) => notes.flatMap((from, i) => [
  { from, duration: .55, volume, delay: i * gap },
  { from: from * 2.76, duration: .18, volume: volume * .3, delay: i * gap },
]);
// Phone speakers cannot play anything much below 300 Hz, so every low cue also has a higher layer.
const LOUDNESS = 1.7;
export const SOUND_CUES = {
  begin: [{ noise: true, duration: .03, lowpass: 5000, volume: .22 }, { from: 98, to: 196, duration: .45, volume: .12, type: 'sawtooth', lowpass: 500, delay: .05 }, { from: 392, to: 784, duration: .4, volume: .07, type: 'triangle', delay: .05 }, { from: 1318, duration: .12, volume: .1, delay: .42 }],
  submit: [{ noise: true, duration: .025, lowpass: 4200, volume: .2 }, { from: 420, to: 240, duration: .09, volume: .16, delay: .03 }, { noise: true, duration: .03, lowpass: 3000, volume: .14, delay: .14 }],
  reject: [{ from: 196, duration: .11, volume: .13, type: 'square', lowpass: 900 }, { from: 165, duration: .18, volume: .13, type: 'square', lowpass: 1600, delay: .14 }],
  run: [{ from: 60, duration: 2.6, attack: .3, volume: .16, type: 'sawtooth', lowpass: 260 }, { from: 120, duration: 2.6, attack: .3, volume: .05, type: 'square', lowpass: 420 }, { from: 360, to: 480, duration: 2.4, attack: .3, volume: .035, type: 'triangle' }],
  pass: [{ from: 1046, duration: .05, volume: .09, type: 'square', lowpass: 2600 }],
  well: [{ from: 147, to: 131, duration: .3, volume: .24 }, { from: 440, to: 330, duration: .28, volume: .12, type: 'triangle' }, { noise: true, duration: .08, lowpass: 400, volume: .14 }],
  high: bell([392, 440]),
  mid: bell([440, 554, 659]),
  low: bell([554, 659, 831, 988]),
  off: [...bell([659, 831, 988, 1319, 1661], .08, .12), { noise: true, duration: 1.1, lowpass: 6000, highpass: 3200, volume: .035, delay: .35 }],
  miss: [{ from: 180, to: 90, duration: .5, volume: .16, type: 'triangle' }, { from: 540, to: 300, duration: .5, volume: .1, type: 'triangle' }, { noise: true, duration: .03, lowpass: 2000, volume: .14, delay: .48 }],
  tick: [{ from: 2093, duration: .05, volume: .09, type: 'square', lowpass: 3600 }, { from: 2093, duration: .05, volume: .09, type: 'square', lowpass: 3600, delay: .1 }],
  finish: [{ noise: true, duration: .03, lowpass: 5000, volume: .2 }, { from: 196, to: 82, duration: .6, volume: .1, type: 'sawtooth', lowpass: 420 }, ...bell([440, 659, 880], .14, .1)],
};
export class Sound {
  constructor() { this.muted = false; this.ac = null; this.master = null; }
  // Phones only start audio inside a tap, can pause it at any time (calls, tab switches), and may never settle the
  // promise from resume(). So nothing here waits for audio, and every tap gets a chance to wake it.
  init() {
    try {
      if (!this.bound) {
        this.bound = true;
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.ac?.suspend().catch(() => {}); else this.wake(); });
        for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, () => this.wake(), { capture: true, passive: true });
      }
      if (!this.ac || this.ac.state === 'closed') {
        this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ac.createGain(); this.master.gain.value = this.muted ? 0 : LOUDNESS;
        const limit = this.ac.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 8;
        this.master.connect(limit); limit.connect(this.ac.destination);
      }
      this.wake();
    } catch { /* The game remains playable when audio is unavailable. */ }
  }
  wake() {
    // Without this, an iPhone with its ring switch on silent plays nothing even when the game's sound is on.
    try { if (navigator.audioSession) navigator.audioSession.type = this.muted ? 'auto' : 'playback'; } catch { /* older browsers */ }
    if (this.ac && !this.muted && !document.hidden && this.ac.state !== 'running') this.ac.resume().catch(() => {});
  }
  mute(value) { this.muted = value; if (this.master) this.master.gain.setTargetAtTime(value ? 0 : LOUDNESS, this.ac.currentTime, .02); if (this.bound) this.wake(); }
  play(cue) {
    if (!this.ac || this.muted || this.ac.state !== 'running') return;
    const { duration = .2, volume = .15, delay = 0, attack = cue.noise ? .003 : .005 } = cue;
    const t = this.ac.currentTime + delay, gain = this.ac.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration + attack);
    gain.connect(this.master);
    let source;
    if (cue.noise) {
      source = this.ac.createBufferSource();
      const buffer = this.ac.createBuffer(1, Math.ceil(this.ac.sampleRate * (duration + .1)), this.ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      source.buffer = buffer;
    } else {
      source = this.ac.createOscillator(); source.type = cue.type || 'sine';
      source.frequency.setValueAtTime(cue.from, t);
      if (cue.to) source.frequency.exponentialRampToValueAtTime(cue.to, t + duration);
    }
    let output = source;
    if (cue.lowpass || cue.noise) {
      const filter = this.ac.createBiquadFilter(); filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cue.lowpass || 1200, t);
      if (cue.sweep) filter.frequency.exponentialRampToValueAtTime(cue.sweep, t + duration);
      output.connect(filter); output = filter;
    }
    if (cue.highpass) { const filter = this.ac.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = cue.highpass; output.connect(filter); output = filter; }
    output.connect(gain); source.start(t); source.stop(t + duration + attack + .1);
  }
  event(name) {
    if (document.hidden || this.muted || !this.ac) return;
    if (this.ac.state !== 'running') {
      const asked = performance.now();
      this.ac.resume().then(() => { if (performance.now() - asked < 600 && this.ac.state === 'running') this.event(name); }).catch(() => {});
      return;
    }
    for (const cue of SOUND_CUES[name] || []) this.play(cue);
  }
}
