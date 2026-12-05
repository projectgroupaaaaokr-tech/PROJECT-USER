import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Flame,
  Heart,
  RotateCcw,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { DialogueScene, NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';
import { MobileArrowPad } from './MobileControls';

interface EnglishStoryAnimationProps {
  npc: NpcProfile;
  scene: DialogueScene;
  isRelicEarned: boolean;
  onClose: () => void;
  onOpenStudio: (id: SubjectId) => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
}

interface StoryDialogBeat {
  characterId: string;
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  chirpHz: number;
  pitch: number;
  text: string;
}

interface StoryBeacon {
  id: string;
  actIndex: number;
  title: string;
  guideName: string;
  speakerId: string;
  accentColor: string;
  x: number;
  y: number;
  propType: 'banner' | 'skull' | 'ofrenda' | 'grave' | 'stage' | 'lanterns';
  dialogueBeats: StoryDialogBeat[];
  quote: string;
  question: string;
  options: { label: string; isCorrect: boolean }[];
  correctFeedback: string;
}

const STORY_BEACONS: StoryBeacon[] = [
  {
    id: 'b_remas',
    actIndex: 0,
    title: 'Act I · Streets of Mexico',
    guideName: 'Remas',
    speakerId: 'remas',
    accentColor: '#F43F5E',
    x: 240,
    y: 260,
    propType: 'banner',
    dialogueBeats: [
      {
        characterId: 'remas',
        speakerName: 'Remas',
        speakerRole: 'Fiesta Guide · Act I',
        accentColor: '#F43F5E',
        chirpHz: 420,
        pitch: 1.18,
        text: '“Welcome to Mexico! Seven guides—Remas, Alya, Karma, Omar, Anas, Adam, and Ali—will show you what this beautiful celebration is really about!”',
      },
      {
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Curious Traveler',
        accentColor: '#F59E0B',
        chirpHz: 262,
        pitch: 0.96,
        text: '“I can’t wait! But honestly, I thought this festival was just about costumes and decorations.”',
      },
    ],
    quote: '“Welcome to Mexico! We will show you what this beautiful celebration is really about.”',
    question: 'Why did Don Cempa travel to Mexico?',
    options: [
      { label: 'To experience Día de los Muertos firsthand', isCorrect: true },
      { label: 'To hide in a silent museum', isCorrect: false },
    ],
    correctFeedback: 'Act I kindled! Don Cempa begins his journey through the Land of Memories.',
  },
  {
    id: 'b_marigolds',
    actIndex: 1,
    title: 'Act II · Cempasúchil & Skulls',
    guideName: 'Karma & Omar',
    speakerId: 'karma',
    accentColor: '#F59E0B',
    x: 520,
    y: 190,
    propType: 'skull',
    dialogueBeats: [
      {
        characterId: 'karma',
        speakerName: 'Karma',
        speakerRole: 'Botanical Guide · Act II',
        accentColor: '#7C3AED',
        chirpHz: 465,
        pitch: 1.24,
        text: '“These flowers are called cempasúchil. Their bright colors and strong scent are traditionally believed to guide the spirits of loved ones back to their families.”',
      },
      {
        characterId: 'omar',
        speakerName: 'Omar',
        speakerRole: 'Calavera Artisan · Act II',
        accentColor: '#0D9488',
        chirpHz: 295,
        pitch: 0.98,
        text: '“Not scary at all! Sugar skulls represent the connection between life and death, decorated to reflect the joyful spirit of the celebration.”',
      },
    ],
    quote: 'Cempasúchil guides spirits home, and sugar skulls honor the joyful link between life and death.',
    question: 'According to Karma & Omar, what do marigold flowers and sugar skulls represent?',
    options: [
      { label: 'Guiding spirits home & celebrating life joyfully', isCorrect: true },
      { label: 'Scaring villagers away from streets', isCorrect: false },
    ],
    correctFeedback: 'Act II ignited! Marigold petals shimmer along the street!',
  },
  {
    id: 'b_ofrenda',
    actIndex: 2,
    title: 'Act III · The Ofrenda Altar',
    guideName: 'Anas, Adam & Ali',
    speakerId: 'anas',
    accentColor: '#3B82F6',
    x: 820,
    y: 330,
    propType: 'ofrenda',
    dialogueBeats: [
      {
        characterId: 'anas',
        speakerName: 'Anas',
        speakerRole: 'Ofrenda Keeper · Act III',
        accentColor: '#EA580C',
        chirpHz: 270,
        pitch: 0.92,
        text: '“Families set up these altars with photos, candles, flowers, and favorite foods so they can remember their loved ones and welcome their spirits.”',
      },
      {
        characterId: 'adam',
        speakerName: 'Adam',
        speakerRole: 'Tradition Guide · Act III',
        accentColor: '#059669',
        chirpHz: 255,
        pitch: 0.94,
        text: '“November 1st is the day where children are remembered, while November 2nd is dedicated for remembering adults.”',
      },
      {
        characterId: 'remas',
        speakerName: 'Remas',
        speakerRole: 'Act III Reflection',
        accentColor: '#F43F5E',
        chirpHz: 420,
        pitch: 1.18,
        text: '“This isn’t about forgetting the pain; this is about remembering the love.”',
      },
    ],
    quote: '“This isn’t about forgetting the pain; this is about remembering the love.”',
    question: 'What is the heart of the ofrenda tradition explained in Act III?',
    options: [
      { label: 'Remembering the love of deceased family (Nov 1 children, Nov 2 adults)', isCorrect: true },
      { label: 'Competing for the largest costume prize', isCorrect: false },
    ],
    correctFeedback: 'Act III ignited! The Ofrenda altar shines golden bright!',
  },
  {
    id: 'b_elder',
    actIndex: 3,
    title: 'Act IV · Candlelit Cemetery',
    guideName: 'Elderly Woman',
    speakerId: 'elderly_woman',
    accentColor: '#A855F7',
    x: 1120,
    y: 205,
    propType: 'grave',
    dialogueBeats: [
      {
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'At the Cemetery · Act IV',
        accentColor: '#F59E0B',
        chirpHz: 262,
        pitch: 0.96,
        text: '“I expected a gloomy place, yet families gather with candles, flowers, and meals! Why do you come here every year?”',
      },
      {
        characterId: 'elderly_woman',
        speakerName: 'Elderly Woman',
        speakerRole: 'Cemetery Keeper · Act IV',
        accentColor: '#9333EA',
        chirpHz: 355,
        pitch: 1.06,
        text: '“Because love doesn’t disappear when someone is gone. Every year, I remember our laughter, our stories, and the beautiful moments we shared.”',
      },
    ],
    quote: '“Because love doesn’t disappear when someone is gone. He will always be part of my life.”',
    question: 'What did Don Cempa realize after speaking with the elderly woman?',
    options: [
      { label: 'Día de los Muertos is about honoring love & lives, not fearing death', isCorrect: true },
      { label: 'Cemeteries must always stay dark and gloomy', isCorrect: false },
    ],
    correctFeedback: 'Act IV ignited! Warm candlelight fills the cemetery!',
  },
  {
    id: 'b_memory',
    actIndex: 4,
    title: 'Act V · Experiencing Traditions',
    guideName: 'Alya',
    speakerId: 'alya',
    accentColor: '#06B6D4',
    x: 1380,
    y: 315,
    propType: 'stage',
    dialogueBeats: [
      {
        characterId: 'alya',
        speakerName: 'Alya',
        speakerRole: 'Heritage Guide · Act V',
        accentColor: '#0891B2',
        chirpHz: 380,
        pitch: 1.14,
        text: '“That’s why experiencing the traditions is more powerful than simply reading about them.”',
      },
      {
        characterId: 'karma',
        speakerName: 'Karma',
        speakerRole: 'Act V',
        accentColor: '#7C3AED',
        chirpHz: 465,
        pitch: 1.24,
        text: '“Every flower, candle, and photograph tells a story.”',
      },
    ],
    quote: 'Alya: “Experiencing the traditions is more powerful than simply reading about them.”',
    question: 'Why did Alya say experiencing the festival changed Don Cempa?',
    options: [
      { label: 'Seeing families share food, music & love shows its living meaning', isCorrect: true },
      { label: 'Because books contain no festivals', isCorrect: false },
    ],
    correctFeedback: 'Act V ignited! Music echoes across the plaza!',
  },
  {
    id: 'b_farewell',
    actIndex: 5,
    title: 'Act VI · Memories Live Forever',
    guideName: 'All 7 Guides',
    speakerId: 'remas',
    accentColor: '#10B981',
    x: 1620,
    y: 250,
    propType: 'lanterns',
    dialogueBeats: [
      {
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Transformed Traveler · Act VI',
        accentColor: '#F59E0B',
        chirpHz: 262,
        pitch: 0.96,
        text: '“Before today, I thought death was only something people feared. Now I understand that memories and love can live on forever.”',
      },
      {
        characterId: 'remas',
        speakerName: 'Remas & Guides',
        speakerRole: 'The True Spirit',
        accentColor: '#10B981',
        chirpHz: 420,
        pitch: 1.18,
        text: '“That’s the true spirit of Día de los Muertos! Although people may leave this world, the memories they create remain in our hearts forever.”',
      },
    ],
    quote: '“Although people may leave this world, the memories they create can remain in the hearts of others forever.”',
    question: 'Complete the final lesson of A Journey Through the Land of Memories:',
    options: [
      { label: 'Even when loved ones leave this world, memories live forever in our hearts', isCorrect: true },
      { label: 'Travelers forget celebrations as soon as they fly home', isCorrect: false },
    ],
    correctFeedback: 'Final Act complete! The Land of Memories shines in eternal marigold gold!',
  },
];

interface ShadowEnemy {
  id: string;
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
  speed: number;
  phase: number;
  stunTimer: number;
}

const INITIAL_SHADOWS: ShadowEnemy[] = [
  { id: 'sh1', baseX: 380, baseY: 230, dx: 40, dy: 90, speed: 2.0, phase: 0, stunTimer: 0 },
  { id: 'sh2', baseX: 670, baseY: 255, dx: 55, dy: 100, speed: 2.3, phase: 1.2, stunTimer: 0 },
  { id: 'sh3', baseX: 970, baseY: 250, dx: 45, dy: 110, speed: 2.4, phase: 2.4, stunTimer: 0 },
  { id: 'sh4', baseX: 1250, baseY: 255, dx: 55, dy: 100, speed: 2.6, phase: 0.7, stunTimer: 0 },
  { id: 'sh5', baseX: 1500, baseY: 265, dx: 45, dy: 95, speed: 2.7, phase: 1.9, stunTimer: 0 },
];

const WORLD_W = 1780;
const WORLD_H = 500;

function drawGuidePixelCharacter(
  ctx: CanvasRenderingContext2D,
  b: StoryBeacon,
  x: number,
  y: number,
  t: number,
  isLit: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Scenery prop beside each guide
  if (b.propType === 'skull') {
    // Decorated Sugar Skull Altar Pedestal
    ctx.fillStyle = '#090612';
    ctx.fillRect(18, -22, 22, 24);
    ctx.fillStyle = '#FAF5EE';
    ctx.fillRect(20, -20, 18, 16);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(23, -15, 4, 4);
    ctx.fillRect(31, -15, 4, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(26, -10, 6, 3);
  } else if (b.propType === 'ofrenda') {
    // 3-Tiered Glowing Ofrenda
    ctx.fillStyle = '#581C87';
    ctx.fillRect(-52, -26, 34, 28);
    ctx.fillStyle = '#7E22CE';
    ctx.fillRect(-48, -38, 26, 14);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-44, -46, 18, 8);
    // Candles
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-46, -32, 3, 6);
    ctx.fillRect(-26, -32, 3, 6);
  } else if (b.propType === 'grave') {
    // Candlelit Decorated Memorial Tombstone
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, -34, 24, 34);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(22, -32, 20, 4);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(28, -24, 8, 10);
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(18, -4, 28, 6);
  } else if (b.propType === 'lanterns') {
    // Floating Night Lanterns
    for (let i = 0; i < 3; i++) {
      const lx = -34 + i * 32;
      const ly = -58 + Math.sin(t * 3 + i) * 5;
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(lx, ly, 10, 12);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(lx + 2, ly + 3, 6, 6);
    }
  }

  const bob = Math.sin(t * 3.5 + b.actIndex) * 2;
  ctx.translate(0, bob);

  // Legs
  ctx.fillStyle = '#090612';
  ctx.fillRect(-8, -12, 6, 12);
  ctx.fillRect(2, -12, 6, 12);
  // Outlined Torso + Vest
  ctx.fillStyle = '#090612';
  ctx.fillRect(-12, -32, 24, 21);
  ctx.fillStyle = b.accentColor;
  ctx.fillRect(-10, -30, 20, 17);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-3, -29, 6, 14);
  // Head
  ctx.fillStyle = '#090612';
  ctx.fillRect(-10, -49, 20, 18);
  ctx.fillStyle = b.speakerId === 'elderly_woman' ? '#E2C8B8' : '#E6B89C';
  ctx.fillRect(-8, -47, 16, 14);
  // Hair / Hat per character
  if (b.speakerId === 'elderly_woman') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-9, -51, 18, 6);
    ctx.fillStyle = '#9333EA';
    ctx.fillRect(-12, -34, 24, 6); // Rebozo shawl
  } else if (b.speakerId === 'remas' || b.speakerId === 'karma') {
    ctx.fillStyle = '#24162E';
    ctx.fillRect(-10, -51, 20, 6);
    ctx.fillStyle = b.accentColor;
    ctx.fillRect(-11, -54, 20, 4); // Fiesta beret
  } else {
    ctx.fillStyle = '#1E1B4B';
    ctx.fillRect(-9, -51, 18, 5);
  }
  // Eyes & warm smile
  ctx.fillStyle = '#090612';
  ctx.fillRect(-5, -42, 3, 3);
  ctx.fillRect(2, -42, 3, 3);
  ctx.fillStyle = '#9F1239';
  ctx.fillRect(-2, -37, 4, 2);

  // Floating Talk Indicator if not lit yet
  if (!isLit) {
    const pulse = Math.sin(t * 5) * 3;
    ctx.fillStyle = '#090612';
    ctx.fillRect(-10, -68 + pulse, 20, 12);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-8, -66 + pulse, 16, 8);
    ctx.fillStyle = '#090612';
    ctx.fillRect(-5, -63 + pulse, 2, 2);
    ctx.fillRect(-1, -63 + pulse, 2, 2);
    ctx.fillRect(3, -63 + pulse, 2, 2);
  }

  ctx.restore();
}

