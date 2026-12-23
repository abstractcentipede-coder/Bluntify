/* ==========================================================
   BLUNTIFY — Retro 16-Bit RPG Chiptune Music & SFX Engine
   Pure Web Audio API · 3 original cozy hippie-RPG tracks
   100% offline, zero copyrighted samples, iOS/Android safe
   ========================================================== */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  Bb3: 233.08, Eb4: 311.13, Ab3: 207.65, Bb4: 466.16, Fs4: 369.99, Fs3: 185.00, Cs4: 277.18, Cs5: 554.37,
  '-': 0,
};

/** 3 cozy, warm, looping retro RPG compositions (16-step bars) */
export const TRACKS = [
  {
    id: 'sunset',
    name: 'Sunset Caravan',
    tempo: 112,
    lead: [
      'G4','-','A4','C5', 'D5','-','C5','A4', 'G4','E4','D4','-', 'E4','G4','A4','-',
      'F4','-','G4','A4', 'C5','-','A4','G4', 'E4','-','D4','C4', 'D4','-','-','-',
      'E4','-','G4','C5', 'E5','-','D5','C5', 'A4','C5','D5','-', 'E5','D5','C5','A4',
      'G4','-','A4','G4', 'E4','D4','E4','G4', 'A4','-','G4','E4', 'C4','-','-','-',
    ],
    arp: [
      'C4','E4','G4','E4', 'C4','E4','G4','E4', 'G3','B3','D4','B3', 'A3','C4','E4','C4',
      'F3','A3','C4','A3', 'F3','A3','C4','A3', 'C4','E4','G4','E4', 'G3','B3','D4','B3',
      'C4','E4','G4','E4', 'E3','G3','B3','G3', 'F3','A3','C4','A3', 'F3','A3','C4','A3',
      'G3','B3','D4','B3', 'C4','E4','G4','E4', 'G3','B3','D4','G3', 'C4','G3','C4','-',
    ],
    bass: [
      'C3','-','-','-', 'C3','-','G3','-', 'G3','-','-','-', 'A3','-','E3','-',
      'F3','-','-','-', 'F3','-','C3','-', 'C3','-','-','-', 'G3','-','D3','-',
      'C3','-','-','-', 'E3','-','-','-', 'F3','-','-','-', 'F3','-','A3','-',
      'G3','-','-','-', 'C3','-','G3','-', 'G3','-','B3','-', 'C3','-','-','-',
    ],
  },
  {
    id: 'emerald',
    name: 'Emerald Village',
    tempo: 98,
    lead: [
      'D4','-','Fs4','A4', 'B4','-','A4','Fs4', 'E4','Fs4','G4','-', 'Fs4','E4','D4','-',
      'B4','-','D5','Cs5', 'A4','-','Fs4','D4', 'E4','-','G4','Fs4', 'E4','-','-','-',
      'Fs4','-','A4','D5', 'B4','A4','G4','Fs4', 'G4','-','A4','B4', 'A4','-','Fs4','-',
      'G4','Fs4','E4','D4', 'E4','-','Fs4','E4', 'D4','-','A3','D4', 'D4','-','-','-',
    ],
    arp: [
      'D4','Fs4','A4','Fs4', 'B3','D4','Fs4','D4', 'E3','G3','B3','G3', 'A3','Cs4','E4','Cs4',
      'G3','B3','D4','B3', 'Fs3','A3','D4','A3', 'E3','G3','B3','G3', 'A3','Cs4','E4','A3',
      'D4','Fs4','A4','Fs4', 'G3','B3','D4','B3', 'E3','G3','B3','G3', 'D4','Fs4','A4','Fs4',
      'G3','B3','D4','B3', 'A3','Cs4','E4','Cs4', 'D4','Fs4','A4','Fs4', 'D4','A3','D4','-',
    ],
    bass: [
      'D3','-','-','-', 'B3','-','-','-', 'E3','-','-','-', 'A3','-','E3','-',
      'G3','-','-','-', 'Fs3','-','-','-', 'E3','-','-','-', 'A3','-','-','-',
      'D3','-','-','-', 'G3','-','-','-', 'E3','-','-','-', 'D3','-','A3','-',
      'G3','-','-','-', 'A3','-','-','-', 'D3','-','A3','-', 'D3','-','-','-',
    ],
  },
  {
    id: 'bazaar',
    name: 'Starlight Bazaar',
    tempo: 120,
    lead: [
      'A4','-','C5','E5', 'D5','C5','B4','A4', 'G4','-','B4','D5', 'C5','B4','A4','G4',
      'F4','-','A4','C5', 'E5','-','D5','C5', 'B4','C5','D5','B4', 'E5','-','-','-',
      'A4','B4','C5','D5', 'E5','-','G5','E5', 'F5','-','E5','D5', 'C5','-','A4','-',
      'G4','A4','B4','G4', 'A4','-','C5','B4', 'A4','-','E4','G4', 'A4','-','-','-',
    ],
    arp: [
      'A3','C4','E4','C4', 'A3','C4','E4','C4', 'G3','B3','D4','B3', 'G3','B3','D4','B3',
      'F3','A3','C4','A3', 'F3','A3','C4','A3', 'E3','G3','B3','G3', 'E3','Ab3','B3','Ab3',
      'A3','C4','E4','C4', 'C4','E4','G4','E4', 'F3','A3','C4','A3', 'F3','A3','C4','A3',
      'G3','B3','D4','B3', 'A3','C4','E4','C4', 'E3','G3','B3','G3', 'A3','E4','A3','-',
    ],
    bass: [
      'A3','-','E3','-', 'A3','-','E3','-', 'G3','-','D3','-', 'G3','-','D3','-',
      'F3','-','C3','-', 'F3','-','C3','-', 'E3','-','B3','-', 'E3','-','Ab3','-',
      'A3','-','E3','-', 'C3','-','G3','-', 'F3','-','C3','-', 'F3','-','A3','-',
      'G3','-','D3','-', 'A3','-','E3','-', 'E3','-','G3','-', 'A3','-','-','-',
    ],
  },
];

class RetroAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.timer = null;
    this.step = 0;
    this.playing = false;
    this.trackId = 'sunset';
    this.volume = 0.28;
    this.sfxEnabled = true;
    this.unlocked = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);

      // Gentle warm low-pass filter so chiptune feels cozy/16-bit instead of harsh
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 2600;
      this.filter.Q.value = 0.8;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volume;
      this.musicGain.connect(this.filter);
      this.filter.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.34;
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  getTrack() {
    return TRACKS.find((t) => t.id === this.trackId) || TRACKS[0];
  }

  setTrack(id) {
    this.trackId = id;
    this.step = 0;
    if (this.playing) {
      this.stopLoop();
      this.startLoop();
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setSfxEnabled(flag) {
    this.sfxEnabled = !!flag;
  }

  toggleMusic() {
    if (this.playing) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  start() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.playing) return;
    this.playing = true;
    this.startLoop();
  }

  stop() {
    this.playing = false;
    this.stopLoop();
  }

  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  startLoop() {
    const track = this.getTrack();
    const stepMs = (60 / track.tempo / 2) * 1000; // eighth notes
    this.scheduleStep();
    this.timer = setInterval(() => this.scheduleStep(), stepMs);
  }

  scheduleStep() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const track = this.getTrack();
    const idx = this.step % track.lead.length;
    const now = this.ctx.currentTime + 0.01;
    const stepSec = 60 / track.tempo / 2;

    const leadNote = track.lead[idx];
    const arpNote = track.arp[idx];
    const bassNote = track.bass[idx];

    if (leadNote && NOTE_FREQ[leadNote]) {
      this.tone(this.musicGain, NOTE_FREQ[leadNote], now, stepSec * 1.45, 'square', 0.14);
      // Warm harmonic shimmer fifth/octave faintly underneath
      this.tone(this.musicGain, NOTE_FREQ[leadNote] * 0.5, now, stepSec * 1.35, 'triangle', 0.08);
    }
    if (arpNote && NOTE_FREQ[arpNote]) {
      this.tone(this.musicGain, NOTE_FREQ[arpNote], now, stepSec * 0.72, 'triangle', 0.11);
    }
    if (bassNote && NOTE_FREQ[bassNote]) {
      this.tone(this.musicGain, NOTE_FREQ[bassNote], now, stepSec * 1.8, 'triangle', 0.24);
    }
    // Soft cozy shaker tick on off-beats
    if (idx % 2 === 1) {
      this.noiseTick(now, 0.025, 0.03);
    }

    this.step = (this.step + 1) % track.lead.length;
  }

  tone(dest, freq, startTime, duration, type = 'square', gainPeak = 0.2) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  noiseTick(startTime, duration, vol) {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(startTime);
  }

  /* ---- Cute Retro RPG Sound Effects ---- */
  playSfx(kind = 'tap') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    switch (kind) {
      case 'coin':
        this.tone(this.sfxGain, 987.77, now, 0.08, 'square', 0.22);
        this.tone(this.sfxGain, 1318.51, now + 0.07, 0.19, 'square', 0.22);
        break;
      case 'pack':
        this.tone(this.sfxGain, 440, now, 0.07, 'square', 0.16);
        this.tone(this.sfxGain, 554.37, now + 0.06, 0.07, 'square', 0.16);
        this.tone(this.sfxGain, 659.25, now + 0.12, 0.15, 'triangle', 0.22);
        break;
      case 'puff':
        this.tone(this.sfxGain, 329.63, now, 0.09, 'triangle', 0.22);
        this.tone(this.sfxGain, 493.88, now + 0.07, 0.12, 'triangle', 0.2);
        this.tone(this.sfxGain, 659.25, now + 0.14, 0.18, 'sine', 0.18);
        break;
      case 'lighter':
        this.tone(this.sfxGain, 760, now, 0.03, 'square', 0.18);
        this.tone(this.sfxGain, 520, now + 0.04, 0.06, 'sawtooth', 0.11);
        this.tone(this.sfxGain, 880, now + 0.08, 0.09, 'triangle', 0.14);
        break;
      case 'heart':
        this.tone(this.sfxGain, 523.25, now, 0.09, 'triangle', 0.22);
        this.tone(this.sfxGain, 659.25, now + 0.07, 0.09, 'triangle', 0.22);
        this.tone(this.sfxGain, 783.99, now + 0.14, 0.09, 'triangle', 0.22);
        this.tone(this.sfxGain, 1046.5, now + 0.21, 0.22, 'square', 0.14);
        break;
      case 'minus':
        this.tone(this.sfxGain, 330, now, 0.08, 'triangle', 0.18);
        this.tone(this.sfxGain, 246.94, now + 0.07, 0.12, 'triangle', 0.18);
        break;
      case 'wrapped':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(this.sfxGain, f, now + i * 0.07, 0.22, i % 2 === 0 ? 'square' : 'triangle', 0.16);
        });
        break;
      case 'tap':
      default:
        this.tone(this.sfxGain, 587.33, now, 0.055, 'triangle', 0.16);
    }
  }
}

export const audio = new RetroAudioEngine();
