import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Swords } from 'lucide-react';
import { BossOverlay } from './components/BossOverlay';
import { DialogueModal } from './components/DialogueModal';
import { HudOverlay } from './components/HudOverlay';
import { CalaveraCrestIcon, PixelBookIcon, PixelCrownIcon, PixelFlameIcon } from './components/Icons';
import { MasteryModal } from './components/MasteryModal';
import { PetsShopModal } from './components/PetsShopModal';
import { QuestChallengeModal } from './components/QuestChallengeModal';
import { SideQuestModal } from './components/SideQuestModal';
import { SubjectClearCutscene } from './components/SubjectClearCutscene';
import { SubjectStudioModal } from './components/SubjectStudioModal';
import { TitleScreen } from './components/TitleScreen';
import { BOSS_CUTSCENE_TIMINGS } from './data/cutsceneTimings';
import { NPC_PROFILES, QUEST_NODES } from './data/projectContent';
import { PETS_CATALOG, PetId, computePlayerProgress } from './data/petsAndMastery';
import { SIDE_QUESTS } from './data/sideQuests';
import { GameEngine } from './engine/GameEngine';
import { audioEngine } from './engine/audioEngine';
import { BossStateSnapshot, GamePhase, MusicStage, QuestNodeDef, SideQuestId, SubjectId, TelemetrySnapshot } from './types/game';
import { downloadWholeGameHtml } from './utils/downloadWholeGameHtml';

const INITIAL_TELEMETRY: TelemetrySnapshot = {
  currentRoom: 'outside',
  playerX: 0,
  playerY: 0,
  playerZ: 14,
  playerYaw: Math.PI,
  camYaw: 0,
  shiftLock: false,
  onMathBridge: false,
  mathX: null,
  mathY: null,
  activeSegment: null,
  nearbyNpcId: null,
  nearbySideQuestId: null,
  nearbyQuestNode: null,
  nearbyDoor: null,
  nearMainAltar: false,
  autoTracing: false,
  tutorialPlaying: false,
  tutorialPhase: null,
  tutorialProgress: 0,
  tutorialMathX: null,
  marigoldsCollected: 0,
  totalMarigolds: 36,
  marigoldPositions: [],
};

