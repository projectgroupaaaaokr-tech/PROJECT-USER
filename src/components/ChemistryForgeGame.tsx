import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, FlaskConical, RotateCcw, Sparkles } from 'lucide-react';
import { CHEMISTRY_ANATOMY_EXHIBIT } from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';

interface ChemistryForgeGameProps {
  isRelicEarned: boolean;
  onCompleteForge: () => void;
}

interface AnatomyStep {
  id: string;
  partKey: 'skull' | 'chest' | 'joints_upper' | 'arms' | 'legs_upper' | 'legs_lower';
  prompt: string;
  options: { id: string; label: string; isCorrect: boolean }[];
  fact: string;
}

const ANATOMY_STEPS: AnatomyStep[] = [
  {
    id: 'step_skull',
    partKey: 'skull',
    prompt: 'Adam: "First! Protect the brain and bridge the shoulder to the chest!"',
    options: [
      { id: 'a', label: 'Skull (#1) & Clavicle (#2)', isCorrect: true },
      { id: 'b', label: 'Femur (#10) & Patella (#11)', isCorrect: false },
      { id: 'c', label: 'Phalanges (#14) & Fibula (#13)', isCorrect: false },
    ],
    fact: 'Bone #1 Skull protects the brain; Bone #2 Clavicle connects the shoulder to the chest!',
  },
  {
    id: 'step_chest',
    partKey: 'chest',
    prompt: 'Adam: "Anchor the breastbone, guard the heart & lungs, and support upright posture!"',
    options: [
      { id: 'a', label: 'Radius (#8) & Ulna (#9)', isCorrect: false },
      { id: 'b', label: 'Sternum (#3), Rib Cage (#4) & Vertebral Column (#5)', isCorrect: true },
      { id: 'c', label: 'Pivot Joint & Tibia (#12)', isCorrect: false },
    ],
    fact: 'Sternum (#3) anchors the Rib Cage (#4) around vital organs, backed by the Vertebral Column (#5).',
  },
  {
    id: 'step_joints_upper',
    partKey: 'joints_upper',
    prompt: 'Adam: "Which joints rotate the neck and give the shoulder full 360° motion?"',
    options: [
      { id: 'a', label: 'Pivot Joint (neck) & Ball-and-Socket Joint (shoulder)', isCorrect: true },
      { id: 'b', label: 'Hinge Joint (neck) & Clavicle (elbow)', isCorrect: false },
      { id: 'c', label: 'Ball-and-Socket (knee) & Sternum (neck)', isCorrect: false },
    ],
    fact: 'Pivot joints rotate the neck, while Ball-and-Socket joints move in all directions at shoulder & hip!',
  },
  {
    id: 'step_arms',
    partKey: 'arms',
    prompt: 'Ali: "Assemble the arm framework with a Hinge Joint and twisting forearm bones!"',
    options: [
      { id: 'a', label: 'Humerus (#7), Radius (#8), Ulna (#9) & Biceps (Hinge Elbow)', isCorrect: true },
      { id: 'b', label: 'Tibia (#12), Fibula (#13) & Quadriceps', isCorrect: false },
      { id: 'c', label: 'Pelvis (#6) & Skull (#1)', isCorrect: false },
    ],
    fact: 'Humerus (#7) + Radius (#8) & Ulna (#9) pair with the Hinge elbow and biceps to bend the arm!',
  },
  {
    id: 'step_legs_upper',
    partKey: 'legs_upper',
    prompt: 'Ali: "Build the hip support, strongest thigh bone, and protective kneecap!"',
    options: [
      { id: 'a', label: 'Sternum (#3), Clavicle (#2) & Spine', isCorrect: false },
      { id: 'b', label: 'Pelvis (#6), Femur (#10), Patella (#11) & Quadriceps', isCorrect: true },
      { id: 'c', label: 'Ulna (#9) & Phalanges (#14)', isCorrect: false },
    ],
    fact: 'Pelvis (#6) transfers weight into the Femur (#10) and Patella (#11) kneecap!',
  },
  {
    id: 'step_legs_lower',
    partKey: 'legs_lower',
    prompt: 'Ali: "Finish the shin, slender lower leg bone, and fingers & toes!"',
    options: [
      { id: 'a', label: 'Tibia (#12), Fibula (#13) & Phalanges (#14)', isCorrect: true },
      { id: 'b', label: 'Skull (#1) & Humerus (#7)', isCorrect: false },
      { id: 'c', label: 'Clavicle (#2) & Rib Cage (#4)', isCorrect: false },
    ],
    fact: 'All 14 bones, 3 joints, and core/back/limb muscles are locked in!',
  },
];

