import * as THREE from 'three';
import { PetId } from '../data/petsAndMastery';

export type SpriteOutfitStyle =
  | 'charro'
  | 'jacket'
  | 'coat'
  | 'lab'
  | 'tunic'
  | 'poncho'
  | 'hoodie';

export interface PixelSpriteConfig {
  id: string;
  skinColor: string;
  torsoColor: string;
  accentColor: string;
  pantsColor: string;
  shoeColor: string;
  outfitStyle: SpriteOutfitStyle;
  isSkull?: boolean;
}

const INK = '#090612';
const canvasCache = new Map<string, HTMLCanvasElement>();
const petCanvasCache = new Map<string, HTMLCanvasElement>();

function p(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function getCharacterMeta(id: string): {
  hairColor: string;
  hairStyle:
    | 'crown'
    | 'sombrero'
    | 'quiff'
    | 'long_wavy'
    | 'long_bob'
    | 'curls'
    | 'ponytail'
    | 'hat'
    | 'beret'
    | 'bowler'
    | 'short';
  hasGlasses?: boolean;
  isFemale?: boolean;
  eyeColor?: string;
} {
  if (id === 'player') {
    return { hairColor: '#1E1B4B', hairStyle: 'crown', eyeColor: '#F59E0B' };
  }
  if (id === 'english' || id === 'french-remas' || id === 'remas') {
    return { hairColor: '#4A1D24', hairStyle: 'long_wavy', isFemale: true };
  }
  if (id === 'french-karma' || id === 'karma' || id === 'french') {
    return { hairColor: '#2E1065', hairStyle: 'beret', isFemale: true };
  }
  if (id === 'german-alya' || id === 'alya' || id === 'german') {
    return { hairColor: '#3B2314', hairStyle: 'ponytail', isFemale: true, hasGlasses: true };
  }
  if (id === 'math' || id === 'german-omar' || id === 'omar') {
    return { hairColor: '#1E1B4B', hairStyle: 'quiff' };
  }
  if (id === 'social_studies' || id === 'french-anas' || id === 'anas') {
    return { hairColor: '#291D16', hairStyle: 'hat' };
  }
  if (id === 'chemistry-adam' || id === 'chem_adam' || id === 'german-adam' || id === 'adam') {
    return { hairColor: '#2B1B12', hairStyle: 'curls', hasGlasses: true };
  }
  if (id === 'chemistry' || id === 'chemistry-ali' || id === 'chem_ali' || id === 'german-ali' || id === 'ali') {
    return { hairColor: '#171717', hairStyle: 'short' };
  }
  if (id.includes('sombrero')) {
    return { hairColor: '#1E1B4B', hairStyle: 'sombrero' };
  }
  if (id.includes('bowler') || id.includes('mariachi')) {
    return { hairColor: '#1E1B4B', hairStyle: 'bowler' };
  }
  if (id.includes('pinata') || id.includes('candles')) {
    return { hairColor: '#4C1D95', hairStyle: 'long_bob', isFemale: true };
  }
  if (id.includes('chest')) {
    return { hairColor: '#0F172A', hairStyle: 'hat', hasGlasses: true };
  }
  return { hairColor: '#291D16', hairStyle: 'short' };
}

function drawOutlinedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
) {
  p(ctx, x - 1, y - 1, w + 2, h + 2, INK);
  p(ctx, x, y, w, h, fill);
}

/**
 * Renders one 24x32 pixel-art character frame onto (ox, oy)
 * dir: 0 = down (front), 1 = up (back), 2 = left (side), 3 = right (side mirrored)
 * col: 0 = idle, 1 = walk1, 2 = walk2, 3 = talk/action
 */
