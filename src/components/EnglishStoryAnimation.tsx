import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  X,
} from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { DialogueCastMember, DialogueScene, NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';

interface EnglishStoryAnimationProps {
  npc: NpcProfile;
  scene: DialogueScene;
  isRelicEarned: boolean;
  onClose: () => void;
  onOpenStudio: (id: SubjectId) => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
}

interface StageActorSpec {
  id: string;
  label: string;
  xNorm: number; // 0..1 across horizontal ground stage
  facing: 1 | -1;
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent: string;
  headgear?: 'beret_rose' | 'beret_violet' | 'visor' | 'sombrero' | 'cap_amber' | 'marigold_crown' | 'bun_silver' | 'none';
  isFemale?: boolean;
  isCalavera?: boolean;
  hasBackpack?: boolean;
  hasMic?: boolean;
}

const CAST_VISUALS: Record<string, Omit<StageActorSpec, 'xNorm' | 'facing'>> = {
  player: {
    id: 'player',
    label: 'Don Cempa',
    skin: '#FAF5EE',
    hair: '#1F1630',
    shirt: '#1E1433',
    pants: '#181822',
    accent: '#F59E0B',
    headgear: 'marigold_crown',
    isCalavera: true,
  },
  remas: {
    id: 'remas',
    label: 'Remas',
    skin: '#F1C7A8',
    hair: '#2D1A18',
    shirt: '#BE123C',
    pants: '#1E1B2E',
    accent: '#FB7185',
    headgear: 'beret_rose',
    isFemale: true,
    hasMic: true,
  },
  alya: {
    id: 'alya',
    label: 'Alya',
    skin: '#E2B293',
    hair: '#1B1829',
    shirt: '#0891B2',
    pants: '#1E293B',
    accent: '#67E8F9',
    headgear: 'none',
    isFemale: true,
  },
  karma: {
    id: 'karma',
    label: 'Karma',
    skin: '#F2CBB2',
    hair: '#24162E',
    shirt: '#6D28D9',
    pants: '#1E1B2E',
    accent: '#C4B5FD',
    headgear: 'beret_violet',
    isFemale: true,
  },
  omar: {
    id: 'omar',
    label: 'Omar',
    skin: '#E6B89C',
    hair: '#1E1B2E',
    shirt: '#0F766E',
    pants: '#1E293B',
    accent: '#2DD4BF',
    headgear: 'visor',
  },
  anas: {
    id: 'anas',
    label: 'Anas',
    skin: '#D69F7E',
    hair: '#1A110E',
    shirt: '#B45309',
    pants: '#292524',
    accent: '#FBBF24',
    headgear: 'sombrero',
  },
  adam: {
    id: 'adam',
    label: 'Adam',
    skin: '#DCA885',
    hair: '#1A1512',
    shirt: '#059669',
    pants: '#1E293B',
    accent: '#6EE7B7',
    headgear: 'none',
  },
  ali: {
    id: 'ali',
    label: 'Ali',
    skin: '#D49B78',
    hair: '#3E2723',
    shirt: '#F8FAFC',
    pants: '#334155',
    accent: '#F59E0B',
    headgear: 'cap_amber',
  },
  elderly_woman: {
    id: 'elderly_woman',
    label: 'Elderly Woman',
    skin: '#DDB092',
    hair: '#E2E8F0',
    shirt: '#7E22CE',
    pants: '#4C1D95',
    accent: '#F9A8D4',
    headgear: 'bun_silver',
    isFemale: true,
  },
};

function drawPixelStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(cx - r, cy - r * 0.35, r * 2, r * 0.7);
  ctx.fillRect(cx - r * 0.35, cy - r, r * 0.7, r * 2);
}

function drawSugarSkull(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  primaryColor: string,
  eyeColor: string
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(scale, scale);

  // Crisp stepped pixel-art calavera (Photo 1 style)
  ctx.fillStyle = '#090612';
  ctx.fillRect(-16, -20, 32, 28);
  ctx.fillRect(-12, -23, 24, 34);
  ctx.fillRect(-10, 10, 20, 11);

  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(-13, -19, 26, 25);
  ctx.fillRect(-9, -21, 18, 29);
  ctx.fillRect(-8, 9, 16, 9);

  // Stepped flower forehead mark
  ctx.fillStyle = primaryColor;
  ctx.fillRect(-4, -17, 8, 5);
  ctx.fillRect(-2, -19, 4, 9);

  // Friendly bright sugar-skull eyes with festive flower rim
  for (const sx of [-7, 7]) {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(sx - 5, -7, 10, 9);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(sx - 4, -6, 8, 7);
    ctx.fillStyle = '#090612';
    ctx.fillRect(sx - 2, -5, 5, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sx - 2, -5, 2, 2);
  }

  // Cute rosy cheeks & warm heart nose
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(-12, 2, 4, 3);
  ctx.fillRect(8, 2, 4, 3);
  ctx.fillStyle = primaryColor;
  ctx.fillRect(-2, 2, 4, 3);

  // Warm upturned calavera smile
  ctx.fillStyle = '#090612';
  ctx.fillRect(-6, 12, 12, 2);
  ctx.fillRect(-8, 10, 2, 2);
  ctx.fillRect(6, 10, 2, 2);

  ctx.restore();
}

function drawCandle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  t: number,
  phase: number
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const step = Math.round(Math.sin(t * 9 + phase));

  // Stepped pixel glow halo (no radial gradient blur)
  ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
  ctx.fillRect(rx - 14, ry - h - 20, 28, 24);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
  ctx.fillRect(rx - 9, ry - h - 16, 18, 16);

  // Wax block with dark #090612 outline
  ctx.fillStyle = '#090612';
  ctx.fillRect(rx - 7, ry - h - 2, 14, h + 4);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(rx - 5, ry - h, 10, h);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(rx + 2, ry - h, 3, h);

  // Photo 1 pixel flame
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(rx - 4 + step, ry - h - 11, 8, 9);
  ctx.fillRect(rx - 2 + step, ry - h - 15, 4, 4);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(rx - 2 + step, ry - h - 9, 4, 6);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(rx - 1 + step, ry - h - 6, 2, 3);
}

function drawMarigoldCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  phase: number
) {
  const sway = Math.round(Math.sin(t * 2.2 + phase) * 1.5);
  ctx.save();
  ctx.translate(Math.round(x + sway), Math.round(y));
  ctx.scale(scale, scale);

  ctx.fillStyle = '#090612';
  ctx.fillRect(-10, -2, 20, 7);
  ctx.fillStyle = '#15803D';
  ctx.fillRect(-9, 0, 18, 4);

  // Stepped pixel marigold bloom
  ctx.fillStyle = '#090612';
  ctx.fillRect(-9, -10, 18, 11);
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(-8, -9, 16, 9);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-6, -11, 12, 9);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-3, -10, 6, 5);

  ctx.restore();
}

function drawPapelPicado(
  ctx: CanvasRenderingContext2D,
  w: number,
  yBase: number,
  t: number
) {
  const colors = ['#F43F5E', '#F59E0B', '#14B8A6', '#8B5CF6', '#06B6D4', '#EC4899'];
  const count = Math.max(8, Math.floor(w / 72));
  ctx.fillStyle = '#090612';
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const sx = Math.round(u * w);
    const sy = Math.round(yBase + 4 * u * (1 - u) * 20);
    ctx.fillRect(sx, sy, Math.ceil(w / 32) + 2, 3);
  }

  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const bx = Math.round(u * w);
    const sag = Math.round(4 * u * (1 - u) * 20);
    const sway = Math.round(Math.sin(t * 2.5 + i * 0.7) * 3);
    const by = Math.round(yBase + sag);

    ctx.fillStyle = '#090612';
    ctx.fillRect(bx - 19, by, 38, 28);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(bx - 16 + sway * 0.3, by + 2, 32, 22);
    // Scalloped pixel teeth
    ctx.fillRect(bx - 16 + sway * 0.3, by + 24, 8, 4);
    ctx.fillRect(bx - 4 + sway * 0.3, by + 24, 8, 4);
    ctx.fillRect(bx + 8 + sway * 0.3, by + 24, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(bx - 4 + sway * 0.3, by + 9, 8, 8);
  }
}

