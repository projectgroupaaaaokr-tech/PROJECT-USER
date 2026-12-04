import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Play, Swords } from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { downloadWholeGameHtml } from '../utils/downloadWholeGameHtml';
import {
  CalaveraCrestIcon,
  MarigoldIcon,
  PixelBookIcon,
} from './Icons';
import { TitleCharactersLineup } from './TitleCharactersLineup';

interface TitleScreenProps {
  onStart: () => void;
  onStartBoss: () => void;
  onOpenGuide: () => void;
}

const STATIC_PIXEL_STARS = [
  { x: '8%', y: '14%', size: 3, color: '#FDE047' },
  { x: '16%', y: '26%', size: 2, color: '#C4B5FD' },
  { x: '24%', y: '11%', size: 2, color: '#FAF5EE' },
  { x: '34%', y: '21%', size: 3, color: '#F59E0B' },
  { x: '48%', y: '12%', size: 2, color: '#FAF5EE' },
  { x: '62%', y: '18%', size: 3, color: '#38BDF8' },
  { x: '73%', y: '10%', size: 2, color: '#FAF5EE' },
  { x: '84%', y: '23%', size: 3, color: '#FDE047' },
  { x: '91%', y: '15%', size: 2, color: '#C4B5FD' },
  { x: '12%', y: '41%', size: 2, color: '#FAF5EE' },
  { x: '88%', y: '39%', size: 2, color: '#F59E0B' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onStartBoss,
  onOpenGuide,
}) => {
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isEntering, setIsEntering] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const enterTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const handlePressPlay = useCallback(() => {
    if (isEntering) return;
    setIsEntering(true);
    audioEngine.unlockAndStartMusic();
    audioEngine.playUiClick();
    audioEngine.playJump();

    fadeTimerRef.current = window.setTimeout(() => {
      setFadeOut(true);
    }, 740);

    enterTimerRef.current = window.setTimeout(() => {
      onStart();
    }, 940);
  }, [isEntering, onStart]);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current !== null) window.clearTimeout(enterTimerRef.current);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handlePressPlay();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handlePressPlay]);

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden select-none"
      style={{
        background: 'linear-gradient(180deg, #0D071D 0%, #191034 52%, #110A24 100%)',
      }}
    >
      {/* Static Pixel Sky Stars (No background map animation) */}
      <div className="pointer-events-none absolute inset-0">
        {STATIC_PIXEL_STARS.map((star, idx) => (
          <span
            key={idx}
            className="absolute block opacity-75"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
            }}
          />
        ))}
      </div>

      {/* Top Row: Calavera Crest & Codex */}
      <div className="relative z-10 flex items-center justify-between px-5 sm:px-9 pt-5 sm:pt-7">
        <div className="flex items-center gap-2.5 text-xs font-mono-num tracking-[0.18em] text-[#FAF5EE]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          <CalaveraCrestIcon animated className="w-6 h-6 text-amber-300 shrink-0" />
          <MarigoldIcon animated className="w-5 h-5 shrink-0" />
          <span>La Noche de los Seis Sellos</span>
        </div>

        <button
          disabled={isEntering}
          onClick={onOpenGuide}
          className="coco-btn flex items-center gap-2 px-3.5 py-2 rounded-none text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <PixelBookIcon className="w-4 h-4 shrink-0" />
          <span>Altar Codex</span>
        </button>
      </div>

      {/* Characters Standing Front & Center on Pixel Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-end pb-1 sm:pb-2 pointer-events-none">
        <TitleCharactersLineup isJumping={isEntering} />
        <div className="w-[min(92vw,740px)] h-3 -mt-1 bg-[#2B1E4A] border-2 border-[#090612] shadow-[inset_0_2px_0_#D99B26,0_4px_0_#090612]" />
      </div>

      {/* Bottom-Centered Indie Title Lockup & Actions */}
      <div className="relative z-10 flex flex-col items-center text-center px-5 pb-6 sm:pb-8 pt-2 gap-4">
        <div className="flex flex-col items-center gap-2 max-w-3xl">
          <div className="flex items-center gap-3 text-[11px] font-mono-num uppercase tracking-[0.28em] text-amber-200/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]">
            <span className="h-px w-8 bg-amber-400/65" />
            <span>The Obsidian Eclipse of El Rey Calavera</span>
            <span className="h-px w-8 bg-amber-400/65" />
          </div>

          <h1
            className="font-crest text-4xl sm:text-6xl md:text-[4.25rem] font-bold tracking-[0.04em] text-[#FFFDF7] leading-[1.04]"
            style={{
              textShadow:
                '0 4px 0 #090612, 0 0 28px rgba(245, 158, 11, 0.22)',
            }}
          >
            Pueblo de los Muertos
          </h1>

          <p className="text-xs sm:text-sm text-[#FAF5EE]/85 max-w-xl leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.92)]">
            Explore the open-world pueblo and step inside Instituto del Pueblo. Enter each Period classroom, challenge its teacher to unlock the next room, and preserve Día de los Muertos culture from the Obsidian Eclipse.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            disabled={isEntering}
            onClick={handlePressPlay}
            className="coco-cta flex items-center gap-2.5 px-7 py-3 rounded-none text-sm font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-80"
          >
            <Play className="w-4 h-4 fill-[#150D29]" />
            <span>{isEntering ? 'Entering...' : 'Play'}</span>
          </button>

          <button
            disabled={isEntering}
            onClick={() => {
              if (isEntering) return;
              onStartBoss();
            }}
            className="coco-btn flex items-center gap-2 px-4 py-3 rounded-none text-sm font-semibold text-rose-200 hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Swords className="w-4 h-4 text-rose-400" />
            <span>Boss Fight</span>
          </button>

          <button
            disabled={downloadingHtml || isEntering}
            onClick={async () => {
              if (downloadingHtml || isEntering) return;
              audioEngine.playUiClick();
              setDownloadError(null);
              setDownloadingHtml(true);
              try {
                await downloadWholeGameHtml();
              } catch {
                setDownloadError('Could not build standalone HTML file.');
              } finally {
                setDownloadingHtml(false);
              }
            }}
            className="coco-btn flex items-center gap-2 px-4 py-3 rounded-none text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4 text-amber-300" />
            <span>{downloadingHtml ? 'Building HTML...' : 'Download HTML'}</span>
          </button>
        </div>

        {downloadError && (
          <div className="px-3.5 py-1.5 bg-rose-950 border-2 border-[#090612] text-xs text-rose-200">
            {downloadError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono-num text-amber-200/75 tracking-widest uppercase">
          <span>Enterable School</span>
          <span aria-hidden="true">·</span>
          <span>Open-World Pueblo</span>
          <span aria-hidden="true">·</span>
          <span>Preserve Día de los Muertos</span>
        </div>
      </div>

      {/* Smooth transition curtain after Don Cempa finishes jumping */}
      <div
        className={`pointer-events-none fixed inset-0 z-30 bg-[#090711] transition-opacity duration-200 ${
          fadeOut ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};

