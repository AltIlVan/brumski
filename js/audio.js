// Procedural Web Audio API synthesizer (no external MP3 files needed)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.unlocked = true;
    } catch {
      // Ignore audio errors on restricted browsers
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type = 'square', gainVal = 0.08, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  notif() {
    this.unlock();
    this._tone(880, 0.09, 'sine', 0.1, 0);
    this._tone(1174, 0.14, 'sine', 0.1, 0.08);
  }

  tap() {
    this.unlock();
    this._tone(520, 0.04, 'triangle', 0.06, 0);
  }

  jump() {
    this._tone(240, 0.13, 'square', 0.06, 0, 520);
  }

  coin() {
    this._tone(988, 0.07, 'square', 0.06, 0);
    this._tone(1319, 0.14, 'square', 0.06, 0.06);
  }

  clue() {
    this._tone(523, 0.08, 'triangle', 0.08, 0);
    this._tone(659, 0.08, 'triangle', 0.08, 0.08);
    this._tone(784, 0.16, 'triangle', 0.08, 0.16);
  }

  respawn() {
    this._tone(220, 0.18, 'sawtooth', 0.05, 0, 95);
  }

  wrong() {
    this._tone(180, 0.14, 'sawtooth', 0.07, 0);
    this._tone(140, 0.18, 'sawtooth', 0.07, 0.12);
  }

  switchOk() {
    this._tone(440, 0.08, 'square', 0.06, 0);
    this._tone(660, 0.14, 'square', 0.06, 0.08);
  }

  lightClick() {
    this._tone(1100, 0.03, 'square', 0.12, 0, 260);
    this._tone(180, 0.06, 'triangle', 0.12, 0.02, 80);
  }

  shutter() {
    this._tone(1600, 0.035, 'square', 0.09, 0, 400);
    this._tone(900, 0.05, 'triangle', 0.07, 0.04, 220);
  }

  bootChime() {
    this._tone(523, 0.11, 'square', 0.08, 0);
    this._tone(1046, 0.24, 'square', 0.07, 0.1);
  }

  blip(speaker = 'bram') {
    const map = {
      bram: 230,
      tika: 520,
      farell: 290,
      farell_makeup: 360,
      naqi: 610,
    };
    const base = map[speaker] || 280;
    const jitter = (Math.random() - 0.5) * 40;
    this._tone(base + jitter, 0.045, 'square', 0.035, 0);
  }

  birthdayFanfare() {
    // Simple cheerful 8-bit melody
    const notes = [
      [523, 0.12], [523, 0.12], [587, 0.22], [523, 0.22],
      [698, 0.22], [659, 0.36],
      [523, 0.12], [523, 0.12], [587, 0.22], [523, 0.22],
      [784, 0.22], [698, 0.42],
    ];
    let t = 0;
    for (const [f, d] of notes) {
      this._tone(f, d * 0.9, 'square', 0.065, t);
      this._tone(f / 2, d * 0.9, 'triangle', 0.04, t);
      t += d;
    }
  }
}

export const sfx = new SoundEngine();
