import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Heart,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CHEMISTRY_ANATOMY_EXHIBIT } from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';
import { CharacterPortrait } from './CharacterPortrait';

interface ChemistryForgeGameProps {
  isRelicEarned: boolean;
  onCompleteForge: () => void;
}

interface SurgicalRound {
  id: string;
  tierNum: number;
  speakerId: 'chem_adam' | 'chem_ali';
  speakerName: string;
  chirpHz: number;
  pitch: number;
  title: string;
  lorePrompt: string;
  targetPartTag: string;
  color: string;
  options: { label: string; sub: string; isCorrect: boolean; hint: string }[];
  winLine: string;
}

const SURGICAL_ROUNDS: SurgicalRound[] = [
  {
    id: 'r1',
    tierNum: 1,
    speakerId: 'chem_adam',
    speakerName: 'Adam (Anatomy Lead)',
    chirpHz: 255,
    pitch: 0.94,
    title: 'Round 1/6 · Cranial Crown (#1–2)',
    lorePrompt:
      'El Rey’s obsidian heat shatters fragile bones! First, select the bones that protect Don Cempa’s brain and link the shoulder to the chest:',
    targetPartTag: 'CRANIUM + SHOULDER',
    color: '#34D399',
    options: [
      {
        label: 'Skull (#1) & Clavicle (#2)',
        sub: 'Protects brain · links shoulder to chest',
        isCorrect: true,
        hint: '',
      },
      {
        label: 'Patella (#11) & Fibula (#13)',
        sub: 'Kneecap & slender shin bone',
        isCorrect: false,
        hint: 'Those belong to the lower legs! Check the head & collarbone.',
      },
    ],
    winLine: 'Skull & Clavicle locked! Cranial armor initialized.',
  },
  {
    id: 'r2',
    tierNum: 2,
    speakerId: 'chem_adam',
    speakerName: 'Adam (Anatomy Lead)',
    chirpHz: 255,
    pitch: 0.94,
    title: 'Round 2/6 · Thoracic Cage & Core (#3–5)',
    lorePrompt:
      'Now shield the heart and lungs while stabilizing upright posture along the central column:',
    targetPartTag: 'RIB CAGE + SPINE',
    color: '#10B981',
    options: [
      {
        label: 'Phalanges (#14) & Femur (#10)',
        sub: 'Fingers, toes & thigh bone',
        isCorrect: false,
        hint: 'Phalanges are fingers/toes! Look at the breastbone, ribs, and spine.',
      },
      {
        label: 'Sternum (#3), Rib cage (#4) & Vertebral column (#5)',
        sub: 'Breastbone + rib shield + supporting spine',
        isCorrect: true,
        hint: '',
      },
    ],
    winLine: 'Sternum, Rib cage & Vertebral column anchored!',
  },
  {
    id: 'r3',
    tierNum: 3,
    speakerId: 'chem_adam',
    speakerName: 'Adam (Anatomy Lead)',
    chirpHz: 255,
    pitch: 0.94,
    title: 'Round 3/6 · Pelvis (#6) & 3 Joint Locks',
    lorePrompt:
      'Don Cempa must turn his neck, swing his sword 360°, and bend knees/elbows cleanly. Calibrate the 3 Living Joints:',
    targetPartTag: '3 LIVING JOINTS',
    color: '#F59E0B',
    options: [
      {
        label: 'Hinge (elbow/knee), Ball-and-Socket (shoulder/hip), Pivot (neck)',
        sub: 'Bend/straighten · all directions · rotation',
        isCorrect: true,
        hint: '',
      },
      {
        label: 'Pivot (kneecap), Hinge (rib cage), Locked Bone (shoulder)',
        sub: 'Restricts rotation during combat',
        isCorrect: false,
        hint: 'Remember: Hinge bends elbow/knee, Ball-and-Socket moves shoulder/hip, Pivot rotates the neck!',
      },
    ],
    winLine: 'Pelvis & all 3 Living Joints calibrated!',
  },
  {
    id: 'r4',
    tierNum: 4,
    speakerId: 'chem_ali',
    speakerName: 'Ali (Embalming Chemist)',
    chirpHz: 310,
    pitch: 1.0,
    title: 'Round 4/6 · Sword Arm Rig (#7–9 + Biceps)',
    lorePrompt:
      'To wield the Marigold Blade, forge the upper arm, twin forearm bones, and flexor muscle:',
    targetPartTag: 'ARMS + BICEPS',
    color: '#FB923C',
    options: [
      {
        label: 'Humerus (#7), Radius (#8), Ulna (#9) & Biceps',
        sub: 'Upper arm + forearm bones + arm-bending muscle',
        isCorrect: true,
        hint: '',
      },
      {
        label: 'Clavicle (#2), Tibia (#12) & Quadriceps',
        sub: 'Collarbone & shin bones',
        isCorrect: false,
        hint: 'Those belong to chest and legs! Pick Humerus, Radius, Ulna & Biceps.',
      },
    ],
    winLine: 'Sword arm bones & biceps flexed and armed!',
  },
  {
    id: 'r5',
    tierNum: 5,
    speakerId: 'chem_ali',
    speakerName: 'Ali (Embalming Chemist)',
    chirpHz: 310,
    pitch: 1.0,
    title: 'Round 5/6 · Sky-Jump Legs & Core (#10–11)',
    lorePrompt:
      'Leaping volcanic caldera rocks takes strong thigh power, kneecap shields, and core stability:',
    targetPartTag: 'FEMUR + QUADS + CORE',
    color: '#38BDF8',
    options: [
      {
        label: 'Femur (#10), Patella (#11), Quadriceps + Abdominals & Back',
        sub: 'Thigh + kneecap + squat/walk, core stability & posture',
        isCorrect: true,
        hint: '',
      },
      {
        label: 'Skull (#1), Sternum (#3) & Forearm Ulna (#9)',
        sub: 'Upper torso frame only',
        isCorrect: false,
        hint: 'Focus on thigh (Femur), kneecap (Patella), Quads, Core & Back posture!',
      },
    ],
    winLine: 'Femur, Patella, Quads & Core posture fused!',
  },
  {
    id: 'r6',
    tierNum: 6,
    speakerId: 'chem_ali',
    speakerName: 'Ali (Embalming Chemist)',
    chirpHz: 310,
    pitch: 1.0,
    title: 'Round 6/6 · Stance Base (#12–14)',
    lorePrompt:
      'Finish the 14-bone framework with the lower leg supports and precision digits for balance:',
    targetPartTag: 'TIBIA + FIBULA + PHALANGES',
    color: '#A78BFA',
    options: [
      {
        label: 'Rib cage (#4) & Pivot neck joint',
        sub: 'Thorax & neck support',
        isCorrect: false,
        hint: 'We need bones #12–14 at the shins, ankles, fingers, and toes!',
      },
      {
        label: 'Tibia (#12), Fibula (#13) & Phalanges (#14)',
        sub: 'Main shin + slender leg bone + fingers/toes',
        isCorrect: true,
        hint: '',
      },
    ],
    winLine: 'All 14 Bones, 3 Joints & 4 Muscle Groups assembled! Prepare the Embalming Cauldron!',
  },
];

