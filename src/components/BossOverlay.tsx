import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  FastForward,
  Flame,
  Gamepad2,
  LogOut,
  RotateCcw,
  Skull,
  Swords,
  Wind,
} from 'lucide-react';
import { BOSS_CUTSCENE_TIMINGS } from '../data/cutsceneTimings';
import { audioEngine } from '../engine/audioEngine';
import { BossStateSnapshot } from '../types/game';
import { BossBackstoryCanvas } from './BossBackstoryCanvas';
import { BossMemoryChorusCanvas } from './BossMemoryChorusCanvas';
import { DialogueTextbox } from './DialogueTextbox';
import { MobileArrowPad } from './MobileControls';

interface BossOverlayProps {
  bossState: BossStateSnapshot;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onStartCombat: () => void;
  onSwingSword: () => void;
  onDash: () => void;
  onToggleShiftLock: () => void;
  onJump: () => void;
  onTouchMove: (x: number, z: number) => void;
  onSubmitThrowMultiplier: (stars: number) => void;
  onRetry: () => void;
  onAdvanceCutsceneDialogue?: () => void;
  onMemoryAction?: () => void;
  onSkipCutscene: () => void;
  onExit: () => void;
}

interface BossDialogueLine {
  characterId: 'boss_skeleton' | 'player';
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  text: string;
  pitch: number;
  chirpHz: number;
}

const INTRO_LINES: BossDialogueLine[] = [
  {
    characterId: 'boss_skeleton',
    speakerName: 'EL REY CALAVERA',
    speakerRole: 'LORD OF THE OBSIDIAN ECLIPSE',
    accentColor: '#EF4444',
    text: 'YOU DEFEATED ALL SIX TEACHERS—SO I CRASHED YOUR SCHOOL ROOF AND TURNED THE COURTYARD TO LAVA! TONIGHT, DÍA DE LOS MUERTOS WILL BE FORGOTTEN!',
    pitch: 0.72,
    chirpHz: 138,
  },
  {
    characterId: 'player',
    speakerName: 'DON CEMPA',
    speakerRole: 'KEEPER OF THE OFRENDA',
    accentColor: '#F59E0B',
    text: 'NEVER! MARIGOLDS, OFRENDAS, AND REMEMBRANCE WILL OUTLIVE YOUR FLAMES! WE WILL PRESERVE THE DAY OF THE DEAD CULTURE FOREVER!',
    pitch: 0.96,
    chirpHz: 262,
  },
  {
    characterId: 'boss_skeleton',
    speakerName: 'EL REY CALAVERA',
    speakerRole: 'LORD OF THE OBSIDIAN ECLIPSE',
    accentColor: '#EF4444',
    text: 'SHATTER MY LEGION FIRST — THEN FACE ME ABOVE THE MOLTEN LAVA!',
    pitch: 0.7,
    chirpHz: 135,
  },
];

// 16x14 authentic integer-grid Undertale-style pixel soul heart bitmap
// 'O' = crisp outer ink/white highlight border, 'L' = left half body, 'R' = right half body,
// 'S' = left specular glint pixel, 'B' = bottom dark shadow pixel
const PIXEL_HEART_GRID: string[] = [
  '..OOOO....OOOO..',
  '.OLLLLOOOOLLRRO.',
  'OLLSSLLLLLRRRRRO',
  'OLLSLLLLLLRRRRRO',
  'OLLLLLLLLLRRRRRO',
  'OLLLLLLLLLRRRRRO',
  '.OLLLLLLLRRRRRO.',
  '.OLLLLLLRRRRRRO.',
  '..OLLLLLRRRRRO..',
  '...OLLLLRRRRO...',
  '....OLLERRO.....',
  '.....OLLRO......',
  '......OLRO......',
  '.......OO.......',
];

const PixelSoulHeartCanvas: React.FC<{
  cracked: boolean;
  restitched: boolean;
  trembling: boolean;
}> = ({ cracked, restitched, trembling }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ cracked, restitched, trembling });
  stateRef.current = { cracked, restitched, trembling };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrame = -1;
    const start = performance.now();
    const PW = 48;
    const PH = 42;
    const CELL = 2; // crisp 2x2 pixel blocks inside 48x42 grid -> 32x28px heart

    const drawPixel = (x: number, y: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), CELL, CELL);
    };

    const tick = (now: number) => {
      const frame = Math.floor(((now - start) / 1000) * 14);
      if (frame === lastFrame) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastFrame = frame;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, PW, PH);

      const { cracked: isCracked, restitched: isRestitched, trembling: isTrembling } = stateRef.current;
      const baseOx = 8;
      const baseOy = 7;

      // Stepped integer tremble offsets during "* But it refused."
      const tremblePatternX = [0, -1, 1, 0, 1, -1, 0, 0];
      const tremblePatternY = [0, 0, -1, 1, 0, 1, -1, 0];
      const tx = isTrembling ? tremblePatternX[frame % tremblePatternX.length] : 0;
      const ty = isTrembling ? tremblePatternY[frame % tremblePatternY.length] : 0;

      // Left and right pixel-split offsets
      const leftDx = isCracked ? -3 + tx : 0;
      const leftDy = isCracked ? 1 + ty : 0;
      const rightDx = isCracked ? 3 + tx : 0;
      const rightDy = isCracked ? -1 + ty : 0;

      // Subtle rising 2x2 pixel sparks when restitched
      if (isRestitched) {
        const sparks = [
          { sx: 10, sy: 34 - ((frame * 2) % 26), col: '#FEF08A' },
          { sx: 36, sy: 32 - (((frame + 4) * 2) % 24), col: '#F59E0B' },
          { sx: 16, sy: 38 - (((frame + 7) * 2) % 28), col: '#FFFFFF' },
          { sx: 30, sy: 36 - (((frame + 10) * 2) % 26), col: '#FEF08A' },
        ];
        for (const sp of sparks) {
          ctx.fillStyle = sp.col;
          ctx.fillRect(sp.sx, sp.sy, 2, 2);
        }
      }

      for (let r = 0; r < PIXEL_HEART_GRID.length; r++) {
        const row = PIXEL_HEART_GRID[r];
        // Jagged staircase crack column splits cleanly down center
        const splitCol = r < 4 ? 8 : r < 8 ? 7 : r < 11 ? 8 : 7;

        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.') continue;

          const isRightHalf = c >= splitCol;
          const dx = isRightHalf ? rightDx : leftDx;
          const dy = isRightHalf ? rightDy : leftDy;
          const px = baseOx + c * CELL + dx;
          const py = baseOy + r * CELL + dy;

          let color = '#EF4444';
          if (ch === 'O') {
            color = isRestitched ? '#FFFDF7' : '#FFFDF7';
          } else if (ch === 'S') {
            color = isRestitched ? '#FFFFFF' : '#FCA5A5';
          } else if (ch === 'E') {
            color = isRestitched ? '#F59E0B' : '#991B1B';
          } else if (ch === 'R') {
            color = isRestitched ? '#F59E0B' : '#DC2626';
          } else {
            color = isRestitched ? '#FEF08A' : '#EF4444';
          }

          drawPixel(px, py, color);
        }

        // Sharp dark pixel crack edge along split when cracked
        if (isCracked) {
          ctx.fillStyle = '#090612';
          ctx.fillRect(baseOx + splitCol * CELL - 1 + tx, baseOy + r * CELL + ty, 2, CELL);
        }
      }

      // Bright animated golden-white pixel weld seam when restitched
      if (isRestitched) {
        const flashWhite = frame % 4 < 2;
        for (let r = 2; r < PIXEL_HEART_GRID.length - 1; r++) {
          const splitCol = r < 4 ? 8 : r < 8 ? 7 : r < 11 ? 8 : 7;
          ctx.fillStyle = flashWhite || r % 2 === 0 ? '#FFFFFF' : '#FDE047';
          ctx.fillRect(baseOx + splitCol * CELL - 1, baseOy + r * CELL, CELL, CELL);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={48}
      height={42}
      className="w-36 h-32 sm:w-44 sm:h-36"
      style={{ imageRendering: 'pixelated' }}
      aria-label="Pixel Soul Heart"
    />
  );
};

