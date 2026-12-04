import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  RotateCcw,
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
import {
  CalaveraCrestIcon,
  PixelBookIcon,
  PixelDiamondIcon,
  PixelFlameIcon,
} from './Icons';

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
  clueSteps: string;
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
  clueSteps: string;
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
    clueSteps: '',
    successNote: 'Line y = 0.75x locks the western ramp to (8, 6).',
    choices: [
      {
        label: 'y = (4/3)x',
        isCorrect: false,
        evalFn: (x) => (4 / 3) * x,
        wrongHint: 'The dashed beam overshoots above the anchor crystal.',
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
        wrongHint: 'This rafter misses the stone footing at Gate (0, 0).',
      },
      {
        label: 'y = -0.75x + 6',
        isCorrect: false,
        evalFn: (x) => -0.75 * x + 6,
        wrongHint: 'That span plunges into the gorge instead of climbing toward (8, 6).',
      },
    ],
  },
  {
    segId: 2,
    code: 'P1',
    title: 'Parabola 1 · First Marigold Arch (8 ≤ x ≤ 20)',
    type: 'parabola',
    startPt: { x: 8, y: 6 },
    vertexPt: { x: 14, y: 15 },
    endPt: { x: 20, y: 6 },
    clueSteps: '',
    successNote: 'The golden arch spans cleanly from (8, 6) over crest (14, 15) to (20, 6).',
    choices: [
      {
        label: 'y = 0.25(x - 14)² + 15',
        isCorrect: false,
        evalFn: (x) => 0.25 * (x - 14) ** 2 + 15,
        wrongHint: 'That curve cups upward into the night sky instead of arching.',
      },
      {
        label: 'y = -0.25(x + 14)² + 15',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x + 14) ** 2 + 15,
        wrongHint: 'The arch crest drifts far off the gorge markers.',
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
        wrongHint: 'The dashed arch drops sharply below the far stone pier at (20, 6).',
      },
    ],
  },
  {
    segId: 3,
    code: 'L2',
    title: 'Line 2 · Mid Sky-Bridge (20 ≤ x ≤ 24)',
    type: 'line',
    startPt: { x: 20, y: 6 },
    endPt: { x: 24, y: 6 },
    clueSteps: '',
    successNote: 'Causeway y = 6 links the twin piers across (20, 6) to (24, 6).',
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
        wrongHint: 'The beam rockets straight into the clouds.',
      },
      {
        label: 'y = x - 14',
        isCorrect: false,
        evalFn: (x) => x - 14,
        wrongHint: 'The far end climbs right past the waiting crystal at (24, 6).',
      },
      {
        label: 'y = 0.25x + 1',
        isCorrect: false,
        evalFn: (x) => 0.25 * x + 1,
        wrongHint: 'This span drifts slightly above the eastern pier.',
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
    clueSteps: '',
    successNote: 'The marigold cradle dips gracefully through valley marker (28, 2).',
    choices: [
      {
        label: 'y = -0.25(x - 28)² + 2',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x - 28) ** 2 + 2,
        wrongHint: 'The dashed curve plunges downward beneath the valley crystal.',
      },
      {
        label: 'y = 0.5(x - 28)² + 2',
        isCorrect: false,
        evalFn: (x) => 0.5 * (x - 28) ** 2 + 2,
        wrongHint: 'The walls of this cradle rise too steeply past (32, 6).',
      },
      {
        label: 'y = 0.25(x + 28)² + 2',
        isCorrect: false,
        evalFn: (x) => 0.25 * (x + 28) ** 2 + 2,
        wrongHint: 'This arch settles on the wrong side of the canyon.',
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
    clueSteps: '',
    successNote: 'Steep stairway y = 2x - 58 climbs from (32, 6) to the upper ledge at (36, 14).',
    choices: [
      {
        label: 'y = 2x + 6',
        isCorrect: false,
        evalFn: (x) => 2 * x + 6,
        wrongHint: 'This stair rises far above the canyon rim.',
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
        wrongHint: 'This slope falls short beneath the cliff crystal at (36, 14).',
      },
      {
        label: 'y = 4x - 122',
        isCorrect: false,
        evalFn: (x) => 4 * x - 122,
        wrongHint: 'Too steep — the beam overshoots the cliff ledge.',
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
    clueSteps: '',
    successNote: 'The final crown spans over peak (40, 16) straight to the Sky Altar at (44, 14)!',
    choices: [
      {
        label: 'y = -0.25(x - 40)² + 16',
        isCorrect: false,
        evalFn: (x) => -0.25 * (x - 40) ** 2 + 16,
        wrongHint: 'This span dips below the Sky Altar foundation at (44, 14).',
      },
      {
        label: 'y = 0.125(x - 40)² + 16',
        isCorrect: false,
        evalFn: (x) => 0.125 * (x - 40) ** 2 + 16,
        wrongHint: 'The dashed curve arcs away from the crest instead of cradling the summit.',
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
        wrongHint: 'The summit crown drifts nowhere near the eastern cliff.',
      },
    ],
  },
];

function drawDonCempaPixel2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: number,
  walkPhase: number,
  moving: boolean,
  speaking: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const stride = moving ? Math.sin(walkPhase) : 0;
  const bob = moving
    ? Math.abs(Math.sin(walkPhase)) * 3.5
    : speaking
      ? Math.abs(Math.sin(t * 7)) * 2.5
      : Math.sin(t * 2.4) * 1.2;
  ctx.translate(0, -bob);

  // Pixel Shadow
  ctx.fillStyle = 'rgba(9,6,18,0.65)';
  ctx.fillRect(-16, 52, 32, 6);

  ctx.strokeStyle = '#090612';
  ctx.lineWidth = 2.6;

  // Pixel Legs
  ctx.save();
  ctx.translate(-6, 26);
  ctx.rotate(stride * 0.4);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-4, 0, 8, 24);
  ctx.strokeRect(-4, 0, 8, 24);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-4, 18, 10, 6);
  ctx.strokeRect(-4, 18, 10, 6);
  ctx.restore();

  ctx.save();
  ctx.translate(6, 26);
  ctx.rotate(-stride * 0.4);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-4, 0, 8, 24);
  ctx.strokeRect(-4, 0, 8, 24);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-4, 18, 10, 6);
  ctx.strokeRect(-4, 18, 10, 6);
  ctx.restore();

  // Back arm
  ctx.save();
  ctx.translate(-14, 2);
  ctx.rotate(-stride * 0.42 + 0.08);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-4, 0, 8, 20);
  ctx.strokeRect(-4, 0, 8, 20);
  ctx.restore();

  // Stepped Charro Torso
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-14, -4, 28, 32);
  ctx.strokeRect(-14, -4, 28, 32);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-3, -2, 6, 28);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-11, 20, 22, 4);

  // Front arm with glowing cyan compass gem
  ctx.save();
  ctx.translate(14, 2);
  ctx.rotate(stride * 0.42 - 0.2);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-4, 0, 8, 20);
  ctx.strokeRect(-4, 0, 8, 20);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-3, 18, 8, 8);
  ctx.strokeRect(-3, 18, 8, 8);
  ctx.restore();

  // Stepped Pixel Calavera Head
  ctx.fillStyle = '#FAF5EE';
  ctx.fillRect(-14, -34, 28, 28);
  ctx.strokeRect(-14, -34, 28, 28);

  // Friendly calavera bright eyes, rosy cheeks & smile
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(-9, -27, 6, 2);
  ctx.fillRect(4, -27, 6, 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-9, -24, 6, 6);
  ctx.fillRect(4, -24, 6, 6);
  ctx.fillStyle = '#090612';
  ctx.fillRect(-7, -23, 4, 5);
  ctx.fillRect(5, -23, 4, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-7, -23, 2, 2);
  ctx.fillRect(5, -23, 2, 2);
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(-11, -17, 3, 2);
  ctx.fillRect(9, -17, 3, 2);
  ctx.fillStyle = '#090612';
  ctx.fillRect(-5, -13, 11, 2);
  ctx.fillRect(-7, -15, 2, 2);
  ctx.fillRect(6, -15, 2, 2);

  // Pixel Marigold Crown
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-12, -41, 6, 7);
  ctx.strokeRect(-12, -41, 6, 7);
  ctx.fillStyle = '#FB923C';
  ctx.fillRect(-4, -44, 8, 10);
  ctx.strokeRect(-4, -44, 8, 10);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(6, -41, 6, 7);
  ctx.strokeRect(6, -41, 6, 7);

  ctx.restore();

  // Pixel Nameplate
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.fillStyle = '#FBBF24';
  ctx.strokeStyle = '#090612';
  ctx.lineWidth = 2;
  ctx.fillRect(-34, 58, 68, 16);
  ctx.strokeRect(-34, 58, 68, 16);
  ctx.fillStyle = '#150D29';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Don Cempa', 0, 70);
  ctx.restore();
}

