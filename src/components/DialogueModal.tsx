import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  X,
  Compass,
  Play,
  Pause,
  RotateCcw,
  ScrollText,
  ChevronDown,
  ChevronUp,
  Swords,
} from 'lucide-react';
import { QUEST_NODES } from '../data/projectContent';
import { StageProjectedPositions } from '../engine/GameEngine';
import { audioEngine } from '../engine/audioEngine';
import { DialogueCastMember, DialogueSceneChoice, NpcProfile, SubjectId } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';
import { ChemistryInteractivePage } from './ChemistryInteractivePage';
import { EnglishStoryAnimation } from './EnglishStoryAnimation';
import { LanguageBroadcastStage } from './LanguageBroadcastStage';
import { LanguageBroadcastGame } from './LanguageBroadcastGame';
import { MathPathExplorerGame } from './MathPathExplorerGame';
import { SocialStudiesGlobeAnimation } from './SocialStudiesGlobeAnimation';
import { SubjectIcon } from './Icons';

const GERMAN_LINE_CUES: Record<number, DialogueSceneChoice[]> = {
  4: [
    {
      text: 'Der „Día de los Muertos“ bedeutet „Tag der Toten“. An diesen Tagen erinnern sich die Familien an ihre verstorbenen Angehörigen.',
      translation: 'families remember their deceased loved ones.',
      isCorrect: true,
      feedback: 'Sehr gut! Día de los Muertos honors deceased loved ones.',
    },
    {
      text: 'Das Fest findet nur im Januar auf verschneiten Bergen statt.',
      translation: 'The festival only happens in January on snowy mountains.',
      isCorrect: false,
      feedback: 'Pick Ali’s explanation about families remembering deceased loved ones!',
    },
  ],
  8: [
    {
      text: 'Sie gelten als Symbol der Erinnerung und sollen den Verstorbenen den Weg zu ihren Familien zeigen.',
      translation: 'symbol of remembrance showing spirits the way to families.',
      isCorrect: true,
      feedback: 'Richtig! Orange Ringelblumen guide spirits home.',
    },
    {
      text: 'Man versteckt sie im Keller vor dem Sonnenlicht.',
      translation: 'People hide them in basements away from sunlight.',
      isCorrect: false,
      feedback: 'Choose Ali’s line about marigolds guiding spirits home!',
    },
  ],
  14: [
    {
      text: 'Ja, natürlich! Ich habe „Pan de Muerto“ probiert. Es ist ein traditionelles süßes Brot. Es schmeckt wirklich lecker!',
      translation: 'I tried Pan de Muerto, a traditional sweet bread.',
      isCorrect: true,
      feedback: 'Wunderbar! Pan de Muerto is the traditional sweet bread.',
    },
    {
      text: 'Nein, niemand isst Brot während des Festes.',
      translation: 'No, nobody eats bread during the festival.',
      isCorrect: false,
      feedback: 'Pick Adam’s response about Pan de Muerto!',
    },
  ],
};

