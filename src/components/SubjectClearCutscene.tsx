import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Play, RotateCcw } from 'lucide-react';
import { LIVING_OFRENDA_CHAPTERS, getLoreChapter } from '../data/livingOfrendaLore';
import { audioEngine } from '../engine/audioEngine';
import { SubjectId } from '../types/game';

interface SubjectClearCutsceneProps {
  subjectId: SubjectId;
  completedRelics: Set<SubjectId>;
  replayMode?: boolean;
  onFinish: () => void;
}

const PW = 192;
const PH = 112;
const SCALE = 4;
const CUTSCENE_FPS = 14;

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  ink = false
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (ink) {
    ctx.fillStyle = '#090612';
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawTinyHero(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  frame: number,
  moving: boolean,
  raisingHands = false,
  facing: 1 | -1 = 1
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(baseY));
  ctx.scale(facing, 1);

  const bob = moving ? (frame % 2 === 0 ? -1 : 0) : 0;
  const stride = moving ? (frame % 4 < 2 ? 2 : -2) : 0;

  // Boots & legs
  px(ctx, -4 + stride * 0.5, -6 + bob, 3, 6, '#1E1B4B', true);
  px(ctx, 1 - stride * 0.5, -6 + bob, 3, 6, '#1E1B4B', true);
  // Charro torso
  px(ctx, -5, -14 + bob, 10, 8, '#1E1433', true);
  px(ctx, -2, -13 + bob, 4, 6, '#F59E0B');
  // Arms
  const armY = raisingHands ? -19 + bob : -13 + bob;
  px(ctx, -8, armY, 3, 5, '#1E1433', true);
  px(ctx, 5, armY, 3, 5, '#1E1433', true);
  // Calavera head
  px(ctx, -5, -23 + bob, 10, 9, '#FAF5EE', true);
  ctx.fillStyle = '#090612';
  ctx.fillRect(-3, -20 + bob, 2, 2);
  ctx.fillRect(1, -20 + bob, 2, 2);
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(-4, -17 + bob, 2, 1);
  ctx.fillRect(2, -17 + bob, 2, 1);
  // Marigold crown
  px(ctx, -6, -25 + bob, 12, 2, '#F59E0B', true);
  px(ctx, -3, -27 + bob, 6, 2, '#FDE047');

  ctx.restore();
}

function drawTinyGuide(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  shirt: string,
  accent: string,
  hair: string,
  frame: number,
  cheering = false
) {
  const bob = cheering && frame % 4 < 2 ? -2 : 0;
  px(ctx, cx - 4, baseY - 5, 3, 5, '#1E1B4B', true);
  px(ctx, cx + 1, baseY - 5, 3, 5, '#1E1B4B', true);
  px(ctx, cx - 5, baseY - 13 + bob, 10, 8, shirt, true);
  px(ctx, cx - 2, baseY - 12 + bob, 4, 6, accent);
  const armY = cheering ? baseY - 18 + bob : baseY - 12 + bob;
  px(ctx, cx - 8, armY, 3, 5, shirt, true);
  px(ctx, cx + 5, armY, 3, 5, shirt, true);
  px(ctx, cx - 5, baseY - 22 + bob, 10, 9, '#E6B89C', true);
  px(ctx, cx - 5, baseY - 24 + bob, 10, 3, hair, true);
  ctx.fillStyle = '#090612';
  ctx.fillRect(Math.round(cx - 3), Math.round(baseY - 19 + bob), 2, 2);
  ctx.fillRect(Math.round(cx + 1), Math.round(baseY - 19 + bob), 2, 2);
}

function drawSkyStars(ctx: CanvasRenderingContext2D, frame: number) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, PH);
  skyGrad.addColorStop(0, '#0D071D');
  skyGrad.addColorStop(0.65, '#1E113B');
  skyGrad.addColorStop(1, '#2D1645');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, PW, PH);

  for (let i = 0; i < 20; i++) {
    const sx = (i * 29 + 7) % (PW - 8);
    const sy = 5 + ((i * 17) % 46);
    const twinkle = (frame + i) % 8 < 5;
    ctx.fillStyle = twinkle ? '#FEF08A' : '#818CF8';
    ctx.fillRect(sx, sy, twinkle ? 2 : 1, twinkle ? 2 : 1);
  }
}

function drawPuzzleGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: string,
  cx: number,
  cy: number,
  col: string,
  unlocked: boolean,
  frame: number
) {
  if (!unlocked) {
    px(ctx, cx - 4, cy - 4, 8, 8, '#1E1538', true);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(cx - 1, cy - 2, 2, 4);
    return;
  }

  const pulse = frame % 6 < 3 ? 1 : 0;
  if (glyph === 'bridge') {
    px(ctx, cx - 12, cy + 3, 24, 3, '#14B8A6', true);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(cx - 10, cy - 3 - pulse, 5, 2);
    ctx.fillRect(cx - 3, cy - 6 - pulse, 6, 2);
    ctx.fillRect(cx + 5, cy - 3 - pulse, 5, 2);
  } else if (glyph === 'candle') {
    px(ctx, cx - 4, cy - 1, 8, 9, '#FFFDF7', true);
    px(ctx, cx - 2, cy - 6 - pulse, 4, 5, '#F59E0B');
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(cx - 1, cy - 5 - pulse, 2, 3);
  } else if (glyph === 'skull_chem') {
    px(ctx, cx - 6, cy - 6, 12, 10, '#FAF5EE', true);
    px(ctx, cx - 4, cy + 4, 8, 3, '#FAF5EE', true);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(cx - 4, cy - 3, 3, 3);
    ctx.fillRect(cx + 1, cy - 3, 3, 3);
    ctx.fillRect(cx - 2, cy - 7 - pulse, 4, 2);
  } else if (glyph === 'radio') {
    px(ctx, cx - 7, cy - 2, 14, 10, '#8B5CF6', true);
    px(ctx, cx - 4, cy + 1, 8, 4, '#FEF08A');
    ctx.fillStyle = '#C4B5FD';
    ctx.fillRect(cx - 1, cy - 8, 2, 6);
    if (pulse) {
      ctx.fillRect(cx - 6, cy - 9, 2, 3);
      ctx.fillRect(cx + 4, cy - 9, 2, 3);
    }
  } else if (glyph === 'bread') {
    px(ctx, cx - 9, cy - 1, 18, 9, '#D97706', true);
    px(ctx, cx - 6, cy - 4, 12, 4, '#F59E0B');
    px(ctx, cx - 2, cy - 6 - pulse, 4, 3, '#FEF08A');
  } else {
    px(ctx, cx - 7, cy - 7, 14, 14, col, true);
    px(ctx, cx - 4, cy - 4, 5, 6, '#34D399');
    px(ctx, cx + 1, cy, 4, 5, '#34D399');
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 10, cy - 1 - pulse, 3, 2);
    ctx.fillRect(cx + 7, cy - 1 + pulse, 3, 2);
  }
}