const EMBALM_BUTTONS = [
  { step: 1, title: 'Clean', detail: 'Wash off dirt & microbes', color: '#38BDF8' },
  { step: 2, title: 'Inject', detail: 'Inject fluid into veins', color: '#A855F7' },
  { step: 3, title: 'Preserve', detail: 'Halt biological decay', color: '#10B981' },
  { step: 4, title: 'Seal', detail: 'Bandages & sealant', color: '#F59E0B' },
  { step: 5, title: 'Store', detail: 'Cool, dry storage', color: '#F43F5E' },
];

const PW = 160;
const PH = 112;

export const ChemistryForgeGame: React.FC<ChemistryForgeGameProps> = ({
  isRelicEarned,
  onCompleteForge,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'anatomy' | 'embalming' | 'complete'>('anatomy');
  const [stepIdx, setStepIdx] = useState(0);
  const [embalmNext, setEmbalmNext] = useState(1);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [flashTimer, setFlashTimer] = useState(0);

  // Shuffled flask order for embalming puzzle
  const shuffledFlasks = useMemo(
    () => [
      EMBALM_BUTTONS[2],
      EMBALM_BUTTONS[0],
      EMBALM_BUTTONS[4],
      EMBALM_BUTTONS[1],
      EMBALM_BUTTONS[3],
    ],
    []
  );

  const unlockedPartsCount = phase === 'anatomy' ? stepIdx : 6;
  const sealedStepsCount = phase === 'complete' ? 5 : phase === 'embalming' ? embalmNext - 1 : 0;

  useEffect(() => {
    if (flashTimer <= 0) return;
    const t = window.setTimeout(() => setFlashTimer(0), 260);
    return () => window.clearTimeout(t);
  }, [flashTimer]);

  // Drawn 14fps Pixel Skeleton + Alchemy Cauldron Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    let lastFrame = -1;

    const px = (x: number, y: number, w: number, h: number, col: string, ink = false) => {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (ink) {
        ctx.fillStyle = '#090612';
        ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      }
      ctx.fillStyle = col;
      ctx.fillRect(rx, ry, rw, rh);
    };

    const loop = (now: number) => {
      const sec = (now - start) / 1000;
      const frame = Math.floor(sec * 14);
      if (frame === lastFrame) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastFrame = frame;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0E0A1C';
      ctx.fillRect(0, 0, PW, PH);

      // Lab Wall Bricks & Stone Bench
      px(0, 92, PW, 20, '#1E293B', true);
      px(10, 12, 68, 80, '#17122D', true);

      // Skeleton Blueprint Silhouette inside stone frame
      const boneCol = phase === 'complete' ? '#FEF08A' : '#FAF5EE';
      const glowGold = phase === 'complete' || sealedStepsCount >= 3;
      const cx = 44;

      // Dim outline slots
      ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(cx - 8, 18, 16, 14); // Skull slot
      ctx.fillRect(cx - 9, 34, 18, 20); // Rib/Spine slot
      ctx.fillRect(cx - 17, 34, 6, 20); // L Arm
      ctx.fillRect(cx + 11, 34, 6, 20); // R Arm
      ctx.fillRect(cx - 8, 56, 6, 28); // L Leg
      ctx.fillRect(cx + 2, 56, 6, 28); // R Leg

      // 1) Skull + Clavicle
      if (unlockedPartsCount >= 1) {
        px(cx - 7, 18, 14, 12, boneCol, true);
        ctx.fillStyle = glowGold ? '#10B981' : '#090612';
        ctx.fillRect(cx - 4, 22, 3, 3);
        ctx.fillRect(cx + 1, 22, 3, 3);
        px(cx - 10, 32, 20, 3, boneCol, true);
      }
      // 2) Chest & Spine
      if (unlockedPartsCount >= 2) {
        px(cx - 2, 35, 4, 20, boneCol, true);
        px(cx - 8, 37, 16, 3, boneCol, true);
        px(cx - 7, 42, 14, 3, boneCol, true);
        px(cx - 6, 47, 12, 3, boneCol, true);
      }
      // 3) Joints highlight
      if (unlockedPartsCount >= 3) {
        const pulse = frame % 4 < 2 ? '#F59E0B' : '#34D399';
        px(cx - 2, 30, 4, 3, pulse);
        px(cx - 13, 33, 4, 4, pulse);
        px(cx + 9, 33, 4, 4, pulse);
      }
      // 4) Arms
      if (unlockedPartsCount >= 4) {
        px(cx - 16, 36, 4, 18, boneCol, true);
        px(cx + 12, 36, 4, 18, boneCol, true);
      }
      // 5) Pelvis + Thighs
      if (unlockedPartsCount >= 5) {
        px(cx - 9, 54, 18, 5, boneCol, true);
        px(cx - 8, 60, 5, 11, boneCol, true);
        px(cx + 3, 60, 5, 11, boneCol, true);
      }
      // 6) Shin + Feet
      if (unlockedPartsCount >= 6) {
        px(cx - 8, 72, 5, 13, boneCol, true);
        px(cx + 3, 72, 5, 13, boneCol, true);
        px(cx - 10, 85, 7, 3, '#F59E0B', true);
        px(cx + 3, 85, 7, 3, '#F59E0B', true);
      }

      // RIGHT HALF: Alchemy Cauldron & 5 Embalming Bottles
      const potX = 118;
      px(potX - 18, 64, 36, 24, '#334155', true);
      px(potX - 20, 61, 40, 5, '#475569', true);
      const liquidCol =
        sealedStepsCount >= 5
          ? '#FDE047'
          : sealedStepsCount >= 3
          ? '#10B981'
          : sealedStepsCount >= 1
          ? '#38BDF8'
          : '#312E81';
      px(potX - 16, 62, 32, 3, liquidCol);

      // Bubbles rising from cauldron
      for (let b = 0; b < 3 + sealedStepsCount * 2; b++) {
        const bx = potX - 12 + ((b * 9 + frame) % 24);
        const by = 59 - ((frame * 2 + b * 7) % 28);
        ctx.fillStyle = b % 2 === 0 ? liquidCol : '#FEF08A';
        ctx.fillRect(bx, by, 2, 2);
      }

      // 5 Mini Seal Orbs above Cauldron
      for (let s = 0; s < 5; s++) {
        const lit = s < sealedStepsCount;
        px(88 + s * 13, 24 - (lit && frame % 4 < 2 ? 1 : 0), 8, 8, lit ? EMBALM_BUTTONS[s].color : '#1E1538', true);
      }

      if (flashTimer > 0) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
        ctx.fillRect(0, 0, PW, PH);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [unlockedPartsCount, sealedStepsCount, phase, flashTimer]);

  const currentAnatomy = ANATOMY_STEPS[stepIdx];

  const handlePickAnatomy = (isCorrect: boolean) => {
    if (!currentAnatomy) return;
    if (isCorrect) {
      audioEngine.playMarigoldPickup(stepIdx + 1);
      setFlashTimer(1);
      setFeedback({ ok: true, msg: currentAnatomy.fact });
      if (stepIdx + 1 >= ANATOMY_STEPS.length) {
        window.setTimeout(() => {
          setPhase('embalming');
          setFeedback({
            ok: true,
            msg: 'Skeleton assembled! Now brew the 5 Embalming Steps in exact order (1 → 5)!',
          });
        }, 700);
      } else {
        setStepIdx((i) => i + 1);
      }
    } else {
      audioEngine.playUiClick();
      setFeedback({
        ok: false,
        msg: 'Check Adam & Ali’s clues — pick the matching bone or joint group!',
      });
    }
  };

  const handlePickFlask = (stepNum: number) => {
    if (phase !== 'embalming') return;
    if (stepNum === embalmNext) {
      audioEngine.playMarigoldPickup(stepNum + 2);
      setFlashTimer(1);
      const info = EMBALM_BUTTONS[stepNum - 1];
      if (stepNum === 5) {
        setEmbalmNext(6);
        setPhase('complete');
        audioEngine.playRelicUnlock();
        setFeedback({
          ok: true,
          msg: CHEMISTRY_ANATOMY_EXHIBIT.conclusion,
        });
        onCompleteForge();
      } else {
        setEmbalmNext(stepNum + 1);
        setFeedback({
          ok: true,
          msg: `Step ${stepNum} (${info.title}) locked! Choose Step ${stepNum + 1} next.`,
        });
      }
    } else {
      audioEngine.playUiClick();
      setFeedback({
        ok: false,
        msg: `Order matters! Right now the cauldron needs Step ${embalmNext} of 5 (Clean → Inject → Preserve → Seal → Store).`,
      });
    }
  };

  const handleReset = () => {
    audioEngine.playUiClick();
    setPhase('anatomy');
    setStepIdx(0);
    setEmbalmNext(1);
    setFeedback(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
      {/* LEFT: Drawn Pixel Anatomy Slab & Cauldron */}
      <div className="lg:col-span-6 bg-[#090612] border-[3px] border-[#090612] flex flex-col justify-between p-3">
        <div className="flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2 font-pixel text-[9px] text-emerald-300">
            <FlaskConical className="w-4 h-4" />
            <span>
              {phase === 'anatomy'
                ? `PHASE 1 · BONES (${unlockedPartsCount}/6)`
                : phase === 'embalming'
                ? `PHASE 2 · EMBALMING (${sealedStepsCount}/5)`
                : 'VESSEL PRESERVED!'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="coco-btn flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-bold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 text-amber-300" />
            <span>Restart</span>
          </button>
        </div>

        <div className="relative flex-1 flex items-center justify-center bg-[#07050D] border-2 border-emerald-400/30 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={PW}
            height={PH}
            className="w-full h-auto max-h-[54vh] aspect-[160/112] block"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="pointer-events-none absolute inset-0 gba-scanlines opacity-30" />
        </div>
      </div>

      {/* RIGHT: Interactive Academic Gameplay Panel */}
      <div className="lg:col-span-6 coco-panel rounded-none p-4 flex flex-col justify-between gap-3 overflow-y-auto studio-scroll">
        {phase === 'anatomy' && currentAnatomy && (
          <div className="space-y-3">
            <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-emerald-300">
              Anatomy Assembly · Step {stepIdx + 1} / {ANATOMY_STEPS.length}
            </div>
            <p className="text-sm sm:text-base font-bold text-[#FAF5EE] bg-[#120B24] border-2 border-[#090612] p-3.5 leading-relaxed">
              {currentAnatomy.prompt}
            </p>
            <div className="space-y-2">
              {currentAnatomy.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickAnatomy(opt.isCorrect)}
                  className="coco-btn w-full text-left px-4 py-3 rounded-none text-xs sm:text-sm font-semibold hover:border-amber-300 cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'embalming' && (
          <div className="space-y-3">
            <div className="font-mono-num text-xs font-bold uppercase tracking-wider text-amber-300">
              Alchemical Preservation Brew · Next Step: #{embalmNext} of 5
            </div>
            <p className="text-sm font-bold text-[#FAF5EE] bg-[#120B24] border-2 border-[#090612] p-3.5">
              Ali: &ldquo;Select the five embalming steps in exact laboratory order so Don Cempa’s calavera vessel stays preserved!&rdquo;
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {shuffledFlasks.map((btn) => {
                const done = btn.step < embalmNext;
                return (
                  <button
                    key={btn.step}
                    type="button"
                    disabled={done}
                    onClick={() => handlePickFlask(btn.step)}
                    className={`p-3 border-2 text-left transition-colors ${
                      done
                        ? 'bg-emerald-950/60 border-emerald-400 text-emerald-100 cursor-default'
                        : 'coco-btn cursor-pointer hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm" style={{ color: done ? '#34D399' : btn.color }}>
                        {btn.title}
                      </span>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#FAF5EE]/75 mt-0.5">{btn.detail}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'complete' && (
          <div className="space-y-3 py-4 text-center">
            <Sparkles className="w-10 h-10 text-amber-300 mx-auto" />
            <h4 className="font-crest text-xl font-bold text-[#FAF5EE]">
              Calavera Vessel Preserved!
            </h4>
            <p className="text-xs sm:text-sm text-[#FAF5EE]/85 leading-relaxed">
              {CHEMISTRY_ANATOMY_EXHIBIT.conclusion}
            </p>
            {(isRelicEarned || sealedStepsCount >= 5) && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950 border-2 border-emerald-400 text-xs font-bold text-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                <span>Chemistry Seal Earned</span>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div
            className={`px-3.5 py-2.5 border-2 border-[#090612] text-xs font-semibold leading-snug ${
              feedback.ok ? 'bg-emerald-950/80 text-emerald-100' : 'bg-rose-950/80 text-rose-100'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </div>
    </div>
  );
};