function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number,
  col: number,
  cfg: PixelSpriteConfig
) {
  const meta = getCharacterMeta(cfg.id);
  const skin = cfg.isSkull ? '#FAF5EE' : cfg.skinColor;
  const skinShadow = cfg.isSkull ? '#DFD3C3' : shadeHex(skin, -24);
  const torsoHi = shadeHex(cfg.torsoColor, 20);
  const hair = meta.hairColor;
  const hairHi = shadeHex(hair, 28);

  const isSide = dir === 2 || dir === 3;
  const flip = dir === 3;

  const drawFrameLocal = (c: CanvasRenderingContext2D) => {
    const bobY = col === 1 || col === 2 ? -1 : col === 3 ? -1 : 0;
    const isStepA = col === 1;
    const isStepB = col === 2;
    const isAction = col === 3;

    // Grounded legs & shoes (y = 24..30)
    const isHeroAction = isAction && cfg.id === 'player';
    if (isSide) {
      const lx = isStepA ? 7 : isStepB ? 11 : isHeroAction ? 6 : 9;
      const rx = isStepA ? 11 : isStepB ? 7 : isHeroAction ? 12 : 9;
      drawOutlinedBox(c, rx, 24, 5, 5, shadeHex(cfg.pantsColor, -14));
      drawOutlinedBox(c, rx, 28, 6, 3, shadeHex(cfg.shoeColor, -10));
      drawOutlinedBox(c, lx, 24, 5, 5, cfg.pantsColor);
      drawOutlinedBox(c, lx, 28, 6, 3, cfg.shoeColor);
    } else {
      const lLegY = isStepA ? 23 : 24;
      const rLegY = isStepB ? 23 : 24;
      const lLegX = isHeroAction ? 6 : 7;
      const rLegX = isHeroAction ? 14 : 13;
      drawOutlinedBox(c, lLegX, lLegY, 4, 5, cfg.pantsColor);
      drawOutlinedBox(c, rLegX, rLegY, 4, 5, cfg.pantsColor);
      drawOutlinedBox(c, lLegX - 1, lLegY + 4, 5, 3, cfg.shoeColor);
      drawOutlinedBox(c, rLegX, rLegY + 4, 5, 3, cfg.shoeColor);
    }

    // Torso (y = 15..24)
    const ty = 15 + bobY;
    if (isSide) {
      drawOutlinedBox(c, 8, ty, 8, 9, cfg.torsoColor);
      p(c, 8, ty, 8, 2, torsoHi);
      if (cfg.outfitStyle === 'lab') {
        p(c, 8, ty, 8, 9, '#F8FAFC');
        p(c, 9, ty + 2, 4, 5, cfg.accentColor);
      } else if (cfg.outfitStyle === 'charro') {
        p(c, 8, ty + 7, 8, 2, cfg.accentColor);
        p(c, 8, ty + 3, 5, 1, '#FBBF24');
      } else if (cfg.outfitStyle === 'poncho') {
        p(c, 8, ty + 2, 8, 2, cfg.accentColor);
        p(c, 8, ty + 5, 8, 2, '#FBBF24');
      }
      // Side arm (hero extends forward to hold/swing 2D sword cleanly!)
      if (isHeroAction) {
        drawOutlinedBox(c, 4, ty + 1, 7, 4, cfg.torsoColor);
        p(c, 3, ty + 1, 2, 4, INK);
        p(c, 4, ty + 2, 2, 2, skin);
      } else {
        const armRot = isStepA ? 2 : isStepB ? -2 : isAction ? -4 : 0;
        drawOutlinedBox(
          c,
          10 + Math.sign(armRot),
          ty + (isAction ? -2 : 1),
          4,
          6,
          cfg.outfitStyle === 'lab' ? '#F8FAFC' : cfg.torsoColor
        );
        p(c, 10 + Math.sign(armRot), ty + (isAction ? -2 : 5), 4, 2, skin);
      }
    } else {
      // Back cape / trim if player or coat
      if (dir === 1 && cfg.outfitStyle === 'charro') {
        drawOutlinedBox(c, 6, ty + 1, 12, 10, '#110A22');
        p(c, 7, ty + 9, 10, 2, '#F59E0B');
      }
      drawOutlinedBox(c, 7, ty, 10, 9, cfg.torsoColor);
      p(c, 8, ty, 8, 1, torsoHi);

      if (dir === 0) {
        if (cfg.outfitStyle === 'charro') {
          p(c, 10, ty + 1, 4, 6, '#0F0A1A');
          p(c, 10, ty + 2, 4, 1, '#FAF5EE');
          p(c, 10, ty + 4, 4, 1, '#FAF5EE');
          p(c, 7, ty + 7, 10, 2, cfg.accentColor);
          p(c, 11, ty + 7, 2, 2, '#FBBF24');
        } else if (cfg.outfitStyle === 'lab') {
          p(c, 7, ty, 10, 9, '#F8FAFC');
          p(c, 10, ty + 1, 4, 8, cfg.torsoColor);
          p(c, 11, ty + 1, 2, 6, cfg.accentColor);
          p(c, 14, ty + 3, 2, 3, '#22C55E');
        } else if (cfg.outfitStyle === 'poncho') {
          p(c, 7, ty + 2, 10, 2, cfg.accentColor);
          p(c, 7, ty + 5, 10, 2, '#FBBF24');
          p(c, 11, ty + 1, 2, 3, '#FFFDF9');
        } else if (cfg.outfitStyle === 'coat' || cfg.outfitStyle === 'jacket') {
          p(c, 10, ty + 1, 4, 8, '#FFFDF8');
          p(c, 11, ty + 1, 2, 2, cfg.accentColor);
          p(c, 11, ty + 5, 2, 1, INK);
        } else {
          p(c, 11, ty + 1, 2, 7, '#FBBF24');
          p(c, 8, ty + 6, 8, 2, cfg.accentColor);
        }
      } else {
        // Back of outfit
        p(c, 7, ty + 7, 10, 2, cfg.accentColor);
      }

      // Left & Right Arms
      const lArmY = isStepA ? ty + 2 : isStepB ? ty : ty + 1;
      const rArmY = isAction ? ty - 3 : isStepB ? ty + 2 : isStepA ? ty : ty + 1;
      const sleeve = cfg.outfitStyle === 'lab' ? '#F8FAFC' : cfg.torsoColor;
      drawOutlinedBox(c, 4, lArmY, 3, 6, sleeve);
      p(c, 4, lArmY + 5, 3, 2, skin);
      drawOutlinedBox(c, 17, rArmY, 3, 6, sleeve);
      p(c, 17, isAction ? rArmY : rArmY + 5, 3, 2, skin);
    }

    // Head (y = 5..15)
    const hy = 5 + bobY;
    if (isSide) {
      drawOutlinedBox(c, 7, hy, 10, 10, skin);
      p(c, 7, hy + 8, 10, 2, skinShadow);
      // Hair back & top on side profile
      p(c, 7, hy, 10, 2, hair);
      p(c, 12, hy + 2, 5, 5, hair);
      // Friendly pixel eye looking left
      p(c, 8, hy + 4, 3, 3, '#FFFDF9');
      p(c, 8, hy + 4, 2, 3, INK);
      p(c, 9, hy + 4, 1, 1, '#FFFFFF');
      p(c, 10, hy + 7, 2, 1, '#FB7185');
      p(c, 7, hy + 8, 2, 1, INK);

      if (meta.hasGlasses) {
        p(c, 7, hy + 4, 4, 1, '#090612');
        p(c, 7, hy + 6, 4, 1, '#090612');
        p(c, 11, hy + 5, 4, 1, '#090612');
      }
    } else {
      drawOutlinedBox(c, 6, hy, 12, 10, skin);
      p(c, 6, hy + 9, 12, 1, skinShadow);

      if (dir === 0) {
        // Front friendly CryptoPunks/Nuzlocke face!
        if (cfg.isSkull) {
          // Rosy cheeks + marigold forehead gem + friendly white/dark pixel eyes
          p(c, 11, hy + 1, 2, 2, '#F59E0B');
          p(c, 11, hy + 1, 1, 1, '#FEF08A');
          p(c, 7, hy + 6, 2, 1, '#FDA4AF');
          p(c, 15, hy + 6, 2, 1, '#FDA4AF');
          p(c, 8, hy + 3, 3, 3, '#FFFDF9');
          p(c, 13, hy + 3, 3, 3, '#FFFDF9');
          p(c, 9, hy + 3, 2, 3, INK);
          p(c, 13, hy + 3, 2, 3, INK);
          p(c, 9, hy + 3, 1, 1, '#FFFFFF');
          p(c, 13, hy + 3, 1, 1, '#FFFFFF');
          p(c, 11, hy + 6, 2, 1, '#EA580C');
          if (isAction) {
            p(c, 10, hy + 7, 4, 2, INK);
            p(c, 11, hy + 7, 2, 1, '#FB7185');
          } else {
            p(c, 10, hy + 8, 4, 1, INK);
          }
        } else {
          // Human friendly face (exact Photo 2 style!)
          p(c, 7, hy + 6, 2, 1, meta.isFemale ? '#FB7185' : '#FDA4AF');
          p(c, 15, hy + 6, 2, 1, meta.isFemale ? '#FB7185' : '#FDA4AF');
          // Brows
          p(c, 8, hy + 2, 3, 1, INK);
          p(c, 13, hy + 2, 3, 1, INK);
          // Eyes
          p(c, 8, hy + 3, 3, 3, '#FFFDF9');
          p(c, 13, hy + 3, 3, 3, '#FFFDF9');
          p(c, 9, hy + 3, 2, 3, INK);
          p(c, 13, hy + 3, 2, 3, INK);
          p(c, 9, hy + 3, 1, 1, '#FFFFFF');
          p(c, 13, hy + 3, 1, 1, '#FFFFFF');
          if (meta.hasGlasses) {
            p(c, 7, hy + 3, 4, 1, INK);
            p(c, 13, hy + 3, 4, 1, INK);
            p(c, 11, hy + 4, 2, 1, INK);
            p(c, 7, hy + 6, 4, 1, INK);
            p(c, 13, hy + 6, 4, 1, INK);
          }
          // Cute smile
          if (isAction) {
            p(c, 10, hy + 7, 4, 2, INK);
            p(c, 11, hy + 7, 2, 1, '#FDA4AF');
          } else {
            p(c, 10, hy + 8, 4, 1, INK);
          }
        }
      } else {
        // Back of head
        p(c, 6, hy, 12, 9, hair);
        p(c, 8, hy + 2, 8, 2, hairHi);
      }

      // Hair & Hats on top of head
      if (meta.hairStyle === 'crown') {
        // Gold & Emerald Pixel Crown (Photo 1 + Don Cempa!)
        drawOutlinedBox(c, 6, hy - 3, 12, 4, '#FBBF24');
        p(c, 6, hy - 5, 2, 2, INK);
        p(c, 7, hy - 4, 1, 1, '#FBBF24');
        p(c, 10, hy - 6, 4, 3, INK);
        p(c, 11, hy - 5, 2, 2, '#FBBF24');
        p(c, 16, hy - 5, 2, 2, INK);
        p(c, 16, hy - 4, 1, 1, '#FBBF24');
        if (dir === 0) {
          p(c, 11, hy - 2, 2, 2, '#10B981');
          p(c, 7, hy - 2, 1, 1, '#10B981');
          p(c, 16, hy - 2, 1, 1, '#10B981');
        }
      } else if (meta.hairStyle === 'hat' || meta.hairStyle === 'sombrero') {
        const hatMain = meta.hairStyle === 'sombrero' ? '#312E81' : '#92400E';
        const hatBand = meta.hairStyle === 'sombrero' ? '#FBBF24' : '#F59E0B';
        drawOutlinedBox(c, 4, hy - 1, 16, 2, hatMain);
        drawOutlinedBox(c, 7, hy - 4, 10, 3, hatMain);
        p(c, 7, hy - 2, 10, 1, hatBand);
      } else if (meta.hairStyle === 'beret') {
        drawOutlinedBox(c, 6, hy - 3, 12, 4, '#6D28D9');
        p(c, 11, hy - 4, 2, 1, '#FBBF24');
        if (dir === 0) {
          p(c, 5, hy + 1, 2, 7, hair);
          p(c, 17, hy + 1, 2, 7, hair);
        }
      } else if (meta.hairStyle === 'bowler') {
        drawOutlinedBox(c, 5, hy - 1, 14, 2, '#1E293B');
        drawOutlinedBox(c, 8, hy - 4, 8, 3, '#334155');
        p(c, 8, hy - 2, 8, 1, cfg.accentColor);
      } else {
        // Crisp pixel hair cap + bangs/side drops
        p(c, 6, hy - 1, 12, 3, hair);
        p(c, 8, hy - 1, 6, 1, hairHi);
        if (meta.hairStyle === 'quiff') {
          drawOutlinedBox(c, 8, hy - 3, 8, 3, hair);
          p(c, 9, hy - 3, 5, 1, hairHi);
        } else if (meta.hairStyle === 'curls') {
          drawOutlinedBox(c, 6, hy - 3, 12, 3, hair);
          p(c, 7, hy - 3, 3, 2, hairHi);
          p(c, 13, hy - 3, 3, 2, hairHi);
        } else if (meta.hairStyle === 'long_wavy' || meta.hairStyle === 'long_bob') {
          const dropH = meta.hairStyle === 'long_wavy' ? 11 : 8;
          p(c, 5, hy + 1, 2, dropH, hair);
          p(c, 17, hy + 1, 2, dropH, hair);
          if (dir === 0) {
            p(c, 7, hy + 1, 3, 2, hair);
          }
        } else if (meta.hairStyle === 'ponytail') {
          p(c, 5, hy + 1, 2, 5, hair);
          p(c, 17, hy + 1, 2, 5, hair);
          if (dir === 1) {
            drawOutlinedBox(c, 10, hy + 5, 4, 7, hairHi);
          }
        }
      }
    }

    // Side hat / crown overlay cleanly
    if (isSide) {
      if (meta.hairStyle === 'crown') {
        drawOutlinedBox(c, 7, hy - 3, 10, 4, '#FBBF24');
        p(c, 10, hy - 5, 3, 2, '#FBBF24');
        p(c, 8, hy - 2, 2, 2, '#10B981');
      } else if (meta.hairStyle === 'hat' || meta.hairStyle === 'sombrero') {
        const hatMain = meta.hairStyle === 'sombrero' ? '#312E81' : '#92400E';
        drawOutlinedBox(c, 4, hy - 1, 15, 2, hatMain);
        drawOutlinedBox(c, 7, hy - 4, 9, 3, hatMain);
        p(c, 7, hy - 2, 9, 1, '#F59E0B');
      } else if (meta.hairStyle === 'beret') {
        drawOutlinedBox(c, 7, hy - 3, 11, 4, '#6D28D9');
      } else if (meta.hairStyle === 'bowler') {
        drawOutlinedBox(c, 5, hy - 1, 13, 2, '#1E293B');
        drawOutlinedBox(c, 8, hy - 4, 8, 3, '#334155');
      }
    }
  };

  if (flip) {
    // Draw onto temporary 24x32 scratch canvas then flip horizontally
    const tmp = document.createElement('canvas');
    tmp.width = 24;
    tmp.height = 32;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = false;
    drawFrameLocal(tctx);
    ctx.save();
    ctx.translate(ox + 24, oy);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox, oy);
    drawFrameLocal(ctx);
    ctx.restore();
  }
}

