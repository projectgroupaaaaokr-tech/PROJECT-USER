import React, { useEffect, useMemo } from 'react';
import { FastForward, Sparkles } from 'lucide-react';
import { StageProjectedPositions } from '../engine/GameEngine';
import { audioEngine } from '../engine/audioEngine';
import { TelemetrySnapshot } from '../types/game';
import { DialogueTextbox } from './DialogueTextbox';

interface TutorialOverlayProps {
  telemetry: TelemetrySnapshot;
  onSkip: () => void;
  onBindStagePositionListener: (
    listener: ((positions: StageProjectedPositions) => void) | null
  ) => void;
}

interface TutorialBeat {
  id: number;
  characterId: string;
  speakerName: string;
  speakerRole: string;
  accentColor: string;
  chirpHz: number;
  voicePitch: number;
  text: string;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  telemetry,
  onSkip,
  onBindStagePositionListener,
}) => {
  useEffect(() => {
    onBindStagePositionListener(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        audioEngine.stopSpeech();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      audioEngine.stopSpeech();
      onBindStagePositionListener(null);
    };
  }, [onBindStagePositionListener, onSkip]);

  const progress = telemetry.tutorialProgress ?? 0;
  const seg = telemetry.activeSegment;

  // Match exact 51.0s timeline in GameEngine.ts:
  // 0.0 - 5.2s   (0.000 - 0.102): plaza       (Omar greets at Gate)
  // 5.2 - 21.6s  (0.102 - 0.424): omar_math   (Omar crosses Sky-Bridge)
  // 21.6 - 28.0s (0.424 - 0.549): thank_omar  (Don Cempa talks & thanks Omar!)
  // 28.0 - 34.5s (0.549 - 0.676): wandering   (Don Cempa wanders off across the plaza)
  // 34.5 - 45.5s (0.676 - 0.892): french_booth(Don Cempa stumbles upon Café Français)
  // 45.5 - 51.0s (0.892 - 1.000): handoff     (Your turn to explore!)
  const currentBeat: TutorialBeat = useMemo(() => {
    if (progress < 0.102) {
      return {
        id: 1,
        characterId: 'omar',
        speakerName: 'Omar Moatasem',
        speakerRole: 'Math Architect · Demo',
        accentColor: '#14B8A6',
        chirpHz: 295,
        voicePitch: 1.0,
        text: 'Hola Don Cempa! Watch me show you how to cross our Math Sky-Bridge from Gate (0, 0).',
      };
    }
    if (progress < 0.21) {
      return {
        id: 2,
        characterId: 'omar',
        speakerName: 'Omar Moatasem',
        speakerRole: 'Sky-Bridge Keeper',
        accentColor: '#14B8A6',
        chirpHz: 295,
        voicePitch: 1.0,
        text: 'Watch the first two spans rise into the dusk sky above the plaza.',
      };
    }
    if (progress < 0.315) {
      return {
        id: 3,
        characterId: 'omar',
        speakerName: 'Omar Moatasem',
        speakerRole: 'Sky-Bridge Keeper',
        accentColor: '#14B8A6',
        chirpHz: 295,
        voicePitch: 1.0,
        text: 'Each glowing ring along the arches guards a piece of the Sky-Bridge seal.',
      };
    }
    if (progress < 0.424) {
      return {
        id: 4,
        characterId: 'omar',
        speakerName: 'Omar Moatasem',
        speakerRole: 'Sky-Bridge Keeper',
        accentColor: '#14B8A6',
        chirpHz: 295,
        voicePitch: 1.0,
        text: 'Beyond Line 3 and Parabola 3 stands the Sky Altar at (44, 14).',
      };
    }
    if (progress < 0.549) {
      return {
        id: 5,
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Keeper of Blooms',
        accentColor: '#F59E0B',
        chirpHz: 340,
        voicePitch: 1.05,
        text: 'Thank you, Omar. The bridge shines brightly above the plaza tonight.',
      };
    }
    if (progress < 0.676) {
      return {
        id: 6,
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Wandering the Plaza',
        accentColor: '#F59E0B',
        chirpHz: 340,
        voicePitch: 1.05,
        text: 'So many marigold lanterns sway in the night wind... what awaits down the stone paths?',
      };
    }
    if (progress < 0.785) {
      return {
        id: 7,
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Keeper of Blooms',
        accentColor: '#F59E0B',
        chirpHz: 340,
        voicePitch: 1.05,
        text: 'Look over at Café Français — Remas, Karma, and Anas are gathered beneath the stage lanterns.',
      };
    }
    if (progress < 0.892) {
      return {
        id: 8,
        characterId: 'player',
        speakerName: 'Don Cempa',
        speakerRole: 'Keeper of Blooms',
        accentColor: '#F59E0B',
        chirpHz: 340,
        voicePitch: 1.05,
        text: 'Every pavilion in Pueblo de los Muertos guards an ancient chronicle waiting to be heard.',
      };
    }
    return {
      id: 9,
      characterId: 'omar',
      speakerName: 'Omar Moatasem',
      speakerRole: 'Sky-Bridge Keeper',
      accentColor: '#14B8A6',
      chirpHz: 295,
      voicePitch: 1.0,
      text: 'The six shrines await you, Don Cempa. Restore the Keeper Relics before the eclipse deepens!',
    };
  }, [progress]);

  useEffect(() => {
    audioEngine.speakDialogue(
      currentBeat.text,
      currentBeat.chirpHz,
      currentBeat.voicePitch,
      0.85,
      'en-US'
    );
  }, [currentBeat.id]);

  const pct = Math.round(progress * 100);

  const stageLabel =
    telemetry.tutorialPhase === 'thank_omar'
      ? 'Don Cempa Thanks Omar'
      : telemetry.tutorialPhase === 'wandering'
      ? 'Wandering the Plaza'
      : telemetry.tutorialPhase === 'french_booth'
      ? 'Story Cutscene · Café Français'
      : telemetry.tutorialPhase === 'handoff'
      ? 'Your Turn to Explore!'
      : `Animated Tutorial · ${pct}%`;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Top-Right Demo Status & Skip */}
      <div className="absolute top-4 right-4 pointer-events-auto flex items-center gap-2.5">
        <div className="coco-panel hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-none text-xs font-bold text-amber-100">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 ui-icon-wiggle" />
          <span>{stageLabel}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            audioEngine.stopSpeech();
            onSkip();
          }}
          className="coco-cta flex items-center gap-1.5 px-4 py-1.5 rounded-none text-xs font-black whitespace-nowrap cursor-pointer"
        >
          <span>Skip Prologue (Space/Esc)</span>
          <FastForward className="w-3.5 h-3.5 ui-arrow-nudge-r-idle" />
        </button>
      </div>

      {/* Bottom RPG Dialogue Textbox with Animated Mini Character Portrait Inside */}
      <div className="absolute bottom-4 inset-x-0 px-3 sm:px-6 flex flex-col items-center gap-2">
        <DialogueTextbox
          characterId={currentBeat.characterId}
          speakerName={currentBeat.speakerName}
          speakerRole={currentBeat.speakerRole}
          text={currentBeat.text}
          accentColor={currentBeat.accentColor}
          badgeText={
            telemetry.tutorialPhase === 'omar_math' && seg
              ? `${seg.code} · ${seg.equation}`
              : telemetry.tutorialPhase === 'french_booth'
              ? 'Café Français'
              : `Act ${currentBeat.id} / 9`
          }
          charDelayMs={36}
          voiceHz={currentBeat.chirpHz}
          onReplayVoice={() =>
            audioEngine.speakDialogue(
              currentBeat.text,
              currentBeat.chirpHz,
              currentBeat.voicePitch,
              0.85,
              'en-US'
            )
          }
          showAdvanceArrow={currentBeat.id < 9}
        />

        {/* Thin Tutorial Timeline Bar Below Textbox */}
        <div className="w-full max-w-3xl h-2 rounded-none bg-[#120B24] border-2 border-[#090612] overflow-hidden">
          <div
            className="h-full rounded-none bg-gradient-to-r from-teal-400 via-amber-400 to-violet-400 transition-all duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
