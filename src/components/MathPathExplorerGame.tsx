import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpToLine,
  BookOpen,
  CheckCircle2,
  Heart,
  RotateCcw,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import {
  MATH_CONNECTION_POINTS,
  MATH_SEGMENTS,
  evalMathPathY,
  getMathSegmentAt,
} from '../engine/mathPath';
import { NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';
import { CalaveraCrestIcon, PixelDiamondIcon } from './Icons';

interface MathPathExplorerGameProps {
  npc: NpcProfile;
  isRelicEarned: boolean;
  onClose: () => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
  onTrackQuest3D: () => void;
}

interface EquationChoice {
  label: string;
  isCorrect: boolean;
  evalFn: (x: number) => number;
  wrongHint?: string;
}

interface LinePuzzleSpec {
  segId: number;
  code: string;
  title: string;
  type: 'line';
  startPt: { x: number; y: number };
  endPt: { x: number; y: number };
  clue: string;
  successNote: string;
  choices: EquationChoice[];
}

interface ParabolaPuzzleSpec {
  segId: number;
  code: string;
  title: string;
  type: 'parabola';
  startPt: { x: number; y: number };
  vertexPt: { x: number; y: number };
  endPt: { x: number; y: number };
  clue: string;
  successNote: string;
  choices: EquationChoice[];
}

type MathSegmentPuzzle = LinePuzzleSpec | ParabolaPuzzleSpec;

const MATH_PUZZLES: MathSegmentPuzzle[] = [
  {
    segId: 1,
    code: 'L1',
    title: 'Line 1 · Gate Ascent (0 ≤ x ≤ 8)',
    type: 'line',
    startPt: { x: 0, y: 0 },
    endPt: { x: 8, y: 6 },
    clue: 'Connect (0, 0) to Anchor (8, 6). Slope m = 6 / 8 = 0.75.',
    successNote: 'Line y = 0.75x locks the western ramp to (8, 6)!',
    choices: [
      {
        label: 'y = (4/3)x',
        isCorrect: false,
        evalFn: (x) => (4 / 3) * x,
        wrongHint: 'Overshoots above (8, 6)! Check rise/run = 6/8.',
      },
      {
        label: 'y = 0.75x',
        isCorrect: true,
        evalFn: (x) => 0.75 * x,
      },
      {
        label: 'y = 0.75x + 6',
        isCorrect: false,
        evalFn: (x) => 0.75 * x + 6,
        wrongHint: 'Starts at y = 6 instead of Gate (0, 0)!',
      },
      {
        label: 'y = -0.75x + 6',
        isCorrect: false,
        evalFn: (x) => -0.75 * x + 6,
        wrongHint: 'Plunges downward instead of climbing to (8, 6).',
      },
    ],
  },
  {
    segId: 2,
    code: 'P1',
    title: 'Parabola 1 · Marigold Arch (8 ≤ x ≤ 20)',
    type: 'parabola',
    startPt: { x: 8, y: 6 },
    vertexPt: { x: 14, y: 15 },
    endPt: { x: 20, y: 6 },
    clue: 'Vertex at crest (14, 15), opens downward to (20, 6).',
    successNote: 'Arch y = -0.25(x - 14)² + 15 crests at (14, 15)!',
    choices: [
      {
        label: 'y = 0.25(x - 14)² + 15',
        isCorrect: false,
        evalFn: (x) => 0.25 * (x - 14) ** 2 + 15,
        wrongHint: 'Positive a cups upward into the sky instead of arching!',
      },
      {
        label: 'y = -0.25(x + 14)² + 15',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x + 14) ** 2 + 15,
        wrongHint: '(x + 14) shifts the crest to x = -14!',
      },
      {
        label: 'y = -0.25(x - 14)² + 15',
        isCorrect: true,
        evalFn: (x) => -0.25 * (x - 14) ** 2 + 15,
      },
      {
        label: 'y = -0.5(x - 14)² + 15',
        isCorrect: false,
        evalFn: (x) => -0.5 * (x - 14) ** 2 + 15,
        wrongHint: 'Drops too steeply beneath Pier (20, 6).',
      },
    ],
  },
  {
    segId: 3,
    code: 'L2',
    title: 'Line 2 · Sky Causeway (20 ≤ x ≤ 24)',
    type: 'line',
    startPt: { x: 20, y: 6 },
    endPt: { x: 24, y: 6 },
    clue: 'Horizontal bridge linking (20, 6) and (24, 6) at constant height.',
    successNote: 'Causeway y = 6 links the twin piers across (20, 6) to (24, 6)!',
    choices: [
      {
        label: 'y = 6',
        isCorrect: true,
        evalFn: () => 6,
      },
      {
        label: 'y = 6x',
        isCorrect: false,
        evalFn: (x) => 6 * x,
        wrongHint: 'Shoots steeply into the clouds!',
      },
      {
        label: 'y = x - 14',
        isCorrect: false,
        evalFn: (x) => x - 14,
        wrongHint: 'Climbs past crystal (24, 6) to y = 10.',
      },
      {
        label: 'y = 0.25x + 1',
        isCorrect: false,
        evalFn: (x) => 0.25 * x + 1,
        wrongHint: 'Drifts above (24, 6) to y = 7.',
      },
    ],
  },
  {
    segId: 4,
    code: 'P2',
    title: 'Parabola 2 · Valley Dip (24 ≤ x ≤ 32)',
    type: 'parabola',
    startPt: { x: 24, y: 6 },
    vertexPt: { x: 28, y: 2 },
    endPt: { x: 32, y: 6 },
    clue: 'Vertex at valley (28, 2), opens upward to (32, 6).',
    successNote: 'Cradle y = 0.25(x - 28)² + 2 swoops through valley (28, 2)!',
    choices: [
      {
        label: 'y = -0.25(x - 28)² + 2',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x - 28) ** 2 + 2,
        wrongHint: 'Negative a flips downward beneath the canyon!',
      },
      {
        label: 'y = 0.5(x - 28)² + 2',
        isCorrect: false,
        evalFn: (x) => 0.5 * (x - 28) ** 2 + 2,
        wrongHint: 'Rises too steeply past (32, 6).',
      },
      {
        label: 'y = 0.25(x + 28)² + 2',
        isCorrect: false,
        evalFn: (x) => 0.25 * (x + 28) ** 2 + 2,
        wrongHint: 'Shifts vertex to x = -28!',
      },
      {
        label: 'y = 0.25(x - 28)² + 2',
        isCorrect: true,
        evalFn: (x) => 0.25 * (x - 28) ** 2 + 2,
      },
    ],
  },
  {
    segId: 5,
    code: 'L3',
    title: 'Line 3 · Altar Ramp (32 ≤ x ≤ 36)',
    type: 'line',
    startPt: { x: 32, y: 6 },
    endPt: { x: 36, y: 14 },
    clue: 'Climb from (32, 6) to (36, 14). Slope m = (14-6)/(36-32) = 2.',
    successNote: 'Steep ramp y = 2x - 58 climbs cleanly to cliff (36, 14)!',
    choices: [
      {
        label: 'y = 2x + 6',
        isCorrect: false,
        evalFn: (x) => 2 * x + 6,
        wrongHint: 'y-intercept +6 places the beam way above (32, 6)!',
      },
      {
        label: 'y = 2x - 58',
        isCorrect: true,
        evalFn: (x) => 2 * x - 58,
      },
      {
        label: 'y = 0.5x - 10',
        isCorrect: false,
        evalFn: (x) => 0.5 * x - 10,
        wrongHint: 'Slope 0.5 only reaches y = 8 at x = 36.',
      },
      {
        label: 'y = 4x - 122',
        isCorrect: false,
        evalFn: (x) => 4 * x - 122,
        wrongHint: 'Slope 4 rockets far above cliff (36, 14).',
      },
    ],
  },
  {
    segId: 6,
    code: 'P3',
    title: 'Parabola 3 · Altar Crest (36 ≤ x ≤ 44)',
    type: 'parabola',
    startPt: { x: 36, y: 14 },
    vertexPt: { x: 40, y: 16 },
    endPt: { x: 44, y: 14 },
    clue: 'Final crown with peak (40, 16) reaching Sky Altar (44, 14).',
    successNote: 'Summit crown y = -0.125(x - 40)² + 16 reaches Sky Altar (44, 14)!',
    choices: [
      {
        label: 'y = -0.25(x - 40)² + 16',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x - 40) ** 2 + 16,
        wrongHint: 'Drops below the Sky Altar pier at x = 44.',
      },
      {
        label: 'y = 0.125(x - 40)² + 16',
        isCorrect: false,
        evalFn: (x) => 0.125 * (x - 40) ** 2 + 16,
        wrongHint: 'Cups upward instead of cresting down to (44, 14)!',
      },
      {
        label: 'y = -0.125(x - 40)² + 16',
        isCorrect: true,
        evalFn: (x) => -0.125 * (x - 40) ** 2 + 16,
      },
      {
        label: 'y = -0.125(x + 40)² + 16',
        isCorrect: false,
        evalFn: (x) => -0.125 * (x + 40) ** 2 + 16,
        wrongHint: 'Shifts the vertex to x = -40!',
      },
    ],
  },
];