// Low-res integer-grid pixel B&W impact strobe frame (replaces vector SVG)
const PixelImpactFrameCanvas: React.FC<{ mode: 'black_on_white' | 'white_on_black' }> = ({
  mode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 160;
    const H = 90;
    const bg = mode === 'black_on_white' ? '#FFFFFF' : '#000000';
    const fg = mode === 'black_on_white' ? '#000000' : '#FFFFFF';

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = 80;
    const cy = 45;

    // Stepped pixel starburst rays
    ctx.fillStyle = fg;
    const numRays = 20;
    for (let i = 0; i < numRays; i++) {
      const ang = (i / numRays) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      for (let d = 14; d < 96; d += 2) {
        const halfThick = Math.max(1, Math.floor((d - 12) / 14));
        const px = Math.round(cx + cos * d);
        const py = Math.round(cy + sin * d * 0.65);
        ctx.fillRect(px - halfThick, py - 1, halfThick * 2, 2);
      }
    }

    // Center pixel punch burst box + crisp pixel X
    ctx.fillStyle = bg;
    ctx.fillRect(cx - 14, cy - 12, 28, 24);
    ctx.fillStyle = fg;
    ctx.fillRect(cx - 15, cy - 13, 30, 2);
    ctx.fillRect(cx - 15, cy + 11, 30, 2);
    ctx.fillRect(cx - 15, cy - 13, 2, 26);
    ctx.fillRect(cx + 13, cy - 13, 2, 26);
    for (let k = -8; k <= 8; k++) {
      ctx.fillRect(cx + k - 1, cy + k - 1, 3, 3);
      ctx.fillRect(cx + k - 1, cy - k - 1, 3, 3);
    }
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      width={160}
      height={90}
      className="fixed inset-0 z-30 w-full h-full pointer-events-none block"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
};

// Authentic 12fps integer-pixel sun shafts & rising sparkles (replaces CSS conic gradients)
const PixelLightRaysCanvas: React.FC<{
  intensity?: number;
  fadeWhite?: number;
}> = ({ intensity = 1, fadeWhite = 0 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ intensity, fadeWhite });
  propsRef.current = { intensity, fadeWhite };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 240;
    const H = 136;
    let rafId = 0;
    let lastDraw = 0;
    const frameInterval = 1000 / 12;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (now - lastDraw < frameInterval) return;
      lastDraw = now;

      const tick = Math.floor(now / frameInterval);
      const { intensity: inten, fadeWhite: whiteFade } = propsRef.current;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      // Stepped sky zenith glow band (pixelated dither strips, no smooth blur)
      ctx.fillStyle = `rgba(255, 251, 235, ${(0.24 * inten).toFixed(2)})`;
      ctx.fillRect(0, 0, W, 18);
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.14 * inten).toFixed(2)})`;
      ctx.fillRect(0, 18, W, 16);

      // 7 crisp diagonal pixel sun shafts sweeping downward from sky origin
      const originX = 120;
      const rayConfigs = [
        { slope: -0.78, width: 10, phase: 0 },
        { slope: -0.46, width: 14, phase: 2 },
        { slope: -0.2, width: 18, phase: 4 },
        { slope: 0.04, width: 22, phase: 1 },
        { slope: 0.28, width: 16, phase: 3 },
        { slope: 0.52, width: 12, phase: 5 },
        { slope: 0.82, width: 9, phase: 2 },
      ];

      for (let y = 0; y < H; y += 2) {
        const expand = 1 + (y / H) * 1.15;
        for (let r = 0; r < rayConfigs.length; r++) {
          const rc = rayConfigs[r];
          const flicker = (tick + rc.phase) % 6 < 4 ? 1 : 0.65;
          const xCenter = originX + Math.round(y * rc.slope) + ((tick + r) % 4 < 2 ? 0 : 1);
          const halfW = Math.max(2, Math.round((rc.width * expand) / 2));

          ctx.fillStyle =
            r === 3
              ? `rgba(255, 251, 235, ${(0.28 * flicker * inten).toFixed(2)})`
              : `rgba(254, 240, 138, ${(0.18 * flicker * inten).toFixed(2)})`;
          ctx.fillRect(xCenter - halfW, y, halfW * 2, 2);

          // Crisp inner white core pixel stripe
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.16 * flicker * inten).toFixed(2)})`;
          ctx.fillRect(xCenter - Math.max(1, Math.floor(halfW * 0.35)), y, Math.max(2, Math.floor(halfW * 0.7)), 2);
        }
      }

      // Stepped rising 2x2 pixel marigold & golden sparkles
      for (let i = 0; i < 18; i++) {
        const sx = (i * 29 + 13) % W;
        const sy = H - ((tick * 3 + i * 19) % H);
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FFFFFF';
        ctx.fillRect(sx, sy, 2, 2);
      }

      if (whiteFade > 0.02) {
        const stepped = Math.round(whiteFade * 6) / 6;
        ctx.fillStyle = `rgba(255, 251, 235, ${stepped.toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={136}
      className="fixed inset-0 w-full h-full pointer-events-none block"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
};

export const BossOverlay: React.FC<BossOverlayProps> = ({
  bossState,
  showTouchControls,
  onToggleTouchControls,
  onStartCombat,
  onSwingSword,
  onDash,
  onToggleShiftLock,
  onJump,
  onTouchMove,
  onSubmitThrowMultiplier,
  onRetry,
  onAdvanceCutsceneDialogue,
  onMemoryAction,
  onSkipCutscene,
  onExit,
}) => {
  const [introIndex, setIntroIndex] = useState(0);
  const [throwCursor, setThrowCursor] = useState(0.08);
  const throwCursorRef = useRef(0.08);
  const [throwLocked, setThrowLocked] = useState(false);
  const lastActionTapRef = useRef<Record<string, number>>({});

  const runDualAction = useCallback((key: string, fn: () => void) => {
    const now = performance.now();
    const prev = lastActionTapRef.current[key] ?? 0;
    if (now - prev < 130) return;
    lastActionTapRef.current[key] = now;
    fn();
  }, []);

  useEffect(() => {
    if (bossState.stage === 'intro_dialogue') {
      setIntroIndex(0);
    }
  }, [bossState.stage]);

  useEffect(() => {
    if (bossState.stage !== 'intro_dialogue') return;
    const line = INTRO_LINES[introIndex];
    if (!line) return;
    audioEngine.speakDialogue(line.text, line.chirpHz, line.pitch, 0.9, 'en-US');
  }, [introIndex, bossState.stage]);

  useEffect(() => {
    if (!bossState.active || bossState.stage !== 'intro_dialogue') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        audioEngine.playUiClick();
        if (introIndex < INTRO_LINES.length - 1) {
          setIntroIndex((i) => i + 1);
        } else {
          audioEngine.stopSpeech();
          audioEngine.playBossRoar();
          onStartCombat();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bossState.active, bossState.stage, introIndex, onStartCombat]);

  // Reset cursor lock after a missed (< 3★) throw retry or stage entry
  useEffect(() => {
    if (bossState.stage === 'throw_climax') {
      setThrowLocked(false);
    }
  }, [bossState.stage, bossState.throwAttempts]);

  // Ping-pong sweep cursor for 5-Star Timing Multiplier Bar
  useEffect(() => {
    if (!bossState.active || bossState.stage !== 'throw_climax' || throwLocked) return;
    let rafId = 0;
    const startTime = performance.now();
    const speed = 1.45 + Math.min(0.65, bossState.throwAttempts * 0.12);
    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const phase = (elapsedSec * speed) % 2;
      const pos = phase <= 1 ? phase : 2 - phase;
      throwCursorRef.current = pos;
      setThrowCursor(pos);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [bossState.active, bossState.stage, bossState.throwAttempts, throwLocked]);

  const evaluateStarsFromCursor = (pos: number): number => {
    const dist = Math.abs(pos - 0.5);
    if (dist <= 0.075) return 5;
    if (dist <= 0.17) return 4;
    if (dist <= 0.3) return 3;
    if (dist <= 0.41) return 2;
    return 1;
  };

  const handleLockThrowTiming = useCallback(() => {
    if (throwLocked || bossState.stage !== 'throw_climax') return;
    const stars = evaluateStarsFromCursor(throwCursorRef.current);
    setThrowLocked(true);
    audioEngine.playTimingStarHit(stars);
    onSubmitThrowMultiplier(stars);
    if (stars < 3) {
      window.setTimeout(() => setThrowLocked(false), 650);
    }
  }, [throwLocked, bossState.stage, onSubmitThrowMultiplier]);

  useEffect(() => {
    if (!bossState.active || bossState.stage !== 'throw_climax') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
        e.preventDefault();
        handleLockThrowTiming();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bossState.active, bossState.stage, handleLockThrowTiming]);

  const inCutsceneSpeechOrBackstory =
    bossState.active &&
    bossState.stage === 'finisher_cutscene' &&
    ((bossState.cutsceneTime >= BOSS_CUTSCENE_TIMINGS.FINISHER_DEATH_PAUSE_END &&
      bossState.cutsceneTime < BOSS_CUTSCENE_TIMINGS.FINISHER_SPEECH_END) ||
      (bossState.cutsceneTime >= BOSS_CUTSCENE_TIMINGS.FINISHER_PRE_BACKSTORY_PAUSE_END &&
        bossState.cutsceneTime < BOSS_CUTSCENE_TIMINGS.FINISHER_BEAT3_END));

  useEffect(() => {
    if (!inCutsceneSpeechOrBackstory || !onAdvanceCutsceneDialogue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        audioEngine.playUiClick();
        onAdvanceCutsceneDialogue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inCutsceneSpeechOrBackstory, onAdvanceCutsceneDialogue]);

  // Play crisp Undertale voice blip whenever "* But it refused." types a new character
  const refusedFullText = '* But it refused.';
  const isRefusalTextSub =
    bossState.active &&
    bossState.stage === 'refused_ascension' &&
    bossState.refusalSubPhase === 'refused_text';
  const refusedTypedCount = isRefusalTextSub
    ? Math.min(
        refusedFullText.length,
        Math.max(
          1,
          Math.floor(
            ((bossState.cutsceneTime - BOSS_CUTSCENE_TIMINGS.REFUSAL_HEART_CRACK_END) / 3.4) *
              refusedFullText.length
          )
        )
      )
    : 0;

  useEffect(() => {
    if (!isRefusalTextSub || refusedTypedCount <= 0) return;
    const ch = refusedFullText[refusedTypedCount - 1];
    if (ch && ch !== ' ') {
      audioEngine.playTalkBlip(290);
    }
  }, [isRefusalTextSub, refusedTypedCount]);

  if (!bossState.active) return null;

  const bossPct = Math.max(0, Math.round((bossState.bossHp / bossState.bossMaxHp) * 100));
  const playerPct = Math.max(0, Math.round((bossState.playerHp / bossState.playerMaxHp) * 100));
  const armyRemaining = Math.max(0, bossState.armyTotal - bossState.minionsDefeated);

  // 1) PRE-BOSS CUTSCENE: Clean full-screen animation (panic -> roof crash -> lava stomp)
  if (bossState.stage === 'pre_cutscene') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex justify-end items-start p-4">
        <button
          onClick={onSkipCutscene}
          className="pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // 2) MAP SUBMERSION TRANSITION: Clean full-screen transition into the caldera
  if (bossState.stage === 'submerging') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex justify-end items-start p-4">
        <button
          onClick={onSkipCutscene}
          className="pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // 3) 90s GBA PIXEL INTRO DIALOGUE BEFORE BOSS FIGHT
  if (bossState.stage === 'intro_dialogue') {
    const line = INTRO_LINES[introIndex] ?? INTRO_LINES[0];
    const isLast = introIndex >= INTRO_LINES.length - 1;
    const handleAdvance = () => {
      audioEngine.playUiClick();
      if (!isLast) {
        setIntroIndex((i) => i + 1);
      } else {
        audioEngine.stopSpeech();
        audioEngine.playBossRoar();
        onStartCombat();
      }
    };

    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-6">
        <div className="relative z-10 flex justify-end items-start">
          <button
            onClick={() => {
              audioEngine.stopSpeech();
              audioEngine.playBossRoar();
              onStartCombat();
            }}
            className="pointer-events-auto coco-cta px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-none font-pixel text-[8px] sm:text-[9px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            &gt; BATTLE!
          </button>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-2 pb-2">
          <DialogueTextbox
            variant="gba"
            characterId={line.characterId}
            speakerName={line.speakerName}
            speakerRole={line.speakerRole}
            text={line.text}
            accentColor={line.accentColor}
            badgeText={`${introIndex + 1}/${INTRO_LINES.length}`}
            charDelayMs={24}
            voiceHz={line.chirpHz}
            onAdvance={handleAdvance}
            onReplayVoice={() =>
              audioEngine.speakDialogue(line.text, line.chirpHz, line.pitch, 0.9, 'en-US')
            }
          />
          <div className="pointer-events-auto coco-panel rounded-none flex items-center justify-center gap-2 px-2.5 py-1">
            <button
              onClick={() => {
                audioEngine.playUiClick();
                setIntroIndex((i) => Math.max(0, i - 1));
              }}
              disabled={introIndex === 0}
              className="coco-btn flex items-center gap-1 px-2.5 py-1 rounded-none font-pixel text-[9px] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>PREV</span>
            </button>
            <button
              onClick={handleAdvance}
              className="coco-cta flex items-center gap-1 px-2.5 py-1 rounded-none font-pixel text-[9px] cursor-pointer"
            >
              <span>{isLast ? 'FIGHT!' : 'NEXT'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3A) BOSS GRABS & CRUSHES DON CEMPA CUTSCENE (+ PIXELATED B&W IMPACT FRAMES)
  if (bossState.stage === 'boss_grab_crush') {
    const impact = bossState.impactFrameMode;

    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex justify-end items-start p-4">
        {impact !== 'none' && <PixelImpactFrameCanvas mode={impact} />}

        {impact === 'none' && bossState.playerHurtFlash > 0 && (
          <div
            className="fixed inset-0 pointer-events-none border-[8px] border-red-600/85 bg-red-900/30"
            style={{ opacity: Math.min(1, bossState.playerHurtFlash) }}
          />
        )}

        <button
          onClick={onSkipCutscene}
          className="relative z-40 pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // 3B) 3s DEATH PAUSE -> WHISPER -> DON CEMPA + 7 TEACHERS FLASHBACK -> 3s PAUSE BEFORE AWAKENING -> PIXEL HEART -> LIGHT
  if (bossState.stage === 'refused_ascension') {
    const sub = bossState.refusalSubPhase ?? 'death_pause';
    const ct = bossState.cutsceneTime;

    // 3-second blank screen pause right after death
    if (sub === 'death_pause') {
      return <div className="fixed inset-0 z-30 bg-black select-none" />;
    }

    // Whispered voice: "It's not over yet..."
    if (sub === 'whisper') {
      const wTime = Math.max(0, ct - BOSS_CUTSCENE_TIMINGS.REFUSAL_RESTITCH_END);
      const whisperStr = "It's not over yet...";
      const shownCount = Math.min(
        whisperStr.length,
        Math.max(0, Math.floor((wTime / 2.2) * whisperStr.length))
      );
      const fadeOpacity =
        wTime < 0.35
          ? wTime / 0.35
          : wTime > 3.2
          ? Math.max(0, (3.8 - wTime) / 0.6)
          : 1;

      return (
        <div className="fixed inset-0 z-30 bg-black flex flex-col items-center justify-center p-6 select-none">
          <button
            onClick={onSkipCutscene}
            className="fixed top-4 right-4 z-40 gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
          >
            <span>SKIP</span>
            <FastForward className="w-3 h-3" />
          </button>

          <p
            className="font-pixel text-sm sm:text-lg text-amber-100/90 tracking-widest text-center"
            style={{ opacity: fadeOpacity }}
          >
            {whisperStr.slice(0, shownCount)}
          </p>
        </div>
      );
    }

    if (sub === 'memory_chorus') {
      return (
        <div className="fixed inset-0 z-30 bg-black flex flex-col items-center justify-center p-6 select-none">
          <button
            onClick={onSkipCutscene}
            className="fixed top-4 right-4 z-40 gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
          >
            <span>SKIP</span>
            <FastForward className="w-3 h-3" />
          </button>

          <BossMemoryChorusCanvas cutsceneTime={ct} />
        </div>
      );
    }

    // 3-second pure blank screen pause after the flashback, before the soul heart / awakening appears
    if (sub === 'black_pause') {
      return <div className="fixed inset-0 z-30 bg-black select-none" />;
    }

    if (sub !== 'ascension') {
      const cracked =
        (sub === 'black_crack' && ct >= BOSS_CUTSCENE_TIMINGS.REFUSAL_HEART_CRACK_AT) ||
        sub === 'refused_text';
      const restitched = sub === 'restitch';
      const typedChars =
        sub === 'refused_text'
          ? refusedTypedCount
          : sub === 'restitch'
          ? refusedFullText.length
          : 0;

      return (
        <div className="fixed inset-0 z-30 bg-black flex flex-col items-center justify-center p-6 select-none">
          <button
            onClick={onSkipCutscene}
            className="fixed top-4 right-4 z-40 gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
          >
            <span>SKIP</span>
            <FastForward className="w-3 h-3" />
          </button>

          {restitched && (
            <div
              className="fixed inset-0 pointer-events-none"
              style={{
                backgroundColor: 'rgba(251, 191, 36, 0.16)',
              }}
            />
          )}

          <div className="relative z-10 flex flex-col items-center gap-8 text-center">
            <PixelSoulHeartCanvas
              cracked={cracked}
              restitched={restitched}
              trembling={sub === 'refused_text'}
            />

            <div className="min-h-[44px] flex items-center justify-center">
              {typedChars > 0 && (
                <p className="font-pixel text-base sm:text-xl text-white tracking-wider">
                  {refusedFullText.slice(0, typedChars)}
                </p>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Ascension Subphase: Pixelated light shafts erupting around Don Cempa — clean UI
    return (
      <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden flex justify-end items-start p-4">
        <PixelLightRaysCanvas intensity={0.95} />

        <button
          onClick={onSkipCutscene}
          className="relative z-10 pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // 3C) HERO LANDING + BOSS MAP-SHATTERING STOMP CUTSCENE (UI cleared for full cinema)
  if (bossState.stage === 'ignition_stomp_cutscene') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex justify-end items-start p-4">
        <button
          onClick={onSkipCutscene}
          className="pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
        >
          <span>SKIP</span>
          <FastForward className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // 3D) INTERACTIVE 5-STAR TIMING MULTIPLIER BAR -> STORYBOARD CLIMAX
  if (bossState.stage === 'throw_climax') {
    const liveStars = evaluateStarsFromCursor(throwCursor);
    const cursorPct = (throwCursor * 100).toFixed(2);
    const result = bossState.throwClimaxResult;

    return (
      <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-2.5 sm:p-6">
        <div className="flex justify-center">
          <div className="coco-panel coco-ornate rounded-none px-3 py-2 sm:px-5 sm:py-3 text-center">
            <div className="font-pixel text-[8.5px] sm:text-[10px] text-[#FEF08A]">
              ECLIPSE CLIMAX · CHANNEL ALL SIX SUBJECTS
            </div>
            <div className="font-pixel-body text-base sm:text-xl text-white mt-0.5 sm:mt-1 leading-tight">
              UNLEASH THE LIVING OFRENDA TO PIERCE EL REY CALAVERA
            </div>
          </div>
        </div>

        <div className="pointer-events-auto mx-auto w-full max-w-2xl coco-panel coco-ornate rounded-none p-3 sm:p-5 space-y-2.5 sm:space-y-3.5">
          <div className="flex items-center justify-between font-pixel text-[8.5px] sm:text-[10px] text-[#FAF5EE]">
            <span>SIX-SEAL RESONANCE</span>
            <span className="font-mono-num font-black text-amber-300">
              {liveStars}/5 ★ {bossState.throwAttempts > 0 ? `· SURGE #${bossState.throwAttempts}` : ''}
            </span>
          </div>

          {/* 5-Star Segmented Timing Multiplier Bar */}
          <div className="relative h-9 sm:h-12 w-full border-[3px] border-[#090612] bg-[#090612] flex overflow-hidden">
            <div className="w-[9%] h-full bg-[#475569] flex items-center justify-center font-pixel text-[8px] text-white border-r border-[#090612]">
              1★
            </div>
            <div className="w-[11%] h-full bg-[#2563EB] flex items-center justify-center font-pixel text-[8px] text-white border-r border-[#090612]">
              2★
            </div>
            <div className="w-[13%] h-full bg-[#10B981] flex items-center justify-center font-pixel text-[9px] text-[#052E2B] border-r border-[#090612]">
              3★
            </div>
            <div className="w-[9.5%] h-full bg-[#F59E0B] flex items-center justify-center font-pixel text-[9px] text-[#090612] border-r border-[#090612]">
              4★
            </div>
            <div className="w-[15%] h-full bg-[#FEF08A] timing-sweetspot-glow flex items-center justify-center font-pixel text-[10px] text-[#991B1B] border-r border-[#090612]">
              5★
            </div>
            <div className="w-[9.5%] h-full bg-[#F59E0B] flex items-center justify-center font-pixel text-[9px] text-[#090612] border-r border-[#090612]">
              4★
            </div>
            <div className="w-[13%] h-full bg-[#10B981] flex items-center justify-center font-pixel text-[9px] text-[#052E2B] border-r border-[#090612]">
              3★
            </div>
            <div className="w-[11%] h-full bg-[#2563EB] flex items-center justify-center font-pixel text-[8px] text-white border-r border-[#090612]">
              2★
            </div>
            <div className="w-[9%] h-full bg-[#475569] flex items-center justify-center font-pixel text-[8px] text-white">
              1★
            </div>

            <div
              className="absolute top-0 bottom-0 w-2 -ml-1 bg-white border-2 border-[#DC2626] shadow-[0_0_12px_#ffffff]"
              style={{ left: `${cursorPct}%` }}
            />
          </div>

          {result && (
            <div
              className={`px-2.5 py-1.5 sm:px-3 sm:py-2 border-2 border-[#090612] font-pixel text-[8.5px] sm:text-[10px] text-center ${
                result.success ? 'bg-emerald-950 text-emerald-200' : 'bg-rose-950 text-rose-200'
              }`}
            >
              {result.multiplierText} — {result.stars}/5 STARS!
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3">
            <span className="font-mono-num text-[11px] sm:text-xs font-bold text-amber-200/85 text-center sm:text-left">
              Strike true at the golden heart of the eclipse{' '}
              <span className="hidden sm:inline text-[#FAF5EE]/65">(Space / Enter / F)</span>
            </span>
            <button
              type="button"
              onClick={handleLockThrowTiming}
              disabled={throwLocked}
              className="coco-cta w-full sm:w-auto px-4 py-2 sm:px-6 sm:py-3 rounded-none font-pixel text-[10px] sm:text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              UNLEASH REMEMBRANCE!
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4) FINISHER + 3s DEATH PAUSE + SPEECH + 3s PAUSE + BOSS BACKSTORY + 3s PAUSE + VOLCANO CRACK + PIXEL LIGHT ASCENSION
  if (bossState.stage === 'finisher_cutscene') {
    const ct = bossState.cutsceneTime;
    const isVictorySpeech =
      ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_DEATH_PAUSE_END &&
      ct < BOSS_CUTSCENE_TIMINGS.FINISHER_SPEECH_END;
    const isPreBackstoryPause =
      ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_SPEECH_END &&
      ct < BOSS_CUTSCENE_TIMINGS.FINISHER_PRE_BACKSTORY_PAUSE_END;
    const isBossBackstory =
      ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_PRE_BACKSTORY_PAUSE_END &&
      ct < BOSS_CUTSCENE_TIMINGS.FINISHER_BEAT3_END;
    const isPostBackstoryPause =
      ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_BEAT3_END &&
      ct < BOSS_CUTSCENE_TIMINGS.FINISHER_POST_BACKSTORY_PAUSE_END;
    const isCracking =
      ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_POST_BACKSTORY_PAUSE_END &&
      ct < BOSS_CUTSCENE_TIMINGS.FINISHER_CRACK_END;
    const isHeavenlyAscent = ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_CRACK_END;

    const fadeOutBloom =
      isHeavenlyAscent && ct >= BOSS_CUTSCENE_TIMINGS.FINISHER_FADE_START
        ? Math.min(
            1,
            (ct - BOSS_CUTSCENE_TIMINGS.FINISHER_FADE_START) /
              (BOSS_CUTSCENE_TIMINGS.FINISHER_ASCENT_END - BOSS_CUTSCENE_TIMINGS.FINISHER_FADE_START)
          )
        : 0;

    if (isPreBackstoryPause || isPostBackstoryPause) {
      return <div className="fixed inset-0 z-30 bg-[#0d0714] select-none" />;
    }

    return (
      <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden flex flex-col justify-between p-4">
        {isBossBackstory && <BossBackstoryCanvas cutsceneTime={ct} />}

        {isCracking && (
          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              backgroundColor: 'rgba(251, 191, 36, 0.14)',
            }}
          />
        )}

        {isHeavenlyAscent && (
          <PixelLightRaysCanvas intensity={1.2} fadeWhite={fadeOutBloom} />
        )}

        <div className="relative z-40 flex justify-end items-start">
          <button
            onClick={onSkipCutscene}
            className="pointer-events-auto gba-btn flex items-center gap-1 px-3 py-1.5 bg-[#120B24]/85 text-amber-200 font-pixel text-[9px] cursor-pointer"
          >
            <span>SKIP</span>
            <FastForward className="w-3 h-3" />
          </button>
        </div>

        <div className="relative z-30 flex flex-col items-center gap-2 pb-1">
          {isVictorySpeech && (
            <DialogueTextbox
              variant="gba"
              characterId="player"
              speakerName="DON CEMPA"
              speakerRole="KEEPER OF THE OFRENDA"
              text="The Obsidian Eclipse is shattered! Día de los Muertos and our living memories shine forever!"
              accentColor="#F59E0B"
              charDelayMs={36}
              voiceHz={262}
              onAdvance={onAdvanceCutsceneDialogue}
            />
          )}
        </div>
      </div>
    );
  }

  // 4B) HIDDEN PLAYABLE SEPARATE MAP: EL CAMINO DEL OLVIDO (MATEO'S MEMORY SANCTUARY)
  if (bossState.stage === 'memory_realm') {
    const mr = bossState.memoryRealm;
    const kindled = mr?.memoriesKindled ?? 0;
    const totalMem = mr?.totalMemories ?? 3;
    const petals = mr?.petalsCollected ?? 0;
    const totalPetals = mr?.totalPetals ?? 12;

    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-1.5 sm:p-4">
        {/* TOP COMPACT BAR */}
        <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2">
          <div className="pointer-events-auto coco-panel rounded-none px-2 py-1 sm:px-3 sm:py-1.5 space-y-0.5 min-w-0">
            <div className="font-pixel text-[7.5px] sm:text-[9px] text-violet-200 tracking-wide truncate">
              EL CAMINO DEL OLVIDO
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num text-[9.5px] sm:text-[11px] font-bold">
              <span className={mr?.readyForSummit ? 'text-amber-300' : 'text-amber-200/90'}>
                MEMORIES: {kindled}/{totalMem}
              </span>
              <span className="text-amber-400/90">PETALS: {petals}/{totalPetals}</span>
              {mr?.readyForSummit && (
                <span className="text-emerald-300 animate-pulse">
                  SUMMIT ↑
                </span>
              )}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              onClick={onToggleTouchControls}
              title="Toggle On-Screen Arrows"
              className={`coco-btn flex items-center gap-1 px-1.5 py-1 sm:px-2 sm:py-1 rounded-none font-pixel text-[7.5px] sm:text-[8px] whitespace-nowrap shrink-0 cursor-pointer ${
                showTouchControls ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              <Gamepad2 className="w-3 h-3" />
              <span className="hidden sm:inline">PAD</span>
            </button>
            <button
              onClick={onSkipCutscene}
              className="gba-btn flex items-center gap-1 px-2 py-1 sm:px-3 sm:py-1.5 bg-[#120B24]/88 text-amber-200 font-pixel text-[7.5px] sm:text-[8.5px] cursor-pointer whitespace-nowrap"
            >
              <span className="sm:hidden">SKIP</span>
              <span className="hidden sm:inline">TO BACKSTORY</span>
              <FastForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* BOTTOM: LIVE STORY WHISPER CAPTION + MOBILE TOUCH CONTROLS */}
        <div className="relative z-10 flex flex-col gap-1.5 sm:gap-2">
          {(mr?.nearbyActionLabel || mr?.activeCaptionText) && (
            <div className="mx-auto max-w-xl w-full flex flex-col items-center gap-1">
              {mr?.nearbyActionLabel &&
                (!mr.nearbyActionLabel.startsWith('KINDLE ALL') ? (
                  <button
                    type="button"
                    onClick={onMemoryAction}
                    className="pointer-events-auto coco-cta px-3 py-1 sm:px-4 sm:py-1.5 rounded-none font-pixel text-[8px] sm:text-[9px] cursor-pointer"
                  >
                    {mr.nearbyActionLabel}
                  </button>
                ) : (
                  <div className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-[#120B24]/92 border-2 border-amber-400/70 font-pixel text-[7.5px] sm:text-[8.5px] text-amber-200">
                    {mr.nearbyActionLabel}
                  </div>
                ))}
              {mr?.activeCaptionText && (
                <div
                  className="w-full px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-[#0B0716]/88 border-2 text-center"
                  style={{ borderColor: mr.activeCaptionColor ?? '#A78BFA' }}
                >
                  {mr.activeCaptionTitle && (
                    <div className="font-pixel text-[7px] sm:text-[8px] text-amber-300 mb-0.5">
                      {mr.activeCaptionTitle}
                    </div>
                  )}
                  <p className="font-pixel-body text-sm sm:text-lg text-[#FAF5EE] leading-snug">
                    {mr.activeCaptionText}
                  </p>
                </div>
              )}
            </div>
          )}

          {showTouchControls ? (
            <div className="flex items-end justify-between gap-2">
              <MobileArrowPad onMove={onTouchMove} size="compact" />
              <div className="pointer-events-auto coco-panel rounded-none p-0.5 sm:p-1 flex gap-1 sm:gap-1.5 touch-none select-none">
                {mr?.nearbyActionLabel && !mr.nearbyActionLabel.startsWith('KINDLE ALL') && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      runDualAction('mem_kindle', () => onMemoryAction?.());
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      runDualAction('mem_kindle', () => onMemoryAction?.());
                    }}
                    className="coco-cta px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-none font-pixel text-[7.5px] sm:text-[8.5px] cursor-pointer"
                  >
                    KINDLE
                  </button>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    runDualAction('mem_jump', onJump);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    runDualAction('mem_jump', onJump);
                  }}
                  className="coco-btn px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-none text-emerald-200 font-pixel text-[7.5px] sm:text-[8.5px] cursor-pointer"
                >
                  JUMP
                </button>
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex justify-center">
              <div className="px-3 py-1 bg-[#090612]/78 border border-amber-300/30 font-mono-num text-[10.5px] text-amber-100/85">
                WASD Move · Space Jump · E Kindle Memory
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5) DEFEAT SCREEN (Dark Twilight Pixel RPG Style)
  if (bossState.stage === 'defeat') {
    return (
      <div className="fixed inset-0 z-30 bg-[#090612]/90 flex items-center justify-center p-4">
        <div className="fixed inset-0 pointer-events-none gba-scanlines opacity-40" />
        <div className="relative z-10 w-full max-w-md coco-panel coco-ornate rounded-none p-6 text-center space-y-4">
          <Skull className="w-12 h-12 text-rose-400 mx-auto" />
          <div>
            <h2 className="font-pixel text-base sm:text-lg text-amber-300">
              THE FLAME FADED...
            </h2>
            <p className="font-pixel-body text-lg text-[#FAF5EE]/85 mt-2 leading-tight">
              El Rey Calavera&apos;s molten lava overwhelmed the Ofrenda light. Rise again and defend Día de los Muertos culture!
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              onClick={onRetry}
              className="coco-cta flex items-center justify-center gap-2 w-full py-3 rounded-none font-pixel text-xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RISE AGAIN</span>
            </button>
            <button
              onClick={onExit}
              className="coco-btn w-full py-2.5 rounded-none font-pixel text-[10px] cursor-pointer"
            >
              RETURN TO PUEBLO
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 6) ACTIVE COMBAT: Compact Pixel Combat HUD (keeps battlefield unobstructed)
  const bossBarColor =
    bossPct > 50 ? '#16A34A' : bossPct > 22 ? '#EAB308' : '#DC2626';
  const playerBarColor =
    playerPct > 50 ? '#16A34A' : playerPct > 22 ? '#EAB308' : '#DC2626';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-1.5 sm:p-3">
      {/* Pixelated Red Hurt / Molten Lava Vignette */}
      {(bossState.playerHurtFlash > 0 || bossState.onLavaHazard) && (
        <div
          className={`fixed inset-0 pointer-events-none border-[6px] sm:border-[8px] ${
            bossState.onLavaHazard
              ? 'border-orange-500/90 bg-orange-600/20'
              : 'border-red-600/85 bg-red-600/18'
          }`}
          style={{
            opacity: bossState.onLavaHazard ? 0.9 : Math.min(1, bossState.playerHurtFlash),
          }}
        />
      )}

      {/* Pixel Shiftlock Reticle */}
      {bossState.shiftLock && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-amber-300 flex items-center justify-center bg-[#090711]/30">
            <span className="w-1 h-1 bg-amber-300" />
          </div>
        </div>
      )}

      {/* TOP ROW: Slim Boss Bar + Compact Utility Buttons */}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2">
        <div className="pointer-events-auto w-full max-w-[158px] sm:max-w-[270px] coco-panel rounded-none px-2 py-1 sm:px-2.5 sm:py-1.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="font-pixel text-[7.5px] sm:text-[9px] text-[#FAF5EE] truncate">
              EL REY CALAVERA
            </span>
            <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-amber-200 shrink-0">
              {bossState.bossSeatedOnThrone
                ? `${armyRemaining}/${bossState.armyTotal}`
                : `${bossState.bossHp}/${bossState.bossMaxHp}`}
            </span>
          </div>

          <div className="mt-0.5 sm:mt-1 flex items-center gap-1.5 bg-[#090612] border border-[#090612] px-1 py-0.5">
            <div className="flex-1 h-1.5 sm:h-2 bg-[#120B24] overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{ width: `${bossPct}%`, backgroundColor: bossBarColor }}
              />
            </div>
          </div>
        </div>

        {/* Transient Center Alert Only */}
        <div className="mx-auto flex flex-col items-center gap-1 min-w-0">
          {bossState.statusHint && (
            <div className="coco-panel rounded-none px-2 py-0.5 sm:px-3 sm:py-1 font-pixel text-[7px] sm:text-[9px] text-[#FEF08A] text-center">
              {bossState.statusHint}
            </div>
          )}
          {bossState.lastHitText && (
            <div className="px-2 py-0.5 sm:px-2.5 bg-[#DC2626] border border-[#090612] font-pixel text-[7.5px] sm:text-[9px] text-[#FEF08A]">
              {bossState.lastHitText}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 ml-auto shrink-0">
          <button
            onClick={onToggleTouchControls}
            title={showTouchControls ? 'Hide On-Screen Arrows' : 'Show On-Screen Arrows'}
            className={`flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-none font-pixel text-[7.5px] sm:text-[8px] whitespace-nowrap shrink-0 cursor-pointer ${
              showTouchControls ? 'coco-cta' : 'coco-btn'
            }`}
          >
            <Gamepad2 className="w-3 h-3" />
          </button>

          <button
            onClick={onToggleShiftLock}
            title="Toggle Lock"
            className={`flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-none font-pixel text-[7.5px] sm:text-[8px] whitespace-nowrap shrink-0 cursor-pointer ${
              bossState.shiftLock ? 'coco-cta' : 'coco-btn'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span>{bossState.shiftLock ? 'LOCK' : 'FREE'}</span>
          </button>

          <button
            onClick={onExit}
            title="Retreat to Pueblo"
            className="coco-btn flex items-center gap-1 px-1.5 py-1 sm:px-2 rounded-none font-pixel text-[7.5px] sm:text-[8px] text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* BOTTOM ROW: Mobile In-Screen Arrows + Slim Player HP + Mobile Combat Buttons */}
      <div className="relative z-10 flex items-end justify-between gap-1.5 sm:gap-2">
        {showTouchControls ? (
          <MobileArrowPad onMove={onTouchMove} size="compact" />
        ) : (
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#090612]/78 border border-amber-300/30 text-[10.5px] font-mono-num text-amber-100/85">
            <span>WASD Move</span>
            <span className="text-amber-300/50">·</span>
            <span>Space Jump</span>
            <span className="text-amber-300/50">·</span>
            <span>F / Click Slash</span>
            <span className="text-amber-300/50">·</span>
            <span>C Dash</span>
            <span className="text-amber-300/50">·</span>
            <span>Shift Lock</span>
          </div>
        )}

        {/* Right: Slim Player HP Card + Touch Action Deck (stacked on mobile so nothing overflows) */}
        <div className="pointer-events-auto flex flex-col-reverse sm:flex-row items-end gap-1.5 sm:gap-2 ml-auto">
          <div className="w-[132px] sm:w-[180px] coco-panel rounded-none px-2 py-1 sm:px-2.5 sm:py-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="font-pixel text-[7.5px] sm:text-[8.5px] text-[#FAF5EE] truncate">
                DON CEMPA
              </span>
              <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-amber-200 shrink-0">
                {bossState.playerHp}/{bossState.playerMaxHp}
              </span>
            </div>

            <div className="mt-0.5 sm:mt-1 flex items-center gap-1 bg-[#090612] border border-[#090612] px-1 py-0.5">
              <div className="flex-1 h-1.5 sm:h-2 bg-[#120B24]">
                <div
                  className="h-full transition-all duration-100"
                  style={{ width: `${playerPct}%`, backgroundColor: playerBarColor }}
                />
              </div>
            </div>

            {bossState.styleCombo > 0 && (
              <div className="mt-0.5 sm:mt-1 font-pixel text-[7px] sm:text-[8px] text-amber-300">
                CHAIN x{bossState.styleCombo}
              </div>
            )}
          </div>

          {showTouchControls && (
            <div className="coco-panel rounded-none p-1 grid grid-cols-2 gap-1 touch-none select-none">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  runDualAction('boss_hit', onSwingSword);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  runDualAction('boss_hit', onSwingSword);
                }}
                className={`flex items-center justify-center gap-1 min-w-[54px] min-h-[44px] px-2.5 py-2 rounded-none font-pixel text-[8px] sm:text-[8.5px] cursor-pointer ${
                  bossState.swordInfused ? 'coco-cta' : 'coco-btn text-amber-300'
                }`}
              >
                <Swords className="w-3 h-3" />
                <span>HIT</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  runDualAction('boss_dash', onDash);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  runDualAction('boss_dash', onDash);
                }}
                disabled={bossState.dashCooldownRatio > 0.05}
                className="coco-btn flex items-center justify-center gap-1 min-w-[54px] min-h-[44px] px-2.5 py-2 rounded-none font-pixel text-[8px] sm:text-[8.5px] text-sky-200 disabled:opacity-45 cursor-pointer"
              >
                <Wind className="w-3 h-3" />
                <span>DASH</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  runDualAction('boss_air', () => {
                    onJump();
                    onSwingSword();
                  });
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  runDualAction('boss_air', () => {
                    onJump();
                    onSwingSword();
                  });
                }}
                className="coco-btn flex items-center justify-center gap-1 min-w-[54px] min-h-[44px] px-2.5 py-2 rounded-none text-orange-300 font-pixel text-[8px] sm:text-[8.5px] cursor-pointer"
              >
                <Flame className="w-3 h-3" />
                <span>AIR</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  runDualAction('boss_jump', onJump);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  runDualAction('boss_jump', onJump);
                }}
                className="coco-btn flex items-center justify-center min-w-[54px] min-h-[44px] px-2.5 py-2 rounded-none text-emerald-200 font-pixel text-[8px] sm:text-[8.5px] cursor-pointer"
              >
                <span>JUMP</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
