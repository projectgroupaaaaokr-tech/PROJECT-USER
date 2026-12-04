import * as THREE from 'three';
import { createPixelPropTexture } from './pixelSprites';

const SANCTUARY_BASE_Z = -1340;
const INK = '#090612';

function makePixelCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function createMateoSpriteTexture(
  mode: 'musician' | 'grief' | 'crowned_rey' | 'villager_a' | 'villager_b' | 'villager_c'
): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 42, (ctx) => {
    if (mode === 'crowned_rey') {
      // Dark tattered obsidian-crimson mantle + skull visage + glowing red eyes
      px(ctx, 6, 17, 20, 20, INK);
      px(ctx, 7, 18, 18, 18, '#1B0B24');
      px(ctx, 9, 19, 14, 15, '#3B1248');
      px(ctx, 11, 22, 10, 2, '#F97316');
      px(ctx, 12, 26, 8, 2, '#F59E0B');
      px(ctx, 13, 30, 6, 2, '#FDE047');
      // Skull
      px(ctx, 9, 5, 14, 12, INK);
      px(ctx, 10, 6, 12, 10, '#EDE7DD');
      px(ctx, 12, 15, 8, 3, '#CFC5B8');
      px(ctx, 12, 9, 3, 3, '#EF4444');
      px(ctx, 17, 9, 3, 3, '#EF4444');
      px(ctx, 13, 10, 1, 1, '#FEF08A');
      px(ctx, 18, 10, 1, 1, '#FEF08A');
      return;
    }

    if (mode === 'villager_a' || mode === 'villager_b' || mode === 'villager_c') {
      const shirt =
        mode === 'villager_a' ? '#0D9488' : mode === 'villager_b' ? '#BE123C' : '#D97706';
      const hair = mode === 'villager_a' ? '#1E1B4B' : mode === 'villager_b' ? '#3B1D1A' : '#292524';
      const skin = mode === 'villager_b' ? '#F3CCB0' : '#E2B292';
      // Legs
      px(ctx, 11, 31, 4, 9, '#1E1B4B');
      px(ctx, 17, 31, 4, 9, '#1E1B4B');
      // Torso
      px(ctx, 9, 19, 14, 13, INK);
      px(ctx, 10, 20, 12, 11, shirt);
      px(ctx, 13, 21, 6, 8, '#FDE047');
      // Arms
      px(ctx, 6, 20, 3, 9, shirt);
      px(ctx, 23, 20, 3, 9, shirt);
      // Head
      px(ctx, 10, 8, 12, 11, INK);
      px(ctx, 11, 9, 10, 9, skin);
      px(ctx, 10, 6, 12, 4, hair);
      px(ctx, 13, 12, 2, 2, INK);
      px(ctx, 17, 12, 2, 2, INK);
      px(ctx, 14, 15, 4, 1, '#9F1239');
      return;
    }

    // Mateo (musician or grieving)
    const coat = mode === 'grief' ? '#312340' : '#5B21B6';
    const trim = mode === 'grief' ? '#94A3B8' : '#F59E0B';
    const drop = mode === 'grief' ? 3 : 0;

    // Boots / kneeling legs
    if (mode === 'grief') {
      px(ctx, 9, 34, 6, 5, '#1E1B4B');
      px(ctx, 17, 34, 7, 5, '#1E1B4B');
    } else {
      px(ctx, 11, 31, 4, 9, '#1E1B4B');
      px(ctx, 17, 31, 4, 9, '#1E1B4B');
    }

    // Charro tunic
    px(ctx, 9, 18 + drop, 14, 14, INK);
    px(ctx, 10, 19 + drop, 12, 12, coat);
    px(ctx, 10, 28 + drop, 12, 2, trim);

    // Head
    px(ctx, 10, 7 + drop, 12, 11, INK);
    px(ctx, 11, 8 + drop, 10, 9, '#F2C59F');
    px(ctx, 9, 5 + drop, 14, 4, '#3E2723');
    px(ctx, 11, 3 + drop, 10, 2, '#5D4037');

    if (mode === 'musician') {
      // Smiling eyes & golden guitar strapped across chest
      px(ctx, 13, 11, 2, 2, INK);
      px(ctx, 17, 11, 2, 2, INK);
      px(ctx, 14, 14, 4, 1, '#9A3412');
      // Guitar body & neck
      px(ctx, 15, 22, 8, 7, '#D97706');
      px(ctx, 17, 24, 4, 3, '#FEF08A');
      px(ctx, 21, 18, 6, 2, '#92400E');
      px(ctx, 25, 16, 2, 3, '#FBBF24');
    } else {
      // Closed grieving eyes + pale tear drop
      px(ctx, 12, 12 + drop, 3, 1, INK);
      px(ctx, 17, 12 + drop, 3, 1, INK);
      px(ctx, 13, 14 + drop, 1, 2, '#7DD3FC');
      // Small dying candle in hand
      px(ctx, 22, 23 + drop, 3, 6, '#E2E8F0');
      px(ctx, 23, 21 + drop, 1, 2, '#F59E0B');
    }
  });
}

function createCrownTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(20, 14, (ctx) => {
    px(ctx, 1, 8, 18, 5, INK);
    px(ctx, 2, 9, 16, 3, '#D97706');
    px(ctx, 3, 10, 14, 1, '#FDE047');
    // Three obsidian-gold jagged spikes
    px(ctx, 2, 3, 3, 6, '#B45309');
    px(ctx, 3, 4, 1, 4, '#F97316');
    px(ctx, 8, 1, 4, 8, '#F59E0B');
    px(ctx, 9, 2, 2, 6, '#FEF08A');
    px(ctx, 15, 3, 3, 6, '#B45309');
    px(ctx, 16, 4, 1, 4, '#F97316');
    // Crimson jewel center
    px(ctx, 9, 9, 2, 2, '#EF4444');
  });
}

function createMusicNoteTexture(color: string): THREE.CanvasTexture {
  return makePixelCanvasTexture(10, 12, (ctx) => {
    px(ctx, 1, 7, 4, 4, color);
    px(ctx, 4, 2, 2, 8, color);
    px(ctx, 5, 2, 4, 2, color);
  });
}

function createCrescentMoonBackdropTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(96, 64, (ctx) => {
    px(ctx, 0, 0, 96, 64, '#080514');
    // Dithered twilight horizon band
    for (let y = 44; y < 64; y++) {
      px(ctx, 0, y, 96, 1, y % 2 === 0 ? '#120b26' : '#1b1138');
    }
    // Crisp pixel stars
    const stars = [
      [10, 12], [22, 26], [30, 8], [41, 18], [58, 11],
      [74, 22], [85, 14], [15, 38], [67, 34], [82, 39],
    ];
    stars.forEach(([sx, sy], i) => {
      px(ctx, sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, i % 2 === 0 ? '#FEF08A' : '#C4B5FD');
    });
    // Pixel crescent moon centered high
    const mx = 48;
    const my = 24;
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const d1 = dx * dx + dy * dy;
        const d2 = (dx - 5) * (dx - 5) + (dy + 2) * (dy + 2);
        if (d1 <= 144 && d2 > 110) {
          px(ctx, mx + dx, my + dy, 1, 1, d1 > 118 ? '#F59E0B' : '#FEF08A');
        }
      }
    }
  });
}

function makeBillboardMesh(tex: THREE.CanvasTexture, w: number, h: number, opacity = 1): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: opacity < 0.99 ? 0.05 : 0.35,
    opacity,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

interface SteppingStone {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  y: number;
  baseY: number;
  phase: number;
  mesh: THREE.Mesh;
}

interface MemoryPetal {
  x: number;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Mesh;
  phase: number;
}

interface MemoryDiorama {
  id: 1 | 2 | 3;
  title: string;
  caption: string;
  color: string;
  triggerX: number;
  triggerZ: number;
  triggerY: number;
  kindled: boolean;
  animTime: number;
  ringMesh: THREE.Mesh;
  candleFlame: THREE.Mesh;
  light: THREE.PointLight;
  billboards: THREE.Object3D[];
}

export interface MemorySanctuarySystem {
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  bridgeRespawnPos: THREE.Vector3;
  sampleGroundHeight: (x: number, z: number) => number;
  resolveCollision: (nextX: number, nextZ: number) => { x: number; z: number };
  update: (
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3
  ) => {
    memoriesKindled: number;
    totalMemories: number;
    petalsCollected: number;
    totalPetals: number;
    activeCaptionTitle: string | null;
    activeCaptionText: string | null;
    activeCaptionColor: string | null;
    nearbyActionLabel: string | null;
    nearbyActionKind: 'candle1' | 'candle2' | 'candle3' | 'summit' | null;
    readyForSummit: boolean;
    newlyKindledStep: number | null;
    newlyCollectedPetal: boolean;
    newlyKindledSummit: boolean;
    summitTriggered: boolean;
  };
  triggerContextAction: () => 'candle' | 'summit' | null;
  reset: () => void;
}

