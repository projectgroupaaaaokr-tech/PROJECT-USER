import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  Mic,
  Radio,
  RotateCcw,
  ScrollText,
  Wind,
  X,
} from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { DialogueScene, NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';

interface LanguageBroadcastGameProps {
  npc: NpcProfile;
  scene: DialogueScene;
  isRelicEarned: boolean;
  onClose: () => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
}

interface CastLineBeat {
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  chirpHz: number;
  pitch: number;
  text: string;
  translation: string;
}

interface CafeBooth {
  id: string;
  x: number;
  title: string;
  castTag: string;
  primaryActorId: string;
  shirtCol: string;
  accentCol: string;
  hat: 'beret' | 'sombrero' | 'visor' | 'cap' | 'none';
  beats: CastLineBeat[];
  questionPrompt: string;
  options: { text: string; translation: string; isCorrect: boolean }[];
  winFeedback: string;
}

const FRENCH_BOOTHS: CafeBooth[] = [
  {
    id: 'fr_1',
    x: 240,
    title: 'Café Table #1 · Remas & Karma',
    castTag: 'Remas & Karma',
    primaryActorId: 'remas',
    shirtCol: '#BE123C',
    accentCol: '#FB7185',
    hat: 'beret',
    beats: [
      {
        speakerId: 'remas',
        speakerName: 'Remas',
        speakerRole: 'La journaliste',
        accentColor: '#F43F5E',
        chirpHz: 420,
        pitch: 1.18,
        text: 'Bonjour à tous ! Aujourd’hui, nous sommes au Mexique pour découvrir une fête célèbre : le Jour des Morts ! Karma, pourquoi êtes-vous venue au Mexique ?',
        translation:
          'Hello everyone! Today we are in Mexico to discover the Day of the Dead! Karma, why did you come to Mexico?',
      },
      {
        speakerId: 'karma',
        speakerName: 'Karma',
        speakerRole: 'La touriste',
        accentColor: '#8B5CF6',
        chirpHz: 470,
        pitch: 1.24,
        text: 'Je suis venue spécialement pour découvrir cette belle célébration.',
        translation: 'I came especially to discover this beautiful celebration.',
      },
    ],
    questionPrompt: 'En direct : Pourquoi Karma est-elle venue au Mexique ?',
    options: [
      {
        text: 'Je suis venue spécialement pour découvrir cette belle célébration.',
        translation: 'I came especially to discover this beautiful celebration.',
        isCorrect: true,
      },
      {
        text: 'Je suis venue pour acheter des billets de train.',
        translation: 'I came to buy train tickets.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Parfait ! Jammer #1 cleared — Café Français Tower #1 lit!',
  },
  {
    id: 'fr_2',
    x: 520,
    title: 'Plaza Kiosk #2 · Anas',
    castTag: 'Anas (Habitant)',
    primaryActorId: 'anas',
    shirtCol: '#B45309',
    accentCol: '#FBBF24',
    hat: 'sombrero',
    beats: [
      {
        speakerId: 'remas',
        speakerName: 'Remas',
        speakerRole: 'La journaliste',
        accentColor: '#F43F5E',
        chirpHz: 420,
        pitch: 1.18,
        text: 'Anas, vous habitez ici. Quand célèbre-t-on cette fête et pourquoi ?',
        translation: 'Anas, you live here. When do we celebrate this festival and why?',
      },
      {
        speakerId: 'anas',
        speakerName: 'Anas',
        speakerRole: 'L’habitant mexicain',
        accentColor: '#F59E0B',
        chirpHz: 270,
        pitch: 0.92,
        text: 'On la célèbre les 1er et 2 novembre pour se souvenir de nos proches décédés avec joie et respect.',
        translation:
          'We celebrate it on November 1st and 2nd to remember our deceased loved ones with joy and respect.',
      },
    ],
    questionPrompt: 'En direct : Quand célèbre-t-on le Jour des Morts au Mexique ?',
    options: [
      {
        text: 'Les 1er et 2 novembre — les familles honorent leurs proches décédés.',
        translation: 'Nov 1 & 2 — families honor their deceased loved ones.',
        isCorrect: true,
      },
      {
        text: 'Le 14 juillet pendant un match de football.',
        translation: 'July 14 during a soccer match.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Très bien ! Dates & family meaning locked on air!',
  },
  {
    id: 'fr_3',
    x: 790,
    title: 'Ofrenda Stage #3 · Karma & Anas',
    castTag: 'Karma & Anas',
    primaryActorId: 'karma',
    shirtCol: '#6D28D9',
    accentCol: '#C4B5FD',
    hat: 'beret',
    beats: [
      {
        speakerId: 'karma',
        speakerName: 'Karma',
        speakerRole: 'La touriste',
        accentColor: '#8B5CF6',
        chirpHz: 470,
        pitch: 1.24,
        text: 'Je vois des costumes colorés, des crânes décorés et de magnifiques fleurs de marigold partout !',
        translation:
          'I see colorful costumes, decorated skulls, and magnificent marigold flowers everywhere!',
      },
      {
        speakerId: 'anas',
        speakerName: 'Anas',
        speakerRole: 'L’habitant mexicain',
        accentColor: '#F59E0B',
        chirpHz: 270,
        pitch: 0.92,
        text: 'Oui ! Les familles préparent des autels avec des bougies, des fleurs et leurs plats préférés. C’est un hommage plein d’amour.',
        translation:
          'Yes! Families prepare altars with candles, flowers, and favorite foods. It is a tribute full of love.',
      },
    ],
    questionPrompt: 'En direct : Que voit-on dans les rues et sur les autels ?',
    options: [
      {
        text: 'Des costumes colorés, des crânes décorés, des fleurs de marigold, bougies et autels.',
        translation: 'Colorful costumes, decorated skulls, marigolds, candles & altars.',
        isCorrect: true,
      },
      {
        text: 'Seulement des voitures grises sous la pluie dans le silence.',
        translation: 'Only gray cars in rain and silence.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Magnifique ! Full French Reportage broadcast cleared!',
  },
];

const GERMAN_BOOTHS: CafeBooth[] = [
  {
    id: 'de_1',
    x: 240,
    title: 'Deutsches Café #1 · Alya & Ali',
    castTag: 'Alya & Ali',
    primaryActorId: 'alya',
    shirtCol: '#0891B2',
    accentCol: '#67E8F9',
    hat: 'none',
    beats: [
      {
        speakerId: 'alya',
        speakerName: 'Alya',
        speakerRole: 'Moderatorin',
        accentColor: '#0891B2',
        chirpHz: 380,
        pitch: 1.14,
        text: 'Hallo und willkommen! Heute sprechen wir über den „Día de los Muertos“ in Mexiko! Ali, was bedeutet dieses Fest?',
        translation:
          'Hello and welcome! Today we talk about Día de los Muertos in Mexico! Ali, what does this festival mean?',
      },
      {
        speakerId: 'ali',
        speakerName: 'Ali',
        speakerRole: 'Gast',
        accentColor: '#D97706',
        chirpHz: 315,
        pitch: 1.02,
        text: 'Der „Día de los Muertos“ bedeutet „Tag der Toten“. An diesen Tagen erinnern sich die Familien an ihre verstorbenen Angehörigen.',
        translation:
          '"Día de los Muertos" means "Day of the Dead." On these days families remember their deceased loved ones.',
      },
    ],
    questionPrompt: 'Live-Frage : Was bedeutet der „Día de los Muertos“ laut Ali?',
    options: [
      {
        text: '„Tag der Toten“ — Familien erinnern sich an ihre verstorbenen Angehörigen.',
        translation: '"Day of the Dead" — families remember deceased loved ones.',
        isCorrect: true,
      },
      {
        text: 'Das Fest findet nur im Januar auf verschneiten Bergen statt.',
        translation: 'It only takes place in January on snowy mountains.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Sehr gut! Ali clears Eclipse Jammer #1!',
  },
  {
    id: 'de_2',
    x: 520,
    title: 'Marigold Plaza #2 · Omar & Ali',
    castTag: 'Omar & Ali',
    primaryActorId: 'ali',
    shirtCol: '#EA580C',
    accentCol: '#FACC15',
    hat: 'cap',
    beats: [
      {
        speakerId: 'omar',
        speakerName: 'Omar',
        speakerRole: 'Reporter',
        accentColor: '#0D9488',
        chirpHz: 295,
        pitch: 0.98,
        text: 'Warum sind die orangen Ringelblumen, die Marigolds, so wichtig beim Fest?',
        translation: 'Why are the orange marigolds (Ringelblumen) so important at the festival?',
      },
      {
        speakerId: 'ali',
        speakerName: 'Ali',
        speakerRole: 'Gast',
        accentColor: '#D97706',
        chirpHz: 315,
        pitch: 1.02,
        text: 'Sie gelten als Symbol der Erinnerung und sollen den Verstorbenen den Weg zu ihren Familien zeigen.',
        translation:
          'They serve as a symbol of remembrance and guide the deceased spirits back to their families.',
      },
    ],
    questionPrompt: 'Live-Frage : Warum sind die orangen Ringelblumen so wichtig?',
    options: [
      {
        text: 'Symbol der Erinnerung — sie zeigen den Verstorbenen den Weg zu ihren Familien.',
        translation: 'Symbol of remembrance guiding spirits home to families.',
        isCorrect: true,
      },
      {
        text: 'Man versteckt sie im Keller vor dem Sonnenlicht.',
        translation: 'People hide them in basements away from sunlight.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Richtig! Marigold beam breaks the static!',
  },
  {
    id: 'de_3',
    x: 790,
    title: 'Pan de Muerto Tisch #3 · Omar & Adam',
    castTag: 'Omar & Adam',
    primaryActorId: 'adam',
    shirtCol: '#059669',
    accentCol: '#6EE7B7',
    hat: 'none',
    beats: [
      {
        speakerId: 'omar',
        speakerName: 'Omar',
        speakerRole: 'Reporter',
        accentColor: '#0D9488',
        chirpHz: 295,
        pitch: 0.98,
        text: 'Adam, hast du etwas Besonderes probiert?',
        translation: 'Adam, did you try something special?',
      },
      {
        speakerId: 'adam',
        speakerName: 'Adam',
        speakerRole: 'Feinschmecker',
        accentColor: '#059669',
        chirpHz: 255,
        pitch: 0.94,
        text: 'Ja, natürlich! Ich habe „Pan de Muerto“ probiert. Es ist ein traditionelles süßes Brot. Es schmeckt wirklich lecker!',
        translation:
          'Yes, of course! I tried "Pan de Muerto." It is a traditional sweet bread. It really tastes delicious!',
      },
    ],
    questionPrompt: 'Live-Frage : Welches traditionelle süße Brot probiert Adam?',
    options: [
      {
        text: '„Pan de Muerto“ — ein traditionelles süßes Brot. Es schmeckt wirklich lecker!',
        translation: '"Pan de Muerto" — traditional sweet bread!',
        isCorrect: true,
      },
      {
        text: 'Niemand isst Brot während des Festes.',
        translation: 'Nobody eats bread during the festival.',
        isCorrect: false,
      },
    ],
    winFeedback: 'Wunderbar! Das bunte Interview broadcast complete!',
  },
];

interface JammerDrone {
  id: string;
  baseX: number;
  range: number;
  speed: number;
  phase: number;
  stun: number;
}

const WORLD_W = 960;

function drawStreetCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  shirt: string,
  accent: string,
  hat: 'beret' | 'sombrero' | 'visor' | 'cap' | 'none',
  label: string,
  cleared: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(x, groundY);
  const bob = Math.sin(t * 3.5 + x) * 1.5;
  ctx.translate(0, bob);

  // Legs
  ctx.fillStyle = '#090612';
  ctx.fillRect(-6, -12, 5, 12);
  ctx.fillRect(1, -12, 5, 12);
  // Torso
  ctx.fillStyle = '#090612';
  ctx.fillRect(-10, -30, 20, 19);
  ctx.fillStyle = shirt;
  ctx.fillRect(-8, -28, 16, 15);
  ctx.fillStyle = accent;
  ctx.fillRect(-3, -27, 6, 12);
  // Head
  ctx.fillStyle = '#090612';
  ctx.fillRect(-9, -46, 18, 17);
  ctx.fillStyle = '#E6B89C';
  ctx.fillRect(-7, -44, 14, 13);
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(-8, -47, 16, 4);

  if (hat === 'beret') {
    ctx.fillStyle = accent;
    ctx.fillRect(-9, -50, 17, 4);
  } else if (hat === 'sombrero') {
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-13, -48, 26, 3);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-7, -53, 14, 5);
  } else if (hat === 'cap') {
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-8, -50, 18, 4);
  }

  // Eyes
  ctx.fillStyle = '#090612';
  ctx.fillRect(-4, -40, 3, 3);
  ctx.fillRect(2, -40, 3, 3);

  // Mic / Talk indicator
  if (!cleared) {
    const pulse = Math.sin(t * 6) * 2.5;
    ctx.fillStyle = '#090612';
    ctx.fillRect(-10, -64 + pulse, 20, 11);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-8, -62 + pulse, 16, 7);
    ctx.fillStyle = '#090612';
    ctx.fillRect(-5, -59 + pulse, 2, 2);
    ctx.fillRect(-1, -59 + pulse, 2, 2);
    ctx.fillRect(3, -59 + pulse, 2, 2);
  }

  // Nameplate
  ctx.fillStyle = '#090612';
  ctx.fillRect(-44, 8 - bob, 88, 16);
  ctx.fillStyle = cleared ? '#34D399' : '#FEF08A';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cleared ? `${label} ✓` : label, 0, 19 - bob);

  ctx.restore();
}

export const LanguageBroadcastGame: React.FC<LanguageBroadcastGameProps> = ({
  npc,
  scene,
  isRelicEarned,
  onClose,
  onCompleteDialogueQuest,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const booths = npc.id === 'french' ? FRENCH_BOOTHS : GERMAN_BOOTHS;

  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const [activeBoothId, setActiveBoothId] = useState<string | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [inQuestion, setInQuestion] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [nearbyBooth, setNearbyBooth] = useState<CafeBooth | null>(null);
  const [introOpen, setIntroOpen] = useState(true);
  const [hearts, setHearts] = useState(3);
  const [showScript, setShowScript] = useState(false);
  const [won, setWon] = useState(false);

  const playerRef = useRef({
    x: 86,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    moving: false,
    pulseTimer: 0,
    pulseCd: 0,
    invuln: 0,
  });

  const moveDirRef = useRef(0);
  const keysHeldRef = useRef({ left: false, right: false });
  const targetXRef = useRef<number | null>(null);
  const camXRef = useRef(0);
  const dronesRef = useRef<JammerDrone[]>([
    { id: 'd1', baseX: 380, range: 65, speed: 2.0, phase: 0, stun: 0 },
    { id: 'd2', baseX: 655, range: 70, speed: 2.3, phase: 1.5, stun: 0 },
  ]);

  const clearedRef = useRef(clearedIds);
  clearedRef.current = clearedIds;
  const activeBoothRef = useRef(activeBoothId);
  activeBoothRef.current = activeBoothId;
  const wonRef = useRef(won);
  wonRef.current = won;
  const introOpenRef = useRef(introOpen);
  introOpenRef.current = introOpen;
  const inQuestionRef = useRef(inQuestion);
  inQuestionRef.current = inQuestion;
  const nearbyBoothRef = useRef<CafeBooth | null>(nearbyBooth);
  nearbyBoothRef.current = nearbyBooth;
  const showScriptRef = useRef(showScript);
  showScriptRef.current = showScript;
  const openBoothRef = useRef<(b: CafeBooth) => void>(() => {});
  const advanceBeatRef = useRef<() => void>(() => {});
  const answerBoothRef = useRef<(idx: number) => void>(() => {});
  const lastPulseTapRef = useRef(0);

  const activeBooth = useMemo(
    () => booths.find((b) => b.id === activeBoothId) ?? null,
    [booths, activeBoothId]
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const leftPtrRef = useRef<number | null>(null);
  const rightPtrRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const clearInputs = useCallback(() => {
    moveDirRef.current = 0;
    leftPtrRef.current = null;
    rightPtrRef.current = null;
    keysHeldRef.current = { left: false, right: false };
    targetXRef.current = null;
  }, []);

  useEffect(() => {
    const introLine =
      npc.id === 'french'
        ? 'Don Cempa ! Les drones de l’Éclipse brouillent Café Français ! Retrouve Remas, Karma et Anas pour diffuser le reportage !'
        : 'Don Cempa! Eclipse-Drohnen stören unser Deutsches Café! Sprich mit Alya, Omar, Ali und Adam, um die Sendung zu retten!';
    audioEngine.speakDialogue(introLine, npc.chirpBaseHz, npc.voicePitch, 0.94, npc.speechLang);
    return () => {
      audioEngine.stopSpeech();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [npc.chirpBaseHz, npc.id, npc.speechLang, npc.voicePitch]);

  const openBooth = useCallback(
    (b: CafeBooth) => {
      audioEngine.playUiClick();
      targetXRef.current = null;
      moveDirRef.current = 0;
      leftPtrRef.current = null;
      rightPtrRef.current = null;
      setIntroOpen(false);
      setActiveBoothId(b.id);
      setBeatIndex(0);
      setInQuestion(false);
      setErrMsg(null);
      const first = b.beats[0];
      if (first) {
        audioEngine.speakDialogue(first.text, first.chirpHz, first.pitch, 0.92, npc.speechLang);
      }
    },
    [npc.speechLang]
  );
  openBoothRef.current = openBooth;

  const advanceBeat = useCallback(() => {
    if (!activeBooth) return;
    audioEngine.playUiClick();
    if (beatIndex + 1 < activeBooth.beats.length) {
      const nextIdx = beatIndex + 1;
      setBeatIndex(nextIdx);
      const beat = activeBooth.beats[nextIdx];
      if (beat) {
        audioEngine.speakDialogue(beat.text, beat.chirpHz, beat.pitch, 0.92, npc.speechLang);
      }
    } else {
      setInQuestion(true);
      audioEngine.speakDialogue(
        activeBooth.questionPrompt,
        npc.chirpBaseHz,
        npc.voicePitch,
        0.94,
        npc.speechLang
      );
    }
  }, [activeBooth, beatIndex, npc.chirpBaseHz, npc.speechLang, npc.voicePitch]);
  advanceBeatRef.current = advanceBeat;

  const triggerSignalPulse = useCallback(() => {
    const p = playerRef.current;
    if (activeBoothRef.current || wonRef.current) return;
    setIntroOpen(false);
    if (p.pulseCd <= 0) {
      p.pulseTimer = 0.28;
      p.pulseCd = 0.65;
      p.invuln = Math.max(p.invuln, 0.42);
      audioEngine.playUiClick();
    }
  }, []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      // Always track Left/Right held keys so movement resumes instantaneously when booth closes
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysHeldRef.current.left = true;
        targetXRef.current = null;
        if (!activeBoothRef.current) setIntroOpen(false);
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysHeldRef.current.right = true;
        targetXRef.current = null;
        if (!activeBoothRef.current) setIntroOpen(false);
      }

      if (e.code === 'Escape') {
        if (activeBoothRef.current) {
          e.preventDefault();
          setActiveBoothId(null);
          setInQuestion(false);
          return;
        }
        if (showScriptRef.current) {
          e.preventDefault();
          setShowScript(false);
          return;
        }
        if (introOpenRef.current) {
          e.preventDefault();
          setIntroOpen(false);
          return;
        }
      }

      if (activeBoothRef.current) {
        if (inQuestionRef.current) {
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
            answerBoothRef.current(digitMap[e.code]);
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
        triggerSignalPulse();
      }
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        if (introOpenRef.current) {
          e.preventDefault();
          setIntroOpen(false);
        } else if (nearbyBoothRef.current) {
          e.preventDefault();
          openBoothRef.current(nearbyBoothRef.current);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysHeldRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysHeldRef.current.right = false;
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (leftPtrRef.current !== null && e.pointerId === leftPtrRef.current) {
        leftPtrRef.current = null;
        moveDirRef.current = rightPtrRef.current !== null ? 1 : 0;
      }
      if (rightPtrRef.current !== null && e.pointerId === rightPtrRef.current) {
        rightPtrRef.current = null;
        moveDirRef.current = leftPtrRef.current !== null ? -1 : 0;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clearInputs);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clearInputs);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
    };
  }, [clearInputs, triggerSignalPulse]);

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
      if (!activeBoothRef.current && !wonRef.current) {
        p.pulseTimer = Math.max(0, p.pulseTimer - dt);
        p.pulseCd = Math.max(0, p.pulseCd - dt);
        p.invuln = Math.max(0, p.invuln - dt);

        let dir =
          moveDirRef.current + (keysHeldRef.current.right ? 1 : 0) - (keysHeldRef.current.left ? 1 : 0);
        if (dir === 0 && targetXRef.current !== null) {
          const dx = targetXRef.current - p.x;
          if (Math.abs(dx) > 10) dir = dx > 0 ? 1 : -1;
          else targetXRef.current = null;
        }

        if (dir !== 0) {
          p.facing = dir > 0 ? 1 : -1;
          p.moving = true;
          const spd = p.pulseTimer > 0 ? 340 : 195;
          p.x = Math.max(36, Math.min(WORLD_W - 44, p.x + Math.sign(dir) * spd * dt));
          p.walkPhase += dt * (p.pulseTimer > 0 ? 20 : 12);
        } else {
          p.moving = false;
        }

        // Jammer Drones: DASH/PULSE stuns drone; otherwise knocks player back
        for (const dr of dronesRef.current) {
          if (dr.stun > 0) {
            dr.stun = Math.max(0, dr.stun - dt);
            continue;
          }
          const dx = dr.baseX + Math.sin(t * dr.speed + dr.phase) * dr.range;
          if (Math.abs(p.x - dx) < 26) {
            if (p.pulseTimer > 0) {
              dr.stun = 5.5;
              audioEngine.playMarigoldPickup(5);
            } else if (p.invuln <= 0) {
              p.invuln = 1.3;
              p.x = Math.max(40, p.x - p.facing * 42);
              setHearts((prev) => (prev <= 1 ? 3 : prev - 1));
            }
          }
        }
      }

      if (now - lastUiSync > 100) {
        lastUiSync = now;
        const near =
          booths.find(
            (b) => !clearedRef.current.includes(b.id) && Math.abs(p.x - b.x) < 62
          ) ?? null;
        setNearbyBooth(near);
      }

      const scale = Math.max(0.85, Math.min(1.25, h / 260));
      const visW = w / scale;
      const targetCam = Math.max(0, Math.min(WORLD_W - visW, p.x - visW * 0.42));
      camXRef.current += (targetCam - camXRef.current) * Math.min(1, dt * 7);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Night Café Fiesta Backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, npc.id === 'french' ? '#160B36' : '#0B1B36');
      bg.addColorStop(1, '#291240');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-camXRef.current, 0);

      const groundY = (h / scale) * 0.78;

      // Sky landmarks: Eiffel Silhouette (French) OR Bavarian/Fiesta Archway (German)
      if (npc.id === 'french') {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
        ctx.beginPath();
        ctx.moveTo(140, groundY);
        ctx.lineTo(165, groundY - 145);
        ctx.lineTo(175, groundY - 145);
        ctx.lineTo(200, groundY);
        ctx.closePath();
        ctx.fill();
      } else {
        // Giant Ringelblumen & Pan de Muerto Café Pergola
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.fillRect(465, groundY - 120, 110, 120);
      }

      // Papel Picado Bunting
      for (let i = 0; i < 24; i++) {
        const bx = i * 42;
        ctx.fillStyle = ['#F59E0B', '#F43F5E', '#8B5CF6', '#06B6D4'][i % 4];
        ctx.fillRect(bx + 4, 14 + (i % 2) * 4, 24, 14);
      }

      // Cobblestone Café Promenade
      ctx.fillStyle = '#1E1433';
      ctx.fillRect(0, groundY, WORLD_W, h / scale - groundY + 20);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, groundY, WORLD_W, 3);

      // Broadcast Tower at Far Right
      const signalPct = Math.round((clearedRef.current.length / booths.length) * 100);
      ctx.fillStyle = '#334155';
      ctx.fillRect(885, groundY - 135, 12, 135);
      ctx.fillStyle = signalPct >= 100 ? '#10B981' : '#F59E0B';
      ctx.beginPath();
      ctx.arc(891, groundY - 140, 8 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Café Tables & Animated Pixel Cast Booths
      for (const b of booths) {
        const cleared = clearedRef.current.includes(b.id);
        // Café Table prop
        ctx.fillStyle = '#78350F';
        ctx.fillRect(b.x + 18, groundY - 18, 28, 18);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(b.x + 25, groundY - 24, 14, 6); // Pan de Muerto / candle tray

        drawStreetCharacter(
          ctx,
          b.x,
          groundY,
          b.shirtCol,
          b.accentCol,
          b.hat,
          b.castTag,
          cleared,
          t
        );
      }

      // Eclipse Jammer Drones
      for (const dr of dronesRef.current) {
        if (dr.stun > 0) continue;
        const dx = dr.baseX + Math.sin(t * dr.speed + dr.phase) * dr.range;
        const dy = groundY - 34 + Math.sin(t * 5 + dr.phase) * 7;
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(dx - 13, dy - 11, 26, 20);
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx - 13, dy - 11, 26, 20);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(dx - 6, dy - 4, 4, 4);
        ctx.fillRect(dx + 2, dy - 4, 4, 4);
      }

      // Don Cempa Player
      const blink = p.invuln > 0 && p.pulseTimer <= 0 && Math.floor(t * 16) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(p.x, groundY);
        ctx.scale(p.facing, 1);
        const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.5 : 0;
        if (p.pulseTimer > 0) {
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -24, 34, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#090612';
        ctx.fillRect(-6, -13, 5, 13);
        ctx.fillRect(1, -13, 5, 13);
        ctx.fillRect(-10, -32 - bob, 20, 20);
        ctx.fillStyle = '#1E1433';
        ctx.fillRect(-8, -30 - bob, 16, 16);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-2, -29 - bob, 4, 14);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-9, -47 - bob, 18, 16);
        ctx.fillStyle = '#FAF5EE';
        ctx.fillRect(-7, -45 - bob, 14, 12);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-8, -49 - bob, 16, 4);
        ctx.fillStyle = '#090612';
        ctx.fillRect(-4, -41 - bob, 3, 3);
        ctx.fillRect(2, -41 - bob, 3, 3);
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [booths, npc.id]);

  const handleCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBooth || won) return;
    setIntroOpen(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.max(0.85, Math.min(1.25, rect.height / 260));
    const wx = camXRef.current + (e.clientX - rect.left) / scale;

    if (e.type === 'pointerdown') {
      const tappedBooth = booths.find(
        (b) => !clearedRef.current.includes(b.id) && Math.abs(wx - b.x) < 44
      );
      if (tappedBooth && Math.abs(playerRef.current.x - tappedBooth.x) < 88) {
        openBooth(tappedBooth);
        return;
      }
    }

    targetXRef.current = Math.max(36, Math.min(WORLD_W - 44, wx));
  };

  const handleAnswerBooth = (opt: { text: string; isCorrect: boolean }) => {
    if (!activeBooth) return;
    audioEngine.playUiClick();
    if (opt.isCorrect) {
      audioEngine.speakDialogue(opt.text, npc.chirpBaseHz, npc.voicePitch, 0.94, npc.speechLang);
      audioEngine.playMarigoldPickup(clearedIds.length + 2);
      const nextCleared = clearedIds.includes(activeBooth.id)
        ? clearedIds
        : [...clearedIds, activeBooth.id];
      setClearedIds(nextCleared);
      setActiveBoothId(null);
      setInQuestion(false);
      setErrMsg(null);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToastMsg(`${activeBooth.title} unjammed! (${nextCleared.length}/${booths.length})`);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMsg(null);
        toastTimerRef.current = null;
      }, 2600);
      if (nextCleared.length >= booths.length) {
        setWon(true);
        audioEngine.playRelicUnlock();
      }
    } else {
      setErrMsg('Not quite! Recall what the café reporters just said above!');
    }
  };
  answerBoothRef.current = (idx: number) => {
    const opt = activeBooth?.options[idx];
    if (opt) handleAnswerBooth(opt);
  };

  const handleReset = () => {
    audioEngine.playUiClick();
    clearInputs();
    playerRef.current = {
      x: 86,
      facing: 1,
      walkPhase: 0,
      moving: false,
      pulseTimer: 0,
      pulseCd: 0,
      invuln: 0,
    };
    dronesRef.current = [
      { id: 'd1', baseX: 380, range: 65, speed: 2.0, phase: 0, stun: 0 },
      { id: 'd2', baseX: 655, range: 70, speed: 2.3, phase: 1.5, stun: 0 },
    ];
    setClearedIds([]);
    setActiveBoothId(null);
    setInQuestion(false);
    setIntroOpen(true);
    setErrMsg(null);
    setHearts(3);
    setWon(false);
  };

  const currentBeat = activeBooth && !inQuestion ? activeBooth.beats[beatIndex] : null;
  const signalStrength = Math.round((clearedIds.length / booths.length) * 100);

  return (
    <div className="fixed inset-0 z-30 bg-[#070414]/95 flex flex-col w-full h-[100dvh] overflow-hidden select-none">
      {/* TOP BAR */}
      <div className="shrink-0 bg-[#100824] border-b-[3px] border-[#090612] px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-crest text-xs sm:text-base font-bold text-[#FAF5EE] truncate">
              {npc.id === 'french' ? 'Café Français · Broadcast Quest' : 'Deutsches Café · Broadcast Quest'}
            </h2>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono-num text-amber-200/85">
              <span>Booths {clearedIds.length}/{booths.length}</span>
              <span>·</span>
              <span>Signal {signalStrength}%</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 px-1.5 py-1 bg-[#1B1136] border border-[#090612]">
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
              setShowScript((v) => !v);
            }}
            className="coco-btn min-h-[38px] px-2.5 py-1 rounded-none text-[11px] font-bold text-teal-200 flex items-center gap-1 cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full Script</span>
          </button>

          <button
            type="button"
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

      {/* GAME CANVAS */}
      <div className="relative flex-1 min-h-0 bg-[#08041A] overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          onPointerMove={(e) => {
            if (e.buttons > 0) handleCanvasTap(e);
          }}
          className="w-full h-full block touch-none cursor-pointer"
        />

        {toastMsg && !activeBooth && !won && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="coco-panel px-3 py-1.5 bg-emerald-950/95 border-emerald-400 text-emerald-100 text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{toastMsg}</span>
            </div>
          </div>
        )}

        {/* OPENING LORE HOOK */}
        {introOpen && !activeBooth && !won && (
          <div className="pointer-events-none absolute top-2 inset-x-2 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <DialogueTextbox
                characterId={npc.id === 'french' ? 'remas' : 'alya'}
                speakerName={npc.id === 'french' ? 'Remas · Café Français' : 'Alya · Deutsches Café'}
                speakerRole="Live Broadcast"
                text={
                  npc.id === 'french'
                    ? 'Don Cempa ! Les drones de l’Éclipse bloquent notre signal ! Parle avec nous aux 3 tables et appuie sur PULSE pour dissiper les drones !'
                    : 'Don Cempa! Eclipse-Drohnen blockieren unser Signal! Sprich mit Alya, Omar, Ali und Adam an allen 3 Tischen — nutze PULSE gegen Drohnen!'
                }
                accentColor={npc.accentColor}
                charDelayMs={18}
                voiceHz={npc.chirpBaseHz}
                onAdvance={() => setIntroOpen(false)}
                topRightActions={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIntroOpen(false);
                    }}
                    className="coco-btn p-1 rounded-none text-amber-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              />
            </div>
          </div>
        )}

        {/* FULL SCRIPT DRAWER */}
        {showScript && (
          <div className="absolute inset-2 sm:inset-auto sm:top-3 sm:right-3 sm:w-[440px] sm:max-h-[85%] coco-panel coco-ornate p-3.5 overflow-y-auto studio-scroll z-20 space-y-2.5">
            <div className="flex items-center justify-between border-b border-amber-300/30 pb-2">
              <span className="font-crest text-sm font-bold text-amber-300">{scene.title}</span>
              <button
                type="button"
                onClick={() => setShowScript(false)}
                className="coco-btn p-1 text-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {npc.id === 'german' && (
              <img
                src="/assets/aistudio/D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png"
                alt="Das bunte Interview script visual"
                className="w-full h-auto border-2 border-[#090612]"
              />
            )}
            {scene.lines.map((ln, idx) => (
              <div key={idx} className="p-2 bg-[#120B24] border border-[#090612] text-xs space-y-0.5">
                <div className="font-bold text-amber-300">{ln.speakerLabel}</div>
                <p className="text-[#FAF5EE]">{ln.text}</p>
                {ln.translation && <p className="text-[11px] italic text-amber-100/70">{ln.translation}</p>}
              </div>
            ))}
          </div>
        )}

        {/* VOICED BOOTH DIALOGUE */}
        {activeBooth && currentBeat && !inQuestion && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <DialogueTextbox
                characterId={currentBeat.speakerId}
                speakerName={currentBeat.speakerName}
                speakerRole={`${activeBooth.title} · ${currentBeat.speakerRole}`}
                text={currentBeat.text}
                translation={currentBeat.translation}
                accentColor={currentBeat.accentColor}
                badgeText={`${beatIndex + 1}/${activeBooth.beats.length}`}
                charDelayMs={20}
                voiceHz={currentBeat.chirpHz}
                onAdvance={advanceBeat}
                onReplayVoice={() =>
                  audioEngine.speakDialogue(
                    currentBeat.text,
                    currentBeat.chirpHz,
                    currentBeat.pitch,
                    0.92,
                    npc.speechLang
                  )
                }
                topRightActions={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveBoothId(null);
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

        {/* ON-AIR RESPONSE CHALLENGE */}
        {activeBooth && inQuestion && (
          <div className="absolute inset-0 bg-[#090612]/80 flex items-center justify-center p-3 z-20">
            <div className="coco-panel coco-ornate max-w-lg w-full p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-pixel text-amber-300">
                <span>{activeBooth.title}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBoothId(null);
                    setInQuestion(false);
                  }}
                  className="coco-btn p-1 text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#FAF5EE]">{activeBooth.questionPrompt}</p>
              <div className="space-y-2">
                {activeBooth.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleAnswerBooth(opt);
                    }}
                    className="coco-btn w-full min-h-[46px] text-left px-3 py-2 text-xs font-semibold hover:border-amber-300 cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <div>{opt.text}</div>
                      <div className="text-[10px] italic text-amber-100/65 mt-0.5">{opt.translation}</div>
                    </div>
                    <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold shrink-0">
                      {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
              {errMsg && (
                <div className="px-2.5 py-1.5 bg-rose-950 border border-[#090612] text-xs text-rose-200 font-semibold">
                  {errMsg}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VICTORY OVERLAY */}
        {(won || (isRelicEarned && clearedIds.length >= booths.length)) && (
          <div className="absolute inset-0 bg-[#090612]/80 flex items-center justify-center p-4 z-30">
            <div className="coco-panel coco-ornate max-w-md w-full p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="font-crest text-xl font-bold text-amber-300">
                Broadcast Unjammed!
              </h3>
              <p className="text-xs sm:text-sm text-[#FAF5EE]/90">
                {npc.id === 'french'
                  ? 'Remas, Karma & Anas transmitted Le Jour des Morts loud and clear across Mexico!'
                  : 'Alya, Omar, Ali & Adam saved Das bunte Interview broadcast!'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!isRelicEarned && (
                  <button
                    type="button"
                    onClick={() => onCompleteDialogueQuest(npc.id)}
                    className="coco-cta flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Claim Language Seal
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="coco-btn flex-1 min-h-[44px] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Replay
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

      {/* ERGONOMIC MOBILE STREET CONTROLS */}
      <div className="shrink-0 bg-[#120A24] border-t-[3px] border-[#090612] px-3 py-2 flex items-center justify-between gap-2 touch-none">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              setIntroOpen(false);
              targetXRef.current = null;
              leftPtrRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              moveDirRef.current = -1;
            }}
            onPointerUp={(e) => {
              if (leftPtrRef.current === null || e.pointerId === leftPtrRef.current) {
                leftPtrRef.current = null;
                moveDirRef.current = rightPtrRef.current !== null ? 1 : 0;
              }
            }}
            onPointerCancel={(e) => {
              if (leftPtrRef.current === null || e.pointerId === leftPtrRef.current) {
                leftPtrRef.current = null;
                moveDirRef.current = rightPtrRef.current !== null ? 1 : 0;
              }
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === leftPtrRef.current) {
                leftPtrRef.current = null;
                moveDirRef.current = rightPtrRef.current !== null ? 1 : 0;
              }
            }}
            onLostPointerCapture={() => {
              leftPtrRef.current = null;
              moveDirRef.current = rightPtrRef.current !== null ? 1 : 0;
            }}
            className="coco-btn w-14 h-12 flex items-center justify-center rounded-none active:bg-amber-400 active:text-[#090612] cursor-pointer"
            aria-label="Walk Left"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              e.currentTarget.blur();
              setIntroOpen(false);
              targetXRef.current = null;
              rightPtrRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              moveDirRef.current = 1;
            }}
            onPointerUp={(e) => {
              if (rightPtrRef.current === null || e.pointerId === rightPtrRef.current) {
                rightPtrRef.current = null;
                moveDirRef.current = leftPtrRef.current !== null ? -1 : 0;
              }
            }}
            onPointerCancel={(e) => {
              if (rightPtrRef.current === null || e.pointerId === rightPtrRef.current) {
                rightPtrRef.current = null;
                moveDirRef.current = leftPtrRef.current !== null ? -1 : 0;
              }
            }}
            onPointerLeave={(e) => {
              if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === rightPtrRef.current) {
                rightPtrRef.current = null;
                moveDirRef.current = leftPtrRef.current !== null ? -1 : 0;
              }
            }}
            onLostPointerCapture={() => {
              rightPtrRef.current = null;
              moveDirRef.current = leftPtrRef.current !== null ? -1 : 0;
            }}
            className="coco-btn w-14 h-12 flex items-center justify-center rounded-none active:bg-amber-400 active:text-[#090612] cursor-pointer"
            aria-label="Walk Right"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {nearbyBooth && !activeBooth ? (
          <button
            type="button"
            onPointerDown={(e) => e.currentTarget.blur()}
            onClick={(e) => {
              e.currentTarget.blur();
              openBooth(nearbyBooth);
            }}
            className="coco-cta min-h-[48px] px-3 sm:px-5 py-2 flex items-center gap-1.5 text-xs font-bold animate-pulse cursor-pointer"
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Interview · {nearbyBooth.castTag}</span>
            <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
              E
            </span>
          </button>
        ) : (
          <span className="text-[11px] font-mono-num text-amber-200/85 text-center truncate px-1">
            <span className="sm:hidden">Walk to café tables · Tap PULSE near drones!</span>
            <span className="hidden sm:inline">A/D Move · Space Pulse · E Interview · Click-to-Walk</span>
          </span>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            e.currentTarget.blur();
            const now = performance.now();
            if (now - lastPulseTapRef.current < 130) return;
            lastPulseTapRef.current = now;
            triggerSignalPulse();
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            const now = performance.now();
            if (now - lastPulseTapRef.current < 130) return;
            lastPulseTapRef.current = now;
            triggerSignalPulse();
          }}
          className="coco-cta w-14 h-12 flex flex-col items-center justify-center rounded-none text-[#120B24] font-pixel text-[8px] cursor-pointer active:scale-95"
        >
          <Wind className="w-4 h-4 mb-0.5" />
          <span>PULSE</span>
        </button>
      </div>
    </div>
  );
};