const INITIAL_BOSS_STATE: BossStateSnapshot = {
  active: false,
  stage: 'idle',
  submergeProgress: 0,
  bossHp: 300,
  bossMaxHp: 300,
  playerHp: 100,
  playerMaxHp: 100,
  swordInfused: false,
  minionsAlive: 0,
  minionsDefeated: 0,
  armyTotal: 12,
  bossSeatedOnThrone: true,
  statusHint: null,
  cutsceneTime: 0,
  bossDefeatedOnce: false,
  playerHurtFlash: 0,
  shiftLock: false,
  comboStep: 0,
  styleCombo: 0,
  dashCooldownRatio: 0,
  lastHitText: null,
  bossPhaseLabel: 'THRONE SIEGE',
  bossStunned: false,
  impactFrameMode: 'none',
  refusalSubPhase: null,
  ascensionPhase: null,
  mapDestroyed: false,
  onLavaHazard: false,
  throwClimaxResult: null,
  throwAttempts: 0,
  memoryRealm: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);
  const [activeQuestId, setActiveQuestId] = useState<SubjectId>('math');
  const [completedNodeIds, setCompletedNodeIds] = useState<Set<string>>(() => new Set());
  const [completedRelics, setCompletedRelics] = useState<Set<SubjectId>>(() => new Set());
  const [questBanner, setQuestBanner] = useState<string | null>(null);
  const [dialogueNpcId, setDialogueNpcId] = useState<SubjectId | null>(null);
  const [activeChallengeNode, setActiveChallengeNode] = useState<QuestNodeDef | null>(null);
  const [studioTab, setStudioTab] = useState<SubjectId | 'guide' | null>(null);
  const [topModal, setTopModal] = useState<'pets' | 'mastery' | null>(null);
  const [activeSideQuestId, setActiveSideQuestId] = useState<SideQuestId | null>(null);
  const [completedSideQuests, setCompletedSideQuests] = useState<Set<SideQuestId>>(() => new Set());
  const [coins, setCoins] = useState<number>(45);
  const [ownedPets, setOwnedPets] = useState<Set<PetId>>(() => new Set());
  const [equippedPet, setEquippedPet] = useState<PetId | null>(null);
  const [bossState, setBossState] = useState<BossStateSnapshot>(INITIAL_BOSS_STATE);
  const bossDefeatedOnceRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [engineRetryKey, setEngineRetryKey] = useState(0);
  const [downloadingGameHtml, setDownloadingGameHtml] = useState(false);
  const [cutsceneSubjectId, setCutsceneSubjectId] = useState<SubjectId | null>(null);
  const [pendingBossAfterCutscene, setPendingBossAfterCutscene] = useState(false);
  const [cutsceneReplayOnly, setCutsceneReplayOnly] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.matchMedia?.('(pointer: coarse)')?.matches ||
        (navigator.maxTouchPoints ?? 0) > 0 ||
        window.innerWidth < 768
    );
  });

  const showBanner = useCallback((msg: string) => {
    setQuestBanner(msg);
    setTimeout(() => {
      setQuestBanner((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const readySubjectCount = NPC_PROFILES.filter(
    (n) => Boolean(n.dialogueScene?.lines.length) || QUEST_NODES.some((q) => q.subjectId === n.id)
  ).length;
  const allSubjectsCompleted = readySubjectCount > 0 && completedRelics.size >= readySubjectCount;
  const allSubjectsCompletedRef = useRef(false);
  allSubjectsCompletedRef.current = allSubjectsCompleted;

  const progress = useMemo(
    () =>
      computePlayerProgress({
        marigoldsCollected: telemetry.marigoldsCollected,
        totalMarigolds: telemetry.totalMarigolds,
        completedNodeIds,
        completedRelics,
      }),
    [
      telemetry.marigoldsCollected,
      telemetry.totalMarigolds,
      completedNodeIds,
      completedRelics,
    ]
  );

  const unlockSubjectRelic = useCallback(
    (subjectId: SubjectId) => {
      setCompletedRelics((relPrev) => {
        if (relPrev.has(subjectId)) return relPrev;
        const relNext = new Set(relPrev);
        relNext.add(subjectId);
        setCoins((c) => c + 120);
        const allReadyDone = readySubjectCount > 0 && relNext.size >= readySubjectCount;
        engineRef.current?.markRelicCompleted(subjectId, allReadyDone);

        setDialogueNpcId(null);
        engineRef.current?.setActiveDialogueNpc(null);
        setStudioTab(null);
        setTopModal(null);
        setActiveChallengeNode(null);
        setActiveSideQuestId(null);
        setCutsceneReplayOnly(false);
        setCutsceneSubjectId(subjectId);

        if (allReadyDone) {
          audioEngine.playRelicUnlock();
          setPendingBossAfterCutscene(true);
          showBanner('All Six Living Ofrenda Pieces United! Witness the Finale!');
        } else {
          audioEngine.playRelicUnlock();
          const npc = NPC_PROFILES.find((n) => n.id === subjectId);
          showBanner(
            `Piece Restored · ${npc?.questTitle ?? subjectId} (+120 Coins) · ${relNext.size}/${readySubjectCount} Seals`
          );
        }
        return relNext;
      });
    },
    [showBanner, readySubjectCount]
  );

  const handleQuestNodeCompleted = useCallback(
    (node: QuestNodeDef) => {
      setCompletedNodeIds((prev) => {
        if (prev.has(node.id)) return prev;
        const next = new Set(prev);
        next.add(node.id);
        setCoins((c) => c + 35);

        const subjectNodes = QUEST_NODES.filter((q) => q.subjectId === node.subjectId);
        const allSubjectDone = subjectNodes.every((q) => next.has(q.id));

        if (allSubjectDone) {
          unlockSubjectRelic(node.subjectId);
        } else {
          const doneCount = subjectNodes.filter((q) => next.has(q.id)).length;
          showBanner(`${node.label} (${doneCount}/${subjectNodes.length}) · +35 Coins`);
        }

        return next;
      });
    },
    [showBanner, unlockSubjectRelic]
  );

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: GameEngine;
    try {
      engine = new GameEngine(mount, {
        onTelemetry: (snap) => setTelemetry(snap),
        onMarigoldPickup: () => {
          setCoins((c) => c + 15);
        },
        onInteractNpc: (npcId) => {
          setDialogueNpcId(npcId);
          engine.setActiveDialogueNpc(npcId);
        },
        onInteractSideQuest: (sqId) => {
          audioEngine.playUiClick();
          setActiveSideQuestId(sqId);
        },
        onDoorLocked: () => {
          showBanner('Classroom Locked · Challenge and defeat your current Period teacher first!');
        },
        onOpenQuestChallenge: (node) => {
          setActiveChallengeNode(node);
        },
        onQuestNodeCompleted: handleQuestNodeCompleted,
        onTutorialComplete: () => {
          showBanner('Don Cempa enters Pueblo de los Muertos!');
        },
        onEnterBossFight: () => {
          if (!allSubjectsCompletedRef.current) {
            showBanner(`Complete all ${readySubjectCount} subjects first before facing El Rey Calavera!`);
            return;
          }
          audioEngine.playBossRoar();
          setDialogueNpcId(null);
          setStudioTab(null);
          setTopModal(null);
          setActiveChallengeNode(null);
          setActiveSideQuestId(null);
          engine.startBossFight();
        },
        onBossStateChange: (snap) => {
          setBossState(snap);
        },
        onBossVictoryComplete: () => {
          audioEngine.playVictoryAltar();
          if (!bossDefeatedOnceRef.current) {
            bossDefeatedOnceRef.current = true;
            setCoins((c) => c + 300);
            showBanner('El Rey Calavera Vanquished! The Six Seals Shine! (+300 Coins)');
          } else {
            showBanner('Dawn breaks once more above the Volcanic Caldera!');
          }
        },
      });
      setContextLost(false);
    } catch {
      setContextLost(true);
      return;
    }
    engineRef.current = engine;

    const canvas = mount.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleQuestNodeCompleted, showBanner, engineRetryKey]);

  useEffect(() => {
    engineRef.current?.setPhase(phase);
  }, [phase]);

  useEffect(() => {
    engineRef.current?.setModalOpen(
      Boolean(studioTab || activeChallengeNode || topModal || activeSideQuestId || cutsceneSubjectId)
    );
  }, [studioTab, activeChallengeNode, topModal, activeSideQuestId, cutsceneSubjectId]);

  useEffect(() => {
    engineRef.current?.setActiveDialogueNpc(dialogueNpcId);
  }, [dialogueNpcId]);

  useEffect(() => {
    engineRef.current?.setEquippedPet(equippedPet);
  }, [equippedPet]);

  const handleFinishSubjectCutscene = useCallback(() => {
    setCutsceneSubjectId(null);
    setCutsceneReplayOnly(false);
    if (pendingBossAfterCutscene) {
      setPendingBossAfterCutscene(false);
      audioEngine.playBossRoar();
      showBanner('Look up at the School Roof — El Rey Calavera descends!');
      engineRef.current?.startBossFight();
    }
  }, [pendingBossAfterCutscene, showBanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (
          phase === 'playing' &&
          !bossState.active &&
          !telemetry.tutorialPlaying &&
          !dialogueNpcId &&
          !studioTab &&
          !activeChallengeNode &&
          !activeSideQuestId &&
          !cutsceneSubjectId
        ) {
          e.preventDefault();
          audioEngine.playUiClick();
          setTopModal((prev) => (prev === 'mastery' ? null : 'mastery'));
        }
        return;
      }
      if (e.code !== 'Escape') return;
      if (cutsceneSubjectId) {
        handleFinishSubjectCutscene();
      } else if (telemetry.tutorialPlaying) {
        engineRef.current?.stopTutorial();
      } else if (activeSideQuestId) {
        setActiveSideQuestId(null);
      } else if (topModal) {
        setTopModal(null);
      } else if (activeChallengeNode) {
        setActiveChallengeNode(null);
      } else if (studioTab) {
        setStudioTab(null);
      } else if (dialogueNpcId) {
        setDialogueNpcId(null);
        engineRef.current?.setActiveDialogueNpc(null);
      } else if (phase === 'playing') {
        setPhase('paused');
      } else if (phase === 'paused') {
        setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    bossState.active,
    telemetry.tutorialPlaying,
    activeSideQuestId,
    topModal,
    dialogueNpcId,
    studioTab,
    activeChallengeNode,
    cutsceneSubjectId,
    handleFinishSubjectCutscene,
  ]);

  useEffect(() => {
    const unlock = () => audioEngine.unlockAndStartMusic();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!bossState.active) {
      audioEngine.setCutsceneMusicLevel(1, 22000);
    }

    let stage: MusicStage = 'plaza';
    if (phase === 'title') {
      stage = 'title';
    } else if (bossState.active) {
      const ct = bossState.cutsceneTime;
      if (bossState.stage === 'pre_cutscene' || bossState.stage === 'submerging') {
        stage = 'boss_pre_panic';
      } else if (bossState.stage === 'memory_realm') {
        stage = 'memory_realm';
      } else if (bossState.stage === 'defeat') {
        stage = 'lament';
      } else if (bossState.stage === 'refused_ascension') {
        stage =
          bossState.refusalSubPhase === 'refused_text' ||
          bossState.refusalSubPhase === 'restitch' ||
          bossState.refusalSubPhase === 'ascension'
            ? 'boss_ascension'
            : 'flashback';
      } else if (
        bossState.stage === 'ignition_stomp_cutscene' ||
        bossState.stage === 'throw_climax'
      ) {
        stage = 'boss_ascension';
      } else if (bossState.stage === 'finisher_cutscene') {
        if (ct < BOSS_CUTSCENE_TIMINGS.FINISHER_DEATH_PAUSE_END) {
          stage = 'boss_ascension';
        } else if (ct < BOSS_CUTSCENE_TIMINGS.FINISHER_PRE_BACKSTORY_PAUSE_END) {
          stage = 'victory';
        } else if (ct < BOSS_CUTSCENE_TIMINGS.FINISHER_POST_BACKSTORY_PAUSE_END) {
          stage = 'lament';
        } else {
          stage = 'victory';
        }
      } else if (
        bossState.stage === 'combat' &&
        (bossState.swordInfused || bossState.mapDestroyed)
      ) {
        stage = 'boss_ascension';
      } else {
        stage = 'boss';
      }
    } else if (cutsceneSubjectId !== null) {
      stage = 'subject_cutscene';
    } else if (activeSideQuestId !== null) {
      stage = 'side_quest';
    } else if (telemetry.tutorialPlaying) {
      if (telemetry.tutorialPhase === 'omar_math' || telemetry.tutorialPhase === 'thank_omar') {
        stage = 'math';
      } else if (telemetry.tutorialPhase === 'french_booth') {
        stage = 'french';
      } else {
        stage = 'plaza';
      }
    } else if (
      dialogueNpcId === 'math' ||
      studioTab === 'math' ||
      telemetry.onMathBridge ||
      telemetry.currentRoom === 'math' ||
      activeChallengeNode?.subjectId === 'math'
    ) {
      stage = 'math';
    } else if (
      dialogueNpcId === 'english' ||
      studioTab === 'english' ||
      telemetry.currentRoom === 'english' ||
      activeChallengeNode?.subjectId === 'english'
    ) {
      stage = 'english';
    } else if (
      dialogueNpcId === 'chemistry' ||
      studioTab === 'chemistry' ||
      telemetry.currentRoom === 'chemistry' ||
      activeChallengeNode?.subjectId === 'chemistry'
    ) {
      stage = 'chemistry';
    } else if (
      dialogueNpcId === 'french' ||
      studioTab === 'french' ||
      telemetry.currentRoom === 'french' ||
      activeChallengeNode?.subjectId === 'french'
    ) {
      stage = 'french';
    } else if (
      dialogueNpcId === 'german' ||
      studioTab === 'german' ||
      telemetry.currentRoom === 'german' ||
      activeChallengeNode?.subjectId === 'german'
    ) {
      stage = 'german';
    } else if (
      dialogueNpcId === 'social_studies' ||
      studioTab === 'social_studies' ||
      telemetry.currentRoom === 'social_studies' ||
      activeChallengeNode?.subjectId === 'social_studies'
    ) {
      stage = 'social_studies';
    } else if (telemetry.currentRoom === 'hallway' || studioTab === 'guide' || topModal !== null) {
      stage = 'hallway';
    } else if (bossState.bossDefeatedOnce) {
      stage = 'victory';
    } else {
      stage = 'plaza';
    }
    audioEngine.setMusicStage(stage);
  }, [
    phase,
    bossState.active,
    bossState.stage,
    bossState.cutsceneTime,
    bossState.refusalSubPhase,
    bossState.swordInfused,
    bossState.mapDestroyed,
    bossState.bossDefeatedOnce,
    cutsceneSubjectId,
    activeSideQuestId,
    telemetry.tutorialPlaying,
    telemetry.tutorialPhase,
    telemetry.onMathBridge,
    telemetry.currentRoom,
    dialogueNpcId,
    studioTab,
    activeChallengeNode,
    topModal,
  ]);

  const handleStart = useCallback(() => {
    audioEngine.unlockAndStartMusic();
    audioEngine.playUiClick();
    if (!engineRef.current) {
      setContextLost(false);
      setEngineRetryKey((k) => k + 1);
    }
    setPhase('playing');
  }, []);

  const handleStartBoss = useCallback(() => {
    if (!allSubjectsCompletedRef.current) {
      showBanner(
        `Complete all ${readySubjectCount} subjects first (${completedRelics.size}/${readySubjectCount}) before facing El Rey Calavera!`
      );
      return;
    }
    audioEngine.unlockAndStartMusic();
    audioEngine.playBossRoar();
    audioEngine.stopSpeech();
    engineRef.current?.stopTutorial();
    engineRef.current?.stopAutoTrace();
    engineRef.current?.setActiveDialogueNpc(null);
    engineRef.current?.setFullscreenOverlay(false);
    engineRef.current?.setModalOpen(false);
    setDialogueNpcId(null);
    setStudioTab(null);
    setTopModal(null);
    setActiveChallengeNode(null);
    setActiveSideQuestId(null);
    setCutsceneSubjectId(null);
    setCutsceneReplayOnly(false);
    setPendingBossAfterCutscene(false);
    setPhase('playing');
    engineRef.current?.setPhase('playing');
    engineRef.current?.startBossFight();
  }, [completedRelics.size, readySubjectCount, showBanner]);

  const handleTalkNpc = useCallback((id: SubjectId) => {
    setActiveQuestId(id);
    setDialogueNpcId(id);
    engineRef.current?.setActiveDialogueNpc(id);
  }, []);

  const handleCloseDialogue = useCallback(() => {
    setDialogueNpcId(null);
    engineRef.current?.setActiveDialogueNpc(null);
    audioEngine.stopSpeech();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleSpeech = useCallback(() => {
    setSpeechEnabled((s) => {
      const next = !s;
      audioEngine.setSpeechEnabled(next);
      audioEngine.playUiClick();
      return next;
    });
  }, []);

  const handleBuyPet = useCallback(
    (petId: PetId) => {
      const pet = PETS_CATALOG.find((p) => p.id === petId);
      if (!pet || ownedPets.has(petId) || coins < pet.price) return;
      audioEngine.playRelicUnlock();
      setCoins((c) => c - pet.price);
      setOwnedPets((prev) => {
        const next = new Set(prev);
        next.add(petId);
        return next;
      });
      setEquippedPet(petId);
      showBanner(`Adopted ${pet.name}! Equipped beside Don Cempa.`);
    },
    [coins, ownedPets, showBanner]
  );

  const handleEquipPet = useCallback(
    (petId: PetId | null) => {
      audioEngine.playUiClick();
      setEquippedPet(petId);
      if (petId) {
        const pet = PETS_CATALOG.find((p) => p.id === petId);
        if (pet) showBanner(`${pet.name} is now following Don Cempa!`);
      }
    },
    [showBanner]
  );

  const activeNpc = dialogueNpcId ? NPC_PROFILES.find((n) => n.id === dialogueNpcId) ?? null : null;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#090711]">
      <div
        ref={canvasMountRef}
        className={
          phase === 'title'
            ? 'invisible pointer-events-none absolute inset-0 w-full h-full'
            : 'absolute inset-0 w-full h-full touch-none select-none'
        }
      />

      {contextLost && phase !== 'title' && (
        <div className="fixed inset-0 z-50 bg-[#090711]/95 flex flex-col items-center justify-center p-6 text-center gap-3">
          <CalaveraCrestIcon animated className="w-12 h-12 text-amber-400" />
          <h2 className="font-display text-2xl font-bold text-[#FAF5EE]">
            3D Graphics Context Restoring
          </h2>
          <p className="text-sm text-[#FAF5EE]/70 max-w-md">
            Your browser paused WebGL rendering. Tap Retry or reload the tab if the plaza does not resume automatically.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setContextLost(false);
                setEngineRetryKey((k) => k + 1);
              }}
              className="coco-cta px-5 py-2 rounded-none text-xs font-bold cursor-pointer"
            >
              Retry 3D Plaza
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="coco-btn px-5 py-2 rounded-none text-xs font-bold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      )}

      {phase === 'title' && (
        <TitleScreen
          onStart={handleStart}
          onOpenGuide={() => setStudioTab('guide')}
          disableHotkeys={Boolean(studioTab || topModal)}
        />
      )}

      {phase === 'playing' && bossState.active && !topModal && !studioTab && (
        <BossOverlay
          bossState={bossState}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => {
            audioEngine.playUiClick();
            engineRef.current?.setTouchInput(0, 0);
            setShowTouchControls((v) => !v);
          }}
          onStartCombat={() => engineRef.current?.beginBossCombat()}
          onSwingSword={() => engineRef.current?.swingSword()}
          onDash={() => engineRef.current?.triggerDodgeDash()}
          onToggleShiftLock={() => engineRef.current?.toggleShiftLock()}
          onJump={() => engineRef.current?.triggerTouchJump()}
          onTouchMove={(x, z) => engineRef.current?.setTouchInput(x, z)}
          onSubmitThrowMultiplier={(stars) => engineRef.current?.submitThrowMultiplier(stars)}
          onRetry={() => {
            audioEngine.playBossRoar();
            engineRef.current?.startBossFight();
          }}
          onAdvanceCutsceneDialogue={() => engineRef.current?.advanceBossCutsceneDialogue()}
          onMemoryAction={() => engineRef.current?.triggerMemoryRealmAction()}
          onSkipCutscene={() => engineRef.current?.skipBossCutscene()}
          onExit={() => engineRef.current?.exitBossFight()}
        />
      )}

      {phase === 'playing' &&
        !bossState.active &&
        !telemetry.tutorialPlaying &&
        !dialogueNpcId &&
        !studioTab &&
        !activeChallengeNode &&
        !activeSideQuestId &&
        !cutsceneSubjectId &&
        !topModal && (
          <HudOverlay
            telemetry={telemetry}
            activeQuestId={activeQuestId}
            completedRelics={completedRelics}
            completedSideQuests={completedSideQuests}
            questBanner={questBanner}
            muted={muted}
            coins={coins}
            progress={progress}
            ownedPetsCount={ownedPets.size}
            equippedPet={equippedPet}
            onSelectQuest={(id) => setActiveQuestId(id)}
            onToggleMute={handleToggleMute}
            onTalkNpc={handleTalkNpc}
            onOpenSideQuest={(id) => {
              audioEngine.playUiClick();
              setActiveSideQuestId(id);
            }}
            onActivateQuestNode={(node) => engineRef.current?.triggerQuestNodeInteraction(node)}
            onEnterDoor={() => engineRef.current?.enterNearbyDoor()}
            onTeleportOutside={() => {
              audioEngine.playUiClick();
              engineRef.current?.teleportToOutside();
            }}
            onTeleportHallway={() => {
              audioEngine.playUiClick();
              engineRef.current?.teleportToHallway();
            }}
            onTeleportNpc={(id) => {
              audioEngine.playUiClick();
              engineRef.current?.teleportToNpc(id);
            }}
            onStopAutoTrace={() => engineRef.current?.stopAutoTrace()}
            onOpenGuide={() => setStudioTab('guide')}
            onOpenPetsShop={() => {
              audioEngine.playUiClick();
              setTopModal('pets');
            }}
            onOpenMastery={() => {
              audioEngine.playUiClick();
              setTopModal('mastery');
            }}
            onToggleShiftLock={() => engineRef.current?.toggleShiftLock()}
            onPause={() => setPhase('paused')}
            onStartBoss={handleStartBoss}
            showTouchControls={showTouchControls}
            onToggleTouchControls={() => {
              audioEngine.playUiClick();
              engineRef.current?.setTouchInput(0, 0);
              setShowTouchControls((v) => !v);
            }}
            onTouchMove={(x, z) => engineRef.current?.setTouchInput(x, z)}
            onTouchJump={() => engineRef.current?.triggerTouchJump()}
          />
        )}

      {phase === 'paused' && (
        <div className="fixed inset-0 z-30 bg-[#090612]/90 flex items-center justify-center p-2.5 sm:p-6">
          <div className="coco-panel coco-ornate w-full max-w-md max-h-[92dvh] overflow-y-auto studio-scroll rounded-none text-center">
            <div className="p-3.5 sm:p-6 space-y-3 sm:space-y-4">
              <div>
                <CalaveraCrestIcon animated className="w-8 h-8 text-amber-300 mx-auto mb-1.5" />
                <div className="text-[10px] font-mono-num uppercase tracking-[0.26em] text-amber-300">
                  Pueblo de los Muertos
                </div>
                <h2 className="font-crest text-2xl font-bold text-[#FAF5EE] mt-0.5">
                  Pueblo Sanctuary · Paused
                </h2>
                <p className="text-xs font-mono-num text-[#FAF5EE]/75 mt-1">
                  {progress.completedReadyCount}/{progress.readySubjectsCount} Relics · {progress.gameCompletionPct}% Seal Power · {coins} Coins ·{' '}
                  {telemetry.marigoldsCollected}/{telemetry.totalMarigolds} Blooms
                </p>
              </div>

              {/* Interactive Game Settings */}
              <div className="bg-[#120B24] border-[3px] border-[#090612] rounded-none p-3 space-y-2 text-left">
                <div className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-amber-300">
                  Sanctuary Options
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className={`coco-btn py-1.5 px-2 rounded-none text-[11px] font-mono-num font-bold whitespace-nowrap cursor-pointer ${
                      muted ? 'text-rose-200' : 'text-emerald-200'
                    }`}
                  >
                    Audio: {muted ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSpeech}
                    className={`coco-btn py-1.5 px-2 rounded-none text-[11px] font-mono-num font-bold whitespace-nowrap cursor-pointer ${
                      speechEnabled ? 'text-emerald-200' : 'text-slate-300'
                    }`}
                  >
                    Voice: {speechEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      engineRef.current?.toggleShiftLock();
                    }}
                    className={`coco-btn py-1.5 px-2 rounded-none text-[11px] font-mono-num font-bold whitespace-nowrap cursor-pointer ${
                      telemetry.shiftLock ? 'text-amber-200' : 'text-slate-200'
                    }`}
                  >
                    Lock: {telemetry.shiftLock ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Chronicle Lore */}
              <div className="text-xs text-[#FAF5EE]/85 bg-[#120B24] border-[3px] border-[#090612] rounded-none p-3 text-left leading-relaxed">
                <div className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-amber-300 mb-1">
                  La Noche de los Seis Sellos
                </div>
                <p>
                  Enter Instituto del Pueblo, challenge each Period teacher across six classrooms, and explore the open pueblo to preserve Día de los Muertos culture from El Rey Calavera.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setPhase('playing')}
                  className="coco-cta w-full py-2.5 rounded-none text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  Resume Pueblo
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setPhase('playing');
                      setTopModal('pets');
                    }}
                    className="coco-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-none text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <PixelFlameIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Spirits ({coins})</span>
                  </button>
                  <button
                    onClick={() => {
                      setPhase('playing');
                      setTopModal('mastery');
                    }}
                    className="coco-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-none text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <PixelCrownIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Six Seals</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setPhase('playing');
                      setStudioTab('guide');
                    }}
                    className={`coco-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-none text-xs font-medium whitespace-nowrap cursor-pointer ${
                      allSubjectsCompleted ? '' : 'col-span-2'
                    }`}
                  >
                    <PixelBookIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Altar Codex</span>
                  </button>
                  {allSubjectsCompleted && (
                    <button
                      onClick={handleStartBoss}
                      className="coco-btn flex items-center justify-center gap-1.5 py-2 px-3 rounded-none text-xs font-semibold text-rose-200 hover:text-amber-200 whitespace-nowrap cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>Boss Fight</span>
                    </button>
                  )}
                </div>
                <button
                  disabled={downloadingGameHtml}
                  onClick={async () => {
                    if (downloadingGameHtml) return;
                    audioEngine.playUiClick();
                    setDownloadingGameHtml(true);
                    try {
                      await downloadWholeGameHtml();
                      showBanner('Downloaded standalone HTML game!');
                    } catch {
                      showBanner('Could not build standalone HTML file.');
                    } finally {
                      setDownloadingGameHtml(false);
                    }
                  }}
                  className="coco-btn w-full flex items-center justify-center gap-1.5 py-2 rounded-none text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {downloadingGameHtml ? 'Building Game HTML...' : 'Download Whole Game (HTML)'}
                  </span>
                </button>
                <button
                  onClick={() => {
                    if (bossState.active) {
                      engineRef.current?.exitBossFight();
                    }
                    setPhase('title');
                  }}
                  className="coco-btn w-full py-2 rounded-none text-xs font-medium text-[#FAF5EE]/80 hover:text-[#FAF5EE] whitespace-nowrap cursor-pointer"
                >
                  Return to Title Screen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {topModal === 'pets' && (
        <PetsShopModal
          coins={coins}
          ownedPets={ownedPets}
          equippedPet={equippedPet}
          onBuyPet={handleBuyPet}
          onEquipPet={handleEquipPet}
          onClose={() => setTopModal(null)}
        />
      )}

      {topModal === 'mastery' && (
        <MasteryModal
          progress={progress}
          coins={coins}
          marigoldsCollected={telemetry.marigoldsCollected}
          totalMarigolds={telemetry.totalMarigolds}
          completedRelics={completedRelics}
          completedSideQuests={completedSideQuests}
          ownedPets={ownedPets}
          onClose={() => setTopModal(null)}
          onJumpToSubject={(id) => {
            setActiveQuestId(id);
            engineRef.current?.teleportToNpc(id);
          }}
          onReplayCutscene={(id) => {
            audioEngine.playUiClick();
            setTopModal(null);
            setCutsceneReplayOnly(true);
            setCutsceneSubjectId(id);
          }}
          onOpenSideQuest={(sqId) => setActiveSideQuestId(sqId)}
          onOpenPetsShop={() => setTopModal('pets')}
        />
      )}

      {activeSideQuestId && (
        <SideQuestModal
          questId={activeSideQuestId}
          alreadyCompleted={completedSideQuests.has(activeSideQuestId)}
          onComplete={(sqId) => {
            const sq = SIDE_QUESTS.find((q) => q.id === sqId);
            setCompletedSideQuests((prev) => {
              if (!prev.has(sqId)) {
                setCoins((c) => c + (sq?.rewardCoins ?? 75));
              }
              const next = new Set(prev);
              next.add(sqId);
              return next;
            });
            engineRef.current?.markSideQuestCompleted(sqId);
            setActiveSideQuestId(null);
            showBanner(`${sq?.title ?? 'Side Quest'} Complete!`);
          }}
          onClose={() => setActiveSideQuestId(null)}
        />
      )}

      {activeChallengeNode && (
        <QuestChallengeModal
          node={activeChallengeNode}
          onSolved={(nodeId) => engineRef.current?.completeQuestNode(nodeId)}
          onClose={() => setActiveChallengeNode(null)}
        />
      )}

      {activeNpc && !studioTab && !activeChallengeNode && !topModal && (
        <DialogueModal
          npc={activeNpc}
          completedNodeIds={completedNodeIds}
          isRelicEarned={completedRelics.has(activeNpc.id)}
          onClose={handleCloseDialogue}
          onTrackQuest={(id) => setActiveQuestId(id)}
          onOpenStudio={(id) => {
            setDialogueNpcId(null);
            engineRef.current?.setActiveDialogueNpc(null);
            audioEngine.stopSpeech();
            setStudioTab(id);
          }}
          onCompleteDialogueQuest={(id) => unlockSubjectRelic(id)}
          onActiveSpeakerChange={(speakerId) =>
            engineRef.current?.setActiveDialogueSpeaker(speakerId)
          }
          onFullscreenOverlayChange={(fullscreen) =>
            engineRef.current?.setFullscreenOverlay(fullscreen)
          }
          onBindStagePositionListener={(listener) =>
            engineRef.current?.setStagePositionListener(listener)
          }
          onStartAutoTrace={() => {
            handleCloseDialogue();
            setActiveQuestId('math');
            engineRef.current?.teleportToMathBridge(true);
          }}
        />
      )}

      {studioTab && (
        <SubjectStudioModal
          initialTab={studioTab}
          completedNodeIds={completedNodeIds}
          completedRelics={completedRelics}
          onClose={() => setStudioTab(null)}
          onTrackQuest={(id) => setActiveQuestId(id)}
          onStartDialogue={(id) => {
            setStudioTab(null);
            setPhase('playing');
            engineRef.current?.teleportToNpc(id);
            handleTalkNpc(id);
          }}
          onStartAutoTrace={() => {
            setStudioTab(null);
            setDialogueNpcId(null);
            engineRef.current?.setActiveDialogueNpc(null);
            setActiveQuestId('math');
            setPhase('playing');
            engineRef.current?.teleportToMathBridge(true);
          }}
          onCompleteExhibit={(id) => unlockSubjectRelic(id)}
        />
      )}

      {cutsceneSubjectId && (
        <SubjectClearCutscene
          subjectId={cutsceneSubjectId}
          completedRelics={completedRelics}
          replayMode={cutsceneReplayOnly}
          onFinish={handleFinishSubjectCutscene}
        />
      )}
    </div>
  );
}
