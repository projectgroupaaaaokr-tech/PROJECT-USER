import React from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { PUEBLO_THREADS } from '../data/livingOfrendaLore';
import { NPC_PROFILES, SUBJECT_UNLOCK_ORDER } from '../data/projectContent';
import { PETS_CATALOG, PetId, PlayerProgressSummary } from '../data/petsAndMastery';
import { SIDE_QUESTS } from '../data/sideQuests';
import { SideQuestId, SubjectId } from '../types/game';
import {
  MarigoldCoinIcon,
  MarigoldIcon,
  PixelBookIcon,
  PixelCrownIcon,
  PixelFlameIcon,
  SubjectIcon,
} from './Icons';
import { OfrendaPuzzleBoard } from './OfrendaPuzzleBoard';

interface MasteryModalProps {
  progress: PlayerProgressSummary;
  coins: number;
  marigoldsCollected: number;
  totalMarigolds: number;
  completedRelics: Set<SubjectId>;
  completedSideQuests: Set<SideQuestId>;
  ownedPets: Set<PetId>;
  onClose: () => void;
  onJumpToSubject: (id: SubjectId) => void;
  onReplayCutscene: (id: SubjectId) => void;
  onOpenSideQuest: (id: SideQuestId) => void;
  onOpenPetsShop: () => void;
}

