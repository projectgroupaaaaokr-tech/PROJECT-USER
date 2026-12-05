import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Building2,
  CheckCircle2,
  Globe2,
  Pause,
  PlaneTakeoff,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { SOCIAL_STUDIES_EXHIBIT } from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';
import { createSafeWebGLRenderer } from '../utils/webglSafe';
import { createEarthGlobeTexture } from '../engine/textures';
import { DialogueCastMember, DialogueScene, NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';
import { MobileArrowPad } from './MobileControls';

interface SocialStudiesGlobeAnimationProps {
  npc: NpcProfile;
  scene: DialogueScene;
  isRelicEarned: boolean;
  onClose: () => void;
  onOpenStudio: (id: SubjectId) => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
}

type StageMode = 'airport' | 'tour' | 'fly_out';
type AirportFloor = 1 | 2;

interface AirportDialogueBubble {
  characterId: string;
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  text: string;
  translation?: string;
  actionLabel?: string;
  onConfirmAction?: () => void;
}


const MEXICO_LON = -102;
const MEXICO_LAT = 23;
const GLOBE_RADIUS = 1.65;

const SPIN_END_SEC = 2.45;
const STOP_END_SEC = 3.95;
const ZOOM_END_SEC = 5.55;

// 2D Airport World Constants
const AIRPORT_WORLD_W = 1240;
const ANAS_X = 450;
const ELEVATOR_X = 765;
const GATE_X = 1075;
const BROCHURE_X = 185;
const KIOSK_TRADITIONS_X = 365;
const KIOSK_TIMELINE_X = 555;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function drawDonCempa2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: number,
  walkPhase: number,
  moving: boolean,
  speaking: boolean,
  holdingBrochure: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale * facing, scale);

  const qt = Math.floor(t * 8) / 8;
  const qw = Math.floor(walkPhase * 2) / 2;
  const stride = moving ? Math.round(Math.sin(qw) * 7) : 0;
  const bob = Math.round(
    moving
      ? Math.abs(Math.sin(qw)) * 4
      : speaking
        ? Math.abs(Math.sin(qt * 7)) * 3
        : Math.sin(qt * 2.4) * 2
  );
  ctx.translate(0, -bob);

  const ink = '#090612';

  // Pixel ground shadow
  ctx.fillStyle = 'rgba(9,6,18,0.42)';
  ctx.fillRect(-20, 58, 40, 8);

  // Pixel legs + gold boots
  ctx.fillStyle = ink;
  ctx.fillRect(-13 - stride * 0.5, 29, 13, 33);
  ctx.fillRect(1 + stride * 0.5, 29, 13, 33);
  ctx.fillStyle = '#181822';
  ctx.fillRect(-11 - stride * 0.5, 31, 9, 22);
  ctx.fillRect(3 + stride * 0.5, 31, 9, 22);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-11 - stride * 0.5, 53, 11, 6);
  ctx.fillRect(3 + stride * 0.5, 53, 11, 6);

  // Back arm (stepped)
  const backArmY = 2 + Math.round(-stride * 0.4);
  ctx.fillStyle = ink;
  ctx.fillRect(-21, backArmY, 11, 25);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-19, backArmY + 2, 7, 21);

  // Charro torso (stepped outline)
  ctx.fillStyle = ink;
  ctx.fillRect(-18, -7, 36, 41);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(-16, -5, 32, 37);

  // Gold charro sash & ribs
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-4, -5, 8, 35);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-12, 24, 24, 5);

  // Front arm + optional Mexico Brochure
  const frontArmY = holdingBrochure
    ? -4
    : speaking
      ? Math.round(Math.sin(qt * 8) * 5) - 3
      : 2 + Math.round(stride * 0.4);
  ctx.fillStyle = ink;
  ctx.fillRect(10, frontArmY, 11, 25);
  ctx.fillStyle = '#1E1433';
  ctx.fillRect(12, frontArmY + 2, 7, 21);
  if (holdingBrochure) {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(11, frontArmY + 17, 16, 20);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(13, frontArmY + 19, 12, 16);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(15, frontArmY + 22, 8, 4);
  }

  // Pixel Skull Head (CryptoPunks proportions)
  ctx.fillStyle = ink;
  ctx.fillRect(-17, -42, 34, 34);
  ctx.fillRect(-19, -39, 38, 26);
  ctx.fillStyle = '#FAF5EE';
  ctx.fillRect(-15, -40, 30, 30);
  ctx.fillRect(-17, -37, 34, 22);

  // Friendly calavera marigold brows, bright sclera eyes, pink cheeks & warm smile
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(-10, -34, 8, 2);
  ctx.fillRect(2, -34, 8, 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-10, -31, 8, 7);
  ctx.fillRect(2, -31, 8, 7);
  ctx.fillStyle = ink;
  ctx.fillRect(-8, -30, 5, 6);
  ctx.fillRect(3, -30, 5, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-8, -30, 2, 2);
  ctx.fillRect(3, -30, 2, 2);

  // Warm rosy cheeks, tiny nose & upturned smile
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(-13, -22, 4, 2);
  ctx.fillRect(9, -22, 4, 2);
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(-2, -23, 4, 2);
  ctx.fillStyle = ink;
  ctx.fillRect(-6, -18, 12, 2);
  ctx.fillRect(-8, -20, 2, 2);
  ctx.fillRect(6, -20, 2, 2);

  // Marigold pixel flower crown
  for (let m = -2; m <= 2; m++) {
    ctx.fillStyle = ink;
    ctx.fillRect(m * 7 - 5, -48 + Math.abs(m) * 2, 10, 9);
    ctx.fillStyle = m % 2 === 0 ? '#F59E0B' : '#FB923C';
    ctx.fillRect(m * 7 - 3, -46 + Math.abs(m) * 2, 6, 5);
  }

  ctx.restore();

  // Unflipped pixel nameplate
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - bob));
  ctx.fillStyle = '#090612';
  ctx.fillRect(-42, 64, 84, 20);
  ctx.fillStyle = '#181822';
  ctx.fillRect(-40, 66, 80, 16);
  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 11px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Don Cempa', 0, 78);
  ctx.restore();
}

function drawAnas2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  speaking: boolean,
  cheering: boolean,
  t: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  const qt = Math.floor(t * 8) / 8;
  const bob = Math.round(speaking || cheering ? Math.abs(Math.sin(qt * 7)) * 4 : Math.sin(qt * 2.1) * 2);
  ctx.translate(0, -bob);
  const ink = '#090612';

  ctx.fillStyle = 'rgba(9,6,18,0.4)';
  ctx.fillRect(-20, 58, 40, 8);

  // Pixel legs
  ctx.fillStyle = ink;
  ctx.fillRect(-15, 29, 13, 33);
  ctx.fillRect(2, 29, 13, 33);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-13, 31, 9, 28);
  ctx.fillRect(4, 31, 9, 28);

  // Torso
  ctx.fillStyle = ink;
  ctx.fillRect(-19, -7, 38, 41);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(-17, -5, 34, 37);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-3, -4, 6, 35);

  // Arms
  const lift = cheering ? -14 : speaking ? Math.round(Math.sin(qt * 8) * 6) - 6 : 0;
  ctx.fillStyle = ink;
  ctx.fillRect(17, -2 + lift, 11, 24);
  ctx.fillRect(-28, -2 - Math.round(lift * 0.4), 11, 24);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(19, lift, 7, 20);
  ctx.fillRect(-26, -Math.round(lift * 0.4), 7, 20);

  // Head
  ctx.fillStyle = ink;
  ctx.fillRect(-17, -42, 34, 34);
  ctx.fillRect(-19, -39, 38, 26);
  ctx.fillStyle = '#D69F7E';
  ctx.fillRect(-15, -40, 30, 30);
  ctx.fillRect(-17, -37, 34, 22);

  // Hair & Friendly Pixel Eyes
  ctx.fillStyle = '#1A110E';
  ctx.fillRect(-15, -40, 30, 7);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-10, -29, 7, 6);
  ctx.fillRect(3, -29, 7, 6);
  ctx.fillStyle = ink;
  ctx.fillRect(-8, -28, 4, 5);
  ctx.fillRect(4, -28, 4, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-8, -28, 2, 2);
  ctx.fillRect(4, -28, 2, 2);
  ctx.fillStyle = '#F4A28C';
  ctx.fillRect(-13, -21, 4, 2);
  ctx.fillRect(9, -21, 4, 2);
  ctx.fillStyle = ink;
  ctx.fillRect(-5, -18, 10, 2);
  ctx.fillRect(-7, -20, 2, 2);
  ctx.fillRect(5, -20, 2, 2);

  // Pixel Sombrero
  ctx.fillStyle = ink;
  ctx.fillRect(-12, -55, 24, 15);
  ctx.fillRect(-26, -42, 52, 9);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-10, -53, 20, 11);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-10, -45, 20, 3);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(-24, -40, 48, 5);

  ctx.fillStyle = '#090612';
  ctx.fillRect(-34, 64, 68, 20);
  ctx.fillStyle = '#181822';
  ctx.fillRect(-32, 66, 64, 16);
  ctx.fillStyle = '#93C5FD';
  ctx.font = 'bold 11px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Anas', 0, 78);

  ctx.restore();
}

function drawFestivalVillager2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  variant: number,
  t: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  const qt = Math.floor(t * 8) / 8;
  const stride = Math.round(Math.sin(qt * 8 + variant * 1.9) * 5);
  const bob = Math.round(Math.abs(Math.sin(qt * 8 + variant * 1.9)) * 3);
  ctx.translate(0, -bob);
  const ink = '#090612';

  const palettes = [
    { poncho: '#EC4899', stripe: '#FDE047', skin: '#E2B293', hair: '#1E1B4B', hat: '#F59E0B' },
    { poncho: '#14B8A6', stripe: '#FB7185', skin: '#D69F7E', hair: '#292524', hat: '#FBBF24' },
    { poncho: '#8B5CF6', stripe: '#34D399', skin: '#F1C7A8', hair: '#451A03', hat: '#EA580C' },
  ];
  const p = palettes[variant % palettes.length];

  ctx.fillStyle = 'rgba(9,6,18,0.35)';
  ctx.fillRect(-18, 58 + bob, 36, 7);

  // Legs
  ctx.fillStyle = ink;
  ctx.fillRect(-13 - stride * 0.4, 29, 11, 31);
  ctx.fillRect(2 + stride * 0.4, 29, 11, 31);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-11 - stride * 0.4, 31, 7, 25);
  ctx.fillRect(4 + stride * 0.4, 31, 7, 25);

  // Festive Serape Poncho
  ctx.fillStyle = ink;
  ctx.fillRect(-19, -6, 38, 38);
  ctx.fillStyle = p.poncho;
  ctx.fillRect(-17, -4, 34, 34);
  ctx.fillStyle = p.stripe;
  ctx.fillRect(-17, 16, 34, 6);

  // Head
  ctx.fillStyle = ink;
  ctx.fillRect(-15, -39, 30, 31);
  ctx.fillStyle = p.skin;
  ctx.fillRect(-13, -37, 26, 27);
  ctx.fillStyle = p.hair;
  ctx.fillRect(-13, -37, 26, 6);

  // Friendly pixel eyes & smile
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(-9, -27, 6, 5);
  ctx.fillRect(3, -27, 6, 5);
  ctx.fillStyle = ink;
  ctx.fillRect(-7, -26, 4, 4);
  ctx.fillRect(4, -26, 4, 4);
  ctx.fillRect(-4, -18, 8, 2);

  // Straw festival hat
  ctx.fillStyle = ink;
  ctx.fillRect(-21, -41, 42, 7);
  ctx.fillRect(-11, -50, 22, 10);
  ctx.fillStyle = p.hat;
  ctx.fillRect(-19, -39, 38, 4);
  ctx.fillRect(-9, -48, 18, 7);

  ctx.restore();
}

