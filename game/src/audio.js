// Synthesized WebAudio sound for Lanterndeep. No audio assets.
// Every entry point is guarded: if AudioContext is unavailable or
// blocked, the game simply stays silent.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientNodes = null;
    this.lastStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  tone({ freq = 440, end = null, type = 'sine', dur = 0.15, gain = 0.2, delay = 0 }) {
    if (!this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
      env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(env).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* silent */ }
  }

  noise({ dur = 0.12, gain = 0.15, delay = 0, low = 400, high = 2400 }) {
    if (!this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = (low + high) / 2;
      filter.Q.value = 0.8;
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(gain, t0);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(env).connect(this.master);
      src.start(t0);
    } catch { /* silent */ }
  }

  click() { this.tone({ freq: 660, end: 520, type: 'triangle', dur: 0.07, gain: 0.12 }); }
  step() {
    const now = performance.now();
    if (now - this.lastStep < 90) return;
    this.lastStep = now;
    this.noise({ dur: 0.05, gain: 0.045, low: 200, high: 900 });
  }
  bump() { this.tone({ freq: 110, end: 70, type: 'sine', dur: 0.1, gain: 0.16 }); }
  dash() { this.noise({ dur: 0.18, gain: 0.12, low: 600, high: 3200 }); }
  ember() { this.tone({ freq: 1180, end: 1560, type: 'sine', dur: 0.12, gain: 0.1 }); }
  pickup() {
    this.tone({ freq: 784, type: 'triangle', dur: 0.12, gain: 0.14 });
    this.tone({ freq: 1175, type: 'triangle', dur: 0.18, gain: 0.12, delay: 0.07 });
  }
  key() {
    this.tone({ freq: 1568, type: 'square', dur: 0.06, gain: 0.06 });
    this.tone({ freq: 2093, type: 'square', dur: 0.12, gain: 0.06, delay: 0.06 });
  }
  door() {
    this.noise({ dur: 0.5, gain: 0.16, low: 120, high: 700 });
    this.tone({ freq: 98, end: 65, type: 'sawtooth', dur: 0.45, gain: 0.07 });
  }
  locked() {
    this.tone({ freq: 220, type: 'square', dur: 0.08, gain: 0.08 });
    this.tone({ freq: 185, type: 'square', dur: 0.12, gain: 0.08, delay: 0.09 });
  }
  trap() { this.noise({ dur: 0.2, gain: 0.2, low: 900, high: 4200 }); }
  alarm() {
    for (let i = 0; i < 3; i++) {
      this.tone({ freq: 1319, type: 'triangle', dur: 0.22, gain: 0.16, delay: i * 0.24 });
    }
  }
  hurt() { this.tone({ freq: 320, end: 140, type: 'sawtooth', dur: 0.22, gain: 0.18 }); }
  alert() {
    this.tone({ freq: 880, end: 1320, type: 'triangle', dur: 0.16, gain: 0.13 });
  }
  portal() {
    [523, 659, 784, 1047].forEach((f, i) => {
      this.tone({ freq: f, type: 'sine', dur: 0.5, gain: 0.12, delay: i * 0.11 });
    });
  }
  rift() { this.tone({ freq: 1400, end: 220, type: 'sine', dur: 0.4, gain: 0.16 }); }
  sigil() {
    [659, 988, 1319].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.45, gain: 0.14, delay: i * 0.13 });
    });
  }
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.55, gain: 0.16, delay: i * 0.14 });
    });
    this.noise({ dur: 0.8, gain: 0.05, low: 2000, high: 6000, delay: 0.2 });
  }
  lose() {
    [392, 330, 262, 196].forEach((f, i) => {
      this.tone({ freq: f, type: 'sine', dur: 0.6, gain: 0.16, delay: i * 0.22 });
    });
  }
  relic() {
    [784, 988, 1175, 1568].forEach((f, i) => {
      this.tone({ freq: f, type: 'sine', dur: 0.4, gain: 0.12, delay: i * 0.09 });
    });
  }
  buy() {
    this.tone({ freq: 988, type: 'square', dur: 0.07, gain: 0.07 });
    this.tone({ freq: 1319, type: 'square', dur: 0.14, gain: 0.07, delay: 0.07 });
  }

  startAmbient(realmIndex = 0) {
    if (!this.ensure() || this.ambientNodes) return;
    try {
      const base = 55 * Math.pow(2, (realmIndex % 5) / 12);
      const gain = this.ctx.createGain();
      gain.gain.value = 0.035;
      const oscA = this.ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = base;
      const oscB = this.ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = base * 1.5;
      const gainB = this.ctx.createGain();
      gainB.gain.value = 0.4;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.015;
      lfo.connect(lfoGain).connect(gain.gain);
      oscA.connect(gain);
      oscB.connect(gainB).connect(gain);
      gain.connect(this.master);
      oscA.start(); oscB.start(); lfo.start();
      this.ambientNodes = { oscA, oscB, lfo, gain };
    } catch { /* silent */ }
  }

  stopAmbient() {
    if (!this.ambientNodes) return;
    try {
      const { oscA, oscB, lfo, gain } = this.ambientNodes;
      gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      const stopAt = this.ctx.currentTime + 0.8;
      oscA.stop(stopAt); oscB.stop(stopAt); lfo.stop(stopAt);
    } catch { /* silent */ }
    this.ambientNodes = null;
  }

  playEvent(event) {
    switch (event.type) {
      case 'step': this.step(); break;
      case 'bump': this.bump(); break;
      case 'dash': this.dash(); break;
      case 'ember': this.ember(); break;
      case 'heart': case 'hourglass': case 'shard': case 'oil': this.pickup(); break;
      case 'key': this.key(); break;
      case 'door': this.door(); break;
      case 'locked': case 'gate-sealed': this.locked(); break;
      case 'alarm': this.alarm(); break;
      case 'hurt': this.hurt(); break;
      case 'guardian-alert': this.alert(); break;
      case 'rift': this.rift(); break;
      case 'sigil': this.sigil(); break;
      case 'win': this.portal(); this.win(); break;
      case 'lose': case 'timeout': this.lose(); break;
      case 'relic': this.relic(); break;
      case 'buy': this.buy(); break;
      case 'snuff': case 'disarm': this.trap(); break;
      case 'achievement': this.relic(); break;
      case 'revive': this.sigil(); break;
      default: break;
    }
  }
}
