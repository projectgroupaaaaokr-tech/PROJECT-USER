import React, { useEffect, useState } from 'react';
import { CheckCircle2, Compass, Film, Sparkles } from 'lucide-react';
import { LIVING_OFRENDA_CHAPTERS, SubjectLoreChapter } from '../data/livingOfrendaLore';
import { audioEngine } from '../engine/audioEngine';
import { SubjectId } from '../types/game';
import { SubjectIcon } from './Icons';

interface OfrendaPuzzleBoardProps {
  completedRelics: Set<SubjectId>;
  onJumpToSubject: (id: SubjectId) => void;
  onReplayCutscene: (id: SubjectId) => void;
}

export const OfrendaPuzzleBoard: React.FC<OfrendaPuzzleBoardProps> = ({
  completedRelics,
  onJumpToSubject,
  onReplayCutscene,
}) => {
  const firstOpenId =
    (LIVING_OFRENDA_CHAPTERS.find((c) => !completedRelics.has(c.id)) ?? LIVING_OFRENDA_CHAPTERS[0])
      .id;

  const [selectedId, setSelectedId] = useState<SubjectId>(firstOpenId);
  const [pulseFrame, setPulseFrame] = useState(0);

  useEffect(() => {
    setSelectedId(firstOpenId);
  }, [firstOpenId]);

  useEffect(() => {
    const id = window.setInterval(() => setPulseFrame((f) => (f + 1) % 8), 140);
    return () => window.clearInterval(id);
  }, []);

  const selectedChapter: SubjectLoreChapter =
    LIVING_OFRENDA_CHAPTERS.find((c) => c.id === selectedId) ?? LIVING_OFRENDA_CHAPTERS[0];
  const selectedCompleted = completedRelics.has(selectedChapter.id);

  return (
    <div className="bg-[#110922] border-[3px] border-[#090612] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <h3 className="font-crest text-base sm:text-lg font-bold text-[#FAF5EE]">
            Living Ofrenda Puzzle Map ({completedRelics.size}/6 Pieces Assembled)
          </h3>
        </div>
        <span className="font-mono-num text-[11px] text-amber-200/80">
          Collect all six interlocking seals in any order across Instituto del Pueblo
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: 3x2 Interlocking Puzzle Tapestry */}
        <div className="lg:col-span-7 bg-[#090612] border-2 border-amber-400/35 p-3 flex flex-col justify-center">
          <div className="relative grid grid-cols-3 gap-2.5">
            {LIVING_OFRENDA_CHAPTERS.map((ch) => {
              const done = completedRelics.has(ch.id);
              const active = ch.id === selectedId;
              const flickerBright = pulseFrame % 4 < 2;

              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setSelectedId(ch.id);
                  }}
                  style={{
                    borderColor: active
                      ? '#FEF08A'
                      : done
                      ? ch.accentColor
                      : flickerBright
                      ? '#F59E0B'
                      : '#2D214D',
                  }}
                  className={`relative min-h-[106px] p-2.5 border-[3px] text-left flex flex-col justify-between transition-transform hover:scale-[1.02] cursor-pointer shadow-[3px_3px_0_#000] ${
                    done ? 'bg-[#231640]' : 'bg-[#1A1132]'
                  }`}
                >
                  {/* Puzzle Notch Accents */}
                  {ch.pieceGridPos.col < 2 && (
                    <span
                      className="hidden sm:block absolute -right-2 top-1/2 -translate-y-1/2 w-2.5 h-4 border-y-2 border-r-2 border-[#090612] z-10"
                      style={{
                        backgroundColor: done ? ch.accentColor : '#312352',
                      }}
                    />
                  )}
                  {ch.pieceGridPos.row === 0 && (
                    <span
                      className="hidden sm:block absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-2.5 border-x-2 border-b-2 border-[#090612] z-10"
                      style={{
                        backgroundColor: done ? ch.accentColor : '#312352',
                      }}
                    />
                  )}

                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="font-pixel text-[8px] uppercase"
                      style={{ color: ch.accentColor }}
                    >
                      Seal {ch.period}
                    </span>
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="font-pixel text-[7px] text-amber-300">OPEN</span>
                    )}
                  </div>

                  <div className="my-1 flex items-center justify-center">
                    <SubjectIcon id={ch.id} animated={done} className="w-7 h-7" />
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-[#FAF5EE] truncate">
                      {ch.pieceName}
                    </div>
                    <div className="text-[10px] text-[#FAF5EE]/65 truncate">
                      {ch.subjectLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Selected Puzzle Piece Lore Inspector */}
        <div className="lg:col-span-5 bg-[#191032] border-2 border-[#090612] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-pixel text-[8px] uppercase"
                style={{ color: selectedChapter.accentColor }}
              >
                Period {selectedChapter.period} · {selectedChapter.teacherLabel}
              </span>
              <span
                className={`font-pixel text-[8px] ${
                  selectedCompleted ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {selectedCompleted ? 'COLLECTED' : 'AVAILABLE'}
              </span>
            </div>

            <h4 className="font-crest text-base font-bold text-[#FAF5EE]">
              {selectedChapter.chapterTitle}
            </h4>

            <div className="text-[11px] font-mono-num font-bold text-amber-300">
              {selectedChapter.curseBrokenText}
            </div>

            <p className="text-xs text-[#FAF5EE]/85 leading-relaxed">
              {selectedCompleted
                ? selectedChapter.loreSummary
                : `Step into ${selectedChapter.subjectLabel} with ${selectedChapter.teacherLabel} to collect "${selectedChapter.pieceName}" and connect this puzzle piece to the Living Ofrenda.`}
            </p>

            {selectedCompleted && (
              <p className="text-[11px] text-emerald-200/90 font-medium">
                {selectedChapter.nextHookText}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t-2 border-[#090612]">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onJumpToSubject(selectedChapter.id);
              }}
              className="coco-cta flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{selectedCompleted ? 'Visit Classroom' : 'Play Classroom'}</span>
            </button>

            {selectedCompleted && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onReplayCutscene(selectedChapter.id);
                }}
                className="coco-btn flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Replay Story</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
