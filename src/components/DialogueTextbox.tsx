import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { CharacterPortrait } from './CharacterPortrait';
import { MarigoldIcon } from './Icons';

const CHARACTER_BLIP_HZ: Record<string, number> = {
  boss_skeleton: 138,
  player: 262,
  omar: 295,
  math: 305,
  french: 410,
  remas: 410,
  karma: 465,
  anas: 278,
  social_studies: 278,
  german: 380,
  alya: 380,
  ali: 315,
  adam: 255,
  english: 315,
  chem_adam: 445,
  chem_ali: 370,
  daniel: 328,
  elderly_woman: 355,
  narrator: 245,
};

interface DialogueTextboxProps {
  characterId: string;
  speakerName: string;
  speakerRole?: string;
  text: string;
  translation?: string;
  accentColor?: string;
  badgeText?: string;
  charDelayMs?: number;
  voiceHz?: number;
  variant?: 'default' | 'gba' | 'square';
  onTypingComplete?: () => void;
  onAdvance?: () => void;
  onReplayVoice?: () => void;
  showAdvanceArrow?: boolean;
  topRightActions?: React.ReactNode;
}

export const DialogueTextbox: React.FC<DialogueTextboxProps> = ({
  characterId,
  speakerName,
  speakerRole,
  text,
  translation,
  accentColor = '#F59E0B',
  badgeText,
  charDelayMs = 36,
  voiceHz,
  variant = 'default',
  onTypingComplete,
  onAdvance,
  onReplayVoice,
  showAdvanceArrow = true,
  topRightActions,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const [replayCount, setReplayCount] = useState(0);

  useEffect(() => {
    setVisibleChars(0);
    if (!text) {
      onTypingComplete?.();
      return;
    }

    const blipHz = voiceHz ?? CHARACTER_BLIP_HZ[characterId] ?? 300;
    const isBossVoice = characterId === 'boss_skeleton';
    let index = 0;

    const interval = window.setInterval(() => {
      index += 1;
      setVisibleChars(index);
      const ch = text[index - 1];
      if (ch && index % 2 === 1 && /[a-zA-Z0-9\u00C0-\u024F]/.test(ch)) {
        audioEngine.playTalkBlip(blipHz, isBossVoice);
      }
      if (index >= text.length) {
        window.clearInterval(interval);
        onTypingComplete?.();
      }
    }, charDelayMs);

    return () => window.clearInterval(interval);
  }, [text, charDelayMs, characterId, voiceHz, replayCount]);

  const isTyping = visibleChars < text.length;
  const isSpeaking = isTyping;
  const shownText = text.slice(0, visibleChars);

  const handleBoxClick = (el?: HTMLElement | null) => {
    el?.blur();
    if (isTyping) {
      setVisibleChars(text.length);
      onTypingComplete?.();
    } else {
      onAdvance?.();
    }
  };

  const maxWidthClass = variant === 'square' ? 'max-w-4xl' : 'max-w-3xl';
  const portraitVariant = variant === 'gba' ? 'gba' : variant === 'square' ? 'square' : undefined;
  const nameplateBg = characterId === 'boss_skeleton' ? '#991B1B' : accentColor;

  return (
    <div
      onClick={(e) => handleBoxClick(e.currentTarget)}
      role={onAdvance ? 'button' : undefined}
      tabIndex={onAdvance ? 0 : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBoxClick(e.currentTarget);
        }
      }}
      className={`pointer-events-auto relative w-full ${maxWidthClass} coco-panel coco-ornate rounded-none px-2.5 py-2 sm:px-4 sm:py-3.5 cursor-pointer select-none`}
    >
      {/* Subtle 2px bottom gold-accent divider bar inside frame */}
      <div
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px]"
        style={{ backgroundColor: nameplateBg }}
      />

      <div className="relative flex items-center gap-2.5 sm:gap-4 pt-0.5">
        {/* Sharp #090612-Outlined Portrait Bay */}
        <div
          className="w-14 h-14 sm:w-24 sm:h-24 shrink-0 rounded-none bg-[#120B24] border-[2.5px] border-[#090612] p-0.5 shadow-[3px_3px_0_#090612]"
          style={{ outline: `1px solid ${nameplateBg}` }}
        >
          <CharacterPortrait
            characterId={characterId}
            isSpeaking={isSpeaking}
            accentColor={nameplateBg}
            variant={portraitVariant}
          />
        </div>

        {/* High-Contrast Twilight Pixel-RPG Text Column */}
        <div className="flex-1 min-w-0 py-0.5 pr-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 rounded-none text-[10px] sm:text-sm font-black uppercase tracking-wider text-white border-2 border-[#090612] shadow-[2px_2px_0_#090612] truncate"
                style={{ backgroundColor: nameplateBg, textShadow: '1px 1px 0 #090612' }}
              >
                <MarigoldIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                {speakerName}
              </span>
              {speakerRole && (
                <span className="hidden sm:inline text-[11px] font-bold text-[#FDE68A]/85 truncate">
                  {speakerRole}
                </span>
              )}
              {badgeText && (
                <span className="font-mono-num text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-none bg-[#120B24] text-[#FDE047] border-2 border-[#090612]">
                  {badgeText}
                </span>
              )}
            </div>

            <div
              className="flex items-center gap-1 sm:gap-1.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {onReplayVoice && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setReplayCount((c) => c + 1);
                    onReplayVoice();
                  }}
                  title="Replay Voice"
                  className="coco-btn p-1 sm:p-1.5 rounded-none text-[#FDE047] cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 ui-icon-wiggle" />
                </button>
              )}
              {topRightActions}
            </div>
          </div>

          <p className="text-xs sm:text-base font-bold text-[#FAF5EE] leading-snug sm:leading-relaxed min-h-[2.25rem] sm:min-h-[2.75rem]">
            {shownText}
            {isTyping && (
              <span
                className="inline-block w-2 h-3.5 sm:w-2.5 sm:h-4 ml-1 align-middle animate-pulse rounded-none"
                style={{ backgroundColor: nameplateBg }}
              />
            )}
          </p>

          {translation && (
            <p className="text-[10px] sm:text-xs font-medium text-[#FDE68A]/80 italic leading-snug mt-1 pt-1 border-t border-[#D99B26]/35">
              {translation}
            </p>
          )}
        </div>
      </div>

      {/* Stepped Pixel Advance Indicator */}
      {showAdvanceArrow && !isTyping && (
        <div
          className="textbox-arrow-bounce absolute bottom-2.5 right-3.5 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[9px]"
          style={{ borderTopColor: '#FDE047' }}
        />
      )}
    </div>
  );
};
