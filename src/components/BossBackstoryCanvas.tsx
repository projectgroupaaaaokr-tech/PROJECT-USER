import React, { useEffect, useRef } from 'react';
import { BOSS_CUTSCENE_TIMINGS } from '../data/cutsceneTimings';

interface BossBackstoryCanvasProps {
  cutsceneTime: number;
}

const WIDTH = 240;
const HEIGHT = 136;

interface StoryBeat {
  start: number;
  end: number;
  subtitle: string;
}

const T = BOSS_CUTSCENE_TIMINGS;

const STORY_BEATS: StoryBeat[] = [
  {
    start: T.FINISHER_PRE_BACKSTORY_PAUSE_END,
    end: T.FINISHER_BEAT1_END,
    subtitle: 'Centuries ago, Mateo rang the town bell — until the town forgot his name.',
  },
  {
    start: T.FINISHER_BEAT1_END,
    end: T.FINISHER_BEAT2_END,
    subtitle: 'Alone in the ash, grief forged him into El Rey Calavera to stop time itself.',
  },
  {
    start: T.FINISHER_BEAT2_END,
    end: T.FINISHER_BEAT3_END,
    subtitle: 'Your six lessons rekindled his candle. The bell-keeper is finally remembered.',
  },
];

export const BossBackstoryCanvas: React.FC<BossBackstoryCanvasProps> = ({ cutsceneTime }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(cutsceneTime);
  timeRef.current = cutsceneTime;

  const beatIndex =
    cutsceneTime < T.FINISHER_BEAT1_END
      ? 0
      : cutsceneTime < T.FINISHER_BEAT2_END
      ? 1
      : 2;
  const activeBeat = STORY_BEATS[beatIndex];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const frameInterval = 1000 / 14; // crisp 14fps hand-drawn pixel cadence

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawCandle = (x: number, y: number, lit: boolean, tick: number) => {
      px(x, y, 4, 8, '#e8dcc4');
      px(x + 1, y, 1, 8, '#fff7e6');
      px(x + 1, y - 2, 1, 2, '#2d2438');
      if (lit) {
        const flicker = (tick + x) % 3 === 0 ? -1 : 0;
        px(x, y - 5 + flicker, 3, 3, '#ff8811');
        px(x + 1, y - 6 + flicker, 2, 3, '#ffd54f');
        px(x + 1, y - 4 + flicker, 1, 1, '#fffbe6');
      }
    };

    const drawMarigoldFlower = (cx: number, cy: number, bright: boolean) => {
      const c1 = bright ? '#ff8f00' : '#6d4c23';
      const c2 = bright ? '#ffca28' : '#8d6e35';
      px(cx - 2, cy - 2, 5, 5, c1);
      px(cx - 1, cy - 1, 3, 3, c2);
      px(cx, cy, 1, 1, bright ? '#fff59d' : '#5d4037');
    };

    const drawMateoSprite = (
      cx: number,
      cy: number,
      pose: 'humble' | 'grief' | 'crowned' | 'peace',
      tick: number
    ) => {
      // Shadow
      px(cx - 7, cy + 16, 14, 3, 'rgba(0,0,0,0.45)');

      if (pose === 'crowned') {
        const wave = tick % 4 < 2 ? 0 : 1;
        px(cx - 11 - wave, cy - 2, 22 + wave * 2, 19, '#1a0c24');
        px(cx - 9, cy, 18, 16, '#3b1548');
        px(cx - 5, cy + 2, 10, 2, '#ff6d00');
        px(cx - 4, cy + 6, 8, 2, '#ff6d00');
        px(cx - 3, cy + 10, 6, 2, '#ffab00');
        px(cx - 6, cy - 13, 12, 11, '#e8e0d5');
        px(cx - 4, cy - 2, 8, 3, '#cbbfb2');
        px(cx - 4, cy - 9, 3, 3, '#ff1744');
        px(cx + 1, cy - 9, 3, 3, '#ff1744');
        px(cx - 7, cy - 17, 14, 4, '#ffb300');
        px(cx - 7, cy - 20, 2, 3, '#ff6d00');
        px(cx - 1, cy - 22, 3, 5, '#ffd54f');
        px(cx + 5, cy - 20, 2, 3, '#ff6d00');
        return;
      }

      const coatColor = pose === 'grief' ? '#3a2c44' : '#5e35b1';
      const trimColor = pose === 'peace' ? '#ffca28' : '#b39ddb';
      px(cx - 6, cy - 1, 12, 14, coatColor);
      px(cx - 6, cy + 10, 12, 2, trimColor);
      px(cx - 4, cy + 13, 3, 4, '#24192e');
      px(cx + 1, cy + 13, 3, 4, '#24192e');

      const headDrop = pose === 'grief' ? 2 : 0;
      px(cx - 5, cy - 11 + headDrop, 10, 10, '#f1c29b');
      px(cx - 6, cy - 13 + headDrop, 12, 3, '#3e2723');
      px(cx - 4, cy - 15 + headDrop, 8, 2, '#4e342e');

      if (pose === 'humble') {
        px(cx - 3, cy - 7, 2, 2, '#1f162b');
        px(cx + 1, cy - 7, 2, 2, '#1f162b');
        const ring = tick % 6 < 3 ? 0 : 1;
        px(cx + 7, cy + 1 + ring, 4, 4, '#ffd54f');
        px(cx + 8, cy - 1 + ring, 2, 2, '#5d4037');
      } else if (pose === 'grief') {
        px(cx - 3, cy - 5, 2, 1, '#1f162b');
        px(cx + 1, cy - 5, 2, 1, '#1f162b');
        px(cx - 3, cy - 3, 1, 2, '#80d8ff');
      } else {
        px(cx - 3, cy - 7, 2, 2, '#1f162b');
        px(cx + 1, cy - 7, 2, 2, '#1f162b');
        px(cx - 2, cy - 4, 4, 1, '#7a3e28');
        const bob = tick % 4 < 2 ? 0 : -1;
        px(cx - 2, cy - 19 + bob, 4, 2, '#ffd54f');
      }
    };

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (now - lastDraw < frameInterval) return;
      lastDraw = now;

      const t = timeRef.current;
      const tick = Math.floor(now / frameInterval);
      const beat1Dur = T.FINISHER_BEAT1_END - T.FINISHER_PRE_BACKSTORY_PAUSE_END;
      const beat2Dur = T.FINISHER_BEAT2_END - T.FINISHER_BEAT1_END;
      const beat3Dur = T.FINISHER_BEAT3_END - T.FINISHER_BEAT2_END;

      ctx.imageSmoothingEnabled = false;

      if (t < T.FINISHER_BEAT1_END) {
        // BEAT 1: Forgotten bell-keeper & dying ofrenda candles
        const local = Math.max(0, Math.min(1, (t - T.FINISHER_PRE_BACKSTORY_PAUSE_END) / beat1Dur));
        px(0, 0, WIDTH, HEIGHT, '#130c1e');
        for (let i = 0; i < 18; i++) {
          const sx = (i * 37 + 11) % WIDTH;
          const sy = (i * 19 + 5) % 62;
          px(sx, sy, 1, 1, (tick + i) % 7 === 0 ? '#ffd54f' : '#7e6a9e');
        }
        px(0, 68, WIDTH, 68, '#1e142e');
        px(24, 34, 28, 56, '#271a3b');
        px(32, 42, 12, 14, '#130c1e');
        px(35, 44, 6, 8, '#c69332');
        px(0, 92, WIDTH, 44, '#2e203d');

        px(152, 74, 48, 22, '#4a2e1f');
        px(156, 66, 40, 8, '#5d3a28');
        px(152, 74, 48, 2, '#ff8f00');

        drawCandle(160, 58, local < 0.35, tick);
        drawCandle(174, 58, local < 0.62, tick);
        drawCandle(188, 58, local < 0.86, tick);
        drawMarigoldFlower(165, 80, local < 0.45);
        drawMarigoldFlower(176, 80, local < 0.65);
        drawMarigoldFlower(187, 80, local < 0.85);

        for (let p = 0; p < 3; p++) {
          const pxPos = ((p * 65 + Math.floor(local * 140)) % 260) - 20;
          const bob = (tick + p) % 2;
          px(pxPos, 83 + bob, 6, 11, '#120a1c');
          px(pxPos + 1, 78 + bob, 4, 5, '#120a1c');
        }

        drawMateoSprite(110, 79, local > 0.55 ? 'grief' : 'humble', tick);
      } else if (t < T.FINISHER_BEAT2_END) {
        // BEAT 2: Volcanic ash & the Crown of the Eclipse forging El Rey Calavera
        const local = Math.max(0, Math.min(1, (t - T.FINISHER_BEAT1_END) / beat2Dur));
        px(0, 0, WIDTH, HEIGHT, '#1b070e');
        px(0, 88, WIDTH, 48, '#2b0d16');
        px(20, 102, 54, 3, '#ff5722');
        px(90, 112, 86, 4, '#ff6d00');
        px(164, 96, 52, 3, '#ffab00');

        for (let i = 0; i < 24; i++) {
          const ex = (i * 29 + tick * (i % 2 === 0 ? 1 : -1)) % WIDTH;
          const ey = HEIGHT - ((tick * 3 + i * 17) % 110);
          px(ex, ey, 2, 2, i % 3 === 0 ? '#ffd54f' : '#ff5722');
        }

        const sunY = 38;
        px(102, sunY - 18, 36, 36, '#ff6d00');
        px(106, sunY - 14, 28, 28, '#14050c');
        if (tick % 4 < 2) {
          px(100, sunY - 2, 40, 4, '#ffab00');
        }

        if (local < 0.45) {
          drawMateoSprite(120, 74, 'grief', tick);
          const crownY = Math.round(24 + (local / 0.45) * 32);
          px(113, crownY, 14, 4, '#ffb300');
          px(119, crownY - 4, 3, 4, '#ffd54f');
        } else {
          if (local < 0.55 && tick % 2 === 0) {
            px(92, 46, 56, 46, 'rgba(255,140,0,0.35)');
          }
          drawMateoSprite(120, 74, 'crowned', tick);
        }
      } else {
        // BEAT 3: The 6 Marigold Seals unlock his heart into warm light
        const local = Math.max(0, Math.min(1, (t - T.FINISHER_BEAT2_END) / beat3Dur));
        px(0, 0, WIDTH, HEIGHT, '#2a183b');
        px(0, 44, WIDTH, 48, '#5b2b4a');
        px(0, 88, WIDTH, 48, '#361f2a');

        const cx = 120;
        const cy = 62;
        for (let r = 0; r < 8; r++) {
          const ang = (r / 8) * Math.PI * 2 + tick * 0.06;
          for (let d = 14; d < 66; d += 5) {
            const rx = Math.round(cx + Math.cos(ang) * d);
            const ry = Math.round(cy + Math.sin(ang) * d * 0.75);
            px(rx, ry, 2, 2, r % 2 === 0 ? '#ffd54f' : '#ff9800');
          }
        }

        if (local < 0.3) {
          drawMateoSprite(120, 76, 'crowned', tick);
          px(112 + Math.round(local * 40), 50 - Math.round(local * 30), 6, 3, '#ffd54f');
          px(124 - Math.round(local * 45), 48 - Math.round(local * 25), 5, 3, '#ff8f00');
        } else {
          drawMateoSprite(120, 76, 'peace', tick);
        }

        const sealColors = ['#ff8f00', '#4fc3f7', '#ffd54f', '#81c784', '#ff8a65', '#ce93d8'];
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2 + t * 0.9;
          const sx = Math.round(120 + Math.cos(ang) * 44);
          const sy = Math.round(70 + Math.sin(ang) * 20);
          px(sx - 3, sy - 3, 6, 6, sealColors[s]);
          px(sx - 1, sy - 1, 2, 2, '#fffbe6');
        }

        drawCandle(44, 80, true, tick);
        drawCandle(56, 80, true, tick);
        drawCandle(180, 80, true, tick);
        drawCandle(192, 80, true, tick);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="fixed inset-0 z-30 bg-[#0d0714] flex flex-col items-center justify-center px-4 select-none">
      <div className="w-full max-w-4xl flex flex-col items-center">
        <div
          className="relative w-full aspect-[16/9] border-2 border-amber-400/60 bg-[#0d0714] overflow-hidden shadow-2xl"
          style={{ imageRendering: 'pixelated' }}
        >
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className="w-full h-full block"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <div className="mt-3 px-4 py-2.5 bg-black/85 border border-amber-400/45 max-w-2xl text-center">
          <p className="text-amber-100 font-pixel-body text-lg sm:text-xl leading-snug">
            {activeBeat.subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};
