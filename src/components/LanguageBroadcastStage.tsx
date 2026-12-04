import React, { useEffect, useRef } from 'react';
import { SubjectId } from '../types/game';

interface LanguageBroadcastStageProps {
  subjectId: SubjectId;
  activeSpeakerId: string | null;
  signalPct: number;
  streak: number;
  celebrationPulse: number;
}

const PW = 192;
const PH = 72;

export const LanguageBroadcastStage: React.FC<LanguageBroadcastStageProps> = ({
  subjectId,
  activeSpeakerId,
  signalPct,
  streak,
  celebrationPulse,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    let lastFrame = -1;

    const px = (x: number, y: number, w: number, h: number, col: string, ink = false) => {
      const rx = Math.round(x);
      const ry = Math.round(y);
      const rw = Math.round(w);
      const rh = Math.round(h);
      if (ink) {
        ctx.fillStyle = '#090612';
        ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      }
      ctx.fillStyle = col;
      ctx.fillRect(rx, ry, rw, rh);
    };

    const drawActor = (
      cx: number,
      baseY: number,
      shirt: string,
      accent: string,
      hair: string,
      speaking: boolean,
      frame: number,
      hat: 'beret' | 'sombrero' | 'visor' | 'cap' | 'none' = 'none',
      hasMic = false
    ) => {
      const bob = speaking ? (frame % 2 === 0 ? -2 : 0) : frame % 8 < 4 ? 0 : -1;
      // Legs
      px(cx - 4, baseY - 5, 3, 5, '#1E1B4B', true);
      px(cx + 1, baseY - 5, 3, 5, '#1E1B4B', true);
      // Torso
      px(cx - 5, baseY - 14 + bob, 10, 9, shirt, true);
      px(cx - 2, baseY - 13 + bob, 4, 7, accent);
      // Arms
      const armLift = speaking && frame % 4 < 2 ? -17 + bob : -13 + bob;
      px(cx - 8, baseY - 13 + bob, 3, 6, shirt, true);
      px(cx + 5, armLift, 3, 6, shirt, true);
      if (hasMic) {
        px(cx + 6, armLift - 3, 3, 3, '#CBD5E1', true);
      }
      // Head
      px(cx - 5, baseY - 23 + bob, 10, 9, '#E6B89C', true);
      px(cx - 5, baseY - 25 + bob, 10, 3, hair, true);
      if (hat === 'beret') {
        px(cx - 6, baseY - 27 + bob, 11, 3, accent, true);
      } else if (hat === 'sombrero') {
        px(cx - 8, baseY - 26 + bob, 16, 2, '#D97706', true);
        px(cx - 4, baseY - 29 + bob, 8, 3, '#F59E0B', true);
      } else if (hat === 'visor') {
        px(cx - 4, baseY - 21 + bob, 9, 2, '#090612');
      } else if (hat === 'cap') {
        px(cx - 5, baseY - 26 + bob, 12, 2, '#F59E0B', true);
      }
      // Eyes & Animated Talking Mouth
      ctx.fillStyle = '#090612';
      ctx.fillRect(Math.round(cx - 3), Math.round(baseY - 20 + bob), 2, 2);
      ctx.fillRect(Math.round(cx + 1), Math.round(baseY - 20 + bob), 2, 2);
      if (speaking && frame % 2 === 0) {
        ctx.fillStyle = '#9F1239';
        ctx.fillRect(Math.round(cx - 2), Math.round(baseY - 17 + bob), 4, 2);
      } else {
        ctx.fillStyle = '#090612';
        ctx.fillRect(Math.round(cx - 2), Math.round(baseY - 17 + bob), 4, 1);
      }

      if (speaking) {
        // Soundwave spark above speaker
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(Math.round(cx - 1), Math.round(baseY - 31 + (frame % 2)), 2, 2);
        ctx.fillRect(Math.round(cx - 5), Math.round(baseY - 29), 2, 2);
        ctx.fillRect(Math.round(cx + 3), Math.round(baseY - 29), 2, 2);
      }
    };

    const loop = (now: number) => {
      const sec = (now - start) / 1000;
      const frame = Math.floor(sec * 14);
      if (frame === lastFrame) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastFrame = frame;
      ctx.imageSmoothingEnabled = false;

      // Sky / Café Studio Backdrop
      ctx.fillStyle = subjectId === 'french' ? '#170E33' : '#111D35';
      ctx.fillRect(0, 0, PW, PH);

      // Stars & Swaying Papel Picado Bunting
      for (let i = 0; i < 10; i++) {
        const bx = 6 + i * 19;
        const by = 6 + ((frame + i) % 4 < 2 ? 0 : 1);
        const flagCols = ['#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4'];
        px(bx, by, 10, 6, flagCols[i % 4], true);
      }

      // ON AIR Pixel Sign
      const onAirOn = frame % 6 < 4;
      px(78, 17, 36, 9, onAirOn ? '#BE123C' : '#4C0519', true);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(83, 20, 6, 3);
      ctx.fillRect(92, 20, 4, 3);
      ctx.fillRect(99, 20, 10, 3);

      // Floor / Café Terrace
      px(0, 56, PW, 16, subjectId === 'french' ? '#2A1D47' : '#1E293B', true);

      if (subjectId === 'french') {
        // Café Eiffel Silhouette + Studio Desk
        px(16, 22, 6, 34, '#4C1D95', true);
        px(88, 46, 44, 10, '#78350F', true);
        // Speakers: Remas, Karma, Anas
        drawActor(
          50,
          56,
          '#BE123C',
          '#FB7185',
          '#2D1A18',
          activeSpeakerId === 'remas',
          frame,
          'beret',
          true
        );
        drawActor(
          98,
          56,
          '#6D28D9',
          '#C4B5FD',
          '#24162E',
          activeSpeakerId === 'karma' || activeSpeakerId === 'both',
          frame,
          'beret'
        );
        drawActor(
          144,
          56,
          '#B45309',
          '#FBBF24',
          '#1A110E',
          activeSpeakerId === 'anas' || activeSpeakerId === 'both',
          frame,
          'sombrero'
        );
      } else {
        // German Café Table with Pan de Muerto & Ringelblumen
        px(76, 48, 40, 8, '#78350F', true);
        px(90, 42, 12, 6, '#F59E0B', true); // Pan de Muerto
        // Speakers: Alya, Omar, Ali, Adam
        drawActor(
          36,
          56,
          '#0891B2',
          '#67E8F9',
          '#1B1829',
          activeSpeakerId === 'alya',
          frame,
          'none',
          true
        );
        drawActor(
          68,
          56,
          '#0F766E',
          '#2DD4BF',
          '#1E1B2E',
          activeSpeakerId === 'omar',
          frame,
          'visor',
          true
        );
        drawActor(
          124,
          56,
          '#EA580C',
          '#FACC15',
          '#3E2723',
          activeSpeakerId === 'ali',
          frame,
          'cap'
        );
        drawActor(
          156,
          56,
          '#059669',
          '#6EE7B7',
          '#1A1512',
          activeSpeakerId === 'adam',
          frame,
          'none'
        );
      }

      // Live Audio Equalizer Bars on corners
      for (let b = 0; b < 4; b++) {
        const h = activeSpeakerId ? 3 + ((frame * 3 + b * 5) % 9) : 2;
        px(8 + b * 4, 54 - h, 2, h, '#38BDF8');
        px(PW - 22 + b * 4, 54 - h, 2, h, '#F59E0B');
      }

      // Celebration sparkles on correct cue
      if (celebrationPulse > 0) {
        for (let s = 0; s < 8; s++) {
          const sx = 24 + ((s * 23 + frame * 3) % (PW - 48));
          const sy = 16 + ((s * 13 + frame * 2) % 34);
          ctx.fillStyle = s % 2 === 0 ? '#FEF08A' : '#34D399';
          ctx.fillRect(sx, sy, 3, 3);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [subjectId, activeSpeakerId, celebrationPulse]);

  return (
    <div className="pointer-events-auto w-full max-w-2xl coco-panel coco-ornate rounded-none p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8px] sm:text-[9px] text-amber-300">
          {subjectId === 'french' ? 'STUDIO CAFÉ FRANÇAIS · ON AIR' : 'DEUTSCHES CAFÉ PLAZA · LIVE'}
        </span>
        <div className="flex items-center gap-3 font-mono-num text-[11px] font-bold">
          {streak > 0 && <span className="text-emerald-300">Combo x{streak}</span>}
          <span className="text-sky-300">Signal {signalPct}%</span>
        </div>
      </div>
      <div className="relative bg-[#090612] border-2 border-[#090612] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={PW}
          height={PH}
          className="w-full aspect-[192/72] max-h-[24vh] block"
          style={{ imageRendering: 'pixelated' }}
        />
        <div className="pointer-events-none absolute inset-0 gba-scanlines opacity-30" />
      </div>
    </div>
  );
};
