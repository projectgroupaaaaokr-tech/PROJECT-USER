import * as THREE from 'three';

function applyPixelFilter(
  tex: THREE.CanvasTexture,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = repeatX === 1 && repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = repeatX === 1 && repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makePixelCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}

export function createPixelMaterial(
  colorHex: number,
  extraProps: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.78,
    metalness: 0.06,
    ...extraProps,
  });
}

// Photo 2 CryptoPunks-inspired crisp 24x24 pixel face texture with #090612 pixel ink borders & friendly calavera/human art
export function createRobloxFaceTexture(
  options: {
    isSkull?: boolean;
    skinColor: string;
    accentColor: string;
    isFemale?: boolean;
    skipFeatures?: boolean;
  },
  _maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(24, 24);
  const ink = '#090612';

  if (options.isSkull) {
    px(ctx, 0, 0, 24, 24, '#FAF5EE');
    px(ctx, 0, 0, 24, 1, '#FFFDF9');
    px(ctx, 0, 22, 24, 2, '#E6D9C7');
    // Subtle friendly calavera blush cheeks & marigold forehead diamond
    px(ctx, 2, 13, 3, 2, '#FDA4AF');
    px(ctx, 19, 13, 3, 2, '#FDA4AF');
    px(ctx, 11, 2, 2, 2, '#F59E0B');
    px(ctx, 10, 3, 4, 1, options.accentColor);
    px(ctx, 11, 3, 2, 1, '#FEF08A');

    if (!options.skipFeatures) {
      // Friendly bright calavera eyes with warm marigold corner petal accents
      px(ctx, 3, 8, 6, 4, options.accentColor);
      px(ctx, 15, 8, 6, 4, options.accentColor);
      px(ctx, 4, 8, 4, 4, '#FFFDF9');
      px(ctx, 16, 8, 4, 4, '#FFFDF9');
      px(ctx, 5, 9, 2, 3, ink);
      px(ctx, 17, 9, 2, 3, ink);
      px(ctx, 5, 9, 1, 1, '#FFFFFF');
      px(ctx, 17, 9, 1, 1, '#FFFFFF');

      // Small warm heart nose
      px(ctx, 11, 13, 2, 2, '#EA580C');

      // Warm upturned calavera smile (no jagged stitch fangs)
      px(ctx, 8, 18, 8, 1, ink);
      px(ctx, 7, 17, 1, 1, ink);
      px(ctx, 16, 17, 1, 1, ink);
    }
  } else {
    px(ctx, 0, 0, 24, 24, options.skinColor);
    px(ctx, 0, 0, 24, 1, 'rgba(255,255,255,0.22)');
    px(ctx, 0, 22, 24, 2, 'rgba(9,6,18,0.14)');
    // Warm friendly pixel blush cheeks
    px(ctx, 2, 13, 3, 1, options.isFemale ? '#FB7185' : 'rgba(251,113,133,0.45)');
    px(ctx, 19, 13, 3, 1, options.isFemale ? '#FB7185' : 'rgba(251,113,133,0.45)');

    if (!options.skipFeatures) {
      // Photo 2 friendly pixel eyes & brows
      px(ctx, 4, 7, 5, 1, ink);
      px(ctx, 15, 7, 5, 1, ink);
      px(ctx, 4, 9, 5, 3, '#FFFDF9');
      px(ctx, 15, 9, 5, 3, '#FFFDF9');
      px(ctx, 6, 9, 2, 3, ink);
      px(ctx, 16, 9, 2, 3, ink);
      px(ctx, 6, 9, 1, 1, '#FFFFFF');
      px(ctx, 16, 9, 1, 1, '#FFFFFF');
      px(ctx, 11, 13, 2, 1, 'rgba(9,6,18,0.45)');
      px(ctx, 8, 17, 8, 1, ink);
      px(ctx, 7, 16, 1, 1, ink);
      px(ctx, 16, 16, 1, 1, ink);
    }
  }

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Crisp pixel-art jacket/vest/lab/poncho/hoodie outfits with #090612 seams
export function createTorsoTexture(
  torsoColor: string,
  accentColor: string,
  outfitStyle: 'charro' | 'jacket' | 'coat' | 'lab' | 'tunic' | 'poncho' | 'hoodie',
  _maxAnisotropy: number,
  _id?: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  const ink = '#090612';

  px(ctx, 0, 0, 32, 32, torsoColor);
  px(ctx, 0, 0, 32, 1, ink);
  px(ctx, 0, 31, 32, 1, ink);
  px(ctx, 0, 0, 1, 32, ink);
  px(ctx, 31, 0, 1, 32, ink);

  if (outfitStyle === 'charro') {
    px(ctx, 9, 2, 14, 24, '#0F0A1A');
    for (let ry = 6; ry <= 18; ry += 4) {
      px(ctx, 10, ry, 5, 2, '#F7EFE0');
      px(ctx, 17, ry, 5, 2, '#F7EFE0');
      px(ctx, 15, ry, 2, 2, '#D4C3AD');
    }
    for (let s = 0; s < 14; s++) {
      const lx = Math.floor(4 + s * 0.4);
      px(ctx, lx, 2 + s, 3, 2, '#F59E0B');
      px(ctx, 29 - lx, 2 + s, 3, 2, '#F59E0B');
    }
    px(ctx, 1, 25, 30, 4, accentColor);
    px(ctx, 1, 25, 30, 1, ink);
    px(ctx, 1, 29, 30, 1, ink);
    px(ctx, 13, 25, 6, 4, '#F59E0B');
    px(ctx, 14, 26, 4, 2, '#FFFBEB');
  } else if (outfitStyle === 'lab') {
    px(ctx, 1, 1, 30, 30, '#F8FAFC');
    px(ctx, 11, 2, 10, 29, torsoColor);
    px(ctx, 10, 2, 1, 29, ink);
    px(ctx, 21, 2, 1, 29, ink);
    px(ctx, 14, 4, 4, 22, accentColor);
    // Flask pocket badge (Photo 1 potion vibe!)
    px(ctx, 23, 10, 6, 7, ink);
    px(ctx, 24, 11, 4, 5, '#E2E8F0');
    px(ctx, 24, 14, 4, 2, '#22C55E');
    px(ctx, 4, 12, 5, 2, '#F59E0B');
  } else if (outfitStyle === 'poncho') {
    const bands = [torsoColor, accentColor, '#FBBF24', '#F43F5E', '#14B8A6', '#FFFDF9'];
    bands.forEach((col, i) => {
      px(ctx, 1, 2 + i * 5, 30, 4, col);
      px(ctx, 1, 6 + i * 5, 30, 1, ink);
    });
    for (let x = 2; x < 30; x += 4) {
      px(ctx, x, 13, 2, 2, '#FFFDF9');
      px(ctx, x + 2, 15, 2, 2, ink);
    }
  } else if (outfitStyle === 'coat' || outfitStyle === 'jacket') {
    px(ctx, 1, 1, 30, 30, '#FFFDF8');
    px(ctx, 2, 2, 10, 26, torsoColor);
    px(ctx, 20, 2, 10, 26, torsoColor);
    px(ctx, 12, 2, 1, 26, ink);
    px(ctx, 19, 2, 1, 26, ink);
    px(ctx, 13, 3, 6, 3, accentColor);
    px(ctx, 15, 4, 2, 1, '#FBBF24');
    px(ctx, 15, 11, 2, 2, ink);
    px(ctx, 15, 17, 2, 2, ink);
    px(ctx, 15, 23, 2, 2, ink);
  } else {
    px(ctx, 15, 2, 2, 28, ink);
    px(ctx, 15, 3, 2, 25, '#FBBF24');
    px(ctx, 4, 22, 24, 7, ink);
    px(ctx, 5, 23, 22, 5, accentColor);
    px(ctx, 22, 8, 5, 5, ink);
    px(ctx, 23, 9, 3, 3, '#38BDF8');
  }

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 64x64 Crisp pixel cobblestone tiles with stepped #090612 mortar & amethyst/gold flecks
export function createCobblestoneTextures(_maxAnisotropy: number) {
  const [colorC, cCtx] = makePixelCanvas(64, 64);
  const [roughC, rCtx] = makePixelCanvas(64, 64);

  px(cCtx, 0, 0, 64, 64, '#130D21');
  px(rCtx, 0, 0, 64, 64, '#D8D8D8');

  const stoneColors = ['#4B3B6B', '#58467A', '#433461', '#634E88', '#3B2D56'];
  const rowH = 16;
  const colW = 16;

  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 8;
    for (let col = -1; col < 5; col++) {
      const sx = col * colW + offset;
      const sy = row * rowH;
      const fill = stoneColors[(row * 5 + col + 8) % stoneColors.length];
      px(cCtx, sx + 1, sy + 1, colW - 2, rowH - 2, fill);
      px(cCtx, sx + 1, sy + 1, colW - 2, 2, '#7B66A4');
      px(cCtx, sx + 1, sy + rowH - 3, colW - 2, 2, '#2B1F43');
      if ((row + col) % 3 === 0) {
        px(cCtx, sx + 4, sy + 5, 2, 2, '#8F7AB8');
      }

      px(rCtx, sx + 1, sy + 1, colW - 2, rowH - 2, '#9A9A9A');
    }
  }

  const map = applyPixelFilter(new THREE.CanvasTexture(colorC), 8, 8, true);
  const roughnessMap = applyPixelFilter(new THREE.CanvasTexture(roughC), 8, 8, false);
  return { map, bumpMap: roughnessMap, roughnessMap };
}

// 64x64 Pixel Solar Zócalo Medallion (stepped Aztec pixel sunstone rings)
export function createPlazaTileTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(64, 64);
  const cx = 31.5;
  const cy = 31.5;

  px(ctx, 0, 0, 64, 64, '#24183B');

  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      if (r < 30.5) {
        let col = '#3F2D63';
        if (r > 28) col = '#090612';
        else if (r > 25) col = '#F59E0B';
        else if (r > 24) col = '#090612';
        else if (r > 19) col = Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 === 0 ? '#6D4BA3' : '#50387A';
        else if (r > 17) col = '#22D3EE';
        else if (r > 16) col = '#090612';
        else if (r > 10) col = Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 === 0 ? '#D97706' : '#B45309';
        else if (r > 8.5) col = '#090612';
        else if (r > 4.5) col = '#FBBF24';
        else col = '#FEF08A';
        px(ctx, x, y, 1, 1, col);
      }
    }
  }

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Pixel Terracotta Clay Roof Tiles
export function createClayRoofTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [colorC, cCtx] = makePixelCanvas(32, 32);

  px(cCtx, 0, 0, 32, 32, '#9A3412');
  for (let row = 0; row < 4; row++) {
    const sy = row * 8;
    const shift = (row % 2) * 4;
    px(cCtx, 0, sy + 7, 32, 1, '#090612');
    for (let x = -4; x < 32; x += 8) {
      const tx = x + shift;
      px(cCtx, tx, sy, 7, 7, row % 2 === 0 ? '#EA580C' : '#C2410C');
      px(cCtx, tx + 1, sy + 1, 5, 2, '#FB923C');
      px(cCtx, tx + 6, sy, 1, 7, '#7C2D12');
    }
  }

  return applyPixelFilter(new THREE.CanvasTexture(colorC), 3, 2, true);
}