export const SocialStudiesGlobeAnimation: React.FC<SocialStudiesGlobeAnimationProps> = ({
  npc,
  scene,
  isRelicEarned,
  onClose,
  onOpenStudio: _onOpenStudio,
  onCompleteDialogueQuest,
}) => {
  const lines = scene.lines;
  const cast = scene.cast;

  // Master Stage Mode: 'airport' (Interactive 2D Game) -> 'tour' (3D Globe + Mexico Tour) -> 'fly_out' (Boarding & Takeoff Finale)
  const [stageMode, setStageMode] = useState<StageMode>('airport');

  // Airport 2D Exploration Quest State
  const [floor, setFloor] = useState<AirportFloor>(1);
  const [talkedToAnas, setTalkedToAnas] = useState(false);
  const [hasBrochure, setHasBrochure] = useState(false);
  const [tourCompleted, setTourCompleted] = useState(isRelicEarned);
  const [flightNotificationVisible, setFlightNotificationVisible] = useState(false);
  const [airportBubble, setAirportBubble] = useState<AirportDialogueBubble | null>({
    characterId: 'anas',
    speakerName: 'Anas · Terminal Gatekeeper',
    speakerRole: 'Terminal Astral · Concourse 1F',
    accentColor: '#3B82F6',
    text: 'Midnight Express MX-1102 stands grounded under El Rey’s obsidian shadow. Our Sealed Heritage Brochure vanished somewhere in the Upper Sky Lounge—seek me at my gate desk once you enter the hall.',
    translation: 'Terminal Astral · Concourse 1F',
  });
  const [nearTarget, setNearTarget] = useState<
    'anas' | 'elevator' | 'brochure' | 'kiosk_traditions' | 'kiosk_timeline' | 'gate' | null
  >(null);

  // Tour State (Globe + 5 Cultural Acts)
  const [lineIndex, setLineIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [sceneFinished, setSceneFinished] = useState(false);
  const [globeReplayKey, setGlobeReplayKey] = useState(0);
  const [globePhaseTag, setGlobePhaseTag] = useState<'spinning' | 'locked' | 'zooming'>('spinning');

  // Fly-Out Interactive Flight MX-1102 State
  const [flyOutFinished, setFlyOutFinished] = useState(false);
  const [flyOutReplayKey, setFlyOutReplayKey] = useState(0);
  const [flyRingsCollected, setFlyRingsCollected] = useState(0);
  const flyPlaneYNormRef = useRef(0.5);
  const flySteerDirRef = useRef(0);
  const flySteerPtrRef = useRef<number | null>(null);

  const currentLine = lines[Math.min(lineIndex, Math.max(0, lines.length - 1))];
  const activeAct = currentLine?.actIndex ?? 0;

  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const airportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flyOutCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mutable Refs for Smooth 60fps Canvas Loop
  const playerXRef = useRef(185);
  const playerDepthRef = useRef(14);
  const playerFacingRef = useRef(1);
  const walkPhaseRef = useRef(0);
  const camXRef = useRef(0);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const touchDirXRef = useRef(0);
  const touchDirYRef = useRef(0);
  const walkTargetRef = useRef<{ x: number; depth: number } | null>(null);
  const canvasMetricsRef = useRef<{ scaleUnit: number; groundY: number }>({
    scaleUnit: 1,
    groundY: 250,
  });
  const elevatorAnimRef = useRef<{
    active: boolean;
    elapsed: number;
    fromFloor: AirportFloor;
    toFloor: AirportFloor;
    swapped: boolean;
  }>({ active: false, elapsed: 0, fromFloor: 1, toFloor: 2, swapped: false });

  const floorRef = useRef(floor);
  floorRef.current = floor;
  const talkedToAnasRef = useRef(talkedToAnas);
  talkedToAnasRef.current = talkedToAnas;
  const hasBrochureRef = useRef(hasBrochure);
  hasBrochureRef.current = hasBrochure;
  const tourCompletedRef = useRef(tourCompleted);
  tourCompletedRef.current = tourCompleted;
  const nearTargetRef = useRef(nearTarget);
  nearTargetRef.current = nearTarget;
  const airportBubbleRef = useRef(airportBubble);
  airportBubbleRef.current = airportBubble;

  const lineIndexRef = useRef(lineIndex);
  lineIndexRef.current = lineIndex;
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  const activeActRef = useRef(activeAct);
  activeActRef.current = activeAct;

  const activeMember: DialogueCastMember | undefined = useMemo(() => {
    if (!currentLine) return cast[0];
    return cast.find((c) => c.id === currentLine.speakerId) ?? cast[0];
  }, [cast, currentLine]);

  const startBriefingTour = useCallback(() => {
    audioEngine.playMarigoldPickup(4);
    setAirportBubble(null);
    setSceneFinished(false);
    setLineIndex(0);
    setAutoPlay(true);
    setGlobeReplayKey((k) => k + 1);
    setStageMode('tour');
  }, []);

  const triggerAirportElevator = useCallback(() => {
    if (elevatorAnimRef.current.active) return;
    const fromF = floorRef.current;
    const toF: AirportFloor = fromF === 1 ? 2 : 1;
    audioEngine.playUiClick();
    setAirportBubble(null);
    elevatorAnimRef.current = {
      active: true,
      elapsed: 0,
      fromFloor: fromF,
      toFloor: toF,
      swapped: false,
    };
  }, []);

  const collectBrochureItem = useCallback(() => {
    if (hasBrochureRef.current) return;
    setHasBrochure(true);
    audioEngine.playMarigoldPickup(5);
    setAirportBubble({
      characterId: 'player',
      speakerName: 'Don Cempa',
      speakerRole: 'Relic Archive Recovered',
      accentColor: '#F59E0B',
      text: 'The Sealed Heritage Brochure! Its pages still shimmer with ancient ink—Anas waits downstairs at the concourse desk.',
      translation: 'Sealed Brochure Recovered ✓',
    });
  }, []);

  const handleAirportInteract = useCallback(() => {
    if (elevatorAnimRef.current.active) return;

    // If a custom confirmation bubble is open, confirm or close it
    if (airportBubbleRef.current) {
      if (airportBubbleRef.current.onConfirmAction) {
        airportBubbleRef.current.onConfirmAction();
        return;
      }
      audioEngine.playUiClick();
      setAirportBubble(null);
      return;
    }

    const target = nearTargetRef.current;
    if (!target) return;

    if (target === 'anas') {
      audioEngine.playUiClick();
      if (tourCompletedRef.current) {
        setAirportBubble({
          characterId: 'anas',
          speakerName: 'Anas · Terminal Gatekeeper',
          speakerRole: 'Flight MX-1102 Cleared',
          accentColor: '#10B981',
          text: 'The beacons along Runway A1 shine bright, Don Cempa! Flight MX-1102 is ready for departure to Mexico City—or step back into the Cultural Atlas anytime.',
          translation: 'Gate A1 Clearance Active',
          actionLabel: 'Rewatch Globe & Atlas',
          onConfirmAction: startBriefingTour,
        });
      } else if (hasBrochureRef.current) {
        setAirportBubble({
          characterId: 'anas',
          speakerName: 'Anas · Terminal Gatekeeper',
          speakerRole: 'Heritage Briefing',
          accentColor: '#3B82F6',
          text: 'You recovered the Sealed Brochure! Within its pages lie Mexico’s traditions, the U.S. History Timeline (1972–2021), and how cultures intertwine. Shall we chart the course across the globe?',
          translation: 'Sealed Brochure Verified',
          actionLabel: 'Chart Voyage to Mexico →',
          onConfirmAction: startBriefingTour,
        });
      } else {
        setTalkedToAnas(true);
        setAirportBubble({
          characterId: 'anas',
          speakerName: 'Anas · Terminal Gatekeeper',
          speakerRole: 'Terminal Astral · Concourse 1F',
          accentColor: '#3B82F6',
          text: 'Flight MX-1102 cannot lift off until our Sealed Heritage Brochure is recovered from the 2F Sky Lounge. Bring that archive back to my desk so we may unlock the voyage.',
          translation: 'Archive Missing · Sky Lounge 2F',
        });
      }
      return;
    }

    if (target === 'elevator') {
      triggerAirportElevator();
      return;
    }

    if (target === 'brochure') {
      if (!talkedToAnasRef.current) {
        setTalkedToAnas(true);
      }
      collectBrochureItem();
      return;
    }

    if (target === 'kiosk_traditions') {
      audioEngine.playUiClick();
      setAirportBubble({
        characterId: 'player',
        speakerName: 'Archive Slab · Traditions',
        speakerRole: 'Sky Lounge 2F',
        accentColor: '#F59E0B',
        text: 'Día de los Muertos (Nov 1–2) celebrates family love with ofrendas, bright cempasúchil marigolds, calaveras, papel picado, pan de muerto, and candlelit processions.',
        translation: 'Mexico Heritage Archive',
      });
      return;
    }

    if (target === 'kiosk_timeline') {
      audioEngine.playUiClick();
      setAirportBubble({
        characterId: 'player',
        speakerName: 'Archive Slab · U.S. Timeline',
        speakerRole: 'Sky Lounge 2F (1972–2021)',
        accentColor: '#38BDF8',
        text: 'From 1972 public print exhibitions at Self Help Graphics (LA) and La Galería de la Raza (SF) to 2008 UNESCO recognition, Mexican and U.S. communities keep memory alive.',
        translation: 'North American Cultural Timeline',
      });
      return;
    }

    if (target === 'gate') {
      if (tourCompletedRef.current) {
        audioEngine.playMarigoldPickup(6);
        setAirportBubble(null);
        setFlyOutFinished(false);
        setFlyOutReplayKey((k) => k + 1);
        setStageMode('fly_out');
      } else {
        audioEngine.playUiClick();
        setAirportBubble({
          characterId: 'anas',
          speakerName: 'Gate A1 Seal',
          speakerRole: 'Flight MX-1102 · Grounded',
          accentColor: '#F59E0B',
          text: hasBrochureRef.current
            ? 'Gate A1 remains sealed until Anas records your Heritage Brochure briefing at the concourse desk.'
            : 'Flight MX-1102 awaits its flight charter and heritage archive before boarding can open.',
          translation: 'Runway Cleared After Heritage Briefing',
        });
      }
    }
  }, [collectBrochureItem, startBriefingTour, triggerAirportElevator]);

  // Speak airport dialogue bubble lines smoothly
  useEffect(() => {
    if (stageMode !== 'airport' || !airportBubble) return;
    audioEngine.speakDialogue(
      airportBubble.text,
      airportBubble.characterId === 'player' ? 262 : 270,
      airportBubble.characterId === 'player' ? 0.96 : 0.94,
      0.92,
      npc.speechLang
    );
  }, [airportBubble, stageMode, npc.speechLang]);

  // Speak active tour dialogue line & advance non-globe lines cleanly
  useEffect(() => {
    if (stageMode !== 'tour' || sceneFinished || !currentLine) return;

    audioEngine.speakDialogue(
      currentLine.text,
      activeMember?.chirpBaseHz ?? npc.chirpBaseHz,
      activeMember?.voicePitch ?? npc.voicePitch,
      Math.min(0.92, npc.voiceRate),
      npc.speechLang
    );

    if (!autoPlay) return;
    if (activeAct === 0) return;

    const wordCount = currentLine.text.split(/\s+/).filter(Boolean).length;
    const typingMs = currentLine.text.length * 30;
    const durationMs = Math.max(4300, typingMs + 2200 + wordCount * 190);

    const timer = window.setTimeout(() => {
      if (lineIndex + 1 >= lines.length) {
        setSceneFinished(true);
        setTourCompleted(true);
        setFlightNotificationVisible(true);
        audioEngine.playMarigoldPickup(6);
      } else {
        setLineIndex((i) => i + 1);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [
    stageMode,
    lineIndex,
    autoPlay,
    sceneFinished,
    activeAct,
    currentLine,
    activeMember,
    lines.length,
    npc,
  ]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  // Reset directional/touch states cleanly whenever stageMode switches
  useEffect(() => {
    keysHeldRef.current.clear();
    touchDirXRef.current = 0;
    touchDirYRef.current = 0;
    flySteerDirRef.current = 0;
    flySteerPtrRef.current = null;
    walkTargetRef.current = null;
  }, [stageMode]);

  // Keyboard listener for 2D Airport 4-way movement, fly_out steering, tour navigation & [E] interact
  useEffect(() => {
    if (stageMode !== 'airport' && stageMode !== 'fly_out' && stageMode !== 'tour') {
      keysHeldRef.current.clear();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (stageMode === 'tour') {
        if (target && target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) {
          target.blur();
        }
        if (e.code === 'ArrowRight' || (!e.repeat && (e.code === 'Space' || e.code === 'Enter'))) {
          e.preventDefault();
          if (lineIndexRef.current + 1 >= lines.length) {
            setSceneFinished(true);
            setTourCompleted(true);
            setFlightNotificationVisible(true);
          } else {
            setLineIndex((i) => Math.min(lines.length - 1, i + 1));
          }
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          setLineIndex((i) => Math.max(0, i - 1));
        }
        return;
      }

      if (target && target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) {
        target.blur();
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysHeldRef.current.add(e.code);

      if (stageMode === 'airport' && !e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) {
        e.preventDefault();
        handleAirportInteract();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const clearHeld = () => {
      keysHeldRef.current.clear();
      touchDirXRef.current = 0;
      touchDirYRef.current = 0;
      flySteerDirRef.current = 0;
      flySteerPtrRef.current = null;
      walkTargetRef.current = null;
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (flySteerPtrRef.current !== null && e.pointerId === flySteerPtrRef.current) {
        flySteerPtrRef.current = null;
        flySteerDirRef.current = 0;
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', clearHeld);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', clearHeld);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
    };
  }, [stageMode, handleAirportInteract, lines.length]);

  // ============================================================================
  // STAGE A: Interactive 2D Airport Exploration Game (Floor 1 & Floor 2)
  // ============================================================================
  useEffect(() => {
    if (stageMode !== 'airport') return;
    const canvas = airportCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let logicalW = 640;
    let logicalH = 360;
    let currentDpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(320, Math.round(rect.width));
      logicalH = Math.max(200, Math.round(rect.height));
      canvas.width = Math.round(logicalW * currentDpr);
      canvas.height = Math.round(logicalH * currentDpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastNow = performance.now();
    const startMs = lastNow;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const t = Math.floor(((now - startMs) / 1000) * 10) / 10;

      const w = logicalW;
      const h = logicalH;
      const groundY = h * 0.70;
      const scaleUnit = Math.max(0.75, Math.min(1.22, h / 430));
      canvasMetricsRef.current = { scaleUnit, groundY };
      const viewWorldW = Math.min(AIRPORT_WORLD_W, w / scaleUnit);

      // Update Elevator transition
      const elev = elevatorAnimRef.current;
      if (elev.active) {
        elev.elapsed += dt;
        if (!elev.swapped && elev.elapsed >= 0.36) {
          elev.swapped = true;
          setFloor(elev.toFloor);
          floorRef.current = elev.toFloor;
          audioEngine.playMarigoldPickup(elev.toFloor === 2 ? 3 : 2);
        }
        if (elev.elapsed >= 0.72) {
          elev.active = false;
        }
      }

      // 4-Way Floor Movement (Left/Right + Up/Down depth + tap-to-walk across terrazzo floor)
      let moveX = touchDirXRef.current;
      let moveY = touchDirYRef.current;
      if (keysHeldRef.current.has('KeyA') || keysHeldRef.current.has('ArrowLeft')) moveX -= 1;
      if (keysHeldRef.current.has('KeyD') || keysHeldRef.current.has('ArrowRight')) moveX += 1;
      if (keysHeldRef.current.has('KeyW') || keysHeldRef.current.has('ArrowUp')) moveY -= 1;
      if (keysHeldRef.current.has('KeyS') || keysHeldRef.current.has('ArrowDown')) moveY += 1;

      if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
        walkTargetRef.current = null;
        if (airportBubbleRef.current) {
          setAirportBubble(null);
        }
      } else if (walkTargetRef.current && !elev.active) {
        const dx = walkTargetRef.current.x - playerXRef.current;
        const dy = walkTargetRef.current.depth - playerDepthRef.current;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          walkTargetRef.current = null;
        } else {
          moveX = dx / dist;
          moveY = dy / dist;
        }
      }

      moveX = Math.max(-1, Math.min(1, moveX));
      moveY = Math.max(-1, Math.min(1, moveY));
      const mag = Math.hypot(moveX, moveY);
      if (mag > 1) {
        moveX /= mag;
        moveY /= mag;
      }

      const moving = !elev.active && (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05);
      if (moving) {
        if (Math.abs(moveX) > 0.05) {
          playerFacingRef.current = moveX > 0 ? 1 : -1;
        }
        playerXRef.current = Math.max(
          75,
          Math.min(AIRPORT_WORLD_W - 85, playerXRef.current + moveX * 255 * dt)
        );
        playerDepthRef.current = Math.max(
          -14,
          Math.min(54, playerDepthRef.current + moveY * 165 * dt)
        );
        walkPhaseRef.current += dt * 11;
      }

      // Auto-collect Mexico Brochure on Floor 2 once player spoke with Anas and walks onto it
      if (
        floorRef.current === 2 &&
        talkedToAnasRef.current &&
        !hasBrochureRef.current &&
        Math.abs(playerXRef.current - BROCHURE_X) < 46
      ) {
        collectBrochureItem();
      }

      // Determine nearest interactive landmark
      const px = playerXRef.current;
      let detectedTarget:
        | 'anas'
        | 'elevator'
        | 'brochure'
        | 'kiosk_traditions'
        | 'kiosk_timeline'
        | 'gate'
        | null = null;

      if (floorRef.current === 1) {
        if (Math.abs(px - ANAS_X) < 84) detectedTarget = 'anas';
        else if (Math.abs(px - ELEVATOR_X) < 74) detectedTarget = 'elevator';
        else if (Math.abs(px - GATE_X) < 88) detectedTarget = 'gate';
      } else {
        if (!hasBrochureRef.current && Math.abs(px - BROCHURE_X) < 72) detectedTarget = 'brochure';
        else if (Math.abs(px - KIOSK_TRADITIONS_X) < 68) detectedTarget = 'kiosk_traditions';
        else if (Math.abs(px - KIOSK_TIMELINE_X) < 68) detectedTarget = 'kiosk_timeline';
        else if (Math.abs(px - ELEVATOR_X) < 74) detectedTarget = 'elevator';
      }

      if (detectedTarget !== nearTargetRef.current) {
        nearTargetRef.current = detectedTarget;
        setNearTarget(detectedTarget);
      }

      // Smooth camera tracking
      const targetCamX = Math.max(
        0,
        Math.min(AIRPORT_WORLD_W - viewWorldW, px - viewWorldW * 0.45)
      );
      camXRef.current += (targetCamX - camXRef.current) * Math.min(1, 8 * dt);

      // ====== RENDER 2D AIRPORT TERMINAL (CRISP HIDPI PIXEL ART) ======
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.save();

      // Night runway sky outside panoramic glass
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, floorRef.current === 2 ? '#0B0824' : '#120D32');
      sky.addColorStop(0.6, '#27174F');
      sky.addColorStop(1, '#58255F');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Parallax Stars & Crescent Moon
      for (let s = 0; s < 38; s++) {
        const sx = ((s * 197 - camXRef.current * 0.15) % w + w) % w;
        const sy = (s * 43) % (groundY * 0.56);
        const tw = 0.35 + 0.55 * Math.sin(t * 2.2 + s);
        ctx.fillStyle = `rgba(254, 240, 138, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 2) + 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.scale(scaleUnit, scaleUnit);
      ctx.translate(-camXRef.current, 0);

      const gY = groundY / scaleUnit;

      // Exterior Tarmac Silhouette & Control Tower (visible through windows)
      ctx.fillStyle = 'rgba(12, 10, 30, 0.55)';
      ctx.fillRect(40, gY - 190, 28, 190);
      ctx.fillRect(28, gY - 210, 52, 24);
      ctx.fillStyle = Math.sin(t * 4) > 0 ? '#EF4444' : '#7F1D1D';
      ctx.beginPath();
      ctx.arc(54, gY - 216, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Parked Stylized Día de los Muertos Fiesta Airliner outside Gate A1
      const planeIdleY = Math.sin(t * 1.4) * 1.5;
      ctx.save();
      ctx.translate(1070, gY - 76 + planeIdleY);
      // Tail fin
      ctx.fillStyle = tourCompletedRef.current ? '#10B981' : '#EC4899';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-88, 6);
      ctx.lineTo(-108, -42);
      ctx.lineTo(-76, -42);
      ctx.lineTo(-56, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fuselage
      ctx.fillStyle = '#FAF5EE';
      ctx.beginPath();
      ctx.roundRect(-95, -4, 185, 36, 18);
      ctx.fill();
      ctx.stroke();
      // Marigold stripe
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-84, 15, 162, 6);
      // Cockpit glass & cabin windows
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(58, 1, 24, 13, 6);
      ctx.fill();
      for (let win = -60; win <= 36; win += 18) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(win, 8, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Wing
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-25, 22);
      ctx.lineTo(-52, 34);
      ctx.lineTo(28, 34);
      ctx.lineTo(15, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Terminal Interior Back Wall & Window Mullions
      const wallTop = Math.max(12, gY - 265);
      ctx.fillStyle = floorRef.current === 1 ? 'rgba(26, 18, 56, 0.72)' : 'rgba(20, 27, 64, 0.72)';
      ctx.fillRect(0, wallTop, AIRPORT_WORLD_W, gY - wallTop);

      // Arched Airport Windows
      for (let wx = 45; wx < AIRPORT_WORLD_W - 40; wx += 145) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(wx, wallTop + 26, 118, gY - wallTop - 44, [24, 24, 0, 0]);
        ctx.fill();
        ctx.stroke();
      }

      // Airport Ceiling Beam & Papel Picado Festival Ribbon
      ctx.fillStyle = '#150B2E';
      ctx.fillRect(0, 0, AIRPORT_WORLD_W, wallTop + 6);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, wallTop + 4, AIRPORT_WORLD_W, 3);

      const bannerCols = ['#EC4899', '#F59E0B', '#14B8A6', '#8B5CF6', '#38BDF8'];
      for (let bx = 24; bx < AIRPORT_WORLD_W - 30; bx += 42) {
        const sway = Math.sin(t * 2.4 + bx * 0.05) * 2.5;
        ctx.fillStyle = bannerCols[Math.floor(bx / 42) % bannerCols.length];
        ctx.beginPath();
        ctx.moveTo(bx, wallTop + 7);
        ctx.lineTo(bx + 32, wallTop + 7);
        ctx.lineTo(bx + 32 + sway, wallTop + 27);
        ctx.lineTo(bx + 16 + sway, wallTop + 21);
        ctx.lineTo(bx + sway, wallTop + 27);
        ctx.closePath();
        ctx.fill();
      }

      // Polished Terrazzo Airport Floor
      const floorGrad = ctx.createLinearGradient(0, gY, 0, h / scaleUnit);
      floorGrad.addColorStop(0, floorRef.current === 1 ? '#3B285C' : '#2C3168');
      floorGrad.addColorStop(1, '#130B28');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, gY, AIRPORT_WORLD_W, h / scaleUnit - gY + 20);

      // Tile grid lines + glowing golden guide strip
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 1.5;
      for (let tx = 0; tx < AIRPORT_WORLD_W; tx += 64) {
        ctx.beginPath();
        ctx.moveTo(tx, gY);
        ctx.lineTo(tx - 32, gY + 120);
        ctx.stroke();
      }
      ctx.fillStyle = tourCompletedRef.current ? '#10B981' : '#F59E0B';
      ctx.fillRect(0, gY, AIRPORT_WORLD_W, 4);

      // ===== FLOOR-SPECIFIC PROPS & LANDMARKS =====
      if (floorRef.current === 1) {
        // 1. Check-In Counter & Luggage Cart (Left)
        ctx.fillStyle = '#4C1D95';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(70, gY - 46, 128, 46, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1E1038';
        ctx.fillRect(82, gY - 122, 114, 34);
        ctx.strokeRect(82, gY - 122, 114, 34);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CHECK-IN · 1F', 139, gY - 101);

        // Luggage suitcases
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(216, gY - 26, 22, 26);
        ctx.strokeRect(216, gY - 26, 22, 26);
        ctx.fillStyle = '#14B8A6';
        ctx.fillRect(242, gY - 34, 24, 34);
        ctx.strokeRect(242, gY - 34, 24, 34);

        // 2. Anas's Mexico Travel Desk (Center-Left)
        ctx.fillStyle = '#1E3A8A';
        ctx.strokeStyle = '#60A5FA';
        ctx.beginPath();
        ctx.roundRect(ANAS_X - 78, gY - 44, 156, 44, 8);
        ctx.fill();
        ctx.stroke();

        // Overhead Flight Schedule Sign above Anas (pixel-sharp borders)
        ctx.fillStyle = '#090612';
        ctx.fillRect(ANAS_X - 100, gY - 170, 200, 48);
        ctx.fillStyle = '#150D29';
        ctx.strokeStyle = '#D99B26';
        ctx.lineWidth = 2;
        ctx.fillRect(ANAS_X - 97, gY - 167, 194, 42);
        ctx.strokeRect(ANAS_X - 97, gY - 167, 194, 42);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('FLIGHT MX-1102 DISPATCH', ANAS_X, gY - 148);
        ctx.fillStyle = tourCompletedRef.current
          ? '#34D399'
          : hasBrochureRef.current
            ? '#FBBF24'
            : '#93C5FD';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(
          tourCompletedRef.current
            ? 'GATE A1 · BOARDING CLEARED'
            : hasBrochureRef.current
              ? 'ARCHIVE VERIFICATION PENDING'
              : 'STATUS: ARCHIVE MISSING',
          ANAS_X,
          gY - 132
        );

        // Anas standing behind/beside his desk
        drawAnas2D(
          ctx,
          ANAS_X,
          gY - 60,
          0.95,
          nearTargetRef.current === 'anas',
          tourCompletedRef.current,
          t
        );

        // 3. Boarding Gate A1 (Right)
        const gateReady = tourCompletedRef.current;
        ctx.fillStyle = gateReady ? '#064E3B' : '#1E1B4B';
        ctx.strokeStyle = gateReady ? '#34D399' : '#F59E0B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(GATE_X - 66, gY - 128, 132, 128, [16, 16, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Boarding Header Sign
        ctx.fillStyle = '#090514';
        ctx.beginPath();
        ctx.roundRect(GATE_X - 88, gY - 178, 176, 42, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = gateReady ? '#6EE7B7' : '#FDE047';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('GATE A1 · FLIGHT MX-1102', GATE_X, gY - 160);
        ctx.fillStyle = gateReady ? '#A7F3D0' : '#CBD5E1';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.fillText(
          gateReady ? 'BOARDING NOW · MEXICO CITY!' : 'COMPLETE TOUR TO BOARD',
          GATE_X,
          gY - 144
        );

        // Jetbridge doorway glow
        ctx.fillStyle = gateReady ? 'rgba(52, 211, 153, 0.32)' : 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(GATE_X - 42, gY - 108, 84, 108);
        if (!gateReady) {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(GATE_X - 44, gY - 36);
          ctx.quadraticCurveTo(GATE_X, gY - 24, GATE_X + 44, gY - 36);
          ctx.stroke();
        }
      } else {
        // ===== FLOOR 2: SKY OBSERVATION LOUNGE & EXHIBITS =====
        // 1. Golden Collectible Mexico Tour Brochure (Left)
        ctx.fillStyle = '#2E1065';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(BROCHURE_X - 52, gY - 46, 104, 46, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BROCHURE STAND', BROCHURE_X, gY - 20);

        if (!hasBrochureRef.current) {
          const floatY = Math.sin(t * 3.6) * 7;
          const spinScale = 0.7 + 0.3 * Math.abs(Math.cos(t * 2.2));
          ctx.save();
          ctx.translate(BROCHURE_X, gY - 90 + floatY);
          // Halo glow
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, 34, 0, Math.PI * 2);
          ctx.fill();

          ctx.scale(spinScale, 1);
          ctx.fillStyle = '#FBBF24';
          ctx.strokeStyle = '#FFFDF7';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-20, -26, 40, 52, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#BE185D';
          ctx.fillRect(-14, -18, 28, 12);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-12, 0, 24, 4);
          ctx.fillRect(-12, 8, 18, 4);
          ctx.restore();

          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 11.5px monospace';
          ctx.fillText('★ HERITAGE BROCHURE ★', BROCHURE_X, gY - 134);
        } else {
          ctx.fillStyle = '#6EE7B7';
          ctx.font = 'bold 11px monospace';
          ctx.fillText('✓ Archive Pedestal Empty', BROCHURE_X, gY - 92);
        }

        // 2. Traditions Info Kiosk
        ctx.fillStyle = '#1E1B4B';
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(KIOSK_TRADITIONS_X - 48, gY - 118, 96, 118, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDF2F8';
        ctx.fillRect(KIOSK_TRADITIONS_X - 38, gY - 106, 76, 52);
        ctx.fillStyle = '#BE185D';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('TRADITIONS', KIOSK_TRADITIONS_X, gY - 82);
        ctx.fillStyle = '#1E293B';
        ctx.font = '9px sans-serif';
        ctx.fillText('Ofrendas &', KIOSK_TRADITIONS_X, gY - 68);
        ctx.fillText('Marigolds', KIOSK_TRADITIONS_X, gY - 58);

        // 3. U.S. History Timeline Kiosk
        ctx.fillStyle = '#172554';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(KIOSK_TIMELINE_X - 48, gY - 118, 96, 118, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EFF6FF';
        ctx.fillRect(KIOSK_TIMELINE_X - 38, gY - 106, 76, 52);
        ctx.fillStyle = '#0369A1';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('1972–2021', KIOSK_TIMELINE_X, gY - 82);
        ctx.fillStyle = '#1E293B';
        ctx.font = '9px sans-serif';
        ctx.fillText('U.S. History', KIOSK_TIMELINE_X, gY - 68);
        ctx.fillText('Timeline', KIOSK_TIMELINE_X, gY - 58);

        // Floor 2 Lounge Sign
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(350, gY - 210, 230, 34, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#BAE6FD';
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText('2F SKY LOUNGE & EXHIBITS', 465, gY - 189);
      }

      // ===== GLASS AIRPORT ELEVATOR (Present at x = ELEVATOR_X on both floors!) =====
      const elevDoorClose = elev.active
        ? elev.elapsed < 0.36
          ? elev.elapsed / 0.36
          : 1 - (elev.elapsed - 0.36) / 0.36
        : 0;
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ELEVATOR_X - 54, gY - 138, 108, 138, [10, 10, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Interior elevator warm cab light
      ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
      ctx.fillRect(ELEVATOR_X - 42, gY - 122, 84, 122);

      // Sliding glass doors
      const doorW = Math.max(8, 42 * elevDoorClose);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.fillRect(ELEVATOR_X - 42, gY - 122, doorW, 122);
      ctx.fillRect(ELEVATOR_X + 42 - doorW, gY - 122, doorW, 122);

      // Floor indicator badge above Elevator
      ctx.fillStyle = '#090514';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ELEVATOR_X - 48, gY - 174, 96, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        elev.active
          ? `${elev.fromFloor}F ➔ ${elev.toFloor}F`
          : `ELEVATOR · ${floorRef.current}F`,
        ELEVATOR_X,
        gY - 156
      );

      // Tap-to-walk target marker on terrazzo floor
      if (walkTargetRef.current && !elev.active) {
        const pulse = 1 + Math.sin(t * 7) * 0.16;
        ctx.save();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          walkTargetRef.current.x,
          gY + walkTargetRef.current.depth + 4,
          14 * pulse,
          5 * pulse,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }

      // Draw Player: 2D Don Cempa with subtle 2.5D depth scaling!
      if (!elev.active || elevDoorClose < 0.7) {
        const depthNorm = (playerDepthRef.current + 14) / 68;
        const playerScale = 0.88 + depthNorm * 0.16;
        drawDonCempa2D(
          ctx,
          playerXRef.current,
          gY - 56 + playerDepthRef.current,
          playerScale,
          playerFacingRef.current,
          walkPhaseRef.current,
          moving,
          Boolean(airportBubbleRef.current && airportBubbleRef.current.characterId === 'player'),
          hasBrochureRef.current,
          t
        );
      }

      // Context floating prompt bubble above nearest target
      const activeTarget = nearTargetRef.current;
      if (activeTarget && !elev.active) {
        const promptX =
          activeTarget === 'anas'
            ? ANAS_X
            : activeTarget === 'elevator'
              ? ELEVATOR_X
              : activeTarget === 'brochure'
                ? BROCHURE_X
                : activeTarget === 'kiosk_traditions'
                  ? KIOSK_TRADITIONS_X
                  : activeTarget === 'kiosk_timeline'
                    ? KIOSK_TIMELINE_X
                    : GATE_X;
        const promptLabel =
          activeTarget === 'anas'
            ? hasBrochureRef.current && !tourCompletedRef.current
              ? 'Present Brochure to Anas'
              : 'Speak with Anas'
            : activeTarget === 'elevator'
              ? `Lift → ${floorRef.current === 1 ? '2F' : '1F'}`
              : activeTarget === 'brochure'
                ? 'Claim Brochure'
                : activeTarget === 'gate'
                  ? tourCompletedRef.current
                    ? 'Board MX-1102'
                    : 'Inspect Gate A1'
                  : 'Inspect Archive';

        const bobP = Math.sin(t * 5) * 3;
        ctx.font = 'bold 11.5px sans-serif';
        ctx.textAlign = 'center';
        const pw = ctx.measureText(promptLabel).width + 26;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle =
          activeTarget === 'gate' && tourCompletedRef.current ? '#34D399' : '#FBBF24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(promptX - pw / 2, gY - 210 + bobP, pw, 26, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF7';
        ctx.fillText(promptLabel, promptX, gY - 193 + bobP);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [stageMode, collectBrochureItem]);

  // ============================================================================
  // STAGE B1: Cartoony 3D Earth Globe (Three.js) — Spins, Stops at Mexico, Zooms In
  // ============================================================================
  useEffect(() => {
    if (stageMode !== 'tour' || activeAct !== 0) return;
    const container = threeMountRef.current;
    if (!container) return;

    setGlobePhaseTag('spinning');

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    const safe = createSafeWebGLRenderer({ alpha: false, antialias: true });
    if (!safe) {
      // 2D Animated Earth Globe Fallback if WebGL contexts are exhausted
      const fallbackCanvas = document.createElement('canvas');
      fallbackCanvas.style.width = '100%';
      fallbackCanvas.style.height = '100%';
      fallbackCanvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(fallbackCanvas);
      const ctx2d = fallbackCanvas.getContext('2d');
      if (!ctx2d) return;

      let animTime2d = 0;
      let lastNow2d = performance.now();
      let raf2d = 0;
      let completed2d = false;
      let phase2d: 'spinning' | 'locked' | 'zooming' = 'spinning';

      const draw2dGlobe = () => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastNow2d) / 1000);
        lastNow2d = now;
        if (autoPlayRef.current) animTime2d += dt;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(320, container.clientWidth);
        const h = Math.max(240, container.clientHeight);
        if (fallbackCanvas.width !== Math.round(w * dpr) || fallbackCanvas.height !== Math.round(h * dpr)) {
          fallbackCanvas.width = Math.round(w * dpr);
          fallbackCanvas.height = Math.round(h * dpr);
        }

        if (animTime2d >= SPIN_END_SEC && animTime2d < STOP_END_SEC && phase2d !== 'locked') {
          phase2d = 'locked';
          setGlobePhaseTag('locked');
          audioEngine.playMarigoldPickup(2);
        } else if (animTime2d >= STOP_END_SEC && animTime2d < ZOOM_END_SEC && phase2d !== 'zooming') {
          phase2d = 'zooming';
          setGlobePhaseTag('zooming');
        } else if (animTime2d >= ZOOM_END_SEC && autoPlayRef.current && !completed2d) {
          completed2d = true;
          audioEngine.playMarigoldPickup(5);
          if (lineIndexRef.current === 0 && lines.length > 1) {
            setLineIndex(1);
          }
        }

        ctx2d.save();
        ctx2d.scale(dpr, dpr);
        ctx2d.fillStyle = '#09051F';
        ctx2d.fillRect(0, 0, w, h);

        for (let s = 0; s < 48; s++) {
          ctx2d.fillStyle = s % 3 === 0 ? '#FEF08A' : 'rgba(255,255,255,0.5)';
          ctx2d.fillRect((s * 137) % w, (s * 79) % h, 2, 2);
        }

        const zoomScale =
          animTime2d < STOP_END_SEC
            ? 1
            : animTime2d < ZOOM_END_SEC
            ? 1 + 0.55 * easeInOutCubic((animTime2d - STOP_END_SEC) / (ZOOM_END_SEC - STOP_END_SEC))
            : 1.55;
        const r = Math.min(w, h) * 0.28 * zoomScale;
        const gx = w * 0.5;
        const gy = h * 0.52;

        // Ocean Globe
        ctx2d.fillStyle = '#1D4ED8';
        ctx2d.beginPath();
        ctx2d.arc(gx, gy, r, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.strokeStyle = '#38BDF8';
        ctx2d.lineWidth = 4;
        ctx2d.stroke();

        // Stylized rotating landmass + Mexico Emerald silhouette
        const rot = animTime2d < SPIN_END_SEC ? (1 - easeOutCubic(animTime2d / SPIN_END_SEC)) * Math.PI * 2 : 0;
        const mxOff = Math.sin(-rot) * r * 0.35;
        ctx2d.fillStyle = '#10B981';
        ctx2d.beginPath();
        ctx2d.ellipse(gx + mxOff - r * 0.15, gy - r * 0.18, r * 0.32, r * 0.22, -0.3, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.fillStyle = '#F59E0B';
        ctx2d.beginPath();
        ctx2d.arc(gx + mxOff, gy - r * 0.04, 7 + Math.sin(now * 0.008) * 2, 0, Math.PI * 2);
        ctx2d.fill();

        // Orbiting Fiesta Jet
        const ang = animTime2d * 1.6;
        const px = gx + Math.cos(ang) * (r * 1.28);
        const py = gy + Math.sin(ang) * (r * 0.45);
        ctx2d.fillStyle = '#FAF5EE';
        ctx2d.fillRect(px - 10, py - 4, 20, 8);
        ctx2d.fillStyle = '#F59E0B';
        ctx2d.fillRect(px - 4, py - 9, 8, 18);

        ctx2d.restore();
        raf2d = requestAnimationFrame(draw2dGlobe);
      };

      raf2d = requestAnimationFrame(draw2dGlobe);
      return () => {
        cancelAnimationFrame(raf2d);
        container.innerHTML = '';
      };
    }
    const renderer = safe.renderer;
    const isSoftwareGl = safe.isSoftwareGl;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.domElement.style.imageRendering = 'auto';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene3d = new THREE.Scene();
    scene3d.background = new THREE.Color('#09051F');
    scene3d.fog = new THREE.FogExp2('#09051F', 0.032);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 0.2, 6.2);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x311042, 0.95);
    const keyLight = new THREE.DirectionalLight(0xfff4d6, 2.0);
    keyLight.position.set(5, 4, 6);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-5, -2, -4);
    scene3d.add(hemi, keyLight, rimLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const starGeo = new THREE.OctahedronGeometry(0.055, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    geometries.push(starGeo);
    materials.push(starMat);
    const starCount = 130;
    const starInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const r = 8 + (i % 7) * 2.4;
      const y = ((i * 1.73) % 14) - 7;
      dummy.position.set(Math.cos(ang) * r, y, -6 - (i % 6) * 3.5);
      const sc = 0.45 + (i % 4) * 0.35;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      starInst.setMatrixAt(i, dummy.matrix);
    }
    starInst.computeBoundingSphere();
    scene3d.add(starInst);

    const moonGroup = new THREE.Group();
    moonGroup.position.set(-3.4, 2.0, -3.8);
    const moonGeo = new THREE.SphereGeometry(0.42, 20, 16);
    const moonMat = new THREE.MeshToonMaterial({ color: 0xfef08a });
    const moonOutlineGeo = new THREE.SphereGeometry(0.455, 18, 14);
    const moonOutlineMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.BackSide });
    geometries.push(moonGeo, moonOutlineGeo);
    materials.push(moonMat, moonOutlineMat);
    moonGroup.add(new THREE.Mesh(moonGeo, moonMat), new THREE.Mesh(moonOutlineGeo, moonOutlineMat));
    scene3d.add(moonGroup);

    const earthRoot = new THREE.Group();
    scene3d.add(earthRoot);

    const earthTex = createEarthGlobeTexture(renderer.capabilities.getMaxAnisotropy());
    textures.push(earthTex);

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 48, 36);
    const earthMat = new THREE.MeshToonMaterial({ map: earthTex });
    const outlineGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.032, 40, 30);
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.BackSide });
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.09, 36, 28);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
      side: THREE.BackSide,
      depthWrite: false,
    });
    geometries.push(earthGeo, outlineGeo, atmoGeo);
    materials.push(earthMat, outlineMat, atmoMat);

    earthRoot.add(
      new THREE.Mesh(earthGeo, earthMat),
      new THREE.Mesh(outlineGeo, outlineMat),
      new THREE.Mesh(atmoGeo, atmoMat)
    );

    const mexU = (MEXICO_LON + 180) / 360;
    const mexV = (MEXICO_LAT + 90) / 180;
    const mexPhi = mexU * Math.PI * 2;
    const mexTheta = (1 - mexV) * Math.PI;
    const mexNormal = new THREE.Vector3(
      -Math.cos(mexPhi) * Math.sin(mexTheta),
      Math.cos(mexTheta),
      Math.sin(mexPhi) * Math.sin(mexTheta)
    ).normalize();

    const pinGroup = new THREE.Group();
    pinGroup.position.copy(mexNormal).multiplyScalar(GLOBE_RADIUS);
    pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mexNormal);

    const stemGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.28, 10);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.4, roughness: 0.3 });
    const beadGeo = new THREE.SphereGeometry(0.11, 16, 12);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf97316,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    const beaconRingGeo = new THREE.RingGeometry(0.13, 0.21, 28);
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    geometries.push(stemGeo, beadGeo, beaconRingGeo);
    materials.push(stemMat, beadMat, beaconRingMat);

    const pinStem = new THREE.Mesh(stemGeo, stemMat);
    pinStem.position.y = 0.14;
    const pinBead = new THREE.Mesh(beadGeo, beadMat);
    pinBead.position.y = 0.32;
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.025;
    pinGroup.add(pinStem, pinBead, beaconRing);
    earthRoot.add(pinGroup);

    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const cloudPuffGeo = new THREE.SphereGeometry(0.14, 12, 10);
    materials.push(cloudMat);
    geometries.push(cloudPuffGeo);

    const cloudOrbit = new THREE.Group();
    [
      { ang: 0.4, y: 0.65, r: 2.02, scale: 1.0 },
      { ang: 2.1, y: -0.45, r: 2.08, scale: 0.88 },
      { ang: 3.7, y: 0.32, r: 2.0, scale: 0.95 },
      { ang: 5.2, y: -0.75, r: 2.05, scale: 0.82 },
    ].forEach((cfg) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(Math.cos(cfg.ang) * cfg.r, cfg.y, Math.sin(cfg.ang) * cfg.r);
      cGroup.scale.setScalar(cfg.scale);
      const p1 = new THREE.Mesh(cloudPuffGeo, cloudMat);
      const p2 = new THREE.Mesh(cloudPuffGeo, cloudMat);
      p2.scale.setScalar(0.76);
      p2.position.set(0.14, -0.02, 0.04);
      const p3 = new THREE.Mesh(cloudPuffGeo, cloudMat);
      p3.scale.setScalar(0.72);
      p3.position.set(-0.14, -0.02, -0.04);
      cGroup.add(p1, p2, p3);
      cloudOrbit.add(cGroup);
    });
    scene3d.add(cloudOrbit);

    const planeGroup = new THREE.Group();
    const bodyGeo = new THREE.CapsuleGeometry(0.055, 0.22, 6, 12);
    const wingGeo = new THREE.BoxGeometry(0.36, 0.018, 0.11);
    const tailGeo = new THREE.BoxGeometry(0.018, 0.11, 0.08);
    const propGeo = new THREE.BoxGeometry(0.13, 0.02, 0.015);
    const planeWhiteMat = new THREE.MeshToonMaterial({ color: 0xfaf5ee });
    const planeGoldMat = new THREE.MeshToonMaterial({ color: 0xf59e0b });
    geometries.push(bodyGeo, wingGeo, tailGeo, propGeo);
    materials.push(planeWhiteMat, planeGoldMat);

    const fuselage = new THREE.Mesh(bodyGeo, planeWhiteMat);
    fuselage.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(wingGeo, planeGoldMat);
    const tail = new THREE.Mesh(tailGeo, planeGoldMat);
    tail.position.set(0, 0.06, -0.12);
    const propeller = new THREE.Mesh(propGeo, planeGoldMat);
    propeller.position.set(0, 0, 0.17);
    planeGroup.add(fuselage, wings, tail, propeller);
    scene3d.add(planeGroup);

    const targetRotY = Math.PI / 2 - mexPhi;
    const startRotY = targetRotY - Math.PI * 4.0;

    let animTime = 0;
    let lastNow = performance.now();
    let frameId = 0;
    let contextLost = false;
    let completedIntro = false;
    let currentPhaseLabel: 'spinning' | 'locked' | 'zooming' = 'spinning';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl?.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      if (!contextLost) {
        if (autoPlayRef.current) {
          animTime += dt;
        }

        if (animTime < SPIN_END_SEC) {
          const p = easeOutCubic(animTime / SPIN_END_SEC);
          earthRoot.rotation.y = THREE.MathUtils.lerp(startRotY, targetRotY, p);
          earthRoot.rotation.x = THREE.MathUtils.lerp(0.18, 0.28, p);
          camera.position.set(0, THREE.MathUtils.lerp(0.35, 0.65, p), 6.2);
          if (camera.fov !== 44) {
            camera.fov = 44;
            camera.updateProjectionMatrix();
          }
          if (currentPhaseLabel !== 'spinning') {
            currentPhaseLabel = 'spinning';
            setGlobePhaseTag('spinning');
          }
        } else if (animTime < STOP_END_SEC) {
          const lockT = (animTime - SPIN_END_SEC) / (STOP_END_SEC - SPIN_END_SEC);
          earthRoot.rotation.y = targetRotY;
          earthRoot.rotation.x = 0.28;
          camera.position.set(0, 0.65, THREE.MathUtils.lerp(6.2, 5.2, easeInOutCubic(lockT)));
          if (camera.fov !== 44) {
            camera.fov = 44;
            camera.updateProjectionMatrix();
          }
          if (currentPhaseLabel !== 'locked') {
            currentPhaseLabel = 'locked';
            setGlobePhaseTag('locked');
            audioEngine.playMarigoldPickup(2);
          }
        } else if (animTime < ZOOM_END_SEC) {
          const zoomT = easeInOutCubic((animTime - STOP_END_SEC) / (ZOOM_END_SEC - STOP_END_SEC));
          earthRoot.rotation.y = targetRotY;
          earthRoot.rotation.x = THREE.MathUtils.lerp(0.28, 0.36, zoomT);
          camera.position.set(0, THREE.MathUtils.lerp(0.65, 0.56, zoomT), THREE.MathUtils.lerp(5.2, 2.38, zoomT));
          camera.fov = THREE.MathUtils.lerp(44, 26, zoomT);
          camera.updateProjectionMatrix();
          if (currentPhaseLabel !== 'zooming') {
            currentPhaseLabel = 'zooming';
            setGlobePhaseTag('zooming');
          }
        } else {
          earthRoot.rotation.y = targetRotY;
          earthRoot.rotation.x = 0.36;
          camera.position.set(0, 0.56, 2.38);
          if (camera.fov !== 26) {
            camera.fov = 26;
            camera.updateProjectionMatrix();
          }

          if (autoPlayRef.current && !completedIntro) {
            completedIntro = true;
            audioEngine.playMarigoldPickup(5);
            if (lineIndexRef.current === 0 && lines.length > 1) {
              setLineIndex(1);
            }
          }
        }

        camera.lookAt(0, 0.18, 0);

        cloudOrbit.rotation.y -= dt * 0.24;
        pinBead.scale.setScalar(1 + Math.sin(now * 0.008) * 0.18);
        beaconRing.scale.setScalar(1 + (Math.sin(now * 0.006) * 0.5 + 0.5) * 0.9);
        beaconRingMat.opacity = 0.9 - (Math.sin(now * 0.006) * 0.5 + 0.5) * 0.55;

        const planeOrbit = animTime * 1.15;
        const planeR = 2.25;
        const px = Math.cos(planeOrbit) * planeR;
        const pz = Math.sin(planeOrbit) * planeR;
        const py = Math.sin(planeOrbit * 1.5) * 0.45 + 0.35;
        planeGroup.position.set(px, py, pz);
        planeGroup.lookAt(
          Math.cos(planeOrbit + 0.08) * planeR,
          Math.sin((planeOrbit + 0.08) * 1.5) * 0.45 + 0.35,
          Math.sin(planeOrbit + 0.08) * planeR
        );
        propeller.rotation.z += dt * 28;
        moonGroup.position.y = 2.0 + Math.sin(now * 0.0015) * 0.08;

        renderer.render(scene3d, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [stageMode, activeAct, globeReplayKey, lines.length]);

  // ============================================================================
  // STAGE B2: 2D Animated Cultural Tour (Acts 1–5) — 100% Unobstructed Viewport
  // ============================================================================
  useEffect(() => {
    if (stageMode !== 'tour' || activeAct === 0) return;
    const canvas = canvas2dRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let logicalW = 640;
    let logicalH = 360;
    let currentDpr = 1;
    let cachedSkyGrad: CanvasGradient | null = null;
    let cachedGroundGrad: CanvasGradient | null = null;
    let lastDrawKey = '';

    const rebuildGradients = () => {
      const groundY = logicalH * 0.74;
      const sky = ctx.createLinearGradient(0, 0, 0, logicalH);
      sky.addColorStop(0, '#130933');
      sky.addColorStop(0.55, '#3B185F');
      sky.addColorStop(1, '#7C2D12');
      cachedSkyGrad = sky;

      const groundGrad = ctx.createLinearGradient(0, groundY, 0, logicalH);
      groundGrad.addColorStop(0, '#431407');
      groundGrad.addColorStop(1, '#1C0A04');
      cachedGroundGrad = groundGrad;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(320, Math.round(rect.width));
      logicalH = Math.max(200, Math.round(rect.height));
      canvas.width = Math.round(logicalW * currentDpr);
      canvas.height = Math.round(logicalH * currentDpr);
      rebuildGradients();
      lastDrawKey = '';
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    const startMs = performance.now();

    const drawPapelPicado = (w: number, t: number) => {
      const colors = ['#EC4899', '#F59E0B', '#14B8A6', '#8B5CF6', '#EF4444', '#38BDF8'];
      const count = 14;
      const step = w / count;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const sag = Math.sin((x / w) * Math.PI) * 18;
        if (x === 0) ctx.moveTo(x, 22 + sag);
        else ctx.lineTo(x, 22 + sag);
      }
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const bx = i * step + step * 0.12;
        const bw = step * 0.76;
        const midX = bx + bw / 2;
        const sag = Math.sin((midX / w) * Math.PI) * 18;
        const sway = Math.sin(t * 2.5 + i * 0.7) * 4;
        ctx.fillStyle = colors[i % colors.length];
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, 22 + sag);
        ctx.lineTo(bx + bw, 22 + sag);
        ctx.lineTo(bx + bw + sway, 56 + sag);
        ctx.lineTo(midX + sway, 48 + sag);
        ctx.lineTo(bx + sway, 56 + sag);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };

    const drawMarigolds = (w: number, h: number, t: number) => {
      for (let i = 0; i < 20; i++) {
        const x = ((i * 97 + t * 28) % (w + 40)) - 20;
        const y = ((i * 67 + t * (24 + (i % 4) * 7)) % (h + 20)) - 10;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 1.5 + i);
        ctx.fillStyle = i % 2 === 0 ? '#F59E0B' : '#FB923C';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const renderFrame = () => {
      const now = performance.now();
      const t = Math.floor(((now - startMs) / 1000) * 10) / 10;
      const w = logicalW;
      const h = logicalH;
      const act = activeActRef.current;
      const idx = lineIndexRef.current;
      const curLine = lines[idx];
      const speakerId = curLine?.speakerId ?? 'anas';

      const drawKey = `${t}|${w}|${h}|${act}|${idx}|${speakerId}`;
      if (drawKey === lastDrawKey) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawKey = drawKey;

      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.save();

      ctx.fillStyle = cachedSkyGrad ?? '#130933';
      ctx.fillRect(0, 0, w, h);

      for (let s = 0; s < 36; s++) {
        const sx = (s * 173) % w;
        const sy = (s * 61) % (h * 0.48);
        const alpha = 0.4 + 0.5 * Math.sin(t * 2.4 + s);
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 3) + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const groundY = h * 0.74;
      ctx.fillStyle = cachedGroundGrad ?? '#431407';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      drawPapelPicado(w, t);
      const scaleUnit = Math.min(w / 900, h / 460);

      if (act === 1) {
        ctx.fillStyle = '#2A1242';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        const cx = w * 0.72;
        ctx.fillRect(cx - 80 * scaleUnit, groundY - 140 * scaleUnit, 160 * scaleUnit, 140 * scaleUnit);
        ctx.fillRect(cx - 95 * scaleUnit, groundY - 210 * scaleUnit, 38 * scaleUnit, 210 * scaleUnit);
        ctx.fillRect(cx + 57 * scaleUnit, groundY - 210 * scaleUnit, 38 * scaleUnit, 210 * scaleUnit);
        ctx.beginPath();
        ctx.arc(cx - 76 * scaleUnit, groundY - 210 * scaleUnit, 19 * scaleUnit, Math.PI, 0);
        ctx.arc(cx + 76 * scaleUnit, groundY - 210 * scaleUnit, 19 * scaleUnit, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = '#FDE047';
        ctx.fillRect(cx - 12 * scaleUnit, groundY - 95 * scaleUnit, 24 * scaleUnit, 36 * scaleUnit);

        const ax = w * 0.48;
        ctx.fillStyle = '#9A3412';
        ctx.strokeStyle = '#FDE047';
        ctx.fillRect(ax - 70 * scaleUnit, groundY - 52 * scaleUnit, 140 * scaleUnit, 52 * scaleUnit);
        ctx.fillRect(ax - 48 * scaleUnit, groundY - 96 * scaleUnit, 96 * scaleUnit, 44 * scaleUnit);
        for (let c = -2; c <= 2; c++) {
          const candleX = ax + c * 24 * scaleUnit;
          const candleY = groundY - 52 * scaleUnit;
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(candleX - 4 * scaleUnit, candleY - 18 * scaleUnit, 8 * scaleUnit, 18 * scaleUnit);
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.arc(candleX, candleY - 22 * scaleUnit + Math.sin(t * 10 + c) * 1.5, 5 * scaleUnit, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.fillStyle = 'rgba(20, 11, 41, 0.88)';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(w * 0.06, h * 0.16, Math.min(340, w * 0.42), 92 * Math.max(0.85, scaleUnit), 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.font = `bold ${Math.max(13, Math.round(16 * scaleUnit))}px sans-serif`;
        ctx.fillText('1. Welcome to Mexico · Nov 1–2', w * 0.08, h * 0.16 + 26);
        ctx.fillStyle = '#FAF5EE';
        ctx.font = `${Math.max(11, Math.round(13 * scaleUnit))}px sans-serif`;
        ctx.fillText('Ofrendas · Candles · Favorite Foods', w * 0.08, h * 0.16 + 50);
        ctx.fillStyle = '#6EE7B7';
        ctx.fillText('Celebration of Love & Memory (Not Halloween)', w * 0.08, h * 0.16 + 72);
        ctx.restore();

        drawAnas2D(ctx, w * 0.24, groundY - 46 * scaleUnit, scaleUnit * 0.95, speakerId === 'anas', false, t);
        drawDonCempa2D(
          ctx,
          w * 0.34,
          groundY - 46 * scaleUnit,
          scaleUnit * 0.95,
          1,
          t * 5,
          false,
          speakerId === 'player',
          true,
          t
        );
      } else if (act === 2) {
        const highlightGroup = idx === 3 ? [0, 1, 2] : [3, 4, 5];
        const items = SOCIAL_STUDIES_EXHIBIT.experiences;
        const cols = 3;
        const cardW = Math.min(240, w * 0.27);
        const cardH = Math.min(120, h * 0.22);
        const gapX = (w - cols * cardW) / (cols + 1);
        const startY = h * 0.17;

        items.forEach((item, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const x = gapX + col * (cardW + gapX);
          const y = startY + row * (cardH + 18);
          const active = highlightGroup.includes(i);
          const pulse = active ? Math.sin(t * 4 + i) * 3 : 0;

          ctx.save();
          ctx.translate(0, pulse);
          ctx.fillStyle = active ? 'rgba(38, 19, 77, 0.94)' : 'rgba(20, 11, 41, 0.72)';
          ctx.strokeStyle = active ? item.color : 'rgba(255,255,255,0.22)';
          ctx.lineWidth = active ? 3.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(x, y, cardW, cardH, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(x + 24, y + 26, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(item.num), x + 24, y + 30);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FFFDF7';
          ctx.font = `bold ${Math.max(13, Math.round(15 * scaleUnit))}px sans-serif`;
          ctx.fillText(item.title, x + 46, y + 31);

          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = `${Math.max(11, Math.round(12 * scaleUnit))}px sans-serif`;
          const words = item.detail.split(' ');
          let line = '';
          let ly = y + 58;
          words.forEach((word) => {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > cardW - 26) {
              ctx.fillText(line, x + 14, ly);
              line = word;
              ly += 16;
            } else {
              line = test;
            }
          });
          if (line) ctx.fillText(line, x + 14, ly);
          ctx.restore();
        });

        for (let p = 0; p < 3; p++) {
          const px = ((w * 0.48 + p * 95 + t * 44) % (w + 80)) - 40;
          drawFestivalVillager2D(ctx, px, groundY - 40 * scaleUnit, scaleUnit * 0.72, p, t);
        }
        drawAnas2D(ctx, w * 0.14, groundY - 44 * scaleUnit, scaleUnit * 0.9, speakerId === 'anas', false, t);
        drawDonCempa2D(
          ctx,
          w * 0.27,
          groundY - 44 * scaleUnit,
          scaleUnit * 0.9,
          1,
          t,
          false,
          speakerId === 'player',
          true,
          t
        );
      } else if (act === 3) {
        const timeline = SOCIAL_STUDIES_EXHIBIT.timeline;
        const focusStart = idx <= 5 ? 0 : 4;
        const visibleMilestones = timeline.slice(focusStart, focusStart + 5);

        const lineY = h * 0.44;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(w * 0.08, lineY);
        ctx.lineTo(w * 0.92, lineY);
        ctx.stroke();

        const pulseX = w * 0.08 + ((t * 0.16) % 1) * (w * 0.84);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(pulseX, lineY, 9, 0, Math.PI * 2);
        ctx.fill();

        visibleMilestones.forEach((m, i) => {
          const mx = w * (0.14 + i * 0.18);
          const up = i % 2 === 0;
          const cardY = up ? lineY - 125 : lineY + 26;
          const cardW = Math.min(185, w * 0.17);

          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(mx, lineY);
          ctx.lineTo(mx, up ? cardY + 95 : cardY);
          ctx.stroke();

          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(mx, lineY, 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(22, 14, 48, 0.94)';
          ctx.strokeStyle = '#38BDF8';
          ctx.beginPath();
          ctx.roundRect(mx - cardW / 2, cardY, cardW, 94, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(m.year, mx, cardY + 20);

          ctx.fillStyle = '#FAF5EE';
          ctx.font = '11px sans-serif';
          const words = m.event.split(' ');
          let line = '';
          let ly = cardY + 40;
          words.forEach((word) => {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > cardW - 14) {
              ctx.fillText(line, mx, ly);
              line = word;
              ly += 14;
            } else {
              line = test;
            }
          });
          if (line && ly <= cardY + 86) ctx.fillText(line, mx, ly);
          ctx.textAlign = 'left';
        });

        drawAnas2D(ctx, w * 0.18, groundY - 44 * scaleUnit, scaleUnit * 0.88, speakerId === 'anas', false, t);
        drawDonCempa2D(
          ctx,
          w * 0.82,
          groundY - 44 * scaleUnit,
          scaleUnit * 0.88,
          -1,
          t,
          false,
          speakerId === 'player',
          true,
          t
        );
      } else if (act === 4) {
        const steps = SOCIAL_STUDIES_EXHIBIT.blendingSteps;
        const boxW = Math.min(210, w * 0.21);
        const gap = (w - 4 * boxW) / 5;
        const boxY = h * 0.19;

        steps.forEach((st, i) => {
          const bx = gap + i * (boxW + gap);
          const bounce = Math.sin(t * 2.5 + i * 0.9) * 4;

          if (i < 3) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx + boxW + 4, boxY + 62);
            ctx.lineTo(bx + boxW + gap - 4, boxY + 62);
            ctx.stroke();
          }

          ctx.save();
          ctx.translate(0, bounce);
          ctx.fillStyle = 'rgba(24, 15, 52, 0.94)';
          ctx.strokeStyle = ['#F59E0B', '#EC4899', '#14B8A6', '#38BDF8'][i];
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(bx, boxY, boxW, 128, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(`Step ${st.step}`, bx + 12, boxY + 22);
          ctx.fillStyle = '#FFFDF7';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(st.title.slice(0, 24), bx + 12, boxY + 42);

          ctx.fillStyle = 'rgba(250, 245, 238, 0.88)';
          ctx.font = '11px sans-serif';
          const words = st.detail.split(' ');
          let line = '';
          let ly = boxY + 62;
          words.forEach((word) => {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > boxW - 22) {
              if (ly <= boxY + 114) ctx.fillText(line, bx + 12, ly);
              line = word;
              ly += 14;
            } else {
              line = test;
            }
          });
          if (line && ly <= boxY + 114) ctx.fillText(line, bx + 12, ly);
          ctx.restore();
        });

        const carX = ((t * 55) % (w + 180)) - 90;
        const carY = groundY - 26;
        ctx.fillStyle = '#0EA5E9';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(carX, carY, 96, 26, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(carX + 18, carY - 14, 54, 16, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(carX + 20, carY + 26, 10, 0, Math.PI * 2);
        ctx.arc(carX + 76, carY + 26, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        drawAnas2D(ctx, w * 0.22, groundY - 44 * scaleUnit, scaleUnit * 0.88, speakerId === 'anas', false, t);
        drawDonCempa2D(
          ctx,
          w * 0.78,
          groundY - 44 * scaleUnit,
          scaleUnit * 0.88,
          -1,
          t,
          false,
          speakerId === 'player',
          true,
          t
        );
      } else {
        for (let f = 0; f < 3; f++) {
          const fx = w * (0.2 + f * 0.3);
          const fy = h * 0.24 + (f % 2) * 20;
          const r = ((t * 45 + f * 18) % 52) + 8;
          for (let ray = 0; ray < 10; ray++) {
            const ang = (ray / 10) * Math.PI * 2;
            ctx.fillStyle = ['#FDE047', '#FB7185', '#38BDF8'][f];
            ctx.beginPath();
            ctx.arc(fx + Math.cos(ang) * r, fy + Math.sin(ang) * r, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        const cw = Math.min(540, w * 0.74);
        const cx = (w - cw) / 2;
        const cy = h * 0.2;
        ctx.fillStyle = 'rgba(18, 10, 42, 0.94)';
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, 175, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#6EE7B7';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText('6. Plan Your Visit (Nov 1–2 · LA & San Francisco) · Checklist', cx + 18, cy + 28);

        SOCIAL_STUDIES_EXHIBIT.visitPlan.checklist.forEach((chk, i) => {
          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('✓', cx + 18, cy + 58 + i * 28);
          ctx.fillStyle = '#FAF5EE';
          ctx.font = '13px sans-serif';
          ctx.fillText(chk, cx + 40, cy + 58 + i * 28);
        });

        drawAnas2D(ctx, w * 0.2, groundY - 44 * scaleUnit, scaleUnit * 0.92, speakerId === 'anas', false, t);
        drawDonCempa2D(
          ctx,
          w * 0.8,
          groundY - 44 * scaleUnit,
          scaleUnit * 0.92,
          -1,
          t,
          false,
          speakerId === 'player',
          true,
          t
        );
      }

      drawMarigolds(w, h, t);
      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    renderFrame();
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [stageMode, activeAct, lines]);

  // ============================================================================
  // STAGE C: Interactive Flight MX-1102 Sky-Flyer to Mexico (stageMode === 'fly_out')
  // ============================================================================
  useEffect(() => {
    if (stageMode !== 'fly_out') return;
    const canvas = flyOutCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let logicalW = 640;
    let logicalH = 360;
    let currentDpr = 1;
    let cachedFlySky: CanvasGradient | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.max(320, Math.round(rect.width));
      logicalH = Math.max(200, Math.round(rect.height));
      canvas.width = Math.round(logicalW * currentDpr);
      canvas.height = Math.round(logicalH * currentDpr);
      const sky = ctx.createLinearGradient(0, 0, 0, logicalH);
      sky.addColorStop(0, '#09051D');
      sky.addColorStop(0.55, '#2A1452');
      sky.addColorStop(1, '#7C2D12');
      cachedFlySky = sky;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const RING_LABELS = [
      '1. Ofrendas',
      '2. Marigolds',
      '3. Calaveras',
      '4. Papel Picado',
      '5. Food & Music',
      '6. Processions',
    ];
    const rings = RING_LABELS.map((label, idx) => ({
      id: idx,
      label,
      xNorm: 1.05 + idx * 0.42,
      yNorm: 0.24 + ((idx * 37) % 52) / 100,
      collected: false,
    }));
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      xNorm: 1.2 + i * 0.48,
      yNorm: 0.18 + ((i * 53) % 62) / 100,
    }));

    let collectedCount = 0;
    let invuln = 0;
    let markedDone = false;
    let rafId = 0;
    let lastMs = performance.now();
    const startMs = lastMs;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      const t = (now - startMs) / 1000;
      const w = logicalW;
      const h = logicalH;
      const scaleUnit = Math.max(0.65, Math.min(w / 820, h / 420));

      invuln = Math.max(0, invuln - dt);

      // Interactive climb / dive steering
      let steer = flySteerDirRef.current;
      if (keysHeldRef.current.has('ArrowUp') || keysHeldRef.current.has('KeyW')) steer -= 1;
      if (keysHeldRef.current.has('ArrowDown') || keysHeldRef.current.has('KeyS')) steer += 1;
      flyPlaneYNormRef.current = Math.max(
        0.14,
        Math.min(0.84, flyPlaneYNormRef.current + steer * 0.58 * dt)
      );

      const planeXNorm = 0.25;
      const planeYNorm = flyPlaneYNormRef.current;

      if (!markedDone) {
        const scrollSpeed = 0.28;
        for (const ring of rings) {
          if (ring.collected) continue;
          ring.xNorm -= scrollSpeed * dt;
          if (ring.xNorm < -0.15) {
            ring.xNorm = 1.15;
          }
          if (
            Math.abs(ring.xNorm - planeXNorm) < 0.08 &&
            Math.abs(ring.yNorm - planeYNorm) < 0.13
          ) {
            ring.collected = true;
            collectedCount += 1;
            setFlyRingsCollected(collectedCount);
            audioEngine.playMarigoldPickup(collectedCount);
            if (collectedCount >= rings.length && !markedDone) {
              markedDone = true;
              setFlyOutFinished(true);
              setTourCompleted(true);
              audioEngine.playRelicUnlock();
            }
          }
        }
        for (const cl of clouds) {
          cl.xNorm -= (scrollSpeed + 0.06) * dt;
          if (cl.xNorm < -0.15) {
            cl.xNorm = 1.2 + Math.random() * 0.35;
            cl.yNorm = 0.16 + Math.random() * 0.65;
          }
          if (
            invuln <= 0 &&
            Math.abs(cl.xNorm - planeXNorm) < 0.065 &&
            Math.abs(cl.yNorm - planeYNorm) < 0.1
          ) {
            invuln = 1.0;
            audioEngine.playUiClick();
          }
        }
      }

      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = cachedFlySky ?? '#09051D';
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let s = 0; s < 42; s++) {
        const sx = (((s * 181 - t * 65) % w) + w) % w;
        const sy = (s * 53) % (h * 0.72);
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.35 + 0.5 * Math.sin(t * 2 + s)).toFixed(2)})`;
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }

      // Horizon clouds below
      ctx.fillStyle = 'rgba(24, 15, 48, 0.85)';
      ctx.fillRect(0, h * 0.9, w, h * 0.12);

      // Golden Heritage Rings
      for (const ring of rings) {
        if (ring.collected) continue;
        const rx = ring.xNorm * w;
        const ry = ring.yNorm * h;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 14, 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FAF5EE';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ring.label, rx, ry - 30);
      }

      // Red Eclipse Storm Clouds
      for (const cl of clouds) {
        const cx = cl.xNorm * w;
        const cy = cl.yNorm * h;
        ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.arc(cx - 14, cy + 4, 13, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy + 4, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Player Plane MX-1102
      const px = planeXNorm * w;
      const py = planeYNorm * h;
      if (invuln <= 0 || Math.floor(t * 14) % 2 === 0) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(steer * 0.18);
        ctx.scale(scaleUnit * 0.9, scaleUnit * 0.9);
        ctx.fillStyle = '#EC4899';
        ctx.beginPath();
        ctx.moveTo(-45, 0);
        ctx.lineTo(-62, -26);
        ctx.lineTo(-40, -26);
        ctx.lineTo(-26, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FAF5EE';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-50, -6, 108, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-44, 7, 94, 4);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(32, -2, 16, 8);
        ctx.restore();
      }

      if (markedDone) {
        ctx.fillStyle = 'rgba(16, 10, 38, 0.9)';
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(w * 0.5 - 165, 22, 330, 56, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6EE7B7';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('¡Bienvenidos a México, Don Cempa!', w * 0.5, 46);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('6/6 Heritage Rings Cleared · MX-1102 Arrived', w * 0.5, 66);
      }

      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [stageMode, flyOutReplayKey]);

  const advanceTourLine = () => {
    audioEngine.playUiClick();
    if (lineIndex + 1 >= lines.length) {
      setSceneFinished(true);
      setTourCompleted(true);
      setFlightNotificationVisible(true);
      audioEngine.playMarigoldPickup(6);
    } else {
      setLineIndex((i) => i + 1);
    }
  };

  const replayGlobe = () => {
    audioEngine.playUiClick();
    setSceneFinished(false);
    setStageMode('tour');
    setLineIndex(0);
    setAutoPlay(true);
    setGlobeReplayKey((k) => k + 1);
  };

  const returnToAirportToBoard = () => {
    audioEngine.playUiClick();
    setFloor(1);
    floorRef.current = 1;
    playerXRef.current = 560;
    playerDepthRef.current = 14;
    playerFacingRef.current = 1;
    setTourCompleted(true);
    setFlightNotificationVisible(true);
    setAirportBubble(null);
    setStageMode('airport');
  };

  const replayAirportAdventure = () => {
    audioEngine.playUiClick();
    setFloor(1);
    floorRef.current = 1;
    playerXRef.current = 185;
    playerDepthRef.current = 14;
    playerFacingRef.current = 1;
    setTalkedToAnas(false);
    setHasBrochure(false);
    setTourCompleted(false);
    setFlightNotificationVisible(false);
    setFlyOutFinished(false);
    setSceneFinished(false);
    setAirportBubble({
      characterId: 'anas',
      speakerName: 'Anas · Terminal Gatekeeper',
      speakerRole: 'Terminal Astral · Concourse 1F',
      accentColor: '#3B82F6',
      text: 'Midnight Express MX-1102 stands grounded under El Rey’s obsidian shadow. Our Sealed Heritage Brochure vanished somewhere in the Upper Sky Lounge—seek me at my gate desk once you enter the hall.',
      translation: 'Terminal Astral · Concourse 1F',
    });
    setStageMode('airport');
  };

  // Atmospheric in-world status (no explicit step spoilers)
  const airportObjectiveText = useMemo(() => {
    if (tourCompleted) {
      return 'Runway A1 Cleared · Flight MX-1102 Awaiting Departure';
    }
    if (hasBrochure) {
      return 'Sealed Heritage Brochure Recovered';
    }
    if (!talkedToAnas) {
      return 'Terminal Astral · Concourse Hall';
    }
    return floor === 1
      ? 'Archive Missing · Sky Lounge Closed on Concourse Level'
      : '2F Sky Lounge · Heritage Archive Hall';
  }, [tourCompleted, talkedToAnas, hasBrochure, floor]);

  const airportInteractLabel = useMemo(() => {
    if (nearTarget === 'anas') {
      return hasBrochure && !tourCompleted ? 'Present Brochure' : 'Speak with Anas';
    }
    if (nearTarget === 'elevator') return `Lift → ${floor === 1 ? '2F' : '1F'}`;
    if (nearTarget === 'brochure') return 'Claim Brochure';
    if (nearTarget === 'kiosk_traditions') return 'Read Traditions';
    if (nearTarget === 'kiosk_timeline') return 'Read Timeline';
    if (nearTarget === 'gate') {
      return tourCompleted ? 'Board MX-1102' : 'Inspect Gate A1';
    }
    return null;
  }, [nearTarget, hasBrochure, tourCompleted, floor]);

  return (
    <div className="fixed inset-0 z-30 bg-[#070414]/92 flex items-center justify-center p-0 sm:p-3">
      <div className="coco-panel coco-ornate w-full max-w-[1200px] h-[100dvh] sm:h-[94dvh] flex flex-col rounded-none overflow-hidden">
        {/* TOP HEADER BAR */}
        <div className="shrink-0 bg-[#100824] border-b-[3px] border-[#090612] px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {stageMode === 'fly_out' ? (
              <PlaneTakeoff className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : stageMode === 'airport' ? (
              <Building2 className="w-5 h-5 text-amber-300 shrink-0" />
            ) : (
              <Globe2 className="w-5 h-5 text-sky-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-crest text-xs sm:text-base font-bold text-[#FAF5EE] truncate">
                  {stageMode === 'airport'
                    ? 'Terminal Astral · MX-1102'
                    : stageMode === 'fly_out'
                      ? `Flight MX-1102 · Rings ${flyRingsCollected}/6`
                      : scene.title}
                </h2>
                {(isRelicEarned || tourCompleted || sceneFinished) && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded-none bg-emerald-950 border border-[#090612] text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Sealed
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono-num text-amber-200/75 hidden sm:block">
                {stageMode === 'airport'
                  ? `Level ${floor}F · ${airportObjectiveText}`
                  : scene.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {stageMode === 'airport' && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setAirportBubble(null);
                  setFlyRingsCollected(0);
                  setFlyOutFinished(false);
                  setStageMode('fly_out');
                }}
                className="coco-btn min-h-[38px] px-2.5 py-1 rounded-none text-[11px] font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
              >
                <PlaneTakeoff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Fly MX-1102</span>
              </button>
            )}
            <button
              onClick={onClose}
              title="Exit"
              className="coco-btn min-h-[38px] min-w-[38px] p-2 rounded-none bg-rose-950 text-rose-200 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* UPPER UNOBSTRUCTED GAME / ANIMATION VIEWPORT */}
        <div className="flex-1 min-h-0 relative bg-[#08041A] overflow-hidden">
          {stageMode === 'airport' ? (
            <div className="w-full h-full relative">
              <canvas
                ref={airportCanvasRef}
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const { scaleUnit, groundY } = canvasMetricsRef.current;
                  const worldX = camXRef.current + (e.clientX - rect.left) / scaleUnit;
                  const gY = groundY / scaleUnit;
                  const worldY = (e.clientY - rect.top) / scaleUnit;
                  const targetDepth = Math.max(-14, Math.min(54, worldY - (gY - 56)));

                  const currentNear = nearTargetRef.current;
                  const landmarkX =
                    currentNear === 'anas'
                      ? ANAS_X
                      : currentNear === 'elevator'
                        ? ELEVATOR_X
                        : currentNear === 'brochure'
                          ? BROCHURE_X
                          : currentNear === 'kiosk_traditions'
                            ? KIOSK_TRADITIONS_X
                            : currentNear === 'kiosk_timeline'
                              ? KIOSK_TIMELINE_X
                              : currentNear === 'gate'
                                ? GATE_X
                                : null;
                  if (landmarkX !== null && Math.abs(worldX - landmarkX) < 42 && worldY <= gY + 12) {
                    handleAirportInteract();
                    return;
                  }

                  if (airportBubbleRef.current) {
                    setAirportBubble(null);
                  }
                  walkTargetRef.current = {
                    x: Math.max(75, Math.min(AIRPORT_WORLD_W - 85, worldX)),
                    depth: targetDepth,
                  };
                }}
                onPointerMove={(e) => {
                  if (e.buttons <= 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const { scaleUnit, groundY } = canvasMetricsRef.current;
                  const worldX = camXRef.current + (e.clientX - rect.left) / scaleUnit;
                  const gY = groundY / scaleUnit;
                  const worldY = (e.clientY - rect.top) / scaleUnit;
                  const targetDepth = Math.max(-14, Math.min(54, worldY - (gY - 56)));
                  if (airportBubbleRef.current) {
                    setAirportBubble(null);
                  }
                  walkTargetRef.current = {
                    x: Math.max(75, Math.min(AIRPORT_WORLD_W - 85, worldX)),
                    depth: targetDepth,
                  };
                }}
                className="w-full h-full block touch-none cursor-pointer"
              />

              {/* Compact Top-Left Status Plaque */}
              <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-1.5">
                <div className="coco-panel px-2.5 py-1 rounded-none text-[11px] font-mono-num font-bold text-amber-100 flex items-center gap-1.5">
                  <span>{floor === 1 ? '1F Concourse' : '2F Sky Lounge'}</span>
                  <span className="text-amber-300/40">·</span>
                  <span className={hasBrochure ? 'text-emerald-300' : 'text-amber-200/85'}>
                    {hasBrochure ? 'Brochure ✓' : 'Brochure Lost'}
                  </span>
                </div>
              </div>

              {flightNotificationVisible && (
                <div className="pointer-events-auto absolute top-2 right-2 max-w-[210px] sm:max-w-md coco-panel coco-ornate px-2.5 py-1.5 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-300 shrink-0 ui-icon-wiggle" />
                  <div className="text-[10px] sm:text-xs leading-tight text-[#FAF5EE]">
                    <div className="font-mono-num font-bold text-emerald-300">MX-1102 Cleared</div>
                  </div>
                </div>
              )}

              {/* Floating Airport Dialogue (NEVER crushes canvas on mobile!) */}
              {airportBubble && (
                <div className="pointer-events-none absolute bottom-2 inset-x-2 z-20 flex justify-center">
                  <DialogueTextbox
                    characterId={airportBubble.characterId}
                    speakerName={airportBubble.speakerName}
                    speakerRole={airportBubble.speakerRole}
                    text={airportBubble.text}
                    translation={airportBubble.translation}
                    accentColor={airportBubble.accentColor}
                    charDelayMs={24}
                    showAdvanceArrow={!airportBubble.onConfirmAction}
                    onAdvance={() => {
                      if (airportBubble.onConfirmAction) {
                        airportBubble.onConfirmAction();
                      } else {
                        setAirportBubble(null);
                      }
                    }}
                    topRightActions={
                      <button
                        type="button"
                        onClick={() => setAirportBubble(null)}
                        title="Close Message"
                        className="coco-btn p-1 rounded-none text-[#FAF5EE] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    }
                  />
                </div>
              )}
            </div>
          ) : stageMode === 'fly_out' ? (
            <div className="w-full h-full relative">
              <canvas
                ref={flyOutCanvasRef}
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const yNorm = (e.clientY - rect.top) / rect.height;
                  flyPlaneYNormRef.current = Math.max(0.14, Math.min(0.84, yNorm));
                }}
                onPointerMove={(e) => {
                  if (e.buttons > 0) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const yNorm = (e.clientY - rect.top) / rect.height;
                    flyPlaneYNormRef.current = Math.max(0.14, Math.min(0.84, yNorm));
                  }
                }}
                className="w-full h-full block touch-none cursor-ns-resize"
              />
            </div>
          ) : activeAct === 0 ? (
            <div className="w-full h-full relative">
              <div ref={threeMountRef} className="w-full h-full" />
              <div className="pointer-events-none absolute top-2 left-2 coco-panel px-2.5 py-1 rounded-none text-xs font-mono-num font-bold text-sky-200">
                {globePhaseTag === 'spinning' && 'Charting Night Hemisphere...'}
                {globePhaseTag === 'locked' && 'Target Locked: Mexico (23° N, 102° W)'}
                {globePhaseTag === 'zooming' && 'Descending into Mexico...'}
              </div>
            </div>
          ) : (
            <canvas ref={canvas2dRef} className="w-full h-full block" />
          )}
        </div>

        {/* BOTTOM DOCK */}
        <div className="shrink-0 bg-[#120A24] border-t-[3px] border-[#090612] px-2.5 py-1.5 flex flex-col items-center gap-1.5">
          {stageMode === 'airport' ? (
            <div className="w-full flex items-center justify-between gap-2 max-w-4xl touch-none">
              <MobileArrowPad
                size="compact"
                onMove={(x, z) => {
                  touchDirXRef.current = x;
                  touchDirYRef.current = z;
                  if (Math.abs(x) > 0.05 || Math.abs(z) > 0.05) {
                    walkTargetRef.current = null;
                    if (airportBubbleRef.current) {
                      setAirportBubble(null);
                    }
                  }
                }}
              />

              <div className="flex items-center gap-2">
                {airportBubble?.actionLabel && airportBubble.onConfirmAction ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      airportBubble.onConfirmAction?.();
                    }}
                    className="coco-cta min-h-[48px] flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{airportBubble.actionLabel}</span>
                    <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                      E
                    </span>
                  </button>
                ) : airportInteractLabel ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleAirportInteract();
                    }}
                    className="coco-cta min-h-[48px] flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {nearTarget === 'gate' && tourCompleted && (
                      <PlaneTakeoff className="w-4 h-4" />
                    )}
                    <span>{airportInteractLabel}</span>
                    <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                      E
                    </span>
                  </button>
                ) : (
                  <span className="text-[11px] font-mono-num font-semibold text-amber-200/80 text-right px-1">
                    {airportObjectiveText}
                  </span>
                )}
              </div>
            </div>
          ) : stageMode === 'fly_out' ? (
            flyOutFinished ? (
              <div className="w-full flex flex-wrap items-center justify-center gap-2 py-1">
                <span className="text-xs font-bold text-emerald-300">
                  Flight MX-1102 Arrived!
                </span>
                {!isRelicEarned && (
                  <button
                    type="button"
                    onClick={() => onCompleteDialogueQuest(npc.id)}
                    className="coco-cta min-h-[44px] flex items-center gap-1.5 px-4 py-1.5 rounded-none text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Claim Social Studies Seal</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={startBriefingTour}
                  className="coco-btn min-h-[44px] flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold cursor-pointer"
                >
                  <Globe2 className="w-4 h-4 text-sky-300" />
                  <span>3D Atlas & Tour</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="coco-btn min-h-[44px] px-4 py-1.5 rounded-none text-xs font-bold cursor-pointer"
                >
                  Return to Plaza
                </button>
              </div>
            ) : (
              <div className="w-full flex items-center justify-between gap-2 max-w-4xl touch-none">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      e.currentTarget.blur();
                      flySteerPtrRef.current = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      flySteerDirRef.current = -1;
                    }}
                    onPointerUp={(e) => {
                      if (flySteerPtrRef.current === null || e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onPointerCancel={(e) => {
                      if (flySteerPtrRef.current === null || e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onPointerLeave={(e) => {
                      if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onLostPointerCapture={() => {
                      flySteerPtrRef.current = null;
                      flySteerDirRef.current = 0;
                    }}
                    className="coco-btn min-w-[78px] min-h-[48px] flex items-center justify-center gap-1 px-3 py-2 font-bold text-xs cursor-pointer"
                  >
                    <ArrowUp className="w-5 h-5 text-amber-300" />
                    <span>CLIMB</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      e.currentTarget.blur();
                      flySteerPtrRef.current = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      flySteerDirRef.current = 1;
                    }}
                    onPointerUp={(e) => {
                      if (flySteerPtrRef.current === null || e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onPointerCancel={(e) => {
                      if (flySteerPtrRef.current === null || e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onPointerLeave={(e) => {
                      if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerId === flySteerPtrRef.current) {
                        flySteerPtrRef.current = null;
                        flySteerDirRef.current = 0;
                      }
                    }}
                    onLostPointerCapture={() => {
                      flySteerPtrRef.current = null;
                      flySteerDirRef.current = 0;
                    }}
                    className="coco-btn min-w-[78px] min-h-[48px] flex items-center justify-center gap-1 px-3 py-2 font-bold text-xs cursor-pointer"
                  >
                    <ArrowDown className="w-5 h-5 text-amber-300" />
                    <span>DIVE</span>
                  </button>
                </div>
                <span className="text-[11px] font-mono-num text-amber-200/85 text-right">
                  <span className="sm:hidden">Steer or drag plane through 6 Golden Rings! ({flyRingsCollected}/6)</span>
                  <span className="hidden sm:inline">W/S or ↑/↓ or Drag Plane · 6 Golden Rings ({flyRingsCollected}/6)</span>
                </span>
              </div>
            )
          ) : (
            <>
              {!sceneFinished && currentLine && (
                <DialogueTextbox
                  characterId={currentLine.speakerId}
                  speakerName={currentLine.speakerLabel}
                  speakerRole={activeMember?.role}
                  text={currentLine.text}
                  translation={currentLine.translation}
                  accentColor={activeMember?.accentColor ?? npc.accentColor}
                  badgeText={`${currentLine.actLabel ?? 'Tour'} · ${lineIndex + 1}/${lines.length}`}
                  charDelayMs={28}
                  voiceHz={activeMember?.chirpBaseHz ?? npc.chirpBaseHz}
                  onAdvance={advanceTourLine}
                  onReplayVoice={() =>
                    audioEngine.speakDialogue(
                      currentLine.text,
                      activeMember?.chirpBaseHz ?? npc.chirpBaseHz,
                      activeMember?.voicePitch ?? npc.voicePitch,
                      Math.min(0.92, npc.voiceRate),
                      npc.speechLang
                    )
                  }
                />
              )}

              {sceneFinished ? (
                <div className="coco-panel coco-ornate flex flex-wrap items-center justify-center gap-2.5 rounded-none px-4 py-2.5">
                  <Bell className="w-5 h-5 text-emerald-400 shrink-0 ui-icon-wiggle" />
                  <span className="text-xs sm:text-sm font-bold text-emerald-200 mr-1">
                    Briefing Recorded — Flight MX-1102 Ready at Gate A1.
                  </span>
                  <button
                    onClick={returnToAirportToBoard}
                    className="coco-cta min-h-[44px] flex items-center gap-1.5 px-4 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PlaneTakeoff className="w-4 h-4" />
                    <span>Return to Gate A1 →</span>
                  </button>
                  {!isRelicEarned && (
                    <button
                      onClick={() => onCompleteDialogueQuest(npc.id)}
                      className="coco-btn min-h-[44px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Claim Seal Now</span>
                    </button>
                  )}
                  <button
                    onClick={replayGlobe}
                    className="coco-btn min-h-[44px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                    <span>Replay Atlas</span>
                  </button>
                </div>
              ) : (
                <div className="coco-panel rounded-none px-3 py-2 flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={replayGlobe}
                    className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Globe</span>
                  </button>

                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      setAutoPlay((p) => !p);
                    }}
                    className="coco-cta flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{autoPlay ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      setLineIndex((i) => Math.max(0, i - 1));
                    }}
                    disabled={lineIndex === 0}
                    className="coco-btn flex items-center gap-1 px-3 py-1.5 rounded-none disabled:opacity-45 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-none bg-[#120B24] text-amber-300 border-2 border-[#090612]">
                    {lineIndex + 1} / {lines.length}
                  </span>

                  <button
                    onClick={advanceTourLine}
                    className="coco-cta flex items-center gap-1 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{lineIndex + 1 >= lines.length ? 'Finish' : 'Next'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