export function createCharacterSpriteAtlas(cfg: PixelSpriteConfig): THREE.CanvasTexture {
  const key = [
    cfg.id,
    cfg.skinColor,
    cfg.torsoColor,
    cfg.accentColor,
    cfg.pantsColor,
    cfg.shoeColor,
    cfg.outfitStyle,
    cfg.isSkull ? '1' : '0',
  ].join('|');

  let canvas = canvasCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 96; // 4 cols * 24px
    canvas.height = 128; // 4 rows * 32px
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        drawCharacterFrame(ctx, col * 24, row * 32, row, col, cfg);
      }
    }
    canvasCache.set(key, canvas);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(0.25, 0.25);
  tex.offset.set(0, 0.75);
  tex.needsUpdate = true;
  return tex;
}

function drawPetFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number,
  col: number,
  petId: PetId
) {
  const flip = dir === 3;
  const drawLocal = (c: CanvasRenderingContext2D) => {
    const hop = col === 1 ? -1 : col === 2 ? -2 : 0;
    const flap = col % 2 === 0 ? 0 : -3;

    if (petId === 'xolo_pup' || petId === 'calavera_kitty') {
      const isCat = petId === 'calavera_kitty';
      const bodyCol = isCat ? '#FAF5EE' : '#57433A';
      const accent = isCat ? '#EC4899' : '#F59E0B';
      const y0 = 10 + hop;
      // Tail wag
      const tailY = col % 2 === 0 ? y0 + 2 : y0 + 4;
      if (dir !== 0) {
        drawOutlinedBox(c, 16, tailY, 4, 2, accent);
      }
      // Body & paws
      drawOutlinedBox(c, 7, y0 + 5, 10, 6, bodyCol);
      drawOutlinedBox(c, 7, y0 + 10, 3, 3, accent);
      drawOutlinedBox(c, 14, y0 + 10, 3, 3, accent);
      // Head
      drawOutlinedBox(c, 6, y0 - 1, 12, 8, bodyCol);
      // Ears
      drawOutlinedBox(c, 6, y0 - 4, 3, 3, accent);
      drawOutlinedBox(c, 15, y0 - 4, 3, 3, accent);
      // Collar
      p(c, 7, y0 + 6, 10, 2, accent);
      if (dir !== 1) {
        p(c, 8, y0 + 2, 2, 2, '#FFFDF9');
        p(c, 14, y0 + 2, 2, 2, '#FFFDF9');
        p(c, 8, y0 + 2, 1, 2, INK);
        p(c, 14, y0 + 2, 1, 2, INK);
        p(c, 11, y0 + 4, 2, 1, isCat ? '#FB7185' : '#090612');
      }
    } else if (petId === 'spirit_axolotl') {
      const y0 = 9 + (col % 2 === 0 ? 0 : -1);
      // Frilly gills
      drawOutlinedBox(c, 3, y0 + 1, 3, 5, '#F472B6');
      drawOutlinedBox(c, 18, y0 + 1, 3, 5, '#F472B6');
      // Body + tail
      drawOutlinedBox(c, 7, y0 + 6, 10, 6, '#67E8F9');
      drawOutlinedBox(c, 15, y0 + 8, 5, 3, '#22D3EE');
      // Head
      drawOutlinedBox(c, 6, y0, 12, 7, '#A5F3FC');
      if (dir !== 1) {
        p(c, 8, y0 + 2, 2, 2, INK);
        p(c, 14, y0 + 2, 2, 2, INK);
        p(c, 10, y0 + 4, 4, 1, '#F472B6');
      }
    } else {
      // Alebrije Owl / Dragon
      const isDragon = petId === 'alebrije_dragon';
      const bodyCol = isDragon ? '#7C3AED' : '#0EA5E9';
      const wingCol = isDragon ? '#F59E0B' : '#F43F5E';
      const y0 = 8 + (col % 2 === 0 ? 0 : -1);
      // Flapping pixel wings
      drawOutlinedBox(c, 2, y0 + 4 + flap, 5, 4, wingCol);
      drawOutlinedBox(c, 17, y0 + 4 + flap, 5, 4, wingCol);
      // Body & crest
      drawOutlinedBox(c, 7, y0 + 4, 10, 8, bodyCol);
      drawOutlinedBox(c, 7, y0 - 1, 10, 6, bodyCol);
      p(c, 10, y0 - 3, 4, 2, wingCol);
      if (dir !== 1) {
        p(c, 8, y0 + 1, 3, 2, '#FEF08A');
        p(c, 13, y0 + 1, 3, 2, '#FEF08A');
        p(c, 9, y0 + 1, 1, 2, INK);
        p(c, 14, y0 + 1, 1, 2, INK);
        p(c, 11, y0 + 3, 2, 2, '#FBBF24');
      }
    }
  };

  if (flip) {
    const tmp = document.createElement('canvas');
    tmp.width = 24;
    tmp.height = 24;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = false;
    drawLocal(tctx);
    ctx.save();
    ctx.translate(ox + 24, oy);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox, oy);
    drawLocal(ctx);
    ctx.restore();
  }
}