// 64x32 Crisp Pixel Earth Globe Texture (oceans, continents, Mexico highlight + pixel clouds)
export function createEarthGlobeTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(64, 32);
  px(ctx, 0, 0, 64, 32, '#0E7490');
  // Subtle ocean wave stripes
  for (let y = 0; y < 32; y += 4) {
    px(ctx, 0, y, 64, 1, '#155E75');
  }
  // North America + Mexico + South America pixel silhouettes
  px(ctx, 10, 5, 10, 7, '#22C55E');
  px(ctx, 13, 12, 4, 4, '#F59E0B'); // Mexico spotlight gold!
  px(ctx, 17, 16, 7, 10, '#16A34A');
  // Europe & Africa
  px(ctx, 32, 6, 8, 5, '#4ADE80');
  px(ctx, 33, 12, 9, 12, '#22C55E');
  // Asia & Australia
  px(ctx, 41, 5, 16, 10, '#16A34A');
  px(ctx, 48, 20, 7, 5, '#4ADE80');
  // Pixel polar ice & clouds
  px(ctx, 0, 0, 64, 2, '#F8FAFC');
  px(ctx, 0, 30, 64, 2, '#F8FAFC');
  px(ctx, 6, 8, 5, 2, '#FFFFFF');
  px(ctx, 26, 18, 6, 2, '#FFFFFF');
  px(ctx, 46, 10, 5, 2, '#FFFFFF');

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Pixel Fountain Water Tile
export function createFountainWaterTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#0891B2');
  for (let y = 0; y < 32; y += 4) {
    const xOff = (y % 8 === 0 ? 2 : 6);
    px(ctx, xOff, y + 1, 6, 2, '#22D3EE');
    px(ctx, (xOff + 14) % 28, y + 2, 5, 1, '#A5F3FC');
  }
  px(ctx, 12, 12, 8, 8, '#06B6D4');
  px(ctx, 14, 14, 4, 4, '#CFFAFE');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 2, 2, true);
}

