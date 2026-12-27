const Sound = {
  ctx: null,
  muted: false,
  stepTimer: 0,
  stepIdx: 0,

  BIOME_TRACKS: [
    { // 0: 1-10 Заросшие Пещеры
      range: "1–10", name: "Заросшие Пещеры",
      calm:   { bpm: 100, bWave: "triangle", lWave: "sine",     bass: [55, 41.2, 43.7, 41.2], lead: [220,261.6,329.6,440,329.6,261.6,329.6,493.9, 164.8,246.9,329.6,392,329.6,246.9,293.7,329.6, 174.6,220,261.6,349.2,329.6,261.6,220,261.6, 164.8,207.7,246.9,329.6,415.3,329.6,246.9,207.7] },
      combat: { bpm: 134, bWave: "sawtooth", lWave: "triangle", bass: [55, 55, 43.7, 43.7, 65.4, 65.4, 49, 49], lead: [440,0,392,329.6,261.6,0,329.6,0, 349.2,0,329.6,261.6,220,0,261.6,0, 329.6,0,392,440,523.3,0,493.9,392, 392,0,329.6,293.7,246.9,0,293.7,0] },
      boss:   { bpm: 166, bWave: "sawtooth", lWave: "square",   bass: [55, 55, 49, 49, 43.7, 43.7, 41.2, 41.2], lead: [440,329.6,261.6,329.6,440,523.3,587.3,523.3, 392,293.7,246.9,293.7,392,493.9,587.3,493.9, 349.2,261.6,220,261.6,349.2,440,523.3,440, 329.6,246.9,207.7,246.9,329.6,415.3,493.9,659.3] }
    },
    { // 1: 11-20 Забытая Пустыня
      range: "11–20", name: "Забытая Пустыня",
      calm:   { bpm: 96,  bWave: "triangle", lWave: "sine",     bass: [55, 55, 58.3, 55], lead: [220,0,233.1,277.2,293.7,0,277.2,233.1, 220,0,277.2,329.6,349.2,0,329.6,277.2, 233.1,0,277.2,293.7,349.2,0,329.6,277.2, 233.1,220,174.6,220,233.1,0,220,0] },
      combat: { bpm: 138, bWave: "sawtooth", lWave: "triangle", bass: [55, 55, 58.3, 58.3, 69.3, 69.3, 58.3, 55], lead: [440,466.2,554.4,587.3,554.4,466.2,440,0, 466.2,554.4,587.3,698.5,659.3,587.3,554.4,0, 587.3,698.5,659.3,587.3,554.4,466.2,440,466.2, 554.4,466.2,440,349.2,440,0,440,0] },
      boss:   { bpm: 172, bWave: "sawtooth", lWave: "square",   bass: [55, 58.3, 55, 69.3, 58.3, 55, 43.7, 55], lead: [440,466.2,554.4,440,587.3,554.4,466.2,440, 466.2,554.4,698.5,587.3,554.4,466.2,440,466.2, 554.4,587.3,698.5,880,698.5,587.3,554.4,466.2, 587.3,554.4,466.2,440,466.2,554.4,698.5,880] }
    },
    { // 2: 21-30 Токсичные Топи
      range: "21–30", name: "Токсичные Топи",
      calm:   { bpm: 88,  bWave: "sawtooth", lWave: "triangle", bass: [49, 51.9, 46.2, 49], lead: [196,0,207.7,0,185,0,196,233.1, 207.7,0,246.9,0,233.1,0,196,0, 185,0,220,0,207.7,0,174.6,0, 196,207.7,196,185,196,0,0,0] },
      combat: { bpm: 128, bWave: "sawtooth", lWave: "square",   bass: [49, 98, 51.9, 103.8, 46.2, 92.5, 49, 98], lead: [392,0,415.3,392,0,370,392,0, 415.3,0,493.9,466.2,0,415.3,392,0, 370,0,440,415.3,0,370,349.2,0, 392,415.3,466.2,415.3,392,0,370,0] },
      boss:   { bpm: 162, bWave: "sawtooth", lWave: "sawtooth", bass: [49, 49, 51.9, 46.2, 49, 49, 55, 51.9], lead: [392,415.3,392,466.2,392,415.3,370,392, 415.3,466.2,493.9,466.2,415.3,392,370,415.3, 466.2,493.9,554.4,493.9,466.2,415.3,392,466.2, 554.4,493.9,466.2,415.3,392,370,349.2,392] }
    },
    { // 3: 31-40 Кристальные Копи
      range: "31–40", name: "Кристальные Копи",
      calm:   { bpm: 108, bWave: "sine",     lWave: "sine",     bass: [65.4, 73.4, 82.4, 98], lead: [523.3,659.3,784,1046.5,784,659.3,523.3,659.3, 587.3,740,880,1174.7,880,740,587.3,740, 659.3,784,987.8,1318.5,987.8,784,659.3,784, 784,987.8,1174.7,1568,1174.7,987.8,784,0] },
      combat: { bpm: 142, bWave: "triangle", lWave: "sine",     bass: [65.4, 65.4, 73.4, 73.4, 82.4, 82.4, 98, 98], lead: [523.3,659.3,784,659.3,1046.5,784,659.3,784, 587.3,740,880,740,1174.7,880,740,880, 659.3,784,987.8,784,1318.5,987.8,784,987.8, 784,987.8,1174.7,987.8,1568,1174.7,987.8,784] },
      boss:   { bpm: 178, bWave: "sawtooth", lWave: "triangle", bass: [65.4, 82.4, 73.4, 98, 65.4, 82.4, 98, 110], lead: [1046.5,784,659.3,784,1046.5,1174.7,1318.5,1174.7, 1174.7,880,740,880,1174.7,1318.5,1480,1318.5, 1318.5,987.8,784,987.8,1318.5,1480,1568,1480, 1568,1318.5,1174.7,987.8,1046.5,1174.7,1318.5,1568] }
    },
    { // 4: 41-50 Заброшенная Кузня
      range: "41–50", name: "Заброшенная Кузня",
      calm:   { bpm: 104, bWave: "triangle", lWave: "square",   bass: [73.4, 73.4, 55, 55], lead: [293.7,0,440,0,293.7,0,440,0, 329.6,0,440,0,349.2,0,440,0, 293.7,0,392,0,293.7,0,392,0, 277.2,0,329.6,0,293.7,0,0,0] },
      combat: { bpm: 140, bWave: "sawtooth", lWave: "square",   bass: [73.4, 73.4, 73.4, 73.4, 55, 55, 65.4, 65.4], lead: [293.7,293.7,440,293.7,349.2,349.2,440,349.2, 329.6,329.6,440,329.6,392,392,440,392, 220,220,329.6,220,261.6,261.6,329.6,261.6, 293.7,329.6,349.2,392,440,440,293.7,0] },
      boss:   { bpm: 174, bWave: "sawtooth", lWave: "sawtooth", bass: [73.4, 73.4, 58.3, 58.3, 49, 49, 55, 55], lead: [587.3,440,349.2,440,587.3,659.3,698.5,659.3, 466.2,349.2,293.7,349.2,466.2,587.3,698.5,587.3, 392,293.7,233.1,293.7,392,466.2,587.3,466.2, 440,329.6,277.2,329.6,440,554.4,659.3,880] }
    },
    { // 5: 51-60 Ледяной Склеп
      range: "51–60", name: "Ледяной Склеп",
      calm:   { bpm: 84,  bWave: "sine",     lWave: "sine",     bass: [61.7, 49, 55, 46.2], lead: [493.9,0,0,740,0,0,659.3,0, 493.9,0,0,587.3,0,0,554.4,0, 440,0,0,659.3,0,0,587.3,0, 466.2,0,554.4,0,493.9,0,0,0] },
      combat: { bpm: 132, bWave: "triangle", lWave: "triangle", bass: [61.7, 61.7, 49, 49, 55, 55, 46.2, 46.2], lead: [493.9,587.3,659.3,740,659.3,587.3,493.9,0, 392,493.9,587.3,659.3,587.3,493.9,392,0, 440,554.4,659.3,740,659.3,554.4,440,0, 466.2,554.4,659.3,740,830.6,740,659.3,554.4] },
      boss:   { bpm: 168, bWave: "sawtooth", lWave: "square",   bass: [61.7, 61.7, 55, 55, 49, 49, 46.2, 46.2], lead: [740,659.3,587.3,554.4,493.9,554.4,587.3,659.3, 659.3,587.3,554.4,493.9,440,493.9,554.4,587.3, 587.3,554.4,493.9,440,392,440,493.9,554.4, 554.4,659.3,740,830.6,987.8,830.6,740,659.3] }
    },
    { // 6: 61-70 Лунный Некрополь
      range: "61–70", name: "Лунный Некрополь",
      calm:   { bpm: 94,  bWave: "triangle", lWave: "triangle", bass: [65.4, 51.9, 43.7, 49], lead: [261.6,311.1,392,523.3,392,311.1, 207.7,261.6,311.1,415.3,311.1,261.6, 174.6,207.7,261.6,349.2,261.6,207.7, 196,246.9,293.7,392,293.7,246.9, 261.6,311.1,392,523.3,493.9,392,311.1,0] },
      combat: { bpm: 136, bWave: "sawtooth", lWave: "square",   bass: [65.4, 65.4, 51.9, 51.9, 43.7, 43.7, 49, 49], lead: [523.3,493.9,523.3,392,415.3,392,349.2,311.1, 415.3,392,415.3,311.1,349.2,311.1,293.7,261.6, 349.2,311.1,349.2,261.6,293.7,261.6,246.9,196, 261.6,311.1,392,493.9,523.3,587.3,622.3,784] },
      boss:   { bpm: 176, bWave: "sawtooth", lWave: "square",   bass: [65.4, 65.4, 58.3, 58.3, 51.9, 51.9, 49, 49], lead: [523.3,622.3,784,622.3,523.3,493.9,523.3,392, 466.2,587.3,698.5,587.3,466.2,440,466.2,349.2, 415.3,523.3,622.3,523.3,415.3,392,415.3,311.1, 392,493.9,587.3,698.5,784,932.3,987.8,1046.5] }
    },
    { // 7: 71-80 Алая Цитадель
      range: "71–80", name: "Алая Цитадель",
      calm:   { bpm: 90,  bWave: "sawtooth", lWave: "triangle", bass: [55, 43.7, 49, 41.2], lead: [220,0,261.6,0,329.6,0,293.7,261.6, 220,0,174.6,0,220,0,246.9,0, 196,0,246.9,0,293.7,0,261.6,246.9, 207.7,0,246.9,0,329.6,0,220,0] },
      combat: { bpm: 138, bWave: "sawtooth", lWave: "sawtooth", bass: [55, 55, 43.7, 43.7, 49, 49, 41.2, 41.2], lead: [440,440,523.3,440,493.9,440,392,329.6, 349.2,349.2,440,349.2,392,349.2,329.6,261.6, 392,392,493.9,392,440,392,329.6,293.7, 329.6,415.3,493.9,659.3,587.3,523.3,493.9,415.3] },
      boss:   { bpm: 175, bWave: "sawtooth", lWave: "square",   bass: [55, 55, 49, 49, 43.7, 43.7, 41.2, 41.2], lead: [440,523.3,659.3,523.3,440,329.6,440,523.3, 493.9,587.3,784,587.3,493.9,392,493.9,587.3, 523.3,659.3,880,659.3,523.3,440,523.3,659.3, 659.3,830.6,987.8,830.6,659.3,493.9,659.3,880] }
    },
    { // 8: 81-90 Обсидиановое Пекло
      range: "81–90", name: "Обсидиановое Пекло",
      calm:   { bpm: 98,  bWave: "sawtooth", lWave: "sine",     bass: [41.2, 41.2, 43.7, 38.9], lead: [164.8,0,174.6,0,220,0,196,0, 164.8,0,146.8,0,164.8,0,174.6,0, 174.6,0,220,0,246.9,0,220,0, 155.6,0,164.8,0,146.8,0,0,0] },
      combat: { bpm: 146, bWave: "sawtooth", lWave: "sawtooth", bass: [41.2, 41.2, 43.7, 41.2, 49, 43.7, 41.2, 38.9], lead: [329.6,329.6,349.2,329.6,440,329.6,392,329.6, 329.6,329.6,349.2,329.6,493.9,440,392,349.2, 349.2,349.2,440,349.2,493.9,440,392,349.2, 311.1,329.6,349.2,392,440,493.9,587.3,659.3] },
      boss:   { bpm: 182, bWave: "sawtooth", lWave: "sawtooth", bass: [41.2, 41.2, 41.2, 43.7, 41.2, 41.2, 49, 46.2], lead: [659.3,329.6,349.2,329.6,659.3,329.6,440,329.6, 659.3,329.6,349.2,329.6,698.5,659.3,587.3,493.9, 659.3,329.6,349.2,329.6,784,329.6,698.5,329.6, 622.3,659.3,698.5,784,880,987.8,1174.7,1318.5] }
    },
    { // 9: 91-100 Престол Пустоты
      range: "91–100", name: "Престол Пустоты",
      calm:   { bpm: 72,  bWave: "sine",     lWave: "sine",     bass: [36.7, 43.7, 32.7, 41.2], lead: [466.2,0,0,698.5,0,0,987.8,0, 0,659.3,0,0,554.4,0,830.6,0, 1174.7,0,0,784,0,0,440,0, 0,622.3,0,932.3,0,0,466.2,0] },
      combat: { bpm: 138, bWave: "sawtooth", lWave: "square",   bass: [46.2, 92.5, 61.7, 123.5, 41.2, 82.4, 55, 110], lead: [466.2,698.5,493.9,659.3,466.2,554.4,622.3,493.9, 554.4,830.6,587.3,784,554.4,659.3,740,587.3, 440,659.3,466.2,622.3,440,523.3,587.3,466.2, 493.9,740,523.3,698.5,784,880,932.3,1046.5] },
      boss:   { bpm: 184, bWave: "sawtooth", lWave: "square",   bass: [46.2, 46.2, 61.7, 61.7, 41.2, 41.2, 55, 55], lead: [932.3,698.5,493.9,698.5,932.3,987.8,1174.7,987.8, 830.6,622.3,440,622.3,830.6,932.3,1046.5,932.3, 740,554.4,392,554.4,740,830.6,932.3,830.6, 880,987.8,1174.7,1318.5,1396.9,1568,1760,1864.7] }
    }
  ],
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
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
  sfxMeteorCast() { this.playTone(720, "sine", 0.55, 0.08, 140, 2000); this.playNoise(0.5, 0.05, 1800); },
  sfxMeteorHit()  { this.playTone(95, "sawtooth", 0.45, 0.16, 22, 600); this.playTone(65, "sine", 0.5, 0.2, 20, 400); this.playNoise(0.4, 0.15, 250); },
  sfxHover() { this.playTone(940, "square", 0.022, 0.02, null, 2500); },
  sfxCoin()  { this.playTone(1180, "sine", 0.07, 0.04, 1560, 4000); },
  sfxParry() { this.playTone(1480, "sine", 0.22, 0.12, 880, 4500); this.playNoise(0.08, 0.08, 2500); },
  sfxPerk()  {
    this.playTone(440, "triangle", 0.14, 0.07);
    setTimeout(() => this.playTone(554.4, "triangle", 0.14, 0.07), 75);
    setTimeout(() => this.playTone(659.3, "triangle", 0.22, 0.08), 150);
  },

  update(dt, hasCombat, isBoss, isEnding, isShop = false) {
    if (this.muted || !this.ctx) return;

    const activeBiomeIdx = (typeof World !== "undefined" && World.biomeIndex !== undefined) ? World.biomeIndex : 0;
    const mode = isEnding ? "ending" : (isShop ? "shop" : (isBoss ? "boss" : (hasCombat ? "combat" : "calm")));

    if (mode === "ending") {
      this.stepTimer -= dt;
      if (this.stepTimer > 0) return;
      this.stepTimer = (60 / 76) / 4;
      const s = this.stepIdx % 32;
      const pads = [130.8, 110.0, 87.3, 98.0];
      const lead = [523.3,0,493.9,0,392.0,0,329.6,0, 440.0,0,392.0,0,329.6,0,293.7,0, 349.2,0,329.6,0,261.6,0,293.7,0, 392.0,0,493.9,0,523.3,0,0,0];
      if (s % 8 === 0) this.playTone(pads[Math.floor(s / 8)], "sine", 1.5, 0.045, null, 1200);
      if (lead[s] > 0) this.playTone(lead[s], "triangle", 0.45, 0.04, null, 2200);
      this.stepIdx++;
      return;
    }

    if (mode === "shop") {
      this.stepTimer -= dt;
      if (this.stepTimer > 0) return;
      this.stepTimer = (60 / 92) / 4;
      const s = this.stepIdx % 32;
      const bass = [65.4, 87.3, 98.0, 65.4];
      const bell = [523.3,0,659.3,0,784.0,0,659.3,0, 587.3,0,698.5,0,880.0,0,698.5,0, 587.3,0,784.0,0,987.8,0,784.0,0, 659.3,0,523.3,0,659.3,0,0,0];
      if (s % 8 === 0) this.playTone(bass[Math.floor(s / 8)], "triangle", 1.1, 0.045, null, 900);
      if (bell[s] > 0) this.playTone(bell[s], "sine", 0.35, 0.032, null, 2600);
      this.stepIdx++;
      return;
    }

    const tr = this.BIOME_TRACKS[activeBiomeIdx][mode];
    this.stepTimer -= dt;
    if (this.stepTimer > 0) return;
    this.stepTimer = (60 / tr.bpm) / 4;
    const s = this.stepIdx % 32;

    if (mode === "boss") {
      const bNote = tr.bass[Math.floor(s / 4)];
      if (s % 4 === 0 || s % 4 === 2 || s % 4 === 3) this.playTone(bNote * (s % 4 === 3 ? 2 : 1), tr.bWave, 0.09, 0.065, null, 1350);
      if (tr.lead[s] > 0) this.playTone(tr.lead[s], tr.lWave, 0.09, 0.036, null, 3100);
      if (s % 4 === 0 || s % 8 === 6) this.playTone(145, "sine", 0.1, 0.125, 26, 700);
      if (s % 8 === 4) this.playNoise(0.11, 0.075, 750);
      if (s % 2 === 1) this.playNoise(0.03, 0.028, 5200);
    } else if (mode === "combat") {
      const bNote = tr.bass[Math.floor(s / 4)];
      if (s % 2 === 0) this.playTone(bNote, tr.bWave, 0.12, 0.05, null, 850);
      else this.playTone(bNote * 2, "triangle", 0.08, 0.03, null, 1400);
      if (tr.lead[s] > 0) this.playTone(tr.lead[s], tr.lWave, 0.15, 0.042, null, 2600);
      if (s % 4 === 0) this.playTone(120, "sine", 0.1, 0.095, 28, 500);
      if (s % 8 === 4) this.playNoise(0.08, 0.05, 1000);
      if (s % 4 === 2) this.playNoise(0.03, 0.025, 5000);
    } else if (activeBiomeIdx === 9) {
      if (s % 8 === 0) this.playTone(tr.bass[Math.floor(s / 8)], "sine", 2.2, 0.07, null, 320);
      if (s % 16 === 0) this.playNoise(1.4, 0.014, 1600);
      if (tr.lead[s] > 0) {
        const freq = tr.lead[s];
        this.playTone(freq, "sine", 1.15, 0.038, freq * 0.992, 1600);
        setTimeout(() => this.playTone(freq, "sine", 0.95, 0.018, null, 1100), 210);
      }
    } else {
      if (s % 8 === 0) this.playTone(tr.bass[Math.floor(s / 8)], tr.bWave, 0.75, 0.045, null, 600);
      if (s % 2 === 0 && tr.lead[s] > 0) this.playTone(tr.lead[s], tr.lWave, 0.24, 0.032, null, 1800);
      if (s % 8 === 4) this.playNoise(0.03, 0.012, 4000);
    }
    this.stepIdx++;
  }
};