function drawOmarPixel2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  speaking: boolean,
  cheering: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = speaking || cheering ? Math.abs(Math.sin(t * 7)) * 3.2 : Math.sin(t * 2.1) * 1.4;
  ctx.translate(0, -bob);

  ctx.fillStyle = 'rgba(9,6,18,0.6)';
  ctx.fillRect(-16, 52, 32, 6);

  ctx.strokeStyle = '#090612';
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-10, 26, 8, 25);
  ctx.strokeRect(-10, 26, 8, 25);
  ctx.fillRect(2, 26, 8, 25);
  ctx.strokeRect(2, 26, 8, 25);

  // Teal Architect Tunic
  ctx.fillStyle = '#0D9488';
  ctx.fillRect(-14, -4, 28, 32);
  ctx.strokeRect(-14, -4, 28, 32);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-3, -2, 6, 28);

  // Arms
  const wave = cheering ? Math.sin(t * 9) * 0.55 - 0.6 : speaking ? Math.sin(t * 7) * 0.3 : 0;
  ctx.save();
  ctx.translate(14, 2);
  ctx.rotate(-0.25 + wave);
  ctx.fillStyle = '#0D9488';
  ctx.fillRect(0, -3, 18, 8);
  ctx.strokeRect(0, -3, 18, 8);
  ctx.restore();

  ctx.fillStyle = '#0D9488';
  ctx.fillRect(-22, 0, 8, 20);
  ctx.strokeRect(-22, 0, 8, 20);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-25, 14, 10, 12);
  ctx.strokeRect(-25, 14, 10, 12);

  // Head
  ctx.fillStyle = '#E6B89C';
  ctx.fillRect(-14, -34, 28, 28);
  ctx.strokeRect(-14, -34, 28, 28);
  ctx.fillStyle = '#1E1B2E';
  ctx.fillRect(-14, -34, 28, 8);

  // Architect Visor with friendly eye glints & warm smile
  ctx.fillStyle = '#090612';
  ctx.fillRect(-11, -22, 22, 7);
  ctx.fillStyle = '#2DD4BF';
  ctx.fillRect(-9, -20, 18, 3);
  ctx.fillStyle = '#CCFBF1';
  ctx.fillRect(-7, -20, 4, 2);
  ctx.fillRect(3, -20, 4, 2);

  ctx.fillStyle = '#F4A28C';
  ctx.fillRect(-11, -15, 3, 2);
  ctx.fillRect(8, -15, 3, 2);
  ctx.fillStyle = '#090612';
  ctx.fillRect(-5, -12, 10, 2);
  ctx.fillRect(-7, -14, 2, 2);
  ctx.fillRect(5, -14, 2, 2);

  // Nameplate
  ctx.fillStyle = '#1D1533';
  ctx.fillRect(-26, 58, 52, 16);
  ctx.strokeRect(-26, 58, 52, 16);
  ctx.fillStyle = '#5EEAD4';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Omar', 0, 70);

  ctx.restore();
}

interface DialogueCard {
  characterId: string;
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  text: string;
  translation?: string;
}