// 64x64 Stepped Pixel Basalt Canyon Rock
export function createCanyonRockTextures(_maxAnisotropy: number) {
  const [colorC, cCtx] = makePixelCanvas(64, 64);
  const [roughC, rCtx] = makePixelCanvas(64, 64);

  px(cCtx, 0, 0, 64, 64, '#362147');
  px(rCtx, 0, 0, 64, 64, '#C8C8C8');

  const strata = ['#462B5C', '#2D1A3D', '#52346B', '#3E2652'];
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 16) {
      const shift = ((y / 8) % 2) * 8;
      const sx = (x + shift) % 64;
      const col = strata[((x + y) / 8) % strata.length];
      px(cCtx, sx, y, 14, 7, col);
      px(cCtx, sx, y, 14, 1, '#684587');
      px(cCtx, sx, y + 7, 15, 1, '#190E24');
      px(rCtx, sx, y, 14, 7, '#EEEEEE');
    }
  }

  const map = applyPixelFilter(new THREE.CanvasTexture(colorC), 6, 6, true);
  const roughnessMap = applyPixelFilter(new THREE.CanvasTexture(roughC), 6, 6, false);
  return { map, roughnessMap };
}

// 32x32 Pixel Stucco Wall with crisp pixel diamond trim
export function createStuccoWallTexture(
  baseColor: string,
  accentHex: string,
  _maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  const ink = '#090612';

  px(ctx, 0, 0, 32, 32, baseColor);
  for (let y = 2; y < 30; y += 4) {
    for (let x = 2; x < 30; x += 6) {
      if ((x + y) % 8 === 0) {
        px(ctx, x, y, 2, 1, 'rgba(255,255,255,0.12)');
      } else {
        px(ctx, x + 1, y + 1, 1, 1, 'rgba(9,6,18,0.14)');
      }
    }
  }
  px(ctx, 0, 2, 32, 5, '#FFF7ED');
  px(ctx, 0, 2, 32, 1, ink);
  px(ctx, 0, 7, 32, 1, ink);
  for (let x = 1; x < 31; x += 4) {
    px(ctx, x, 3, 2, 3, accentHex);
  }
  px(ctx, 0, 27, 32, 5, '#2A1D3D');
  px(ctx, 0, 26, 32, 1, ink);

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 2, 1, true);
}