function draw2DCharacter(
  ctx: CanvasRenderingContext2D,
  spec: StageActorSpec,
  x: number,
  groundY: number,
  scale: number,
  t: number,
  options: {
    isSpeaking: boolean;
    isWalking: boolean;
    isBlinking: boolean;
    accentHighlight: boolean;
    showNameTag?: boolean;
  }
) {
  ctx.save();
  // Quantized pixel bob
  const qt = Math.floor(t * 8) / 8;
  const bob = Math.round(
    options.isSpeaking
      ? Math.abs(Math.sin(qt * 10)) * -5
      : options.isWalking
      ? Math.abs(Math.sin(qt * 8)) * -4
      : Math.sin(qt * 2.4 + x * 0.03) * 2
  );

  ctx.translate(Math.round(x), Math.round(groundY + bob));
  ctx.scale(scale, scale);

  // Pixel ground shadow bar
  ctx.fillStyle = 'rgba(9, 6, 18, 0.45)';
  ctx.fillRect(-18, -bob, 36, 7);

  if (options.isSpeaking) {
    ctx.fillStyle = spec.accent;
    ctx.fillRect(-22, -bob - 2, 44, 3);
    ctx.fillRect(-22, -bob + 6, 44, 3);
  }

  ctx.save();
  ctx.scale(spec.facing, 1);

  const stride = options.isWalking ? Math.round(Math.sin(qt * 8) * 6) : 0;
  const armLift = options.isSpeaking ? Math.round(Math.sin(qt * 10) * 6) - 7 : Math.round(Math.sin(qt * 2) * 2);
  const ink = '#090612';

  // Back Hair for female guides (pixel stepped)
  if (spec.isFemale && spec.id !== 'elderly_woman') {
    ctx.fillStyle = ink;
    ctx.fillRect(-16, -82, 26, 36);
    ctx.fillStyle = spec.hair;
    ctx.fillRect(-14, -80, 22, 32);
  }

  // Pixel Legs + Boots
  ctx.fillStyle = ink;
  ctx.fillRect(-11 - stride * 0.5, -28, 11, 28);
  ctx.fillRect(0 + stride * 0.5, -28, 11, 28);
  ctx.fillStyle = spec.pants;
  ctx.fillRect(-9 - stride * 0.5, -26, 7, 20);
  ctx.fillRect(2 + stride * 0.5, -26, 7, 20);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(-9 - stride * 0.5, -6, 9, 4);
  ctx.fillRect(2 + stride * 0.5, -6, 9, 4);

  // Stepped Pixel Torso
  ctx.fillStyle = ink;
  ctx.fillRect(-14, -58, 28, 34);
  ctx.fillStyle = spec.shirt;
  ctx.fillRect(-12, -56, 24, 30);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(-5, -56, 10, 28);

  if (spec.id === 'elderly_woman') {
    ctx.fillStyle = ink;
    ctx.fillRect(-14, -57, 28, 16);
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(-12, -55, 24, 12);
  }

  // Stepped Pixel Head (CryptoPunks / GBA sprite silhouette!)
  ctx.fillStyle = ink;
  ctx.fillRect(-14, -86, 28, 28);
  ctx.fillRect(-16, -83, 32, 22);
  ctx.fillStyle = spec.skin;
  ctx.fillRect(-13, -84, 26, 24);
  ctx.fillRect(-12, -85, 24, 26);

  // Hair Crown (skip for Don Cempa's white pixel skull)
  if (!spec.isCalavera) {
    ctx.fillStyle = ink;
    ctx.fillRect(-15, -90, 30, 12);
    ctx.fillStyle = spec.hair;
    ctx.fillRect(-13, -88, 26, 9);
    ctx.fillRect(-14, -82, 5, 10);
  }

  if (spec.headgear === 'bun_silver') {
    ctx.fillStyle = ink;
    ctx.fillRect(-18, -93, 12, 12);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-16, -91, 8, 8);
  }

  // Friendly Pixel Face Features
  if (spec.isCalavera) {
    // Festive marigold brows + bright sclera + dark iris + sparkle catchlight
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, -78, 6, 2);
    ctx.fillRect(8, -78, 6, 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, -75, 6, 6);
    ctx.fillRect(8, -75, 6, 6);
    ctx.fillStyle = ink;
    ctx.fillRect(2, -74, 4, 5);
    ctx.fillRect(9, -74, 4, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2, -74, 2, 2);
    ctx.fillRect(9, -74, 2, 2);
    // Warm blush & cute nose
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(-3, -68, 4, 2);
    ctx.fillRect(11, -68, 3, 2);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(5, -68, 3, 2);
  } else if (options.isBlinking) {
    ctx.fillStyle = ink;
    ctx.fillRect(0, -72, 5, 2);
    ctx.fillRect(8, -72, 5, 2);
    ctx.fillStyle = '#F4A28C';
    ctx.fillRect(-2, -68, 3, 2);
    ctx.fillRect(11, -68, 3, 2);
  } else {
    ctx.fillStyle = spec.hair;
    ctx.fillRect(0, -77, 5, 2);
    ctx.fillRect(8, -77, 5, 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, -75, 6, 5);
    ctx.fillRect(8, -75, 6, 5);
    ctx.fillStyle = ink;
    ctx.fillRect(2, -74, 4, 4);
    ctx.fillRect(9, -74, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2, -74, 2, 2);
    ctx.fillRect(9, -74, 2, 2);
    ctx.fillStyle = spec.isFemale ? '#FB7185' : '#F4A28C';
    ctx.fillRect(-2, -68, 3, 2);
    ctx.fillRect(11, -68, 3, 2);
  }

  // Friendly Pixel Smile
  if (options.isSpeaking) {
    const openH = 3 + (Math.floor(qt * 12) % 2) * 2;
    ctx.fillStyle = ink;
    ctx.fillRect(2, -64, 9, openH + 2);
    ctx.fillStyle = spec.isCalavera ? '#FDE047' : '#FB7185';
    ctx.fillRect(3, -63, 7, openH);
  } else {
    ctx.fillStyle = ink;
    ctx.fillRect(2, -63, 8, 2);
    ctx.fillRect(0, -65, 2, 2);
    ctx.fillRect(10, -65, 2, 2);
  }

  // Stepped Pixel Headgear
  if (spec.headgear === 'marigold_crown') {
    const petalColors = ['#EA580C', '#F59E0B', '#FBBF24', '#EA580C'];
    petalColors.forEach((col, i) => {
      ctx.fillStyle = ink;
      ctx.fillRect(-13 + i * 7, -92, 9, 9);
      ctx.fillStyle = col;
      ctx.fillRect(-11 + i * 7, -90, 5, 5);
    });
  } else if (spec.headgear === 'visor') {
    ctx.fillStyle = ink;
    ctx.fillRect(-2, -77, 17, 9);
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(0, -75, 13, 5);
  } else if (spec.headgear === 'beret_rose' || spec.headgear === 'beret_violet') {
    ctx.fillStyle = ink;
    ctx.fillRect(-16, -94, 28, 9);
    ctx.fillStyle = spec.headgear === 'beret_rose' ? '#BE123C' : '#6D28D9';
    ctx.fillRect(-14, -92, 24, 5);
  } else if (spec.headgear === 'sombrero') {
    ctx.fillStyle = ink;
    ctx.fillRect(-11, -102, 22, 13);
    ctx.fillRect(-22, -91, 44, 8);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-9, -100, 18, 9);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-20, -89, 40, 4);
  } else if (spec.headgear === 'cap_amber') {
    ctx.fillStyle = ink;
    ctx.fillRect(-14, -93, 28, 10);
    ctx.fillRect(0, -88, 22, 6);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-12, -91, 24, 6);
    ctx.fillRect(2, -86, 18, 3);
  }

  // Pixel Front Arm & Microphone
  ctx.fillStyle = ink;
  ctx.fillRect(1, -52 + Math.round(armLift * 0.4), 9, 22);
  ctx.fillStyle = spec.shirt;
  ctx.fillRect(3, -50 + Math.round(armLift * 0.4), 5, 15);
  ctx.fillStyle = spec.skin;
  ctx.fillRect(3, -35 + Math.round(armLift * 0.4), 5, 4);

  if (spec.hasMic) {
    const my = -38 + Math.round(armLift * 0.4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, my - 6, 4, 8);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(5, my - 11, 6, 6);
  }

  ctx.restore(); // undo facing flip

  if (options.isSpeaking) {
    const markerY = -104 + Math.round(Math.sin(qt * 7) * 3);
    ctx.fillStyle = ink;
    ctx.fillRect(-7, markerY - 9, 14, 9);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(-5, markerY - 7, 10, 5);
  }

  if (options.showNameTag) {
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    const tw = Math.ceil(ctx.measureText(spec.label).width + 14);
    ctx.fillStyle = options.isSpeaking ? spec.accent : '#181822';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2;
    ctx.fillRect(Math.round(-tw / 2), 8, tw, 18);
    ctx.strokeRect(Math.round(-tw / 2), 8, tw, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.label, 0, 17);
  }

  ctx.restore();
}