export function createMemorySanctuary(): MemorySanctuarySystem {
  const root = new THREE.Group();
  root.visible = false;

  const cobbleTex = makePixelCanvasTexture(
    16,
    16,
    (ctx) => {
      px(ctx, 0, 0, 16, 16, '#1E1A2E');
      px(ctx, 1, 1, 6, 6, '#2D2742');
      px(ctx, 8, 1, 7, 7, '#27213B');
      px(ctx, 1, 8, 7, 7, '#251F38');
      px(ctx, 9, 9, 6, 6, '#322B4A');
      px(ctx, 2, 2, 1, 1, '#443B63');
      px(ctx, 10, 10, 1, 1, '#443B63');
    },
    4,
    4
  );

  const obsidianStepTex = makePixelCanvasTexture(
    16,
    16,
    (ctx) => {
      px(ctx, 0, 0, 16, 16, '#140E21');
      px(ctx, 1, 1, 14, 14, '#241838');
      px(ctx, 0, 7, 16, 2, '#0D0816');
      px(ctx, 3, 3, 3, 1, '#F97316');
      px(ctx, 10, 11, 4, 1, '#D97706');
    },
    2,
    2
  );

  const stoneMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.92,
    metalness: 0.05,
  });

  const obsidianMat = new THREE.MeshStandardMaterial({
    map: obsidianStepTex,
    roughness: 0.85,
    metalness: 0.15,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x241c38,
    roughness: 0.9,
  });

  const altarWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e1f,
    roughness: 0.88,
  });

  const mistSeaMat = new THREE.MeshBasicMaterial({
    color: 0x16112b,
    transparent: true,
    opacity: 0.92,
  });

  const flameTex = createPixelPropTexture('brazier_flame');
  const ringTex = createPixelPropTexture('halo_ring');
  const petalTex = createPixelPropTexture('flame_particle');
  const crownTex = createCrownTexture();
  const noteGoldTex = createMusicNoteTexture('#FDE047');
  const noteCyanTex = createMusicNoteTexture('#67E8F9');
  const moonTex = createCrescentMoonBackdropTexture();

  const billboardsToOrient: THREE.Object3D[] = [];
  const lanternFlames: { mesh: THREE.Mesh; light: THREE.PointLight; phase: number; zone: number }[] = [];
  const steppingStones: SteppingStone[] = [];
  const petals: MemoryPetal[] = [];

  const addBlock = (
    x: number,
    yTop: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yTop - h * 0.5, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const addLantern = (x: number, y: number, z: number, zone: number, hexColor: number) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.4, 0.42), wallMat);
    post.position.set(x, y + 1.2, z);
    root.add(post);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.76), altarWoodMat);
    cap.position.set(x, y + 2.45, z);
    root.add(cap);

    const flame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 1.05),
      new THREE.MeshBasicMaterial({
        map: flameTex,
        color: hexColor,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      })
    );
    flame.position.set(x, y + 2.95, z);
    root.add(flame);
    billboardsToOrient.push(flame);

    const light = new THREE.PointLight(hexColor, 1.6, 13, 1.6);
    light.position.set(x, y + 3.0, z);
    root.add(light);

    lanternFlames.push({ mesh: flame, light, phase: Math.random() * Math.PI * 2, zone });
  };

  const addRuinArch = (z: number, yBase: number, span = 9.2) => {
    addBlock(-span * 0.5, yBase + 4.8, z, 1.2, 4.8, 1.2, wallMat);
    addBlock(span * 0.5, yBase + 4.8, z, 1.2, 4.8, 1.2, wallMat);
    addBlock(0, yBase + 5.7, z, span + 1.8, 1.0, 1.4, wallMat);
  };

  // --- WORLD GEOMETRY ---
  // 0. Starting Threshold (z: -1334 to -1352, y = 0)
  addBlock(0, 0, -1343, 18, 2.5, 18, stoneMat);
  addRuinArch(-1346, 0, 8.8);
  addLantern(-4.8, 0, -1346, 0, 0x38bdf8);
  addLantern(4.8, 0, -1346, 0, 0x38bdf8);

  // Slope 0 -> 1 (z: -1352 to -1356, y: 0 -> 0.5)
  addBlock(0, 0.25, -1354, 12, 2.6, 4.4, stoneMat);

  // 1. Zone 1: Plaza of the Village Bell (z: -1356 to -1380, y = 0.5)
  addBlock(0, 0.5, -1368, 30, 3.0, 24, stoneMat);
  addLantern(-7.5, 0.5, -1359, 1, 0xf59e0b);
  addLantern(7.5, 0.5, -1359, 1, 0xf59e0b);
  addLantern(-7.5, 0.5, -1377, 1, 0xf59e0b);
  addLantern(7.5, 0.5, -1377, 1, 0xf59e0b);

  // Bell tower (x = -9.5, z = -1367)
  addBlock(-9.5, 6.2, -1367, 3.6, 5.7, 3.6, wallMat);
  addBlock(-9.5, 8.6, -1367, 4.3, 0.8, 4.3, altarWoodMat);
  const bellMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.2, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.4 })
  );
  bellMesh.position.set(-9.5, 6.8, -1367);
  root.add(bellMesh);

  // Diorama 1 Stage & Ofrenda Table (x = 7.8, z = -1368)
  addBlock(7.8, 1.1, -1368, 8.2, 0.6, 8.2, obsidianMat);
  addBlock(8.2, 2.0, -1370.4, 3.2, 0.9, 1.4, altarWoodMat);
  const d1Mateo = makeBillboardMesh(createMateoSpriteTexture('musician'), 2.1, 2.8);
  d1Mateo.position.set(8.2, 2.5, -1368.4);
  root.add(d1Mateo);
  billboardsToOrient.push(d1Mateo);

  const d1VillagerAngles = [0, 2.1, 4.2];
  const d1Villagers = d1VillagerAngles.map((_, i) => {
    const tex = createMateoSpriteTexture(
      i === 0 ? 'villager_a' : i === 1 ? 'villager_b' : 'villager_c'
    );
    const m = makeBillboardMesh(tex, 1.85, 2.45);
    m.position.set(7.8 + Math.cos(d1VillagerAngles[i]) * 2.4, 2.32, -1367.2 + Math.sin(d1VillagerAngles[i]) * 1.8);
    root.add(m);
    billboardsToOrient.push(m);
    return m;
  });

  const d1Notes = [0, 1, 2, 3].map((i) => {
    const n = makeBillboardMesh(i % 2 === 0 ? noteGoldTex : noteCyanTex, 0.65, 0.78);
    n.position.set(8.2, 3.6, -1368.4);
    n.visible = false;
    root.add(n);
    billboardsToOrient.push(n);
    return n;
  });

  // --- Ash Chasm Mist Sea & Stepping Stones (z: -1380 to -1406) ---
  const mistSea = new THREE.Mesh(new THREE.PlaneGeometry(54, 32), mistSeaMat);
  mistSea.rotation.x = -Math.PI / 2;
  mistSea.position.set(0, -1.5, -1393);
  root.add(mistSea);

  const stoneSpecs = [
    { x: 0, z: -1383.0, w: 6.4, d: 4.4, y: 0.75, phase: 0.0 },
    { x: -2.4, z: -1388.2, w: 5.8, d: 4.2, y: 1.15, phase: 1.1 },
    { x: 0.2, z: -1393.5, w: 6.2, d: 4.4, y: 1.55, phase: 2.2 },
    { x: 2.4, z: -1398.8, w: 5.8, d: 4.2, y: 1.15, phase: 3.3 },
    { x: 0, z: -1403.8, w: 6.4, d: 4.4, y: 0.75, phase: 4.4 },
  ];
  stoneSpecs.forEach((sp) => {
    const mesh = addBlock(sp.x, sp.y, sp.z, sp.w, 1.3, sp.d, obsidianMat);
    steppingStones.push({
      x: sp.x,
      z: sp.z,
      halfW: sp.w * 0.5,
      halfD: sp.d * 0.5,
      y: sp.y,
      baseY: sp.y,
      phase: sp.phase,
      mesh,
    });
  });

  // 2. Zone 2: The Forgotten Square (z: -1406 to -1430, y = 0.5)
  addBlock(0, 0.5, -1418, 30, 3.0, 24, stoneMat);
  addLantern(-7.5, 0.5, -1409, 2, 0x38bdf8);
  addLantern(7.5, 0.5, -1409, 2, 0x38bdf8);
  addLantern(-7.5, 0.5, -1427, 2, 0x38bdf8);
  addLantern(7.5, 0.5, -1427, 2, 0x38bdf8);

  // Diorama 2 Stage: Cold Empty Altar + Fading Villagers + Weeping Mateo (x = -7.8, z = -1418)
  addBlock(-7.8, 1.1, -1418, 8.2, 0.6, 8.2, stoneMat);
  addBlock(-8.2, 2.0, -1420.4, 3.4, 0.9, 1.5, wallMat);
  const d2Mateo = makeBillboardMesh(createMateoSpriteTexture('grief'), 2.1, 2.8);
  d2Mateo.position.set(-8.2, 2.48, -1418.4);
  root.add(d2Mateo);
  billboardsToOrient.push(d2Mateo);

  const d2Ghosts = [0, 1, 2].map((i) => {
    const tex = createMateoSpriteTexture(
      i === 0 ? 'villager_a' : i === 1 ? 'villager_b' : 'villager_c'
    );
    const m = makeBillboardMesh(tex, 1.85, 2.45, 0.78);
    m.position.set(-9.4 + i * 1.4, 2.32, -1416.8);
    root.add(m);
    billboardsToOrient.push(m);
    return m;
  });

  const d2Candles = [-9.3, -8.2, -7.1].map((cx) => {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.55),
      new THREE.MeshBasicMaterial({
        map: flameTex,
        color: 0xfef08a,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      })
    );
    f.position.set(cx, 2.35, -1420.4);
    root.add(f);
    billboardsToOrient.push(f);
    return f;
  });

  // --- Obsidian Ascent Stairs (z: -1430 to -1450, climbing y = 0.5 -> y = 2.1) ---
  for (let s = 0; s < 8; s++) {
    const sz = -1431.25 - s * 2.5;
    const sy = 0.7 + s * 0.2;
    addBlock(0, sy, sz, 13.5, sy + 2.2, 2.6, obsidianMat);
  }
  addRuinArch(-1440, 1.3, 12.2);

  // 3. Zone 3: The Obsidian Pact Forge (z: -1450 to -1474, y = 2.1)
  addBlock(0, 2.1, -1462, 30, 4.6, 24, obsidianMat);
  addLantern(-7.5, 2.1, -1453, 3, 0xef4444);
  addLantern(7.5, 2.1, -1453, 3, 0xef4444);
  addLantern(-7.5, 2.1, -1471, 3, 0xef4444);
  addLantern(7.5, 2.1, -1471, 3, 0xef4444);

  // Diorama 3 Stage: Obsidian Fissure + Mateo -> Crown of the Eclipse -> El Rey Calavera (x = 7.8, z = -1462)
  addBlock(7.8, 2.7, -1462, 8.6, 0.6, 8.6, obsidianMat);
  const magmaDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: createPixelPropTexture('lava_pool'),
      transparent: true,
      opacity: 0.85,
    })
  );
  magmaDisc.rotation.x = -Math.PI / 2;
  magmaDisc.position.set(7.8, 2.74, -1462);
  root.add(magmaDisc);

  const d3MateoGrief = makeBillboardMesh(createMateoSpriteTexture('grief'), 2.1, 2.8);
  d3MateoGrief.position.set(7.8, 4.1, -1462);
  root.add(d3MateoGrief);
  billboardsToOrient.push(d3MateoGrief);

  const d3Rey = makeBillboardMesh(createMateoSpriteTexture('crowned_rey'), 2.65, 3.45);
  d3Rey.position.set(7.8, 4.42, -1462);
  d3Rey.visible = false;
  root.add(d3Rey);
  billboardsToOrient.push(d3Rey);

  const d3Crown = makeBillboardMesh(crownTex, 1.5, 1.05);
  d3Crown.position.set(7.8, 7.2, -1462);
  root.add(d3Crown);
  billboardsToOrient.push(d3Crown);

  const d3FlamePillars = [5.4, 10.2].map((fx) => {
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 2.6),
      new THREE.MeshBasicMaterial({
        map: flameTex,
        color: 0xf97316,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      })
    );
    fl.position.set(fx, 4.0, -1464);
    fl.visible = false;
    root.add(fl);
    billboardsToOrient.push(fl);
    return fl;
  });

  // --- Final Luminous Staircase (z: -1474 to -1486, climbing y = 2.1 -> y = 3.7) ---
  for (let s = 0; s < 6; s++) {
    const sz = -1475 - s * 2.0;
    const sy = 2.36 + s * 0.265;
    addBlock(0, sy, sz, 12.5, sy + 2.4, 2.1, stoneMat);
  }

  // 4. Zone 4: Summit Overlook & Unlit Ofrenda of Mateo (z: -1486 to -1512, y = 3.7)
  addBlock(0, 3.7, -1499, 32, 6.2, 26, stoneMat);
  addLantern(-6.2, 3.7, -1489, 4, 0xf59e0b);
  addLantern(6.2, 3.7, -1489, 4, 0xf59e0b);
  addLantern(-6.2, 3.7, -1505, 4, 0xf59e0b);
  addLantern(6.2, 3.7, -1505, 4, 0xf59e0b);

  // Giant Crescent Moon Pixel Sky Wall behind Summit
  const moonBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 44),
    new THREE.MeshBasicMaterial({ map: moonTex, side: THREE.DoubleSide })
  );
  moonBackdrop.position.set(0, 17, -1530);
  root.add(moonBackdrop);

  // Mateo's Summit Unlit Ofrenda Shrine (z = -1503)
  addBlock(0, 4.3, -1503, 7.6, 0.6, 4.8, obsidianMat);
  addBlock(0, 5.4, -1504.2, 4.4, 1.1, 1.8, altarWoodMat);
  const summitRing = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({
      map: ringTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  summitRing.rotation.x = -Math.PI / 2;
  summitRing.position.set(0, 3.74, -1499.2);
  root.add(summitRing);

  const summitFlame = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 2.0),
    new THREE.MeshBasicMaterial({
      map: flameTex,
      color: 0xfef08a,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
    })
  );
  summitFlame.position.set(0, 6.3, -1504.2);
  summitFlame.visible = false;
  root.add(summitFlame);
  billboardsToOrient.push(summitFlame);

  const summitLight = new THREE.PointLight(0xfbbf24, 0.8, 22, 1.4);
  summitLight.position.set(0, 6.4, -1502.5);
  root.add(summitLight);

  // --- 3 Interactive Memory Candles along the main path ---
  const createCandleStation = (
    id: 1 | 2 | 3,
    x: number,
    y: number,
    z: number,
    title: string,
    caption: string,
    color: string,
    hex: number
  ): MemoryDiorama => {
    addBlock(x, y + 0.9, z, 1.1, 0.9, 1.1, wallMat);
    const ringMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: ringTex,
        color: hex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, y + 0.05, z);
    root.add(ringMesh);

    const candleFlame = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.2),
      new THREE.MeshBasicMaterial({
        map: flameTex,
        color: hex,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      })
    );
    candleFlame.position.set(x, y + 1.5, z);
    candleFlame.visible = false;
    root.add(candleFlame);
    billboardsToOrient.push(candleFlame);

    const light = new THREE.PointLight(hex, 0.4, 16, 1.5);
    light.position.set(x, y + 2.2, z);
    root.add(light);

    return {
      id,
      title,
      caption,
      color,
      triggerX: x,
      triggerZ: z,
      triggerY: y,
      kindled: false,
      animTime: 0,
      ringMesh,
      candleFlame,
      light,
      billboards: [],
    };
  };

  const dioramas: MemoryDiorama[] = [
    createCandleStation(
      1,
      2.2,
      0.5,
      -1368,
      'MEMORY I · THE TOWN BELL-KEEPER',
      'Centuries ago, Mateo was no tyrant — he played his golden guitar and tended the village ofrendas.',
      '#F59E0B',
      0xf59e0b
    ),
    createCandleStation(
      2,
      -2.2,
      0.5,
      -1418,
      'MEMORY II · THE FINAL SILENCE',
      'Generations passed without a single candle or song. His town faded away, leaving Mateo alone in the ash.',
      '#38BDF8',
      0x38bdf8
    ),
    createCandleStation(
      3,
      2.2,
      2.1,
      -1462,
      'MEMORY III · THE OBSIDIAN CROWN',
      'Swallowed by grief, Mateo forged the Crown of the Eclipse — swearing no soul would ever forget again.',
      '#EF4444',
      0xef4444
    ),
  ];

  // --- 12 Collectible Faded Marigold Petals guiding across platforms & zones ---
  const petalCoords: Array<[number, number, number]> = [
    [0, 1.0, -1348],
    [0, 1.5, -1358],
    [2.0, 1.5, -1374],
    [0, 1.85, -1383.0],
    [-2.4, 2.25, -1388.2],
    [0.2, 2.65, -1393.5],
    [2.4, 2.25, -1398.8],
    [0, 1.85, -1403.8],
    [-1.8, 1.5, -1412],
    [0, 2.4, -1440],
    [1.8, 3.1, -1469],
    [0, 4.7, -1491],
  ];
  petalCoords.forEach(([px0, py0, pz0], idx) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: petalTex,
        color: 0xfbbf24,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
      })
    );
    mesh.position.set(px0, py0, pz0);
    root.add(mesh);
    billboardsToOrient.push(mesh);
    petals.push({ x: px0, y: py0, z: pz0, collected: false, mesh, phase: idx * 0.7 });
  });

  // --- Falling Ambient Ash & Ember Pixel Particle Cloud ---
  const ashCount = 150;
  const ashGeo = new THREE.BufferGeometry();
  const ashPositions = new Float32Array(ashCount * 3);
  for (let i = 0; i < ashCount; i++) {
    ashPositions[i * 3] = (Math.random() - 0.5) * 34;
    ashPositions[i * 3 + 1] = Math.random() * 14;
    ashPositions[i * 3 + 2] = -1336 - Math.random() * 176;
  }
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPositions, 3));
  const ashPoints = new THREE.Points(
    ashGeo,
    new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.24, transparent: true, opacity: 0.65 })
  );
  root.add(ashPoints);

  let summitKindled = false;
  let summitTimer = 0;
  let activeNearbyAction: 'candle1' | 'candle2' | 'candle3' | 'summit' | null = null;
  let lastCaptionId: 1 | 2 | 3 | 4 | null = null;

  const sampleGroundHeight = (x: number, z: number): number => {
    // Zone 0 threshold
    if (z >= -1352 && z <= -1334 && Math.abs(x) <= 9.2) return 0;
    // Slope 0 -> 1
    if (z > -1356 && z < -1352 && Math.abs(x) <= 6.2) {
      return THREE.MathUtils.clamp((-1352 - z) / 4, 0, 1) * 0.5;
    }
    // Zone 1 Plaza
    if (z >= -1380 && z <= -1356 && Math.abs(x) <= 15.2) return 0.5;
    // Stepping stones bridge
    if (z > -1406 && z < -1380) {
      for (const st of steppingStones) {
        if (Math.abs(x - st.x) <= st.halfW + 0.3 && Math.abs(z - st.z) <= st.halfD + 0.3) {
          return st.y;
        }
      }
      return -2.2;
    }
    // Zone 2 Forgotten Square
    if (z >= -1430 && z <= -1406 && Math.abs(x) <= 15.2) return 0.5;
    // Obsidian Stairs 2 -> 3
    if (z > -1450 && z < -1430 && Math.abs(x) <= 6.8) {
      const p = THREE.MathUtils.clamp((-1430 - z) / 20, 0, 1);
      return 0.5 + Math.floor(p * 8) * 0.2;
    }
    // Zone 3 Forge
    if (z >= -1474 && z <= -1450 && Math.abs(x) <= 15.2) return 2.1;
    // Luminous Stairs 3 -> 4
    if (z > -1486 && z < -1474 && Math.abs(x) <= 6.3) {
      const p = THREE.MathUtils.clamp((-1474 - z) / 12, 0, 1);
      return 2.1 + Math.floor(p * 6) * 0.267;
    }
    // Zone 4 Summit
    if (z >= -1512 && z <= -1486 && Math.abs(x) <= 16.2) return 3.7;
    return -2.2;
  };

  const resolveCollision = (nextX: number, nextZ: number): { x: number; z: number } => {
    let x = nextX;
    let z = THREE.MathUtils.clamp(nextZ, -1509, -1336);

    if (z >= -1352) {
      x = THREE.MathUtils.clamp(x, -8.5, 8.5);
    } else if (z > -1356) {
      x = THREE.MathUtils.clamp(x, -5.5, 5.5);
    } else if (z >= -1380) {
      x = THREE.MathUtils.clamp(x, -14.2, 14.2);
    } else if (z > -1406) {
      x = THREE.MathUtils.clamp(x, -12, 12);
    } else if (z >= -1430) {
      x = THREE.MathUtils.clamp(x, -14.2, 14.2);
    } else if (z > -1450) {
      x = THREE.MathUtils.clamp(x, -6.2, 6.2);
    } else if (z >= -1474) {
      x = THREE.MathUtils.clamp(x, -14.2, 14.2);
    } else if (z > -1486) {
      x = THREE.MathUtils.clamp(x, -5.8, 5.8);
    } else {
      x = THREE.MathUtils.clamp(x, -15.2, 15.2);
    }

    // Keep outside diorama altar furniture boxes
    if (x > 3.6 && z < -1363.8 && z > -1372.2) x = 3.6;
    if (x < -3.6 && z < -1413.8 && z > -1422.2) x = -3.6;
    if (x > 3.6 && z < -1457.6 && z > -1466.4) x = 3.6;
    if (Math.abs(x) < 3.6 && z < -1500.5) z = -1500.5;

    return { x, z };
  };

  const igniteDiorama = (d: MemoryDiorama) => {
    if (d.kindled) return false;
    d.kindled = true;
    d.animTime = 0;
    d.candleFlame.visible = true;
    d.light.intensity = 3.2;
    (d.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.24;
    lastCaptionId = d.id;
    return true;
  };

  const reset = () => {
    summitKindled = false;
    summitTimer = 0;
    lastCaptionId = null;
    activeNearbyAction = null;
    summitFlame.visible = false;
    summitLight.intensity = 0.8;
    (summitRing.material as THREE.MeshBasicMaterial).opacity = 0.35;
    (summitRing.material as THREE.MeshBasicMaterial).color.setHex(0xfbbf24);

    dioramas.forEach((d) => {
      d.kindled = false;
      d.animTime = 0;
      d.candleFlame.visible = false;
      d.light.intensity = 0.4;
      (d.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.72;
    });

    d1Notes.forEach((n) => (n.visible = false));
    d2Ghosts.forEach((g, i) => {
      g.position.set(-9.4 + i * 1.4, 2.32, -1416.8);
      (g.material as THREE.MeshBasicMaterial).opacity = 0.78;
      g.visible = true;
    });
    d2Candles.forEach((c) => (c.visible = true));

    d3MateoGrief.visible = true;
    d3Rey.visible = false;
    d3Crown.visible = true;
    d3Crown.position.set(7.8, 7.2, -1462);
    d3FlamePillars.forEach((f) => (f.visible = false));

    petals.forEach((p) => {
      p.collected = false;
      p.mesh.visible = true;
    });
  };

  const triggerContextAction = (): 'candle' | 'summit' | null => {
    if (!activeNearbyAction) return null;
    if (activeNearbyAction === 'summit') {
      if (!summitKindled) {
        summitKindled = true;
        summitTimer = 0;
        summitFlame.visible = true;
        summitLight.intensity = 5.5;
        lastCaptionId = 4;
        return 'summit';
      }
      return null;
    }
    const idNum = Number(activeNearbyAction.replace('candle', '')) as 1 | 2 | 3;
    const d = dioramas.find((item) => item.id === idNum);
    if (d && igniteDiorama(d)) return 'candle';
    return null;
  };

  const update = (
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3
  ) => {
    // Orient billboards cleanly toward camera azimuth
    const camX = cameraPos.x;
    const camZ = cameraPos.z;
    for (let i = 0; i < billboardsToOrient.length; i++) {
      const b = billboardsToOrient[i];
      b.lookAt(camX, b.position.y, camZ);
    }

    // Gentle stepping stone bobbing
    steppingStones.forEach((st) => {
      const bob = Math.sin(elapsed * 2.1 + st.phase) * 0.08;
      st.y = st.baseY + bob;
      st.mesh.position.y = st.y - 0.65;
    });

    // Bell swing in Zone 1
    bellMesh.rotation.z = Math.sin(elapsed * (dioramas[0].kindled ? 4.2 : 1.1)) * (dioramas[0].kindled ? 0.24 : 0.05);

    // Lantern flicker
    lanternFlames.forEach((lf) => {
      const s = 0.92 + Math.sin(elapsed * 9 + lf.phase) * 0.14;
      lf.mesh.scale.set(s, 1 + Math.cos(elapsed * 11 + lf.phase) * 0.14, 1);
      lf.light.intensity = 1.45 + Math.sin(elapsed * 8 + lf.phase) * 0.3;
    });

    // Ash / Golden spark snowfall
    const posAttr = ashGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < ashCount; i++) {
      arr[i * 3 + 1] -= dt * (summitKindled ? 1.4 : 0.95);
      arr[i * 3] += Math.sin(elapsed + i) * dt * 0.25;
      if (arr[i * 3 + 1] < -1.5) {
        arr[i * 3 + 1] = 12.5;
      }
    }
    posAttr.needsUpdate = true;
    (ashPoints.material as THREE.PointsMaterial).color.setHex(summitKindled ? 0xfbbf24 : 0xc4b5fd);

    // Collectible petals
    let newlyCollectedPetal = false;
    let petalsCollected = 0;
    for (const pt of petals) {
      if (pt.collected) {
        petalsCollected++;
        continue;
      }
      pt.mesh.position.y = pt.y + Math.sin(elapsed * 3.2 + pt.phase) * 0.22;
      pt.mesh.rotation.z = Math.sin(elapsed * 2 + pt.phase) * 0.25;
      if (Math.hypot(playerPos.x - pt.x, playerPos.z - pt.z) < 1.8 && Math.abs(playerPos.y + 1.0 - pt.y) < 2.2) {
        pt.collected = true;
        pt.mesh.visible = false;
        petalsCollected++;
        newlyCollectedPetal = true;
      }
    }

    // Check proximity & auto-kindle memory candles
    let newlyKindledStep: number | null = null;
    let nearbyActionLabel: string | null = null;
    activeNearbyAction = null;

    for (const d of dioramas) {
      d.ringMesh.rotation.z += dt * (d.kindled ? 0.6 : 1.4);
      if (d.kindled) {
        d.animTime += dt;
        d.candleFlame.scale.setScalar(0.95 + Math.sin(elapsed * 12 + d.id) * 0.14);
      }

      const dist = Math.hypot(playerPos.x - d.triggerX, playerPos.z - d.triggerZ);
      if (dist < 2.4 && !d.kindled) {
        if (igniteDiorama(d)) {
          newlyKindledStep = d.id;
        }
      } else if (dist < 4.5 && !d.kindled) {
        nearbyActionLabel = `[E] KINDLE MEMORY ${d.id}`;
        activeNearbyAction = (`candle${d.id}`) as 'candle1' | 'candle2' | 'candle3';
      } else if (dist < 5.5 && d.kindled) {
        lastCaptionId = d.id;
      }
    }

    // --- LIVE PHYSICAL DIORAMA ANIMATIONS ---
    // Diorama 1: Mateo plays guitar; once kindled, villagers dance in joy & music notes float up!
    const d1 = dioramas[0];
    d1Mateo.position.y = 2.5 + Math.sin(elapsed * (d1.kindled ? 5.2 : 2.0)) * 0.08;
    d1Villagers.forEach((v, i) => {
      if (d1.kindled) {
        const ang = d1VillagerAngles[i] + d1.animTime * 1.15;
        v.position.x = 7.8 + Math.cos(ang) * 2.35;
        v.position.z = -1367.2 + Math.sin(ang) * 1.75;
        v.position.y = 2.32 + Math.abs(Math.sin(d1.animTime * 6 + i)) * 0.24;
      } else {
        v.position.y = 2.32 + Math.sin(elapsed * 1.8 + i) * 0.05;
      }
    });
    d1Notes.forEach((n, i) => {
      n.visible = d1.kindled;
      if (d1.kindled) {
        const loopT = (d1.animTime * 0.75 + i * 0.25) % 1;
        n.position.set(8.2 + Math.sin(loopT * 6 + i) * 0.9, 3.3 + loopT * 2.6, -1368.4);
        (n.material as THREE.MeshBasicMaterial).opacity = 1 - loopT;
      }
    });

    // Diorama 2: Villagers fade slowly into mist & candles wink out, leaving Mateo weeping alone!
    const d2 = dioramas[1];
    if (d2.kindled) {
      const p2 = Math.min(1, d2.animTime / 3.8);
      d2Ghosts.forEach((g, i) => {
        g.position.set(-9.4 + i * 1.4 - p2 * 1.2, 2.32 + p2 * 1.35, -1416.8 - p2 * 2.2);
        (g.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.78 * (1 - p2));
        g.visible = p2 < 0.98;
      });
      d2Candles.forEach((c, idx) => {
        c.visible = p2 < 0.28 + idx * 0.24;
      });
      d2Mateo.position.y = 2.48 - Math.abs(Math.sin(elapsed * 3.5)) * 0.05;
    }

    // Diorama 3: Obsidian Crown descends onto Mateo, transforming him into El Rey Calavera!
    const d3 = dioramas[2];
    if (d3.kindled) {
      const p3 = Math.min(1, d3.animTime / 2.6);
      if (p3 < 0.85) {
        d3MateoGrief.visible = true;
        d3Rey.visible = false;
        d3Crown.visible = true;
        d3Crown.position.y = THREE.MathUtils.lerp(7.2, 5.1, p3 / 0.85);
      } else {
        d3MateoGrief.visible = false;
        d3Crown.visible = false;
        d3Rey.visible = true;
        d3Rey.position.y = 4.42 + Math.sin(elapsed * 4.5) * 0.1;
        d3FlamePillars.forEach((f, idx) => {
          f.visible = true;
          f.scale.set(1, 0.9 + Math.sin(elapsed * 13 + idx) * 0.18, 1);
        });
      }
    } else {
      d3Crown.position.y = 7.2 + Math.sin(elapsed * 2.4) * 0.18;
    }

    const memoriesKindled = dioramas.filter((d) => d.kindled).length;
    const readyForSummit = memoriesKindled >= 3;

    // Summit Ofrenda Altar interaction
    summitRing.rotation.z += dt * (readyForSummit ? 1.5 : 0.4);
    (summitRing.material as THREE.MeshBasicMaterial).opacity = readyForSummit
      ? 0.72 + Math.sin(elapsed * 5) * 0.18
      : 0.25;

    let newlyKindledSummit = false;
    const summitDist = Math.hypot(playerPos.x - 0, playerPos.z - -1499.2);
    if (!summitKindled && summitDist < 5.0) {
      if (readyForSummit) {
        if (summitDist < 2.2) {
          summitKindled = true;
          summitTimer = 0;
          summitFlame.visible = true;
          summitLight.intensity = 5.5;
          lastCaptionId = 4;
          newlyKindledSummit = true;
        } else {
          nearbyActionLabel = '[E] PLACE MARIGOLD & REMEMBER MATEO';
          activeNearbyAction = 'summit';
        }
      } else {
        nearbyActionLabel = `KINDLE ALL 3 MEMORIES FIRST (${memoriesKindled}/3)`;
      }
    }

    let summitTriggered = false;
    if (summitKindled) {
      summitTimer += dt;
      summitFlame.scale.setScalar(1 + Math.sin(elapsed * 14) * 0.15);
      if (summitTimer >= 1.75) {
        summitTriggered = true;
      }
    }

    // Active caption lookup
    let activeCaptionTitle: string | null = null;
    let activeCaptionText: string | null = null;
    let activeCaptionColor: string | null = null;

    if (lastCaptionId === 4) {
      activeCaptionTitle = 'MATEO’S UNLIT OFRENDA';
      activeCaptionText = 'You place the golden marigold on his altar. Light floods the forgotten valley...';
      activeCaptionColor = '#FDE047';
    } else if (lastCaptionId !== null) {
      const cap = dioramas.find((d) => d.id === lastCaptionId);
      if (cap && cap.kindled) {
        activeCaptionTitle = cap.title;
        activeCaptionText = cap.caption;
        activeCaptionColor = cap.color;
      }
    } else if (playerPos.z > -1356) {
      activeCaptionTitle = 'EL CAMINO DEL OLVIDO';
      activeCaptionText = 'Walk along the ash path and kindle Mateo’s three Memory Candles to uncover how El Rey Calavera was born.';
      activeCaptionColor = '#C4B5FD';
    }

    return {
      memoriesKindled,
      totalMemories: 3,
      petalsCollected,
      totalPetals: petals.length,
      activeCaptionTitle,
      activeCaptionText,
      activeCaptionColor,
      nearbyActionLabel,
      nearbyActionKind: activeNearbyAction,
      readyForSummit,
      newlyKindledStep,
      newlyCollectedPetal,
      newlyKindledSummit,
      summitTriggered,
    };
  };

  return {
    root,
    spawnPos: new THREE.Vector3(0, 0, SANCTUARY_BASE_Z),
    bridgeRespawnPos: new THREE.Vector3(0, 0.9, -1377),
    sampleGroundHeight,
    resolveCollision,
    update,
    triggerContextAction,
    reset,
  };
}