// 32x24 Pixel Papel Picado Flag with stepped diamond / calavera cutouts
export function createPapelPicadoTexture(
  bgHex: string,
  motifOrAnisotropy = 0,
  _maxAnisotropy?: number
): THREE.CanvasTexture {
  const motifIndex = Math.round(motifOrAnisotropy) || Math.round(bgHex.charCodeAt(1) ?? 0);
  const [canvas, ctx] = makePixelCanvas(32, 24);
  px(ctx, 0, 0, 32, 24, bgHex);
  px(ctx, 0, 0, 32, 1, '#090612');
  px(ctx, 0, 0, 1, 21, '#090612');
  px(ctx, 31, 0, 1, 21, '#090612');

  ctx.clearRect(0, 22, 32, 2);
  for (let x = 0; x < 32; x += 4) {
    ctx.clearRect(x + 1, 21, 2, 2);
    px(ctx, x, 21, 1, 1, '#090612');
    px(ctx, x + 3, 21, 1, 1, '#090612');
  }

  if (motifIndex % 3 === 0) {
    ctx.clearRect(14, 6, 4, 8);
    ctx.clearRect(12, 8, 8, 4);
    px(ctx, 15, 9, 2, 2, '#FEF08A');
  } else if (motifIndex % 3 === 1) {
    ctx.clearRect(12, 5, 8, 7);
    px(ctx, 13, 7, 2, 2, bgHex);
    px(ctx, 17, 7, 2, 2, bgHex);
    ctx.clearRect(13, 13, 6, 3);
  } else {
    ctx.clearRect(14, 5, 4, 10);
    ctx.clearRect(10, 8, 12, 4);
  }
  ctx.clearRect(4, 5, 3, 3);
  ctx.clearRect(25, 5, 3, 3);
  ctx.clearRect(4, 14, 3, 3);
  ctx.clearRect(25, 14, 3, 3);

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Pixel Cempasúchil Marigold & Rose Petal Carpet
export function createPetalCarpetTexture(
  accentOrAniso: string | number = '#F59E0B',
  _maxAnisotropy?: number
): THREE.CanvasTexture {
  const accentHex = typeof accentOrAniso === 'string' ? accentOrAniso : '#F59E0B';
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#1A0E2E');
  px(ctx, 2, 0, 2, 32, accentHex);
  px(ctx, 28, 0, 2, 32, accentHex);
  px(ctx, 4, 0, 1, 32, '#090612');
  px(ctx, 27, 0, 1, 32, '#090612');

  const petalCols = ['#FB923C', '#FACC15', '#EC4899', '#F97316', accentHex];
  for (let y = 0; y < 32; y += 2) {
    for (let x = 6; x < 26; x += 2) {
      const col = petalCols[(x * 3 + y * 5) % petalCols.length];
      px(ctx, x, y, 2, 2, col);
    }
  }
  for (let y = 2; y < 30; y += 8) {
    px(ctx, 15, y, 2, 4, '#FFFBEB');
    px(ctx, 14, y + 1, 4, 2, '#F43F5E');
  }

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 6, true);
}