export const EnglishStoryAnimation: React.FC<EnglishStoryAnimationProps> = ({
  npc,
  scene,
  isRelicEarned,
  onClose,
  onOpenStudio,
  onCompleteDialogueQuest,
}) => {
  const lines = scene.lines;
  const cast = scene.cast;

  const [lineIndex, setLineIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [sceneFinished, setSceneFinished] = useState(false);
  const [showFullStory, setShowFullStory] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    actIndex: 0,
    speakerId: 'narrator',
    beatIndex: 0,
    sceneFinished: false,
    actEnteredAt: performance.now(),
  });

  const currentLine = lines[lineIndex] ?? lines[0];
  const currentActIndex = currentLine?.actIndex ?? 0;

  const acts = useMemo(() => {
    const map = new Map<number, { actIndex: number; label: string; firstBeat: number }>();
    lines.forEach((ln, idx) => {
      const ai = ln.actIndex ?? 0;
      if (!map.has(ai)) {
        map.set(ai, { actIndex: ai, label: ln.actLabel ?? `Act ${ai + 1}`, firstBeat: idx });
      }
    });
    return Array.from(map.values());
  }, [lines]);

  const getCastMember = (speakerId: string): DialogueCastMember =>
    cast.find((c) => c.id === speakerId) ?? cast[0];

  useEffect(() => {
    const prevAct = stateRef.current.actIndex;
    stateRef.current.actIndex = currentActIndex;
    stateRef.current.speakerId = currentLine?.speakerId ?? 'narrator';
    stateRef.current.beatIndex = lineIndex;
    stateRef.current.sceneFinished = sceneFinished;
    if (prevAct !== currentActIndex) {
      stateRef.current.actEnteredAt = performance.now();
    }
  }, [currentActIndex, currentLine, lineIndex, sceneFinished]);

  const onCompleteQuestRef = useRef(onCompleteDialogueQuest);
  onCompleteQuestRef.current = onCompleteDialogueQuest;
  const npcIdRef = useRef(npc.id);
  npcIdRef.current = npc.id;

  // Voice & auto-advance timer
  useEffect(() => {
    if (sceneFinished || !currentLine) return;
    const member = getCastMember(currentLine.speakerId);
    audioEngine.speakDialogue(
      currentLine.text,
      member.chirpBaseHz,
      member.voicePitch,
      0.92,
      'en-US'
    );

    if (!autoPlay) return;
    const wordCount = currentLine.text.split(/\s+/).filter(Boolean).length;
    const typingMs = currentLine.text.length * 28;
    const durationMs = Math.max(3600, typingMs + 2200 + wordCount * 170);

    const timer = window.setTimeout(() => {
      if (lineIndex + 1 >= lines.length) {
        setSceneFinished(true);
        onCompleteQuestRef.current(npcIdRef.current);
      } else {
        setLineIndex((i) => i + 1);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [lineIndex, autoPlay, sceneFinished, lines.length, currentLine]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  // Keyboard shortcuts: Left / Right / Space / Enter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showFullStory) return;
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        audioEngine.playUiClick();
        if (lineIndex + 1 >= lines.length) {
          setSceneFinished(true);
          onCompleteDialogueQuest(npc.id);
        } else {
          setSceneFinished(false);
          setLineIndex((i) => i + 1);
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        audioEngine.playUiClick();
        setSceneFinished(false);
        setLineIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lineIndex, lines.length, showFullStory, npc.id, onCompleteDialogueQuest]);

  // 60FPS 2D Animated Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;

    // Seed deterministic floating particles
    const petals = Array.from({ length: 28 }, (_, i) => ({
      xFrac: (i * 0.137) % 1,
      yFrac: (i * 0.293) % 1,
      speed: 0.018 + (i % 5) * 0.006,
      size: 3.5 + (i % 4) * 1.3,
      color: i % 3 === 0 ? '#F97316' : i % 3 === 1 ? '#FBBF24' : '#FDE047',
      phase: i * 1.1,
    }));

    const lanterns = Array.from({ length: 14 }, (_, i) => ({
      xFrac: 0.06 + ((i * 0.071) % 0.88),
      yOffset: (i * 0.19) % 1,
      speed: 0.014 + (i % 4) * 0.005,
      scale: 0.7 + (i % 3) * 0.24,
      color: i % 2 === 0 ? '#F59E0B' : '#FB7185',
      phase: i * 1.7,
    }));

    let cw = 640;
    let ch = 360;
    let dpr = 1;
    let lastDrawKey = '';
    let cachedGradAct = -1;
    let cachedGradH = -1;
    let cachedSkyGrad: CanvasGradient | null = null;
    let cachedFloorGrad: CanvasGradient | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(320, Math.round(rect.width));
      ch = Math.max(200, Math.round(rect.height));
      const bufW = Math.round(cw * dpr);
      const bufH = Math.round(ch * dpr);
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
      }
      lastDrawKey = '';
      cachedGradAct = -1;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const renderFrame = (now: number) => {
      // Quantized 10-FPS stepped pixel animation timing
      const t = prefersReduced ? 0.5 : Math.floor((now * 0.001) * 10) / 10;
      const st = stateRef.current;
      const act = st.actIndex;
      const actElapsed = prefersReduced ? 3 : (now - st.actEnteredAt) * 0.001;
      const walkProgress = Math.min(1, actElapsed / 1.45);
      const walkStep = Math.round(walkProgress * 14);

      const drawKey = `${t}|${cw}|${ch}|${act}|${st.beatIndex}|${st.speakerId}|${st.sceneFinished ? 1 : 0}|${walkStep}`;
      if (drawKey === lastDrawKey) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawKey = drawKey;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.save();

      const groundY = Math.round(ch * 0.67);
      const horizonY = Math.round(ch * 0.52);
      const charScale = Math.max(0.95, Math.min(1.45, cw / 860));

      if (cachedGradAct !== act || cachedGradH !== ch) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
        if (act === 0) {
          skyGrad.addColorStop(0, '#0EA5E9');
          skyGrad.addColorStop(0.55, '#FDE68A');
          skyGrad.addColorStop(1, '#FDBA74');
        } else if (act === 1) {
          skyGrad.addColorStop(0, '#0284C7');
          skyGrad.addColorStop(0.5, '#F59E0B');
          skyGrad.addColorStop(1, '#FB923C');
        } else if (act === 2) {
          skyGrad.addColorStop(0, '#4C1D95');
          skyGrad.addColorStop(0.5, '#BE185D');
          skyGrad.addColorStop(1, '#F59E0B');
        } else if (act === 3) {
          skyGrad.addColorStop(0, '#0F172A');
          skyGrad.addColorStop(0.55, '#311042');
          skyGrad.addColorStop(1, '#6D28D9');
        } else if (act === 4) {
          skyGrad.addColorStop(0, '#1E1B4B');
          skyGrad.addColorStop(0.55, '#581C87');
          skyGrad.addColorStop(1, '#9D174D');
        } else {
          skyGrad.addColorStop(0, '#090711');
          skyGrad.addColorStop(0.55, '#2E1065');
          skyGrad.addColorStop(1, '#7C2D12');
        }
        cachedSkyGrad = skyGrad;

        const floorGrad = ctx.createLinearGradient(0, groundY, 0, ch);
        if (act === 3) {
          floorGrad.addColorStop(0, '#261D3A');
          floorGrad.addColorStop(1, '#120C21');
        } else if (act === 1) {
          floorGrad.addColorStop(0, '#9A3412');
          floorGrad.addColorStop(0.4, '#C2410C');
          floorGrad.addColorStop(1, '#431407');
        } else {
          floorGrad.addColorStop(0, '#5B3A29');
          floorGrad.addColorStop(1, '#2B1810');
        }
        cachedFloorGrad = floorGrad;
        cachedGradAct = act;
        cachedGradH = ch;
      }

      // 1. SKY BACKDROP PER ACT
      ctx.fillStyle = cachedSkyGrad ?? '#1E1B4B';
      ctx.fillRect(0, 0, cw, groundY);

      // Sun or Moon & Stars
      if (act <= 2) {
        const sunX = Math.round(cw * (act === 0 ? 0.22 : act === 1 ? 0.78 : 0.5));
        const sunY = Math.round(ch * (act === 0 ? 0.17 : act === 1 ? 0.19 : 0.28));
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.fillRect(sunX - 52, sunY - 52, 104, 104);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.36)';
        ctx.fillRect(sunX - 38, sunY - 38, 76, 76);

        ctx.fillStyle = '#090612';
        ctx.fillRect(sunX - 28, sunY - 28, 56, 56);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(sunX - 25, sunY - 25, 50, 50);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(sunX - 20, sunY - 20, 40, 40);

        // Drifting clouds
        ctx.fillStyle = 'rgba(255, 253, 247, 0.85)';
        for (let c = 0; c < 4; c++) {
          const cx = ((cw * (0.18 + c * 0.26) + t * (10 + c * 3)) % (cw + 160)) - 80;
          const cy = ch * (0.11 + (c % 2) * 0.08);
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.arc(cx + 22, cy - 6, 26, 0, Math.PI * 2);
          ctx.arc(cx + 46, cy + 2, 20, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Twinkling evening stars
        for (let s = 0; s < 34; s++) {
          const sx = ((s * 97 + 41) % 100) * 0.01 * cw;
          const sy = ((s * 53 + 17) % 45) * 0.01 * ch;
          const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.1 + s));
          ctx.globalAlpha = alpha;
          drawPixelStar(ctx, sx, sy, s % 3 === 0 ? 4 : 2.5, '#FEF08A');
        }
        ctx.globalAlpha = 1;

        // Warm Crescent Moon
        const mx = cw * 0.82;
        const my = ch * 0.16;
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(mx, my, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = act === 3 ? '#1B1438' : act === 4 ? '#2E1854' : '#140B29';
        ctx.beginPath();
        ctx.arc(mx + 10, my - 5, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. DISTANT MEXICAN PUEBLO SILHOUETTES / BUILDINGS / CYPRESS TREES
      if (act === 3) {
        // Evening Cemetery backdrop: hill, cypress trees, church bell tower
        ctx.fillStyle = '#1E1538';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(0, horizonY);
        ctx.quadraticCurveTo(cw * 0.25, horizonY - 35, cw * 0.55, horizonY + 8);
        ctx.quadraticCurveTo(cw * 0.8, horizonY + 25, cw, horizonY - 18);
        ctx.lineTo(cw, groundY);
        ctx.closePath();
        ctx.fill();

        // Silhouetted cemetery arch gate & church spire
        ctx.fillStyle = '#140E29';
        ctx.fillRect(cw * 0.08, horizonY - 68, 42, 72);
        ctx.beginPath();
        ctx.moveTo(cw * 0.08 - 4, horizonY - 68);
        ctx.lineTo(cw * 0.08 + 21, horizonY - 94);
        ctx.lineTo(cw * 0.08 + 46, horizonY - 68);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(cw * 0.08 + 19, horizonY - 108, 4, 16);
        ctx.fillRect(cw * 0.08 + 14, horizonY - 103, 14, 4);

        // Tall cypress trees
        for (const txFrac of [0.24, 0.44, 0.72, 0.91]) {
          const tx = cw * txFrac;
          ctx.fillStyle = '#142429';
          ctx.beginPath();
          ctx.ellipse(tx, horizonY - 22, 16, 46, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Colorful Mexican Colonial Pueblo Houses lining the street!
        const houseColors = ['#F43F5E', '#F59E0B', '#14B8A6', '#8B5CF6', '#EA580C', '#0284C7'];
        const houseCount = Math.max(5, Math.ceil(cw / 180));
        const hw = cw / houseCount;
        for (let i = 0; i < houseCount; i++) {
          const hx = i * hw;
          const hh = 92 + (i % 3) * 26;
          const hy = groundY - hh;
          ctx.fillStyle = houseColors[i % houseColors.length];
          ctx.strokeStyle = '#181822';
          ctx.lineWidth = 2.6;
          ctx.fillRect(hx + 4, hy, hw - 8, hh);
          ctx.strokeRect(hx + 4, hy, hw - 8, hh);

          // Terracotta roof ledge
          ctx.fillStyle = '#7C2D12';
          ctx.fillRect(hx, hy - 10, hw, 12);
          ctx.strokeRect(hx, hy - 10, hw, 12);

          // Glowing arched window + balcony box
          const winX = hx + hw * 0.5 - 16;
          const winY = hy + 24;
          ctx.fillStyle = act >= 3 ? '#FDE047' : '#FEF3C7';
          ctx.fillRect(winX, winY, 32, 34);
          ctx.strokeRect(winX, winY, 32, 34);
          ctx.fillStyle = '#181822';
          ctx.fillRect(winX + 15, winY, 2, 34);
          ctx.fillRect(winX, winY + 16, 32, 2);

          // Arched wooden doorway
          ctx.fillStyle = '#451A03';
          ctx.fillRect(hx + hw * 0.5 - 14, groundY - 40, 28, 40);
          ctx.strokeRect(hx + hw * 0.5 - 14, groundY - 40, 28, 40);
        }
      }

      // 3. OVERHEAD PAPEL PICADO FESTIVE GARLANDS
      drawPapelPicado(ctx, cw, Math.max(66, ch * 0.11), t);

      // 4. COBBLESTONE / CEMETERY STREET GROUND
      ctx.fillStyle = cachedFloorGrad ?? '#5B3A29';
      ctx.fillRect(0, groundY, cw, ch - groundY);

      ctx.strokeStyle = '#181822';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(cw, groundY);
      ctx.stroke();

      // Marigold petal carpet in Act 1 & glowing cobblestone seams elsewhere
      if (act === 1) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.fillRect(0, groundY + 4, cw, 28);
        for (let px = 14; px < cw; px += 26) {
          drawMarigoldCluster(ctx, px, groundY + 12, 0.85, t, px * 0.1);
        }
      } else {
        for (let px = 26; px < cw; px += 92) {
          drawMarigoldCluster(ctx, px, groundY + 10, 0.72, t, px * 0.08);
          drawCandle(ctx, px + 36, groundY + 12, 16, t, px * 0.12);
        }
      }

      // 5. ACT-SPECIFIC 2D PROPS & SETPIECES
      if (act === 0 || act === 4) {
        // Cheerful musical notes drifting upward!
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 20px Georgia, serif';
        for (let m = 0; m < 6; m++) {
          const mx = cw * (0.14 + m * 0.15) + Math.sin(t * 2 + m) * 14;
          const my = groundY - 80 - ((t * 28 + m * 36) % 130);
          ctx.globalAlpha = 0.8;
          ctx.fillText(m % 2 === 0 ? '♪' : '♫', mx, my);
        }
        ctx.globalAlpha = 1;
      }

      if (act === 1) {
        // Floating colorful decorated sugar skulls between Omar & Daniel!
        const skullY = groundY - 120 * charScale + Math.sin(t * 2.5) * 8;
        drawSugarSkull(ctx, cw * 0.48, skullY, charScale * 1.15, '#EC4899', '#14B8A6');
        drawSugarSkull(ctx, cw * 0.62, skullY - 14 + Math.cos(t * 2.8) * 6, charScale * 0.95, '#F59E0B', '#8B5CF6');
      }

      if (act === 2) {
        // Grand Tiered Traditional Ofrenda Altar with photo, candles, marigolds, and pan de muerto!
        const ax = cw * 0.55;
        const aw = 146 * charScale;
        const tierH = 26 * charScale;
        ctx.strokeStyle = '#181822';
        ctx.lineWidth = 2.6;

        // Tier 1 (bottom)
        ctx.fillStyle = '#7C2D12';
        ctx.fillRect(ax - aw * 0.5, groundY - tierH, aw, tierH);
        ctx.strokeRect(ax - aw * 0.5, groundY - tierH, aw, tierH);
        // Serape stripe
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(ax - aw * 0.5, groundY - tierH, aw, 6);

        // Tier 2
        ctx.fillStyle = '#9A3412';
        ctx.fillRect(ax - aw * 0.36, groundY - tierH * 2, aw * 0.72, tierH);
        ctx.strokeRect(ax - aw * 0.36, groundY - tierH * 2, aw * 0.72, tierH);

        // Tier 3 (top)
        ctx.fillStyle = '#B45309';
        ctx.fillRect(ax - aw * 0.22, groundY - tierH * 3, aw * 0.44, tierH);
        ctx.strokeRect(ax - aw * 0.22, groundY - tierH * 3, aw * 0.44, tierH);

        // Framed Loved One's Photograph on Top Tier
        const frameW = 30 * charScale;
        const frameH = 34 * charScale;
        const frameY = groundY - tierH * 3 - frameH;
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(ax - frameW * 0.5, frameY, frameW, frameH);
        ctx.strokeRect(ax - frameW * 0.5, frameY, frameW, frameH);
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(ax - frameW * 0.36, frameY + 5, frameW * 0.72, frameH - 10);
        // Portrait silhouette inside frame
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(ax, frameY + frameH * 0.42, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ax - 7, frameY + frameH * 0.58, 14, 9);

        // Pan de Muerto sweet bread & dishes on Tier 1
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(ax - 32, groundY - tierH - 4, 11, Math.PI, 0);
        ctx.fill();
        ctx.stroke();

        // Candles & marigolds on altar
        drawCandle(ctx, ax - 48, groundY - tierH * 2, 16, t, 0.5);
        drawCandle(ctx, ax + 48, groundY - tierH * 2, 16, t, 2.2);
        drawMarigoldCluster(ctx, ax - 36, groundY - tierH, 0.85, t, 1.4);
        drawMarigoldCluster(ctx, ax + 36, groundY - tierH, 0.85, t, 2.9);

        // Nov 1 / Nov 2 sign banner floating above altar
        ctx.fillStyle = '#FFFDF7';
        ctx.strokeStyle = '#181822';
        ctx.lineWidth = 2.4;
        ctx.fillRect(ax - 95, groundY - tierH * 3 - 78 * charScale, 190, 26);
        ctx.strokeRect(ax - 95, groundY - tierH * 3 - 78 * charScale, 190, 26);
        ctx.fillStyle = '#181822';
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NOV 1 Children · NOV 2 Adults', ax, groundY - tierH * 3 - 78 * charScale + 13);
      }

      if (act === 3) {
        // Beautifully decorated graves with glowing candles, flowers, husband's photo & food!
        const graves = [0.22, 0.62, 0.84];
        graves.forEach((gxFrac, idx) => {
          const gx = cw * gxFrac;
          const gw = 44 * charScale;
          const gh = 56 * charScale;
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(gx - gw * 0.5, groundY - gh, gw, gh, [16, 16, 0, 0]);
          ctx.fill();
          ctx.stroke();

          // Cross / marigold wreath on gravestone
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(gx - 3, groundY - gh + 12, 6, 22);
          ctx.fillRect(gx - 9, groundY - gh + 18, 18, 6);

          // Flowers & Candles in front of every grave
          drawMarigoldCluster(ctx, gx - 16, groundY + 3, 0.9, t, idx);
          drawMarigoldCluster(ctx, gx + 16, groundY + 3, 0.9, t, idx + 1.5);
          drawCandle(ctx, gx - 28, groundY + 6, 18, t, idx * 2.1);
          drawCandle(ctx, gx + 28, groundY + 6, 18, t, idx * 2.7);

          // Husband's photo + favorite food right on the central focal grave (idx === 1)
          if (idx === 1) {
            ctx.fillStyle = '#FBBF24';
            ctx.fillRect(gx - 12, groundY - 22, 24, 22);
            ctx.strokeRect(gx - 12, groundY - 22, 24, 22);
            ctx.fillStyle = '#FEF3C7';
            ctx.fillRect(gx - 9, groundY - 19, 18, 16);
            // Warm food plate beside photo
            ctx.fillStyle = '#EA580C';
            ctx.fillRect(gx + 16, groundY - 7, 18, 7);
            ctx.strokeRect(gx + 16, groundY - 7, 18, 7);

            // Rising golden memory embers above the grave
            for (let e = 0; e < 5; e++) {
              const ey = groundY - 40 - ((t * 32 + e * 24) % 95);
              const ex = gx + Math.sin(t * 2 + e) * 14;
              ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
              drawPixelStar(ctx, ex, ey, 4, '#FDE047');
            }
          }
        });
      }

      if (act === 5) {
        // Floating Sky Lanterns rising peacefully into the starry sky!
        for (const l of lanterns) {
          const ly = ((groundY - 40) - ((l.yOffset + t * l.speed) % 1) * (groundY - 10));
          const lx = cw * l.xFrac + Math.sin(t * 1.4 + l.phase) * 10;
          ctx.save();
          ctx.translate(Math.round(lx), Math.round(ly));
          ctx.scale(l.scale, l.scale);
          ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
          ctx.fillRect(-18, -22, 36, 40);
          ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
          ctx.fillRect(-14, -18, 28, 32);

          ctx.fillStyle = l.color;
          ctx.strokeStyle = '#181822';
          ctx.lineWidth = 2;
          ctx.fillRect(-10, -14, 20, 24);
          ctx.strokeRect(-10, -14, 20, 24);
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(-4, 4, 8, 6);
          ctx.restore();
        }
      }

      // 6. DRIFTING MARIGOLD PETALS ACROSS ALL ACTS
      for (const p of petals) {
        const py = ((p.yFrac + t * p.speed) % 1) * groundY;
        const px = ((p.xFrac * cw) + Math.sin(t * 1.8 + p.phase) * 26 + cw) % cw;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 2 + p.phase);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        ctx.restore();
      }

      // 7. CHARACTERS FOR CURRENT ACT (WITH WALK-IN, TALKING, BLINKING)
      let actors: StageActorSpec[] = [];
      if (act === 0) {
        const cempaX = 0.08 + walkProgress * 0.14;
        actors = [
          { ...CAST_VISUALS.player, xNorm: cempaX, facing: 1 },
          { ...CAST_VISUALS.remas, xNorm: 0.36, facing: -1 },
          { ...CAST_VISUALS.alya, xNorm: 0.46, facing: -1 },
          { ...CAST_VISUALS.karma, xNorm: 0.56, facing: -1 },
          { ...CAST_VISUALS.omar, xNorm: 0.66, facing: -1 },
          { ...CAST_VISUALS.anas, xNorm: 0.76, facing: -1 },
          { ...CAST_VISUALS.adam, xNorm: 0.85, facing: -1 },
          { ...CAST_VISUALS.ali, xNorm: 0.93, facing: -1 },
        ];
      } else if (act === 1) {
        actors = [
          { ...CAST_VISUALS.karma, xNorm: 0.2, facing: 1 },
          { ...CAST_VISUALS.player, xNorm: 0.35, facing: 1 },
          { ...CAST_VISUALS.omar, xNorm: 0.73, facing: -1 },
          { ...CAST_VISUALS.alya, xNorm: 0.87, facing: -1 },
        ];
      } else if (act === 2) {
        actors = [
          { ...CAST_VISUALS.player, xNorm: 0.18, facing: 1 },
          { ...CAST_VISUALS.anas, xNorm: 0.34, facing: 1 },
          { ...CAST_VISUALS.adam, xNorm: 0.74, facing: -1 },
          { ...CAST_VISUALS.ali, xNorm: 0.84, facing: -1 },
          { ...CAST_VISUALS.remas, xNorm: 0.93, facing: -1 },
        ];
      } else if (act === 3) {
        actors = [
          { ...CAST_VISUALS.adam, xNorm: 0.16, facing: 1 },
          { ...CAST_VISUALS.ali, xNorm: 0.28, facing: 1 },
          { ...CAST_VISUALS.player, xNorm: 0.44, facing: 1 },
          { ...CAST_VISUALS.elderly_woman, xNorm: 0.69, facing: -1 },
        ];
      } else if (act === 4) {
        actors = [
          { ...CAST_VISUALS.player, xNorm: 0.25, facing: 1 },
          { ...CAST_VISUALS.alya, xNorm: 0.43, facing: -1 },
          { ...CAST_VISUALS.karma, xNorm: 0.56, facing: -1 },
          { ...CAST_VISUALS.remas, xNorm: 0.68, facing: -1 },
          { ...CAST_VISUALS.omar, xNorm: 0.8, facing: -1 },
        ];
      } else {
        actors = [
          { ...CAST_VISUALS.player, xNorm: 0.2, facing: 1 },
          { ...CAST_VISUALS.remas, xNorm: 0.38, facing: -1 },
          { ...CAST_VISUALS.alya, xNorm: 0.48, facing: -1 },
          { ...CAST_VISUALS.karma, xNorm: 0.57, facing: -1 },
          { ...CAST_VISUALS.omar, xNorm: 0.66, facing: -1 },
          { ...CAST_VISUALS.anas, xNorm: 0.75, facing: -1 },
          { ...CAST_VISUALS.adam, xNorm: 0.84, facing: -1 },
          { ...CAST_VISUALS.ali, xNorm: 0.92, facing: -1 },
        ];
      }

      const blinkNow = Math.sin(t * 1.4) > 0.96;
      actors.forEach((actor) => {
        const isSpeaking = !st.sceneFinished && st.speakerId === actor.id;
        const isWalking = actor.id === 'player' && walkProgress < 0.98;
        draw2DCharacter(ctx, actor, cw * actor.xNorm, groundY, charScale, t, {
          isSpeaking,
          isWalking,
          isBlinking: blinkNow,
          accentHighlight: isSpeaking,
          showNameTag: true,
        });
      });

      // 8. "THE END." FINALE SQUARE BANNER IN THE NIGHT SKY ON FINAL BEAT / SCENE COMPLETE
      if (st.sceneFinished || st.beatIndex >= lines.length - 1) {
        const bw = Math.min(340, cw * 0.78);
        const bh = 68;
        const bx = cw * 0.5 - bw * 0.5;
        const by = ch * 0.22;
        ctx.fillStyle = '#FFFDF7';
        ctx.strokeStyle = '#181822';
        ctx.lineWidth = 4;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);

        ctx.fillStyle = '#B45309';
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('A JOURNEY THROUGH THE LAND OF MEMORIES', cw * 0.5, by + 22);

        ctx.fillStyle = '#181822';
        ctx.font = 'bold 22px Georgia, serif';
        ctx.fillText('The End.', cw * 0.5, by + 46);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [lines.length]);

  const activeMember = currentLine ? getCastMember(currentLine.speakerId) : cast[0];

  const handleAdvance = () => {
    audioEngine.playUiClick();
    if (lineIndex + 1 >= lines.length) {
      setSceneFinished(true);
      onCompleteDialogueQuest(npc.id);
    } else {
      setLineIndex((i) => i + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#090711] flex flex-col justify-between overflow-hidden">
      {/* 2D Animated Story Canvas Stage */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOP PIXEL-RPG HEADER BAR & ACT SELECTOR */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5 p-3 sm:p-4 pointer-events-none">
        {/* Chronicle Plaque */}
        <div className="pointer-events-auto coco-panel coco-ornate rounded-none px-3.5 py-2.5 max-w-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono-num font-black uppercase tracking-wider px-2 py-0.5 bg-[#BE185D] text-white border-2 border-[#090612]">
              Chronicle
            </span>
            <span className="text-[11px] font-mono-num font-bold text-amber-300">
              {currentLine?.actLabel ?? 'Act I'}
            </span>
            {(isRelicEarned || sceneFinished) && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-num font-black px-1.5 py-0.5 bg-emerald-950 text-emerald-300 border-2 border-[#090612]">
                <CheckCircle2 className="w-3 h-3" />
                Sealed
              </span>
            )}
          </div>
          <h2 className="font-crest text-sm sm:text-base font-bold text-[#FAF5EE] mt-1 leading-tight">
            {scene.title}
          </h2>
          {scene.subtitle && (
            <p className="text-[11px] font-medium text-[#FDE68A]/75">
              {scene.subtitle}
            </p>
          )}
        </div>

        {/* Act Jump Strip + Full Story + Close */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 ml-auto">
          <div className="hidden lg:flex items-center gap-1 coco-panel p-1">
            {acts.map((a) => {
              const active = a.actIndex === currentActIndex && !sceneFinished;
              return (
                <button
                  key={a.actIndex}
                  onClick={() => {
                    audioEngine.playUiClick();
                    setSceneFinished(false);
                    setLineIndex(a.firstBeat);
                  }}
                  className={`px-2.5 py-1 rounded-none border-2 border-[#090612] font-mono-num text-[10px] font-black uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'coco-cta'
                      : 'bg-[#18102E] text-amber-200/80 hover:text-white hover:bg-[#2B2144]'
                  }`}
                >
                  Act {a.actIndex + 1}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              audioEngine.playUiClick();
              setShowFullStory((s) => !s);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              showFullStory ? 'coco-cta' : 'coco-btn text-amber-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Full Chronicle</span>
          </button>

          <button
            onClick={() => {
              audioEngine.stopSpeech();
              onClose();
            }}
            title="Return to Plaza (Esc)"
            className="coco-btn p-2 rounded-none bg-rose-950 text-rose-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FULL CHRONICLE DRAWER */}
      {showFullStory && (
        <div className="relative z-20 mx-auto w-[calc(100%-1.5rem)] max-w-3xl max-h-[54vh] coco-panel coco-ornate rounded-none p-4 overflow-y-auto studio-scroll space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-400/25">
            <div>
              <h3 className="font-crest text-base font-bold text-[#FAF5EE]">
                {scene.title}
              </h3>
              <p className="text-xs font-medium text-amber-300">{scene.subtitle}</p>
            </div>
            <button
              onClick={() => setShowFullStory(false)}
              className="coco-cta px-3 py-1 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Close
            </button>
          </div>
          {(scene.fullStoryParagraphs ?? []).map((para, idx) => (
            <p
              key={idx}
              className="text-xs sm:text-sm text-[#FAF5EE]/90 leading-relaxed"
            >
              {para}
            </p>
          ))}
        </div>
      )}

      {/* BOTTOM UNIFIED PIXEL-RPG TEXTBOX + CONTROL DECK */}
      <div className="relative z-10 p-3 sm:p-5 flex flex-col items-center gap-2.5">
        {!sceneFinished && currentLine && (
          <DialogueTextbox
            variant="square"
            characterId={currentLine.speakerId}
            speakerName={currentLine.speakerLabel}
            speakerRole={currentLine.speakerAction ?? activeMember.role}
            text={currentLine.text}
            translation={currentLine.translation}
            accentColor={activeMember.accentColor}
            badgeText={`${lineIndex + 1} / ${lines.length}`}
            charDelayMs={26}
            voiceHz={activeMember.chirpBaseHz}
            onAdvance={handleAdvance}
            onReplayVoice={() =>
              audioEngine.speakDialogue(
                currentLine.text,
                activeMember.chirpBaseHz,
                activeMember.voicePitch,
                0.92,
                'en-US'
              )
            }
          />
        )}

        {sceneFinished ? (
          <div className="pointer-events-auto coco-panel coco-ornate rounded-none px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-emerald-200 mr-1">
              Chronicle Complete — Relic of Remembrance Unsealed.
            </span>
            <button
              onClick={() => {
                audioEngine.playUiClick();
                setSceneFinished(false);
                setLineIndex(0);
                setAutoPlay(true);
              }}
              className="coco-btn flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span>Replay Chronicle</span>
            </button>
            <button
              onClick={() => {
                audioEngine.stopSpeech();
                onOpenStudio(npc.id);
              }}
              className="coco-btn flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-bold text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Read Full Story</span>
            </button>
            <button
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              className="coco-cta px-3.5 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Return to Plaza
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto coco-panel rounded-none px-3 py-2 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => {
                audioEngine.playUiClick();
                setAutoPlay((p) => !p);
              }}
              className="coco-cta flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoPlay ? 'Pause' : 'Auto-Play'}</span>
            </button>

            <button
              onClick={() => {
                audioEngine.playUiClick();
                setLineIndex((i) => Math.max(0, i - 1));
              }}
              disabled={lineIndex === 0}
              className="coco-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-none disabled:opacity-45 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <span className="font-mono-num text-xs font-bold px-3 py-1.5 rounded-none bg-[#120B24] text-amber-300 border-2 border-[#090612]">
              {lineIndex + 1} / {lines.length}
            </span>

            <button
              onClick={handleAdvance}
              className="coco-cta flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{lineIndex + 1 >= lines.length ? 'Finish' : 'Next'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
