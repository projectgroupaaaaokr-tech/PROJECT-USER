import { MusicStage } from '../types/game';

type InstrumentVoice =
  | 'guitar'
  | 'feltPiano'
  | 'bell'
  | 'marimba'
  | 'accordion'
  | 'lute'
  | 'panFlute'
  | 'chipStrings'
  | 'bossBrass'
  | 'heroSynth';

interface StageTrack {
  stepMs: number;
  voice: InstrumentVoice;
  harmonyVoice?: InstrumentVoice;
  leadGain?: number;
  harmonyGain?: number;
  padGain?: number;
  bassGain?: number;
  drumGain?: number;
  reverbWet?: number;
  melody: number[];
  harmony?: number[];
  bass: number[];
  chords: number[][];
  drums: string[];
}

interface ActiveTrackChannel {
  busGain: GainNode;
  reverbSend: GainNode;
  reverbSlotIdx: 0 | 1;
  sources: Set<AudioScheduledSourceNode>;
  alive: boolean;
}

// MIDI note -> Hz
function midiHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const STAGE_TRACKS: Record<MusicStage, StageTrack> = {
  // 1. TITLE SCREEN — Nocturnal Coco/Zelda file-select acoustic guitar & celesta stars (D minor)
  title: {
    stepMs: 280,
    voice: 'guitar',
    harmonyVoice: 'bell',
    leadGain: 0.92,
    harmonyGain: 0.44,
    padGain: 0.72,
    reverbWet: 0.34,
    melody: [
      62, 65, 69, 74, 69, 65, 69, 0,
      60, 64, 67, 72, 67, 64, 67, 0,
      58, 62, 65, 70, 69, 65, 62, 0,
      57, 61, 64, 69, 73, 69, 64, 0,
    ],
    harmony: [
      74, 0, 0, 81, 0, 77, 0, 74,
      72, 0, 0, 79, 0, 76, 0, 72,
      70, 0, 0, 77, 0, 74, 0, 70,
      69, 0, 76, 0, 73, 0, 0, 0,
    ],
    bass: [
      38, 0, 0, 45, 0, 0, 38, 0,
      36, 0, 0, 43, 0, 0, 36, 0,
      34, 0, 0, 41, 0, 0, 34, 0,
      33, 0, 0, 40, 0, 0, 45, 0,
    ],
    chords: [
      [50, 53, 57, 62], [], [], [], [], [], [], [],
      [48, 52, 55, 60], [], [], [], [], [], [], [],
      [46, 50, 53, 58], [], [], [], [], [], [], [],
      [45, 49, 52, 57], [], [], [], [], [], [], [],
    ],
    drums: [
      'K', '.', 'H', '.', 'R', '.', 'H', '.',
      'K', '.', 'H', '.', 'R', '.', 'H', 'H',
      'K', '.', 'H', '.', 'R', '.', 'H', '.',
      'K', '.', 'H', 'S', 'H', '.', 'R', '.',
    ],
  },

  // 2. PUEBLO PLAZA — Sunny vibrant Wind-Waker / Coco fiesta marimba + bright harmony guitar (G major)
  plaza: {
    stepMs: 220,
    voice: 'marimba',
    harmonyVoice: 'guitar',
    leadGain: 1.0,
    harmonyGain: 0.55,
    padGain: 0.65,
    drumGain: 0.9,
    reverbWet: 0.24,
    melody: [
      67, 71, 74, 71, 76, 74, 71, 0,
      66, 69, 74, 69, 74, 72, 69, 0,
      64, 67, 71, 67, 72, 71, 67, 71,
      60, 64, 67, 72, 71, 69, 67, 0,
      67, 74, 79, 78, 76, 74, 71, 0,
      69, 72, 76, 74, 72, 71, 69, 0,
      71, 74, 76, 79, 76, 74, 71, 67,
      69, 72, 74, 78, 79, 74, 67, 0,
    ],
    harmony: [
      55, 0, 59, 62, 0, 59, 62, 0,
      54, 0, 57, 62, 0, 57, 60, 0,
      52, 0, 55, 59, 0, 55, 59, 0,
      48, 0, 52, 55, 50, 0, 55, 0,
      55, 0, 62, 0, 59, 0, 62, 0,
      57, 0, 60, 0, 64, 0, 60, 0,
      59, 0, 62, 0, 64, 0, 59, 0,
      57, 0, 62, 0, 67, 0, 59, 0,
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 50, 47,
      50, 0, 45, 0, 50, 0, 45, 0,
      40, 0, 47, 0, 40, 0, 47, 0,
      48, 0, 43, 0, 50, 0, 43, 0,
      43, 0, 50, 0, 43, 47, 50, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
      40, 0, 47, 0, 48, 0, 43, 0,
      45, 0, 50, 0, 43, 0, 50, 0,
    ],
    chords: [
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [50, 54, 57], [], [], [], [50, 54, 57], [], [], [],
      [52, 55, 59], [], [], [], [52, 55, 59], [], [], [],
      [48, 52, 55], [], [], [], [50, 54, 57], [], [], [],
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [57, 60, 64], [], [], [], [57, 60, 64], [], [], [],
      [52, 55, 59], [], [], [], [48, 52, 55], [], [], [],
      [50, 54, 57], [], [], [], [55, 59, 62], [], [], [],
    ],
    drums: [
      'K', 'H', 'S', 'H', 'K', 'R', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'R', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'S', 'O', 'H',
    ],
  },

  // 3. SCHOOL HALLWAY — Bright, spirited bell-chimes & pizzicato corridor theme (C major / G)
  hallway: {
    stepMs: 245,
    voice: 'feltPiano',
    harmonyVoice: 'bell',
    leadGain: 0.92,
    harmonyGain: 0.48,
    padGain: 0.65,
    drumGain: 0.65,
    reverbWet: 0.28,
    melody: [
      72, 0, 76, 79, 76, 0, 74, 72,
      69, 0, 72, 76, 74, 0, 72, 0,
      65, 0, 69, 72, 74, 72, 69, 0,
      67, 71, 74, 79, 76, 74, 72, 0,
    ],
    harmony: [
      60, 64, 67, 0, 64, 67, 62, 0,
      57, 60, 64, 0, 62, 65, 60, 0,
      53, 57, 60, 0, 62, 60, 57, 0,
      55, 59, 62, 0, 64, 62, 60, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0,
      43, 0, 50, 0, 43, 0, 48, 0,
    ],
    chords: [
      [60, 64, 67], [], [], [], [], [], [], [],
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [], [], [], [],
      [55, 59, 62], [], [], [], [60, 64, 67], [], [], [],
    ],
    drums: [
      'K', '.', 'R', '.', 'S', '.', 'H', '.',
      'K', '.', 'R', '.', 'S', '.', 'H', 'H',
      'K', '.', 'R', '.', 'S', '.', 'H', '.',
      'K', '.', 'R', 'H', 'S', '.', 'O', '.',
    ],
  },

  // 4. MATH SKY-BRIDGE — Crystalline Celeste / Mario Galaxy starlight arpeggios (A minor / C major)
  math: {
    stepMs: 195,
    voice: 'bell',
    harmonyVoice: 'chipStrings',
    leadGain: 0.96,
    harmonyGain: 0.52,
    padGain: 0.72,
    drumGain: 0.75,
    reverbWet: 0.36,
    melody: [
      69, 72, 76, 81, 79, 76, 72, 76,
      65, 69, 72, 77, 76, 72, 69, 72,
      60, 64, 67, 72, 74, 72, 67, 64,
      67, 71, 74, 79, 76, 74, 71, 67,
      69, 76, 81, 84, 83, 81, 79, 76,
      65, 72, 77, 81, 79, 77, 76, 72,
      62, 65, 69, 74, 76, 74, 72, 69,
      64, 68, 71, 76, 79, 76, 72, 69,
    ],
    harmony: [
      57, 60, 64, 0, 64, 60, 57, 0,
      53, 57, 60, 0, 60, 57, 53, 0,
      48, 52, 55, 0, 55, 52, 48, 0,
      55, 59, 62, 0, 62, 59, 55, 0,
      57, 0, 64, 0, 69, 0, 64, 0,
      53, 0, 60, 0, 65, 0, 60, 0,
      50, 0, 57, 0, 62, 0, 57, 0,
      52, 0, 59, 0, 64, 0, 60, 0,
    ],
    bass: [
      45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0,
      36, 0, 43, 0, 36, 0, 43, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
      41, 0, 48, 0, 41, 0, 48, 0,
      38, 0, 45, 0, 38, 0, 45, 0,
      40, 0, 47, 0, 40, 0, 45, 0,
    ],
    chords: [
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [], [], [], [],
      [48, 52, 55], [], [], [], [], [], [], [],
      [55, 59, 62], [], [], [], [], [], [], [],
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [], [], [], [],
      [50, 53, 57], [], [], [], [], [], [], [],
      [52, 56, 59], [], [], [], [], [], [], [],
    ],
    drums: [
      'K', '.', 'H', '.', 'S', '.', 'H', 'R',
      'K', '.', 'H', '.', 'S', '.', 'H', 'H',
      'K', '.', 'H', '.', 'S', '.', 'H', 'R',
      'K', '.', 'H', 'H', 'S', '.', 'O', '.',
    ],
  },

  // 5. ENGLISH STORYBOOK CHRONICLE — Heartwarming Undertale "Home" / Ghibli felt piano + pan flute (F major)
  english: {
    stepMs: 310,
    voice: 'feltPiano',
    harmonyVoice: 'panFlute',
    leadGain: 0.96,
    harmonyGain: 0.62,
    padGain: 0.75,
    drumGain: 0.45,
    reverbWet: 0.36,
    melody: [
      65, 69, 72, 77, 76, 72, 69, 0,
      62, 65, 69, 74, 72, 69, 65, 0,
      58, 62, 65, 70, 69, 65, 62, 0,
      60, 64, 67, 72, 74, 72, 67, 0,
    ],
    harmony: [
      77, 0, 0, 81, 0, 79, 77, 0,
      74, 0, 0, 77, 0, 76, 74, 0,
      70, 0, 0, 74, 0, 72, 70, 0,
      72, 0, 76, 0, 79, 0, 76, 0,
    ],
    bass: [
      41, 0, 48, 0, 41, 0, 48, 0,
      38, 0, 45, 0, 38, 0, 45, 0,
      34, 0, 41, 0, 34, 0, 41, 0,
      36, 0, 43, 0, 36, 0, 43, 0,
    ],
    chords: [
      [53, 57, 60], [], [], [], [], [], [], [],
      [50, 53, 57], [], [], [], [], [], [], [],
      [46, 50, 53], [], [], [], [], [], [], [],
      [48, 52, 55], [], [], [], [], [], [], [],
    ],
    drums: [
      'K', '.', '.', 'H', 'R', '.', 'H', '.',
      'K', '.', '.', 'H', 'R', '.', 'H', '.',
      'K', '.', '.', 'H', 'R', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', '.',
    ],
  },

  // 6. CHEMISTRY CRUCIBLE & LAB — Curious Zelda potion-shop marimba + bubbling beaker bell bounce (C Dorian)
  chemistry: {
    stepMs: 215,
    voice: 'marimba',
    harmonyVoice: 'bell',
    leadGain: 0.94,
    harmonyGain: 0.65,
    padGain: 0.58,
    drumGain: 0.82,
    reverbWet: 0.28,
    melody: [
      60, 63, 67, 69, 70, 69, 67, 63,
      62, 65, 69, 70, 72, 70, 69, 65,
      60, 67, 72, 75, 74, 72, 70, 67,
      65, 67, 69, 74, 72, 70, 67, 0,
    ],
    harmony: [
      72, 0, 75, 0, 79, 0, 75, 0,
      74, 0, 77, 0, 81, 0, 77, 0,
      72, 0, 79, 0, 82, 0, 79, 0,
      77, 0, 81, 0, 79, 74, 72, 0,
    ],
    bass: [
      36, 0, 43, 36, 48, 0, 43, 0,
      38, 0, 45, 38, 50, 0, 45, 0,
      36, 0, 43, 36, 48, 0, 43, 0,
      41, 0, 43, 0, 48, 0, 43, 0,
    ],
    chords: [
      [48, 51, 55, 57], [], [], [], [48, 51, 55, 57], [], [], [],
      [50, 53, 57, 58], [], [], [], [50, 53, 57, 58], [], [], [],
      [48, 51, 55, 58], [], [], [], [48, 51, 55, 58], [], [], [],
      [53, 57, 60], [], [55, 58, 62], [], [48, 51, 55], [], [], [],
    ],
    drums: [
      'K', 'R', 'H', 'S', 'K', 'R', 'H', 'R',
      'K', 'R', 'H', 'S', 'K', 'K', 'O', 'R',
      'K', 'R', 'H', 'S', 'K', 'R', 'H', 'R',
      'K', 'S', 'H', 'R', 'K', 'S', 'O', 'H',
    ],
  },

  // 7. FRENCH BROADCAST CAFÉ — Authentic Parisian 3/4 Musette Accordion Waltz (C major / A minor)
  french: {
    stepMs: 265,
    voice: 'accordion',
    harmonyVoice: 'guitar',
    leadGain: 0.9,
    harmonyGain: 0.5,
    padGain: 0.72,
    drumGain: 0.68,
    reverbWet: 0.28,
    melody: [
      72, 76, 79, 76, 79, 76,
      74, 77, 81, 77, 74, 0,
      69, 72, 76, 72, 76, 72,
      71, 74, 79, 76, 74, 0,
      72, 76, 84, 83, 81, 79,
      77, 74, 77, 81, 79, 0,
      76, 72, 76, 79, 76, 72,
      74, 71, 74, 76, 72, 0,
    ],
    harmony: [
      0, 64, 67, 0, 64, 67,
      0, 65, 69, 0, 65, 69,
      0, 64, 69, 0, 64, 69,
      0, 62, 67, 0, 62, 67,
      0, 64, 67, 0, 64, 67,
      0, 65, 69, 0, 65, 69,
      0, 64, 67, 0, 64, 67,
      0, 62, 67, 0, 64, 0,
    ],
    bass: [
      48, 0, 0, 43, 0, 0,
      50, 0, 0, 45, 0, 0,
      45, 0, 0, 40, 0, 0,
      43, 0, 0, 50, 0, 0,
      48, 0, 0, 43, 0, 0,
      41, 0, 0, 45, 0, 0,
      48, 0, 0, 45, 0, 0,
      43, 0, 0, 48, 0, 0,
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

  // 8. GERMAN INTERVIEW STUDIO — Baroque chamber lute & cello counterpoint (D major / B minor)
  german: {
    stepMs: 245,
    voice: 'lute',
    harmonyVoice: 'feltPiano',
    leadGain: 0.94,
    harmonyGain: 0.54,
    padGain: 0.68,
    drumGain: 0.6,
    reverbWet: 0.3,
    melody: [
      74, 69, 66, 69, 74, 76, 78, 74,
      71, 66, 62, 66, 71, 74, 73, 69,
      67, 71, 74, 79, 78, 76, 74, 0,
      69, 73, 76, 81, 79, 76, 73, 69,
      78, 74, 71, 74, 79, 78, 76, 74,
      73, 69, 66, 69, 74, 73, 71, 69,
      67, 71, 74, 78, 76, 74, 73, 69,
      74, 69, 66, 62, 66, 69, 74, 0,
    ],
    harmony: [
      62, 0, 66, 0, 69, 0, 66, 0,
      59, 0, 62, 0, 66, 0, 64, 0,
      55, 0, 59, 0, 62, 0, 59, 0,
      57, 0, 61, 0, 64, 0, 61, 0,
      66, 0, 62, 0, 67, 0, 64, 0,
      61, 0, 57, 0, 62, 0, 59, 0,
      55, 0, 59, 0, 61, 0, 64, 0,
      62, 0, 57, 0, 54, 0, 62, 0,
    ],
    bass: [
      38, 0, 45, 0, 38, 0, 45, 0,
      47, 0, 42, 0, 47, 0, 42, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
      38, 0, 47, 0, 43, 0, 45, 0,
      42, 0, 49, 0, 47, 0, 45, 0,
      43, 0, 47, 0, 45, 0, 45, 0,
      38, 0, 45, 0, 38, 0, 38, 0,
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

  // 9. SOCIAL STUDIES AIRPORT & WORLD VOYAGE — Sweeping Zelda Great-Sea / Chrono pan-flute & horn (E minor -> G major)
  social_studies: {
    stepMs: 225,
    voice: 'panFlute',
    harmonyVoice: 'guitar',
    leadGain: 0.96,
    harmonyGain: 0.56,
    padGain: 0.78,
    drumGain: 0.85,
    reverbWet: 0.34,
    melody: [
      64, 0, 71, 74, 72, 71, 69, 67,
      64, 0, 67, 71, 69, 0, 67, 66,
      67, 0, 74, 79, 78, 76, 74, 71,
      72, 74, 76, 79, 78, 74, 71, 0,
    ],
    harmony: [
      52, 59, 64, 0, 60, 59, 57, 0,
      52, 55, 59, 0, 57, 54, 55, 0,
      55, 62, 67, 0, 66, 64, 62, 0,
      60, 62, 64, 0, 62, 57, 59, 0,
    ],
    bass: [
      40, 0, 47, 0, 40, 0, 47, 0,
      40, 0, 47, 0, 38, 0, 43, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
      48, 0, 43, 0, 50, 0, 47, 0,
    ],
    chords: [
      [52, 55, 59], [], [], [], [52, 55, 59], [], [], [],
      [52, 55, 59], [], [], [], [50, 54, 57], [], [], [],
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [48, 52, 55], [], [], [], [50, 54, 57], [], [], [],
    ],
    drums: [
      'K', '.', 'R', 'H', 'S', '.', 'K', 'R',
      'K', 'H', 'S', '.', 'K', 'K', 'O', 'H',
      'K', '.', 'R', 'H', 'S', '.', 'K', 'R',
      'KT', 'H', 'S', 'H', 'K', 'S', 'O', '.',
    ],
  },

  // 10. SUBJECT CLEAR CUTSCENE — Uplifting Zelda seal-awakening celesta + warm strings (G -> D)
  subject_cutscene: {
    stepMs: 250,
    voice: 'bell',
    harmonyVoice: 'chipStrings',
    leadGain: 0.96,
    harmonyGain: 0.68,
    padGain: 0.85,
    drumGain: 0.55,
    reverbWet: 0.4,
    melody: [
      67, 71, 74, 79, 78, 74, 76, 0,
      72, 76, 79, 83, 81, 79, 78, 0,
      76, 79, 83, 86, 84, 83, 79, 0,
      74, 78, 81, 86, 83, 79, 74, 0,
    ],
    harmony: [
      55, 59, 62, 0, 66, 62, 64, 0,
      60, 64, 67, 0, 69, 67, 66, 0,
      64, 67, 71, 0, 72, 71, 67, 0,
      62, 66, 69, 0, 67, 62, 59, 0,
    ],
    bass: [
      43, 0, 50, 0, 42, 0, 40, 0,
      48, 0, 55, 0, 45, 0, 50, 0,
      40, 0, 47, 0, 48, 0, 43, 0,
      38, 0, 45, 0, 43, 0, 50, 0,
    ],
    chords: [
      [55, 59, 62], [], [], [], [54, 57, 62], [], [], [],
      [60, 64, 67], [], [], [], [57, 62, 66], [], [], [],
      [52, 55, 59], [], [], [], [60, 64, 67], [], [], [],
      [50, 54, 57], [], [], [], [55, 59, 62], [], [], [],
    ],
    drums: [
      'KT', '.', 'H', '.', 'R', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'O', '.',
    ],
  },

  // 11. BARRIO CARNIVAL SIDE-QUESTS — Bouncy arcade mariachi-marimba festival bounce
  side_quest: {
    stepMs: 185,
    voice: 'marimba',
    harmonyVoice: 'accordion',
    leadGain: 0.96,
    harmonyGain: 0.48,
    padGain: 0.6,
    drumGain: 0.92,
    reverbWet: 0.22,
    melody: [
      72, 76, 79, 76, 81, 79, 76, 72,
      74, 77, 81, 77, 79, 76, 74, 0,
      72, 76, 79, 84, 83, 81, 79, 76,
      74, 77, 79, 83, 84, 79, 76, 0,
    ],
    harmony: [
      60, 0, 64, 0, 65, 0, 64, 0,
      62, 0, 65, 0, 67, 0, 62, 0,
      60, 0, 64, 0, 69, 0, 67, 0,
      65, 0, 67, 0, 72, 0, 64, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0,
      50, 0, 43, 0, 50, 0, 43, 0,
      48, 0, 55, 0, 45, 0, 52, 0,
      41, 0, 43, 0, 48, 0, 55, 0,
    ],
    chords: [
      [60, 64, 67], [], [], [], [60, 64, 67], [], [], [],
      [53, 57, 62], [], [], [], [55, 59, 62], [], [], [],
      [60, 64, 67], [], [], [], [57, 60, 64], [], [], [],
      [53, 57, 60], [], [55, 59, 62], [], [60, 64, 67], [], [], [],
    ],
    drums: [
      'K', 'R', 'S', 'H', 'K', 'R', 'S', 'H',
      'K', 'H', 'S', 'R', 'K', 'K', 'S', 'O',
    ],
  },

  // 12. PRE-BOSS ECLIPSE PANIC & CALDERA SUBMERSION — Ominous dark volcanic organ & brass dread (D dim / Phrygian)
  boss_pre_panic: {
    stepMs: 210,
    voice: 'bossBrass',
    harmonyVoice: 'chipStrings',
    leadGain: 0.88,
    harmonyGain: 0.56,
    padGain: 0.9,
    drumGain: 1.0,
    reverbWet: 0.36,
    melody: [
      50, 0, 0, 53, 51, 0, 50, 0,
      46, 0, 0, 50, 49, 0, 45, 0,
      50, 0, 57, 56, 53, 0, 51, 50,
      49, 0, 52, 55, 57, 0, 50, 0,
    ],
    harmony: [
      62, 62, 0, 65, 63, 0, 62, 0,
      58, 58, 0, 62, 61, 0, 57, 0,
      62, 0, 69, 68, 65, 0, 63, 62,
      61, 0, 64, 67, 69, 0, 62, 0,
    ],
    bass: [
      38, 0, 38, 0, 39, 0, 38, 0,
      34, 0, 34, 0, 37, 0, 33, 0,
      38, 0, 38, 0, 41, 0, 39, 0,
      37, 0, 40, 0, 45, 0, 38, 0,
    ],
    chords: [
      [50, 53, 56], [], [], [], [51, 55, 58], [], [], [],
      [46, 50, 53], [], [], [], [45, 49, 52], [], [], [],
    ],
    drums: [
      'KT', '.', 'K', '.', 'KT', '.', 'S', '.',
      'KT', '.', 'K', 'K', 'KT', 'S', 'O', '.',
    ],
  },

  // 13. BOSS PHASE 1 — El Rey Calavera Throne Siege: Furious D Phrygian-Dominant metal brass + counter-synth
  boss: {
    stepMs: 145,
    voice: 'bossBrass',
    harmonyVoice: 'chipStrings',
    leadGain: 1.0,
    harmonyGain: 0.62,
    padGain: 0.72,
    bassGain: 1.05,
    drumGain: 1.05,
    reverbWet: 0.24,
    melody: [
      62, 62, 74, 69, 68, 67, 65, 62,
      65, 67, 62, 62, 74, 69, 68, 67,
      58, 58, 70, 69, 67, 65, 63, 61,
      62, 65, 69, 74, 76, 74, 70, 69,
      62, 69, 70, 69, 65, 69, 63, 62,
      60, 63, 67, 70, 69, 67, 65, 63,
      58, 62, 65, 70, 74, 70, 69, 65,
      64, 69, 73, 76, 74, 73, 70, 69,
    ],
    harmony: [
      50, 0, 62, 0, 56, 0, 53, 50,
      53, 0, 50, 0, 62, 0, 56, 55,
      46, 0, 58, 0, 55, 0, 51, 49,
      50, 53, 57, 62, 64, 62, 58, 57,
      50, 57, 58, 57, 53, 57, 51, 50,
      48, 51, 55, 58, 57, 55, 53, 51,
      46, 50, 53, 58, 62, 58, 57, 53,
      52, 57, 61, 64, 62, 61, 58, 57,
    ],
    bass: [
      38, 38, 50, 38, 38, 50, 39, 51,
      38, 38, 50, 38, 41, 53, 40, 52,
      34, 34, 46, 34, 36, 48, 37, 49,
      38, 50, 41, 53, 45, 57, 43, 55,
      38, 38, 50, 38, 41, 53, 39, 51,
      36, 36, 48, 36, 43, 55, 39, 51,
      34, 34, 46, 34, 46, 58, 41, 53,
      40, 52, 45, 57, 45, 57, 43, 55,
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

  // 14. REFUSAL FLASHBACK & 7-TEACHER MEMORY CHORUS — Heartfelt Undertale "His Theme / Memory" music-box + choir strings
  flashback: {
    stepMs: 285,
    voice: 'bell',
    harmonyVoice: 'feltPiano',
    leadGain: 0.94,
    harmonyGain: 0.72,
    padGain: 0.92,
    drumGain: 0.35,
    reverbWet: 0.44,
    melody: [
      69, 76, 74, 69, 72, 74, 76, 0,
      69, 76, 74, 69, 72, 74, 79, 0,
      69, 76, 74, 69, 72, 76, 81, 79,
      76, 74, 72, 74, 76, 74, 72, 69,
    ],
    harmony: [
      57, 64, 62, 57, 60, 62, 64, 0,
      53, 60, 62, 57, 60, 62, 67, 0,
      55, 64, 62, 59, 60, 64, 69, 67,
      64, 62, 60, 62, 64, 62, 60, 57,
    ],
    bass: [
      41, 0, 48, 0, 41, 0, 48, 0,
      43, 0, 50, 0, 43, 0, 50, 0,
      45, 0, 52, 0, 45, 0, 52, 0,
      40, 0, 47, 0, 41, 0, 48, 0,
    ],
    chords: [
      [53, 57, 60, 64], [], [], [], [], [], [], [],
      [55, 59, 62, 67], [], [], [], [], [], [], [],
      [57, 60, 64, 69], [], [], [], [], [], [], [],
      [52, 55, 59, 64], [], [], [], [53, 57, 60, 64], [], [], [],
    ],
    drums: [
      'K', '.', '.', '.', '.', '.', 'H', '.',
      'K', '.', '.', '.', 'R', '.', 'H', '.',
    ],
  },

  // 15. AWAKENED PHASE 2 — Undertale "Hopes & Dreams" style soaring heroic synth + blazing triumphant harmony!
  boss_ascension: {
    stepMs: 142,
    voice: 'heroSynth',
    harmonyVoice: 'chipStrings',
    leadGain: 1.0,
    harmonyGain: 0.72,
    padGain: 0.76,
    bassGain: 1.0,
    drumGain: 1.05,
    reverbWet: 0.28,
    melody: [
      74, 0, 76, 79, 81, 0, 79, 76,
      74, 72, 74, 76, 79, 0, 74, 0,
      76, 0, 79, 81, 83, 0, 81, 79,
      81, 79, 76, 74, 79, 0, 76, 0,
      86, 0, 84, 83, 81, 0, 79, 76,
      79, 0, 81, 83, 84, 83, 81, 79,
      74, 76, 79, 83, 86, 84, 83, 81,
      79, 76, 74, 76, 79, 0, 86, 0,
    ],
    harmony: [
      62, 67, 69, 71, 74, 71, 69, 67,
      60, 64, 67, 69, 72, 69, 67, 64,
      64, 67, 71, 74, 76, 74, 71, 67,
      62, 66, 69, 74, 71, 67, 64, 62,
      74, 79, 81, 79, 76, 72, 69, 67,
      67, 71, 74, 76, 79, 76, 74, 71,
      60, 64, 67, 72, 74, 72, 69, 66,
      67, 71, 74, 71, 67, 71, 74, 79,
    ],
    bass: [
      43, 43, 55, 43, 43, 55, 43, 55,
      48, 48, 60, 48, 48, 60, 48, 60,
      40, 40, 52, 40, 40, 52, 40, 52,
      38, 38, 50, 38, 43, 55, 43, 55,
      48, 48, 60, 48, 45, 45, 57, 45,
      43, 43, 55, 43, 40, 40, 52, 40,
      48, 48, 60, 48, 38, 38, 50, 38,
      43, 43, 55, 43, 43, 55, 50, 55,
    ],
    chords: [
      [55, 59, 62], [], [], [], [55, 59, 62], [], [], [],
      [60, 64, 67], [], [], [], [60, 64, 67], [], [], [],
      [52, 55, 59], [], [], [], [52, 55, 59], [], [], [],
      [50, 54, 57], [], [], [], [55, 59, 62], [], [], [],
    ],
    drums: [
      'KT', 'H', 'KS', 'H', 'K', 'H', 'KS', 'O',
      'K', 'K', 'KS', 'H', 'K', 'H', 'KS', 'O',
      'KT', 'H', 'KS', 'H', 'K', 'K', 'KS', 'O',
      'K', 'S', 'KS', 'S', 'KT', 'S', 'KT', 'O',
    ],
  },

  // 16. EL CAMINO DEL OLVIDO (Playable Memory Realm) — Hollow-Knight / Celeste sparse crystalline celesta + felt piano
  memory_realm: {
    stepMs: 360,
    voice: 'bell',
    harmonyVoice: 'feltPiano',
    leadGain: 0.85,
    harmonyGain: 0.68,
    padGain: 0.78,
    drumGain: 0.25,
    reverbWet: 0.48,
    melody: [
      76, 0, 72, 0, 74, 0, 69, 0,
      71, 0, 72, 76, 74, 0, 0, 0,
      72, 0, 69, 0, 67, 0, 64, 0,
      65, 0, 69, 72, 71, 0, 0, 0,
    ],
    harmony: [
      57, 64, 69, 0, 64, 0, 57, 0,
      53, 60, 65, 0, 62, 0, 55, 0,
      48, 55, 60, 0, 55, 0, 48, 0,
      50, 57, 62, 0, 52, 56, 59, 0,
    ],
    bass: [
      45, 0, 0, 0, 52, 0, 0, 0,
      41, 0, 0, 0, 43, 0, 0, 0,
      36, 0, 0, 0, 43, 0, 0, 0,
      38, 0, 0, 0, 40, 0, 0, 0,
    ],
    chords: [
      [57, 60, 64], [], [], [], [], [], [], [],
      [53, 57, 60], [], [], [], [55, 59, 62], [], [], [],
      [48, 52, 55], [], [], [], [], [], [], [],
      [50, 53, 57], [], [], [], [52, 56, 59], [], [], [],
    ],
    drums: [
      '.', '.', '.', '.', '.', '.', 'H', '.',
      '.', '.', '.', '.', '.', '.', 'H', '.',
    ],
  },

  // 17. MATEO'S BACKSTORY LAMENT — Tender solo acoustic guitar + felt piano duet (A minor -> D minor)
  lament: {
    stepMs: 365,
    voice: 'guitar',
    harmonyVoice: 'feltPiano',
    leadGain: 0.9,
    harmonyGain: 0.65,
    padGain: 0.78,
    drumGain: 0.25,
    reverbWet: 0.44,
    melody: [
      69, 0, 72, 76, 74, 72, 71, 69,
      65, 0, 69, 72, 71, 69, 67, 64,
      62, 0, 65, 69, 67, 65, 64, 62,
      64, 0, 68, 71, 72, 71, 69, 0,
    ],
    harmony: [
      57, 64, 0, 60, 0, 64, 0, 0,
      53, 60, 0, 57, 0, 60, 0, 0,
      50, 57, 0, 53, 0, 57, 0, 0,
      52, 59, 0, 56, 0, 59, 57, 0,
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
    ],
  },

  // 18. DAWN VICTORY FANFARE — Radiant golden marigold celebration ensemble (C major)
  victory: {
    stepMs: 205,
    voice: 'marimba',
    harmonyVoice: 'heroSynth',
    leadGain: 0.98,
    harmonyGain: 0.62,
    padGain: 0.78,
    drumGain: 0.95,
    reverbWet: 0.3,
    melody: [
      72, 76, 79, 84, 79, 76,
      74, 79, 83, 86, 83, 79,
      76, 81, 84, 88, 84, 81,
      77, 81, 84, 89, 86, 84,
      79, 83, 86, 91, 86, 83,
      76, 81, 84, 88, 84, 79,
      77, 81, 84, 86, 83, 79,
      84, 0, 79, 83, 84, 0,
    ],
    harmony: [
      60, 0, 67, 72, 0, 67,
      62, 0, 67, 71, 0, 67,
      64, 0, 69, 72, 0, 69,
      65, 0, 69, 72, 67, 71,
      67, 0, 71, 74, 0, 71,
      64, 0, 69, 72, 0, 67,
      65, 0, 69, 67, 71, 67,
      72, 0, 67, 71, 72, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 55,
      43, 0, 50, 0, 43, 50,
      45, 0, 52, 0, 45, 52,
      41, 0, 48, 0, 43, 55,
      43, 0, 50, 0, 43, 50,
      45, 0, 52, 0, 45, 52,
      41, 0, 48, 43, 50, 43,
      48, 0, 43, 50, 48, 0,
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
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private musicFilterNode: BiquadFilterNode | null = null;
  private musicCutsceneGain: GainNode | null = null;
  private speechDuckGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;

  // Dual ping-pong convolvers exclusively for music (prevents reverb tails from bleeding across stage swaps!)
  private musicReverbSlots: [ConvolverNode, ConvolverNode] | null = null;
  private musicReverbReturns: [GainNode, GainNode] | null = null;
  private activeReverbSlot: 0 | 1 = 0;

  // Dedicated SFX reverb
  private sfxReverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private speechEnabled = true;
  private currentStage: MusicStage = 'title';
  private activeTrack: ActiveTrackChannel | null = null;
  private musicSchedulerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  private duckTimeout: number | null = null;
  private musicBaseGain = 0.25;
  private currentMusicMultiplier = 1.0;
  private lastCutsceneMultiplier = 1.0;
  private lastCutsceneFilterHz = 22000;

  // Cooldown guards & cutscene voice tracking so SFX/dialogue never stack awkwardly
  private lastTalkBlipAt = 0;
  private lastFootstepAt = 0;
  private activeCutsceneSources = new Set<AudioScheduledSourceNode>();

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

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.16, ctx.currentTime);
      comp.connect(ctx.destination);
      this.masterCompressor = comp;

      // Serial music bus: Track -> CutsceneGain -> SpeechDuckGain -> MusicMasterGain -> MusicFilter -> Compressor
      const mFilter = ctx.createBiquadFilter();
      mFilter.type = 'lowpass';
      mFilter.Q.setValueAtTime(0.65, ctx.currentTime);
      mFilter.frequency.setValueAtTime(this.lastCutsceneFilterHz, ctx.currentTime);
      mFilter.connect(comp);
      this.musicFilterNode = mFilter;

      const mGain = ctx.createGain();
      mGain.gain.setValueAtTime(this.musicBaseGain, ctx.currentTime);
      mGain.connect(mFilter);
      this.musicMasterGain = mGain;

      const duckGain = ctx.createGain();
      duckGain.gain.setValueAtTime(1.0, ctx.currentTime);
      duckGain.connect(mGain);
      this.speechDuckGain = duckGain;

      const cutsceneGain = ctx.createGain();
      cutsceneGain.gain.setValueAtTime(this.currentMusicMultiplier, ctx.currentTime);
      cutsceneGain.connect(duckGain);
      this.musicCutsceneGain = cutsceneGain;

      // SFX bus
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.95, ctx.currentTime);
      sGain.connect(comp);
      this.sfxMasterGain = sGain;

      // Pre-baked Stereo Hall Impulse Response helper
      const buildIrBuffer = (seconds: number) => {
        const irLen = Math.floor(ctx.sampleRate * seconds);
        const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const chData = irBuf.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < irLen; i++) {
            const decay = Math.pow(1 - i / irLen, 2.8);
            const white = Math.random() * 2 - 1;
            lp = lp * 0.62 + white * 0.38;
            chData[i] = lp * decay * 0.52;
          }
        }
        return irBuf;
      };

      const musicIr = buildIrBuffer(1.15);
      const convA = ctx.createConvolver();
      convA.buffer = musicIr;
      const retA = ctx.createGain();
      retA.gain.setValueAtTime(1.0, ctx.currentTime);
      convA.connect(retA).connect(cutsceneGain);

      const convB = ctx.createConvolver();
      convB.buffer = musicIr;
      const retB = ctx.createGain();
      retB.gain.setValueAtTime(0, ctx.currentTime);
      convB.connect(retB).connect(cutsceneGain);

      this.musicReverbSlots = [convA, convB];
      this.musicReverbReturns = [retA, retB];

      // Dedicated SFX Reverb
      const sfxConv = ctx.createConvolver();
      sfxConv.buffer = buildIrBuffer(1.2);
      const sfxRevRet = ctx.createGain();
      sfxRevRet.gain.setValueAtTime(0.26, ctx.currentTime);
      sfxConv.connect(sfxRevRet).connect(comp);
      this.sfxReverbNode = sfxConv;

      // Cached 2-second white noise buffer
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

  private registerTrackSource(track: ActiveTrackChannel, node: AudioScheduledSourceNode) {
    track.sources.add(node);
    node.onended = () => {
      track.sources.delete(node);
    };
  }

  private sendMusicReverb(src: AudioNode, track: ActiveTrackChannel, ctx: AudioContext, amount: number) {
    if (amount <= 0 || !track.alive) return;
    const send = ctx.createGain();
    send.gain.setValueAtTime(amount, ctx.currentTime);
    src.connect(send);
    send.connect(track.reverbSend);
  }

  private sendSfxReverb(src: AudioNode, ctx: AudioContext, amount: number) {
    if (!this.sfxReverbNode || amount <= 0) return;
    const send = ctx.createGain();
    send.gain.setValueAtTime(amount, ctx.currentTime);
    src.connect(send);
    send.connect(this.sfxReverbNode);
  }

  private teardownActiveTrack(fadeSec = 0.055) {
    const old = this.activeTrack;
    if (!old || !this.ctx) {
      this.activeTrack = null;
      return;
    }
    this.activeTrack = null;
    old.alive = false;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const stopAt = now + fadeSec;

    try {
      old.busGain.gain.cancelScheduledValues(now);
      old.busGain.gain.setValueAtTime(Math.max(0.0001, old.busGain.gain.value), now);
      old.busGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

      old.reverbSend.gain.cancelScheduledValues(now);
      old.reverbSend.gain.setValueAtTime(Math.max(0.0001, old.reverbSend.gain.value), now);
      old.reverbSend.gain.exponentialRampToValueAtTime(0.0001, stopAt);

      if (this.musicReverbReturns) {
        const ret = this.musicReverbReturns[old.reverbSlotIdx];
        ret.gain.cancelScheduledValues(now);
        ret.gain.setValueAtTime(Math.max(0.0001, ret.gain.value), now);
        ret.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      }
    } catch {
      // ignore ramp race
    }

    old.sources.forEach((node) => {
      try {
        node.stop(stopAt + 0.008);
      } catch {
        // already stopped
      }
    });

    window.setTimeout(() => {
      try {
        old.busGain.disconnect();
        old.reverbSend.disconnect();
      } catch {
        // ignore
      }
      old.sources.clear();
    }, Math.ceil((fadeSec + 0.04) * 1000));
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
    attack = 0.006,
    track?: ActiveTrackChannel,
    registerCutscene?: boolean
  ) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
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
    if (reverbSend > 0) {
      if (track) {
        this.sendMusicReverb(gain, track, ctx, reverbSend);
      } else {
        this.sendSfxReverb(gain, ctx, reverbSend);
      }
    }

    if (track) {
      this.registerTrackSource(track, src);
    }
    if (registerCutscene) {
      this.activeCutsceneSources.add(src);
      src.onended = () => this.activeCutsceneSources.delete(src);
    }

    src.start(startTime, offset);
    src.stop(startTime + durSec + 0.025);
  }

  public unlockAndStartMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    if (this.musicSchedulerId === null || !this.activeTrack) {
      this.startMusicLoop();
    }
  }

  public setMusicStage(stage: MusicStage) {
    if (this.currentStage === stage && this.musicSchedulerId !== null && this.activeTrack) return;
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

  private createFreshTrackChannel(ctx: AudioContext): ActiveTrackChannel | null {
    if (!this.musicCutsceneGain || !this.musicReverbSlots || !this.musicReverbReturns) return null;

    const slotIdx: 0 | 1 = this.activeReverbSlot === 0 ? 1 : 0;
    this.activeReverbSlot = slotIdx;

    const now = ctx.currentTime;
    const wetRet = this.musicReverbReturns[slotIdx];
    wetRet.gain.cancelScheduledValues(now);
    wetRet.gain.setValueAtTime(0.95, now);

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, now);
    busGain.gain.linearRampToValueAtTime(1.0, now + 0.045);
    busGain.connect(this.musicCutsceneGain);

    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(STAGE_TRACKS[this.currentStage].reverbWet ?? 0.28, now);
    reverbSend.connect(this.musicReverbSlots[slotIdx]);

    const channel: ActiveTrackChannel = {
      busGain,
      reverbSend,
      reverbSlotIdx: slotIdx,
      sources: new Set(),
      alive: true,
    };
    this.activeTrack = channel;
    return channel;
  }

  private startMusicLoop() {
    if (this.musicSchedulerId !== null) {
      window.clearInterval(this.musicSchedulerId);
      this.musicSchedulerId = null;
    }
    // Tear down any previous stage's active nodes + reverb slot so ZERO audio overlaps!
    this.teardownActiveTrack(0.055);
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const trackChannel = this.createFreshTrackChannel(ctx);
    if (!trackChannel) return;

    this.nextNoteTime = ctx.currentTime + 0.055;
    const scheduleAheadTime = 0.14;

    const scheduler = () => {
      if (this.muted || !trackChannel.alive) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx || audioCtx.state !== 'running') return;

      if (this.nextNoteTime < audioCtx.currentTime - 0.14) {
        this.nextNoteTime = audioCtx.currentTime + 0.025;
      }

      const t = STAGE_TRACKS[this.currentStage];
      const stepSec = t.stepMs / 1000;

      while (this.nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
        const len = t.melody.length;
        const idx = this.stepIndex % len;

        const mNote = t.melody[idx];
        const hNote = t.harmony ? t.harmony[idx % t.harmony.length] : 0;
        const bNote = t.bass[idx % t.bass.length];
        const chord = t.chords[idx % t.chords.length];
        const drum = t.drums[idx % t.drums.length];

        if (mNote > 0) {
          this.triggerMusicVoice(
            audioCtx,
            trackChannel,
            midiHz(mNote),
            t.voice,
            stepSec,
            this.nextNoteTime,
            t.leadGain ?? 0.95
          );
        }
        if (hNote > 0 && t.harmonyVoice) {
          this.triggerMusicVoice(
            audioCtx,
            trackChannel,
            midiHz(hNote),
            t.harmonyVoice,
            stepSec * 1.15,
            this.nextNoteTime,
            t.harmonyGain ?? 0.5
          );
        }
        if (bNote > 0) {
          this.triggerMusicBass(
            audioCtx,
            trackChannel,
            midiHz(bNote),
            stepSec * 1.45,
            this.nextNoteTime,
            t.bassGain ?? 1.0
          );
        }
        if (chord && chord.length > 0) {
          this.triggerMusicPadChord(
            audioCtx,
            trackChannel,
            chord,
            stepSec * 3.8,
            this.nextNoteTime,
            t.padGain ?? 0.72
          );
        }
        if (drum && drum !== '.') {
          this.triggerMusicDrums(
            audioCtx,
            trackChannel,
            drum,
            this.nextNoteTime,
            t.drumGain ?? 0.8
          );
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
    track: ActiveTrackChannel,
    freq: number,
    voice: InstrumentVoice,
    durSec: number,
    when: number,
    levelScale = 1.0
  ) {
    const dest = track.busGain;
    const gain = ctx.createGain();

    if (voice === 'guitar') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 2, when);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.16, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, when);
      filter.frequency.exponentialRampToValueAtTime(780, when + durSec * 1.15);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.28 * levelScale, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.45);

      osc1.connect(filter);
      osc2.connect(g2).connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.25);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + durSec * 1.5);
      osc2.stop(when + durSec * 1.5);
      return;
    }

    if (voice === 'feltPiano') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.0025, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1750, when);
      filter.frequency.exponentialRampToValueAtTime(520, when + durSec * 1.6);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.28 * levelScale, when + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.75);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.34);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + durSec * 1.8);
      osc2.stop(when + durSec * 1.8);
      return;
    }

    if (voice === 'marimba') {
      const osc = ctx.createOscillator();
      const wood = ctx.createOscillator();
      const woodGain = ctx.createGain();
      osc.type = 'sine';
      wood.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);
      wood.frequency.setValueAtTime(freq * 3.98, when);

      woodGain.gain.setValueAtTime(0.22 * levelScale, when);
      woodGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.35 * levelScale, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.12);

      osc.connect(gain);
      wood.connect(woodGain).connect(gain);
      gain.connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.22);

      this.registerTrackSource(track, osc);
      this.registerTrackSource(track, wood);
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
      filter.frequency.setValueAtTime(2050, when);
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.0055, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.24 * levelScale, when + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.12);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.2);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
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

      harmGain.gain.setValueAtTime(0.2 * levelScale, when);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 0.9);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.3 * levelScale, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.6);

      osc.connect(gain);
      harm.connect(harmGain);
      harm2.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.34);

      this.registerTrackSource(track, osc);
      this.registerTrackSource(track, harm);
      this.registerTrackSource(track, harm2);
      osc.start(when);
      harm.start(when);
      harm2.start(when);
      osc.stop(when + durSec * 1.65);
      harm.stop(when + durSec * 1.0);
      harm2.stop(when + durSec * 1.0);
      return;
    }

    if (voice === 'panFlute') {
      const osc1 = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 0.985, when);
      osc1.frequency.linearRampToValueAtTime(freq, when + 0.045);

      vib.type = 'sine';
      vib.frequency.setValueAtTime(5.4, when);
      vibGain.gain.setValueAtTime(freq * 0.009, when);
      vib.connect(vibGain).connect(osc1.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.28 * levelScale, when + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.35);

      osc1.connect(filter).connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.34);

      // Gentle breath puff
      this.playFilteredNoise(ctx, when, 0.06, 'bandpass', 2100, 1400, 2.2, 0.03 * levelScale, dest, 0.15, 0.015, track);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, vib);
      osc1.start(when);
      vib.start(when);
      osc1.stop(when + durSec * 1.4);
      vib.stop(when + durSec * 1.4);
      return;
    }

    if (voice === 'chipStrings') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.004, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1850, when);
      filter.frequency.exponentialRampToValueAtTime(920, when + durSec * 1.25);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.18 * levelScale, when + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.3);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.3);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + durSec * 1.35);
      osc2.stop(when + durSec * 1.35);
      return;
    }

    if (voice === 'heroSynth') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const oscHigh = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(1.5, when);
      filter.frequency.setValueAtTime(3400, when);
      filter.frequency.exponentialRampToValueAtTime(1400, when + durSec * 1.25);

      osc1.type = 'square';
      osc2.type = 'sawtooth';
      oscHigh.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.0045, when);
      oscHigh.frequency.setValueAtTime(freq * 2, when);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.24, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.23 * levelScale, when + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.25);

      osc1.connect(filter);
      osc2.connect(filter);
      oscHigh.connect(hGain).connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.28);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
      this.registerTrackSource(track, oscHigh);
      osc1.start(when);
      osc2.start(when);
      oscHigh.start(when);
      osc1.stop(when + durSec * 1.3);
      osc2.stop(when + durSec * 1.3);
      oscHigh.stop(when + durSec * 1.3);
      return;
    }

    if (voice === 'bossBrass') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(2.0, when);
      filter.frequency.setValueAtTime(2600, when);
      filter.frequency.exponentialRampToValueAtTime(860, when + durSec * 1.1);

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      oscSub.type = 'square';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.frequency.setValueAtTime(freq * 1.006, when);
      oscSub.frequency.setValueAtTime(freq * 0.5, when);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.38, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.26 * levelScale, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.15);

      osc1.connect(filter);
      osc2.connect(filter);
      oscSub.connect(subGain).connect(filter);
      filter.connect(gain).connect(dest);
      this.sendMusicReverb(gain, track, ctx, 0.2);

      this.registerTrackSource(track, osc1);
      this.registerTrackSource(track, osc2);
      this.registerTrackSource(track, oscSub);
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
    gain.gain.linearRampToValueAtTime(0.3 * levelScale, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 1.25);
    osc.connect(filter).connect(gain).connect(dest);
    this.sendMusicReverb(gain, track, ctx, 0.25);
    this.registerTrackSource(track, osc);
    osc.start(when);
    osc.stop(when + durSec * 1.3);
  }

  private triggerMusicBass(
    ctx: AudioContext,
    track: ActiveTrackChannel,
    freq: number,
    durSec: number,
    when: number,
    levelScale = 1.0
  ) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const isHeavy =
      this.currentStage === 'boss' ||
      this.currentStage === 'boss_pre_panic' ||
      this.currentStage === 'boss_ascension';
    osc.type = isHeavy ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    sub.frequency.setValueAtTime(freq * 0.5, when);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isHeavy ? 680 : 480, when);
    filter.frequency.exponentialRampToValueAtTime(isHeavy ? 240 : 210, when + durSec * 0.9);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime((isHeavy ? 0.32 : 0.26) * levelScale, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec * 0.95);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.45, when);

    osc.connect(filter);
    sub.connect(subGain).connect(filter);
    filter.connect(gain).connect(track.busGain);

    this.registerTrackSource(track, osc);
    this.registerTrackSource(track, sub);
    osc.start(when);
    sub.start(when);
    osc.stop(when + durSec + 0.02);
    sub.stop(when + durSec + 0.02);
  }

  private triggerMusicPadChord(
    ctx: AudioContext,
    track: ActiveTrackChannel,
    notes: number[],
    durSec: number,
    when: number,
    levelScale = 1.0
  ) {
    const isHeavy = this.currentStage === 'boss' || this.currentStage === 'boss_pre_panic';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isHeavy ? 1150 : 960, when);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, when);
    chordGain.gain.linearRampToValueAtTime(
      (isHeavy ? 0.1 : 0.088) * levelScale,
      when + Math.min(0.08, durSec * 0.15)
    );
    chordGain.gain.exponentialRampToValueAtTime(0.0001, when + durSec);

    filter.connect(chordGain).connect(track.busGain);
    this.sendMusicReverb(chordGain, track, ctx, 0.3);

    notes.forEach((midi) => {
      const osc = ctx.createOscillator();
      osc.type = isHeavy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiHz(midi), when);
      osc.connect(filter);
      this.registerTrackSource(track, osc);
      osc.start(when);
      osc.stop(when + durSec + 0.02);
    });
  }

  private triggerMusicDrums(
    ctx: AudioContext,
    track: ActiveTrackChannel,
    code: string,
    when: number,
    levelScale = 1.0
  ) {
    const dest = track.busGain;
    const isIntense =
      this.currentStage === 'boss' ||
      this.currentStage === 'boss_ascension' ||
      this.currentStage === 'boss_pre_panic' ||
      this.currentStage === 'victory';
    const kickLevel = (isIntense ? 0.32 : 0.21) * levelScale;

    if (code.includes('K')) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isIntense ? 128 : 108, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
      gain.gain.setValueAtTime(kickLevel, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
      osc.connect(gain).connect(dest);
      this.registerTrackSource(track, osc);
      osc.start(when);
      osc.stop(when + 0.14);
    }

    if (code.includes('S')) {
      const snapDur = isIntense ? 0.13 : 0.09;
      this.playFilteredNoise(
        ctx,
        when,
        snapDur,
        'bandpass',
        1850,
        950,
        1.4,
        (isIntense ? 0.17 : 0.095) * levelScale,
        dest,
        0.12,
        0.003,
        track
      );
      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(isIntense ? 195 : 170, when);
      body.frequency.exponentialRampToValueAtTime(95, when + 0.06);
      bGain.gain.setValueAtTime((isIntense ? 0.13 : 0.08) * levelScale, when);
      bGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
      body.connect(bGain).connect(dest);
      this.registerTrackSource(track, body);
      body.start(when);
      body.stop(when + 0.08);
    }

    if (code.includes('R')) {
      // Crisp wooden clave / rim click
      const rim = ctx.createOscillator();
      const rGain = ctx.createGain();
      rim.type = 'sine';
      rim.frequency.setValueAtTime(980, when);
      rim.frequency.exponentialRampToValueAtTime(620, when + 0.028);
      rGain.gain.setValueAtTime(0.07 * levelScale, when);
      rGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.032);
      rim.connect(rGain).connect(dest);
      this.registerTrackSource(track, rim);
      rim.start(when);
      rim.stop(when + 0.038);
    }

    if (code.includes('H')) {
      this.playFilteredNoise(
        ctx,
        when,
        0.04,
        'highpass',
        7200,
        6200,
        1.0,
        (isIntense ? 0.07 : 0.042) * levelScale,
        dest,
        0.05,
        0.002,
        track
      );
    }

    if (code.includes('O')) {
      this.playFilteredNoise(
        ctx,
        when,
        0.16,
        'highpass',
        6400,
        5200,
        0.8,
        (isIntense ? 0.09 : 0.06) * levelScale,
        dest,
        0.18,
        0.003,
        track
      );
    }

    if (code.includes('T')) {
      const taiko = ctx.createOscillator();
      const tGain = ctx.createGain();
      taiko.type = 'triangle';
      taiko.frequency.setValueAtTime(92, when);
      taiko.frequency.exponentialRampToValueAtTime(34, when + 0.28);
      tGain.gain.setValueAtTime(0.26 * levelScale, when);
      tGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
      taiko.connect(tGain).connect(dest);
      this.sendMusicReverb(tGain, track, ctx, 0.22);
      this.registerTrackSource(track, taiko);
      taiko.start(when);
      taiko.stop(when + 0.32);
    }
  }

  private duckMusicForSpeech(durationMs = 2400) {
    if (!this.ctx || !this.speechDuckGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.speechDuckGain.gain.cancelScheduledValues(now);
    this.speechDuckGain.gain.setTargetAtTime(0.62, now, 0.08);
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
    }
    this.duckTimeout = window.setTimeout(() => {
      this.duckTimeout = null;
      if (!this.ctx || !this.speechDuckGain || this.muted) return;
      this.speechDuckGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.speechDuckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.22);
    }, durationMs);
  }

  public setCutsceneMusicLevel(multiplier: number, distantFilterHz?: number) {
    const clampedMult = Math.max(0, Math.min(1, multiplier));
    const cutoff =
      distantFilterHz !== undefined
        ? distantFilterHz
        : clampedMult < 0.52
        ? Math.max(360, Math.round(360 + Math.pow(clampedMult / 0.52, 1.45) * 19500))
        : 22000;

    const multDiff = Math.abs(clampedMult - this.lastCutsceneMultiplier);
    const freqDiff = Math.abs(cutoff - this.lastCutsceneFilterHz);
    if (multDiff < 0.006 && freqDiff < 18) return;

    this.currentMusicMultiplier = clampedMult;
    this.lastCutsceneMultiplier = clampedMult;
    this.lastCutsceneFilterHz = cutoff;

    if (!this.ctx || !this.musicCutsceneGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.musicCutsceneGain.gain.cancelScheduledValues(now);
    this.musicCutsceneGain.gain.setTargetAtTime(clampedMult, now, 0.11);

    if (this.musicFilterNode) {
      this.musicFilterNode.frequency.cancelScheduledValues(now);
      this.musicFilterNode.frequency.setTargetAtTime(cutoff, now, 0.14);
    }
  }

  public stopCutsceneAudio() {
    this.activeCutsceneSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    this.activeCutsceneSources.clear();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
      this.stopCutsceneAudio();
      if (this.musicSchedulerId !== null) {
        window.clearInterval(this.musicSchedulerId);
        this.musicSchedulerId = null;
      }
      this.teardownActiveTrack(0.04);
      if (this.ctx && this.musicMasterGain) {
        this.musicMasterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } else {
      const ctx = this.ensureContext();
      if (ctx && this.musicMasterGain) {
        this.musicMasterGain.gain.setValueAtTime(this.musicBaseGain, ctx.currentTime);
      }
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSpeechEnabled(enabled: boolean) {
    this.speechEnabled = enabled;
    if (!enabled) this.stopSpeech();
  }

  public isSpeechEnabled(): boolean {
    return this.speechEnabled;
  }

  public stopSpeech() {
    if (this.duckTimeout !== null) {
      window.clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
    if (this.ctx && this.speechDuckGain && !this.muted) {
      const now = this.ctx.currentTime;
      this.speechDuckGain.gain.cancelScheduledValues(now);
      this.speechDuckGain.gain.setTargetAtTime(1.0, now, 0.14);
    }
  }

  public playUiClick() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    if (this.musicSchedulerId === null || !this.activeTrack) {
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
      this.sendSfxReverb(gain, ctx, 0.25);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playFootstep(onBridge: boolean) {
    const perfNow = performance.now();
    if (perfNow - this.lastFootstepAt < 120) return;
    this.lastFootstepAt = perfNow;

    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
      this.sendSfxReverb(gain, ctx, 0.35);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playTalkBlip(baseHz = 300, deepVoice = false) {
    if (this.muted || !this.speechEnabled) return;
    const perfNow = performance.now();
    if (perfNow - this.lastTalkBlipAt < 42) return;
    this.lastTalkBlipAt = perfNow;

    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const jitter = 0.88 + Math.random() * 0.24;
    const freq = baseHz * jitter;
    osc.type = deepVoice ? 'sawtooth' : 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * (0.94 + Math.random() * 0.16), now + 0.045);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = deepVoice ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(deepVoice ? 580 : 1450, now);
    filter.Q.setValueAtTime(deepVoice ? 1.8 : 1.1, now);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(deepVoice ? 0.52 : 0.24, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(deepVoice ? 0.115 : 0.105, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.054);

    osc.connect(filter);
    sub.connect(sGain).connect(filter);
    filter.connect(gain).connect(out);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.06);
    sub.stop(now + 0.06);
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
      this.sendSfxReverb(gain, ctx, 0.22);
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
    this.duckMusicForSpeech(Math.min(4200, Math.max(1500, text.length * 36)));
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
      this.sendSfxReverb(gain, ctx, 0.42);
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
      this.sendSfxReverb(gain, ctx, 0.48);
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
    this.sendSfxReverb(gain, ctx, 0.16);
    osc.start(now);
    osc.stop(now + 0.19);

    if (infused) {
      this.playFilteredNoise(ctx, now + 0.02, 0.24, 'lowpass', 1400, 380, 0.9, 0.22, out, 0.28, 0.018);
    }
  }

  public playSwordHit(infused: boolean) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
      this.sendSfxReverb(gain, ctx, 0.22);
      osc.start(now + idx * 0.012);
      osc.stop(now + 0.19);
    });
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
    this.sendSfxReverb(sGain, ctx, 0.3);
    sub.start(now);
    sub.stop(now + 0.48);

    this.playFilteredNoise(ctx, now, 0.36, 'lowpass', 980, 180, 1.8, 0.26, out, 0.28, 0.01);
  }

  public playAltarInfuse() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
      this.sendSfxReverb(gain, ctx, 0.38);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  public playBossRoar() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
    lfo.connect(lfoGain).connect(osc1.frequency);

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
    this.sendSfxReverb(gain, ctx, 0.42);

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

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(155, now);
    boom.frequency.exponentialRampToValueAtTime(30, now + 1.05);
    boomGain.gain.setValueAtTime(0.42, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    boom.connect(boomGain).connect(out);
    this.sendSfxReverb(boomGain, ctx, 0.45);
    boom.start(now);
    boom.stop(now + 1.15);

    this.playFilteredNoise(ctx, now, 0.65, 'lowpass', 2400, 220, 0.9, 0.34, out, 0.4, 0.004);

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
      this.sendSfxReverb(g, ctx, 0.45);
      osc.start(t);
      osc.stop(t + 1.05);
    });
  }

  public playVolcanoCrack() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
    this.sendSfxReverb(rumbleGain, ctx, 0.35);
    this.activeCutsceneSources.add(rumble);
    rumble.onended = () => this.activeCutsceneSources.delete(rumble);
    rumble.start(now);
    rumble.stop(now + 2.4);

    this.playFilteredNoise(ctx, now, 2.2, 'lowpass', 420, 120, 1.1, 0.24, out, 0.3, 0.15, undefined, true);

    [0.05, 0.34, 0.72, 1.15, 1.62, 2.05].forEach((offset, idx) => {
      const t = now + offset;
      this.playFilteredNoise(ctx, t, 0.16, 'bandpass', 1800 + idx * 140, 420, 1.5, 0.22, out, 0.35, 0.003, undefined, true);
      const crack = ctx.createOscillator();
      const cGain = ctx.createGain();
      crack.type = idx % 2 === 0 ? 'square' : 'triangle';
      crack.frequency.setValueAtTime(320 + idx * 65, t);
      crack.frequency.exponentialRampToValueAtTime(75, t + 0.14);
      cGain.gain.setValueAtTime(0.11, t);
      cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      crack.connect(cGain).connect(out);
      this.activeCutsceneSources.add(crack);
      crack.onended = () => this.activeCutsceneSources.delete(crack);
      crack.start(t);
      crack.stop(t + 0.18);
    });
  }

  public playHeavenlyBreakout() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130.81, now);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.22, now + 0.35);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    sub.connect(sGain).connect(out);
    this.activeCutsceneSources.add(sub);
    sub.onended = () => this.activeCutsceneSources.delete(sub);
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
      this.sendSfxReverb(gain, ctx, 0.52);

      this.activeCutsceneSources.add(osc);
      this.activeCutsceneSources.add(oscShimmer);
      osc.onended = () => this.activeCutsceneSources.delete(osc);
      oscShimmer.onended = () => this.activeCutsceneSources.delete(oscShimmer);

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
      this.sendSfxReverb(gain, ctx, 0.42);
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
      this.sendSfxReverb(gain, ctx, 0.25);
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
      this.sendSfxReverb(gain, ctx, 0.2);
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
    this.sendSfxReverb(gain, ctx, 0.32);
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
      this.sendSfxReverb(gain, ctx, 0.32);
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
      this.sendSfxReverb(gain, ctx, 0.35);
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
      this.sendSfxReverb(gain, ctx, 0.48);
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
      this.sendSfxReverb(gain, ctx, 0.35);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playBossGrabCrush() {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out) return;
    const now = ctx.currentTime;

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
        syl.dur * 0.25,
        undefined,
        true
      );

      const tone = ctx.createOscillator();
      const tGain = ctx.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(syl.pitch, t);
      tGain.gain.setValueAtTime(0.0001, t);
      tGain.gain.linearRampToValueAtTime(0.055, t + syl.dur * 0.2);
      tGain.gain.exponentialRampToValueAtTime(0.0001, t + syl.dur * 1.15);
      tone.connect(tGain).connect(out);
      this.sendSfxReverb(tGain, ctx, 0.55);
      this.activeCutsceneSources.add(tone);
      tone.onended = () => this.activeCutsceneSources.delete(tone);
      tone.start(t);
      tone.stop(t + syl.dur * 1.2);
    });
  }

  public playMemoryCandleKindle(step: number) {
    const ctx = this.ensureContext();
    const out = this.getSfxOut();
    if (!ctx || !out || this.muted) return;
    const now = ctx.currentTime;
    const chords: number[][] = [
      [440, 523.25, 659.25, 783.99],
      [349.23, 440, 523.25, 622.25],
      [293.66, 349.23, 415.3, 554.37],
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
      this.sendSfxReverb(gain, ctx, 0.45);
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
      this.sendSfxReverb(gain, ctx, 0.55);
      osc.start(t);
      osc.stop(t + 1.65);
    });
    this.playFilteredNoise(ctx, now, 0.65, 'bandpass', 700, 2600, 1.1, 0.1, out, 0.5, 0.05);
  }
}

export const audioEngine = new AudioEngine();