// 32x32 Crisp Pixel Serape Textile
export function createSerapeTexture(
  primaryOrAniso: string | number = '#9F1239',
  accentHex = '#14B8A6',
  _maxAnisotropy?: number
): THREE.CanvasTexture {
  const primaryHex = typeof primaryOrAniso === 'string' ? primaryOrAniso : '#9F1239';
  const [canvas, ctx] = makePixelCanvas(32, 32);
  const stripes = [primaryHex, '#FBBF24', accentHex, '#F43F5E', '#14B8A6', '#FFFBEB'];
  for (let y = 0; y < 32; y += 4) {
    px(ctx, 0, y, 32, 3, stripes[(y / 4) % stripes.length]);
    px(ctx, 0, y + 3, 32, 1, '#090612');
  }
  for (let x = 0; x < 32; x += 4) {
    px(ctx, x, 12, 2, 4, '#090612');
    px(ctx, x + 2, 14, 2, 2, '#FEF08A');
  }
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 2, 2, true);
}

// Crisp pixel-bordered building wooden signboard
export function createSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  _maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(256, 72);

  px(ctx, 0, 0, 256, 72, '#090612');
  px(ctx, 3, 3, 250, 66, accentHex);
  px(ctx, 6, 6, 244, 60, '#160C26');
  px(ctx, 9, 9, 238, 54, '#24143D');

  const rivets: Array<[number, number]> = [[12, 12], [240, 12], [12, 56], [240, 56]];
  rivets.forEach(([rx, ry]) => {
    px(ctx, rx, ry, 4, 4, '#FBBF24');
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFDF9';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText(title.toUpperCase(), 128, 34);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(subtitle, 128, 54);

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Pixel Weathered Bone with stepped shadow cracks & #090612 ink seams
export function createWeatheredBoneTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#F7EFE0');
  px(ctx, 0, 0, 32, 3, '#FFFDF7');
  px(ctx, 0, 26, 32, 6, '#D4C3AD');
  px(ctx, 6, 6, 2, 8, '#090612');
  px(ctx, 8, 12, 4, 2, '#090612');
  px(ctx, 20, 14, 2, 9, '#090612');
  px(ctx, 18, 21, 3, 2, '#090612');
  px(ctx, 12, 4, 3, 2, '#E6D6BE');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x32 Pixel Runic Obsidian with crisp basalt seams & glowing magma pixel runes
export function createRunicObsidianTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#1D172B');
  px(ctx, 0, 0, 32, 1, '#090612');
  px(ctx, 0, 15, 32, 2, '#090612');
  px(ctx, 15, 0, 2, 32, '#090612');
  px(ctx, 2, 2, 11, 11, '#2D2442');
  px(ctx, 18, 18, 12, 12, '#2D2442');
  px(ctx, 5, 5, 5, 1, '#F97316');
  px(ctx, 7, 5, 1, 5, '#FEF08A');
  px(ctx, 21, 21, 6, 1, '#F97316');
  px(ctx, 21, 21, 1, 5, '#FEF08A');
  px(ctx, 26, 21, 1, 5, '#F97316');
  px(ctx, 20, 6, 4, 4, '#3F325C');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 64x64 Warm Oak Pixel Classroom Hardwood Planks with #090612 seams
export function createClassroomFloorTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#C68B59');
  const tones = ['#D69E6E', '#C68B59', '#B97A4B', '#CE9362'];
  for (let row = 0; row < 4; row++) {
    const y = row * 16;
    const shift = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      const x = col * 32 + shift;
      const fill = tones[(row * 3 + col + 6) % tones.length];
      px(ctx, x + 1, y + 1, 30, 14, fill);
      px(ctx, x + 1, y + 1, 30, 2, '#E5B486');
      px(ctx, x + 1, y + 13, 30, 2, '#9A6034');
      px(ctx, x + 6, y + 5, 4, 1, '#A4693B');
      px(ctx, x + 18, y + 9, 5, 1, '#A4693B');
    }
    px(ctx, 0, y + 15, 64, 1, '#543318');
  }
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 10, 9, true);
}

