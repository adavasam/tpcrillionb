// Audio engine from OpenKrillion (MIT, see LICENSE). All cues below are new: a power
// supply, a pipette, a bench timer and a small bell-like scale for the five bands.
const bell = (notes, gap = .09, volume = .13) => notes.flatMap((from, i) => [
  { from, duration: .55, volume, delay: i * gap },
  { from: from * 2.76, duration: .18, volume: volume * .3, delay: i * gap },
]);
export const SOUND_CUES = {
  begin: [{ noise: true, duration: .03, lowpass: 5000, volume: .22 }, { from: 98, to: 196, duration: .45, volume: .12, type: 'sawtooth', lowpass: 500, delay: .05 }, { from: 1318, duration: .12, volume: .1, delay: .42 }],
  submit: [{ noise: true, duration: .025, lowpass: 4200, volume: .2 }, { from: 420, to: 240, duration: .09, volume: .16, delay: .03 }, { noise: true, duration: .03, lowpass: 3000, volume: .14, delay: .14 }],
  reject: [{ from: 196, duration: .11, volume: .13, type: 'square', lowpass: 900 }, { from: 165, duration: .18, volume: .13, type: 'square', lowpass: 900, delay: .14 }],
  run: [{ from: 60, duration: 2.6, attack: .3, volume: .16, type: 'sawtooth', lowpass: 260 }, { from: 120, duration: 2.6, attack: .3, volume: .05, type: 'square', lowpass: 420 }],
  pass: [{ from: 1046, duration: .05, volume: .09, type: 'square', lowpass: 2600 }],
  well: [{ from: 147, to: 131, duration: .3, volume: .24 }, { noise: true, duration: .08, lowpass: 400, volume: .14 }],
  high: bell([392, 440]),
  mid: bell([440, 554, 659]),
  low: bell([554, 659, 831, 988]),
  off: [...bell([659, 831, 988, 1319, 1661], .08, .12), { noise: true, duration: 1.1, lowpass: 6000, highpass: 3200, volume: .035, delay: .35 }],
  miss: [{ from: 180, to: 90, duration: .5, volume: .16, type: 'triangle' }, { noise: true, duration: .03, lowpass: 2000, volume: .14, delay: .48 }],
  tick: [{ from: 2093, duration: .05, volume: .09, type: 'square', lowpass: 3600 }, { from: 2093, duration: .05, volume: .09, type: 'square', lowpass: 3600, delay: .1 }],
  finish: [{ noise: true, duration: .03, lowpass: 5000, volume: .2 }, { from: 196, to: 82, duration: .6, volume: .1, type: 'sawtooth', lowpass: 420 }, ...bell([440, 659, 880], .14, .1)],
};
export class Sound {
  constructor() { this.muted = false; this.ac = null; this.master = null; }
  async init() {
    try {
      if (!this.visibilityBound) {
        this.visibilityBound = true;
        document.addEventListener('visibilitychange', () => {
          if (!this.ac) return;
          if (document.hidden && this.ac.state === 'running') this.ac.suspend().catch(() => {});
          else if (!document.hidden && !this.muted && this.ac.state === 'suspended') this.ac.resume().catch(() => {});
        });
      }
      if (!this.ac || this.ac.state === 'closed') {
        this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ac.createGain(); this.master.gain.value = this.muted ? 0 : .75;
        this.master.connect(this.ac.destination);
      }
      if (this.ac.state === 'suspended') await this.ac.resume();
    } catch { /* The game remains playable when audio is unavailable. */ }
  }
  mute(value) { this.muted = value; if (this.master) this.master.gain.setTargetAtTime(value ? 0 : .75, this.ac.currentTime, .02); }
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
    if (document.hidden) return;
    if (this.ac?.state === 'suspended' && !this.muted) {
      const started = performance.now();
      this.ac.resume().then(() => { if (performance.now() - started < 250 && this.ac.state === 'running') this.event(name); }).catch(() => {});
      return;
    }
    for (const cue of SOUND_CUES[name] || []) this.play(cue);
  }
}