interface SparkToken {
  id: string;
  x: number;
  yOffset: number;
  collected: boolean;
}

interface GorgeHazard {
  id: string;
  baseX: number;
  range: number;
  speed: number;
  phase: number;
  baseYOffset: number;
}

const INITIAL_SPARKS: SparkToken[] = [
  { id: 's1', x: 4, yOffset: 1.3, collected: false },
  { id: 's2', x: 11, yOffset: 1.5, collected: false },
  { id: 's3', x: 14, yOffset: 1.6, collected: false },
  { id: 's4', x: 17, yOffset: 1.5, collected: false },
  { id: 's5', x: 22, yOffset: 1.4, collected: false },
  { id: 's6', x: 28, yOffset: 1.6, collected: false },
  { id: 's7', x: 34, yOffset: 1.5, collected: false },
  { id: 's8', x: 40, yOffset: 1.6, collected: false },
];

const GORGE_HAZARDS: GorgeHazard[] = [
  { id: 'h1', baseX: 14, range: 2.8, speed: 1.8, phase: 0, baseYOffset: 1.2 },
  { id: 'h2', baseX: 28, range: 2.5, speed: 2.1, phase: 1.6, baseYOffset: 1.4 },
  { id: 'h3', baseX: 40, range: 2.6, speed: 2.3, phase: 3.1, baseYOffset: 1.3 },
];

function drawDonCempaRunner(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  facing: number,
  walkPhase: number,
  moving: boolean,
  dashing: boolean,
  hurtBlink: boolean
) {
  if (hurtBlink) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale * facing, scale);

  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3 : 0;
  ctx.translate(0, -bob);

  // Dash trail
  if (dashing) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.fillRect(-24, -44, 18, 40);
  }

  // Shadow
  ctx.fillStyle = 'rgba(9,6,18,0.55)';
  ctx.fillRect(-10, -2 + bob, 20, 4);

  const stride = moving ? Math.sin(walkPhase) : 0;
  // Legs
  ctx.fillStyle = '#090612';
  ctx.fillRect(-7 + stride * 4, -14, 6, 14);
  ctx.fillRect(1 - stride * 4, -14, 6, 14);
  ctx.fillStyle = '#312E81';
  ctx.fillRect(-6 + stride * 4, -13, 4, 11);
  ctx.fillRect(2 - stride * 4, -13, 4, 11);

  // Torso + Gold Trim
  ctx.fillStyle = '#090612';
  ctx.fillRect(-9, -30, 18, 17);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-8, -29, 16, 15);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-2, -28, 4, 13);

  // Skull Head + Marigold Crown
  ctx.fillStyle = '#090612';
  ctx.fillRect(-10, -47, 20, 18);
  ctx.fillStyle = '#FAF5EE';
  ctx.fillRect(-8, -45, 16, 14);
  // Eyes
  ctx.fillStyle = '#120B24';
  ctx.fillRect(-4, -41, 4, 4);
  ctx.fillRect(2, -41, 4, 4);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-3, -40, 2, 2);
  ctx.fillRect(3, -40, 2, 2);
  // Marigold Crown
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-9, -49, 18, 4);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-3, -51, 6, 3);

  ctx.restore();
}