export const SubjectClearCutscene: React.FC<SubjectClearCutsceneProps> = ({
  subjectId,
  completedRelics,
  replayMode = false,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chapter = useMemo(() => getLoreChapter(subjectId), [subjectId]);
  const [beatIndex, setBeatIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [runNonce, setRunNonce] = useState(0);

  const isFinalPeriod = completedRelics.size >= 6;

  useEffect(() => {
    setBeatIndex(0);
    setElapsedSec(0);
    audioEngine.playRelicUnlock();
  }, [subjectId, runNonce]);

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      const sec = (performance.now() - start) / 1000;
      setElapsedSec(sec);
      if (sec < 5.0) setBeatIndex(0);
      else if (sec < 10.0) setBeatIndex(1);
      else setBeatIndex(2);
    }, 80);
    return () => window.clearInterval(timer);
  }, [subjectId, runNonce]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (beatIndex < 2) {
          setBeatIndex(2);
          setElapsedSec(10.2);
          audioEngine.playUiClick();
        } else {
          audioEngine.playUiClick();
          onFinish();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beatIndex, onFinish]);

  // Stepped 14fps hand-drawn pixel canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();
    let lastDrawStep = -1;

    const renderFrame = (now: number) => {
      const sec = (now - startMs) / 1000;
      const frame = Math.floor(sec * CUTSCENE_FPS);
      if (frame === lastDrawStep) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawStep = frame;

      ctx.imageSmoothingEnabled = false;
      drawSkyStars(ctx, frame);

      if (sec < 10.0) {
        // ACT 1 & 2: UNIQUE HAND-DRAWN SUBJECT STORY ANIMATION
        if (subjectId === 'math') {
          // Gorge & crumbling shadow cliff -> marigold beams lock -> Don Cempa sprints across to altar!
          px(ctx, 0, 82, 42, 30, '#2B2144', true);
          px(ctx, 148, 62, 44, 50, '#2B2144', true);
          px(ctx, 42, 98, 106, 14, '#11061D'); // Abyss
          // Sky Altar
          px(ctx, 162, 46, 16, 16, '#F59E0B', true);
          px(ctx, 166, 38 - (frame % 3), 8, 6, '#FEF08A');

          const buildT = Math.min(1, sec / 4.8);
          const segmentsDrawn = Math.floor(buildT * 6);
          const segPts = [
            [42, 82, 58, 70, '#14B8A6'],
            [58, 70, 84, 54, '#F59E0B'],
            [84, 54, 100, 54, '#14B8A6'],
            [100, 54, 122, 68, '#F59E0B'],
            [122, 68, 134, 58, '#14B8A6'],
            [134, 58, 148, 62, '#F59E0B'],
          ] as const;

          for (let i = 0; i <= Math.min(5, segmentsDrawn); i++) {
            const [x1, y1, x2, y2, col] = segPts[i];
            const steps = 6;
            for (let s = 0; s <= steps; s++) {
              const u = s / steps;
              const bx = x1 + (x2 - x1) * u;
              const by = y1 + (y2 - y1) * u;
              px(ctx, bx - 2, by - 1, 5, 3, col, true);
              if (s % 2 === 0) {
                ctx.fillStyle = '#FDE047';
                ctx.fillRect(Math.round(bx), Math.round(by - 3), 2, 2);
              }
            }
          }

          drawTinyGuide(ctx, 22, 82, '#0F766E', '#2DD4BF', '#1E1B2E', frame, sec > 4.6);
          const walkT = Math.max(0, Math.min(1, (sec - 3.2) / 5.8));
          const heroX = 32 + walkT * 124;
          const heroY = walkT < 0.15 ? 82 : 82 - Math.sin(walkT * Math.PI * 0.85) * 24 - walkT * 18;
          drawTinyHero(ctx, heroX, Math.min(82, heroY), frame, walkT > 0 && walkT < 1, walkT >= 0.95);
        } else if (subjectId === 'english') {
          // Candlelit cemetery ofrenda -> warm heart embers rise across the night
          px(ctx, 0, 86, PW, 26, '#23163D', true);
          px(ctx, 68, 48, 56, 38, '#4C1D95', true); // Ofrenda tiers
          px(ctx, 76, 36, 40, 12, '#7E22CE', true);
          px(ctx, 88, 22, 16, 14, '#F59E0B', true); // Photo frame
          px(ctx, 91, 25, 10, 8, '#FAF5EE');

          // 5 flickering candles
          for (let c = 0; c < 5; c++) {
            const cx = 74 + c * 11;
            px(ctx, cx, 72, 4, 10, '#FAF5EE', true);
            const flicker = (frame + c) % 3;
            px(ctx, cx, 67 - flicker, 4, 4, '#F97316');
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(cx + 1, 68 - flicker, 2, 2);
          }

          // Rising pixel heart embers
          const emberCount = Math.min(14, 2 + Math.floor(sec * 2.5));
          for (let e = 0; e < emberCount; e++) {
            const ex = 64 + ((e * 17) % 64);
            const ey = 70 - ((frame * 2 + e * 9) % 58);
            ctx.fillStyle = e % 2 === 0 ? '#FB7185' : '#FDE047';
            ctx.fillRect(ex, ey, 3, 2);
            ctx.fillRect(ex + 1, ey + 2, 1, 1);
          }

          drawTinyGuide(ctx, 30, 86, '#BE123C', '#FB7185', '#2D1A18', frame, true);
          drawTinyGuide(ctx, 48, 86, '#7E22CE', '#F9A8D4', '#E2E8F0', frame, false);
          drawTinyHero(ctx, 148 - Math.min(34, sec * 10), 86, frame, sec < 3.4, sec >= 4.2, -1);
        } else if (subjectId === 'chemistry') {
          // Stone apothecary slab: pixel skeleton bones snap together + emerald/gold preservation wave
          px(ctx, 0, 88, PW, 24, '#15252B', true);
          px(ctx, 56, 70, 80, 18, '#334155', true); // Lab table

          const alignT = Math.min(1, sec / 3.4);
          // Bones floating inward onto table
          const scatter = (1 - alignT) * 18;
          // Skull
          px(ctx, 64 - scatter, 56 - scatter * 0.5, 12, 11, '#FAF5EE', true);
          // Ribcage + spine
          px(ctx, 82, 58 - scatter * 0.3, 18, 9, '#E2E8F0', true);
          // Femurs
          px(ctx, 106 + scatter, 60 + scatter * 0.2, 18, 6, '#FAF5EE', true);

          // 5 reagent flasks pouring preservation glow after t=3.2
          if (sec >= 3.0) {
            const waveX = 56 + ((sec - 3.0) * 28) % 80;
            for (let b = 0; b < 5; b++) {
              const bx = 62 + b * 16;
              px(ctx, bx, 34 - ((frame + b) % 2), 8, 10, b % 2 === 0 ? '#10B981' : '#F59E0B', true);
            }
            ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
            ctx.fillRect(Math.round(waveX), 52, 16, 20);
          }

          drawTinyGuide(ctx, 26, 88, '#059669', '#6EE7B7', '#1A1512', frame, sec > 3.5);
          drawTinyGuide(ctx, 164, 88, '#EA580C', '#F59E0B', '#3E2723', frame, sec > 3.5);
          drawTinyHero(ctx, 96, 70, frame, false, sec > 4.0);
        } else if (subjectId === 'french') {
          // Café Français radio tower sending glowing sound waves across ocean to distant lanterns
          px(ctx, 0, 86, 84, 26, '#23163D', true);
          px(ctx, 84, 92, 108, 20, '#0C1E3E', true); // Sea
          // Distant city shore
          px(ctx, 152, 74, 40, 18, '#1E1433', true);
          // Eiffel/Broadcast Spire
          px(ctx, 62, 34, 8, 52, '#6D28D9', true);
          px(ctx, 64, 24, 4, 10, '#FDE047', true);

          // Pulsing broadcast waves across ocean
          for (let w = 0; w < 4; w++) {
            const wx = 74 + ((frame * 4 + w * 24) % 92);
            const wy = 42 + Math.round(Math.sin(wx * 0.12) * 8);
            px(ctx, wx, wy, 4, 4, w % 2 === 0 ? '#C4B5FD' : '#F59E0B', true);
          }
          // Distant lanterns ignite
          if (sec > 3.0) {
            for (let l = 0; l < 4; l++) {
              px(ctx, 156 + l * 8, 56 - ((frame + l) % 3), 5, 7, '#F59E0B', true);
            }
          }

          drawTinyGuide(ctx, 22, 86, '#6D28D9', '#C4B5FD', '#24162E', frame, true);
          drawTinyGuide(ctx, 40, 86, '#BE123C', '#FB7185', '#2D1A18', frame, false);
          drawTinyHero(ctx, 54, 86, frame, false, sec > 3.6);
        } else if (subjectId === 'german') {
          // Deutsches Café glowing banquet with Pan de Muerto & twin sky canopy
          px(ctx, 0, 84, PW, 28, '#19223B', true);
          px(ctx, 64, 68, 64, 16, '#78350F', true); // Festive table
          // Pan de Muerto centerpiece
          px(ctx, 86, 56, 20, 12, '#D97706', true);
          px(ctx, 90, 52, 12, 5, '#FBBF24');
          // Glowing Ringelblumen garlands above
          for (let g = 0; g < 9; g++) {
            const gx = 16 + g * 20;
            const gy = 18 + ((g % 2) * 4) + (frame % 4 < 2 ? 0 : 1);
            px(ctx, gx, gy, 7, 7, g % 2 === 0 ? '#06B6D4' : '#F59E0B', true);
          }

          drawTinyGuide(ctx, 28, 84, '#0891B2', '#67E8F9', '#1B1829', frame, true);
          drawTinyGuide(ctx, 48, 84, '#0F766E', '#2DD4BF', '#1E1B2E', frame, false);
          drawTinyHero(ctx, 144, 84, frame, false, sec > 3.2, -1);
          drawTinyGuide(ctx, 166, 84, '#059669', '#6EE7B7', '#1A1512', frame, sec > 3.2);
        } else {
          // Social Studies: Express plane over spinning globe + crimson lightning crack on school!
          px(ctx, 0, 86, PW, 26, '#1E1433', true);
          // Pixel Globe
          px(ctx, 74, 42, 44, 44, '#1D4ED8', true);
          px(ctx, 80, 48, 16, 18, '#10B981');
          px(ctx, 98, 56, 14, 14, '#10B981');
          // Midnight Express flying above globe
          const planeX = 24 + ((sec * 26) % 150);
          px(ctx, planeX, 24, 22, 7, '#F59E0B', true);
          px(ctx, planeX + 6, 19, 8, 5, '#38BDF8', true);

          if (sec >= 3.6) {
            // Crimson lightning foreshadowing El Rey on the horizon
            if (frame % 6 < 2) {
              ctx.fillStyle = '#EF4444';
              ctx.fillRect(148, 4, 3, 24);
              ctx.fillRect(144, 24, 8, 3);
              ctx.fillRect(146, 27, 3, 20);
            }
            px(ctx, 138, 62, 34, 24, '#2B2144', true); // School silhouette
          }
          drawTinyHero(ctx, 32, 86, frame, false, true);
          drawTinyGuide(ctx, 50, 86, '#B45309', '#FBBF24', '#1A110E', frame, true);
        }
      } else {
        // ACT 3: LIVING OFRENDA 6-PIECE PUZZLE LOCK-IN!
        const lockT = Math.min(1, (sec - 10.0) / 1.5);
        const flashSnap = sec >= 11.4 && sec <= 11.85;

        // Board backdrop
        px(ctx, 22, 12, 148, 88, '#150D29', true);
        px(ctx, 25, 15, 142, 82, '#23163D');

        const cellW = 44;
        const cellH = 36;
        const startX = 29;
        const startY = 19;

        // Golden connection threads between completed sequential periods
        ctx.fillStyle = '#F59E0B';
        LIVING_OFRENDA_CHAPTERS.forEach((ch, idx) => {
          if (idx === 0) return;
          const prev = LIVING_OFRENDA_CHAPTERS[idx - 1];
          const prevDone = completedRelics.has(prev.id) || prev.id === subjectId;
          const curDone = completedRelics.has(ch.id) || (ch.id === subjectId && lockT >= 0.95);
          if (prevDone && curDone) {
            const x1 = startX + prev.pieceGridPos.col * (cellW + 4) + cellW * 0.5;
            const y1 = startY + prev.pieceGridPos.row * (cellH + 4) + cellH * 0.5;
            const x2 = startX + ch.pieceGridPos.col * (cellW + 4) + cellW * 0.5;
            const y2 = startY + ch.pieceGridPos.row * (cellH + 4) + cellH * 0.5;
            ctx.fillRect(
              Math.round(Math.min(x1, x2)),
              Math.round(Math.min(y1, y2)),
              Math.max(2, Math.round(Math.abs(x2 - x1))),
              Math.max(2, Math.round(Math.abs(y2 - y1)))
            );
          }
        });

        LIVING_OFRENDA_CHAPTERS.forEach((ch) => {
          const tx = startX + ch.pieceGridPos.col * (cellW + 4);
          const ty = startY + ch.pieceGridPos.row * (cellH + 4);
          const isNew = ch.id === subjectId;
          const isAlreadyDone = !isNew && completedRelics.has(ch.id);

          if (!isNew) {
            px(
              ctx,
              tx,
              ty,
              cellW,
              cellH,
              isAlreadyDone ? '#2B2144' : '#120B24',
              true
            );
            if (isAlreadyDone) {
              ctx.strokeStyle = ch.accentColor;
              ctx.lineWidth = 1;
              ctx.strokeRect(tx + 1.5, ty + 1.5, cellW - 3, cellH - 3);
            }
            drawPuzzleGlyph(
              ctx,
              ch.puzzleGlyph,
              tx + cellW / 2,
              ty + cellH / 2,
              ch.accentColor,
              isAlreadyDone,
              frame
            );
          } else {
            // Empty glowing target socket first
            px(ctx, tx, ty, cellW, cellH, '#090612', true);
            // Flying piece interpolating in!
            const ease = 1 - Math.pow(1 - lockT, 3);
            const curX = 6 + (tx - 6) * ease;
            const curY = 2 + (ty - 2) * ease;
            px(
              ctx,
              curX,
              curY,
              cellW,
              cellH,
              flashSnap ? '#FEF08A' : '#3B2862',
              true
            );
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(curX + 1.5, curY + 1.5, cellW - 3, cellH - 3);
            drawPuzzleGlyph(
              ctx,
              ch.puzzleGlyph,
              Math.round(curX + cellW / 2),
              Math.round(curY + cellH / 2),
              ch.accentColor,
              true,
              frame
            );
          }
        });

        if (flashSnap) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
          ctx.fillRect(0, 0, PW, PH);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [subjectId, completedRelics, runNonce]);

  const beatText = chapter.cutsceneBeats[beatIndex] ?? chapter.cutsceneBeats[2];
  void elapsedSec;

  return (
    <div className="fixed inset-0 z-50 bg-[#090612]/96 flex flex-col items-center justify-center p-3 sm:p-6 select-none">
      <div className="w-full max-w-4xl flex flex-col items-center gap-3">
        {/* Stepped 14fps Drawn Pixel Canvas Theater */}
        <div className="relative w-full bg-[#07050D] border-2 border-amber-400/50 overflow-hidden shadow-2xl">
          <canvas
            ref={canvasRef}
            width={PW}
            height={PH}
            className="w-full max-h-[68vh] aspect-[192/112] block"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="pointer-events-none absolute inset-0 gba-scanlines opacity-30" />

          <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setRunNonce((n) => n + 1);
              }}
              className="coco-btn flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-amber-300" />
              <span>Replay</span>
            </button>

            {beatIndex < 2 && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setBeatIndex(2);
                  setElapsedSec(10.3);
                }}
                className="coco-btn flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-bold cursor-pointer"
              >
                <span>Skip</span>
                <FastForward className="w-3 h-3 text-amber-300" />
              </button>
            )}
          </div>
        </div>

        {/* Minimal Single-Line Beat Caption + Continue */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#120B24]/90 border border-amber-300/35">
          <p className="font-pixel-body text-lg sm:text-xl text-[#FEF08A] leading-tight flex-1 min-w-[220px]">
            {beatText}
          </p>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onFinish();
            }}
            className="coco-cta flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-[#150D29]" />
            <span>
              {replayMode ? 'Close' : isFinalPeriod ? 'Face El Rey!' : 'Continue'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