interface TeacherChallengeQ {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const TEACHER_CHALLENGES: Partial<Record<SubjectId, TeacherChallengeQ[]>> = {
  french: [
    {
      question: 'Selon Anas, quand célèbre-t-on le Jour des Morts au Mexique ?',
      options: ['Les 1er et 2 novembre', 'Le 14 juillet', 'Le 25 décembre'],
      correctIndex: 0,
      explanation: 'On la célèbre les 1er et 2 novembre.',
    },
    {
      question: 'Que voit Karma dans les rues pendant le festival ?',
      options: [
        'Des costumes colorés, des crânes décorés et des fleurs de marigold',
        'Seulement des voitures grises sous la pluie',
        'Des patinoires fermées',
      ],
      correctIndex: 0,
      explanation: 'Je vois des costumes colorés, des crânes décorés et de magnifiques fleurs de marigold.',
    },
  ],
  german: [
    {
      question: 'Warum sind die orangen Ringelblumen (Marigolds) laut Ali so wichtig?',
      options: [
        'Sie zeigen den Verstorbenen den Weg zu ihren Familien',
        'Sie wachsen nur im Winter auf Bergen',
        'Man kocht damit eine bittere Suppe',
      ],
      correctIndex: 0,
      explanation: 'Sie gelten als Symbol der Erinnerung und sollen den Verstorbenen den Weg zu ihren Familien zeigen.',
    },
    {
      question: 'Welches traditionelle süße Brot probiert Adam in Mexiko?',
      options: ['Pan de Muerto', 'Schwarzwälder Kirschtorte', 'Brezel mit Senf'],
      correctIndex: 0,
      explanation: 'Adam probiert „Pan de Muerto“, ein traditionelles süßes Brot.',
    },
  ],
};

interface DialogueModalProps {
  npc: NpcProfile;
  completedNodeIds: Set<string>;
  isRelicEarned: boolean;
  onClose: () => void;
  onTrackQuest: (id: SubjectId) => void;
  onOpenStudio: (id: SubjectId) => void;
  onStartAutoTrace: () => void;
  onStartTutorial?: () => void;
  onCompleteDialogueQuest: (id: SubjectId) => void;
  onActiveSpeakerChange?: (speakerId: string | null) => void;
  onFullscreenOverlayChange?: (fullscreen: boolean) => void;
  onBindStagePositionListener?: (
    listener: ((positions: StageProjectedPositions) => void) | null
  ) => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  npc,
  completedNodeIds,
  isRelicEarned,
  onClose,
  onTrackQuest,
  onOpenStudio,
  onStartAutoTrace: _onStartAutoTrace,
  onStartTutorial: _onStartTutorial,
  onCompleteDialogueQuest,
  onActiveSpeakerChange,
  onFullscreenOverlayChange,
  onBindStagePositionListener,
}) => {
  const scene = npc.dialogueScene;
  const isCutscene = Boolean(scene && scene.lines.length > 0);
  const lines = scene?.lines ?? [];
  const cast = scene?.cast ?? [];

  const [lineIndex, setLineIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [sceneFinished, setSceneFinished] = useState(false);
  const [inChallenge, setInChallenge] = useState(false);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeFeedback, setChallengeFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [headerCollapsed, setHeaderCollapsed] = useState(true);
  const [chemistryMode, setChemistryMode] = useState<'interactive' | 'stage'>('interactive');
  const [signalPct, setSignalPct] = useState(100);
  const [cueStreak, setCueStreak] = useState(0);
  const [celebrationPulse, setCelebrationPulse] = useState(0);
  const [solvedCueLines, setSolvedCueLines] = useState<Set<number>>(() => new Set());
  const [cueFeedback, setCueFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [spokenText, setSpokenText] = useState(npc.greeting);
  const [showObjectives, setShowObjectives] = useState(false);

  const teacherChallengeQuestions = TEACHER_CHALLENGES[npc.id] ?? null;

  const npcNodes = QUEST_NODES.filter((q) => q.subjectId === npc.id);
  const doneCount = npcNodes.filter((q) => completedNodeIds.has(q.id)).length;

  const getVoiceForSpeaker = (speakerId: string): DialogueCastMember | undefined => {
    if (speakerId === 'both') return cast[1] ?? cast[0];
    return cast.find((c) => c.id === speakerId) ?? cast[0];
  };

  useEffect(() => {
    onBindStagePositionListener?.(null);
    return () => {
      onBindStagePositionListener?.(null);
    };
  }, [onBindStagePositionListener]);

  useEffect(() => {
    const isFullscreen =
      npc.id === 'math' ||
      npc.id === 'english' ||
      npc.id === 'social_studies' ||
      npc.id === 'french' ||
      npc.id === 'german' ||
      (npc.id === 'chemistry' && chemistryMode === 'interactive');
    onFullscreenOverlayChange?.(isFullscreen);
    return () => {
      onFullscreenOverlayChange?.(false);
    };
  }, [npc.id, chemistryMode, onFullscreenOverlayChange]);

  const isDelegatedMinigame =
    npc.id === 'math' ||
    (npc.id === 'chemistry' && chemistryMode === 'interactive') ||
    (isCutscene && scene?.presentationMode === '2d_story') ||
    (isCutscene && scene?.presentationMode === 'globe_tour') ||
    (isCutscene && (npc.id === 'french' || npc.id === 'german'));

  useEffect(() => {
    setLineIndex(0);
    setAutoPlay(true);
    setSceneFinished(false);
    setInChallenge(false);
    setChallengeIdx(0);
    setChallengeFeedback(null);
    setShowTranscript(false);
    setHeaderCollapsed(true);
    setChemistryMode('interactive');
    setSignalPct(100);
    setCueStreak(0);
    setCelebrationPulse(0);
    setSolvedCueLines(new Set());
    setCueFeedback(null);

    if (!isCutscene && npc.id !== 'math' && npc.id !== 'chemistry') {
      setSpokenText(npc.greeting);
      onActiveSpeakerChange?.(npc.id);
      audioEngine.speakDialogue(
        npc.greeting,
        npc.chirpBaseHz,
        npc.voicePitch,
        Math.min(0.88, npc.voiceRate),
        npc.speechLang
      );
    }

    return () => {
      audioEngine.stopSpeech();
      onActiveSpeakerChange?.(null);
    };
  }, [npc]);

  const currentLineChoices =
    isCutscene && lines[lineIndex]
      ? lines[lineIndex].choices ?? (npc.id === 'german' ? GERMAN_LINE_CUES[lineIndex] : undefined)
      : undefined;
  const isCuePending = Boolean(
    currentLineChoices && currentLineChoices.length > 0 && !solvedCueLines.has(lineIndex)
  );

  useEffect(() => {
    setCueFeedback(null);
  }, [lineIndex]);

  useEffect(() => {
    if (!isCutscene || sceneFinished || inChallenge || lines.length === 0) return;
    if (isDelegatedMinigame) return;
    const current = lines[lineIndex];
    if (!current) return;

    const member = getVoiceForSpeaker(current.speakerId);
    onActiveSpeakerChange?.(current.speakerId);
    audioEngine.speakDialogue(
      current.text,
      member?.chirpBaseHz ?? npc.chirpBaseHz,
      member?.voicePitch ?? npc.voicePitch,
      Math.min(0.88, npc.voiceRate),
      npc.speechLang
    );

    if (!autoPlay || isCuePending) return;

    const wordCount = current.text.split(/\s+/).filter(Boolean).length;
    const typingMs = current.text.length * 36;
    const durationMs = Math.max(3600, typingMs + 2200 + wordCount * 220);

    const timer = window.setTimeout(() => {
      if (lineIndex + 1 >= lines.length) {
        onActiveSpeakerChange?.(null);
        if (teacherChallengeQuestions && !isRelicEarned) {
          setChallengeIdx(0);
          setChallengeFeedback(null);
          setInChallenge(true);
        } else {
          setSceneFinished(true);
          onCompleteDialogueQuest(npc.id);
        }
      } else {
        setLineIndex((i) => i + 1);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [isCutscene, isDelegatedMinigame, sceneFinished, inChallenge, lineIndex, autoPlay, isCuePending, npc, chemistryMode, teacherChallengeQuestions, isRelicEarned]);

  const speakStandard = (text: string) => {
    setSpokenText(text);
    audioEngine.speakDialogue(
      text,
      npc.chirpBaseHz,
      npc.voicePitch,
      Math.min(0.88, npc.voiceRate),
      npc.speechLang
    );
  };

  useEffect(() => {
    const delegated =
      npc.id === 'math' ||
      (npc.id === 'chemistry' && chemistryMode === 'interactive') ||
      (isCutscene && scene?.presentationMode === '2d_story') ||
      (isCutscene && scene?.presentationMode === 'globe_tour') ||
      (isCutscene && (npc.id === 'french' || npc.id === 'german'));
    if (delegated) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (showTranscript) {
          setShowTranscript(false);
        } else {
          onClose();
        }
        return;
      }

      if (!isCutscene || !scene) return;
      if (target && target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) {
        return;
      }

      if (!sceneFinished && !inChallenge) {
        if (e.code === 'ArrowLeft') {
          e.preventDefault();
          audioEngine.playUiClick();
          setLineIndex((i) => Math.max(0, i - 1));
        } else if (
          e.code === 'ArrowRight' ||
          (!e.repeat && (e.code === 'Space' || e.code === 'Enter'))
        ) {
          if (isCuePending) return;
          e.preventDefault();
          audioEngine.playUiClick();
          if (lineIndex + 1 >= lines.length) {
            onActiveSpeakerChange?.(null);
            if (teacherChallengeQuestions && !isRelicEarned) {
              setChallengeIdx(0);
              setChallengeFeedback(null);
              setInChallenge(true);
            } else {
              setSceneFinished(true);
              onCompleteDialogueQuest(npc.id);
            }
          } else {
            setLineIndex((i) => i + 1);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    npc.id,
    chemistryMode,
    isCutscene,
    scene,
    showTranscript,
    sceneFinished,
    inChallenge,
    isCuePending,
    lineIndex,
    lines.length,
    teacherChallengeQuestions,
    isRelicEarned,
    onActiveSpeakerChange,
    onCompleteDialogueQuest,
    onClose,
  ]);

  if (npc.id === 'math') {
    return (
      <MathPathExplorerGame
        npc={npc}
        isRelicEarned={isRelicEarned}
        onClose={onClose}
        onCompleteDialogueQuest={onCompleteDialogueQuest}
        onTrackQuest3D={() => {
          onTrackQuest('math');
          onClose();
        }}
      />
    );
  }

  if (npc.id === 'chemistry' && chemistryMode === 'interactive') {
    return (
      <ChemistryInteractivePage
        isRelicEarned={isRelicEarned}
        onCompleteExhibit={() => onCompleteDialogueQuest('chemistry')}
        onOpenStageCutscene={() => {
          setLineIndex(0);
          setSceneFinished(false);
          setAutoPlay(true);
          setChemistryMode('stage');
        }}
        onClose={onClose}
      />
    );
  }

  if (isCutscene && scene && scene.presentationMode === '2d_story') {
    return (
      <EnglishStoryAnimation
        npc={npc}
        scene={scene}
        isRelicEarned={isRelicEarned}
        onClose={onClose}
        onOpenStudio={onOpenStudio}
        onCompleteDialogueQuest={onCompleteDialogueQuest}
      />
    );
  }

  if (isCutscene && scene && scene.presentationMode === 'globe_tour') {
    return (
      <SocialStudiesGlobeAnimation
        npc={npc}
        scene={scene}
        isRelicEarned={isRelicEarned}
        onClose={onClose}
        onOpenStudio={onOpenStudio}
        onCompleteDialogueQuest={onCompleteDialogueQuest}
      />
    );
  }

  if (isCutscene && scene && (npc.id === 'french' || npc.id === 'german')) {
    return (
      <LanguageBroadcastGame
        npc={npc}
        scene={scene}
        isRelicEarned={isRelicEarned}
        onClose={onClose}
        onCompleteDialogueQuest={onCompleteDialogueQuest}
      />
    );
  }

  if (isCutscene && scene) {
    const currentLine = lines[lineIndex];

    const isActorSpeaking = (actorId: string) => {
      if (sceneFinished || !currentLine) return false;
      if (currentLine.speakerId === 'both') {
        return npc.id === 'chemistry'
          ? actorId === 'chem_adam' || actorId === 'chem_ali'
          : actorId === 'karma' || actorId === 'anas';
      }
      return currentLine.speakerId === actorId;
    };

    const activeMember = currentLine ? getVoiceForSpeaker(currentLine.speakerId) : undefined;
    const activePortraitId =
      currentLine?.speakerId === 'both'
        ? npc.id === 'chemistry'
          ? 'chem_adam'
          : 'karma'
        : currentLine?.speakerId ?? npc.id;

    const advanceLine = (forceSkipCue = false) => {
      if (isCuePending && !forceSkipCue) {
        setCueFeedback({
          ok: false,
          msg: 'Select the matching on-air script line cue below to boost your broadcast!',
        });
        return;
      }
      if (lineIndex + 1 >= lines.length) {
        onActiveSpeakerChange?.(null);
        if (teacherChallengeQuestions && !isRelicEarned) {
          setChallengeIdx(0);
          setChallengeFeedback(null);
          setInChallenge(true);
        } else {
          setSceneFinished(true);
          onCompleteDialogueQuest(npc.id);
        }
      } else {
        setLineIndex((i) => i + 1);
      }
    };

    const handlePickScriptCue = (choice: DialogueSceneChoice) => {
      audioEngine.playUiClick();
      if (choice.isCorrect) {
        audioEngine.playRelicUnlock();
        setSignalPct((s) => Math.min(100, s + 10));
        setCueStreak((k) => k + 1);
        setCelebrationPulse((p) => p + 1);
        setCueFeedback({ ok: true, msg: choice.feedback });
        setSolvedCueLines((prev) => {
          const next = new Set(prev);
          next.add(lineIndex);
          return next;
        });
        window.setTimeout(() => {
          advanceLine(true);
        }, 700);
      } else {
        setSignalPct((s) => Math.max(40, s - 10));
        setCueStreak(0);
        setCueFeedback({ ok: false, msg: choice.feedback });
      }
    };

    return (
      <div className="fixed inset-0 z-30 pointer-events-none">
        {headerCollapsed ? (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => setHeaderCollapsed(false)}
              title="Show Scene Cast & Line Count"
              className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5 text-amber-300" />
              <span>Cast</span>
            </button>
            <button
              onClick={() => setShowTranscript((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                showTranscript ? 'coco-cta' : 'coco-btn text-teal-200'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chronicle</span>
            </button>
            <button
              onClick={onClose}
              title="Exit Scene"
              className="coco-btn p-2 rounded-none text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="absolute top-0 inset-x-0 p-3 sm:p-4 flex items-center justify-between gap-3 bg-gradient-to-b from-[#090612]/90 via-[#090612]/50 to-transparent">
            <div className="pointer-events-auto coco-panel coco-ornate rounded-none flex items-center gap-3 px-4 py-2">
              <SubjectIcon id={npc.id} animated className="w-6 h-6 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-crest text-sm sm:text-base font-bold text-[#FAF5EE]">
                    {scene.title}
                  </h2>
                  {(isRelicEarned || sceneFinished) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Restored</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-200/85">
                  <span>{npc.buildingName}</span>
                  <span>·</span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {Math.min(lineIndex + 1, lines.length)} / {lines.length}
                  </span>
                </div>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 coco-panel rounded-none px-3 py-1.5">
                {cast.map((m) => {
                  const speaking = isActorSpeaking(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center gap-1.5 px-2 py-0.5 border text-xs transition-colors ${
                        speaking
                          ? 'bg-[#2B2144] text-[#FAF5EE] font-bold'
                          : 'border-transparent text-[#FAF5EE]/65'
                      }`}
                      style={speaking ? { borderColor: m.accentColor } : undefined}
                    >
                      <span
                        className="w-2 h-2 rotate-45 shrink-0"
                        style={{ backgroundColor: m.accentColor }}
                      />
                      <span>{m.name}</span>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => setHeaderCollapsed(true)}
                title="Minimize Header"
                className="coco-btn flex items-center gap-1 px-3 py-2 rounded-none text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Minimize</span>
              </button>

              <button
                onClick={() => setShowTranscript((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  showTranscript ? 'coco-cta' : 'coco-btn text-teal-200'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chronicle</span>
              </button>

              <button
                onClick={onClose}
                title="Exit Scene"
                className="coco-btn p-2 rounded-none text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Dark Twilight Pixel Chronicle Drawer */}
        {showTranscript && (
          <div className="pointer-events-auto coco-panel coco-ornate rounded-none absolute top-16 right-4 w-[calc(100vw-2rem)] max-w-md max-h-[54vh] p-4 overflow-y-auto studio-scroll space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b-2 border-[#090612]">
              <span className="flex items-center gap-1.5 text-xs font-mono-num font-bold uppercase tracking-wider text-amber-300">
                <ScrollText className="w-4 h-4 text-amber-300" />
                Keeper Chronicle
              </span>
              <button
                onClick={() => setShowTranscript(false)}
                className="coco-btn px-2.5 py-1 rounded-none text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
            {npc.id === 'german' && (
              <div className="overflow-hidden border-2 border-[#090612] bg-[#0B0618]">
                <img
                  src="/assets/aistudio/D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png"
                  alt="Día de los Muertos: Das bunte Interview comic script"
                  className="w-full h-auto block object-contain"
                />
              </div>
            )}
            {lines.slice(0, lineIndex + 1).map((ln, idx) => {
              const member = getVoiceForSpeaker(ln.speakerId);
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setSceneFinished(false);
                    setLineIndex(idx);
                  }}
                  className={`w-full text-left p-2.5 border-2 transition-colors cursor-pointer ${
                    idx === lineIndex && !sceneFinished
                      ? 'bg-[#2B2144] border-amber-300'
                      : 'bg-[#120B24] border-[#090612] hover:border-amber-300/60'
                  }`}
                >
                  <div
                    className="text-[11px] font-bold"
                    style={{ color: member?.accentColor ?? npc.accentColor }}
                  >
                    {idx + 1}. {ln.speakerLabel}
                  </div>
                  <div className="text-xs font-semibold text-[#FAF5EE] mt-0.5">{ln.text}</div>
                  <div className="text-[11px] text-[#FAF5EE]/65 italic mt-0.5">
                    {ln.translation}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Bright RPG Chatbox + Upgraded Kinetic Tactile Prev/Next Deck OR Teacher Challenge */}
        <div className="absolute bottom-3 inset-x-0 px-3 sm:px-6 flex flex-col items-center gap-2.5">
          {inChallenge && teacherChallengeQuestions ? (
            (() => {
              const q = teacherChallengeQuestions[challengeIdx];
              if (!q) return null;
              return (
                <div className="pointer-events-auto w-full max-w-2xl coco-panel coco-ornate rounded-none p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono-num font-bold uppercase tracking-wider text-amber-300">
                      <Swords className="w-4 h-4 text-amber-300" />
                      <span>Teacher Challenge · {npc.name}</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-amber-200">
                      {challengeIdx + 1} / {teacherChallengeQuestions.length}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-[#FAF5EE]">{q.question}</p>
                  <div className="space-y-2">
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          audioEngine.playUiClick();
                          if (idx === q.correctIndex) {
                            audioEngine.playRelicUnlock();
                            if (challengeIdx + 1 >= teacherChallengeQuestions.length) {
                              setInChallenge(false);
                              setSceneFinished(true);
                              onCompleteDialogueQuest(npc.id);
                            } else {
                              setChallengeFeedback({ ok: true, msg: q.explanation });
                              window.setTimeout(() => {
                                setChallengeFeedback(null);
                                setChallengeIdx((c) => c + 1);
                              }, 750);
                            }
                          } else {
                            setChallengeFeedback({
                              ok: false,
                              msg: 'Not quite — recall the classroom chronicle and try again!',
                            });
                          }
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-none bg-[#120B24] hover:bg-[#2B2144] border-2 border-[#090612] hover:border-amber-300 text-xs sm:text-sm font-medium text-[#FAF5EE] transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {challengeFeedback && (
                    <div
                      className={`px-3 py-2 border-2 border-[#090612] text-xs font-semibold ${
                        challengeFeedback.ok
                          ? 'bg-emerald-950/75 text-emerald-200'
                          : 'bg-rose-950/75 text-rose-200'
                      }`}
                    >
                      {challengeFeedback.msg}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            <>
              {npc.id === 'chemistry' && !sceneFinished && (
                <div className="pointer-events-auto w-full max-w-2xl coco-panel coco-ornate rounded-none p-3 flex items-center justify-between gap-3 bg-[#100A24]/95">
                  <div className="min-w-0">
                    <div className="font-pixel text-[8px] sm:text-[9px] text-emerald-300">
                      APOTHECARY STAGE · ADAM &amp; ALI
                    </div>
                    <p className="text-xs text-[#FAF5EE]/85 mt-0.5 truncate">
                      14 Bones · 3 Joints · 4 Muscle Groups · 5 Embalming Rites
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChemistryMode('interactive')}
                    className="coco-cta min-h-[40px] px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enter Alchemy Lab
                  </button>
                </div>
              )}

              {(npc.id === 'french' || npc.id === 'german') && !sceneFinished && (
                <LanguageBroadcastStage
                  subjectId={npc.id}
                  activeSpeakerId={currentLine?.speakerId ?? null}
                  signalPct={signalPct}
                  streak={cueStreak}
                  celebrationPulse={celebrationPulse}
                />
              )}

              {!sceneFinished && currentLine && currentLineChoices && currentLineChoices.length > 0 && !solvedCueLines.has(lineIndex) && (
                <div className="pointer-events-auto w-full max-w-2xl coco-panel coco-ornate rounded-none p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[9px] text-amber-300 uppercase">
                      LIVE BROADCAST CUE · MATCH THE LINE
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-teal-200">
                      {currentLine.speakerLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {currentLineChoices.map((choice, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handlePickScriptCue(choice)}
                        className="w-full text-left px-3 py-2 bg-[#120B24] hover:bg-[#2B2144] border-2 border-[#090612] hover:border-amber-300 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#FAF5EE]">{choice.text}</div>
                        <div className="text-[11px] text-[#FAF5EE]/60 italic">{choice.translation}</div>
                      </button>
                    ))}
                  </div>
                  {cueFeedback && (
                    <div
                      className={`px-2.5 py-1.5 border-2 border-[#090612] text-xs font-semibold ${
                        cueFeedback.ok
                          ? 'bg-emerald-950/75 text-emerald-200'
                          : 'bg-rose-950/75 text-rose-200'
                      }`}
                    >
                      {cueFeedback.msg}
                    </div>
                  )}
                </div>
              )}

              {!sceneFinished && currentLine && (
                <DialogueTextbox
                  characterId={activePortraitId}
                  speakerName={currentLine.speakerLabel}
                  speakerRole={activeMember?.role}
                  text={currentLine.text}
                  translation={currentLine.translation}
                  accentColor={activeMember?.accentColor ?? npc.accentColor}
                  badgeText={`${lineIndex + 1} / ${lines.length}`}
                  charDelayMs={36}
                  voiceHz={activeMember?.chirpBaseHz ?? npc.chirpBaseHz}
                  onAdvance={() => advanceLine()}
                  onReplayVoice={() =>
                    audioEngine.speakDialogue(
                      currentLine.text,
                      activeMember?.chirpBaseHz ?? npc.chirpBaseHz,
                      activeMember?.voicePitch ?? npc.voicePitch,
                      Math.min(0.88, npc.voiceRate),
                      npc.speechLang
                    )
                  }
                />
              )}

              {sceneFinished ? (
                <div className="pointer-events-auto coco-panel coco-ornate rounded-none flex flex-wrap items-center justify-center gap-2.5 px-5 py-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-[#FAF5EE] mr-2">
                    Teacher Defeated — {scene.title}
                  </span>
                  <button
                    onClick={() => {
                      setSceneFinished(false);
                      setInChallenge(false);
                      setLineIndex(0);
                      setAutoPlay(true);
                    }}
                    className="coco-btn flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Scene</span>
                  </button>
                  <button
                    onClick={() => onOpenStudio(npc.id)}
                    className="coco-btn flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold text-teal-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>{npc.id === 'chemistry' ? 'Anatomy Codex' : 'Read Full Script'}</span>
                  </button>
                  <button
                    onClick={onClose}
                    className="coco-cta px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Return to Classroom
                  </button>
                </div>
              ) : (
                <div className="pointer-events-auto coco-panel rounded-none flex flex-wrap items-center justify-center gap-2 px-3.5 py-2">
                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      setAutoPlay((p) => !p);
                    }}
                    className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {autoPlay ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{autoPlay ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      setLineIndex((i) => Math.max(0, i - 1));
                    }}
                    disabled={lineIndex === 0}
                    className="coco-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  <span className="font-mono-num text-xs font-bold px-3 py-1.5 bg-[#120B24] text-amber-200 border-2 border-[#090612]">
                    {lineIndex + 1} / {lines.length}
                  </span>

                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      advanceLine();
                    }}
                    className="coco-cta flex items-center gap-1.5 px-4 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{lineIndex + 1 >= lines.length ? (teacherChallengeQuestions && !isRelicEarned ? 'Challenge Teacher' : 'Finish') : 'Next'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {teacherChallengeQuestions && !isRelicEarned && (
                    <button
                      onClick={() => {
                        audioEngine.playUiClick();
                        onActiveSpeakerChange?.(null);
                        setChallengeIdx(0);
                        setChallengeFeedback(null);
                        setInChallenge(true);
                      }}
                      className="coco-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Challenge Teacher</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      audioEngine.playUiClick();
                      onOpenStudio(npc.id);
                    }}
                    className="coco-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-none text-xs font-bold text-teal-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    <span>{npc.id === 'chemistry' ? 'Anatomy Codex' : 'Full Script'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-end items-center pb-4 px-3 sm:px-6 gap-2.5">
      {showObjectives && npcNodes.length > 0 && (
        <div className="pointer-events-auto w-full max-w-3xl coco-panel coco-ornate rounded-none p-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {npcNodes.map((node) => {
            const done = completedNodeIds.has(node.id);
            return (
              <div
                key={node.id}
                className={`flex items-center justify-between px-2.5 py-1.5 text-[11px] font-bold border-2 ${
                  done
                    ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                    : 'bg-[#120B24] border-[#090612] text-[#FAF5EE]'
                }`}
              >
                <span className="truncate">{node.label}</span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" />}
              </div>
            );
          })}
        </div>
      )}

      <DialogueTextbox
        characterId={npc.id}
        speakerName={npc.name}
        speakerRole={npc.role}
        text={spokenText}
        accentColor={npc.accentColor}
        badgeText={isRelicEarned ? 'Restored' : undefined}
        charDelayMs={34}
        voiceHz={npc.chirpBaseHz}
        onReplayVoice={() => speakStandard(spokenText)}
        showAdvanceArrow={false}
        topRightActions={
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="coco-btn p-1.5 rounded-none text-rose-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        }
      />

      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 max-w-4xl">
        {npcNodes.length === 0 ? (
          <>
            <button
              onClick={() => {
                audioEngine.playUiClick();
                onOpenStudio(npc.id);
              }}
              className="coco-cta flex items-center gap-2 px-4 py-2 rounded-none text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Inspect {npc.name.split(' ')[0]}’s Archive</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="coco-btn flex items-center gap-2 px-4 py-2 rounded-none text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Farewell</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => {
                onTrackQuest(npc.id);
                audioEngine.playUiClick();
                onClose();
              }}
              className="coco-cta flex items-center gap-2 px-4 py-2 rounded-none text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Walk Sky-Bridge ({doneCount}/{npcNodes.length})</span>
            </button>

            <button
              onClick={() => {
                audioEngine.playUiClick();
                onOpenStudio(npc.id);
              }}
              className="coco-btn flex items-center gap-2 px-4 py-2 rounded-none text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Inspect {npc.name.split(' ')[0]}’s Codex</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setShowObjectives((s) => !s);
                speakStandard(npc.questInstruction);
              }}
              className="coco-btn px-3.5 py-2 rounded-none text-xs sm:text-sm font-bold text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showObjectives ? 'Hide Waypoints' : 'Waypoints'}
            </button>

            <button
              onClick={onClose}
              className="coco-btn px-3.5 py-2 rounded-none text-xs sm:text-sm font-bold text-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Farewell
            </button>
          </>
        )}
      </div>
    </div>
  );
};
