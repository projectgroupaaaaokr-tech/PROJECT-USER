import React, { useEffect, useRef } from 'react';
import { BOSS_CUTSCENE_TIMINGS } from '../data/cutsceneTimings';
import { LIVING_OFRENDA_CHAPTERS } from '../data/livingOfrendaLore';
import { audioEngine } from '../engine/audioEngine';

interface BossMemoryChorusCanvasProps {
  cutsceneTime: number;
}

const PW = 256;
const PH = 144;

interface ChorusActor {
  name: string;
  shirt: string;
  accent: string;
  hair: string;
  skin: string;
  x: number;
  y: number;
  subjectIdx: number;
  voiceHz: number;
}

// All 7 teachers & guides arranged in a crescent across the stage facing Don Cempa in the foreground
const CHORUS_ACTORS: ChorusActor[] = [
  { name: 'Omar', shirt: '#0F766E', accent: '#14B8A6', hair: '#1E1B2E', skin: '#E6B89C', x: 34, y: 58, subjectIdx: 0, voiceHz: 278 },
  { name: 'Remas', shirt: '#BE123C', accent: '#F43F5E', hair: '#2D1A18', skin: '#F1C7A8', x: 64, y: 47, subjectIdx: 1, voiceHz: 332 },
  { name: 'Adam', shirt: '#047857', accent: '#10B981', hair: '#1E293B', skin: '#DCA885', x: 96, y: 40, subjectIdx: 2, voiceHz: 256 },
  { name: 'Ali', shirt: '#D97706', accent: '#FBBF24', hair: '#292524', skin: '#D49B78', x: 160, y: 40, subjectIdx: 2, voiceHz: 242 },
  { name: 'Karma', shirt: '#6D28D9', accent: '#8B5CF6', hair: '#24162E', skin: '#F2CBB2', x: 192, y: 47, subjectIdx: 3, voiceHz: 348 },
  { name: 'Alya', shirt: '#0E7490', accent: '#06B6D4', hair: '#1B1829', skin: '#E2B293', x: 222, y: 58, subjectIdx: 4, voiceHz: 318 },
  { name: 'Anas', shirt: '#1D4ED8', accent: '#3B82F6', hair: '#1A110E', skin: '#D69F7E', x: 128, y: 36, subjectIdx: 5, voiceHz: 266 },
];