const EMBALM_STEPS = [
  { step: 1, title: '1. Clean', detail: 'Wash dirt & microbes', color: '#38BDF8' },
  { step: 2, title: '2. Inject', detail: 'Embalming fluid veins', color: '#A855F7' },
  { step: 3, title: '3. Preserve', detail: 'Halt tissue decay', color: '#10B981' },
  { step: 4, title: '4. Seal', detail: 'Cotton & bandages', color: '#F59E0B' },
  { step: 5, title: '5. Store', detail: 'Cool, dry vault', color: '#F43F5E' },
];

function drawLabAlchemist(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  coatCol: string,
  trimCol: string,
  label: string,
  t: number,
  speaking: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const bob = speaking ? Math.abs(Math.sin(t * 9)) * 2 : Math.sin(t * 2.5) * 1;
  ctx.translate(0, -bob);

  // Coat & legs
  ctx.fillStyle = '#090612';
  ctx.fillRect(-5, -10, 4, 10);
  ctx.fillRect(1, -10, 4, 10);
  ctx.fillRect(-8, -28, 16, 19);
  ctx.fillStyle = coatCol;
  ctx.fillRect(-7, -27, 14, 17);
  ctx.fillStyle = trimCol;
  ctx.fillRect(-2, -26, 4, 14);
  // Head & goggles
  ctx.fillStyle = '#090612';
  ctx.fillRect(-8, -42, 16, 15);
  ctx.fillStyle = '#E6B89C';
  ctx.fillRect(-6, -40, 12, 11);
  ctx.fillStyle = trimCol;
  ctx.fillRect(-7, -38, 14, 4); // Goggles strap
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(-5, -37, 4, 3);
  ctx.fillRect(1, -37, 4, 3);

  ctx.fillStyle = '#090612';
  ctx.fillRect(-18, -54, 36, 10);
  ctx.fillStyle = trimCol;
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, -46);
  ctx.restore();
}

