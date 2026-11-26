export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  _tone(freq, endFreq, duration, type = "square", gainPeak = 0.08, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _noise(duration, gainPeak = 0.1) {
    if (this.muted || !this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  shoot(weapon = "RIFLE") {
    this.unlock();
    if (weapon === "SPREAD") {
      this._tone(680, 170, 0.09, "square", 0.07);
      this._noise(0.05, 0.06);
    } else if (weapon === "LASER") {
      this._tone(1320, 260, 0.11, "sawtooth", 0.06);
    } else if (weapon === "MACHINE") {
      this._tone(520, 140, 0.06, "square", 0.07);
    } else {
      this._tone(780, 210, 0.06, "square", 0.065);
    }
  }

  jump() {
    this.unlock();
    this._tone(190, 520, 0.12, "square", 0.065);
  }

  powerup() {
    this.unlock();
    this._tone(523.25, 523.25, 0.07, "square", 0.08, 0);
    this._tone(659.25, 659.25, 0.07, "square", 0.08, 0.07);
    this._tone(783.99, 783.99, 0.07, "square", 0.08, 0.14);
    this._tone(1046.5, 1046.5, 0.14, "square", 0.08, 0.21);
  }

  konami() {
    this.unlock();
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this._tone(n, n, 0.09, "square", 0.09, idx * 0.08);
    });
  }

  hit() {
    this.unlock();
    this._tone(160, 75, 0.05, "square", 0.06);
  }

  explosion() {
    this.unlock();
    this._noise(0.28, 0.14);
    this._tone(120, 35, 0.25, "sawtooth", 0.09);
  }

  playerDeath() {
    this.unlock();
    this.stopBgm();
    this._noise(0.35, 0.15);
    this._tone(330, 80, 0.4, "sawtooth", 0.1);
  }

  startBgm() {
    if (this.bgmTimer) return;
    const bassLine = [
      110, 110, 146.83, 110, 164.81, 146.83, 130.81, 110,
      98, 98, 130.81, 98, 146.83, 130.81, 110, 98
    ];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const freq = bassLine[this.bgmStep % bassLine.length];
      this._tone(freq, freq, 0.11, "triangle", 0.07);
      this.bgmStep++;
    }, 150);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
  }
        