function drawOmarNpc(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  t: number,
  speaking: boolean
) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);

  const bob = speaking ? Math.abs(Math.sin(t * 9)) * 2 : Math.sin(t * 2.5) * 1;
  ctx.translate(0, -bob);

  // Legs
  ctx.fillStyle = '#090612';
  ctx.fillRect(-6, -13, 5, 13);
  ctx.fillRect(1, -13, 5, 13);
  // Teal Architect Tunic
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(-8, -30, 16, 17);
  ctx.strokeStyle = '#090612';
  ctx.lineWidth = 2;
  ctx.strokeRect(-8, -30, 16, 17);
  ctx.fillStyle = '#2DD4BF';
  ctx.fillRect(-3, -29, 6, 14);
  // Compass Tablet in Hand
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(7, -25, 6, 8);
  // Head + Hair + Architect Visor
  ctx.fillStyle = '#090612';
  ctx.fillRect(-9, -46, 18, 16);
  ctx.fillStyle = '#E6B89C';
  ctx.fillRect(-7, -44, 14, 12);
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(-8, -47, 16, 4);
  ctx.fillStyle = '#090612';
  ctx.fillRect(-4, -40, 3, 3);
  ctx.fillRect(2, -40, 3, 3);

  // Speech beacon bubble
  ctx.fillStyle = '#090612';
  ctx.fillRect(-20, -61, 40, 12);
  ctx.fillStyle = '#2DD4BF';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OMAR', 0, -52);

  ctx.restore();
}

const OMAR_SEGMENT_LORE: Record<number, string> = {
  1: 'Don Cempa! El Rey Calavera shattered the Sky-Bridge! Compute the slope from Gate (0,0) to (8,6) to ignite Span L1.',
  2: 'Magnificent footing! Now arch Parabola P1 with crest (14, 15) across the chasm to (20, 6)!',
  3: 'Steady! Span L2 stays level at height y = 6 between piers (20, 6) and (24, 6).',
  4: 'Careful—the gorge dips low! Cradle Parabola P2 down through valley vertex (28, 2).',
  5: 'Almost to the clouds! Ramp L3 climbs steeply at slope m = 2 from (32, 6) to cliff (36, 14).',
  6: 'One final arch! Crown Parabola P3 over peak (40, 16) straight into Sky Altar (44, 14)!',
};