// 32x32 Checkered Indigo & Cream Pixel Wing Hallway Tile
export function createHallwayTileTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#2B1F42');
  px(ctx, 1, 1, 14, 14, '#EEDEC9');
  px(ctx, 17, 17, 14, 14, '#EEDEC9');
  px(ctx, 17, 1, 14, 14, '#4B3A6E');
  px(ctx, 1, 17, 14, 14, '#4B3A6E');
  px(ctx, 2, 2, 12, 2, '#FFF7ED');
  px(ctx, 18, 18, 12, 2, '#FFF7ED');
  px(ctx, 18, 2, 12, 2, '#624E8D');
  px(ctx, 2, 18, 12, 2, '#624E8D');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 8, 8, true);
}

// 32x32 Pixel Classroom Wall (warm cream plaster + wood wainscoting bottom)
export function createClassroomWallTexture(
  upperHex = '#F5E8D3',
  trimHex = '#B45309'
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, upperHex);
  px(ctx, 0, 0, 32, 2, '#FFF9EE');
  // Wainscoting lower timber paneling
  px(ctx, 0, 19, 32, 13, '#8B5A2B');
  px(ctx, 0, 18, 32, 2, trimHex);
  px(ctx, 0, 17, 32, 1, '#090612');
  for (let x = 2; x < 32; x += 6) {
    px(ctx, x, 21, 4, 9, '#A06936');
    px(ctx, x + 4, 21, 1, 9, '#5C3818');
  }
  px(ctx, 0, 31, 32, 1, '#090612');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 4, 1, true);
}

