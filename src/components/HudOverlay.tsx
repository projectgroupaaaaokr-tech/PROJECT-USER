import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpToLine,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  Gamepad2,
  Pause,
  Square,
  Swords,
} from 'lucide-react';
import { NPC_PROFILES } from '../data/projectContent';
import { PETS_CATALOG, PetId, PlayerProgressSummary } from '../data/petsAndMastery';
import { ROOM_WALK_RECTS, isInsideWalkRect } from '../engine/cityLayout';
import { QuestNodeDef, SideQuestId, SubjectId, TelemetrySnapshot } from '../types/game';
import { SIDE_QUESTS } from '../data/sideQuests';
import {
  CalaveraCrestIcon,
  MarigoldCoinIcon,
  PetIcon,
  PixelBookIcon,
  PixelCrownIcon,
  PixelDiamondIcon,
  SubjectIcon,
} from './Icons';
import { MobileArrowPad } from './MobileControls';
import { RadarMinimap } from './RadarMinimap';

interface HudOverlayProps {
  telemetry: TelemetrySnapshot;
  activeQuestId: SubjectId;
  completedRelics: Set<SubjectId>;
  completedSideQuests: Set<SideQuestId>;
  questBanner: string | null;
  muted: boolean;
  coins: number;
  progress: PlayerProgressSummary;
  ownedPetsCount: number;
  equippedPet: PetId | null;
  onSelectQuest: (id: SubjectId) => void;
  onToggleMute: () => void;
  onTalkNpc: (id: SubjectId) => void;
  onOpenSideQuest: (id: SideQuestId) => void;
  onActivateQuestNode: (node: QuestNodeDef) => void;
  onEnterDoor: () => void;
  onTeleportOutside: () => void;
  onTeleportHallway: () => void;
  onTeleportNpc: (id: SubjectId) => void;
  onStopAutoTrace: () => void;
  onOpenGuide: () => void;
  onOpenPetsShop: () => void;
  onOpenMastery: () => void;
  onToggleShiftLock: () => void;
  onPause: () => void;
  onStartBoss: () => void;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onTouchMove: (x: number, z: number) => void;
  onTouchJump: () => void;
}

const SUBJECT_SHORT: Record<SubjectId, string> = {
  math: 'Math',
  english: 'English',
  chemistry: 'Chem',
  french: 'French',
  german: 'German',
  social_studies: 'Social',
};

function getCurrentDistrictLabel(telemetry: TelemetrySnapshot): string {
  if (telemetry.currentRoom === 'math' && telemetry.onMathBridge) {
    return 'Period 1 · Sky-Graph Catwalk';
  }
  const rects = ROOM_WALK_RECTS[telemetry.currentRoom] ?? [];
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    if (isInsideWalkRect(telemetry.playerX, telemetry.playerZ, rect, -0.5)) {
      return rect.label;
    }
  }
  if (telemetry.currentRoom === 'hallway') return 'Instituto del Pueblo · Main Hallway';
  if (telemetry.currentRoom === 'outside') return 'Pueblo Courtyard';
  return 'Classroom';
}

function getSchoolPeriodLabel(done: number): string {
  if (done >= 6) return 'Final Bell · Twilight';
  if (done >= 4) return 'Instituto · Sunset';
  if (done >= 2) return 'Instituto · Midday';
  return 'Instituto · Morning';
}