export const MasteryModal: React.FC<MasteryModalProps> = ({
  progress,
  coins,
  marigoldsCollected,
  totalMarigolds,
  completedRelics,
  completedSideQuests,
  ownedPets,
  onClose,
  onJumpToSubject,
  onReplayCutscene,
  onOpenSideQuest,
  onOpenPetsShop,
}) => {
  const unlockedSideQuests = SIDE_QUESTS.filter(
    (sq) => completedRelics.size >= sq.unlockAfterCount
  );
  const lockedSideQuestCount = SIDE_QUESTS.length - unlockedSideQuests.length;

  return (
    <div className="fixed inset-0 z-40 bg-[#0B0618]/86 flex items-center justify-center p-2 sm:p-6">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#150D29] border-[3px] border-[#090612] shadow-[6px_6px_0_#090612] overflow-hidden">
        <div className="h-[3px] w-full bg-gradient-to-r from-amber-500 via-fuchsia-500 to-amber-500 shrink-0" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 py-3 sm:px-5 sm:py-4 border-b-2 border-[#090612] bg-[#100920]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-400 border-2 border-[#090612] flex items-center justify-center shrink-0">
              <PixelBookIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-crest text-lg sm:text-xl font-bold text-[#FAF5EE]">
                Living Ofrenda Puzzle Map &amp; Quests
              </h2>
              <p className="text-xs text-[#FAF5EE]/70">
                Assemble all six interlocking classroom seals inside Instituto del Pueblo and awaken the barrios to stop El Rey Calavera.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            title="Close"
            className="coco-btn p-2 rounded-none text-[#FAF5EE]/85 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-5 overflow-y-auto studio-scroll space-y-4 sm:space-y-5">
          {/* Interactive 6-Piece Living Ofrenda Puzzle Board */}
          <OfrendaPuzzleBoard
            completedRelics={completedRelics}
            onJumpToSubject={(id) => {
              onClose();
              onJumpToSubject(id);
            }}
            onReplayCutscene={(id) => {
              onClose();
              onReplayCutscene(id);
            }}
          />

          {/* Top 3 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* World Completion % */}
            <div className="bg-[#1D1238] border-2 border-[#090612] p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-num uppercase tracking-wider text-emerald-300">
                <span>Pueblo Completion</span>
                <span className="text-base font-bold text-[#FAF5EE]">
                  {progress.gameCompletionPct}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#090612] border border-emerald-400/35 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${progress.gameCompletionPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#FAF5EE]/70">
                {progress.completedReadyCount}/{progress.readySubjectsCount} Main ·{' '}
                {completedSideQuests.size}/{SIDE_QUESTS.length} Side Quests
              </p>
            </div>

            {/* Awakening Seal Progress */}
            <div className="bg-[#1D1238] border-2 border-[#090612] p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-num uppercase tracking-wider text-amber-300">
                <span>Main Relics</span>
                <span className="text-base font-bold text-[#FAF5EE]">
                  {progress.completedReadyCount} / {progress.readySubjectsCount}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#090612] border border-amber-400/35 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{
                    width: `${
                      progress.readySubjectsCount > 0
                        ? Math.round((progress.completedReadyCount / progress.readySubjectsCount) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#FAF5EE]/70 flex items-center gap-1.5">
                <PixelFlameIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Six seals unite the Living Ofrenda</span>
              </p>
            </div>

            {/* Coins & Companions */}
            <div className="bg-[#1D1238] border-2 border-[#090612] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MarigoldCoinIcon className="w-6 h-6" />
                  <div>
                    <div className="text-[10px] font-mono-num uppercase tracking-wider text-amber-300">
                      Marigold Coins
                    </div>
                    <div className="font-mono-num text-lg font-bold text-[#FAF5EE]">
                      {coins}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onOpenPetsShop}
                  className="coco-cta px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Pets ({ownedPets.size}/{PETS_CATALOG.length})
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#FAF5EE]/70 mt-2">
                <MarigoldIcon animated className="w-4 h-4 shrink-0" />
                <span>
                  {marigoldsCollected}/{totalMarigolds} Plaza Marigolds gathered
                </span>
              </div>
            </div>
          </div>

          {/* Unlocked School Period Challenges */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-mono-num uppercase tracking-wider text-amber-300">
              <span>Instituto del Pueblo · Active Classrooms</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {NPC_PROFILES.map((npc) => {
                const done = completedRelics.has(npc.id);
                const periodNum = SUBJECT_UNLOCK_ORDER.indexOf(npc.id) + 1;

                return (
                  <button
                    key={npc.id}
                    onClick={() => {
                      onClose();
                      onJumpToSubject(npc.id);
                    }}
                    className={`text-left p-3 border-2 transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-950/45 border-emerald-400/65'
                        : 'bg-[#1D1238] border-[#090612] hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <SubjectIcon id={npc.id} className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-semibold text-[#FAF5EE] truncate">
                          Period {periodNum} · {npc.name}
                        </span>
                      </div>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: npc.accentColor }}>
                      {npc.id === 'math'
                        ? `Math Sky-Bridge (${progress.mathCheckpointsDone}/${progress.mathCheckpointsTotal})`
                        : npc.stepTag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Open-World Pueblo Side Quests */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-mono-num uppercase tracking-wider text-amber-300">
              <span>Open-World Pueblo · Unlocked Side Quests (+75 Coins Each)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {unlockedSideQuests.map((sq) => {
                const done = completedSideQuests.has(sq.id);
                const thread = PUEBLO_THREADS.find((t) => t.id === sq.id);
                return (
                  <button
                    key={sq.id}
                    onClick={() => {
                      onClose();
                      onOpenSideQuest(sq.id);
                    }}
                    className={`text-left p-3 border-2 transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-950/45 border-emerald-400/65'
                        : 'bg-[#1D1238] border-[#090612] hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <PixelCrownIcon className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-bold text-[#FAF5EE] truncate">
                          {sq.title}
                        </span>
                      </div>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <span className="text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
                          +{sq.rewardCoins}c
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: sq.accentColor }}>
                      {sq.district} · {sq.npcName}
                    </div>
                    <div className="text-[10px] text-[#FAF5EE]/75 mt-0.5 leading-snug">
                      {thread ? thread.loreNote : sq.subtitle}
                    </div>
                  </button>
                );
              })}

              {lockedSideQuestCount > 0 && (
                <div className="text-left p-3 border-2 border-[#090612] bg-[#120B24] flex flex-col justify-center gap-1 opacity-80">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>{lockedSideQuestCount} Outdoor Barrio Quest{lockedSideQuestCount > 1 ? 's' : ''} Unawakened</span>
                  </div>
                  <p className="text-[11px] text-[#FAF5EE]/65 leading-snug">
                    Complete Period classrooms inside Instituto del Pueblo to awaken more open-world pueblo events.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