// 192x72 Crisp Pixel Green Classroom Chalkboard
export function createChalkboardTexture(periodLabel = 'A DAY IN THE CLASSROOM'): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(192, 72);
  // Dark wood frame
  px(ctx, 0, 0, 192, 72, '#090612');
  px(ctx, 2, 2, 188, 68, '#92400E');
  px(ctx, 4, 4, 184, 64, '#B45309');
  // Slate green board
  px(ctx, 6, 6, 180, 58, '#14532D');
  px(ctx, 7, 7, 178, 56, '#166534');
  // Chalk dust smudges
  px(ctx, 20, 48, 28, 3, 'rgba(255,255,255,0.08)');
  px(ctx, 130, 20, 32, 3, 'rgba(255,255,255,0.08)');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('DIA DE LOS MUERTOS · HOMEROOM 101', 96, 18);

  ctx.fillStyle = '#ECFDF5';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillText(periodLabel.toUpperCase(), 96, 30);

  ctx.fillStyle = '#86EFAC';
  ctx.font = 'bold 8px "Courier New", monospace';
  ctx.fillText('MATH: y = 0.75x   |   NOV 1-2   |   REMEMBRANCE', 96, 44);

  // Cute pixel marigold & chalk sticks on ledge
  px(ctx, 16, 51, 5, 5, '#F59E0B');
  px(ctx, 17, 52, 3, 3, '#FEF08A');
  px(ctx, 168, 51, 5, 5, '#EC4899');
  px(ctx, 169, 52, 3, 3, '#FDE047');
  // Chalk tray
  px(ctx, 4, 64, 184, 4, '#78350F');
  px(ctx, 30, 62, 10, 2, '#FFFFFF');
  px(ctx, 44, 62, 8, 2, '#FDE047');

  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 32x40 Paned School Window whose sky pane updates with time of day
export function createClassroomWindowTexture(
  skyTopHex = '#38BDF8',
  skyBottomHex = '#BAE6FD',
  showStars = false
): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(32, 40);
  px(ctx, 0, 0, 32, 40, '#090612');
  px(ctx, 2, 2, 28, 36, '#78350F');
  // Sky gradient panes
  px(ctx, 4, 4, 24, 16, skyTopHex);
  px(ctx, 4, 20, 24, 16, skyBottomHex);
  if (showStars) {
    px(ctx, 7, 7, 2, 2, '#FEF08A');
    px(ctx, 21, 9, 2, 2, '#FFFDF9');
    px(ctx, 10, 24, 2, 2, '#FEF08A');
  } else {
    // Pixel sun / cloud
    px(ctx, 19, 7, 5, 5, '#FEF08A');
    px(ctx, 6, 13, 8, 3, '#FFFFFF');
  }
  // Wooden window mullions & sill
  px(ctx, 15, 3, 2, 34, '#78350F');
  px(ctx, 3, 19, 26, 2, '#78350F');
  px(ctx, 1, 36, 30, 3, '#92400E');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 24x24 Pixel Bookshelf Front Texture
export function createBookshelfTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(24, 24);
  px(ctx, 0, 0, 24, 24, '#5C3818');
  px(ctx, 0, 0, 24, 1, '#090612');
  px(ctx, 0, 23, 24, 1, '#090612');
  const bookCols = ['#EF4444', '#3B82F6', '#F59E0B', '#10B981', '#EC4899', '#8B5CF6'];
  [2, 9, 16].forEach((sy, rIdx) => {
    px(ctx, 2, sy, 20, 5, '#1E112A');
    for (let bx = 2; bx < 21; bx += 3) {
      const col = bookCols[(bx + rIdx) % bookCols.length];
      px(ctx, bx, sy + (bx % 2), 2, 5 - (bx % 2), col);
    }
    px(ctx, 1, sy + 5, 22, 2, '#92400E');
  });
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

// 64x36 Pixel Classroom World Map Board
export function createWorldMapBoardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makePixelCanvas(64, 36);
  px(ctx, 0, 0, 64, 36, '#090612');
  px(ctx, 2, 2, 60, 32, '#92400E');
  px(ctx, 4, 4, 56, 28, '#0E7490');
  // Continents
  px(ctx, 8, 7, 10, 7, '#22C55E');
  px(ctx, 11, 14, 4, 4, '#F59E0B'); // Mexico spotlight
  px(ctx, 15, 18, 6, 9, '#16A34A');
  px(ctx, 29, 8, 8, 5, '#4ADE80');
  px(ctx, 30, 14, 8, 11, '#22C55E');
  px(ctx, 39, 7, 14, 10, '#16A34A');
  px(ctx, 46, 21, 6, 5, '#4ADE80');
  return applyPixelFilter(new THREE.CanvasTexture(canvas), 1, 1, true);
}

