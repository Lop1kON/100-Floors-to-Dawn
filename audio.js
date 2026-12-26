const Sound = {
  ctx: null,
  muted: false,
  stepTimer: 0,
  stepIdx: 0,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    const btn = document.getElementById("btn-mute");
    if (btn) btn.innerText = this.muted ? "[ЗВУК:ВЫКЛ]" : "[ЗВУК: ВКЛ]";
    const mBtn = document.getElementById("m-sound");
    if (mBtn) mBtn.innerText = this.muted
      ? "╔══════════════════════════════╗\n║      З В У К :  В Ы К Л      ║\n╚══════════════════════════════╝"
      : "╔══════════════════════════════╗\n║       З В У К :   В К Л      ║\n╚══════════════════════════════╝";
  },

  playTone(freq, type, dur, vol = 0.08, slideTo = null, cutoff = 3200) {
    if (this.muted || !this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  },

  playNoise(dur, vol = 0.06, hipass = 800) {
    if (this.muted || !this.ctx) return;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(hipass, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  },

  sfxSwing() { this.playNoise(0.09, 0.07, 1200); this.playTone(290, "triangle", 0.09, 0.05, 85); },
  sfxHit()   { this.playTone(155, "sawtooth", 0.11, 0.09, 42, 1400); },
  sfxDash()  { this.playNoise(0.14, 0.06, 1500); this.playTone(440, "sine", 0.14, 0.05, 180); },
  sfxHurt()  { this.playTone(115, "sawtooth", 0.25, 0.14, 34, 900); },
  sfxDemon() { this.playTone(64 + Math.random() * 16, "sawtooth", 0.06, 0.05, 40, 650); },
  sfxThud()  { this.playTone(85, "sine", 0.35, 0.18, 24); this.playNoise(0.25, 0.12, 200); },
  sfxHover() { this.playTone(940, "square", 0.022, 0.02, null, 2500); },
  sfxPerk()  {
    this.playTone(440, "triangle", 0.14, 0.07);
    setTimeout(() => this.playTone(554.4, "triangle", 0.14, 0.07), 75);
    setTimeout(() => this.playTone(659.3, "triangle", 0.22, 0.08), 150);
  },

  update(dt, hasCombat, isBoss, isEnding) {
    if (this.muted || !this.ctx) return;
    const bpm = isEnding ? 76 : (isBoss ? 172 : (hasCombat ? 136 : 104));
    this.stepTimer -= dt;
    if (this.stepTimer > 0) return;

    this.stepTimer = (60 / bpm) / 4; // 16-е ноты
    const s = this.stepIdx % 32;

    if (isEnding) {
      // Светлая лирическая тема рассвета (Cmaj7 -> Am7 -> Fmaj7 -> G6)
      const pads = new Array(130.8, 110.0, 87.3, 98.0);
      const lead = new Array(
        523.3, 0, 493.9, 0, 392.0, 0, 329.6, 0,
        440.0, 0, 392.0, 0, 329.6, 0, 293.7, 0,
        349.2, 0, 329.6, 0, 261.6, 0, 293.7, 0,
        392.0, 0, 493.9, 0, 523.3, 0, 0, 0
      );
      if (s % 8 === 0) this.playTone(pads[Math.floor(s / 8)], "sine", 1.5, 0.045, null, 1200);
      if (lead[s] > 0) this.playTone(lead[s], "triangle", 0.45, 0.04, null, 2200);
        } else if (isBoss) {
      const bass = new Array(73.4, 73.4, 58.3, 58.3, 49.0, 49.0, 55.0, 55.0);
      const bNote = bass[Math.floor(s / 4)];
      const gallop = (s % 4 === 0 || s % 4 === 2 || s % 4 === 3);
      if (gallop) {
        const oct = (s % 4 === 3) ? 2 : 1;
        this.playTone(bNote * oct, "sawtooth", 0.09, 0.065, null, 1350);
      }

      const lead = new Array(
        587.3, 440.0, 349.2, 440.0, 587.3, 659.3, 698.5, 659.3,
        466.2, 349.2, 293.7, 349.2, 466.2, 587.3, 698.5, 587.3,
        392.0, 293.7, 233.1, 293.7, 392.0, 466.2, 587.3, 466.2,
        440.0, 329.6, 277.2, 329.6, 440.0, 554.4, 659.3, 880.0
      );
      this.playTone(lead[s], "square", 0.09, 0.036, null, 3100);

      if (s % 4 === 0 || s % 8 === 6) this.playTone(145, "sine", 0.1, 0.125, 26, 700);
      if (s % 8 === 4) this.playNoise(0.11, 0.075, 750);
      if (s % 2 === 1) this.playNoise(0.03, 0.028, 5200);

    } else if (hasCombat) {
      // Драйвовая боевая тема (Am -> F -> C -> G)
      const bass = new Array(55.0, 55.0, 43.7, 43.7, 65.4, 65.4, 49.0, 49.0);
      const bNote = bass[Math.floor(s / 4)];
      if (s % 2 === 0) this.playTone(bNote, "sawtooth", 0.12, 0.05, null, 850);
      else this.playTone(bNote * 2, "triangle", 0.08, 0.03, null, 1400);

      const lead = new Array(
        440.0, 0, 392.0, 329.6, 261.6, 0, 329.6, 0,
        349.2, 0, 329.6, 261.6, 220.0, 0, 261.6, 0,
        329.6, 0, 392.0, 440.0, 523.3, 0, 493.9, 392.0,
        392.0, 0, 329.6, 293.7, 246.9, 0, 293.7, 0
      );
      if (lead[s] > 0) this.playTone(lead[s], "triangle", 0.15, 0.042, null, 2600);

      if (s % 4 === 0) this.playTone(120, "sine", 0.1, 0.095, 28, 500);
      if (s % 8 === 4) this.playNoise(0.08, 0.05, 1000);
      if (s % 4 === 2) this.playNoise(0.03, 0.025, 5000);
    } else {
      // Атмосферное исследование подземелья (мистическое арпеджио Am -> Em -> F -> E)
      const bass = new Array(55.0, 41.2, 43.7, 41.2);
      if (s % 8 === 0) this.playTone(bass[Math.floor(s / 8)], "triangle", 0.75, 0.045, null, 600);

      const arp = new Array(
        220.0, 261.6, 329.6, 440.0, 329.6, 261.6, 329.6, 493.9,
        164.8, 246.9, 329.6, 392.0, 329.6, 246.9, 293.7, 329.6,
        174.6, 220.0, 261.6, 349.2, 329.6, 261.6, 220.0, 261.6,
        164.8, 207.7, 246.9, 329.6, 415.3, 329.6, 246.9, 207.7
      );
      if (s % 2 === 0) this.playTone(arp[s], "sine", 0.24, 0.032, null, 1800);
      if (s % 8 === 4) this.playNoise(0.03, 0.012, 4000);
    }

    this.stepIdx++;
  }
};