export const EnglishStoryAnimation: React.FC<EnglishStoryAnimationProps> = ({
  scene,
  isRelicEarned,
  onClose,
  onCompleteDialogueQuest,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [litIds, setLitIds] = useState<string[]>([]);
  const [activeBeaconId, setActiveBeaconId] = useState<string | null>(null);
  const [beatIndex, setBeatIndex] = useState(0); // dialogue beats before question
  const [inTrialQuestion, setInTrialQuestion] = useState(false);
  const [trialFeedback, setTrialFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [introOpen, setIntroOpen] = useState(true);
  const [hearts, setHearts] = useState(3);
  const [petalsCount, setPetalsCount] = useState(0);
  const [nearbyBeacon, setNearbyBeacon] = useState<StoryBeacon | null>(null);
  const [showFullStory, setShowFullStory] = useState(false);
  const [won, setWon] = useState(false);

  const playerRef = useRef({
    x: 100,
    y: 260,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    moving: false,
    dashTimer: 0,
    dashCd: 0,
    invuln: 0,
  });

  const touchMoveRef = useRef({ x: 0, z: 0 });
  const keyMoveRef = useRef({ left: false, right: false, up: false, down: false });
  const dragTargetRef = useRef<{ x: number; y: number } | null>(null);
  const camXRef = useRef(0);
  const shadowsRef = useRef<ShadowEnemy[]>(INITIAL_SHADOWS.map((s) => ({ ...s })));

  const petalsRef = useRef(
    Array.from({ length: 14 }, (_, i) => ({
      id: i,
      x: 170 + i * 110,
      y: 150 + ((i * 73) % 210),
      taken: false,
    }))
  );

  const litRef = useRef(litIds);
  litRef.current = litIds;
  const activeBeaconRef = useRef(activeBeaconId);
  activeBeaconRef.current = activeBeaconId;
  const wonRef = useRef(won);
  wonRef.current = won;
  const introOpenRef = useRef(introOpen);
  introOpenRef.current = introOpen;
  const inTrialRef = useRef(inTrialQuestion);
  inTrialRef.current = inTrialQuestion;
  const nearbyBeaconRef = useRef<StoryBeacon | null>(nearbyBeacon);
  nearbyBeaconRef.current = nearbyBeacon;
  const showFullStoryRef = useRef(showFullStory);
  showFullStoryRef.current = showFullStory;
  const advanceBeatRef = useRef<() => void>(() => {});
  const answerTrialRef = useRef<(idx: number) => void>(() => {});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const openBeaconRef = useRef<(b: StoryBeacon) => void>(() => {});
  const lastDashTapRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const activeBeacon = useMemo(
    () => STORY_BEACONS.find((b) => b.id === activeBeaconId) ?? null,
    [activeBeaconId]
  );

  const clearMotionInputs = useCallback(() => {
    touchMoveRef.current = { x: 0, z: 0 };
    keyMoveRef.current = { left: false, right: false, up: false, down: false };
    dragTargetRef.current = null;
  }, []);

  useEffect(() => {
    audioEngine.speakDialogue(
      'Bienvenido to the Land of Memories! Crimson Forgetfulness Wisps are dimming the festival. Reunite with all seven guides and the Elderly Woman—dash through wisps to scatter them!',
      420,
      1.15,
      0.95,
      'en-US'
    );
    return () => {
      audioEngine.stopSpeech();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const openBeaconTrial = useCallback((b: StoryBeacon) => {
    audioEngine.playUiClick();
    dragTargetRef.current = null;
    touchMoveRef.current = { x: 0, z: 0 };
    setIntroOpen(false);
    setActiveBeaconId(b.id);
    setBeatIndex(0);
    setInTrialQuestion(false);
    setTrialFeedback(null);
    const firstBeat = b.dialogueBeats[0];
    if (firstBeat) {
      audioEngine.speakDialogue(firstBeat.text, firstBeat.chirpHz, firstBeat.pitch, 0.95, 'en-US');
    }
  }, []);
  openBeaconRef.current = openBeaconTrial;

  const advanceBeaconBeat = useCallback(() => {
    if (!activeBeacon) return;
    audioEngine.playUiClick();
    if (beatIndex + 1 < activeBeacon.dialogueBeats.length) {
      const nextIdx = beatIndex + 1;
      setBeatIndex(nextIdx);
      const beat = activeBeacon.dialogueBeats[nextIdx];
      if (beat) {
        audioEngine.speakDialogue(beat.text, beat.chirpHz, beat.pitch, 0.95, 'en-US');
      }
    } else {
      setInTrialQuestion(true);
      audioEngine.speakDialogue(activeBeacon.question, 300, 1.0, 0.95, 'en-US');
    }
  }, [activeBeacon, beatIndex]);
  advanceBeatRef.current = advanceBeaconBeat;

  const triggerDash = useCallback(() => {
    const p = playerRef.current;
    if (activeBeaconRef.current) return;
    setIntroOpen(false);
    if (p.dashCd <= 0) {
      p.dashTimer = 0.28;
      p.dashCd = 0.65;
      p.invuln = Math.max(p.invuln, 0.42);
      audioEngine.playUiClick();
    }
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      // Always keep directional keys synced so holding a key as dialogue closes moves immediately
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keyMoveRef.current.left = true;
        if (!activeBeaconRef.current) setIntroOpen(false);
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keyMoveRef.current.right = true;
        if (!activeBeaconRef.current) setIntroOpen(false);
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        keyMoveRef.current.up = true;
        if (!activeBeaconRef.current) setIntroOpen(false);
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keyMoveRef.current.down = true;
        if (!activeBeaconRef.current) setIntroOpen(false);
      }

      if (e.code === 'Escape') {
        if (activeBeaconRef.current) {
          e.preventDefault();
          setActiveBeaconId(null);
          setInTrialQuestion(false);
          return;
        }
        if (showFullStoryRef.current) {
          e.preventDefault();
          setShowFullStory(false);
          return;
        }
        if (introOpenRef.current) {
          e.preventDefault();
          setIntroOpen(false);
          return;
        }
      }

      if (activeBeaconRef.current) {
        if (inTrialRef.current) {
          if ((e.code === 'Digit1' || e.code === 'Numpad1') && !e.repeat) {
            e.preventDefault();
            answerTrialRef.current(0);
          } else if ((e.code === 'Digit2' || e.code === 'Numpad2') && !e.repeat) {
            e.preventDefault();
            answerTrialRef.current(1);
          }
        } else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) {
          e.preventDefault();
          advanceBeatRef.current();
        }
        return;
      }

      if (target && target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) {
        target.blur();
      }

      if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') && !e.repeat) {
        e.preventDefault();
        triggerDash();
      }
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        if (introOpenRef.current) {
          e.preventDefault();
          setIntroOpen(false);
        } else if (nearbyBeaconRef.current) {
          e.preventDefault();
          openBeaconRef.current(nearbyBeaconRef.current);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyMoveRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keyMoveRef.current.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keyMoveRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keyMoveRef.current.down = false;
    };
    const onBlur = () => clearMotionInputs();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [triggerDash, clearMotionInputs]);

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

      const p = playerRef.current;

      if (!activeBeaconRef.current && !wonRef.current) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.dashCd = Math.max(0, p.dashCd - dt);
        p.invuln = Math.max(0, p.invuln - dt);

        let vx = touchMoveRef.current.x + (keyMoveRef.current.right ? 1 : 0) - (keyMoveRef.current.left ? 1 : 0);
        let vy = touchMoveRef.current.z + (keyMoveRef.current.down ? 1 : 0) - (keyMoveRef.current.up ? 1 : 0);

        if (vx === 0 && vy === 0 && dragTargetRef.current) {
          const dx = dragTargetRef.current.x - p.x;
          const dy = dragTargetRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            vx = dx / dist;
            vy = dy / dist;
          } else {
            dragTargetRef.current = null;
          }
        }

        const mag = Math.hypot(vx, vy);
        const spd = p.dashTimer > 0 ? 410 : 220;
        if (mag > 0.05) {
          vx /= mag;
          vy /= mag;
          p.x = Math.max(40, Math.min(WORLD_W - 40, p.x + vx * spd * dt));
          p.y = Math.max(105, Math.min(WORLD_H - 50, p.y + vy * spd * dt));
          if (Math.abs(vx) > 0.1) p.facing = vx > 0 ? 1 : -1;
          p.moving = true;
          p.walkPhase += dt * (p.dashTimer > 0 ? 22 : 13);
        } else {
          p.moving = false;
        }

        // Collect Petals
        for (const pet of petalsRef.current) {
          if (pet.taken) continue;
          if (Math.hypot(p.x - pet.x, p.y - pet.y) < 34) {
            pet.taken = true;
            audioEngine.playMarigoldPickup(2);
            setPetalsCount((c) => c + 1);
          }
        }

        // Shadow Enemy Update: DASH shatters wisps for +2 petals!
        for (const sh of shadowsRef.current) {
          if (sh.stunTimer > 0) {
            sh.stunTimer = Math.max(0, sh.stunTimer - dt);
            continue;
          }
          const sx = sh.baseX + Math.sin(t * sh.speed + sh.phase) * sh.dx;
          const sy = sh.baseY + Math.cos(t * sh.speed + sh.phase) * sh.dy;
          if (Math.hypot(p.x - sx, p.y - sy) < 34) {
            if (p.dashTimer > 0) {
              sh.stunTimer = 6.0;
              audioEngine.playMarigoldPickup(5);
              setPetalsCount((c) => c + 2);
            } else if (p.invuln <= 0) {
              p.invuln = 1.4;
              p.x = Math.max(60, p.x - p.facing * 45);
              setHearts((prev) => {
                if (prev <= 1) {
                  p.x = 100;
                  p.y = 260;
                  return 3;
                }
                return prev - 1;
              });
              break;
            }
          }
        }
      }

      if (now - lastUiSync > 100) {
        lastUiSync = now;
        const near =
          STORY_BEACONS.find(
            (b) => !litRef.current.includes(b.id) && Math.hypot(p.x - b.x, p.y - b.y) < 68
          ) ?? null;
        setNearbyBeacon(near);
      }

      // Responsive scaling & camera
      const scale = Math.max(0.75, Math.min(1.2, h / WORLD_H));
      const visW = w / scale;
      const targetCam = Math.max(0, Math.min(WORLD_W - visW, p.x - visW * 0.42));
      camXRef.current += (targetCam - camXRef.current) * Math.min(1, dt * 6);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Sky gradient (transitions subtly from pueblo dusk to candlelit cemetery & dawn lanterns)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0D0620');
      bg.addColorStop(0.55, '#1D0F38');
      bg.addColorStop(1, '#2D1439');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-camXRef.current, 0);

      // Pueblo Streets -> Cemetery Stone Ground transition
      ctx.fillStyle = '#140C29';
      ctx.fillRect(0, 95, 960, WORLD_H - 95);
      ctx.fillStyle = '#111827'; // Candlelit cemetery earth
      ctx.fillRect(960, 95, WORLD_W - 960, WORLD_H - 95);

      ctx.fillStyle = '#331D4E';
      ctx.fillRect(0, 195, 960, 130);
      ctx.fillStyle = '#241B35';
      ctx.fillRect(960, 195, WORLD_W - 960, 130);

      // Marigold petal carpet down trail
      for (let mx = 40; mx < WORLD_W - 40; mx += 36) {
        ctx.fillStyle = mx % 72 === 0 ? 'rgba(245,158,11,0.48)' : 'rgba(251,146,60,0.32)';
        ctx.fillRect(mx, 250 + Math.sin(mx * 0.02) * 16, 12, 8);
      }

      // Papel Picado overhead
      for (let i = 0; i < 42; i++) {
        const bx = i * 44;
        const colors = ['#F59E0B', '#F43F5E', '#10B981', '#06B6D4'];
        ctx.fillStyle = colors[i % 4];
        ctx.fillRect(bx, 18 + (i % 2) * 4, 22, 14);
      }

      // Draw Petals
      for (const pet of petalsRef.current) {
        if (pet.taken) continue;
        const bobY = pet.y + Math.sin(t * 4 + pet.id) * 4;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(pet.x, bobY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(pet.x, bobY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Story Guide Beacons with Detailed Pixel Characters
      for (const b of STORY_BEACONS) {
        const isLit = litRef.current.includes(b.id);
        ctx.strokeStyle = isLit ? '#34D399' : b.accentColor;
        ctx.lineWidth = isLit ? 3 : 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 38 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();

        drawGuidePixelCharacter(ctx, b, b.x, b.y, t, isLit);

        // Nameplate
        ctx.fillStyle = '#090612';
        ctx.fillRect(b.x - 52, b.y + 8, 104, 18);
        ctx.fillStyle = isLit ? '#6EE7B7' : '#FEF08A';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isLit ? `${b.guideName} ✓` : b.guideName, b.x, b.y + 20);
      }

      // Draw Obsidian Forgetfulness Wisps
      for (const sh of shadowsRef.current) {
        if (sh.stunTimer > 0) continue;
        const sx = sh.baseX + Math.sin(t * sh.speed + sh.phase) * sh.dx;
        const sy = sh.baseY + Math.cos(t * sh.speed + sh.phase) * sh.dy;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        ctx.arc(sx, sy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx - 6, sy - 4, 4, 4);
        ctx.fillRect(sx + 2, sy - 4, 4, 4);
      }

      // Draw Don Cempa Player
      const blink = p.invuln > 0 && p.dashTimer <= 0 && Math.floor(t * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(p.facing, 1);
        const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : 0;
        if (p.dashTimer > 0) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.4)';
          ctx.fillRect(-26, -38, 16, 36);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(-13, 8, 26, 6);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-12, -26 - bob, 24, 34);
        ctx.fillStyle = '#1E1433';
        ctx.fillRect(-10, -24 - bob, 20, 30);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-3, -24 - bob, 6, 16);
        ctx.fillStyle = '#FAF5EE';
        ctx.fillRect(-9, -40 - bob, 18, 15);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-10, -44 - bob, 20, 4);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-4, -35 - bob, 3, 3);
        ctx.fillRect(2, -35 - bob, 3, 3);
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleTapCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBeacon) return;
    setIntroOpen(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.max(0.75, Math.min(1.2, rect.height / WORLD_H));
    const wx = camXRef.current + (e.clientX - rect.left) / scale;
    const wy = (e.clientY - rect.top) / scale;

    // Tapping directly on a nearby unlit beacon within reach opens conversation immediately
    if (e.type === 'pointerdown') {
      const tappedBeacon = STORY_BEACONS.find(
        (b) => !litRef.current.includes(b.id) && Math.hypot(wx - b.x, wy - b.y) < 46
      );
      if (tappedBeacon && Math.hypot(playerRef.current.x - tappedBeacon.x, playerRef.current.y - tappedBeacon.y) < 95) {
        openBeaconTrial(tappedBeacon);
        return;
      }
    }

    dragTargetRef.current = { x: wx, y: wy };
  };

  const handleAnswerTrial = (isCorrect: boolean) => {
    if (!activeBeacon) return;
    audioEngine.playUiClick();
    if (isCorrect) {
      audioEngine.playMarigoldPickup(activeBeacon.actIndex + 1);
      const nextLit = litIds.includes(activeBeacon.id)
        ? litIds
        : [...litIds, activeBeacon.id];
      setLitIds(nextLit);
      // Close modal & unlock movement immediately, showing non-blocking toast!
      setActiveBeaconId(null);
      setTrialFeedback(null);
      setInTrialQuestion(false);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToastMsg(activeBeacon.correctFeedback);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMsg(null);
        toastTimerRef.current = null;
      }, 2800);

      if (nextLit.length >= STORY_BEACONS.length) {
        setWon(true);
        audioEngine.playRelicUnlock();
        audioEngine.speakDialogue(
          'Although people may leave this world, the memories they create remain in our hearts forever!',
          420,
          1.15,
          0.94,
          'en-US'
        );
      }
    } else {
      setTrialFeedback({
        ok: false,
        msg: 'Recall the guides’ dialogue — try the true meaning of this act!',
      });
    }
  };
  answerTrialRef.current = (idx: number) => {
    const opt = activeBeacon?.options[idx];
    if (opt) handleAnswerTrial(opt.isCorrect);
  };

  const handleReset = () => {
    audioEngine.playUiClick();
    clearMotionInputs();
    playerRef.current = {
      x: 100,
      y: 260,
      facing: 1,
      walkPhase: 0,
      moving: false,
      dashTimer: 0,
      dashCd: 0,
      invuln: 0,
    };
    petalsRef.current.forEach((pt) => (pt.taken = false));
    shadowsRef.current = INITIAL_SHADOWS.map((s) => ({ ...s }));
    setLitIds([]);
    setActiveBeaconId(null);
    setInTrialQuestion(false);
    setIntroOpen(true);
    setHearts(3);
    setPetalsCount(0);
    setWon(false);
  };

  const currentBeat =
    activeBeacon && !inTrialQuestion ? activeBeacon.dialogueBeats[beatIndex] : null;

  return (
    <div className="fixed inset-0 z-30 bg-[#070414]/95 flex flex-col w-full h-[100dvh] overflow-hidden select-none">
      {/* SLIM HEADER */}
      <div className="shrink-0 bg-[#100824] border-b-[3px] border-[#090612] px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-crest text-xs sm:text-base font-bold text-[#FAF5EE] truncate">
            Land of Memories · Shadow Rescue
          </h2>
          <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono-num text-amber-200/85">
            <span>Acts {litIds.length}/{STORY_BEACONS.length}</span>
            <span>·</span>
            <span>Petals {petalsCount}</span>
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
              setShowFullStory((v) => !v);
            }}
            className="coco-btn min-h-[38px] px-2.5 py-1 rounded-none text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full Story</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.currentTarget.blur()}
            onClick={(e) => {
              e.currentTarget.blur();
              handleReset();
            }}
            className="coco-btn min-h-[38px] min-w-[38px] p-2 rounded-none text-sky-200 cursor-pointer"
            title="Restart"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="coco-btn min-h-[38px] min-w-[38px] p-2 rounded-none bg-rose-950 text-rose-200 cursor-pointer"
            title="Exit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FULL PLAYABLE CEMETERY & PUEBLO ARENA */}
      <div className="relative flex-1 min-h-0 bg-[#08041A] overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handleTapCanvas}
          onPointerMove={(e) => {
            if (e.buttons > 0) handleTapCanvas(e);
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {toastMsg && !activeBeacon && !won && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="coco-panel px-3 py-1.5 bg-emerald-950/95 border-emerald-400 text-emerald-100 text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          </div>
        )}

        {/* OPENING LORE HOOK FROM REMAS */}
        {introOpen && !activeBeacon && !won && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <DialogueTextbox
                characterId="remas"
                speakerName="Remas"
                speakerRole="Memory Chronicle"
                text="Don Cempa! Crimson Forgetfulness Wisps are dimming our 6 Acts of Día de los Muertos! Walk along the fiesta road to speak with our 7 Guides—or DASH through wisps to scatter them!"
                accentColor="#F43F5E"
                charDelayMs={20}
                voiceHz={420}
                onAdvance={() => setIntroOpen(false)}
                onReplayVoice={() =>
                  audioEngine.speakDialogue(
                    'Don Cempa! Crimson Forgetfulness Wisps are dimming our six Acts of Día de los Muertos! Walk along the fiesta road to speak with our seven Guides.',
                    420,
                    1.15,
                    0.95,
                    'en-US'
                  )
                }
                topRightActions={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIntroOpen(false);
                    }}
                    className="coco-btn p-1 rounded-none text-amber-200 cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              />
            </div>
          </div>
        )}

        {/* FULL STORY CHRONICLE MODAL */}
        {showFullStory && (
          <div className="absolute inset-2 sm:inset-auto sm:top-3 sm:right-3 sm:w-[440px] sm:max-h-[80%] coco-panel coco-ornate p-3.5 overflow-y-auto studio-scroll z-20 space-y-2.5">
            <div className="flex items-center justify-between border-b border-amber-300/30 pb-2">
              <span className="font-crest text-sm font-bold text-amber-300">
                {scene.title}
              </span>
              <button
                type="button"
                onClick={() => setShowFullStory(false)}
                className="coco-btn p-1 text-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {scene.lines.map((ln, idx) => (
              <div key={idx} className="p-2 bg-[#120B24] border border-[#090612] text-xs space-y-0.5">
                <div className="font-bold text-amber-300">
                  {ln.actLabel ? `${ln.actLabel} · ` : ''}
                  {ln.speakerLabel}
                </div>
                <p className="text-[#FAF5EE] leading-relaxed">{ln.text}</p>
              </div>
            ))}
          </div>
        )}

        {/* VOICED CHARACTER CONVERSATION -> SPIRIT QUESTION */}
        {activeBeacon && currentBeat && !inTrialQuestion && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <DialogueTextbox
                characterId={currentBeat.characterId}
                speakerName={currentBeat.speakerName}
                speakerRole={`${activeBeacon.title} · ${currentBeat.speakerRole}`}
                text={currentBeat.text}
                accentColor={currentBeat.accentColor}
                badgeText={`${beatIndex + 1}/${activeBeacon.dialogueBeats.length}`}
                charDelayMs={20}
                voiceHz={currentBeat.chirpHz}
                onAdvance={advanceBeaconBeat}
                onReplayVoice={() =>
                  audioEngine.speakDialogue(
                    currentBeat.text,
                    currentBeat.chirpHz,
                    currentBeat.pitch,
                    0.95,
                    'en-US'
                  )
                }
                topRightActions={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveBeaconId(null);
                    }}
                    className="coco-btn p-1 rounded-none text-rose-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              />
            </div>
          </div>
        )}

        {activeBeacon && inTrialQuestion && (
          <div className="absolute inset-x-2 bottom-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-lg coco-panel coco-ornate p-3.5 space-y-2.5 z-20 bg-[#120B24]/95">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-pixel text-[9px] text-amber-300">{activeBeacon.title}</div>
                <div className="text-xs font-bold text-teal-200">{activeBeacon.guideName}</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => audioEngine.speakDialogue(activeBeacon.quote, 290, 1.0, 0.94, 'en-US')}
                  className="coco-btn p-1.5 text-amber-300 cursor-pointer"
                  title="Listen"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBeaconId(null);
                    setInTrialQuestion(false);
                  }}
                  className="coco-btn p-1.5 text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-xs italic text-[#FDE68A] bg-[#0B0618] p-2 border border-[#090612]">
              {activeBeacon.quote}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#FAF5EE]">{activeBeacon.question}</p>
            <div className="space-y-1.5">
              {activeBeacon.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleAnswerTrial(opt.isCorrect);
                  }}
                  className="coco-btn w-full min-h-[44px] text-left px-3 py-2 text-xs font-semibold hover:border-amber-300 cursor-pointer flex items-center justify-between gap-2"
                >
                  <span>{opt.label}</span>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold shrink-0">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>
            {trialFeedback && (
              <div
                className={`px-2.5 py-1.5 border border-[#090612] text-xs font-semibold ${
                  trialFeedback.ok ? 'bg-emerald-950 text-emerald-200' : 'bg-rose-950 text-rose-200'
                }`}
              >
                {trialFeedback.msg}
              </div>
            )}
          </div>
        )}

        {/* VICTORY OVERLAY */}
        {(won || (isRelicEarned && litIds.length >= STORY_BEACONS.length)) && (
          <div className="absolute inset-0 bg-[#090612]/80 flex items-center justify-center p-4 z-30">
            <div className="coco-panel coco-ornate max-w-md w-full p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="font-crest text-xl font-bold text-amber-300">
                All 6 Acts Awakened!
              </h3>
              <p className="text-xs sm:text-sm text-[#FAF5EE]/90">
                You reunited Remas, Alya, Karma, Omar, Anas, Adam, Ali &amp; the Elderly Woman in the candlelit cemetery!
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!isRelicEarned && (
                  <button
                    type="button"
                    onClick={() => onCompleteDialogueQuest('english')}
                    className="coco-cta flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Claim Memory Seal
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="coco-btn flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className={`${isRelicEarned ? 'coco-cta' : 'coco-btn'} flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer`}
                >
                  Plaza
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ERGONOMIC MOBILE THUMB CONTROLS */}
      <div className="shrink-0 bg-[#120A24] border-t-[3px] border-[#090612] px-3 py-1.5 flex items-center justify-between gap-2 touch-none">
        <MobileArrowPad
          size="compact"
          onMove={(x, z) => {
            setIntroOpen(false);
            dragTargetRef.current = null;
            touchMoveRef.current = { x, z };
          }}
        />

        {nearbyBeacon && !activeBeacon ? (
          <button
            type="button"
            onPointerDown={(e) => e.currentTarget.blur()}
            onClick={(e) => {
              e.currentTarget.blur();
              openBeaconTrial(nearbyBeacon);
            }}
            className="coco-cta min-h-[48px] px-3 sm:px-5 py-2 flex items-center gap-1.5 text-xs font-bold animate-pulse cursor-pointer"
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span>Talk · {nearbyBeacon.guideName}</span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
              E
            </span>
          </button>
        ) : (
          <span className="text-[11px] font-mono-num text-amber-200/80 text-center px-1">
            <span className="sm:hidden">Walk to guides · DASH scatters wisps!</span>
            <span className="hidden sm:inline">WASD/Arrows Move · Space Dash · E Talk · Click-to-Walk</span>
          </span>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            e.currentTarget.blur();
            const now = performance.now();
            if (now - lastDashTapRef.current < 130) return;
            lastDashTapRef.current = now;
            triggerDash();
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            const now = performance.now();
            if (now - lastDashTapRef.current < 130) return;
            lastDashTapRef.current = now;
            triggerDash();
          }}
          className="coco-cta w-14 h-12 sm:w-16 sm:h-12 flex flex-col items-center justify-center rounded-none text-[#120B24] font-pixel text-[8px] cursor-pointer active:scale-95"
        >
          <Wind className="w-4 h-4 mb-0.5" />
          <span>DASH</span>
        </button>
      </div>
    </div>
  );
};