export const MathPathExplorerGame: React.FC<MathPathExplorerGameProps> = ({
  isRelicEarned,
  onClose,
  onCompleteDialogueQuest,
  onTrackQuest3D,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [solvedSegIds, setSolvedSegIds] = useState<number[]>([]);
  const [activePuzzleSegId, setActivePuzzleSegId] = useState<number | null>(null);
  const [previewChoiceIdx, setPreviewChoiceIdx] = useState<number | null>(null);
  const [puzzleFeedback, setPuzzleFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [sparksCollected, setSparksCollected] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [victoryReached, setVictoryReached] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [mathPosHud, setMathPosHud] = useState({ x: 0, y: 0 });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [omarLine, setOmarLine] = useState<string | null>(
    'Bienvenido, Don Cempa! El Rey shattered my Golden Sky-Bridge over the Gorge of Cempasúchil. Forge 3 linear beams and 3 parabolic arches from (0,0) to Sky Altar (44,14)!'
  );

  const playerRef = useRef({
    x: 0.0,
    y: evalMathPathY(0.0),
    vy: 0,
    onGround: true,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    moving: false,
    dashTimer: 0,
    dashCd: 0,
    invulnTimer: 0,
    checkpointX: 0.0,
  });

  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const touchHeldRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const leftPtrIdRef = useRef<number | null>(null);
  const rightPtrIdRef = useRef<number | null>(null);
  const targetMathXRef = useRef<number | null>(null);
  const sparksRef = useRef<SparkToken[]>(INITIAL_SPARKS.map((s) => ({ ...s })));
  const solvedRef = useRef<number[]>(solvedSegIds);
  solvedRef.current = solvedSegIds;
  const activePuzzleRef = useRef<number | null>(activePuzzleSegId);
  activePuzzleRef.current = activePuzzleSegId;
  const previewChoiceIdxRef = useRef<number | null>(previewChoiceIdx);
  previewChoiceIdxRef.current = previewChoiceIdx;
  const victoryRef = useRef(victoryReached);
  victoryRef.current = victoryReached;
  const omarLineRef = useRef<string | null>(omarLine);
  omarLineRef.current = omarLine;
  const showCheatSheetRef = useRef(showCheatSheet);
  showCheatSheetRef.current = showCheatSheet;
  const chooseEqRef = useRef<(idx: number) => void>(() => {});
  const lastActionTapRef = useRef<Record<string, number>>({});
  const toastTimerRef = useRef<number | null>(null);
  const lastEdgeHintRef = useRef(0);
  const cameraXRef = useRef(3.2);

  useEffect(() => {
    audioEngine.speakDialogue(
      'Bienvenido, Don Cempa! El Rey shattered my Golden Sky-Bridge over the Gorge of Cempasúchil. Forge three lines and three parabolas to reach the Sky Altar!',
      295,
      1.0,
      0.96,
      'en-US'
    );
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  const unlockedMaxX = useMemo(() => {
    let maxX = 0;
    for (const seg of MATH_SEGMENTS) {
      if (solvedSegIds.includes(seg.id)) {
        maxX = Math.max(maxX, seg.xMax);
      } else {
        break;
      }
    }
    return maxX;
  }, [solvedSegIds]);

  const unlockedMaxXRef = useRef(unlockedMaxX);
  unlockedMaxXRef.current = unlockedMaxX;

  const nextUnsolvedSeg = useMemo(
    () => MATH_SEGMENTS.find((s) => !solvedSegIds.includes(s.id)) ?? null,
    [solvedSegIds]
  );
  const nextUnsolvedSegRef = useRef(nextUnsolvedSeg);
  nextUnsolvedSegRef.current = nextUnsolvedSeg;

  const currentPuzzle = useMemo(
    () => MATH_PUZZLES.find((p) => p.segId === activePuzzleSegId) ?? null,
    [activePuzzleSegId]
  );

  const showQuickToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);
  const showQuickToastRef = useRef(showQuickToast);
  showQuickToastRef.current = showQuickToast;

  const openForgeForSegment = useCallback((segId: number) => {
    audioEngine.playUiClick();
    targetMathXRef.current = null;
    touchHeldRef.current.left = false;
    touchHeldRef.current.right = false;
    leftPtrIdRef.current = null;
    rightPtrIdRef.current = null;
    setOmarLine(null);
    setActivePuzzleSegId(segId);
    setPreviewChoiceIdx(null);
    setPuzzleFeedback(null);
  }, []);

  const triggerJump = useCallback(() => {
    const p = playerRef.current;
    if (activePuzzleRef.current !== null) return;
    setOmarLine(null);
    if (p.onGround) {
      p.vy = 11.8;
      p.onGround = false;
      audioEngine.playUiClick();
    }
  }, []);

  const triggerDash = useCallback(() => {
    const p = playerRef.current;
    if (activePuzzleRef.current !== null) return;
    setOmarLine(null);
    if (p.dashCd <= 0) {
      p.dashTimer = 0.22;
      p.dashCd = 0.75;
      p.invulnTimer = Math.max(p.invulnTimer, 0.28);
      audioEngine.playUiClick();
    }
  }, []);

  // Keyboard support + blur input reset (never swallow directional keys or kill multi-touch!)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      // Always record directional keys so holding movement right as Forge closes works instantly
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
        targetMathXRef.current = null;
        if (activePuzzleRef.current === null) setOmarLine(null);
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
        targetMathXRef.current = null;
        if (activePuzzleRef.current === null) setOmarLine(null);
      }

      if (e.code === 'Escape') {
        if (activePuzzleRef.current !== null) {
          e.preventDefault();
          setActivePuzzleSegId(null);
          setPreviewChoiceIdx(null);
          return;
        }
        if (showCheatSheetRef.current) {
          e.preventDefault();
          setShowCheatSheet(false);
          return;
        }
        if (omarLineRef.current) {
          e.preventDefault();
          setOmarLine(null);
          return;
        }
      }

      if (activePuzzleRef.current !== null) {
        const digitMap: Record<string, number> = {
          Digit1: 0,
          Numpad1: 0,
          Digit2: 1,
          Numpad2: 1,
          Digit3: 2,
          Numpad3: 2,
          Digit4: 3,
          Numpad4: 3,
        };
        if (e.code in digitMap && !e.repeat) {
          e.preventDefault();
          chooseEqRef.current(digitMap[e.code]);
        }
        return;
      }

      if (target && target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) {
        target.blur();
      }

      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        triggerJump();
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') && !e.repeat) {
        triggerDash();
      }
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        if (omarLineRef.current && e.code === 'Enter') {
          e.preventDefault();
          setOmarLine(null);
        } else if (nextUnsolvedSegRef.current) {
          e.preventDefault();
          openForgeForSegment(nextUnsolvedSegRef.current.id);
        } else if (omarLineRef.current) {
          e.preventDefault();
          setOmarLine(null);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };
    const clearHeld = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      touchHeldRef.current.left = false;
      touchHeldRef.current.right = false;
      leftPtrIdRef.current = null;
      rightPtrIdRef.current = null;
      targetMathXRef.current = null;
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (leftPtrIdRef.current !== null && e.pointerId === leftPtrIdRef.current) {
        leftPtrIdRef.current = null;
        touchHeldRef.current.left = false;
      }
      if (rightPtrIdRef.current !== null && e.pointerId === rightPtrIdRef.current) {
        rightPtrIdRef.current = null;
        touchHeldRef.current.right = false;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clearHeld);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clearHeld);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [triggerJump, triggerDash, openForgeForSegment]);

  // Main 60fps Canvas Platformer + Live Curve Preview Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    const start = last;
    let lastHudSync = 0;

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

      const p = playerRef.current;
      const maxX = unlockedMaxXRef.current;

      // Update Player Physics if no equation modal is blocking
      if (activePuzzleRef.current === null && !victoryRef.current) {
        const rightHeld = keysRef.current.right || touchHeldRef.current.right;
        const leftHeld = keysRef.current.left || touchHeldRef.current.left;
        let dir = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
        if (dir === 0 && targetMathXRef.current !== null) {
          const dx = targetMathXRef.current - p.x;
          if (Math.abs(dx) > 0.14) dir = dx > 0 ? 1 : -1;
          else targetMathXRef.current = null;
        }
        if (p.dashTimer > 0) {
          dir = p.facing;
        }
        const speed = p.dashTimer > 0 ? 12.5 : 5.4;
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.dashCd = Math.max(0, p.dashCd - dt);
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);

        if (dir !== 0) {
          p.facing = dir > 0 ? 1 : -1;
          p.moving = true;
          p.walkPhase += dt * (p.dashTimer > 0 ? 22 : 12);
          let nextX = Math.max(-2.2, Math.min(44.2, p.x + dir * speed * dt));
          const frontierLimit = maxX === 0 ? 1.45 : maxX + 0.88;
          // Prevent walking straight off an unforged chasm edge when grounded, with clear prompt
          if (p.onGround && dir > 0 && maxX < 44 && nextX > frontierLimit) {
            nextX = Math.min(nextX, frontierLimit);
            targetMathXRef.current = null;
            if (now - lastEdgeHintRef.current > 2400 && nextUnsolvedSegRef.current) {
              lastEdgeHintRef.current = now;
              const ns = nextUnsolvedSegRef.current;
              showQuickToastRef.current(`Chasm ahead! Tap Forge ${ns.code} (${ns.xMin}→${ns.xMax}) or press E!`);
            }
          }
          p.x = nextX;
        } else {
          p.moving = false;
        }

        // Check ground support: Generous Gate Terrace (-2.4..1.75), Stone Anchor piers, and solved beams
        const onStartPier = p.x >= -2.4 && p.x <= 1.75;
        const onAnchorPier = MATH_CONNECTION_POINTS.some(
          (pt) => pt.x <= maxX + 0.88 && Math.abs(p.x - pt.x) <= 1.15
        );
        const seg = getMathSegmentAt(Math.max(0, p.x));
        const segSolved = seg ? solvedRef.current.includes(seg.id) : false;
        const hasGround = onStartPier || onAnchorPier || (segSolved && p.x >= 0 && p.x <= maxX + 0.88);
        const surfaceY = p.x <= 0 ? 0 : evalMathPathY(Math.min(44, Math.max(0, p.x)));

        if (!p.onGround || !hasGround) {
          p.vy -= 26 * dt;
          p.y += p.vy * dt;
          if (hasGround && p.vy <= 0 && p.y <= surfaceY + 0.25 && p.y >= surfaceY - 1.6) {
            p.y = surfaceY;
            p.vy = 0;
            p.onGround = true;
          }
        } else {
          p.y = surfaceY;
          p.vy = 0;
        }

        // Respawn at last solved checkpoint if player leaps into canyon abyss
        if (p.y < -3.5) {
          targetMathXRef.current = null;
          p.x = Math.max(0.2, Math.min(p.checkpointX, maxX));
          p.y = evalMathPathY(Math.max(0, p.x)) + 0.35;
          p.vy = 0;
          p.onGround = true;
          setHearts((prev) => Math.max(1, prev - 1));
        }

        // Update checkpoint when passing an anchor
        for (const pt of MATH_CONNECTION_POINTS) {
          if (pt.x <= maxX + 0.2 && Math.abs(p.x - pt.x) < 0.7) {
            p.checkpointX = pt.x;
          }
        }

        // Collect Aerial Marigold Sparks
        for (const sp of sparksRef.current) {
          if (sp.collected) continue;
          const sy = evalMathPathY(sp.x) + sp.yOffset;
          if (Math.hypot(p.x - sp.x, p.y + 0.9 - sy) < 1.35) {
            sp.collected = true;
            audioEngine.playMarigoldPickup(1);
            setSparksCollected((c) => c + 1);
          }
        }

        // Check Eclipse Gorge Hazard Collisions
        if (p.invulnTimer <= 0 && maxX >= 8) {
          for (const hz of GORGE_HAZARDS) {
            if (hz.baseX > maxX) continue;
            const hx = hz.baseX + Math.sin(t * hz.speed + hz.phase) * hz.range;
            const hy = evalMathPathY(Math.min(44, Math.max(0, hx))) + hz.baseYOffset + Math.cos(t * 3 + hz.phase) * 0.45;
            if (Math.hypot(p.x - hx, p.y + 0.8 - hy) < 1.1) {
              p.invulnTimer = 1.25;
              p.vy = 6.5;
              p.onGround = false;
              setHearts((prev) => {
                if (prev <= 1) {
                  // Respawn at checkpoint with refreshed shields
                  p.x = p.checkpointX;
                  p.y = evalMathPathY(p.x);
                  p.vy = 0;
                  p.onGround = true;
                  return 3;
                }
                return prev - 1;
              });
              break;
            }
          }
        }

        // Reach Sky Altar at (44, 14) with all 6 spans forged
        if (solvedRef.current.length >= 6 && p.x >= 42.5 && p.onGround) {
          victoryRef.current = true;
          setVictoryReached(true);
          audioEngine.playRelicUnlock();
          audioEngine.speakDialogue(
            'Extraordinary! All six piecewise beams reunite Gate (0,0) with Sky Altar (44,14)!',
            295,
            1.0,
            0.96,
            'en-US'
          );
        }
      }

      // Sync position HUD every ~120ms
      if (now - lastHudSync > 120) {
        lastHudSync = now;
        setMathPosHud({ x: p.x, y: p.y });
      }

      // Camera smooth follow
      const pxPerMathX = Math.max(18, Math.min(34, w / 14.5));
      const pxPerMathY = pxPerMathX * 1.1;
      const targetCamX = Math.max(4.5, Math.min(40.5, p.x + 2.2));
      cameraXRef.current += (targetCamX - cameraXRef.current) * Math.min(1, dt * 6);

      const toScreenX = (mx: number) => w * 0.36 + (mx - cameraXRef.current) * pxPerMathX;
      const toScreenY = (my: number) => h * 0.78 - my * pxPerMathY;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Night Fiesta Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#090418');
      sky.addColorStop(0.6, '#1D0F38');
      sky.addColorStop(1, '#31133E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Parallax Stars
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 173 - cameraXRef.current * 4) % w + w) % w;
        const sy = ((i * 61) % (h * 0.55));
        ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : 'rgba(255,255,255,0.55)';
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }

      // Gorge Grid Lines (Subtle coordinate reference)
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
      for (let gx = 0; gx <= 46; gx += 4) {
        const sx = toScreenX(gx);
        if (sx < -20 || sx > w + 20) continue;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 18; gy += 2) {
        const sy = toScreenY(gy);
        if (sy < -20 || sy > h + 20) continue;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
      }

      // Draw Gorge Lava Floor far below
      const lavaY = toScreenY(-2.4);
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(0, lavaY, w, h - lavaY + 20);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(0, lavaY, w, 4);

      // Draw Western Gate Terrace (-2.4 to 1.75) so Omar & Don Cempa have ample runway!
      const terraceLeft = toScreenX(-2.4);
      const terraceRight = toScreenX(1.75);
      const terraceY = toScreenY(0);
      if (terraceRight > -20 && terraceLeft < w + 20) {
        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(terraceLeft, terraceY, terraceRight - terraceLeft, h - terraceY);
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.strokeRect(terraceLeft, terraceY, terraceRight - terraceLeft, h - terraceY);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(terraceLeft - 2, terraceY - 4, terraceRight - terraceLeft + 4, 8);
      }

      // Draw Stone Piers at each connection point
      for (const pt of MATH_CONNECTION_POINTS) {
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (sx < -50 || sx > w + 50) continue;

        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(sx - 22, sy, 44, h - sy);
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 22, sy, 44, h - sy);

        // Top Gold Cap
        ctx.fillStyle = pt.x <= maxX ? '#F59E0B' : '#475569';
        ctx.fillRect(sx - 25, sy - 4, 50, 8);

        // Coordinate Pill Label
        ctx.fillStyle = '#090612';
        ctx.fillRect(sx - 22, sy + 10, 44, 16);
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`(${pt.x},${pt.y})`, sx, sy + 21);
      }

      // Draw Faint Blueprint Dashed Path for all segments
      for (const seg of MATH_SEGMENTS) {
        const isSolved = solvedRef.current.includes(seg.id);
        const isNext = seg.id === (solvedRef.current.length + 1);
        if (!isSolved && !isNext) continue;

        ctx.save();
        ctx.beginPath();
        const steps = 28;
        for (let i = 0; i <= steps; i++) {
          const mx = seg.xMin + ((seg.xMax - seg.xMin) * i) / steps;
          const my = evalMathPathY(mx);
          const sx = toScreenX(mx);
          const sy = toScreenY(my);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        if (isSolved) {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Live Equation Choice Preview Beam when forging!
      if (activePuzzleRef.current !== null && previewChoiceIdxRef.current !== null) {
        const puzzle = MATH_PUZZLES.find((q) => q.segId === activePuzzleRef.current);
        const choice = puzzle?.choices[previewChoiceIdxRef.current];
        if (puzzle && choice) {
          const seg = MATH_SEGMENTS.find((s) => s.id === puzzle.segId);
          if (seg) {
            ctx.save();
            ctx.beginPath();
            const steps = 32;
            for (let i = 0; i <= steps; i++) {
              const mx = seg.xMin + ((seg.xMax - seg.xMin) * i) / steps;
              const my = choice.evalFn(mx);
              const sx = toScreenX(mx);
              const sy = toScreenY(my);
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.setLineDash([8, 5]);
            ctx.strokeStyle = choice.isCorrect ? '#34D399' : '#FB7185';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Draw Sky Altar at (44, 14)
      const altarX = toScreenX(44);
      const altarY = toScreenY(14);
      if (altarX > -60 && altarX < w + 60) {
        ctx.fillStyle = solvedRef.current.length >= 6 ? '#F59E0B' : '#475569';
        ctx.fillRect(altarX - 18, altarY - 36, 36, 36);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(altarX, altarY - 48 + Math.sin(t * 4) * 4, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Collectible Aerial Marigold Sparks
      for (const sp of sparksRef.current) {
        if (sp.collected) continue;
        const sx = toScreenX(sp.x);
        const sy = toScreenY(evalMathPathY(sp.x) + sp.yOffset) + Math.sin(t * 5 + sp.x) * 4;
        if (sx < -20 || sx > w + 20) continue;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Swooping Eclipse Hazards
      for (const hz of GORGE_HAZARDS) {
        if (hz.baseX > maxX) continue;
        const hx = hz.baseX + Math.sin(t * hz.speed + hz.phase) * hz.range;
        const hy = evalMathPathY(Math.min(44, Math.max(0, hx))) + hz.baseYOffset + Math.cos(t * 3 + hz.phase) * 0.45;
        const sx = toScreenX(hx);
        const sy = toScreenY(hy);
        if (sx < -30 || sx > w + 30) continue;

        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090612';
        ctx.fillRect(sx - 14, sy - 4 + Math.sin(t * 14) * 3, 28, 4);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(sx - 4, sy - 2, 3, 3);
        ctx.fillRect(sx + 2, sy - 2, 3, 3);
      }

      // Draw Omar Moatasem at Gate (-0.85, 0) and waiting at Sky Altar (44,14)
      const omarGateX = toScreenX(-0.85);
      const omarGateY = toScreenY(0);
      if (omarGateX > -50 && omarGateX < w + 50) {
        drawOmarNpc(ctx, omarGateX, omarGateY, Math.max(0.7, Math.min(0.95, pxPerMathX / 28)), t, solvedRef.current.length === 0);
      }
      if (altarX > -50 && altarX < w + 50 && solvedRef.current.length >= 5) {
        drawOmarNpc(ctx, altarX + 26, altarY, Math.max(0.7, Math.min(0.95, pxPerMathX / 28)), t, true);
      }

      // Draw Don Cempa
      const playerSX = toScreenX(p.x);
      const playerSY = toScreenY(p.y);
      drawDonCempaRunner(
        ctx,
        playerSX,
        playerSY,
        Math.max(0.72, Math.min(1.0, pxPerMathX / 28)),
        p.facing,
        p.walkPhase,
        p.moving,
        p.dashTimer > 0,
        p.invulnTimer > 0 && Math.floor(t * 16) % 2 === 0
      );

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePuzzleRef.current !== null || victoryRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const w = Math.max(10, rect.width);
    const pxPerMathX = Math.max(18, Math.min(34, w / 14.5));
    const clickMathX = cameraXRef.current + (e.clientX - rect.left - w * 0.36) / pxPerMathX;

    // Tapping near Omar toggles Omar hint without blocking movement
    if (e.type === 'pointerdown' && Math.abs(clickMathX - -0.85) < 0.75) {
      const nextSegId = solvedRef.current.length + 1;
      const line =
        OMAR_SEGMENT_LORE[nextSegId] ??
        'All six beams are forged! Sprint across P3 up to Sky Altar (44, 14)!';
      setOmarLine(line);
      audioEngine.speakDialogue(line, 295, 1.0, 0.96, 'en-US');
      return;
    }

    // Tapping right onto the unforged dashed blueprint span or next pier opens Forge directly
    const nextSeg = nextUnsolvedSegRef.current;
    if (e.type === 'pointerdown' && nextSeg && clickMathX > unlockedMaxXRef.current + 1.55) {
      openForgeForSegment(nextSeg.id);
      return;
    }

    // Dismiss floating Omar banner and walk toward tapped coordinate immediately
    setOmarLine(null);
    targetMathXRef.current = Math.max(-2.1, Math.min(44.2, clickMathX));
  };

  const handleChooseEquation = (idx: number) => {
    if (!currentPuzzle) return;
    const choice = currentPuzzle.choices[idx];
    setPreviewChoiceIdx(idx);
    audioEngine.playUiClick();

    if (choice.isCorrect) {
      audioEngine.playMarigoldPickup(currentPuzzle.segId);
      const nextSegId = currentPuzzle.segId + 1;
      setSolvedSegIds((prev) =>
        prev.includes(currentPuzzle.segId) ? prev : [...prev, currentPuzzle.segId]
      );
      // Unlock movement & bridge IMMEDIATELY (zero blocking timeout!)
      setActivePuzzleSegId(null);
      setPreviewChoiceIdx(null);
      setPuzzleFeedback(null);
      const loreMsg =
        OMAR_SEGMENT_LORE[nextSegId] ??
        'All six beams are forged! Sprint across P3 up to Sky Altar (44, 14)!';
      showQuickToast(`${currentPuzzle.successNote}`);
      audioEngine.speakDialogue(loreMsg, 295, 1.0, 0.96, 'en-US');
    } else {
      setPuzzleFeedback({
        ok: false,
        msg: choice.wrongHint ?? 'Check the dashed preview beam—adjust your equation!',
      });
    }
  };
  chooseEqRef.current = handleChooseEquation;

  const handleResetRun = () => {
    audioEngine.playUiClick();
    keysRef.current = { left: false, right: false };
    touchHeldRef.current = { left: false, right: false };
    leftPtrIdRef.current = null;
    rightPtrIdRef.current = null;
    targetMathXRef.current = null;
    playerRef.current = {
      x: 0.0,
      y: evalMathPathY(0.0),
      vy: 0,
      onGround: true,
      facing: 1,
      walkPhase: 0,
      moving: false,
      dashTimer: 0,
      dashCd: 0,
      invulnTimer: 0,
      checkpointX: 0.0,
    };
    sparksRef.current = INITIAL_SPARKS.map((s) => ({ ...s }));
    setSolvedSegIds([]);
    setActivePuzzleSegId(null);
    setPreviewChoiceIdx(null);
    setOmarLine(null);
    setToastMsg(null);
    setSparksCollected(0);
    setHearts(3);
    setVictoryReached(false);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#070414]/95 flex flex-col w-full h-[100dvh] overflow-hidden select-none">
      {/* SLIM TOP HEADER */}
      <div className="shrink-0 bg-[#100824] border-b-[3px] border-[#090612] px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalaveraCrestIcon className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-crest text-xs sm:text-base font-bold text-[#FAF5EE] truncate">
              Sky-Bridge Runner · Math Gorge
            </h2>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono-num text-amber-200/85">
              <span>Spans {solvedSegIds.length}/6</span>
              <span>·</span>
              <span>Sparks {sparksCollected}/{INITIAL_SPARKS.length}</span>
              <span>·</span>
              <span>({mathPosHud.x.toFixed(1)}, {mathPosHud.y.toFixed(1)})</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 px-1.5 py-1 bg-[#1B1136] border border-[#090612]">
            {[1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 ${
                  i <= hearts ? 'text-rose-500 fill-rose-500' : 'text-slate-600'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onPointerDown={(e) => e.currentTarget.blur()}
            onClick={(e) => {
              e.currentTarget.blur();
              setShowCheatSheet((v) => !v);
            }}
            className="coco-btn min-h-[38px] px-2.5 py-1 rounded-none text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Equations</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleResetRun();
            }}
            title="Reset Run"
            className="coco-btn min-h-[38px] min-w-[38px] p-2 rounded-none text-sky-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            title="Exit"
            className="coco-btn min-h-[38px] min-w-[38px] p-2 rounded-none bg-rose-950 text-rose-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FULL-HEIGHT PLAYABLE GAME CANVAS */}
      <div className="relative flex-1 min-h-0 bg-[#08041A] overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointer}
          onPointerMove={(e) => {
            if (e.buttons > 0) handleCanvasPointer(e);
          }}
          className="w-full h-full block touch-none cursor-pointer"
        />

        {toastMsg && !currentPuzzle && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="coco-panel px-3 py-1.5 bg-emerald-950/95 border-emerald-400 text-emerald-100 text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          </div>
        )}

        {/* CHEAT SHEET / ACADEMIC EQUATION REFERENCE MODAL */}
        {showCheatSheet && (
          <div className="absolute inset-x-2 top-2 bottom-2 sm:inset-auto sm:top-3 sm:right-3 sm:w-96 coco-panel coco-ornate p-3 overflow-y-auto studio-scroll z-20 space-y-2">
            <div className="flex items-center justify-between border-b border-amber-300/30 pb-1.5">
              <span className="font-crest text-xs font-bold text-amber-300">
                Omar&apos;s Sky-Bridge Equations (0 ≤ x ≤ 44)
              </span>
              <button
                type="button"
                onClick={() => setShowCheatSheet(false)}
                className="coco-btn p-1 text-rose-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {MATH_SEGMENTS.map((s) => (
              <div key={s.id} className="p-2 bg-[#120B24] border border-[#090612] text-xs">
                <div className="font-bold text-amber-300">
                  {s.code} · {s.name}
                </div>
                <div className="font-mono-num text-[#FAF5EE]">{s.equation}</div>
                <div className="text-[11px] text-sky-200/80">{s.domainText}</div>
              </div>
            ))}
          </div>
        )}

        {/* FLOATING EQUATION FORGE DRAWER (DOES NOT CRUSH CANVAS!) */}
        {currentPuzzle && (
          <div className="absolute inset-x-2 bottom-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-xl coco-panel coco-ornate p-3 space-y-2 z-20 bg-[#120B24]/95">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-pixel text-[9px] text-amber-300 truncate">
                  {currentPuzzle.title}
                </div>
                <p className="text-[11px] text-[#FAF5EE]/85 mt-0.5">{currentPuzzle.clue}</p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setActivePuzzleSegId(null);
                  setPreviewChoiceIdx(null);
                }}
                className="coco-btn p-1.5 text-rose-200 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {currentPuzzle.choices.map((ch, idx) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleChooseEquation(idx);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 text-left font-mono-num text-xs font-bold border-2 transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                    previewChoiceIdx === idx
                      ? ch.isCorrect
                        ? 'bg-emerald-900 border-emerald-400 text-emerald-100'
                        : 'bg-rose-950 border-rose-400 text-rose-100'
                      : 'coco-btn hover:border-amber-300'
                  }`}
                >
                  <span className="truncate">{ch.label}</span>
                  <span className="hidden sm:inline-block px-1 py-0.5 bg-[#090612]/80 text-amber-300 text-[9px] shrink-0">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>

            {puzzleFeedback && (
              <div
                className={`px-2.5 py-1.5 border border-[#090612] text-[11px] font-semibold flex items-center gap-1.5 ${
                  puzzleFeedback.ok ? 'bg-emerald-950/90 text-emerald-200' : 'bg-rose-950/90 text-rose-200'
                }`}
              >
                {puzzleFeedback.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{puzzleFeedback.msg}</span>
              </div>
            )}
          </div>
        )}

        {/* FLOATING OMAR LORE DIALOGUE (TAP TO DISMISS OR READ) */}
        {omarLine && !currentPuzzle && !victoryReached && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <DialogueTextbox
                characterId="omar"
                speakerName="Omar Moatasem"
                speakerRole="Math Architect"
                text={omarLine}
                accentColor="#14B8A6"
                charDelayMs={22}
                voiceHz={295}
                onAdvance={() => setOmarLine(null)}
                onReplayVoice={() =>
                  audioEngine.speakDialogue(omarLine, 295, 1.0, 0.96, 'en-US')
                }
                topRightActions={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOmarLine(null);
                    }}
                    className="coco-btn p-1 rounded-none text-amber-200 cursor-pointer"
                    title="Hide Omar"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              />
            </div>
          </div>
        )}

        {/* VICTORY OVERLAY */}
        {(victoryReached || (isRelicEarned && solvedSegIds.length >= 6)) && (
          <div className="absolute inset-0 bg-[#090612]/80 flex items-center justify-center p-4 z-30">
            <div className="coco-panel coco-ornate max-w-md w-full p-5 text-center space-y-3">
              <PixelDiamondIcon className="w-10 h-10 mx-auto" />
              <h3 className="font-crest text-xl font-bold text-amber-300">
                Sky-Bridge Complete!
              </h3>
              <p className="text-xs sm:text-sm text-[#FAF5EE]/90">
                Omar Moatasem salutes you! All 6 piecewise spans link (0, 0) to Sky Altar (44, 14)!
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!isRelicEarned && (
                  <button
                    type="button"
                    onClick={() => onCompleteDialogueQuest('math')}
                    className="coco-cta flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Claim Math Seal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!isRelicEarned) onCompleteDialogueQuest('math');
                    onTrackQuest3D();
                  }}
                  className={`${isRelicEarned ? 'coco-cta' : 'coco-btn'} flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer`}
                >
                  Walk 3D Sky-Bridge
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="coco-btn flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Plaza
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ERGONOMIC MOBILE THUMB CONTROLLER DOCK */}
      <div className="shrink-0 bg-[#120A24] border-t-[3px] border-[#090612] px-3 py-2 flex items-center justify-between gap-2 touch-none">
        {/* Left / Right Large Touch Buttons with isolated pointerId tracking */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Run Left"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              targetMathXRef.current = null;
              setOmarLine(null);
              leftPtrIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              touchHeldRef.current.left = true;
            }}
            onPointerUp={(e) => {
              if (leftPtrIdRef.current === null || e.pointerId === leftPtrIdRef.current) {
                leftPtrIdRef.current = null;
                touchHeldRef.current.left = false;
              }
            }}
            onPointerCancel={(e) => {
              if (leftPtrIdRef.current === null || e.pointerId === leftPtrIdRef.current) {
                leftPtrIdRef.current = null;
                touchHeldRef.current.left = false;
              }
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === leftPtrIdRef.current) {
                leftPtrIdRef.current = null;
                touchHeldRef.current.left = false;
              }
            }}
            onLostPointerCapture={() => {
              leftPtrIdRef.current = null;
              touchHeldRef.current.left = false;
            }}
            className="coco-btn w-14 h-12 sm:w-16 sm:h-12 flex items-center justify-center rounded-none active:bg-amber-400 active:text-[#090612] cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            aria-label="Run Right"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              targetMathXRef.current = null;
              setOmarLine(null);
              rightPtrIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              touchHeldRef.current.right = true;
            }}
            onPointerUp={(e) => {
              if (rightPtrIdRef.current === null || e.pointerId === rightPtrIdRef.current) {
                rightPtrIdRef.current = null;
                touchHeldRef.current.right = false;
              }
            }}
            onPointerCancel={(e) => {
              if (rightPtrIdRef.current === null || e.pointerId === rightPtrIdRef.current) {
                rightPtrIdRef.current = null;
                touchHeldRef.current.right = false;
              }
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === rightPtrIdRef.current) {
                rightPtrIdRef.current = null;
                touchHeldRef.current.right = false;
              }
            }}
            onLostPointerCapture={() => {
              rightPtrIdRef.current = null;
              touchHeldRef.current.right = false;
            }}
            className="coco-btn w-14 h-12 sm:w-16 sm:h-12 flex items-center justify-center rounded-none active:bg-amber-400 active:text-[#090612] cursor-pointer"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Center Context Prompt: FORGE SPAN (always visible synchronously when next span exists!) */}
        {nextUnsolvedSeg && !currentPuzzle && !victoryReached ? (
          <button
            type="button"
            onPointerDown={(e) => e.currentTarget.blur()}
            onClick={(e) => {
              e.currentTarget.blur();
              openForgeForSegment(nextUnsolvedSeg.id);
            }}
            className="coco-cta min-h-[48px] px-3 sm:px-5 py-2 flex items-center gap-1.5 text-xs font-bold animate-pulse cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Forge {nextUnsolvedSeg.code} ({nextUnsolvedSeg.xMin}→{nextUnsolvedSeg.xMax})
            </span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
              E
            </span>
          </button>
        ) : (
          <span className="hidden sm:inline text-xs font-mono-num text-amber-200/80">
            A/D Move · Space Jump · Shift Dash · Sprint to Altar (44, 14)!
          </span>
        )}

        {/* Right: DASH + JUMP Thumb Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Dash"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              const now = performance.now();
              if (now - (lastActionTapRef.current.dash ?? 0) < 130) return;
              lastActionTapRef.current.dash = now;
              triggerDash();
            }}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              const now = performance.now();
              if (now - (lastActionTapRef.current.dash ?? 0) < 130) return;
              lastActionTapRef.current.dash = now;
              triggerDash();
            }}
            className="coco-btn w-12 h-12 sm:w-14 sm:h-12 flex flex-col items-center justify-center rounded-none text-sky-200 font-pixel text-[7.5px] cursor-pointer active:scale-95"
          >
            <Wind className="w-4 h-4 mb-0.5" />
            <span>DASH</span>
          </button>
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              const now = performance.now();
              if (now - (lastActionTapRef.current.jump ?? 0) < 130) return;
              lastActionTapRef.current.jump = now;
              triggerJump();
            }}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              const now = performance.now();
              if (now - (lastActionTapRef.current.jump ?? 0) < 130) return;
              lastActionTapRef.current.jump = now;
              triggerJump();
            }}
            className="coco-cta w-14 h-12 sm:w-16 sm:h-12 flex flex-col items-center justify-center rounded-none text-[#120B24] font-pixel text-[8px] cursor-pointer active:scale-95"
          >
            <ArrowUpToLine className="w-4 h-4 mb-0.5" />
            <span>JUMP</span>
          </button>
        </div>
      </div>
    </div>
  );
};
