import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { NPC_PROFILES } from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';
import { QuestNodeDef } from '../types/game';
import { SubjectIcon } from './Icons';

interface QuestChallengeModalProps {
  node: QuestNodeDef;
  onSolved: (nodeId: string) => void;
  onClose: () => void;
}

export const QuestChallengeModal: React.FC<QuestChallengeModalProps> = ({
  node,
  onSolved,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);

  const npc = NPC_PROFILES.find((n) => n.id === node.subjectId);
  const challenge = node.challenge;
  if (!challenge) return null;

  const handleSelect = (idx: number) => {
    setSelectedIndex(idx);
    if (idx === challenge.correctIndex) {
      setSolved(true);
      audioEngine.playMarigoldPickup(4);
    } else {
      audioEngine.playUiClick();
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#090612]/88 flex items-center justify-center p-2.5 sm:p-4">
      <div className="coco-panel coco-ornate w-full max-w-xl max-h-[92dvh] flex flex-col rounded-none overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-3 sm:px-5 sm:py-3.5 bg-[#120B24] border-b-[3px] border-[#090612] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-none flex items-center justify-center border-2 border-[#090612] bg-[#2B2144]">
              <SubjectIcon id={node.subjectId} className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono-num uppercase tracking-wider" style={{ color: node.color }}>
                {npc?.name} · {npc?.stepTag}
              </div>
              <h2 className="font-crest text-base font-bold text-[#FAF5EE]">{node.label}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            title="Close Challenge"
            className="coco-btn p-2 rounded-none text-[#FAF5EE]/85 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-4 overflow-y-auto studio-scroll">
          <div className="text-xs font-mono-num text-amber-300 font-semibold">{node.hint}</div>

          <p className="text-sm sm:text-base font-semibold text-[#FAF5EE] bg-[#120B24] border-2 border-[#090612] rounded-none p-4 leading-relaxed">
            {challenge.question}
          </p>

          <div className="space-y-2">
            {challenge.options.map((opt, idx) => {
              const isChosen = selectedIndex === idx;
              const isCorrectOption = idx === challenge.correctIndex;
              let btnStyle = 'coco-btn text-[#FAF5EE]';
              if (isChosen && isCorrectOption) {
                btnStyle = 'bg-emerald-950 border-[2.5px] border-[#090612] text-emerald-100 shadow-[3px_3px_0_#090612]';
              } else if (isChosen && !isCorrectOption) {
                btnStyle = 'bg-rose-950 border-[2.5px] border-[#090612] text-rose-100 shadow-[3px_3px_0_#090612]';
              }

              return (
                <button
                  key={idx}
                  onClick={() => !solved && handleSelect(idx)}
                  disabled={solved}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-none text-left text-xs sm:text-sm font-medium cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {isChosen && isCorrectOption && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {isChosen && !isCorrectOption && (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedIndex !== null && !solved && (
            <div className="text-xs text-rose-200 bg-rose-950 border-2 border-[#090612] rounded-none px-3.5 py-2">
              The bridge glyph dims — test another solution.
            </div>
          )}

          {solved && (
            <div className="bg-emerald-950/45 border-2 border-[#090612] rounded-none p-3.5 space-y-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm text-emerald-100 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{challenge.explanation}</span>
              </div>
              <button
                onClick={() => {
                  onSolved(node.id);
                  onClose();
                }}
                className="coco-cta w-full py-2.5 rounded-none text-xs sm:text-sm font-bold cursor-pointer"
              >
                Seal Waystone &amp; Continue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