export const BossMemoryChorusCanvas: React.FC<BossMemoryChorusCanvasProps> = ({ cutsceneTime }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTime = BOSS_CUTSCENE_TIMINGS.REFUSAL_WHISPER_END;
  const duration = BOSS_CUTSCENE_TIMINGS.REFUSAL_CHORUS_END - startTime;
  const localTime = Math.max(0, Math.min(duration, cutsceneTime - startTime));
  const beatDur = (duration - 2.6) / 6; // 6 individual teacher lessons + final 2.6s all-together chorus

  const beatIdx = localTime >= duration - 2.6 ? 6 : Math.min(5, Math.floor(localTime / beatDur));

  const stateRef = useRef({ localTime, duration, beatIdx });
  stateRef.current = { localTime, duration, beatIdx };

  // Play soft voice chirps whenever a teacher speaks a new line
  const lastSpokenBeatRef = useRef<number>(-1);
  useEffect(() => {
    if (lastSpokenBeatRef.current === beatIdx) return;
    lastSpokenBeatRef.current = beatIdx;
    if (beatIdx < 6) {
      const actor = CHORUS_ACTORS.find((a) => a.subjectIdx === beatIdx);
      audioEngine.playNpcVoiceChirps(actor?.voiceHz ?? 290, 5);
    } else {
      audioEngine.playNpcVoiceChirps(340, 6);
      audioEngine.playMarigoldPickup(4);
    }
  }, [beatIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    let lastFrame = -1;

    const px = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawSubjectMemoryGlyph = (idx: number, x: number, y: number, frame: number, active: boolean) => {
      ctx.save();
      ctx.globalAlpha = active ? 0.95 : 0.32 + (frame % 4 === 0 ? 0.12 : 0);
      if (idx === 0) {
        for (let i = 0; i < 6; i++) {
          px(x - 10 + i * 4, y + 6 - Math.round(Math.sin((i / 5) * Math.PI) * 8), 3, 2, '#14B8A6');
        }
      } else if (idx === 1) {
        px(x - 2, y, 4, 8, '#FAF5EE');
        px(x - 2, y - 5 + (frame % 2), 4, 4, '#F59E0B');
      } else if (idx === 2) {
        px(x - 6, y + 1, 3, 6, '#10B981');
        px(x - 1, y - 1, 3, 8, '#F59E0B');
        px(x + 4, y + 1, 3, 6, '#34D399');
      } else if (idx === 3) {
        px(x - 1, y - 4, 2, 11, '#8B5CF6');
        px(x - 6, y - 2, 2, 5, '#C4B5FD');
        px(x + 4, y - 2, 2, 5, '#C4B5FD');
      } else if (idx === 4) {
        px(x - 6, y + 1, 12, 5, '#F59E0B');
        px(x - 3, y - 1, 6, 3, '#FEF08A');
      } else {
        px(x - 5, y - 4, 10, 10, '#2563EB');
        px(x - 3, y - 2, 4, 4, '#22C55E');
        px(x + 1, y + 1, 3, 3, '#22C55E');
      }
      ctx.restore();
    };

    const drawDonCempaForeground = (cx: number, baseY: number, prog: number, activeBeat: number, frame: number) => {
      // Don Cempa rises gradually from slumped/kneeling in beats 0-1 to standing strong in beats 4-6!
      const isKneeling = activeBeat <= 1;
      const isRising = activeBeat === 2 || activeBeat === 3;
      const isFullPower = activeBeat >= 5;
      const crouchOffset = isKneeling ? 7 : isRising ? 3 : 0;
      const auraPulse = frame % 4 < 2 ? 1 : 0;

      // Ground shadow
      px(cx - 12, baseY + 2, 24, 4, 'rgba(245, 158, 11, 0.24)');

      // Golden awakening aura as teachers fill him with memory
      if (prog > 0.2) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.42, prog * 0.48);
        px(cx - 12 - auraPulse, baseY - 34 + crouchOffset, 24 + auraPulse * 2, 34 - crouchOffset, '#F59E0B');
        ctx.restore();
      }

      // Boots / bent legs
      if (isKneeling) {
        px(cx - 8, baseY - 6, 7, 6, '#1E1B4B');
        px(cx + 1, baseY - 5, 8, 5, '#1E1B4B');
      } else {
        px(cx - 6, baseY - 9, 5, 9, '#1E1B4B');
        px(cx + 1, baseY - 9, 5, 9, '#1E1B4B');
      }

      // Charro coat torso (dark violet-black with marigold sash & collar)
      const bodyY = baseY - 22 + crouchOffset;
      px(cx - 8, bodyY, 16, 13, '#1E1433');
      px(cx - 6, bodyY + 1, 12, 11, '#2B1B4D');
      px(cx - 3, bodyY + 2, 6, 9, '#F59E0B'); // gold charro vest stripe

      // Arms (raised clenched fist once awakened at beats 5-6)
      if (isFullPower) {
        const fistBob = frame % 4 < 2 ? -1 : 0;
        px(cx - 12, bodyY - 5 + fistBob, 4, 8, '#1E1433');
        px(cx - 12, bodyY - 7 + fistBob, 4, 3, '#FAF5EE');
        px(cx + 8, bodyY - 8 + fistBob, 4, 10, '#1E1433');
        px(cx + 8, bodyY - 10 + fistBob, 4, 3, '#FEF08A');
      } else {
        px(cx - 11, bodyY + 2, 3, 8, '#1E1433');
        px(cx + 8, bodyY + 2, 3, 8, '#1E1433');
      }

      // Calavera head (3/4 view looking up toward the 7 teachers)
      const headY = bodyY - 12 + (isKneeling ? 2 : 0);
      px(cx - 7, headY, 14, 12, '#FAF5EE');
      // Subtle shading + side jaw so he reads clearly facing the teachers
      px(cx - 5, headY + 2, 2, 3, '#090612');
      px(cx + 3, headY + 2, 2, 3, '#090612');
      px(cx - 6, headY + 6, 2, 2, '#FB7185');
      px(cx + 4, headY + 6, 2, 2, '#FB7185');
      // Marigold crown atop Don Cempa's head
      px(cx - 8, headY - 3, 16, 3, '#F59E0B');
      px(cx - 5, headY - 5, 10, 2, '#FEF08A');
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

      ctx.clearRect(0, 0, PW, PH);

      const { localTime: lt, duration: dur, beatIdx: activeBeat } = stateRef.current;
      const prog = Math.max(0, Math.min(1, lt / dur));

      // Floor semicircle glow beneath the teachers and Don Cempa
      ctx.save();
      ctx.globalAlpha = 0.25;
      px(18, 92, PW - 36, 38, '#2D1645');
      ctx.globalAlpha = 0.45;
      px(36, 98, PW - 72, 2, '#F59E0B');
      ctx.restore();

      // Golden memory motes streaming from teachers down toward Don Cempa
      for (let i = 0; i < 24; i++) {
        const ang = (i * 0.52 + frame * 0.06) % (Math.PI * 2);
        const rad = Math.max(10, (1 - prog * 0.4) * (44 + (i % 4) * 16));
        const dx = PW / 2 + Math.cos(ang) * rad * 1.6;
        const dy = 74 + Math.sin(ang) * rad * 0.55;
        ctx.globalAlpha = 0.3 + ((frame + i) % 3) * 0.16;
        px(dx, dy, 2, 2, i % 2 === 0 ? '#FEF08A' : '#F59E0B');
      }
      ctx.globalAlpha = 1;

      // All 7 teachers standing in front of Don Cempa, speaking to him
      CHORUS_ACTORS.forEach((actor, idx) => {
        const isSpeaking = activeBeat === 6 || actor.subjectIdx === activeBeat;
        const wobble = Math.sin(sec * 2.1 + idx) * (isSpeaking ? 1.5 : 0.8);
        const ax = actor.x;
        const ay = Math.round(actor.y + wobble);

        drawSubjectMemoryGlyph(actor.subjectIdx, ax, ay - 23, frame + idx, isSpeaking);

        // Energy beam from speaking teacher to Don Cempa in foreground
        if (isSpeaking) {
          ctx.save();
          ctx.globalAlpha = 0.35 + (frame % 3) * 0.12;
          const steps = 10;
          for (let s = 1; s < steps; s++) {
            const u = s / steps;
            const bx = ax + (128 - ax) * u;
            const by = ay + 2 + (100 - (ay + 2)) * u;
            px(bx - 1, by - 1, 2, 2, actor.accent);
          }
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = isSpeaking ? 0.98 : 0.48;

        // Aura behind active speaking teacher
        if (isSpeaking) {
          ctx.save();
          ctx.globalAlpha = 0.34;
          px(ax - 9, ay - 18, 18, 25, actor.accent);
          ctx.restore();
        }

        // Legs
        px(ax - 4, ay + 2, 3, 5, '#1E1B4B');
        px(ax + 1, ay + 2, 3, 5, '#1E1B4B');
        // Torso
        px(ax - 5, ay - 6, 10, 8, actor.shirt);
        px(ax - 2, ay - 5, 4, 6, actor.accent);
        // Gesture arm
        const armLift = isSpeaking ? ((frame + idx) % 4 < 2 ? -12 : -9) : -6;
        px(ax - 7, ay + armLift, 2, 6, actor.shirt);
        px(ax + 5, ay - 5, 2, 6, actor.shirt);
        // Head
        px(ax - 4, ay - 15, 8, 9, actor.skin);
        px(ax - 4, ay - 17, 8, 3, actor.hair);
        // Eyes
        px(ax - 2, ay - 12, 1, 2, '#090612');
        px(ax + 1, ay - 12, 1, 2, '#090612');
        // Speaking mouth
        if (isSpeaking && (frame + idx) % 3 !== 0) {
          px(ax - 2, ay - 9, 4, 2, '#9F1239');
        } else {
          px(ax - 1, ay - 9, 3, 1, '#090612');
        }

        if (isSpeaking && (frame + idx) % 6 < 4) {
          px(ax + 6, ay - 20, 10, 5, '#FAF5EE');
          px(ax + 8, ay - 18, 6, 1, '#090612');
        }
        ctx.restore();
      });

      // Don Cempa standing/kneeling in front of all 7 teachers!
      drawDonCempaForeground(128, 118, prog, activeBeat, frame);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const activeChapter = beatIdx < 6 ? LIVING_OFRENDA_CHAPTERS[beatIdx] : null;
  const speakerTitle = activeChapter
    ? `${activeChapter.teacherLabel.toUpperCase()} · ${activeChapter.subjectLabel.toUpperCase()}`
    : 'ALL SEVEN GUIDES TOGETHER';
  const speakerLine = activeChapter
    ? `“${activeChapter.chorusWhisper}”`
    : '“GET UP, DON CEMPA! THE FIGHT ISN’T OVER YET!”';
  const subjectTag = activeChapter ? activeChapter.chorusSubjectTag : 'Six Living Ofrenda Lessons United';
  const borderCol = activeChapter ? activeChapter.accentColor : '#F59E0B';

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center px-4 pb-20">
      <canvas
        ref={canvasRef}
        width={PW}
        height={PH}
        className="w-[min(94vw,860px)] aspect-[16/9]"
        style={{ imageRendering: 'pixelated' }}
      />

      <div className="fixed inset-x-0 bottom-5 px-4 flex justify-center text-center pointer-events-none">
        <div
          className="max-w-2xl w-full px-4 py-3 bg-[#0B0716]/92 border-2 shadow-2xl space-y-1"
          style={{ borderColor: borderCol }}
        >
          <div className="flex items-center justify-between gap-2 font-pixel text-[8px] sm:text-[9px] text-amber-300">
            <span>{speakerTitle}</span>
            <span className="text-amber-100/75">{subjectTag}</span>
          </div>
          <p className="font-pixel-body text-lg sm:text-2xl text-[#FAF5EE] leading-snug">
            {speakerLine}
          </p>
        </div>
      </div>
    </div>
  );
};