export const MathPathExplorerGame: React.FC<MathPathExplorerGameProps> = ({
  npc,
  isRelicEarned,
  onClose,
  onCompleteDialogueQuest,
  onTrackQuest3D,
}) => {
  const [solvedSegIds, setSolvedSegIds] = useState<number[]>(() =>
    isRelicEarned ? [1, 2, 3, 4, 5, 6] : []
  );
  const [altarIgnited, setAltarIgnited] = useState(isRelicEarned);
  const [activePuzzleId, setActivePuzzleId] = useState<number | null>(null);

  // Multiple-choice selection & live preview evaluator
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [wrongChoiceIndices, setWrongChoiceIndices] = useState<number[]>([]);
  const [solveError, setSolveError] = useState<string | null>(null);

  const [nearTarget, setNearTarget] = useState<
    { kind: 'omar' } | { kind: 'beacon'; segId: number } | { kind: 'altar' } | null
  >(null);
  const [bubble, setBubble] = useState<DialogueCard | null>({
    characterId: 'omar',
    speakerName: 'Omar Moatasem · Math Architect',
    speakerRole: 'Gorge of Cempasúchil · Gate (0, 0)',
    accentColor: '#14B8A6',
    text: 'El Rey’s eclipse shattered the marigold bridge across this gorge. Six stone survey runes stand along the chasm—restore each true span until the Sky Altar at (44, 14) burns bright once more.',
    translation: 'Gate (0, 0) → Sky Altar (44, 14)',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerMathXRef = useRef<number>(0.4);
  const playerDepthYRef = useRef<number>(12);
  const playerFacingRef = useRef<number>(1);
  const walkPhaseRef = useRef<number>(0);
  const camMathXRef = useRef<number>(0);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const touchDirXRef = useRef<number>(0);
  const touchDirYRef = useRef<number>(0);

  const solvedSegIdsRef = useRef<number[]>(solvedSegIds);
  solvedSegIdsRef.current = solvedSegIds;
  const altarIgnitedRef = useRef<boolean>(altarIgnited);
  altarIgnitedRef.current = altarIgnited;
  const activePuzzleIdRef = useRef<number | null>(activePuzzleId);
  activePuzzleIdRef.current = activePuzzleId;
  const nearTargetRef = useRef(nearTarget);
  nearTargetRef.current = nearTarget;
  const bubbleRef = useRef(bubble);
  bubbleRef.current = bubble;

  const activePuzzle = useMemo(
    () => MATH_PUZZLES.find((p) => p.segId === activePuzzleId) ?? null,
    [activePuzzleId]
  );

  // Live preview evaluator built from the hovered or chosen multiple-choice option!
  const draftEvalRef = useRef<((x: number) => number) | null>(null);
  const [hoveredChoiceIdx, setHoveredChoiceIdx] = useState<number | null>(null);
  const previewChoiceIdx = hoveredChoiceIdx ?? selectedChoiceIdx;
  if (activePuzzle && previewChoiceIdx !== null && activePuzzle.choices[previewChoiceIdx]) {
    draftEvalRef.current = activePuzzle.choices[previewChoiceIdx].evalFn;
  } else {
    draftEvalRef.current = null;
  }

  const unlockedMaxX = 45.5;
  const unlockedMaxXRef = useRef(unlockedMaxX);
  unlockedMaxXRef.current = unlockedMaxX;

  const nextUnsolvedSegId = useMemo(() => {
    const found = MATH_SEGMENTS.find((s) => !solvedSegIds.includes(s.id));
    return found ? found.id : null;
  }, [solvedSegIds]);

  const handleOpenPuzzle = useCallback((segId: number) => {
    audioEngine.playUiClick();
    setBubble(null);
    setSolveError(null);
    setHoveredChoiceIdx(null);
    setWrongChoiceIndices([]);
    const puzzle = MATH_PUZZLES.find((p) => p.segId === segId);
    if (puzzle && solvedSegIdsRef.current.includes(segId)) {
      const correctIdx = puzzle.choices.findIndex((c) => c.isCorrect);
      setSelectedChoiceIdx(correctIdx >= 0 ? correctIdx : null);
    } else {
      setSelectedChoiceIdx(null);
    }
    setActivePuzzleId(segId);
  }, []);

  const handleSelectChoice = useCallback(
    (choiceIdx: number) => {
      if (!activePuzzle) return;
      const choice = activePuzzle.choices[choiceIdx];
      if (!choice) return;

      setSelectedChoiceIdx(choiceIdx);

      if (!choice.isCorrect) {
        audioEngine.playUiClick();
        setWrongChoiceIndices((prev) => (prev.includes(choiceIdx) ? prev : [...prev, choiceIdx]));
        setSolveError(choice.wrongHint ?? 'Not quite — check the coordinates and try another option!');
        return;
      }

      // Solved!
      audioEngine.playMarigoldPickup(5);
      setSolveError(null);
      setHoveredChoiceIdx(null);
      setSolvedSegIds((prev) => {
        if (prev.includes(activePuzzle.segId)) return prev;
        return [...prev, activePuzzle.segId];
      });
      const completedAll =
        solvedSegIdsRef.current.length +
          (solvedSegIdsRef.current.includes(activePuzzle.segId) ? 0 : 1) >=
        MATH_SEGMENTS.length;
      setBubble({
        characterId: 'omar',
        speakerName: `${activePuzzle.code} Forged!`,
        speakerRole: completedAll ? 'All 6 Spans Restored' : 'Shattered Span Mended',
        accentColor: activePuzzle.type === 'line' ? '#14B8A6' : '#F59E0B',
        text: completedAll
          ? `${activePuzzle.successNote} Every stone arch stands whole—only the Sky Altar at (44, 14) awaits its spark.`
          : `${activePuzzle.successNote} Choose any remaining rune across the gorge to keep forging the bridge!`,
        translation: completedAll
          ? 'Sky Altar (44, 14) Ready'
          : 'Path Mended ✓',
      });
      setActivePuzzleId(null);
    },
    [activePuzzle]
  );

  const handleInteract = useCallback(() => {
    if (activePuzzleIdRef.current !== null) return;

    if (bubbleRef.current) {
      audioEngine.playUiClick();
      setBubble(null);
      return;
    }

    const target = nearTargetRef.current;
    if (!target) return;

    if (target.kind === 'omar') {
      audioEngine.playUiClick();
      const allDone = solvedSegIdsRef.current.length >= MATH_SEGMENTS.length;
      setBubble({
        characterId: 'omar',
        speakerName: 'Omar Moatasem (Math Architect)',
        speakerRole: 'Zócalo Gate (0, 0) · Sky-Bridge Blueprint',
        accentColor: '#F59E0B',
        text: allDone
          ? 'You solved all 3 lines and 3 parabolas across the Pueblo canyon! Head up to Sky Altar (44, 14) to ignite the flame!'
          : 'Use the crystal coordinates on the canyon grid to compute each slope (m, b) or parabola (a, h, k) and forge the bridge!',
        translation: `Bridge Progress: ${solvedSegIdsRef.current.length} / 6 Equations Solved`,
      });
      return;
    }

    if (target.kind === 'beacon') {
      handleOpenPuzzle(target.segId);
      return;
    }

    if (target.kind === 'altar') {
      if (solvedSegIdsRef.current.length < MATH_SEGMENTS.length) {
        audioEngine.playUiClick();
        setBubble({
          characterId: 'omar',
          speakerName: 'Sky Altar (44, 14)',
          speakerRole: 'Bridge Incomplete',
          accentColor: '#F59E0B',
          text: 'Solve all 6 lines and parabolas to forge the Sky-Bridge up to the Altar!',
        });
        return;
      }
      audioEngine.playMarigoldPickup(6);
      setAltarIgnited(true);
      onCompleteDialogueQuest('math');
      setBubble({
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Sky Altar (44, 14) Ignited!',
        accentColor: '#F59E0B',
        text: 'Every line and parabola is solved! The Sky-Bridge glows bright across the Pueblo de los Muertos canyon!',
        translation: 'Math Quest Complete ✓ (+120 Marigold Coins)',
      });
    }
  }, [handleOpenPuzzle, onCompleteDialogueQuest]);

  useEffect(() => {
    if (!bubble) return;
    audioEngine.speakDialogue(
      bubble.text,
      bubble.characterId === 'player' ? 262 : 295,
      bubble.characterId === 'player' ? 0.96 : 1.0,
      0.92,
      npc.speechLang
    );
  }, [bubble, npc.speechLang]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  // Keyboard listener (Escape closes active multiple-choice solver)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activePuzzleIdRef.current !== null) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setActivePuzzleId(null);
          setSolveError(null);
        }
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysHeldRef.current.add(e.code);

      if (e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        handleInteract();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysHeldRef.current.clear();
      touchDirXRef.current = 0;
      touchDirYRef.current = 0;
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleInteract]);

  // ============================================================================
  // 2D PUEBLO DE LOS MUERTOS SKY-BRIDGE CANVAS LOOP
  // ============================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let logicalW = 640;
    let logicalH = 360;
    let currentDpr = 1;
    let cachedSkyGrad: CanvasGradient | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(320, Math.round(rect.width));
      logicalH = Math.max(220, Math.round(rect.height));
      canvas.width = Math.round(logicalW * currentDpr);
      canvas.height = Math.round(logicalH * currentDpr);
      const sky = ctx.createLinearGradient(0, 0, 0, logicalH);
      sky.addColorStop(0, '#0D071D');
      sky.addColorStop(0.55, '#1E113B');
      sky.addColorStop(1, '#311548');
      cachedSkyGrad = sky;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastNow = performance.now();
    const startMs = lastNow;

    const papelColors = ['#F59E0B', '#EC4899', '#14B8A6', '#A855F7', '#FACC15'];

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const t = (now - startMs) / 1000;

      const w = logicalW;
      const h = logicalH;

      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const pxPerMathX = Math.max(24, Math.min(44, w / 21));
      const viewMathSpanX = w / pxPerMathX;
      const baseZeroY = h * 0.78;
      const pxPerMathY = Math.max(10, Math.min(22, (h * 0.56) / 18));

      const toScreenX = (mx: number) => (mx - camMathXRef.current) * pxPerMathX + w * 0.14;
      const toScreenY = (my: number) => baseZeroY - my * pxPerMathY;

      // 4-Way Movement
      const isSolving = activePuzzleIdRef.current !== null;
      let moveX = isSolving ? 0 : touchDirXRef.current;
      let moveY = isSolving ? 0 : touchDirYRef.current;
      if (!isSolving) {
        if (keysHeldRef.current.has('KeyA') || keysHeldRef.current.has('ArrowLeft')) moveX -= 1;
        if (keysHeldRef.current.has('KeyD') || keysHeldRef.current.has('ArrowRight')) moveX += 1;
        if (keysHeldRef.current.has('KeyW') || keysHeldRef.current.has('ArrowUp')) moveY -= 1;
        if (keysHeldRef.current.has('KeyS') || keysHeldRef.current.has('ArrowDown')) moveY += 1;
      }

      moveX = Math.max(-1, Math.min(1, moveX));
      moveY = Math.max(-1, Math.min(1, moveY));
      const mag = Math.hypot(moveX, moveY);
      if (mag > 1) {
        moveX /= mag;
        moveY /= mag;
      }

      const moving = Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05;
      if (moving) {
        if (Math.abs(moveX) > 0.05) {
          playerFacingRef.current = moveX > 0 ? 1 : -1;
        }
        playerMathXRef.current = Math.max(
          -1.8,
          Math.min(unlockedMaxXRef.current, playerMathXRef.current + moveX * 6.8 * dt)
        );
        playerDepthYRef.current = Math.max(
          -20,
          Math.min(34, playerDepthYRef.current + moveY * 95 * dt)
        );
        walkPhaseRef.current += dt * 11;
      }

      const focusPuzzle =
        activePuzzleIdRef.current !== null
          ? MATH_SEGMENTS.find((s) => s.id === activePuzzleIdRef.current)
          : null;
      const targetCamMathX = focusPuzzle
        ? Math.max(-1.5, Math.min(46 - viewMathSpanX * 0.72, focusPuzzle.xMin - 2.2))
        : Math.max(-1.5, Math.min(46.5 - viewMathSpanX * 0.78, playerMathXRef.current - viewMathSpanX * 0.28));
      camMathXRef.current += (targetCamMathX - camMathXRef.current) * Math.min(1, 7 * dt);

      // Nearest interactive check
      const pmx = playerMathXRef.current;
      let detected:
        | { kind: 'omar' }
        | { kind: 'beacon'; segId: number }
        | { kind: 'altar' }
        | null = null;

      let closestSegId: number | null = null;
      let closestBeaconDist = 2.3;
      for (const s of MATH_SEGMENTS) {
        const d = Math.abs(pmx - (s.xMin + 0.8));
        if (d < closestBeaconDist) {
          closestBeaconDist = d;
          closestSegId = s.id;
        }
      }

      if (Math.abs(pmx - 44) < 2.6) {
        detected = { kind: 'altar' };
      } else if (closestSegId !== null) {
        detected = { kind: 'beacon', segId: closestSegId };
      } else if (Math.abs(pmx - 0) < 2.0) {
        detected = { kind: 'omar' };
      }

      const prevNear = nearTargetRef.current;
      const changed =
        prevNear?.kind !== detected?.kind ||
        (prevNear?.kind === 'beacon' &&
          detected?.kind === 'beacon' &&
          prevNear.segId !== detected.segId);
      if (changed) {
        nearTargetRef.current = detected;
        setNearTarget(detected);
      }

      // ====== RENDER PUEBLO DE LOS MUERTOS CANYON SETTING ======
      ctx.clearRect(0, 0, w, h);

      // 1. Twilight Día de los Muertos Sky
      ctx.fillStyle = cachedSkyGrad ?? '#0D071D';
      ctx.fillRect(0, 0, w, h);

      // Stepped Pixel Harvest Moon
      const moonX = w * 0.84 - camMathXRef.current * 2.5;
      const moonY = h * 0.17;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.fillRect(moonX - 38, moonY - 38, 76, 76);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(moonX - 22, moonY - 22, 44, 44);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(moonX - 18, moonY - 18, 36, 36);

      // Crisp Pixel Stars
      for (let s = 0; s < 36; s++) {
        const sx = Math.floor((((s * 197 - camMathXRef.current * 6) % w) + w) % w);
        const sy = Math.floor((s * 53) % (baseZeroY * 0.65));
        const tw = 0.4 + 0.55 * Math.sin(t * 2 + s);
        ctx.fillStyle = `rgba(254, 240, 138, ${tw.toFixed(2)})`;
        ctx.fillRect(sx, sy, (s % 2) + 2, (s % 2) + 2);
      }

      // 2. Parallax Pueblo Cliffside Haciendas & Adobe Towers
      for (let b = 0; b < 14; b++) {
        const bx = Math.floor(((b * 165 - camMathXRef.current * 14) % (w + 320)) - 120);
        const bh = 58 + ((b * 37) % 72);
        const bw = 92 + ((b * 23) % 44);
        const by = baseZeroY + 26 - bh;
        ctx.fillStyle = b % 2 === 0 ? '#180D30' : '#211240';
        ctx.fillRect(bx, by, bw, bh);
        // Stepped hacienda roof trim
        ctx.fillStyle = '#3B1E66';
        ctx.fillRect(bx - 4, by, bw + 8, 6);
        // Warm candlelit windows
        ctx.fillStyle = '#F59E0B';
        for (let wy = by + 16; wy < baseZeroY; wy += 22) {
          for (let wx = bx + 14; wx < bx + bw - 18; wx += 24) {
            ctx.fillRect(wx, wy, 8, 10);
          }
        }
      }

      // 3. Festive Papel Picado Banners overhead
      ctx.save();
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 2;
      const cordY = 26;
      ctx.beginPath();
      ctx.moveTo(0, cordY);
      ctx.lineTo(w, cordY);
      ctx.stroke();
      for (let fx = 18; fx < w; fx += 44) {
        const idx = Math.floor((fx + camMathXRef.current * 18) / 44);
        const sway = Math.sin(t * 2.5 + idx) * 2.5;
        ctx.fillStyle = papelColors[Math.abs(idx) % papelColors.length];
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.fillRect(fx + sway, cordY, 26, 20);
        ctx.strokeRect(fx + sway, cordY, 26, 20);
        ctx.fillStyle = '#090612';
        ctx.fillRect(fx + 9 + sway, cordY + 7, 8, 6);
      }
      ctx.restore();

      // 4. Pueblo Coordinate Grid
      ctx.save();
      [0, 2, 6, 10, 14, 16].forEach((gy) => {
        const sy = toScreenY(gy);
        ctx.strokeStyle = gy === 0 ? 'rgba(251, 191, 36, 0.65)' : 'rgba(253, 224, 71, 0.14)';
        ctx.lineWidth = gy === 0 ? 3 : 1;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();

        ctx.fillStyle = '#090612';
        ctx.fillRect(6, sy - 14, 34, 14);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`y=${gy}`, 9, sy - 3);
      });

      [0, 4, 8, 14, 20, 24, 28, 32, 36, 40, 44].forEach((gx) => {
        const sx = toScreenX(gx);
        if (sx < -40 || sx > w + 40) return;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, 50);
        ctx.lineTo(sx, baseZeroY + 26);
        ctx.stroke();

        ctx.fillStyle = '#090612';
        ctx.fillRect(sx - 18, baseZeroY + 42, 36, 15);
        ctx.fillStyle = '#99F6E4';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`x=${gx}`, sx, baseZeroY + 53);
      });
      ctx.restore();

      // 5. Cobblestone Zócalo Ground Floor & Marigold Candle Bushes
      ctx.fillStyle = '#251742';
      ctx.fillRect(0, baseZeroY + 26, w, h - (baseZeroY + 26));
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(0, baseZeroY + 26, w, 4);
      ctx.fillStyle = '#090612';
      ctx.fillRect(0, baseZeroY + 24, w, 3);

      for (let gx = -2; gx <= 46; gx += 4) {
        const sx = toScreenX(gx);
        if (sx < -40 || sx > w + 40) continue;
        // Stepped marigold bush + candle lantern
        ctx.fillStyle = '#15803D';
        ctx.fillRect(sx - 10, baseZeroY + 14, 20, 10);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(sx - 8, baseZeroY + 11, 6, 6);
        ctx.fillRect(sx + 2, baseZeroY + 12, 6, 5);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(sx - 2, baseZeroY + 8, 4, 6);
      }

      // 6. Pueblo Sky-Bridge Segments (Solved Masonry vs Fogged Blueprint)
      MATH_SEGMENTS.forEach((seg) => {
        const isSolved = solvedSegIdsRef.current.includes(seg.id);
        const startSX = toScreenX(seg.xMin);
        const endSX = toScreenX(seg.xMax);

        if (isSolved) {
          ctx.save();
          // Golden/Teal stone arch pillars
          for (let px = seg.xMin; px <= seg.xMax; px += 4) {
            const sx = toScreenX(px);
            const sy = toScreenY(evalMathPathY(px));
            ctx.fillStyle = '#2B2144';
            ctx.fillRect(sx - 4, sy + 4, 8, baseZeroY + 24 - (sy + 4));
            ctx.strokeStyle = '#090612';
            ctx.lineWidth = 2;
            ctx.strokeRect(sx - 4, sy + 4, 8, baseZeroY + 24 - (sy + 4));
          }

          // Dark pixel outline casing
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 11;
          ctx.lineCap = 'square';
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) {
            const mx = seg.xMin + ((seg.xMax - seg.xMin) * i) / 28;
            const sx = toScreenX(mx);
            const sy = toScreenY(evalMathPathY(mx));
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          // Luminous bridge core
          ctx.strokeStyle = seg.color;
          ctx.lineWidth = 6;
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) {
            const mx = seg.xMin + ((seg.xMax - seg.xMin) * i) / 28;
            const sx = toScreenX(mx);
            const sy = toScreenY(evalMathPathY(mx));
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          // Pixel Plaque showing solved equation
          const midX = (seg.xMin + seg.xMax) / 2;
          const midSY = toScreenY(evalMathPathY(midX)) - 28;
          ctx.font = 'bold 11px monospace';
          const labelTxt = `${seg.code}: ${seg.equation}`;
          const lw = ctx.measureText(labelTxt).width + 16;
          ctx.fillStyle = '#19122B';
          ctx.fillRect(toScreenX(midX) - lw / 2, midSY - 14, lw, 22);
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(toScreenX(midX) - lw / 2, midSY - 14, lw, 22);
          ctx.strokeStyle = seg.color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(toScreenX(midX) - lw / 2 + 2, midSY - 12, lw - 4, 18);
          ctx.fillStyle = '#FAF5EE';
          ctx.textAlign = 'center';
          ctx.fillText(labelTxt, toScreenX(midX), midSY + 1);
          ctx.restore();
        } else {
          // Foggy Uncharted Canyon Gap
          ctx.save();
          ctx.fillStyle = 'rgba(43, 21, 75, 0.42)';
          ctx.fillRect(startSX, 52, endSX - startSX, baseZeroY - 28);
          ctx.strokeStyle = 'rgba(217, 155, 38, 0.32)';
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(startSX, 52, endSX - startSX, baseZeroY - 28);
          ctx.setLineDash([]);

          const midSX = (startSX + endSX) / 2;
          ctx.fillStyle = '#19122B';
          ctx.fillRect(midSX - 62, baseZeroY * 0.42, 124, 36);
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(midSX - 62, baseZeroY * 0.42, 124, 36);
          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 10.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`??? ${seg.code} UNCHARTED`, midSX, baseZeroY * 0.42 + 15);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '10px monospace';
          ctx.fillText(`${seg.domainText}`, midSX, baseZeroY * 0.42 + 29);
          ctx.restore();
        }
      });

      // 7. LIVE EQUATION TRIAL CURVE (plotted directly from player's typed numbers!)
      if (activePuzzleIdRef.current !== null && draftEvalRef.current) {
        const seg = MATH_SEGMENTS.find((s) => s.id === activePuzzleIdRef.current);
        const evalTrial = draftEvalRef.current;
        if (seg) {
          ctx.save();
          ctx.setLineDash([8, 6]);
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i <= 28; i++) {
            const mx = seg.xMin + ((seg.xMax - seg.xMin) * i) / 28;
            const rawY = evalTrial(mx);
            const clampedY = Math.max(-4, Math.min(22, rawY));
            const sy = toScreenY(clampedY);
            if (i === 0) ctx.moveTo(toScreenX(mx), sy);
            else ctx.lineTo(toScreenX(mx), sy);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          const endY = Math.max(-4, Math.min(22, evalTrial(seg.xMax)));
          ctx.fillStyle = '#FDE047';
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2;
          ctx.fillRect(toScreenX(seg.xMax) - 6, toScreenY(endY) - 6, 12, 12);
          ctx.strokeRect(toScreenX(seg.xMax) - 6, toScreenY(endY) - 6, 12, 12);
          ctx.restore();
        }
      }

      // 8. Pixel Diamond Crystals & Coordinate Clues
      MATH_CONNECTION_POINTS.forEach((pt, idx) => {
        const sx = toScreenX(pt.x);
        const sy = toScreenY(pt.y);
        if (sx < -60 || sx > w + 60) return;

        const bob = Math.sin(t * 4 + idx) * 2.5;
        ctx.save();
        ctx.translate(sx, sy + bob);
        ctx.fillStyle = '#090612';
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 12);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pt.x === 44 ? '#F59E0B' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Coordinate Badge
        ctx.fillStyle = '#19122B';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.fillRect(sx - 30, sy + 14, 60, 17);
        ctx.strokeRect(sx - 30, sy + 14, 60, 17);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 10.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`(${pt.x}, ${pt.y})`, sx, sy + 26);
      });

      // 9. Stepped Pixel Survey Beacons (all 6 runes accessible in any order)
      MATH_SEGMENTS.forEach((seg) => {
        const isSolved = solvedSegIdsRef.current.includes(seg.id);

        const bx = seg.xMin + 0.8;
        const bsx = toScreenX(bx);
        const bsy = toScreenY(evalMathPathY(bx));
        const bob = !isSolved ? Math.sin(t * 4.5 + seg.id) * 3.5 : 0;

        ctx.save();
        ctx.translate(bsx, bsy - 28 + bob);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-17, -17, 34, 34);
        ctx.fillStyle = isSolved ? '#10B981' : '#F59E0B';
        ctx.fillRect(-14, -14, 28, 28);
        ctx.fillStyle = '#090612';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isSolved ? '✓' : seg.code, 0, 5);
        ctx.restore();
      });

      // 10. Omar at Gate (0, 0)
      drawOmarPixel2D(
        ctx,
        toScreenX(-0.5),
        toScreenY(0) - 34,
        0.86,
        nearTargetRef.current?.kind === 'omar',
        solvedSegIdsRef.current.length >= MATH_SEGMENTS.length,
        t
      );

      // 11. Calavera Sky Altar at (44, 14)
      {
        const allSpansReady = solvedSegIdsRef.current.length >= MATH_SEGMENTS.length;
        const ax = toScreenX(44);
        const ay = toScreenY(14);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-26, -34, 52, 34);
        ctx.fillStyle = altarIgnitedRef.current ? '#065F46' : allSpansReady ? '#2B2144' : '#1E1538';
        ctx.fillRect(-23, -31, 46, 28);
        ctx.fillStyle = allSpansReady ? '#D99B26' : '#64748B';
        ctx.fillRect(-23, -31, 46, 4);
        ctx.fillStyle = altarIgnitedRef.current ? '#34D399' : allSpansReady ? '#FBBF24' : '#64748B';
        ctx.fillRect(-8, -52 + (allSpansReady ? Math.sin(t * 8) * 2 : 0), 16, 16);
        ctx.fillStyle = allSpansReady ? '#FDE047' : '#CBD5E1';
        ctx.font = 'bold 10.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SKY ALTAR (44,14)', 0, -64);
        ctx.restore();
      }

      // 12. 2D Pixel Don Cempa
      const playerGridY =
        playerMathXRef.current <= 0
          ? 0
          : solvedSegIdsRef.current.some((id) => {
                const seg = getMathSegmentAt(playerMathXRef.current);
                return seg && seg.id === id;
              })
            ? evalMathPathY(playerMathXRef.current)
            : (() => {
                const seg = getMathSegmentAt(Math.min(44, playerMathXRef.current));
                return seg ? evalMathPathY(seg.xMin) : 0;
              })();

      const depthNorm = (playerDepthYRef.current + 20) / 54;
      const pScale = 0.8 + depthNorm * 0.14;
      drawDonCempaPixel2D(
        ctx,
        toScreenX(playerMathXRef.current),
        toScreenY(playerGridY) - 42 + playerDepthYRef.current,
        pScale,
        playerFacingRef.current,
        walkPhaseRef.current,
        moving,
        Boolean(bubbleRef.current?.characterId === 'player'),
        t
      );

      // 13. Prompt Plaque
      const activeT = nearTargetRef.current;
      if (activeT && activePuzzleIdRef.current === null) {
        const promptMX =
          activeT.kind === 'omar'
            ? -0.5
            : activeT.kind === 'altar'
              ? 44
              : (MATH_SEGMENTS.find((s) => s.id === activeT.segId)?.xMin ?? 0) + 0.8;
        const promptMY =
          activeT.kind === 'omar'
            ? 0
            : activeT.kind === 'altar'
              ? 14
              : evalMathPathY(promptMX);
        const promptText =
          activeT.kind === 'omar'
            ? 'Speak with Omar'
            : activeT.kind === 'altar'
              ? altarIgnitedRef.current
                ? 'Sky Altar Lit!'
                : 'Ignite Sky Altar'
              : solvedSegIdsRef.current.includes(activeT.segId)
                ? `Review ${MATH_SEGMENTS.find((s) => s.id === activeT.segId)?.code}`
                : `Forge ${MATH_SEGMENTS.find((s) => s.id === activeT.segId)?.code}`;

        const psx = toScreenX(promptMX);
        const psy = toScreenY(promptMY) - 98 + Math.sin(t * 5) * 2.5;
        ctx.font = 'bold 11px monospace';
        const pw = ctx.measureText(promptText).width + 20;
        ctx.fillStyle = '#19122B';
        ctx.fillRect(psx - pw / 2, psy, pw, 24);
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 3;
        ctx.strokeRect(psx - pw / 2, psy, pw, 24);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(psx - pw / 2 + 2, psy + 2, pw - 4, 20);
        ctx.fillStyle = '#FDE047';
        ctx.textAlign = 'center';
        ctx.fillText(promptText, psx, psy + 16);
      }

      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleReplayMap = () => {
    audioEngine.playUiClick();
    setSolvedSegIds([]);
    setAltarIgnited(false);
    setActivePuzzleId(null);
    setSolveError(null);
    setWrongChoiceIndices([]);
    setSelectedChoiceIdx(null);
    setHoveredChoiceIdx(null);
    playerMathXRef.current = 0.4;
    playerDepthYRef.current = 12;
    playerFacingRef.current = 1;
    camMathXRef.current = 0;
    setBubble({
      characterId: 'omar',
      speakerName: 'Omar Moatasem · Math Architect',
      speakerRole: 'Gorge of Cempasúchil · Gate (0, 0)',
      accentColor: '#14B8A6',
      text: 'The six skyway seals return to slumber. Forge each span anew from Gate (0, 0) to Sky Altar (44, 14)!',
      translation: 'Bridge Blueprint Reset',
    });
  };

  const interactButtonLabel = useMemo(() => {
    if (!nearTarget) return null;
    if (nearTarget.kind === 'omar') return 'Speak with Omar';
    if (nearTarget.kind === 'altar') {
      return altarIgnited ? 'Sky Altar Ignited ✓' : 'Ignite Sky Altar';
    }
    const seg = MATH_SEGMENTS.find((s) => s.id === nearTarget.segId);
    if (!seg) return null;
    return solvedSegIds.includes(seg.id)
      ? `Inspect ${seg.code}`
      : `Forge ${seg.code}`;
  }, [nearTarget, altarIgnited, solvedSegIds]);

  return (
    <div className="fixed inset-0 z-30 bg-[#090612]/90 flex items-center justify-center p-2 sm:p-3">
      <div className="coco-panel coco-ornate w-full max-w-[1200px] h-[94vh] flex flex-col rounded-none overflow-hidden">
        {/* TOP HEADER BAR */}
        <div className="shrink-0 bg-[#140D24] border-b-[3px] border-[#090612] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-none bg-[#2B2144] border-2 border-[#090612] flex items-center justify-center shrink-0">
              <PixelDiamondIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-crest text-sm sm:text-base font-bold text-[#FAF5EE]">
                  The Shattered Marigold Span — Gorge of Cempasúchil
                </h2>
                {altarIgnited && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold px-2 py-0.5 bg-emerald-950 border-2 border-[#090612] text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Restored
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono-num text-amber-200/80 hidden sm:block">
                Zócalo Gate (0, 0) → Sky Altar (44, 14) · Relic of Calculation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            title="Exit Math Map (Esc)"
            className="coco-btn p-2 rounded-none text-rose-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* UPPER 2D EXPLORABLE PUEBLO CANYON & SKY-BRIDGE */}
        <div className="flex-1 min-h-0 relative bg-[#0D071D] overflow-hidden">
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Progress Plaque */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
            <div className="coco-panel px-3 py-1.5 rounded-none text-xs font-mono-num font-bold text-[#FAF5EE] flex items-center gap-2">
              <CalaveraCrestIcon className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Spans:</span>
              <span className="text-amber-300">
                {solvedSegIds.length}/{MATH_SEGMENTS.length}
              </span>
              <div className="flex items-center gap-1 ml-1">
                {MATH_SEGMENTS.map((s) => {
                  const done = solvedSegIds.includes(s.id);
                  return (
                    <span
                      key={s.id}
                      className={`px-1.5 py-0.5 text-[10px] font-mono-num font-bold border-2 border-[#090612] ${
                        done
                          ? s.type === 'line'
                            ? 'bg-teal-600 text-white'
                            : 'bg-amber-400 text-[#150D29]'
                          : 'bg-[#140D24] text-slate-400'
                      }`}
                    >
                      {s.code}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM DOCK */}
        <div className="shrink-0 bg-[#160F29] border-t-[3px] border-[#090612] px-3 py-2.5 flex flex-col items-center gap-2">
          {activePuzzle ? (
            <div className="coco-panel w-full max-w-4xl rounded-none p-3 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono-num font-bold uppercase tracking-wider text-amber-300">
                    <PixelBookIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{activePuzzle.title}</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#FAF5EE] mt-0.5">
                    {activePuzzle.type === 'line' ? (
                      <>
                        Select the linear span linking{' '}
                        <span className="text-sky-300 font-mono-num font-bold">
                          ({activePuzzle.startPt.x}, {activePuzzle.startPt.y})
                        </span>{' '}
                        and{' '}
                        <span className="text-sky-300 font-mono-num font-bold">
                          ({activePuzzle.endPt.x}, {activePuzzle.endPt.y})
                        </span>
                        :
                      </>
                    ) : (
                      <>
                        Select the parabolic arch across{' '}
                        <span className="text-sky-300 font-mono-num font-bold">
                          ({activePuzzle.startPt.x}, {activePuzzle.startPt.y})
                        </span>
                        ,{' '}
                        <span className="text-amber-300 font-mono-num font-bold">
                          ({activePuzzle.vertexPt.x}, {activePuzzle.vertexPt.y})
                        </span>
                        , and{' '}
                        <span className="text-sky-300 font-mono-num font-bold">
                          ({activePuzzle.endPt.x}, {activePuzzle.endPt.y})
                        </span>
                        :
                      </>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActivePuzzleId(null);
                    setSolveError(null);
                  }}
                  className="coco-btn p-1.5 rounded-none text-[#FAF5EE] cursor-pointer shrink-0"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 4 Multiple-Choice Equation Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePuzzle.choices.map((choice, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isWrongTried = wrongChoiceIndices.includes(idx);
                  const isSolvedChoice =
                    solvedSegIds.includes(activePuzzle.segId) && choice.isCorrect;

                  let btnClass = 'coco-btn text-[#FAF5EE] hover:border-amber-300';
                  if (isSolvedChoice) {
                    btnClass =
                      'bg-emerald-950 border-[2.5px] border-[#090612] text-emerald-100 shadow-[3px_3px_0_#090612]';
                  } else if (isWrongTried) {
                    btnClass =
                      'bg-rose-950 border-[2.5px] border-[#090612] text-rose-100 shadow-[3px_3px_0_#090612]';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onMouseEnter={() => setHoveredChoiceIdx(idx)}
                      onMouseLeave={() => setHoveredChoiceIdx(null)}
                      onFocus={() => setHoveredChoiceIdx(idx)}
                      onBlur={() => setHoveredChoiceIdx(null)}
                      onClick={() => handleSelectChoice(idx)}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-none font-mono-num text-xs sm:text-sm font-bold text-left cursor-pointer transition-colors whitespace-nowrap shrink-0 ${btnClass}`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-[#120A22] border-2 border-[#090612] text-[11px] text-amber-300 shrink-0">
                          {letter}
                        </span>
                        <span>{choice.label}</span>
                      </span>
                      {isSolvedChoice && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      {isWrongTried && (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {solveError && (
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-200 bg-rose-950/90 border-2 border-[#090612] px-3 py-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{solveError}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              {bubble && (
                <DialogueTextbox
                  characterId={bubble.characterId}
                  speakerName={bubble.speakerName}
                  speakerRole={bubble.speakerRole}
                  text={bubble.text}
                  translation={bubble.translation}
                  accentColor={bubble.accentColor}
                  charDelayMs={22}
                  showAdvanceArrow
                  onAdvance={() => setBubble(null)}
                  topRightActions={
                    <button
                      type="button"
                      onClick={() => setBubble(null)}
                      title="Close Message"
                      className="coco-btn p-1 rounded-none text-[#FAF5EE] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  }
                />
              )}

              {altarIgnited ? (
                <div className="coco-panel w-full max-w-4xl flex flex-wrap items-center justify-between gap-2.5 rounded-none px-4 py-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>Relic of Calculation Awakened — Sky Altar (44, 14) Burns Bright!</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReplayMap}
                      className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                      <span>Reforge Spans</span>
                    </button>
                    <button
                      type="button"
                      onClick={onTrackQuest3D}
                      className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <PixelDiamondIcon className="w-3.5 h-3.5" />
                      <span>Walk 3D Bridge</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="coco-cta px-3.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Return to Plaza
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-wrap items-center justify-between gap-3 max-w-4xl">
                  {/* Pressable 4-Way D-Pad */}
                  <div className="grid grid-cols-3 gap-1.5 items-center justify-items-center">
                    <div />
                    <button
                      type="button"
                      aria-label="Move Up"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        touchDirYRef.current = -1;
                      }}
                      onPointerUp={() => {
                        touchDirYRef.current = 0;
                      }}
                      onPointerCancel={() => {
                        touchDirYRef.current = 0;
                      }}
                      onLostPointerCapture={() => {
                        touchDirYRef.current = 0;
                      }}
                      className="coco-btn w-10 h-9 flex items-center justify-center rounded-none cursor-pointer touch-none select-none"
                    >
                      <ArrowUp className="w-4 h-4 text-amber-200" />
                    </button>
                    <div />

                    <button
                      type="button"
                      aria-label="Move Left"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        touchDirXRef.current = -1;
                      }}
                      onPointerUp={() => {
                        touchDirXRef.current = 0;
                      }}
                      onPointerCancel={() => {
                        touchDirXRef.current = 0;
                      }}
                      onLostPointerCapture={() => {
                        touchDirXRef.current = 0;
                      }}
                      className="coco-btn w-10 h-9 flex items-center justify-center rounded-none cursor-pointer touch-none select-none"
                    >
                      <ArrowLeft className="w-4 h-4 text-amber-200" />
                    </button>

                    <button
                      type="button"
                      aria-label="Move Down"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        touchDirYRef.current = 1;
                      }}
                      onPointerUp={() => {
                        touchDirYRef.current = 0;
                      }}
                      onPointerCancel={() => {
                        touchDirYRef.current = 0;
                      }}
                      onLostPointerCapture={() => {
                        touchDirYRef.current = 0;
                      }}
                      className="coco-btn w-10 h-9 flex items-center justify-center rounded-none cursor-pointer touch-none select-none"
                    >
                      <ArrowDown className="w-4 h-4 text-amber-200" />
                    </button>

                    <button
                      type="button"
                      aria-label="Move Right"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        touchDirXRef.current = 1;
                      }}
                      onPointerUp={() => {
                        touchDirXRef.current = 0;
                      }}
                      onPointerCancel={() => {
                        touchDirXRef.current = 0;
                      }}
                      onLostPointerCapture={() => {
                        touchDirXRef.current = 0;
                      }}
                      className="coco-btn w-10 h-9 flex items-center justify-center rounded-none cursor-pointer touch-none select-none"
                    >
                      <ArrowRight className="w-4 h-4 text-amber-200" />
                    </button>
                  </div>

                  {/* Context Interact Action or Lore Status */}
                  <div className="flex items-center gap-2">
                    {interactButtonLabel ? (
                      <button
                        type="button"
                        onClick={handleInteract}
                        className="coco-cta flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PixelFlameIcon className="w-4 h-4 shrink-0" />
                        <span>{interactButtonLabel}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-mono-num font-semibold text-amber-200/80 px-2">
                        {nextUnsolvedSegId
                          ? `Walk to any rune (L1–P3) to forge spans in any order (${solvedSegIds.length}/6)`
                          : 'Sky Altar (44, 14) awaits its spark'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
