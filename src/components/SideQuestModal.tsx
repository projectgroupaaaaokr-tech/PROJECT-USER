import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { SIDE_QUESTS } from '../data/sideQuests';
import { audioEngine } from '../engine/audioEngine';
import { SideQuestId } from '../types/game';
import { MarigoldCoinIcon, PixelCrownIcon, PixelFlameIcon } from './Icons';

interface SideQuestModalProps {
  questId: SideQuestId;
  alreadyCompleted: boolean;
  onComplete: (id: SideQuestId) => void;
  onClose: () => void;
}

const W = 160;
const H = 112;
const BACKING_SCALE = 4;

function drawPixelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = false
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (outline) {
    ctx.fillStyle = '#090612';
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawDonCempaPixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  step: number,
  raisingArm = false
) {
  // Shoes & legs
  drawPixelRect(ctx, cx - 5, baseY - 6, 4, 6, '#1E1B4B', true);
  drawPixelRect(ctx, cx + 1, baseY - 6, 4, 6, '#1E1B4B', true);
  // Marigold Charro Torso
  drawPixelRect(ctx, cx - 6, baseY - 16, 12, 10, '#C2410C', true);
  drawPixelRect(ctx, cx - 2, baseY - 15, 4, 8, '#FACC15');
  // Head (Calavera)
  drawPixelRect(ctx, cx - 6, baseY - 26, 12, 10, '#FAF5EE', true);
  // Friendly pixel eyes (white sclera + ink pupil + blush + smile)
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(Math.round(cx - 4), Math.round(baseY - 23), 3, 3);
  ctx.fillRect(Math.round(cx + 1), Math.round(baseY - 23), 3, 3);
  ctx.fillStyle = '#090612';
  ctx.fillRect(Math.round(cx - 3), Math.round(baseY - 23), 2, 3);
  ctx.fillRect(Math.round(cx + 1), Math.round(baseY - 23), 2, 3);
  ctx.fillStyle = '#FB7185';
  ctx.fillRect(Math.round(cx - 5), Math.round(baseY - 19), 2, 1);
  ctx.fillRect(Math.round(cx + 3), Math.round(baseY - 19), 2, 1);
  ctx.fillStyle = '#090612';
  ctx.fillRect(Math.round(cx - 2), Math.round(baseY - 18), 4, 1);
  // Sombrero
  drawPixelRect(ctx, cx - 9, baseY - 28, 18, 3, '#1E1B4B', true);
  drawPixelRect(ctx, cx - 5, baseY - 32, 10, 4, '#2E1065', true);
  drawPixelRect(ctx, cx - 5, baseY - 29, 10, 1, '#FBBF24');
  // Arm
  const armY = raisingArm ? baseY - 21 : baseY - 14 + (step % 2);
  drawPixelRect(ctx, cx + 6, armY, 4, 6, '#EA580C', true);
}

function drawPixelFlame(ctx: CanvasRenderingContext2D, cx: number, baseY: number, frame: number) {
  const f = frame % 3;
  drawPixelRect(ctx, cx - 4, baseY - 6, 8, 6, '#EA580C', true);
  drawPixelRect(ctx, cx - 3, baseY - 9 - f, 6, 5, '#F97316');
  drawPixelRect(ctx, cx - 2, baseY - 11 - (2 - f), 4, 6, '#FACC15');
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(Math.round(cx - 1), Math.round(baseY - 6), 2, 4);
}

function drawPixelStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, col: string) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  ctx.fillStyle = '#090612';
  ctx.fillRect(x - 3, y - 1, 7, 3);
  ctx.fillRect(x - 1, y - 3, 3, 7);
  ctx.fillStyle = col;
  ctx.fillRect(x - 2, y, 5, 1);
  ctx.fillRect(x, y - 2, 1, 5);
}

