import { MusicStage } from '../types/game';

interface StageTrack {
  stepMs: number;
  voice: 'guitar' | 'bell' | 'accordion' | 'marimba' | 'lute' | 'bossBrass';
  melody: number[];
  bass: number[];
  chords: number[][];
  drums: string[];
}

// MIDI note -> Hz
function midiHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const STAGE_TRACKS: Record<MusicStage, StageTrack> = {
  title: {
    stepMs: 320,
    voice: 'guitar',
    // D minor nocturnal Mexican folk guitar arpeggio + warm pad
    melody: [
      62, 65, 69, 74, 69, 65,
      60, 64, 67, 72, 67, 64,
      58, 62, 65, 70, 65, 62,
      57, 61, 64, 69, 73, 69,
    ],
    bass: [
      38, 0, 0, 45, 0, 0,
      36, 0, 0, 43, 0, 0,
      34, 0, 0, 41, 0, 0,
      33, 0, 0, 40, 0, 0,
    ],
    chords: [
      [50, 53, 57], [], [], [], [], [],
      [48, 52, 55], [], [], [], [], [],
      [46, 50, 53], [], [], [], [], [],
      [45, 49, 52], [], [], [], [], [],
    ],
    drums: [
      'K', '.', 'H', '.', 'H', 'H',
      'K', '.', 'H', '.', 'H', 'H',
      'K', '.', 'H', '.', 'H', 'H',
      'K', '.', 'H', 'S', 'H', '.',
    ],
  },
  plaza: {
    stepMs: 240,
    voice: 'marimba',
    // Lively G-major fiesta marigold marimba with Latin cajon groove
    melody: [
      67, 71, 74, 71, 76, 74, 71, 0,
      66, 69, 74, 69, 74, 72, 69, 0,
      64, 67, 71, 67, 72, 71, 67, 0,
      60, 64, 67, 72, 71, 69, 67, 0,
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 50, 47,
      50, 0, 45, 0, 50, 0, 45, 0,
      40, 0, 47, 0, 40, 0, 47, 0,
      48, 0, 43, 0, 50, 0, 43, 0,
    ],
    chords: [
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [50, 54, 57], [], [], [], [50, 54, 57], [], [], [],
      [52, 55, 59], [], [], [], [52, 55, 59], [], [], [],
      [48, 52, 55], [], [], [], [50, 54, 57], [], [], [],
    ],
    drums: [
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'S', 'O', 'H',
    ],
  },
  math: {
    stepMs: 230,
    voice: 'bell',
    // Crystalline geometric A-minor / C-major Sky-Bridge celesta motif
    melody: [
      69, 72, 76, 81, 79, 76, 72, 76,
      65, 69, 72, 77, 76, 72, 69, 72,
      60, 64, 67, 72, 74, 72, 67, 64,
      67, 71, 74, 79, 76, 74, 71, 67,
    ],
    bass: [
      45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0,
      36, 0, 43, 0, 36, 0, 43, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
    ],
    chords: [
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [], [], [], [],
      [48, 52, 55], [], [], [], [], [], [], [],
      [55, 59, 62], [], [], [], [], [], [], [],
    ],
    drums: [
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', 'H',
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', 'H', 'S', '.', 'O', '.',
    ],
  },
  french: {
    stepMs: 280,
    voice: 'accordion',
    // Parisian 3/4 café waltz in C major / A minor
    melody: [
      72, 76, 79, 76, 79, 76,
      74, 77, 81, 77, 74, 0,
      69, 72, 76, 72, 76, 72,
      71, 74, 79, 76, 74, 0,
    ],
    bass: [
      48, 0, 0, 43, 0, 0,
      50, 0, 0, 45, 0, 0,
      45, 0, 0, 40, 0, 0,
      43, 0, 0, 50, 0, 0,
    ],
    chords: [
      [], [52, 55, 60], [52, 55, 60], [], [52, 55, 60], [52, 55, 60],
      [], [53, 57, 62], [53, 57, 62], [], [53, 57, 62], [53, 57, 62],
      [], [52, 57, 60], [52, 57, 60], [], [52, 57, 60], [52, 57, 60],
      [], [55, 59, 62], [55, 59, 62], [], [55, 59, 62], [55, 59, 62],
    ],
    drums: [
      'K', 'H', 'H', 'K', 'H', 'H',
      'K', 'H', 'H', 'K', 'H', 'S',
      'K', 'H', 'H', 'K', 'H', 'H',
      'K', 'H', 'H', 'S', 'H', 'H',
    ],
  },
  german: {
    stepMs: 265,
    voice: 'lute',
    // Warm D-major / B-minor chamber folk theme
    melody: [
      74, 69, 66, 69, 74, 76, 78, 74,
      71, 66, 62, 66, 71, 74, 73, 69,
      67, 71, 74, 79, 78, 76, 74, 0,
      69, 73, 76, 81, 79, 76, 73, 69,
    ],
    bass: [
      38, 0, 45, 0, 38, 0, 45, 0,
      47, 0, 42, 0, 47, 0, 42, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
    ],
    chords: [
      [50, 54, 57], [], [], [], [50, 54, 57], [], [], [],
      [47, 50, 54], [], [], [], [47, 50, 54], [], [], [],
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [57, 61, 64], [], [], [], [57, 61, 64], [], [], [],
    ],
    drums: [
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', 'H', 'S', '.', 'O', '.',
    ],
  },
  booth: {
    stepMs: 300,
    voice: 'guitar',
    // Cozy F-major alchemy / study motif
    melody: [
      65, 69, 72, 77, 72, 69,
      62, 65, 69, 74, 69, 65,
      58, 62, 65, 70, 65, 62,
      60, 64, 67, 72, 67, 64,
    ],
    bass: [
      41, 0, 48, 0, 41, 0,
      38, 0, 45, 0, 38, 0,
      34, 0, 41, 0, 34, 0,
      36, 0, 43, 0, 36, 0,
    ],
    chords: [
      [53, 57, 60], [], [], [], [], [],
      [50, 53, 57], [], [], [], [], [],
      [46, 50, 53], [], [], [], [], [],
      [48, 52, 55], [], [], [], [], [],
    ],
    drums: [
      'K', '.', 'H', 'S', '.', 'H',
      'K', '.', 'H', 'S', '.', 'H',
      'K', '.', 'H', 'S', '.', 'H',
      'K', '.', 'H', 'S', 'H', '.',
    ],
  },
  boss: {
    stepMs: 155,
    voice: 'bossBrass',
    // High-energy D Phrygian-Dominant volcanic titan battle theme!
    melody: [
      62, 62, 65, 69, 70, 69, 65, 63,
      62, 62, 65, 74, 73, 70, 69, 65,
      58, 62, 65, 70, 69, 65, 63, 61,
      62, 65, 69, 74, 76, 74, 70, 69,
    ],
    bass: [
      38, 38, 50, 38, 38, 50, 39, 51,
      38, 38, 50, 38, 41, 53, 40, 52,
      34, 34, 46, 34, 36, 48, 37, 49,
      38, 50, 41, 53, 45, 57, 43, 55,
    ],
    chords: [
      [50, 54, 57], [], [], [], [50, 53, 58], [], [], [],
      [50, 54, 57], [], [], [], [53, 57, 60], [], [52, 56, 59], [],
      [46, 50, 53], [], [], [], [48, 51, 55], [], [49, 52, 57], [],
      [50, 54, 57], [], [53, 57, 60], [], [57, 61, 64], [], [55, 58, 62], [],
    ],
    drums: [
      'KT', 'H', 'KH', 'H', 'KS', 'H', 'K', 'O',
      'K', 'H', 'KH', 'H', 'KS', 'K', 'S', 'O',
      'KT', 'H', 'KH', 'H', 'KS', 'H', 'K', 'O',
      'K', 'K', 'KS', 'H', 'KS', 'S', 'KT', 'S',
    ],
  },
  victory: {
    stepMs: 215,
    voice: 'marimba',
    // Triumphant radiant Día de los Muertos celebration fanfare
    melody: [
      72, 76, 79, 84, 79, 76,
      74, 79, 83, 86, 83, 79,
      76, 81, 84, 88, 84, 81,
      77, 81, 84, 89, 86, 84,
    ],
    bass: [
      48, 0, 55, 0, 48, 55,
      43, 0, 50, 0, 43, 50,
      45, 0, 52, 0, 45, 52,
      41, 0, 48, 0, 43, 55,
    ],
    chords: [
      [60, 64, 67], [], [], [60, 64, 67], [], [],
      [55, 59, 62], [], [], [55, 59, 62], [], [],
      [57, 60, 64], [], [], [57, 60, 64], [], [],
      [53, 57, 60], [], [], [55, 59, 62], [], [],
    ],
    drums: [
      'KT', 'H', 'S', 'H', 'K', 'O',
      'K', 'H', 'S', 'H', 'KS', 'H',
      'KT', 'H', 'S', 'H', 'K', 'O',
      'K', 'S', 'KS', 'S', 'KT', 'O',
    ],
  },
  lament: {
    stepMs: 375,
    voice: 'guitar',
    // Tender melancholic A-minor / D-minor acoustic lament for Mateo's forgotten past
    melody: [
      69, 0, 72, 76, 74, 72, 71, 69,
      65, 0, 69, 72, 71, 69, 67, 64,
      62, 0, 65, 69, 67, 65, 64, 62,
      64, 0, 68, 71, 72, 71, 69, 0,
    ],
    bass: [
      45, 0, 0, 0, 52, 0, 0, 0,
      41, 0, 0, 0, 48, 0, 0, 0,
      38, 0, 0, 0, 45, 0, 0, 0,
      40, 0, 0, 0, 44, 0, 45, 0,
    ],
    chords: [
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [], [], [], [],
      [50, 53, 57], [], [], [], [], [], [], [],
      [52, 56, 59], [], [], [], [52, 56, 59], [], [], [],
    ],
    drums: [
      'K', '.', '.', '.', '.', '.', 'H', '.',
      'K', '.', '.', '.', '.', '.', 'H', '.',
      'K', '.', '.', '.', '.', '.', 'H', '.',
      'K', '.', '.', '.', '.', '.', '.', '.',
    ],
  },
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private musicFilterNode: BiquadFilterNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturnGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private speechEnabled = true;
  private currentStage: MusicStage = 'title';
  private musicSchedulerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private duckTimeout: number | null = null;
  private musicBaseGain = 0.24;
  private currentMusicMultiplier = 1.0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.masterCompressor) {
      const ctx = this.ctx;

      // Studio bus compressor keeps dense combat + music punchy and clip-free
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.16, ctx.currentTime);
      comp.connect(ctx.destination);
      this.masterCompressor = comp;

      // Warm low-pass music tone filter (sweeps down smoothly during distant cutscene fades)
      const mFilter = ctx.createBiquadFilter();
      mFilter.type = 'lowpass';
      mFilter.Q.setValueAtTime(0.7, ctx.currentTime);
      mFilter.frequency.setValueAtTime(22000, ctx.currentTime);
      mFilter.connect(comp);
      this.musicFilterNode = mFilter;

      // Music bus
      const mGain = ctx.createGain();
      mGain.gain.setValueAtTime(this.musicBaseGain * this.currentMusicMultiplier, ctx.currentTime);
      mGain.connect(mFilter);
      this.musicMasterGain = mGain;

      // SFX bus
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.95, ctx.currentTime);
      sGain.connect(comp);
      this.sfxMasterGain = sGain;

      // Pre-baked Stereo Acoustic Hall Reverb
      const irLen = Math.floor(ctx.sampleRate * 1.25);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const chData = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 2.75);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.62 + white * 0.38;
          chData[i] = lp * decay * 0.55;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = irBuf;
      const revReturn = ctx.createGain();
      revReturn.gain.setValueAtTime(0.28, ctx.currentTime);
      conv.connect(revReturn);
      revReturn.connect(comp);
      this.reverbNode = conv;
      this.reverbReturnGain = revReturn;

      // Cached 2-second white noise buffer for drums, slashes, footsteps & fire
      const nLen = Math.floor(ctx.sampleRate * 2.0);
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        nData[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nBuf;
    }

    return this.ctx;
  }

  private getSfxOut(): AudioNode | null {
    return this.sfxMasterGain ?? this.ctx?.destination ?? null;
  }

  private sendReverb(src: AudioNode, ctx: AudioContext, amount: number) {
    if (!this.reverbNode || amount <= 0) return;
    const send = ctx.createGain();
    send.gain.setValueAtTime(amount, ctx.currentTime);
    src.connect(send);
    send.connect(this.reverbNode);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    startTime: number,
    durSec: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    dest: AudioNode,
    reverbSend = 0,
    attack = 0.006
  ) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    // Randomize buffer offset so consecutive hits sound organic & natural
    const offset = Math.random() * 1.4;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(Math.max(25, freqStart), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), startTime + Math.max(0.02, durSec));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(attack, durSec * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);

    src.connect(filter).connect(gain);
    gain.connect(dest);
    if (reverbSend > 0) this.sendReverb(gain, ctx, reverbSend);

    src.start(startTime, offset, durSec + 0.02);
  }

  public unlockAndStartMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    if (this.musicSchedulerId === null) {
      this.startMusicLoop();
    }
  }

  public setMusicStage(stage: MusicStage) {
    if (this.currentStage === stage && this.musicSchedulerId !== null) return;
    const changed = this.currentStage !== stage;
    this.currentStage = stage;
    if (changed) {
      this.stepIndex = 0;
    }
    if (this.muted) return;
    if (this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  private startMusicLoop() {
    if (this.musicSchedulerId !== null) {
      window.clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    // Lookahead scheduler keeps rhythm locked tight to hardware audio clock
    this.nextNoteTime = ctx.currentTime + 0.04;
    const scheduleAheadTime = 0.14;

    const scheduler = () => {
      if (this.muted) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx || audioCtx.state !== 'running' || !this.musicMasterGain) return;

      if (this.nextNoteTime < audioCtx.currentTime - 0.15) {
        this.nextNoteTime = audioCtx.currentTime + 0.03;
      }

      while (this.nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
        const t = STAGE_TRACKS[this.currentStage];
        const stepSec = t.stepMs / 1000;
        const len = t.melody.length;
        const idx = this.stepIndex % len;

        const mNote = t.melody[idx];
        const bNote = t.bass[idx % t.bass.length];
        const chord = t.chords[idx % t.chords.length];
        const drum = t.drums[idx % t.drums.length];

        if (mNote > 0) {
          this.triggerMusicVoice(audioCtx, this.musicMasterGain, midiHz(mNote), t.voice, stepSec, this.nextNoteTime);
        }
        if (bNote > 0) {
          this.triggerMusicBass(audioCtx, this.musicMasterGain, midiHz(bNote), stepSec * 1.45, this.nextNoteTime);
        }
        if (chord && chord.length > 0) {
          this.triggerMusicPadChord(audioCtx, this.musicMasterGain, chord, stepSec * 3.8, this.nextNoteTime);
        }
        if (drum && drum !== '.') {
          this.triggerMusicDrums(audioCtx, this.musicMasterGain, drum, this.nextNoteTime);
        }

        this.nextNoteTime += stepSec;
        this.stepIndex += 1;
      }
    };

    scheduler();
    this.musicSchedulerId = window.setInterval(scheduler, 28);
  }

  private triggerMusicVoice(
    ctx: AudioContext,
    dest: GainNode,
    freq: number,
    voice: StageTrack['voice'],
    durSec: number,
    when: number
  ) {
    const gain = ctx.createGain();

    if (voice === 'guitar') {
      // Plucked Mexican nylon-string guitar: warm triangle fundamental + octave shimmer + quick lowpass pluck
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 2, when);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, when);
      filter.frequency.exponentialRampToValueAtTime(850, when + durSec * 1.1);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.32, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.45);

      osc1.connect(filter);
      osc2.connect(g2).connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      this.sendReverb(gain, ctx, 0.24);

      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + durSec * 1.5);
      osc2.stop(when + durSec * 1.5);
      return;
    }

    if (voice === 'marimba') {
      // Woody marimba resonator: pure fundamental + 4th-harmonic wooden transient
      const osc = ctx.createOscillator();
      const wood = ctx.createOscillator();
      const woodGain = ctx.createGain();
      osc.type = 'sine';
      wood.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);
      wood.frequency.setValueAtTime(freq * 3.98, when);

      woodGain.gain.setValueAtTime(0.24, when);
      woodGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.38, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.1);

      osc.connect(gain);
      wood.connect(woodGain).connect(gain);
      gain.connect(dest);
      this.sendReverb(gain, ctx, 0.22);

      osc.start(when);
      wood.start(when);
      osc.stop(when + durSec * 1.15);
      wood.stop(when + 0.07);
      return;
    }

    if (voice === 'accordion') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2150, when);
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.0055, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.26, when + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.12);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      this.sendReverb(gain, ctx, 0.2);

      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + durSec * 1.16);
      osc2.stop(when + durSec * 1.16);
      return;
    }

    if (voice === 'bell') {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const harm2 = ctx.createOscillator();
      const harmGain = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'sine';
      harm2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);
      harm.frequency.setValueAtTime(freq * 2, when);
      harm2.frequency.setValueAtTime(freq * 3, when);

      harmGain.gain.setValueAtTime(0.22, when);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 0.9);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.32, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.6);

      osc.connect(gain);
      harm.connect(harmGain);
      harm2.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(dest);
      this.sendReverb(gain, ctx, 0.34);

      osc.start(when);
      harm.start(when);
      harm2.start(when);
      osc.stop(when + durSec * 1.65);
      harm.stop(when + durSec * 1.0);
      harm2.stop(when + durSec * 1.0);
      return;
    }

    if (voice === 'bossBrass') {
      // Blazing dual-detuned brass + octave power bite
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(2.0, when);
      filter.frequency.setValueAtTime(2600, when);
      filter.frequency.exponentialRampToValueAtTime(880, when + durSec * 1.1);

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      oscSub.type = 'square';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.006, when);
      oscSub.frequency.setValueAtTime(freq * 0.5, when);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.38, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.28, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.15);

      osc1.connect(filter);
      osc2.connect(filter);
      oscSub.connect(subGain).connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      this.sendReverb(gain, ctx, 0.2);

      osc1.start(when);
      osc2.start(when);
      oscSub.start(when);
      osc1.stop(when + durSec * 1.2);
      osc2.stop(when + durSec * 1.2);
      oscSub.stop(when + durSec * 1.2);
      return;
    }

    // Lute / Baroque chamber pluck
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, when);
    filter.frequency.exponentialRampToValueAtTime(750, when + durSec * 1.15);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.32, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.25);
    osc.connect(filter).connect(gain);
    gain.connect(dest);
    this.sendReverb(gain, ctx, 0.25);
    osc.start(when);
    osc.stop(when + durSec * 1.3);
  }

  private triggerMusicBass(
    ctx: AudioContext,
    dest: GainNode,
    freq: number,
    durSec: number,
    when: number
  ) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const isBoss = this.currentStage === 'boss';
    osc.type = isBoss ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    sub.frequency.setValueAtTime(freq * 0.5, when);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBoss ? 680 : 480, when);
    filter.frequency.exponentialRampToValueAtTime(isBoss ? 240 : 210, when + durSec * 0.9);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(isBoss ? 0.34 : 0.28, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 0.95);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.45, when);

    osc.connect(filter);
    sub.connect(subGain).connect(filter);
    filter.connect(gain).connect(dest);

    osc.start(when);
    sub.start(when);
    osc.stop(when + durSec + 0.02);
    sub.stop(when + durSec + 0.02);
  }

  private triggerMusicPadChord(
    ctx: AudioContext,
    dest: GainNode,
    notes: number[],
    durSec: number,
    when: number
  ) {
    const isBoss = this.currentStage === 'boss';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBoss ? 1150 : 950, when);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, when);
    chordGain.gain.linearRampToValueAtTime(isBoss ? 0.11 : 0.095, when + Math.min(0.08, durSec * 0.15));
    chordGain.gain.exponentialRampToValueAtTime(0.0001, when + durSec);

    filter.connect(chordGain).connect(dest);
    this.sendReverb(chordGain, ctx, 0.3);

    notes.forEach((midi) => {
      const osc = ctx.createOscillator();
      osc.type = isBoss ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiHz(midi), when);
      osc.connect(filter);
      osc.start(when);
      osc.stop(when + durSec + 0.02);
    });
  }

  private triggerMusicDrums(ctx: AudioContext, dest: GainNode, code: string, when: number) {
    const isBoss = this.currentStage === 'boss' || this.currentStage === 'victory';
    const kickLevel = isBoss ? 0.34 : 0.22;

    if (code.includes('K')) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isBoss ? 128 : 108, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
      gain.gain.setValueAtTime(kickLevel, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
      osc.connect(gain).connect(dest);
      osc.start(when);
      osc.stop(when + 0.14);
    }

    if (code.includes('S')) {
      // Snare / cajon slap
      const snapDur = isBoss ? 0.13 : 0.09;
      this.playFilteredNoise(ctx, when, snapDur, 'bandpass', 1850, 950, 1.4, isBoss ? 0.18 : 0.1, dest, 0.12, 0.003);
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(isBoss ? 195 : 170, when);
      body.frequency.exponentialRampToValueAtTime(95, when + 0.06);
      bGain.gain.setValueAtTime(isBoss ? 0.14 : 0.085, when);
      bGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
      body.connect(bGain).connect(dest);
      body.start(when);
      body.stop(when + 0.08);
    }

    if (code.includes('H')) {
      this.playFilteredNoise(ctx, when, 0.04, 'highpass', 7200, 6200, 1.0, isBoss ? 0.075 : 0.045, dest, 0.05, 0.002);
    }

    if (code.includes('O')) {
      this.playFilteredNoise(ctx, when, 0.16, 'highpass', 6400, 5200, 0.8, isBoss ? 0.095 : 0.065, dest, 0.18, 0.003);
    }

    if (code.includes('T')) {
      // Heavy Taiko / crash punch on downbeats
      const taiko = ctx.createOscillator();
      const tGain = ctx.createGain();
      taiko.type = 'triangle';
      taiko.frequency.setValueAtTime(92, when);
      taiko.frequency.exponentialRampToValueAtTime(34, when + 0.28);
      tGain.gain.setValueAtTime(0.28, when);
      tGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
      taiko.connect(tGain).connect(dest);
      this.sendReverb(tGain, ctx, 0.22);
      taiko.start(when);
      taiko.stop(when + 0.32);
    }
  }

  private duckMusicForSpeech(durationMs = 2600) {
    if (!this.ctx || !this.musicMasterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setTargetAtTime(0.085 * this.currentMusicMultiplier, now, 0.08);
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
    }
    this.duckTimeout = window.setTimeout(() => {
      if (!this.ctx || !this.musicMasterGain || this.muted) return;
      this.musicMasterGain.gain.setTargetAtTime(
        this.musicBaseGain * this.currentMusicMultiplier,
        this.ctx.currentTime,
        0.25
      );
    }, durationMs);
  }

  public setCutsceneMusicLevel(multiplier: number, distantFilterHz?: number) {
    this.currentMusicMultiplier = Math.max(0, Math.min(1, multiplier));
    if (!this.ctx || !this.musicMasterGain || this.muted) return;
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
    const now = this.ctx.currentTime;
    const target = this.currentMusicMultiplier * this.musicBaseGain;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setTargetAtTime(target, now, 0.14);

    if (this.musicFilterNode) {
      const cutoff =
        distantFilterHz !== undefined
          ? distantFilterHz
          : this.currentMusicMultiplier < 0.52
          ? Math.max(360, Math.round(360 + Math.pow(this.currentMusicMultiplier / 0.52, 1.45) * 19500))
          : 22000;
      this.musicFilterNode.frequency.cancelScheduledValues(now);
      this.musicFilterNode.frequency.setTargetAtTime(cutoff, now, 0.16);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
      if (this.musicSchedulerId !== null) {
        window.clearInterval(this.musicSchedulerId);
        this.musicSchedulerId = null;
      }
      if (this.ctx && this.musicMasterGain) {
        this.musicMasterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } else {
      const ctx = this.ensureContext();
      if (ctx && this.musicMasterGain) {
        this.musicMasterGain.gain.setValueAtTime(
          this.musicBaseGain * this.currentMusicMultiplier,
          ctx.currentTime
        );
      }
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSpeechEnabled(enabled: boolean) {
    this.speechEnabled = enabled;
  }

  public isSpeechEnabled(): boolean {
    return this.speechEnabled;
  }

  public stopSpeech() {
    // Live blibbering stops automatically when DialogueTextbox finishes writing.
  }

  public playUiClick() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    if (this.musicSchedulerId === null) {
      this.startMusicLoop();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const chime = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    chime.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(1020, now + 0.045);
    chime.frequency.setValueAtTime(1360, now);

    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.35, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    chime.connect(cGain).connect(gain);
    gain.connect(out);
    osc.start(now);
    chime.start(now);
    osc.stop(now + 0.08);
    chime.stop(now + 0.08);
  }

  public playDoorTransition() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    // Soft wooden latch + warm chime sweep
    this.playFilteredNoise(ctx, now, 0.08, 'bandpass', 620, 260, 2.2, 0.12, out, 0.15);
    [523.25, 659.25].forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.25);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playFootstep(onBridge: boolean) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Grit/wood contact transient + subtle low heel thump
    this.playFilteredNoise(
      ctx,
      now,
      0.048,
      'bandpass',
      onBridge ? 1100 + Math.random() * 250 : 680 + Math.random() * 180,
      onBridge ? 520 : 280,
      1.8,
      onBridge ? 0.085 : 0.07,
      out,
      onBridge ? 0.14 : 0.05
    );

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = onBridge ? 'sine' : 'triangle';
    const base = onBridge ? 190 + Math.random() * 35 : 95 + Math.random() * 20;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.42, now + 0.05);
    gain.gain.setValueAtTime(onBridge ? 0.075 : 0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playJump() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Air lift whoosh + buoyant upward pitch sweep
    this.playFilteredNoise(ctx, now, 0.14, 'bandpass', 520, 1750, 1.5, 0.095, out, 0.12);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLand() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Gravel dust burst + deep boot thump
    this.playFilteredNoise(ctx, now, 0.085, 'lowpass', 720, 210, 1.2, 0.14, out, 0.08);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.1);
    gain.gain.setValueAtTime(0.19, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playDash() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Jet wind-slice sweep + brisk kinetic snap
    this.playFilteredNoise(ctx, now, 0.22, 'bandpass', 2400, 520, 2.1, 0.24, out, 0.22);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.15);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playMarigoldPickup(index: number) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const root = scale[index % scale.length];

    [root, root * 1.25, root * 1.5, root * 2].forEach((freq, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.35);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playTalkBlip(baseHz = 300, deepVoice = false) {
    if (this.muted || !this.speechEnabled) return;
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const jitter = 0.88 + Math.random() * 0.26;
    const freq = baseHz * jitter;
    osc.type = deepVoice ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (0.94 + Math.random() * 0.18), now + 0.048);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = deepVoice ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(deepVoice ? 580 : 1450, now);
    filter.Q.setValueAtTime(deepVoice ? 1.8 : 1.1, now);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(deepVoice ? 0.55 : 0.25, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(deepVoice ? 0.12 : 0.11, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

    osc.connect(filter);
    sub.connect(sGain).connect(filter);
    filter.connect(gain).connect(out);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.062);
    sub.stop(now + 0.062);
  }

  public playNpcVoiceChirps(baseHz: number, syllables = 4) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    for (let i = 0; i < syllables; i++) {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const pitchVar = 0.9 + Math.random() * 0.22;
      osc.frequency.setValueAtTime(baseHz * pitchVar, t);
      osc.frequency.exponentialRampToValueAtTime(baseHz * pitchVar * 1.12, t + 0.055);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.22);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  public speakDialogue(
    text: string,
    _chirpBaseHz: number,
    _pitch = 1.0,
    _rate = 0.88,
    _lang = 'en-US'
  ) {
    // Live character-by-character blibbering handled in DialogueTextbox; duck music warmly.
    this.duckMusicForSpeech(Math.min(4500, Math.max(1800, text.length * 40)));
  }

  public playRelicUnlock() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      shimmer.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      shimmer.frequency.setValueAtTime(freq * 2, t);

      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.25, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      osc.connect(gain);
      shimmer.connect(sGain).connect(gain);
      gain.connect(out);
      this.sendReverb(gain, ctx, 0.42);
      osc.start(t);
      shimmer.start(t);
      osc.stop(t + 0.75);
      shimmer.stop(t + 0.75);
    });
  }

  public playVictoryAltar() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.003, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      this.sendReverb(gain, ctx, 0.48);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 1.7);
      osc2.stop(t + 1.7);
    });
  }

  public playSwordSwing(infused: boolean, comboStep = 1) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const pitchBoost = comboStep === 3 ? 1.24 : comboStep === 2 ? 1.1 : 1.0;

    // 1. Crisp blade-through-air wind slash
    this.playFilteredNoise(
      ctx,
      now,
      infused ? 0.24 : 0.17,
      'bandpass',
      (infused ? 2600 : 1950) * pitchBoost,
      (infused ? 420 : 320) * pitchBoost,
      2.6,
      infused ? 0.32 : 0.24,
      out,
      0.24,
      0.012
    );

    // 2. Metallic steel whistle sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = infused ? 'sawtooth' : 'triangle';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(infused ? 2600 : 1600, now);

    osc.frequency.setValueAtTime((infused ? 540 : 380) * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime((infused ? 135 : 95) * pitchBoost, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(infused ? 0.18 : 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(filter).connect(gain).connect(out);
    this.sendReverb(gain, ctx, 0.16);
    osc.start(now);
    osc.stop(now + 0.19);

    // 3. Blazing flame crackle flare if Sunstone-Infused
    if (infused) {
      this.playFilteredNoise(ctx, now + 0.02, 0.24, 'lowpass', 1400, 380, 0.9, 0.22, out, 0.28, 0.018);
    }
  }

  public playSwordHit(infused: boolean) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // 1. Heavy impact sub-punch
    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(infused ? 175 : 145, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    pGain.gain.setValueAtTime(infused ? 0.34 : 0.25, now);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    punch.connect(pGain).connect(out);
    punch.start(now);
    punch.stop(now + 0.15);

    // 2. Crunch / bone-cut transient noise
    this.playFilteredNoise(
      ctx,
      now,
      0.13,
      'bandpass',
      infused ? 2200 : 1550,
      580,
      1.3,
      infused ? 0.28 : 0.2,
      out,
      0.22,
      0.003
    );

    // 3. Metallic slash ring / fiery chord bite
    const notes = infused ? [330, 660, 990] : [520, 780];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = infused ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.012);
      osc.frequency.exponentialRampToValueAtTime(f * (infused ? 0.65 : 0.72), now + 0.17);
      gain.gain.setValueAtTime(infused ? 0.11 : 0.08, now + idx * 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.22);
      osc.start(now + idx * 0.012);
      osc.stop(now + 0.19);
    });
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Deep knockback thud + urgent downward buzz
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, now);
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    tGain.gain.setValueAtTime(0.28, now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    thud.connect(filter).connect(tGain).connect(out);
    thud.start(now);
    thud.stop(now + 0.25);

    this.playFilteredNoise(ctx, now, 0.14, 'bandpass', 950, 320, 1.4, 0.24, out, 0.18, 0.003);
  }

  public playBossWave() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.42);
    sGain.gain.setValueAtTime(0.36, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    sub.connect(sGain).connect(out);
    this.sendReverb(sGain, ctx, 0.3);
    sub.start(now);
    sub.stop(now + 0.48);

    this.playFilteredNoise(ctx, now, 0.36, 'lowpass', 980, 180, 1.8, 0.26, out, 0.28, 0.01);
  }

  public playAltarInfuse() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Blazing fire whoosh + triumphant ascending chord
    this.playFilteredNoise(ctx, now, 0.65, 'bandpass', 420, 2600, 1.4, 0.28, out, 0.42, 0.04);

    const notes = [293.66, 369.99, 440, 587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, t);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      osc.connect(filter).connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.38);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  public playBossRoar() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // FM throat rattle + dual detuned titan sawtooth growl + roaring breath noise
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(28, now);
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    osc1.frequency.setValueAtTime(132, now);
    osc1.frequency.exponentialRampToValueAtTime(46, now + 0.78);
    osc2.frequency.setValueAtTime(98, now);
    osc2.frequency.exponentialRampToValueAtTime(36, now + 0.78);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.4, now);
    filter.frequency.setValueAtTime(860, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.78);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(out);
    this.sendReverb(gain, ctx, 0.42);

    this.playFilteredNoise(ctx, now + 0.02, 0.72, 'bandpass', 620, 210, 1.5, 0.24, out, 0.35, 0.06);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + 0.85);
    osc2.stop(now + 0.85);
    lfo.stop(now + 0.85);
  }

  public playBossThrowImpact() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Deep volcanic sub-boom + shattering burst
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(155, now);
    boom.frequency.exponentialRampToValueAtTime(30, now + 1.05);
    boomGain.gain.setValueAtTime(0.42, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    boom.connect(boomGain).connect(out);
    this.sendReverb(boomGain, ctx, 0.45);
    boom.start(now);
    boom.stop(now + 1.15);

    this.playFilteredNoise(ctx, now, 0.65, 'lowpass', 2400, 220, 0.9, 0.34, out, 0.4, 0.004);

    // Radiant marigold victory fanfare shimmer
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((freq, i) => {
      const t = now + 0.14 + i * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      osc.connect(g).connect(out);
      this.sendReverb(g, ctx, 0.45);
      osc.start(t);
      osc.stop(t + 1.05);
    });
  }

  public playVolcanoCrack() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Deep tectonic rumble + low brown roar
    const rumble = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const rumbleGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(68, now);
    rumble.frequency.exponentialRampToValueAtTime(26, now + 2.2);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 2.2);
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.28, now + 0.16);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);
    rumble.connect(filter).connect(rumbleGain).connect(out);
    this.sendReverb(rumbleGain, ctx, 0.35);
    rumble.start(now);
    rumble.stop(now + 2.4);

    this.playFilteredNoise(ctx, now, 2.2, 'lowpass', 420, 120, 1.1, 0.24, out, 0.3, 0.15);

    // Staggered stone fracture cracks echoing in reverb
    [0.05, 0.34, 0.72, 1.15, 1.62, 2.05].forEach((offset, idx) => {
      const t = now + offset;
      this.playFilteredNoise(ctx, t, 0.16, 'bandpass', 1800 + idx * 140, 420, 1.5, 0.22, out, 0.35, 0.003);
      const crack = ctx.createOscillator();
      const cGain = ctx.createGain();
      crack.type = idx % 2 === 0 ? 'square' : 'triangle';
      crack.frequency.setValueAtTime(320 + idx * 65, t);
      crack.frequency.exponentialRampToValueAtTime(75, t + 0.14);
      cGain.gain.setValueAtTime(0.11, t);
      cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      crack.connect(cGain).connect(out);
      crack.start(t);
      crack.stop(t + 0.18);
    });
  }

  public playHeavenlyBreakout() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Warm sub foundation + radiant celestial major-9th choir/bell swell
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130.81, now);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.22, now + 0.35);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    sub.connect(sGain).connect(out);
    sub.start(now);
    sub.stop(now + 3.5);

    const chord = [261.63, 392.0, 587.33, 659.25, 987.77, 1567.98];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const oscShimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      oscShimmer.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      oscShimmer.frequency.setValueAtTime(freq * 1.0035, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx < 3 ? 0.12 : 0.085, t + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.3);

      osc.connect(gain);
      oscShimmer.connect(gain);
      gain.connect(out);
      this.sendReverb(gain, ctx, 0.52);

      osc.start(t);
      oscShimmer.start(t);
      osc.stop(t + 3.4);
      oscShimmer.stop(t + 3.4);
    });
  }

  public playParryDeflect() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Sharp metallic clang transient + golden ring partials
    this.playFilteredNoise(ctx, now, 0.09, 'highpass', 3200, 1800, 1.2, 0.24, out, 0.3, 0.002);
    [1046.5, 1567.98, 2349.32, 3135.96].forEach((freq, idx) => {
      const t = now + idx * 0.012;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.24);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.42);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playGuardBreak() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    this.playFilteredNoise(ctx, now, 0.32, 'bandpass', 2400, 480, 0.9, 0.32, out, 0.38, 0.003);
    [280, 190, 95].forEach((freq, idx) => {
      const t = now + idx * 0.032;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.2);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.25);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playBoneClatter() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    [0, 0.045, 0.095].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = 520 + idx * 165 + Math.random() * 110;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.48, t + 0.05);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.2);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  public playAirSlam() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const boom = ctx.createOscillator();
    const gain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(190, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    boom.connect(gain).connect(out);
    this.sendReverb(gain, ctx, 0.32);
    boom.start(now);
    boom.stop(now + 0.38);

    this.playFilteredNoise(ctx, now, 0.28, 'lowpass', 1450, 220, 1.0, 0.3, out, 0.3, 0.004);
  }

  public playOrbPickup() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    [659.25, 880, 1318.5].forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.32);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playSoulCrack() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    this.playFilteredNoise(ctx, now, 0.14, 'highpass', 2800, 900, 1.8, 0.24, out, 0.4, 0.002);
    [420, 210, 95].forEach((freq, idx) => {
      const t = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, t + 0.14);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.35);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playSoulRefuseFuse() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    [329.63, 440, 659.25, 880, 1318.5].forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.003, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      this.sendReverb(gain, ctx, 0.48);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 0.88);
      osc2.stop(t + 0.88);
    });
  }

  public playLavaSplash() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Thick molten bloop + sizzling steam hiss
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.25);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.28);

    this.playFilteredNoise(ctx, now + 0.03, 0.34, 'bandpass', 3200, 1200, 1.4, 0.16, out, 0.22, 0.02);
  }

  public playTimingStarHit(stars: number) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const notes =
      stars >= 5
        ? [523.25, 659.25, 783.99, 1046.5, 1567.98]
        : stars >= 3
        ? [440, 554.37, 659.25, 880]
        : [220, 175];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.048;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = stars >= 3 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(stars >= 3 ? 0.16 : 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.35);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playBossGrabCrush() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    // Deep sub-bass squeeze thud + gritty crunch
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.3);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    sub.connect(filter).connect(subGain).connect(out);
    sub.start(now);
    sub.stop(now + 0.34);

    [0.02, 0.08, 0.14].forEach((offset, idx) => {
      const t = now + offset;
      this.playFilteredNoise(ctx, t, 0.09, 'bandpass', 1500 - idx * 240, 420, 1.8, 0.22, out, 0.2, 0.003);
      const crack = ctx.createOscillator();
      const cGain = ctx.createGain();
      crack.type = 'square';
      crack.frequency.setValueAtTime(310 - idx * 55, t);
      crack.frequency.exponentialRampToValueAtTime(68, t + 0.08);
      cGain.gain.setValueAtTime(0.14, t);
      cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      crack.connect(cGain).connect(out);
      crack.start(t);
      crack.stop(t + 0.1);
    });
  }

  public playWhisperNotOverYet() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out || this.muted || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 5 eerie breathy whispered syllables matching "It's... not... o-ver... yet..."
    const syllables = [
      { offset: 0.05, dur: 0.28, freq: 1450, pitch: 329.63 },
      { offset: 0.42, dur: 0.34, freq: 920, pitch: 293.66 },
      { offset: 0.92, dur: 0.32, freq: 1180, pitch: 349.23 },
      { offset: 1.28, dur: 0.34, freq: 980, pitch: 329.63 },
      { offset: 1.78, dur: 0.65, freq: 1580, pitch: 440.0 },
    ];

    syllables.forEach((syl) => {
      const t = now + syl.offset;
      this.playFilteredNoise(
        ctx,
        t,
        syl.dur,
        'bandpass',
        syl.freq,
        syl.freq * 0.85,
        3.2,
        0.16,
        out,
        0.55,
        syl.dur * 0.25
      );

      const tone = ctx.createOscillator();
      const tGain = ctx.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(syl.pitch, t);
      tGain.gain.setValueAtTime(0.0001, t);
      tGain.gain.linearRampToValueAtTime(0.055, t + syl.dur * 0.2);
      tGain.gain.exponentialRampToValueAtTime(0.0001, t + syl.dur * 1.15);
      tone.connect(tGain).connect(out);
      this.sendReverb(tGain, ctx, 0.55);
      tone.start(t);
      tone.stop(t + syl.dur * 1.2);
    });
  }

  public playMemoryCandleKindle(step: number) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out || this.muted) return;
    const now = ctx.currentTime;
    // Tender warm minor-9th / golden bell arpeggio scaled by diorama index (1, 2, 3)
    const chords: number[][] = [
      [440, 523.25, 659.25, 783.99], // Am7 warm joyful
      [349.23, 440, 523.25, 622.25], // F lonely mist
      [293.66, 349.23, 415.3, 554.37], // Dm obsidian vow tension
    ];
    const notes = chords[Math.max(0, Math.min(chords.length - 1, step - 1))];
    notes.forEach((hz, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(hz, t);
      harm.frequency.setValueAtTime(hz * 2, t);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.22, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);

      osc.connect(gain);
      harm.connect(hGain).connect(gain);
      gain.connect(out);
      this.sendReverb(gain, ctx, 0.45);
      osc.start(t);
      harm.start(t);
      osc.stop(t + 1.2);
      harm.stop(t + 1.2);
    });
    this.playFilteredNoise(ctx, now, 0.25, 'bandpass', 600, 1800, 1.5, 0.07, out, 0.3, 0.02);
  }

  public playSummitOfrendaLight() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out || this.muted) return;
    const now = ctx.currentTime;
    const notes = [440, 523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((hz, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(gain).connect(out);
      this.sendReverb(gain, ctx, 0.55);
      osc.start(t);
      osc.stop(t + 1.65);
    });
    this.playFilteredNoise(ctx, now, 0.65, 'bandpass', 700, 2600, 1.1, 0.1, out, 0.5, 0.05);
  }
}

export const audioEngine = new AudioEngine();