export function createPetSpriteAtlas(petId: PetId): THREE.CanvasTexture {
  let canvas = petCanvasCache.get(petId);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 96; // 4 cols * 24px
    canvas.height = 96; // 4 rows * 24px
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        drawPetFrame(ctx, col * 24, row * 24, row, col, petId);
      }
    }
    petCanvasCache.set(petId, canvas);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(0.25, 0.25);
  tex.offset.set(0, 0.75);
  tex.needsUpdate = true;
  return tex;
}

const bossCanvasCache = new Map<string, HTMLCanvasElement>();
const minionCanvasCache = new Map<string, HTMLCanvasElement>();
const propCanvasCache = new Map<string, HTMLCanvasElement>();

/**
 * Draws one 56x64 pixel-art frame for El Rey Calavera (Towering Horned Obsidian Skeleton King)
 * dir: 0=front, 1=back, 2=left, 3=right
 * col: 0=idle, 1=stride/charge, 2=roar/windup, 3=stunned/hurt, 4=grabbing_pose (left arm omitted for 3D grab arm)
 */
function drawBossFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number,
  col: number
) {
  const isSide = dir === 2 || dir === 3;
  const flip = dir === 3;
  const isBack = dir === 1;

  const BONE = '#F7EFE0';
  const BONE_D = '#CBD5E1';
  const OBS = '#3B334E';
  const OBS_HI = '#5B4F78';
  const CRIMSON = '#DC2626';
  const GOLD = '#F59E0B';
  const MAGMA = '#FF5511';
  const WHITE_HOT = '#FEF08A';

  const drawLocal = (c: CanvasRenderingContext2D) => {
    const isStep = col === 1;
    const isRoar = col === 2 || col === 4;
    const isStun = col === 3;
    const isGrab = col === 4;

    const hunchY = isStun ? 4 : isRoar ? -1 : isStep ? 1 : 0;
    const skullY = 12 + hunchY;
    const torsoY = 26 + hunchY;

    // 1. Heavy Obsidian Legs & Magma Claws (y = 43..61)
    if (isSide) {
      const lx = isStep ? 19 : 23;
      const rx = isStep ? 28 : 24;
      drawOutlinedBox(c, rx, 44, 7, 13, BONE_D);
      drawOutlinedBox(c, rx - 1, 56, 9, 5, OBS);
      drawOutlinedBox(c, lx, 44, 7, 13, BONE);
      drawOutlinedBox(c, lx, 49, 7, 6, OBS);
      drawOutlinedBox(c, lx - 1, 56, 9, 5, OBS);
      p(c, lx - 2, 59, 3, 2, MAGMA);
    } else {
      const lFootY = isStep ? 54 : 56;
      const rFootY = isStep ? 57 : 56;
      // Left leg
      drawOutlinedBox(c, 18, 43, 6, 13, BONE);
      drawOutlinedBox(c, 17, 48, 8, 5, OBS);
      p(c, 20, 49, 2, 3, MAGMA);
      drawOutlinedBox(c, 16, lFootY, 9, 5, OBS);
      p(c, 17, lFootY + 3, 2, 2, MAGMA);
      p(c, 21, lFootY + 3, 2, 2, MAGMA);
      // Right leg
      drawOutlinedBox(c, 32, 43, 6, 13, BONE);
      drawOutlinedBox(c, 31, 48, 8, 5, OBS);
      p(c, 34, 49, 2, 3, MAGMA);
      drawOutlinedBox(c, 31, rFootY, 9, 5, OBS);
      p(c, 33, rFootY + 3, 2, 2, MAGMA);
      p(c, 37, rFootY + 3, 2, 2, MAGMA);
    }

    // 2. Armored Pelvis, Crimson Tassets & Ribcage + Blazing Molten Heart Core
    if (isSide) {
      drawOutlinedBox(c, 20, torsoY + 13, 15, 6, OBS);
      drawOutlinedBox(c, 21, torsoY + 14, 5, 6, CRIMSON);
      drawOutlinedBox(c, 19, torsoY, 17, 14, BONE);
      p(c, 21, torsoY + 2, 12, 2, BONE_D);
      p(c, 21, torsoY + 6, 12, 2, BONE_D);
      p(c, 21, torsoY + 10, 12, 2, BONE_D);
      p(c, 20, torsoY + 4, 5, 6, isStun ? '#9A3412' : MAGMA);
      p(c, 21, torsoY + 5, 3, 4, WHITE_HOT);
      // Huge side pauldron
      drawOutlinedBox(c, 21, torsoY - 3, 13, 7, OBS);
      p(c, 22, torsoY - 2, 11, 2, CRIMSON);
      drawOutlinedBox(c, 25, torsoY - 8, 4, 5, MAGMA);
    } else {
      // Pelvis & War-Skirt Tassets
      drawOutlinedBox(c, 17, torsoY + 13, 22, 6, OBS);
      drawOutlinedBox(c, 17, torsoY + 17, 6, 6, OBS);
      drawOutlinedBox(c, 25, torsoY + 16, 6, 7, CRIMSON);
      drawOutlinedBox(c, 33, torsoY + 17, 6, 6, OBS);
      p(c, 26, torsoY + 14, 4, 3, MAGMA);

      // Ribcage torso
      drawOutlinedBox(c, 16, torsoY, 24, 14, isBack ? OBS : BONE);
      if (!isBack) {
        for (let r = 0; r < 3; r++) {
          p(c, 18, torsoY + 2 + r * 4, 20, 2, BONE_D);
        }
        p(c, 26, torsoY, 4, 13, BONE);
        // Glowing molten reactor heart in center of chest
        drawOutlinedBox(c, 24, torsoY + 4, 8, 7, isStun ? '#7C2D12' : MAGMA);
        p(c, 26, torsoY + 5, 4, 5, isStun ? '#EA580C' : WHITE_HOT);
      } else {
        // Spine ridges + scapulae on back view
        for (let s = 0; s < 5; s++) {
          drawOutlinedBox(c, 26, torsoY + s * 3, 4, 2, BONE_D);
        }
      }

      // Colossal Samurai-Aztec Spiked Pauldrons
      drawOutlinedBox(c, 8, torsoY - 3, 11, 8, OBS);
      p(c, 9, torsoY - 2, 9, 2, GOLD);
      p(c, 9, torsoY + 2, 9, 2, CRIMSON);
      drawOutlinedBox(c, 10, torsoY - 8, 3, 5, OBS_HI);
      drawOutlinedBox(c, 14, torsoY - 6, 3, 3, MAGMA);

      drawOutlinedBox(c, 37, torsoY - 3, 11, 8, OBS);
      p(c, 38, torsoY - 2, 9, 2, GOLD);
      p(c, 38, torsoY + 2, 9, 2, CRIMSON);
      drawOutlinedBox(c, 43, torsoY - 8, 3, 5, OBS_HI);
      drawOutlinedBox(c, 39, torsoY - 6, 3, 3, MAGMA);
    }

    // 3. Arms + Armored Clawed Gauntlet + Colossal Jagged Obsidian Magma Greatsword
    if (isSide) {
      const armY = isRoar ? torsoY - 8 : torsoY + 2;
      drawOutlinedBox(c, 14, armY, 10, 5, OBS);
      p(c, 10, armY + 1, 5, 4, BONE);
      // Colossal greatsword held forward/up
      if (isRoar) {
        drawOutlinedBox(c, 8, 4, 6, 26, OBS);
        p(c, 10, 6, 2, 22, MAGMA);
        p(c, 10, 8, 1, 16, WHITE_HOT);
      } else {
        drawOutlinedBox(c, 2, armY + 2, 22, 5, OBS);
        p(c, 3, armY + 4, 18, 2, MAGMA);
        p(c, 17, armY - 1, 3, 9, GOLD);
      }
    } else {
      const lArmY = isRoar ? torsoY - 8 : isStun ? torsoY + 5 : torsoY + 4;
      const rArmY = isRoar ? torsoY - 7 : isStun ? torsoY + 5 : torsoY + 4;
      // Left Arm (omit static painted arm in col 4 grab pose so articulated pixel grab arm connects seamlessly!)
      if (!isGrab) {
        drawOutlinedBox(c, 7, lArmY, 6, 13, BONE_D);
        drawOutlinedBox(c, 6, lArmY + 8, 8, 7, OBS);
        p(c, 7, lArmY + 13, 2, 3, BONE);
        p(c, 11, lArmY + 13, 2, 3, BONE);
      }

      // Right Arm + Colossal Obsidian Greatsword
      drawOutlinedBox(c, 43, rArmY, 6, 13, BONE_D);
      drawOutlinedBox(c, 42, rArmY + 8, 8, 7, OBS);
      if (isRoar) {
        // Raised colossal blade overhead/diagonal!
        drawOutlinedBox(c, 45, 2, 6, 28, OBS);
        p(c, 47, 4, 2, 24, MAGMA);
        p(c, 47, 6, 1, 16, WHITE_HOT);
        drawOutlinedBox(c, 42, rArmY - 1, 10, 3, GOLD);
      } else {
        // Heavy blade held grounded/swept beside right flank
        drawOutlinedBox(c, 46, rArmY + 10, 6, 26, OBS);
        p(c, 48, rArmY + 12, 2, 22, MAGMA);
        p(c, 48, rArmY + 14, 1, 16, WHITE_HOT);
        drawOutlinedBox(c, 43, rArmY + 9, 11, 3, GOLD);
      }
    }

    // 4. Monumental Skull Head, Jagged Fangs, Glowing Eyes & Obsidian Bull-Horn Crown
    if (isSide) {
      drawOutlinedBox(c, 19, skullY, 17, 13, BONE);
      if (!isStun) {
        p(c, 20, skullY + 5, 5, 4, INK);
        p(c, 21, skullY + 6, 3, 2, MAGMA);
        p(c, 21, skullY + 6, 1, 1, WHITE_HOT);
      }
      // Jaw
      drawOutlinedBox(c, 19, skullY + (isRoar ? 13 : 11), 13, 4, BONE_D);
      p(c, 20, skullY + 11, 9, 2, INK);
      // Obsidian Crown & sweeping Bull Horn
      drawOutlinedBox(c, 18, skullY - 4, 19, 4, OBS);
      drawOutlinedBox(c, 21, skullY - 11, 4, 7, OBS_HI);
      drawOutlinedBox(c, 17, skullY - 13, 4, 5, MAGMA);
    } else {
      // Main Skull Cranium
      drawOutlinedBox(c, 19, skullY, 18, 13, isBack ? OBS : BONE);
      if (!isBack) {
        // Deep brow + ink eye sockets + blazing molten pupils
        p(c, 20, skullY + 3, 6, 2, BONE_D);
        p(c, 30, skullY + 3, 6, 2, BONE_D);
        p(c, 21, skullY + 5, 5, 4, INK);
        p(c, 30, skullY + 5, 5, 4, INK);
        if (!isStun) {
          p(c, 22, skullY + 6, 3, 2, MAGMA);
          p(c, 31, skullY + 6, 3, 2, MAGMA);
          p(c, 23, skullY + 6, 1, 1, WHITE_HOT);
          p(c, 32, skullY + 6, 1, 1, WHITE_HOT);
        } else {
          // Stunned X/dim eyes
          p(c, 22, skullY + 6, 3, 1, '#FACC15');
          p(c, 31, skullY + 6, 3, 1, '#FACC15');
        }
        // Nose cavity
        p(c, 27, skullY + 9, 2, 2, INK);
        // Jaw (drops open on Roar!)
        const jawDrop = isRoar ? 3 : 0;
        p(c, 21, skullY + 11, 14, 2 + jawDrop, INK);
        // Upper & lower fangs
        for (let t = 0; t < 4; t++) {
          p(c, 22 + t * 3, skullY + 11, 2, 1, BONE);
          p(c, 22 + t * 3, skullY + 12 + jawDrop, 2, 1, BONE);
        }
        drawOutlinedBox(c, 21, skullY + 13 + jawDrop, 14, 3, BONE_D);
      }

      // Horned Obsidian King Crown + Giant Stepped Bull Horns
      drawOutlinedBox(c, 17, skullY - 4, 22, 4, OBS);
      p(c, 19, skullY - 3, 18, 1, GOLD);
      // 3 Crown Spikes
      drawOutlinedBox(c, 19, skullY - 8, 3, 4, MAGMA);
      drawOutlinedBox(c, 26, skullY - 10, 4, 6, MAGMA);
      drawOutlinedBox(c, 34, skullY - 8, 3, 4, MAGMA);
      // Giant Bull Horns flaring left & right
      drawOutlinedBox(c, 11, skullY - 5, 6, 4, OBS);
      drawOutlinedBox(c, 9, skullY - 10, 4, 6, OBS_HI);
      drawOutlinedBox(c, 9, skullY - 13, 3, 4, MAGMA);

      drawOutlinedBox(c, 39, skullY - 5, 6, 4, OBS);
      drawOutlinedBox(c, 43, skullY - 10, 4, 6, OBS_HI);
      drawOutlinedBox(c, 44, skullY - 13, 3, 4, MAGMA);
    }
  };

  if (flip) {
    const tmp = document.createElement('canvas');
    tmp.width = 56;
    tmp.height = 64;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = false;
    drawLocal(tctx);
    ctx.save();
    ctx.translate(ox + 56, oy);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox, oy);
    drawLocal(ctx);
    ctx.restore();
  }
}