export const HudOverlay: React.FC<HudOverlayProps> = React.memo(({
  telemetry,
  activeQuestId,
  completedRelics,
  completedSideQuests,
  questBanner,
  muted,
  coins,
  progress,
  ownedPetsCount,
  equippedPet,
  onSelectQuest,
  onToggleMute,
  onTalkNpc,
  onOpenSideQuest,
  onActivateQuestNode,
  onEnterDoor,
  onTeleportOutside,
  onTeleportHallway,
  onTeleportNpc,
  onStopAutoTrace,
  onOpenGuide,
  onOpenPetsShop,
  onOpenMastery,
  onToggleShiftLock,
  onPause,
  onStartBoss,
  showTouchControls,
  onToggleTouchControls,
  onTouchMove,
  onTouchJump,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const lastJumpTapRef = useRef(0);

  const triggerTouchJumpSafe = () => {
    const now = performance.now();
    if (now - lastJumpTapRef.current < 140) return;
    lastJumpTapRef.current = now;
    onTouchJump();
  };

  const nearbyNpc = telemetry.nearbyNpcId
    ? NPC_PROFILES.find((n) => n.id === telemetry.nearbyNpcId)
    : null;

  const nearbySideQuest = telemetry.nearbySideQuestId
    ? SIDE_QUESTS.find((s) => s.id === telemetry.nearbySideQuestId)
    : null;

  const nearbyDoor = telemetry.nearbyDoor;

  const currentZone = useMemo(
    () => getCurrentDistrictLabel(telemetry),
    [telemetry.currentRoom, telemetry.onMathBridge, telemetry.playerX, telemetry.playerZ]
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-1.5 sm:p-3">
      {/* Subtle Twilight Perimeter Vignette */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 hud-fog-drift"
        style={{
          background:
            'radial-gradient(ellipse 88% 82% at 50% 46%, rgba(25,14,48,0) 60%, rgba(18,10,36,0.16) 85%, rgba(10,5,22,0.32) 100%)',
        }}
      />
      <div
        className="fixed inset-x-0 bottom-0 h-28 pointer-events-none -z-10"
        style={{
          background:
            'linear-gradient(to top, rgba(16,9,34,0.28) 0%, rgba(16,9,34,0.08) 55%, rgba(16,9,34,0) 100%)',
        }}
      />

      {telemetry.shiftLock && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <div className="relative w-6 h-6 border-2 border-amber-300 bg-[#090612]/30 flex items-center justify-center">
            <span className="w-1.5 h-1.5 bg-amber-300" />
          </div>
        </div>
      )}

      {/* TOP ROW: Ornate Calavera Crest Plaque & Right Controls */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left Crest Plaque & Primary Actions */}
        <div className="pointer-events-auto flex flex-col items-start gap-1 sm:gap-1.5 min-w-0">
          <div className="coco-panel rounded-none px-2 py-1 sm:px-2.5 sm:py-1.5 flex items-center gap-1.5 sm:gap-2.5">
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-[#120B24] border border-[#090612] flex items-center justify-center shrink-0">
              <CalaveraCrestIcon animated className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
            </div>
            <div className="flex flex-col gap-0.5 sm:gap-1 min-w-0">
              <div className="flex items-center gap-1 sm:gap-1.5 font-mono-num text-[9.5px] sm:text-[11px] font-semibold tracking-wide text-[#FAF5EE] whitespace-nowrap">
                <span className="text-amber-300">
                  {getSchoolPeriodLabel(progress.completedReadyCount)}
                </span>
                <span className="text-[#FAF5EE]/35" aria-hidden="true">
                  ·
                </span>
                <span>
                  {progress.completedReadyCount}/{progress.readySubjectsCount}
                </span>
                <span className="text-[#FAF5EE]/35" aria-hidden="true">
                  ·
                </span>
                <span>
                  {telemetry.marigoldsCollected}/{telemetry.totalMarigolds} 🌸
                </span>
              </div>
              <div className="w-full min-w-[112px] sm:min-w-[155px] h-1 sm:h-1.5 bg-[#090514] border border-amber-300/30 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-fuchsia-400 transition-all duration-300"
                  style={{ width: `${Math.max(4, progress.gameCompletionPct)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onOpenMastery}
              className="coco-btn flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-none text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PixelCrownIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Map</span>
            </button>

            <button
              onClick={onOpenPetsShop}
              className="coco-btn flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-none text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PetIcon petId={equippedPet ?? 'xolo_pup'} animated className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>
                {ownedPetsCount}/{PETS_CATALOG.length}
              </span>
            </button>

            <button
              onClick={onOpenGuide}
              className="coco-btn flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-none text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PixelBookIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Codex</span>
            </button>

            {progress.readySubjectsCount > 0 &&
              progress.completedReadyCount >= progress.readySubjectsCount && (
                <button
                  onClick={onStartBoss}
                  title="Face El Rey Calavera"
                  className="coco-btn flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-none text-[10px] sm:text-[11px] font-semibold text-rose-200 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Swords className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400 shrink-0" />
                  <span>Boss</span>
                </button>
              )}
          </div>
        </div>

        {/* Top-Right Coin Readout + Touch Pad Toggle + Pause */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-none coco-panel text-[10px] sm:text-xs font-mono-num font-semibold text-amber-200 whitespace-nowrap shrink-0">
            <MarigoldCoinIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{coins}</span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTouchControls();
            }}
            title={showTouchControls ? 'Hide On-Screen Controls' : 'Show On-Screen Controls'}
            className={`p-1.5 sm:p-2 rounded-none cursor-pointer ${
              showTouchControls ? 'coco-cta' : 'coco-btn'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            title="Pause"
            className="coco-btn p-1.5 sm:p-2 rounded-none cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* CENTER-TOP MATH BRIDGE SEGMENT / BANNER */}
      <div className="flex flex-col items-center gap-2 my-auto pointer-events-none">
        {(telemetry.onMathBridge || telemetry.autoTracing) && telemetry.activeSegment && (
          <div className="pointer-events-auto coco-panel coco-ornate rounded-none px-5 py-2.5 text-center">
            <div className="flex items-center justify-center gap-2.5 text-[11px] uppercase tracking-wider font-bold">
              <span style={{ color: telemetry.activeSegment.color }}>
                {telemetry.activeSegment.code} · {telemetry.activeSegment.name}
              </span>
              {telemetry.autoTracing && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStopAutoTrace();
                  }}
                  className="coco-btn inline-flex items-center gap-1 px-2 py-0.5 rounded-none text-rose-200 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5" />
                  End Auto-Walk
                </button>
              )}
            </div>
            <div className="font-mono-num text-sm font-semibold text-[#FAF5EE] mt-0.5">
              {telemetry.activeSegment.equation}{' '}
              <span className="text-amber-300 text-xs ml-2">
                {`{${telemetry.activeSegment.domainText}}`}
              </span>
            </div>
            <div className="font-mono-num text-[11px] text-[#FAF5EE]/70">
              x = {telemetry.mathX?.toFixed(2)} · y = {telemetry.mathY?.toFixed(2)}
            </div>
          </div>
        )}

        {questBanner && (
          <div className="pointer-events-auto coco-panel coco-ornate rounded-none flex items-center gap-2 px-4 py-2 text-xs font-semibold text-amber-100">
            <PixelDiamondIcon className="w-4 h-4 shrink-0" />
            <span>{questBanner}</span>
          </div>
        )}
      </div>

      {/* BOTTOM ROW: Context Prompts + Single-Row Fast-Travel Dock + Cartographic Minimap */}
      <div className="flex items-end justify-between gap-2 sm:gap-3">
        {/* Bottom-Left Action Prompts + Single-Row Travel Dock */}
        <div className="flex flex-col items-start gap-1.5 sm:gap-2 min-w-0 max-w-[calc(100vw-135px)] sm:max-w-[calc(100vw-218px)]">
          {/* Context-Sensitive Interact Prompts */}
          {telemetry.nearbyQuestNode && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateQuestNode(telemetry.nearbyQuestNode!);
              }}
              className="coco-cta pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="text-[11px] sm:text-sm font-bold">
                Examine {telemetry.nearbyQuestNode.label}
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                E
              </span>
            </button>
          )}

          {!telemetry.nearbyQuestNode && nearbyNpc && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onTalkNpc(nearbyNpc.id);
              }}
              className="coco-cta pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SubjectIcon id={nearbyNpc.id} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="text-[11px] sm:text-sm font-bold">
                Speak · {nearbyNpc.name}
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                E
              </span>
            </button>
          )}

          {!telemetry.nearbyQuestNode && !nearbyNpc && nearbySideQuest && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSideQuest(nearbySideQuest.id);
              }}
              className="coco-cta pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PixelCrownIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="text-[11px] sm:text-sm font-bold">
                {completedSideQuests.has(nearbySideQuest.id) ? 'Replay' : 'Enter'}{' '}
                {nearbySideQuest.title}
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                E
              </span>
            </button>
          )}

          {!telemetry.nearbyQuestNode && !nearbyNpc && !nearbySideQuest && nearbyDoor && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onEnterDoor();
              }}
              className="coco-cta pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="text-[11px] sm:text-sm font-bold">
                Enter · {nearbyDoor.label}
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 bg-[#090612] text-amber-300 font-mono-num text-[10px] font-bold">
                E
              </span>
            </button>
          )}

          {/* Mobile Friendly In-Screen Directional Arrows */}
          {showTouchControls && !telemetry.autoTracing && (
            <MobileArrowPad onMove={onTouchMove} />
          )}

          {/* Single-Row Fast-Travel Dock + Live District Header */}
          {!telemetry.autoTracing && (
            <div className="pointer-events-auto flex flex-col items-start max-w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDockCollapsed((c) => !c);
                }}
                className="coco-btn flex items-center gap-1.5 sm:gap-2 px-2 py-0.5 sm:px-3 sm:py-1 rounded-none border-b-0 text-[9.5px] sm:text-[10.5px] font-mono-num tracking-wider text-amber-200/90 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="max-w-[96px] sm:max-w-none truncate">{currentZone}</span>
                <span className="text-[#FAF5EE]/35" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#FAF5EE]/75 uppercase">
                  {dockCollapsed ? 'Travel' : 'Hide'}
                </span>
                {dockCollapsed ? (
                  <ChevronUp className="w-3 h-3 text-amber-300 shrink-0" />
                ) : (
                  <ChevronDown className="w-3 h-3 text-amber-300 shrink-0" />
                )}
              </button>

              {!dockCollapsed && (
                <div className="coco-panel rounded-none p-1.5 flex items-center flex-nowrap overflow-x-auto studio-scroll gap-1 max-w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTeleportOutside();
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-[11.5px] font-medium whitespace-nowrap shrink-0 border-2 transition-colors cursor-pointer ${
                      telemetry.currentRoom === 'outside'
                        ? 'bg-amber-400/20 border-amber-300 text-[#FFFDF7]'
                        : 'bg-transparent border-transparent hover:bg-white/8 hover:border-amber-300/35 text-[#FAF5EE]/85'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Pueblo Campus</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTeleportHallway();
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-[11.5px] font-medium whitespace-nowrap shrink-0 border-2 transition-colors cursor-pointer ${
                      telemetry.currentRoom === 'hallway'
                        ? 'bg-amber-400/20 border-amber-300 text-[#FFFDF7]'
                        : 'bg-transparent border-transparent hover:bg-white/8 hover:border-amber-300/35 text-[#FAF5EE]/85'
                    }`}
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>School Hallway</span>
                  </button>

                  {NPC_PROFILES.map((npc) => {
                    const isActive = telemetry.currentRoom === npc.id || npc.id === activeQuestId;
                    const isDone = completedRelics.has(npc.id);

                    return (
                      <button
                        type="button"
                        key={npc.id}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectQuest(npc.id);
                          onTeleportNpc(npc.id);
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-[11.5px] font-medium whitespace-nowrap shrink-0 border-2 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-amber-400/20 border-amber-300 text-[#FFFDF7]'
                            : 'bg-transparent border-transparent hover:bg-white/8 hover:border-amber-300/35 text-[#FAF5EE]/85'
                        }`}
                      >
                        <SubjectIcon id={npc.id} animated className="w-3.5 h-3.5 shrink-0" />
                        <span>{npc.name.split(' ')[0]}</span>
                        <span className="text-[10px] text-[#FAF5EE]/55">
                          {SUBJECT_SHORT[npc.id]}
                        </span>
                        {isDone && (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {!showTouchControls && !telemetry.autoTracing && (
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#090612]/75 border border-amber-300/25 text-[10px] font-mono-num text-[#FAF5EE]/80 whitespace-nowrap">
              <span>WASD Move</span>
              <span className="text-amber-300/50">·</span>
              <span>Space Jump</span>
              <span className="text-amber-300/50">·</span>
              <span>E Interact</span>
              <span className="text-amber-300/50">·</span>
              <span>Drag Cam</span>
              <span className="text-amber-300/50">·</span>
              <span>Shift Lock</span>
              <span className="text-amber-300/50">·</span>
              <span>M Map</span>
            </div>
          )}
        </div>

        {/* Bottom-Right Mobile Jump + Cartographic Minimap */}
        <div className="flex items-end gap-1.5 sm:gap-2">
          {showTouchControls && !telemetry.autoTracing && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerTouchJumpSafe();
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                triggerTouchJumpSafe();
              }}
              className="pointer-events-auto touch-none select-none coco-cta flex flex-col items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-none text-[8.5px] sm:text-[10px] font-pixel text-[#120B24] cursor-pointer active:scale-95"
              aria-label="Jump"
            >
              <ArrowUpToLine className="w-4 h-4 sm:w-5 sm:h-5 mb-0.5" />
              <span>JUMP</span>
            </button>
          )}

          <RadarMinimap
            telemetry={telemetry}
            activeQuestId={activeQuestId}
            completedRelics={completedRelics}
            completedSideQuests={completedSideQuests}
            muted={muted}
            onToggleShiftLock={onToggleShiftLock}
            onToggleMute={onToggleMute}
          />
        </div>
      </div>
    </div>
  );
});