export const SideQuestModal: React.FC<SideQuestModalProps> = ({
  questId,
  alreadyCompleted,
  onComplete,
  onClose,
}) => {
  const quest = SIDE_QUESTS.find((q) => q.id === questId) ?? SIDE_QUESTS[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [statusMsg, setStatusMsg] = useState(quest.dialoguePrompt);
  const [won, setWon] = useState(false);

  // Target goal per mini-game
  const goal =
    questId === 'pinata_mercado'
      ? 5
      : questId === 'mariachi_serenata'
      ? 6
      : questId === 'candles_panteon'
      ? 4
      : 3;

  // Mutable animation & gameplay state for crisp stepped 12fps loop
  const gameRef = useRef({
    score: 0,
    won: false,
    swingFlash: 0,
    hitSparkTimer: 0,
    // Pinata state
    pinataPhase: 0,
    // Mariachi notes
    notes: [
      { lane: 0, y: 16, hit: false },
      { lane: 1, y: -14, hit: false },
      { lane: 2, y: -44, hit: false },
    ],
    laneFlash: [0, 0, 0],
    // Candles lit flags
    candlesLit: [false, false, false, false],
    sparkFly: null as null | { targetIdx: number; t: number },
    // Observatory chest cursor
    cursorPos: 0.1,
    cursorDir: 1,
    locksOpen: 0,
    confetti: Array.from({ length: 22 }, (_, i) => ({
      x: (i * 19) % W,
      y: (i * 23) % 70,
      vy: 12 + (i % 4) * 5,
      col: ['#FACC15', '#EC4899', '#38BDF8', '#34D399'][i % 4],
    })),
  });

  useEffect(() => {
    setScore(0);
    setStatusMsg(quest.dialoguePrompt);
    setWon(false);
    const g = gameRef.current;
    g.score = 0;
    g.won = false;
    g.swingFlash = 0;
    g.hitSparkTimer = 0;
    g.pinataPhase = 0;
    g.notes = [
      { lane: 0, y: 16, hit: false },
      { lane: 1, y: -14, hit: false },
      { lane: 2, y: -44, hit: false },
    ];
    g.laneFlash = [0, 0, 0];
    g.candlesLit = [false, false, false, false];
    g.sparkFly = null;
    g.cursorPos = 0.1;
    g.cursorDir = 1;
    g.locksOpen = 0;
  }, [questId, quest.dialoguePrompt]);

  const registerProgress = useCallback(
    (nextScore: number, msg: string) => {
      setScore(nextScore);
      setStatusMsg(msg);
      if (nextScore >= goal) {
        gameRef.current.won = true;
        setWon(true);
        audioEngine.playRelicUnlock();
        setStatusMsg(quest.completionQuote);
      } else {
        audioEngine.playMarigoldPickup(nextScore);
      }
    },
    [goal, quest.completionQuote]
  );

  // Actions for each mini-game
  const handlePinataStrike = useCallback(() => {
    const g = gameRef.current;
    if (g.won) return;
    g.swingFlash = 0.25;
    const pinX = W * 0.5 + Math.sin(g.pinataPhase) * 44;
    if (Math.abs(pinX - W * 0.5) < 22) {
      g.score += 1;
      g.hitSparkTimer = 0.45;
      registerProgress(
        g.score,
        g.score >= goal
          ? quest.completionQuote
          : `CRACK! Direct hit! (${g.score}/${goal})`
      );
    } else {
      audioEngine.playUiClick();
      setStatusMsg('Missed the swing — the star piñata drifted past center!');
    }
  }, [goal, quest.completionQuote, registerProgress]);

  const handleMariachiLane = useCallback(
    (lane: number) => {
      const g = gameRef.current;
      if (g.won) return;
      g.laneFlash[lane] = 0.22;
      const targetNote = g.notes.find(
        (n) => n.lane === lane && !n.hit && n.y >= 64 && n.y <= 98
      );
      if (targetNote) {
        targetNote.hit = true;
        targetNote.y = -18 - Math.random() * 26;
        targetNote.hit = false;
        g.score += 1;
        g.hitSparkTimer = 0.35;
        registerProgress(
          g.score,
          g.score >= goal
            ? quest.completionQuote
            : `¡Viva la música! Note caught! (${g.score}/${goal})`
        );
      } else {
        audioEngine.playUiClick();
        setStatusMsg('Off-beat! Wait until a chord strikes the lantern bar.');
      }
    },
    [goal, quest.completionQuote, registerProgress]
  );

  const handleLightCandle = useCallback(
    (idx: number) => {
      const g = gameRef.current;
      if (g.won || g.candlesLit[idx]) return;
      g.candlesLit[idx] = true;
      g.sparkFly = { targetIdx: idx, t: 0 };
      const litCount = g.candlesLit.filter(Boolean).length;
      g.score = litCount;
      registerProgress(
        litCount,
        litCount >= goal
          ? quest.completionQuote
          : `Shrine taper #${idx + 1} rekindled! (${litCount}/${goal})`
      );
    },
    [goal, quest.completionQuote, registerProgress]
  );

  const handleTurnChestKey = useCallback(() => {
    const g = gameRef.current;
    if (g.won) return;
    g.swingFlash = 0.25;
    if (Math.abs(g.cursorPos - 0.5) <= 0.16) {
      g.locksOpen += 1;
      g.score = g.locksOpen;
      g.hitSparkTimer = 0.45;
      registerProgress(
        g.score,
        g.score >= goal
          ? quest.completionQuote
          : `CLICK! Celestial lock ${g.score}/${goal} unsealed!`
      );
    } else {
      audioEngine.playUiClick();
      setStatusMsg('The tumbler slipped — catch the starlight meridian at center!');
    }
  }, [goal, quest.completionQuote, registerProgress]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        onClose();
        return;
      }
      if (gameRef.current.won) return;

      if (questId === 'pinata_mercado' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        handlePinataStrike();
      } else if (questId === 'chest_observatorio' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        handleTurnChestKey();
      } else if (questId === 'mariachi_serenata') {
        if (e.code === 'Digit1' || e.code === 'KeyA') handleMariachiLane(0);
        if (e.code === 'Digit2' || e.code === 'KeyS') handleMariachiLane(1);
        if (e.code === 'Digit3' || e.code === 'KeyD') handleMariachiLane(2);
      } else if (questId === 'candles_panteon') {
        if (e.code === 'Digit1') handleLightCandle(0);
        if (e.code === 'Digit2') handleLightCandle(1);
        if (e.code === 'Digit3') handleLightCandle(2);
        if (e.code === 'Digit4') handleLightCandle(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    questId,
    onClose,
    handlePinataStrike,
    handleTurnChestKey,
    handleMariachiLane,
    handleLightCandle,
  ]);

  // Stepped 12fps pixel render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let accum = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      accum += dt;

      const g = gameRef.current;
      // Update continuous gameplay physics cleanly
      if (g.swingFlash > 0) g.swingFlash = Math.max(0, g.swingFlash - dt);
      if (g.hitSparkTimer > 0) g.hitSparkTimer = Math.max(0, g.hitSparkTimer - dt);

      if (!g.won) {
        if (questId === 'pinata_mercado') {
          g.pinataPhase += dt * 3.1;
        } else if (questId === 'mariachi_serenata') {
          g.laneFlash = g.laneFlash.map((v) => Math.max(0, v - dt));
          g.notes.forEach((n, idx) => {
            n.y += dt * (28 + idx * 4);
            if (n.y > H + 8) {
              n.y = -12 - idx * 10;
            }
          });
        } else if (questId === 'candles_panteon' && g.sparkFly) {
          g.sparkFly.t += dt * 3.2;
          if (g.sparkFly.t >= 1) g.sparkFly = null;
        } else if (questId === 'chest_observatorio') {
          const spd = 0.85 + g.locksOpen * 0.25;
          g.cursorPos += g.cursorDir * spd * dt;
          if (g.cursorPos >= 0.92) {
            g.cursorPos = 0.92;
            g.cursorDir = -1;
          } else if (g.cursorPos <= 0.08) {
            g.cursorPos = 0.08;
            g.cursorDir = 1;
          }
        }
      } else {
        g.confetti.forEach((c) => {
          c.y += c.vy * dt;
          if (c.y > H) c.y = -4;
        });
      }

      // Draw stepped at ~12 fps for genuine retro sprite crispness
      if (accum >= 1 / 14) {
        accum = 0;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          ctx.setTransform(BACKING_SCALE, 0, 0, BACKING_SCALE, 0, 0);
          ctx.imageSmoothingEnabled = false;
          const step = Math.floor((now / 1000) * 12);

          // Twilight Pixel Sky + Distant Pueblo Silhouettes
          ctx.fillStyle = '#140B29';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#231344';
          ctx.fillRect(0, 56, W, 30);
          ctx.fillStyle = '#1E1638';
          ctx.fillRect(0, 86, W, 26);
          ctx.fillStyle = '#090612';
          ctx.fillRect(0, 85, W, 2);

          // Twinkling pixel stars
          for (let s = 0; s < 14; s++) {
            const sx = (s * 29 + 7) % W;
            const sy = 6 + ((s * 17) % 34);
            if ((s + step) % 4 !== 0) {
              ctx.fillStyle = s % 2 === 0 ? '#FEF08A' : '#A78BFA';
              ctx.fillRect(sx, sy, 2, 2);
            }
          }

          if (questId === 'pinata_mercado') {
            // Market awning & target pedestal
            drawPixelRect(ctx, 18, 6, W - 36, 8, '#EC4899', true);
            for (let x = 22; x < W - 26; x += 12) {
              drawPixelRect(ctx, x, 6, 6, 8, '#FACC15');
            }
            // Gold strike zone floor tile
            drawPixelRect(ctx, W * 0.5 - 12, 85, 24, 5, '#FACC15', true);

            // Swinging star pinata
            const pinX = g.won ? W * 0.5 : W * 0.5 + Math.sin(g.pinataPhase) * 44;
            const pinY = 44 + Math.round(Math.abs(Math.cos(g.pinataPhase)) * 6);
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(Math.round(pinX), 14, 1, pinY - 14);
            if (!g.won) {
              drawPixelRect(ctx, pinX - 7, pinY - 7, 14, 14, '#EC4899', true);
              drawPixelRect(ctx, pinX - 4, pinY - 4, 8, 8, '#38BDF8');
              drawPixelRect(ctx, pinX - 11, pinY - 2, 4, 4, '#FACC15', true);
              drawPixelRect(ctx, pinX + 7, pinY - 2, 4, 4, '#22C55E', true);
              drawPixelRect(ctx, pinX - 2, pinY + 7, 4, 5, '#F97316', true);
            } else {
              drawPixelStar(ctx, W * 0.5 - 12, 54, '#FACC15');
              drawPixelStar(ctx, W * 0.5 + 10, 48, '#EC4899');
              drawPixelStar(ctx, W * 0.5, 62, '#38BDF8');
            }

            // Don Cempa left side with bat
            drawDonCempaPixel(ctx, 30, 86, step, g.swingFlash > 0 || g.won);
            if (g.swingFlash > 0) {
              drawPixelRect(ctx, 38, 62, 16, 4, '#FBBF24', true);
            }
            if (g.hitSparkTimer > 0) {
              drawPixelStar(ctx, pinX, pinY, '#FEF08A');
            }
          } else if (questId === 'mariachi_serenata') {
            const laneXs = [44, 80, 116];
            const laneColors = ['#F59E0B', '#EC4899', '#38BDF8'];
            // Stage backdrop
            drawPixelRect(ctx, 22, 18, W - 44, 68, '#190E33', true);
            // Hit bar across bottom
            drawPixelRect(ctx, 24, 72, W - 48, 10, '#2E1065', true);
            laneXs.forEach((lx, idx) => {
              ctx.fillStyle = '#3B2C5E';
              ctx.fillRect(lx - 1, 20, 2, 54);
              const flash = g.laneFlash[idx] > 0 || g.won;
              drawPixelRect(
                ctx,
                lx - 10,
                73,
                20,
                8,
                flash ? '#FEF08A' : laneColors[idx],
                true
              );
            });
            // Falling pixel music notes
            if (!g.won) {
              g.notes.forEach((n) => {
                const nx = laneXs[n.lane];
                drawPixelRect(ctx, nx - 4, n.y - 4, 8, 8, laneColors[n.lane], true);
                ctx.fillStyle = '#FAF5EE';
                ctx.fillRect(Math.round(nx - 1), Math.round(n.y - 2), 3, 4);
              });
            }
            drawDonCempaPixel(ctx, 14, 96, step, g.hitSparkTimer > 0 || g.won);
          } else if (questId === 'candles_panteon') {
            const candleXs = [46, 74, 102, 130];
            candleXs.forEach((cx, idx) => {
              // Stone tombstone pedestal
              drawPixelRect(ctx, cx - 7, 68, 14, 18, '#6B7280', true);
              drawPixelRect(ctx, cx - 5, 64, 10, 4, '#9CA3AF', true);
              // Tall wax candle
              drawPixelRect(ctx, cx - 3, 52, 6, 12, '#FEF3C7', true);
              if (g.candlesLit[idx]) {
                drawPixelFlame(ctx, cx, 52, step + idx);
              } else {
                // Dark wick
                ctx.fillStyle = '#090612';
                ctx.fillRect(cx, 49, 1, 3);
              }
            });
            if (g.sparkFly) {
              const tx = candleXs[g.sparkFly.targetIdx];
              const px = 22 + (tx - 22) * g.sparkFly.t;
              const py = 68 - Math.sin(g.sparkFly.t * Math.PI) * 26;
              drawPixelStar(ctx, px, py, '#FACC15');
            }
            drawDonCempaPixel(ctx, 20, 88, step, Boolean(g.sparkFly) || g.won);
          } else {
            // Observatory Azteca Chest
            // Stepped stone altar
            drawPixelRect(ctx, 48, 74, 64, 12, '#475569', true);
            // Chest body
            drawPixelRect(ctx, 56, 48, 48, 26, '#B45309', true);
            drawPixelRect(ctx, 56, 48, 48, 8, g.won ? '#FACC15' : '#D97706', true);
            drawPixelRect(ctx, 76, 53, 8, 10, '#FACC15', true);

            // 3 Padlocks
            for (let l = 0; l < 3; l++) {
              const lx = 61 + l * 16;
              const open = l < g.locksOpen;
              drawPixelRect(ctx, lx, 60, 8, 8, open ? '#34D399' : '#CBD5E1', true);
              ctx.fillStyle = '#090612';
              ctx.fillRect(lx + 3, 62, 2, 4);
            }

            if (g.won) {
              drawPixelStar(ctx, 70, 34, '#38BDF8');
              drawPixelStar(ctx, 82, 28, '#FACC15');
              drawPixelStar(ctx, 94, 36, '#22C55E');
            } else {
              // Timing meter bar at top
              drawPixelRect(ctx, 28, 16, 104, 10, '#1E1B4B', true);
              // Target emerald zone
              drawPixelRect(ctx, 70, 17, 20, 8, '#10B981');
              // Moving key cursor
              const kx = 28 + g.cursorPos * 100;
              drawPixelRect(ctx, kx - 2, 13, 5, 16, '#FACC15', true);
            }
            drawDonCempaPixel(ctx, 26, 86, step, g.swingFlash > 0 || g.won);
          }

          if (g.won) {
            g.confetti.forEach((c) => {
              ctx.fillStyle = c.col;
              ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 3);
            });
          }
        }
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [questId]);

  return (
    <div className="fixed inset-0 z-40 bg-[#090612]/88 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl coco-panel coco-ornate overflow-hidden flex flex-col">
        {/* Top Pixel Accent Strip */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: quest.accentColor }}
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#100920] border-b-2 border-[#090612]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-[#231645] border-2 border-[#090612] flex items-center justify-center shrink-0">
              {quest.pixelBadge === 'flame' ? (
                <PixelFlameIcon animated className="w-5 h-5" />
              ) : (
                <PixelCrownIcon className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-amber-300">
                {quest.district} · {quest.npcName}
              </div>
              <h2 className="font-crest text-lg font-bold text-[#FAF5EE] truncate">
                {quest.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1D1238] border-2 border-[#090612] font-mono-num text-xs font-bold text-amber-200">
              <MarigoldCoinIcon className="w-4 h-4" />
              <span>+{quest.rewardCoins}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              title="Close"
              className="coco-btn p-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pixel Canvas Stage */}
        <div className="p-4 space-y-3">
          <div className="border-[3px] border-[#090612] bg-[#0B0618] overflow-hidden">
            <canvas
              ref={canvasRef}
              width={W * BACKING_SCALE}
              height={H * BACKING_SCALE}
              className="w-full aspect-[160/112] block"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Status & Progress Bar */}
          <div className="flex items-center justify-between gap-3 bg-[#1D1238] border-2 border-[#090612] px-3 py-2">
            <p className="text-xs sm:text-sm text-[#FAF5EE] leading-snug">
              {statusMsg}
            </p>
            <div className="font-mono-num text-xs font-black text-amber-300 whitespace-nowrap shrink-0">
              {score} / {goal}
            </div>
          </div>

          {/* Interactive Pixel Mini-Game Controls */}
          {!won ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {questId === 'pinata_mercado' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handlePinataStrike();
                  }}
                  className="coco-cta px-6 py-2.5 text-sm font-bold cursor-pointer"
                >
                  STRIKE PIÑATA
                </button>
              )}

              {questId === 'mariachi_serenata' && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleMariachiLane(0);
                    }}
                    className="coco-btn px-4 py-2 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    TRUMPET
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleMariachiLane(1);
                    }}
                    className="coco-btn px-4 py-2 text-xs font-bold text-pink-200 cursor-pointer"
                  >
                    GUITAR
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleMariachiLane(2);
                    }}
                    className="coco-btn px-4 py-2 text-xs font-bold text-sky-200 cursor-pointer"
                  >
                    MARACAS
                  </button>
                </>
              )}

              {questId === 'candles_panteon' && (
                <>
                  {[0, 1, 2, 3].map((idx) => (
                    <button
                      type="button"
                      key={idx}
                      disabled={gameRef.current.candlesLit[idx]}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleLightCandle(idx);
                      }}
                      className={`coco-btn px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        gameRef.current.candlesLit[idx]
                          ? 'opacity-50 text-emerald-300'
                          : 'text-amber-200'
                      }`}
                    >
                      {gameRef.current.candlesLit[idx] ? `Candle #${idx + 1} Lit` : `Light #${idx + 1}`}
                    </button>
                  ))}
                </>
              )}

              {questId === 'chest_observatorio' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleTurnChestKey();
                  }}
                  className="coco-cta px-6 py-2.5 text-sm font-bold cursor-pointer"
                >
                  TURN STAR KEY
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onComplete(questId);
                }}
                className="coco-cta flex items-center gap-2 px-6 py-2.5 text-sm font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {alreadyCompleted
                    ? 'Finish Quest!'
                    : `Claim +${quest.rewardCoins} Coins`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