export function createBossSpriteAtlas(): THREE.CanvasTexture {
  const key = 'el_rey_calavera_v2';
  let canvas = bossCanvasCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 280; // 5 cols * 56px
    canvas.height = 256; // 4 rows * 64px
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        drawBossFrame(ctx, col * 56, row * 64, row, col);
      }
    }
    bossCanvasCache.set(key, canvas);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(0.2, 0.25);
  tex.offset.set(0, 0.75);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws one 24x32 pixel-art frame for Skeleton Legion Minion (exact avatar resolution & ink outline!)
 */
function drawMinionFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number,
  col: number,
  role: 'rusher' | 'thrower' | 'brute'
) {
  const isSide = dir === 2 || dir === 3;
  const flip = dir === 3;
  const isBack = dir === 1;

  const BONE = '#F1F5F9';
  const BONE_D = '#CBD5E1';
  const ARMOR = '#3B334E';
  const ACCENT = role === 'thrower' ? '#A855F7' : role === 'brute' ? '#F59E0B' : '#FF3B30';

  const drawLocal = (c: CanvasRenderingContext2D) => {
    const bobY = col === 1 || col === 2 ? -1 : col === 3 ? -1 : 0;
    const isStepA = col === 1;
    const isStepB = col === 2;
    const isAttack = col === 3;

    // Legs (y = 24..30)
    if (isSide) {
      const lx = isStepA ? 7 : isStepB ? 11 : 9;
      const rx = isStepA ? 11 : isStepB ? 7 : 9;
      drawOutlinedBox(c, rx, 24, 4, 5, BONE_D);
      drawOutlinedBox(c, rx, 28, 5, 3, ARMOR);
      drawOutlinedBox(c, lx, 24, 4, 5, BONE);
      drawOutlinedBox(c, lx, 28, 5, 3, ARMOR);
    } else {
      const lLegY = isStepA ? 23 : 24;
      const rLegY = isStepB ? 23 : 24;
      drawOutlinedBox(c, 8, lLegY, 3, 5, BONE);
      drawOutlinedBox(c, 13, rLegY, 3, 5, BONE);
      drawOutlinedBox(c, 7, lLegY + 4, 4, 3, ARMOR);
      drawOutlinedBox(c, 13, rLegY + 4, 4, 3, ARMOR);
    }

    // Ribcage Torso (y = 15..24)
    const ty = 15 + bobY;
    if (isSide) {
      drawOutlinedBox(c, 8, ty, 8, 9, ARMOR);
      p(c, 9, ty + 2, 6, 5, BONE);
      p(c, 10, ty + 3, 3, 3, ACCENT);
      const armY = isAttack ? ty - 3 : ty + 1;
      drawOutlinedBox(c, 10, armY, 4, 6, BONE_D);
      if (role === 'thrower') {
        drawOutlinedBox(c, 6, armY + 3, 4, 4, ACCENT);
      } else {
        drawOutlinedBox(c, 4, armY + 4, 7, 2, ACCENT);
      }
    } else {
      drawOutlinedBox(c, 7, ty, 10, 9, isBack ? ARMOR : BONE);
      if (!isBack) {
        p(c, 8, ty + 2, 8, 1, BONE_D);
        p(c, 8, ty + 4, 8, 1, BONE_D);
        p(c, 8, ty + 6, 8, 1, BONE_D);
        p(c, 11, ty + 2, 2, 4, ACCENT);
      }
      // Pauldrons
      drawOutlinedBox(c, 5, ty - 1, 3, 3, ARMOR);
      drawOutlinedBox(c, 16, ty - 1, 3, 3, ARMOR);

      // Arms + weapon
      const lArmY = isStepA ? ty + 2 : isStepB ? ty : ty + 1;
      const rArmY = isAttack ? ty - 4 : isStepB ? ty + 2 : isStepA ? ty : ty + 1;
      drawOutlinedBox(c, 4, lArmY + 1, 3, 5, BONE_D);
      drawOutlinedBox(c, 17, rArmY + 1, 3, 5, BONE_D);
      if (role === 'thrower') {
        drawOutlinedBox(c, 17, rArmY - 1, 4, 4, ACCENT);
      } else {
        // glowing obsidian/role blade
        drawOutlinedBox(c, 18, isAttack ? rArmY - 5 : rArmY + 4, 2, 7, ACCENT);
      }
    }

    // Skull Head & Helm (y = 5..15)
    const hy = 5 + bobY;
    if (isSide) {
      drawOutlinedBox(c, 7, hy, 10, 9, BONE);
      drawOutlinedBox(c, 7, hy - 2, 10, 3, ARMOR);
      p(c, 9, hy - 3, 5, 2, ACCENT);
      p(c, 8, hy + 4, 3, 3, INK);
      p(c, 8, hy + 5, 2, 2, ACCENT);
      p(c, 7, hy + 8, 3, 1, INK);
    } else {
      drawOutlinedBox(c, 6, hy, 12, 9, isBack ? ARMOR : BONE);
      if (!isBack) {
        p(c, 8, hy + 3, 3, 3, INK);
        p(c, 13, hy + 3, 3, 3, INK);
        p(c, 9, hy + 4, 2, 2, ACCENT);
        p(c, 13, hy + 4, 2, 2, ACCENT);
        p(c, 9, hy + 7, 6, 2, INK);
        p(c, 10, hy + 7, 1, 1, BONE);
        p(c, 13, hy + 7, 1, 1, BONE);
      }
      // Warrior Helm + Crest (horned for brute!)
      drawOutlinedBox(c, 6, hy - 2, 12, 3, ARMOR);
      p(c, 11, hy - 4, 2, 3, ACCENT);
      if (role === 'brute') {
        drawOutlinedBox(c, 4, hy - 4, 2, 3, ACCENT);
        drawOutlinedBox(c, 18, hy - 4, 2, 3, ACCENT);
      }
    }
  };

  if (flip) {
    const tmp = document.createElement('canvas');
    tmp.width = 24;
    tmp.height = 32;
    const tctx = tmp.getContext('2d')!;
    tctx.imageSmoothingEnabled = false;
    drawLocal(tctx);
    ctx.save();
    ctx.translate(ox + 24, oy);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(ox, oy);
    drawLocal(ctx);
    ctx.restore();
  }
}