export const ChemistryForgeGame: React.FC<ChemistryForgeGameProps> = ({
  isRelicEarned,
  onCompleteForge,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'anatomy' | 'cauldron' | 'complete'>('anatomy');
  const [roundIdx, setRoundIdx] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [embalmNext, setEmbalmNext] = useState(1);
  const [gaugeDisplay, setGaugeDisplay] = useState(50);

  // Shuffled cauldron slots
  const cauldronFlasks = useMemo(
    () => [EMBALM_STEPS[2], EMBALM_STEPS[0], EMBALM_STEPS[4], EMBALM_STEPS[1], EMBALM_STEPS[3]],
    []
  );

  // Pure ref animation state (never calls setState at 60fps!)
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const roundIdxRef = useRef(roundIdx);
  roundIdxRef.current = roundIdx;
  const embalmNextRef = useRef(embalmNext);
  embalmNextRef.current = embalmNext;
  const needleRef = useRef(50);
  const burstTimerRef = useRef(0);
  const chooseOptRef = useRef<(idx: number) => void>(() => {});
  const pickFlaskRef = useRef<(stepNum: number) => void>(() => {});

  const currentRound = SURGICAL_ROUNDS[roundIdx] ?? SURGICAL_ROUNDS[0];

  useEffect(() => {
    if (phase === 'anatomy' && currentRound) {
      audioEngine.speakDialogue(
        currentRound.lorePrompt,
        currentRound.chirpHz,
        currentRound.pitch,
        0.95,
        'en-US'
      );
    } else if (phase === 'cauldron') {
      audioEngine.speakDialogue(
        'Now brew the five embalming chemistry steps in exact order: Clean, Inject, Preserve, Seal, and Store! Time your pour in the emerald zone for perfect calibration.',
        310,
        1.0,
        0.95,
        'en-US'
      );
    }
    return () => {
      audioEngine.stopSpeech();
    };
  }, [phase, roundIdx]);

  // 60fps Lab Blueprint + Bubbling Cauldron Canvas (Throttled UI readout ~8Hz)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    const start = last;
    let lastUiSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
      }
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      burstTimerRef.current = Math.max(0, burstTimerRef.current - dt);
      if (phaseRef.current === 'cauldron') {
        needleRef.current = 50 + Math.sin(t * 2.4) * 44;
        if (now - lastUiSync > 120) {
          lastUiSync = now;
          setGaugeDisplay(Math.round(needleRef.current));
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Warm candlelit apothecary studio backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0B0718');
      bg.addColorStop(1, '#1A1130');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Apothecary blueprint grid
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.1)';
      ctx.lineWidth = 1;
      for (let gx = 20; gx < w; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 20; gy < h; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const floorY = h - 14;
      ctx.fillStyle = '#090612';
      ctx.fillRect(0, floorY, w, 14);

      // Left & Right Lab NPCs: Adam & Ali
      drawLabAlchemist(
        ctx,
        Math.max(36, w * 0.14),
        floorY,
        '#065F46',
        '#34D399',
        'ADAM',
        t,
        phaseRef.current === 'anatomy' && roundIdxRef.current < 3
      );
      drawLabAlchemist(
        ctx,
        Math.min(w - 36, w * 0.86),
        floorY,
        '#9A3412',
        '#FBBF24',
        'ALI',
        t,
        phaseRef.current === 'cauldron' || roundIdxRef.current >= 3
      );

      // Center Operating Slab OR Cauldron
      const cx = w * 0.5;
      const doneTiers = phaseRef.current === 'anatomy' ? roundIdxRef.current : 6;

      if (phaseRef.current === 'anatomy') {
        const sy = Math.max(24, h * 0.16);
        const scale = Math.max(0.75, Math.min(1.25, h / 170));
        ctx.save();
        ctx.translate(cx, sy);
        ctx.scale(scale, scale);

        const drawPart = (
          lit: boolean,
          activeTarget: boolean,
          px: number,
          py: number,
          pw: number,
          ph: number,
          col = '#FAF5EE'
        ) => {
          if (activeTarget) {
            ctx.strokeStyle = Math.sin(t * 8) > 0 ? '#FEF08A' : '#10B981';
            ctx.lineWidth = 2;
            ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
          }
          ctx.fillStyle = lit ? col : 'rgba(148, 163, 184, 0.22)';
          ctx.fillRect(px, py, pw, ph);
        };

        // #1 Skull & #2 Clavicle (Tier 1)
        drawPart(doneTiers >= 1, doneTiers === 0, -11, 0, 22, 18, '#FAF5EE');
        drawPart(doneTiers >= 1, doneTiers === 0, -16, 20, 32, 4, '#34D399');
        // #3 Sternum, #4 Ribs & #5 Spine (Tier 2)
        drawPart(doneTiers >= 2, doneTiers === 1, -3, 25, 6, 30, '#10B981');
        drawPart(doneTiers >= 2, doneTiers === 1, -13, 28, 26, 4);
        drawPart(doneTiers >= 2, doneTiers === 1, -11, 36, 22, 4);
        drawPart(doneTiers >= 2, doneTiers === 1, -9, 44, 18, 4);
        // #6 Pelvis & 3 Joints (Tier 3)
        drawPart(doneTiers >= 3, doneTiers === 2, -12, 56, 24, 8, '#F59E0B');
        if (doneTiers >= 3 || doneTiers === 2) {
          ctx.fillStyle = doneTiers >= 3 ? '#F59E0B' : 'rgba(245,158,11,0.45)';
          ctx.fillRect(-3, 17, 6, 4); // Pivot neck
          ctx.fillRect(-20, 20, 5, 5); // Ball-and-socket shoulders
          ctx.fillRect(15, 20, 5, 5);
        }
        // #7-9 Arms + Biceps (Tier 4)
        drawPart(doneTiers >= 4, doneTiers === 3, -23, 26, 6, 28, '#FB923C');
        drawPart(doneTiers >= 4, doneTiers === 3, 17, 26, 6, 28, '#FB923C');
        // #10-11 Femur & Patella (Tier 5)
        drawPart(doneTiers >= 5, doneTiers === 4, -11, 66, 8, 22, '#38BDF8');
        drawPart(doneTiers >= 5, doneTiers === 4, 3, 66, 8, 22, '#38BDF8');
        // #12-14 Tibia, Fibula & Phalanges (Tier 6)
        drawPart(doneTiers >= 6, doneTiers === 5, -11, 90, 8, 24, '#A78BFA');
        drawPart(doneTiers >= 6, doneTiers === 5, 3, 90, 8, 24, '#A78BFA');

        ctx.restore();
      } else {
        // Stage 2: Bubbling Embalming Cauldron + Sweet-Spot Thermal Bar
        const cy = h * 0.52;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(cx - 52, cy - 12, 104, 52);
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 52, cy - 12, 104, 52);

        const liquidCol =
          phaseRef.current === 'complete'
            ? '#FDE047'
            : embalmNextRef.current >= 4
            ? '#10B981'
            : '#38BDF8';
        ctx.fillStyle = liquidCol;
        ctx.fillRect(cx - 46, cy - 18, 92, 10);

        for (let b = 0; b < 8; b++) {
          const bx = cx - 38 + ((b * 16 + t * 24) % 76);
          const by = cy - 22 - ((t * 40 + b * 12) % 42);
          ctx.fillStyle = b % 2 === 0 ? liquidCol : '#FEF08A';
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Thermal Calibration Bar above cauldron
        if (phaseRef.current === 'cauldron') {
          const barW = Math.min(220, w * 0.44);
          const bx = cx - barW * 0.5;
          const by = 14;
          ctx.fillStyle = '#090612';
          ctx.fillRect(bx - 2, by - 2, barW + 4, 14);
          ctx.fillStyle = '#1E1B4B';
          ctx.fillRect(bx, by, barW, 10);
          // Sweet zone (35..75)
          ctx.fillStyle = 'rgba(16, 185, 129, 0.75)';
          ctx.fillRect(bx + barW * 0.35, by, barW * 0.4, 10);
          // Moving Needle
          const nx = bx + (needleRef.current / 100) * barW;
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(nx - 2, by - 3, 4, 16);
        }
      }

      if (burstTimerRef.current > 0) {
        for (let s = 0; s < 10; s++) {
          const ang = (s / 10) * Math.PI * 2 + t * 4;
          const r = 24 + (1 - burstTimerRef.current) * 35;
          ctx.fillStyle = s % 2 === 0 ? '#FEF08A' : '#34D399';
          ctx.fillRect(cx + Math.cos(ang) * r, h * 0.45 + Math.sin(ang) * r, 4, 4);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleChooseOption = (opt: SurgicalRound['options'][number]) => {
    if (phase !== 'anatomy' || !currentRound) return;
    audioEngine.playUiClick();

    if (opt.isCorrect) {
      burstTimerRef.current = 0.7;
      audioEngine.playMarigoldPickup(roundIdx + 1);
      setFeedback({ ok: true, msg: currentRound.winLine });
      if (roundIdx + 1 >= SURGICAL_ROUNDS.length) {
        setPhase('cauldron');
        setEmbalmNext(1);
      } else {
        setRoundIdx((r) => r + 1);
      }
    } else {
      setHearts((prev) => (prev <= 1 ? 3 : prev - 1));
      setFeedback({ ok: false, msg: opt.hint });
    }
  };

  const handlePickFlask = useCallback(
    (stepNum: number) => {
      if (phase !== 'cauldron') return;
      if (stepNum === embalmNext) {
        const inZone = needleRef.current >= 32 && needleRef.current <= 78;
        burstTimerRef.current = 0.7;
        audioEngine.playMarigoldPickup(stepNum + 2);

        if (stepNum === 5) {
          setEmbalmNext(6);
          setPhase('complete');
          setFeedback(null);
          audioEngine.playRelicUnlock();
          audioEngine.speakDialogue(
            CHEMISTRY_ANATOMY_EXHIBIT.conclusion,
            255,
            0.95,
            0.94,
            'en-US'
          );
        } else {
          setEmbalmNext(stepNum + 1);
          setFeedback({
            ok: true,
            msg: inZone
              ? `Perfect emerald calibration on Step ${stepNum}! Now pour Step ${stepNum + 1}.`
              : `Step ${stepNum} sealed! Now pour Step ${stepNum + 1} (Clean → Inject → Preserve → Seal → Store).`,
          });
        }
      } else {
        audioEngine.playUiClick();
        setHearts((prev) => (prev <= 1 ? 3 : prev - 1));
        setFeedback({
          ok: false,
          msg: `Wrong sequence! Follow the 5 steps in order: Step ${embalmNext} of 5 comes next.`,
        });
      }
    },
    [phase, embalmNext]
  );

  chooseOptRef.current = (idx: number) => {
    const opt = currentRound?.options[idx];
    if (opt) handleChooseOption(opt);
  };
  pickFlaskRef.current = handlePickFlask;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const numMap: Record<string, number> = {
        Digit1: 1,
        Numpad1: 1,
        Digit2: 2,
        Numpad2: 2,
        Digit3: 3,
        Numpad3: 3,
        Digit4: 4,
        Numpad4: 4,
        Digit5: 5,
        Numpad5: 5,
      };
      const num = numMap[e.code];
      if (!num) return;

      if (phaseRef.current === 'anatomy' && num <= 2) {
        e.preventDefault();
        chooseOptRef.current(num - 1);
      } else if (phaseRef.current === 'cauldron' && num >= 1 && num <= 5) {
        e.preventDefault();
        pickFlaskRef.current(num);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleReset = () => {
    audioEngine.playUiClick();
    setPhase('anatomy');
    setRoundIdx(0);
    setHearts(3);
    setFeedback(null);
    setEmbalmNext(1);
  };

  return (
    <div className="flex flex-col gap-2 flex-1 min-h-0 select-none">
      {/* Compact Lab Status Strip */}
      <div className="shrink-0 bg-[#120B24] border-2 border-[#090612] px-2.5 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FlaskConical className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="font-mono-num text-[11px] sm:text-xs font-bold text-amber-200 truncate">
            {phase === 'anatomy'
              ? `Anatomy Forge · ${roundIdx + 1}/6 Systems (${currentRound.targetPartTag})`
              : phase === 'cauldron'
              ? `Embalming Rite · Step ${embalmNext}/5 (Gauge ${gaugeDisplay}%)`
              : 'Calavera Vessel Preserved!'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 ${i <= hearts ? 'text-rose-500 fill-rose-500' : 'text-slate-600'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleReset();
            }}
            className="coco-btn min-h-[36px] px-2 py-1 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </div>

      {/* Live Visual Apothecary & Skeleton Slab */}
      <div className="relative h-[165px] sm:h-[210px] shrink-0 bg-[#07050D] border-2 border-emerald-400/35 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Interactive Voiced Dialogue + Controls Area */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll flex flex-col gap-2">
        {phase === 'anatomy' && currentRound && (
          <div className="coco-panel coco-ornate p-2.5 sm:p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 border-2 border-[#090612] bg-[#120B24] overflow-hidden">
                <CharacterPortrait
                  characterId={currentRound.speakerId}
                  isSpeaking={false}
                  accentColor={currentRound.color}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[8px] sm:text-[9px] text-emerald-300 truncate">
                    {currentRound.speakerName} · {currentRound.title}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.speakDialogue(
                        currentRound.lorePrompt,
                        currentRound.chirpHz,
                        currentRound.pitch,
                        0.95,
                        'en-US'
                      );
                    }}
                    className="coco-btn p-1.5 text-amber-300 shrink-0 cursor-pointer"
                    title="Listen"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#FAF5EE] mt-1 leading-snug">
                  {currentRound.lorePrompt}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentRound.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleChooseOption(opt);
                  }}
                  className="coco-btn min-h-[48px] px-3 py-2 text-left hover:border-amber-300 cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#FAF5EE]">{opt.label}</div>
                    <div className="text-[11px] text-amber-200/75 mt-0.5">{opt.sub}</div>
                  </div>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold shrink-0">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>

            {feedback && (
              <div
                className={`px-3 py-1.5 border border-[#090612] text-xs font-semibold ${
                  feedback.ok ? 'bg-emerald-950 text-emerald-200' : 'bg-rose-950 text-rose-200'
                }`}
              >
                {feedback.msg}
              </div>
            )}
          </div>
        )}

        {phase === 'cauldron' && (
          <div className="coco-panel coco-ornate p-2.5 sm:p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 border-2 border-[#090612] bg-[#120B24] overflow-hidden">
                <CharacterPortrait
                  characterId="chem_ali"
                  isSpeaking={false}
                  accentColor="#EA580C"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[8px] sm:text-[9px] text-amber-300">
                    Ali · 5 Embalming Rites (Next: Step {embalmNext}/5)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      audioEngine.speakDialogue(
                        'Brew all five steps in exact order: Clean, Inject, Preserve, Seal, and Store!',
                        310,
                        1.0,
                        0.95,
                        'en-US'
                      )
                    }
                    className="coco-btn p-1.5 text-amber-300 shrink-0 cursor-pointer"
                    title="Listen"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#FAF5EE]/90 mt-1">
                  Tap the reagents in exact alchemical sequence! Strike inside the emerald bar zone for peak stability.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {cauldronFlasks.map((btn) => {
                const done = btn.step < embalmNext;
                return (
                  <button
                    key={btn.step}
                    type="button"
                    disabled={done}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handlePickFlask(btn.step);
                    }}
                    className={`min-h-[48px] px-2.5 py-2 border-2 text-left transition-colors ${
                      done
                        ? 'bg-emerald-950/75 border-emerald-400 text-emerald-100'
                        : 'coco-btn hover:border-amber-300 cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-bold" style={{ color: done ? '#34D399' : btn.color }}>
                      {btn.title} {done ? '✓' : ''}
                    </div>
                    <div className="text-[10px] text-[#FAF5EE]/75 truncate">{btn.detail}</div>
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div
                className={`px-3 py-1.5 border border-[#090612] text-xs font-semibold ${
                  feedback.ok ? 'bg-emerald-950 text-emerald-200' : 'bg-rose-950 text-rose-200'
                }`}
              >
                {feedback.msg}
              </div>
            )}
          </div>
        )}

        {phase === 'complete' && (
          <div className="coco-panel coco-ornate p-4 text-center space-y-3">
            <Sparkles className="w-9 h-9 text-amber-300 mx-auto" />
            <h4 className="font-crest text-lg font-bold text-[#FAF5EE]">
              Calavera Vessel Preserved!
            </h4>
            <p className="text-xs sm:text-sm text-[#FAF5EE]/90 leading-relaxed max-w-xl mx-auto">
              {CHEMISTRY_ANATOMY_EXHIBIT.conclusion}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {!isRelicEarned ? (
                <button
                  type="button"
                  onClick={onCompleteForge}
                  className="coco-cta min-h-[44px] px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Claim Chemistry Seal
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-950 border border-emerald-400 text-xs font-bold text-emerald-200">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Chemistry Seal Earned</span>
                </div>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="coco-btn min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Replay Lab
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