export function createSkeletonMinionAtlas(role: 'rusher' | 'thrower' | 'brute'): THREE.CanvasTexture {
  let canvas = minionCanvasCache.get(role);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        drawMinionFrame(ctx, col * 24, row * 32, row, col, role);
      }
    }
    minionCanvasCache.set(role, canvas);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(0.25, 0.25);
  tex.offset.set(0, 0.75);
  tex.needsUpdate = true;
  return tex;
}

export type PixelPropKind =
  | 'sword'
  | 'sword_blade_pixel'
  | 'sword_crossguard_pixel'
  | 'sword_grip_pixel'
  | 'sword_flame'
  | 'boss_arm_bone'
  | 'boss_gauntlet_palm'
  | 'boss_gauntlet_claw'
  | 'shield'
  | 'projectile_bone'
  | 'projectile_meteor'
  | 'projectile_parried'
  | 'orb_heal'
  | 'orb_fire'
  | 'brazier_flame'
  | 'stun_star'
  | 'bone_skull'
  | 'bone_rib'
  | 'bone_femur'
  | 'bone_ember'
  | 'flame_particle'
  | 'slash_arc'
  | 'shockwave_ring'
  | 'danger_ring'
  | 'speed_ring'
  | 'pixel_flare'
  | 'light_beam'
  | 'light_ray'
  | 'halo_ring'
  | 'crack_beam'
  | 'lava_pool';

function drawPixelCircleRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  outerCol: string,
  innerCol: string,
  outlineCol?: string
) {
  const size = ctx.canvas.width;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= rOuter && d >= rInner) {
        const edge = d > rOuter - 1.2 || d < rInner + 1.2;
        if (outlineCol && (d > rOuter - 0.85 || d < rInner + 0.85)) {
          ctx.fillStyle = outlineCol;
        } else {
          ctx.fillStyle = edge ? outerCol : innerCol;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export function createPixelPropTexture(kind: PixelPropKind): THREE.CanvasTexture {
  let canvas = propCanvasCache.get(kind);
  if (!canvas) {
    canvas = document.createElement('canvas');
    if (kind === 'sword') {
      canvas.width = 24;
      canvas.height = 48;
    } else if (kind === 'sword_blade_pixel') {
      canvas.width = 16;
      canvas.height = 32;
    } else if (kind === 'sword_crossguard_pixel') {
      canvas.width = 24;
      canvas.height = 12;
    } else if (kind === 'sword_grip_pixel') {
      canvas.width = 12;
      canvas.height = 16;
    } else if (kind === 'boss_arm_bone') {
      canvas.width = 16;
      canvas.height = 24;
    } else if (kind === 'boss_gauntlet_palm') {
      canvas.width = 24;
      canvas.height = 24;
    } else if (kind === 'boss_gauntlet_claw') {
      canvas.width = 12;
      canvas.height = 20;
    } else if (kind === 'sword_flame') {
      canvas.width = 32;
      canvas.height = 56;
    } else if (kind === 'shield') {
      canvas.width = 20;
      canvas.height = 24;
    } else if (kind === 'brazier_flame') {
      canvas.width = 20;
      canvas.height = 28;
    } else if (kind === 'stun_star') {
      canvas.width = 14;
      canvas.height = 14;
    } else if (kind === 'flame_particle') {
      canvas.width = 12;
      canvas.height = 12;
    } else if (kind === 'slash_arc' || kind === 'shockwave_ring' || kind === 'pixel_flare' || kind === 'halo_ring') {
      canvas.width = 48;
      canvas.height = 48;
    } else if (kind === 'danger_ring' || kind === 'lava_pool') {
      canvas.width = 40;
      canvas.height = 40;
    } else if (kind === 'speed_ring') {
      canvas.width = 32;
      canvas.height = 32;
    } else if (kind === 'light_beam') {
      canvas.width = 32;
      canvas.height = 96;
    } else if (kind === 'light_ray' || kind === 'crack_beam') {
      canvas.width = 24;
      canvas.height = 80;
    } else if (kind.startsWith('bone_')) {
      canvas.width = 16;
      canvas.height = 16;
    } else {
      canvas.width = 24;
      canvas.height = 24;
    }

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    if (kind === 'sword') {
      // Tip -> crisp broad pixel blade -> gold fuller -> sunstone crossguard -> crimson grip -> pommel
      p(ctx, 11, 1, 2, 2, INK);
      p(ctx, 10, 3, 4, 3, INK);
      p(ctx, 11, 3, 2, 3, '#FFFFFF');
      drawOutlinedBox(ctx, 9, 6, 6, 26, '#F1F5F9');
      p(ctx, 9, 6, 2, 25, '#FFFFFF');
      p(ctx, 13, 6, 2, 25, '#94A3B8');
      p(ctx, 11, 8, 2, 22, '#FBBF24'); // gold fuller
      p(ctx, 11, 9, 1, 18, '#FEF08A');
      // Sunstone Crossguard
      drawOutlinedBox(ctx, 4, 32, 16, 3, '#F59E0B');
      drawOutlinedBox(ctx, 3, 30, 3, 3, '#FBBF24');
      drawOutlinedBox(ctx, 18, 30, 3, 3, '#FBBF24');
      drawOutlinedBox(ctx, 10, 31, 4, 5, '#10B981'); // emerald gem
      p(ctx, 10, 31, 2, 2, '#6EE7B7');
      // Leather grip + pommel
      drawOutlinedBox(ctx, 10, 35, 4, 7, '#991B1B');
      p(ctx, 10, 37, 4, 1, '#FBBF24');
      p(ctx, 10, 40, 4, 1, '#FBBF24');
      drawOutlinedBox(ctx, 9, 42, 6, 4, '#F59E0B');
      p(ctx, 11, 43, 2, 2, '#10B981');
    } else if (kind === 'sword_blade_pixel') {
      p(ctx, 0, 0, 16, 32, '#E2E8F0');
      p(ctx, 0, 0, 2, 32, INK);
      p(ctx, 14, 0, 2, 32, INK);
      p(ctx, 2, 0, 3, 32, '#FFFFFF');
      p(ctx, 10, 0, 4, 32, '#94A3B8');
      p(ctx, 6, 2, 4, 28, '#F59E0B');
      p(ctx, 7, 3, 2, 26, '#FEF08A');
      for (let y = 4; y < 28; y += 6) {
        p(ctx, 3, y, 2, 2, '#FFFFFF');
      }
    } else if (kind === 'sword_crossguard_pixel') {
      drawOutlinedBox(ctx, 0, 0, 24, 12, '#F59E0B');
      p(ctx, 2, 2, 20, 3, '#FDE047');
      p(ctx, 2, 7, 20, 3, '#B45309');
      drawOutlinedBox(ctx, 9, 2, 6, 8, '#10B981');
      p(ctx, 10, 3, 3, 4, '#6EE7B7');
    } else if (kind === 'sword_grip_pixel') {
      drawOutlinedBox(ctx, 0, 0, 12, 16, '#991B1B');
      p(ctx, 2, 1, 3, 14, '#DC2626');
      p(ctx, 1, 4, 10, 2, '#F59E0B');
      p(ctx, 1, 10, 10, 2, '#F59E0B');
    } else if (kind === 'boss_arm_bone') {
      drawOutlinedBox(ctx, 0, 0, 16, 24, '#3B334E');
      p(ctx, 3, 2, 10, 20, '#F7EFE0');
      p(ctx, 10, 2, 3, 20, '#CBD5E1');
      drawOutlinedBox(ctx, 1, 8, 14, 7, '#3B334E');
      p(ctx, 2, 10, 12, 2, '#DC2626');
      p(ctx, 6, 12, 4, 3, '#FF5511');
    } else if (kind === 'boss_gauntlet_palm') {
      drawOutlinedBox(ctx, 0, 0, 24, 24, '#3B334E');
      p(ctx, 2, 2, 20, 3, '#5B4F78');
      p(ctx, 2, 19, 20, 3, '#1E1630');
      drawOutlinedBox(ctx, 5, 5, 14, 14, '#1E1630');
      p(ctx, 8, 8, 8, 8, '#FF5511');
      p(ctx, 10, 10, 4, 4, '#FEF08A');
      p(ctx, 3, 3, 2, 2, '#F59E0B');
      p(ctx, 19, 3, 2, 2, '#F59E0B');
      p(ctx, 3, 19, 2, 2, '#F59E0B');
      p(ctx, 19, 19, 2, 2, '#F59E0B');
    } else if (kind === 'boss_gauntlet_claw') {
      drawOutlinedBox(ctx, 0, 0, 12, 20, '#3B334E');
      p(ctx, 2, 2, 8, 9, '#F7EFE0');
      p(ctx, 7, 2, 3, 9, '#CBD5E1');
      p(ctx, 2, 11, 8, 3, '#DC2626');
      p(ctx, 3, 14, 6, 4, '#FF5511');
      p(ctx, 4, 17, 4, 2, '#FEF08A');
    } else if (kind === 'sword_flame') {
      // Stepped pixel flame sheath around blade
      p(ctx, 14, 1, 4, 5, '#F97316');
      p(ctx, 11, 5, 10, 8, '#EA580C');
      p(ctx, 8, 11, 16, 22, '#F97316');
      p(ctx, 6, 16, 3, 12, '#DC2626');
      p(ctx, 23, 14, 3, 14, '#DC2626');
      p(ctx, 10, 9, 12, 26, '#FACC15');
      p(ctx, 13, 12, 6, 22, '#FFFBEB');
      p(ctx, 11, 33, 10, 5, '#F59E0B');
    } else if (kind === 'shield') {
      drawOutlinedBox(ctx, 2, 2, 16, 20, '#3B334E');
      p(ctx, 3, 3, 14, 2, '#F59E0B');
      p(ctx, 3, 19, 14, 2, '#F59E0B');
      drawOutlinedBox(ctx, 7, 8, 6, 8, '#F59E0B');
      p(ctx, 9, 10, 2, 4, '#FEF08A');
    } else if (kind === 'projectile_bone') {
      drawOutlinedBox(ctx, 4, 4, 16, 16, '#7E22CE');
      drawOutlinedBox(ctx, 6, 6, 12, 12, '#A855F7');
      drawOutlinedBox(ctx, 8, 8, 8, 8, '#FAF5EE');
      p(ctx, 10, 10, 4, 4, '#FEF08A');
    } else if (kind === 'projectile_meteor') {
      drawOutlinedBox(ctx, 3, 3, 18, 18, '#DC2626');
      p(ctx, 5, 5, 14, 14, '#F97316');
      p(ctx, 7, 7, 10, 10, '#FACC15');
      p(ctx, 9, 9, 6, 6, '#FEF08A');
      p(ctx, 8, 10, 2, 2, INK);
      p(ctx, 14, 10, 2, 2, INK);
    } else if (kind === 'projectile_parried') {
      drawOutlinedBox(ctx, 2, 2, 20, 20, '#F59E0B');
      p(ctx, 4, 4, 16, 16, '#FEF08A');
      p(ctx, 8, 8, 8, 8, '#FFFFFF');
    } else if (kind === 'orb_heal' || kind === 'orb_fire') {
      const outer = kind === 'orb_heal' ? '#10B981' : '#F97316';
      const inner = kind === 'orb_heal' ? '#6EE7B7' : '#FACC15';
      drawOutlinedBox(ctx, 5, 5, 14, 14, outer);
      p(ctx, 7, 7, 10, 10, inner);
      p(ctx, 10, 9, 4, 4, '#FFFBEB');
    } else if (kind === 'brazier_flame') {
      p(ctx, 8, 2, 4, 5, '#F97316');
      p(ctx, 5, 7, 10, 8, '#EA580C');
      p(ctx, 3, 13, 14, 12, '#F97316');
      p(ctx, 6, 10, 8, 14, '#FACC15');
      p(ctx, 8, 15, 4, 9, '#FFFBEB');
    } else if (kind === 'stun_star') {
      drawOutlinedBox(ctx, 6, 2, 2, 10, '#FEF08A');
      drawOutlinedBox(ctx, 2, 6, 10, 2, '#FEF08A');
      p(ctx, 5, 5, 4, 4, '#FFFFFF');
    } else if (kind === 'bone_skull') {
      drawOutlinedBox(ctx, 3, 3, 10, 9, '#F7EFE0');
      p(ctx, 5, 6, 2, 2, INK);
      p(ctx, 9, 6, 2, 2, INK);
      drawOutlinedBox(ctx, 5, 12, 6, 2, '#CBD5E1');
    } else if (kind === 'bone_rib') {
      drawOutlinedBox(ctx, 2, 5, 12, 5, '#F7EFE0');
      p(ctx, 4, 6, 8, 2, '#CBD5E1');
    } else if (kind === 'bone_femur') {
      drawOutlinedBox(ctx, 3, 3, 3, 3, '#F7EFE0');
      drawOutlinedBox(ctx, 10, 3, 3, 3, '#F7EFE0');
      drawOutlinedBox(ctx, 5, 5, 6, 6, '#CBD5E1');
      drawOutlinedBox(ctx, 3, 10, 3, 3, '#F7EFE0');
      drawOutlinedBox(ctx, 10, 10, 3, 3, '#F7EFE0');
    } else if (kind === 'bone_ember') {
      drawOutlinedBox(ctx, 4, 4, 8, 8, '#FF5511');
      p(ctx, 6, 6, 4, 4, '#FEF08A');
    } else if (kind === 'flame_particle') {
      // Grayscale white-core pixel fireball so Three.js instanceColor tints it cleanly
      p(ctx, 5, 1, 2, 2, '#CCCCCC');
      p(ctx, 3, 3, 6, 2, '#E5E5E5');
      p(ctx, 2, 5, 8, 4, '#FFFFFF');
      p(ctx, 3, 9, 6, 2, '#DCDCDC');
      p(ctx, 4, 4, 4, 4, '#FFFFFF');
    } else if (kind === 'slash_arc') {
      // Crisp stepped pixel crescent arc facing forward (+Y/top half of 48x48 plane)
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 48; x++) {
          const dx = x + 0.5 - 24;
          const dy = y + 0.5 - 26;
          const d = Math.hypot(dx, dy);
          const ang = Math.atan2(dx, -dy);
          if (Math.abs(ang) <= 1.38 && d <= 22 && d >= 12) {
            const taper = Math.max(0, 1 - Math.abs(ang) / 1.45);
            if (d >= 19.5 - taper * 1.2) {
              p(ctx, x, y, 1, 1, '#FFFFFF');
            } else if (d >= 15.5) {
              p(ctx, x, y, 1, 1, '#FEF08A');
            } else if (d >= 12.8 + (1 - taper) * 2.5) {
              p(ctx, x, y, 1, 1, '#F97316');
            }
          }
        }
      }
      // Pixel slash sparks along edge
      p(ctx, 8, 12, 2, 2, '#FFFFFF');
      p(ctx, 38, 12, 2, 2, '#FFFFFF');
      p(ctx, 23, 3, 2, 2, '#FFFFFF');
    } else if (kind === 'shockwave_ring') {
      drawPixelCircleRing(ctx, 24, 24, 22, 16, '#F97316', '#FEF08A');
      drawPixelCircleRing(ctx, 24, 24, 20, 18, '#FFFFFF', '#FFFFFF');
    } else if (kind === 'danger_ring') {
      drawPixelCircleRing(ctx, 20, 20, 18, 14, '#DC2626', '#EF4444', '#090612');
      // Inner crosshair pixel ticks
      p(ctx, 19, 6, 2, 5, '#FEF08A');
      p(ctx, 19, 29, 2, 5, '#FEF08A');
      p(ctx, 6, 19, 5, 2, '#FEF08A');
      p(ctx, 29, 19, 5, 2, '#FEF08A');
      p(ctx, 18, 18, 4, 4, '#EF4444');
    } else if (kind === 'speed_ring') {
      drawPixelCircleRing(ctx, 16, 16, 14, 10, '#EF4444', '#FEF08A');
      // Gap notch for kinetic spin illusion
      ctx.clearRect(14, 0, 5, 6);
      ctx.clearRect(14, 26, 5, 6);
    } else if (kind === 'pixel_flare') {
      // Crisp 8-point stepped pixel starburst
      p(ctx, 22, 2, 4, 44, '#FEF08A');
      p(ctx, 2, 22, 44, 4, '#FEF08A');
      p(ctx, 23, 6, 2, 36, '#FFFFFF');
      p(ctx, 6, 23, 36, 2, '#FFFFFF');
      for (let i = -14; i <= 14; i++) {
        p(ctx, 24 + i, 24 + i, 2, 2, '#FACC15');
        p(ctx, 24 + i, 22 - i, 2, 2, '#FACC15');
      }
      p(ctx, 18, 18, 12, 12, '#FFFFFF');
      p(ctx, 20, 20, 8, 8, '#FFFBEB');
    } else if (kind === 'light_beam') {
      // Stepped vertical pixel light pillar (dithered pixel stripes — zero smooth gradients!)
      for (let y = 0; y < 96; y++) {
        // Outer amber pixel shaft
        for (let x = 2; x < 30; x += 2) {
          if ((x + y) % 4 === 0) p(ctx, x, y, 2, 1, '#FDE047');
        }
        // Mid warm shaft
        p(ctx, 7, y, 18, 1, y % 2 === 0 ? '#FEF08A' : '#FDE047');
        // Core blinding white-gold pixel column
        p(ctx, 12, y, 8, 1, '#FFFBEB');
        p(ctx, 14, y, 4, 1, '#FFFFFF');
        // Vertical pixel sparkle streaks
        if (y % 6 < 3) p(ctx, 9, y, 2, 1, '#FFFFFF');
        if ((y + 3) % 7 < 2) p(ctx, 21, y, 2, 1, '#FFFFFF');
      }
    } else if (kind === 'light_ray') {
      // Stepped diagonal pixel sunbeam tapering cleanly toward bottom
      for (let y = 0; y < 80; y++) {
        const halfW = Math.max(2, Math.round(3 + (1 - y / 80) * 7));
        const cx = 12;
        p(ctx, cx - halfW, y, halfW * 2, 1, y % 3 === 0 ? '#FDE047' : '#FEF08A');
        const coreW = Math.max(1, Math.floor(halfW * 0.5));
        p(ctx, cx - coreW, y, coreW * 2, 1, '#FFFBEB');
      }
    } else if (kind === 'halo_ring') {
      drawPixelCircleRing(ctx, 24, 24, 21, 17, '#FACC15', '#FFFBEB');
      p(ctx, 22, 1, 4, 4, '#FFFFFF');
      p(ctx, 22, 43, 4, 4, '#FFFFFF');
      p(ctx, 1, 22, 4, 4, '#FFFFFF');
      p(ctx, 43, 22, 4, 4, '#FFFFFF');
    } else if (kind === 'crack_beam') {
      // Jagged stepped pixel lightning/earthquake fissure beam
      let cx = 12;
      for (let y = 0; y < 80; y += 4) {
        if (y % 12 === 0) cx = 10 + ((y / 4) % 5);
        p(ctx, cx - 3, y, 6, 4, '#F59E0B');
        p(ctx, cx - 2, y, 4, 4, '#FEF08A');
        p(ctx, cx - 1, y, 2, 4, '#FFFFFF');
      }
    } else if (kind === 'lava_pool') {
      // Crisp 40x40 pixel-art volcanic magma puddle
      for (let y = 0; y < 40; y++) {
        for (let x = 0; x < 40; x++) {
          const d = Math.hypot(x + 0.5 - 20, y + 0.5 - 20);
          if (d <= 19) {
            if (d > 17) p(ctx, x, y, 1, 1, '#090612');
            else if (d > 13.5) p(ctx, x, y, 1, 1, '#DC2626');
            else if (d > 8.5) p(ctx, x, y, 1, 1, (x + y) % 5 === 0 ? '#FACC15' : '#EA580C');
            else p(ctx, x, y, 1, 1, (x * 3 + y) % 7 === 0 ? '#FFFBEB' : '#FACC15');
          }
        }
      }
    }

    propCanvasCache.set(kind, canvas);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

