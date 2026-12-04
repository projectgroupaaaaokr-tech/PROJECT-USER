import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NPC_PROFILES, QUEST_NODES, SUBJECT_UNLOCK_ORDER } from '../data/projectContent';
import { SIDE_QUESTS, SideQuestDef } from '../data/sideQuests';
import { DoorPortal, QuestNodeDef, RoomId, SideQuestId, SubjectId } from '../types/game';
import {
  BRIDGE_CENTER_Z,
  BRIDGE_HALF_WIDTH,
  MATH_SEGMENTS,
  evalMathPathY,
  mathXToWorldX,
  mathYToWorldY,
} from './mathPath';
import {
  CharacterRig,
  animateCharacterRig,
  applyRandomizedNpcIdle,
  createRobloxAvatar,
  orientRigBillboardToCamera,
} from './characterRig';
import { DOOR_PORTALS, isWalkableWorldPoint } from './cityLayout';
import { createPixelPropTexture } from './pixelSprites';
import {
  createBookshelfTexture,
  createChalkboardTexture,
  createClassroomFloorTexture,
  createClassroomWallTexture,
  createClassroomWindowTexture,
  createClayRoofTexture,
  createCobblestoneTextures,
  createEarthGlobeTexture,
  createFountainWaterTexture,
  createHallwayTileTexture,
  createPapelPicadoTexture,
  createPetalCarpetTexture,
  createPlazaTileTexture,
  createSerapeTexture,
  createSignTexture,
  createStuccoWallTexture,
  createWorldMapBoardTexture,
} from './textures';

export interface ColliderBox {
  room: RoomId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface MarigoldItem {
  id: number;
  room: RoomId;
  position: THREE.Vector3;
  collected: boolean;
}

export interface WorldQuestObject {
  def: QuestNodeDef;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  completed: boolean;
}

export interface SchoolRoofSlab {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
}

export interface PlazaCrackSlab {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  dirX: number;
  dirZ: number;
  tiltAxisX: number;
  tiltAxisZ: number;
  phase: number;
}

export interface SideQuestWorldRef {
  def: SideQuestDef;
  group: THREE.Group;
  beaconMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  npcRig: CharacterRig;
  labelSprite: THREE.Sprite;
  completed: boolean;
  unlocked: boolean;
}

export interface RoomLabelRef {
  room: RoomId;
  sprite: THREE.Sprite;
  subjectId?: SubjectId;
  sideQuestId?: SideQuestId;
}

export interface DoorVisualRef {
  portal: DoorPortal;
  group: THREE.Group;
  frameGlowMat: THREE.MeshBasicMaterial;
  panelMat: THREE.MeshStandardMaterial;
  signSprite: THREE.Sprite;
  lastStateKey: string;
}

export interface WorldRefs {
  roomGroups: Map<RoomId, THREE.Group>;
  colliders: ColliderBox[];
  marigolds: MarigoldItem[];
  marigoldInstanced: THREE.InstancedMesh;
  exhibitGroups: Map<SubjectId, THREE.Group>;
  beaconRings: Map<SubjectId, THREE.Mesh>;
  questObjects: Map<string, WorldQuestObject>;
  sideQuestShrines: Map<SideQuestId, SideQuestWorldRef>;
  doorVisuals: Map<string, DoorVisualRef>;
  altarFlameGroup: THREE.Group;
  altarLight: THREE.PointLight;
  preBossGuideGroup: THREE.Group;
  preBossBeams: THREE.Mesh[];
  preBossPulseRing: THREE.Mesh;
  schoolRoofBreakGroup: THREE.Group;
  schoolRoofSlabs: SchoolRoofSlab[];
  schoolRoofGlow: THREE.Mesh;
  plazaFloorCracksGroup: THREE.Group;
  plazaCrackSlabs: PlazaCrackSlab[];
  plazaCrackFissures: THREE.Mesh[];
  plazaCrackEmbers: THREE.Mesh[];
  lavaFloodPlane: THREE.Mesh;
  lavaFloodInner: THREE.Mesh;
  fireflies: THREE.Points;
  papelBanners: THREE.Mesh[];
  roomLabels: RoomLabelRef[];
  skyDome: THREE.Mesh;
  setActiveRoom: (room: RoomId) => void;
  updateProgressVisuals: (completedIds: Set<SubjectId>, completedSideQuests: Set<SideQuestId>) => void;
  updateAnimations: (dt: number, elapsed: number, activeRoom: RoomId) => void;
  updateBillboards: (cameraPos: THREE.Vector3, activeRoom: RoomId) => void;
  setTimeOfDayProgress: (completedCount: number) => void;
  setOutsidePanicMode: (panic: boolean) => void;
}

export function terrainHeightAt(x: number, z: number, room: RoomId = 'outside'): number {
  if (isWalkableWorldPoint(x, z, -2.5, room)) return 0;
  return -2.2;
}

function createNpcLabelTexture(name: string, tag: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 58;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#090612';
  ctx.fillRect(0, 0, 280, 58);
  ctx.fillStyle = accentHex;
  ctx.fillRect(3, 3, 274, 52);
  ctx.fillStyle = '#18102D';
  ctx.fillRect(6, 6, 268, 46);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFDF9';
  ctx.font = 'bold 19px "Courier New", monospace';
  ctx.fillText(name, 140, 27);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(tag.toUpperCase(), 140, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

const _inkOutlineMat = new THREE.MeshBasicMaterial({
  color: 0x090612,
  side: THREE.BackSide,
});
const _boxGeo1 = new THREE.BoxGeometry(1, 1, 1);

function makePixelProp(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  outline = 0.04
): THREE.Mesh {
  const m = new THREE.Mesh(_boxGeo1, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline > 0) {
    const out = new THREE.Mesh(_boxGeo1, _inkOutlineMat);
    out.scale.set((w + outline) / w, (h + outline) / h, (d + outline) / d);
    m.add(out);
  }
  return m;
}

export function buildPuebloWorld(scene: THREE.Object3D, maxAnisotropy: number): WorldRefs {
  const colliders: ColliderBox[] = [];
  const exhibitGroups = new Map<SubjectId, THREE.Group>();
  const beaconRings = new Map<SubjectId, THREE.Mesh>();
  const doorVisuals = new Map<string, DoorVisualRef>();
  const papelBanners: THREE.Mesh[] = [];
  const roomLabels: RoomLabelRef[] = [];

  // Isolated Room Groups (Only the active room renders at runtime!)
  const roomIds: RoomId[] = [
    'outside',
    'hallway',
    'math',
    'english',
    'chemistry',
    'french',
    'german',
    'social_studies',
  ];
  const roomGroups = new Map<RoomId, THREE.Group>();
  roomIds.forEach((id) => {
    const g = new THREE.Group();
    g.visible = id === 'outside';
    scene.add(g);
    roomGroups.set(id, g);
  });

  const outsideGroup = roomGroups.get('outside')!;
  const hallwayGroup = roomGroups.get('hallway')!;

  // Shared Crisp Pixel Materials
  const cobbleTex = createCobblestoneTextures(maxAnisotropy);
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex.map,
    bumpMap: cobbleTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.88,
  });
  const plazaTileMat = new THREE.MeshStandardMaterial({
    map: createPlazaTileTexture(maxAnisotropy),
    roughness: 0.82,
  });
  const clayRoofMat = new THREE.MeshStandardMaterial({
    map: createClayRoofTexture(maxAnisotropy),
    roughness: 0.72,
  });
  const creamStuccoMat = new THREE.MeshStandardMaterial({
    map: createStuccoWallTexture('#F5E6D3', '#C2410C', maxAnisotropy),
    roughness: 0.85,
  });
  const terraStuccoMat = new THREE.MeshStandardMaterial({
    map: createStuccoWallTexture('#FCD34D', '#9A3412', maxAnisotropy),
    roughness: 0.85,
  });
  const roseStuccoMat = new THREE.MeshStandardMaterial({
    map: createStuccoWallTexture('#FBCFE8', '#9D174D', maxAnisotropy),
    roughness: 0.85,
  });
  const tealStuccoMat = new THREE.MeshStandardMaterial({
    map: createStuccoWallTexture('#A5F3FC', '#0F766E', maxAnisotropy),
    roughness: 0.85,
  });
  const waterMat = new THREE.MeshBasicMaterial({
    map: createFountainWaterTexture(maxAnisotropy),
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x1e4d3a, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84 });

  const oakFloorMat = new THREE.MeshStandardMaterial({
    map: createClassroomFloorTexture(maxAnisotropy),
    roughness: 0.78,
    metalness: 0.04,
  });
  const hallwayFloorMat = new THREE.MeshStandardMaterial({
    map: createHallwayTileTexture(maxAnisotropy),
    roughness: 0.74,
    metalness: 0.08,
  });
  const classroomWallMat = new THREE.MeshStandardMaterial({
    map: createClassroomWallTexture('#F5E8D3', '#B45309'),
    roughness: 0.85,
  });
  const hallwayWallMat = new THREE.MeshStandardMaterial({
    map: createClassroomWallTexture('#E2D7F4', '#6D28D9'),
    roughness: 0.85,
  });

  const woodDeskMat = new THREE.MeshStandardMaterial({ color: 0xb46c36, roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3818, roughness: 0.8 });
  const deskFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x3b4d78, roughness: 0.5 });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const marigoldMatDecor = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.32,
    roughness: 0.6,
  });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.85 });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.92,
  });

  // Sky Backdrop Dome (follows camera at runtime; fog disabled so it never forms grey bands across rooms)
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), skyMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // Sunlit Classroom Windows (update across School Periods!)
  const windowTextures = [
    createClassroomWindowTexture('#38BDF8', '#BAE6FD', false),
    createClassroomWindowTexture('#0EA5E9', '#E0F2FE', false),
    createClassroomWindowTexture('#EA580C', '#FDE047', false),
    createClassroomWindowTexture('#1E1B4B', '#4C1D95', true),
  ];
  const windowMat = new THREE.MeshBasicMaterial({ map: windowTextures[0] });

  // Shared helper to construct an interactive Door Portal inside any Room
  const buildDoorPortal = (portal: DoorPortal, parent: THREE.Group, isLockedDefault = false) => {
    const g = new THREE.Group();
    g.position.set(portal.x, 0, portal.z);
    // Face cleanly into the room (classroom exits are on the south wall so face -Z; hallway/outside depend on sign of z)
    const facingZ =
      portal.fromRoom !== 'outside' && portal.fromRoom !== 'hallway'
        ? -1
        : portal.z < 0
        ? 1
        : -1;
    if (facingZ < 0) {
      g.rotation.y = Math.PI;
    }

    // Solid door collider so Don Cempa stops cleanly on the welcome mat in front of the door (never inside the door mesh!)
    colliders.push({
      room: portal.fromRoom,
      minX: portal.x - 1.95,
      maxX: portal.x + 1.95,
      minZ: portal.z - 0.45,
      maxZ: portal.z + 0.45,
    });

    // Outer Dark Door Jamb
    g.add(makePixelProp(0.45, 4.4, 0.55, darkWoodMat, -1.65, 2.2, 0, 0.04));
    g.add(makePixelProp(0.45, 4.4, 0.55, darkWoodMat, 1.65, 2.2, 0, 0.04));
    g.add(makePixelProp(3.9, 0.55, 0.65, darkWoodMat, 0, 4.45, 0, 0.04));

    const frameGlowMat = new THREE.MeshBasicMaterial({
      color: isLockedDefault ? 0x64748b : new THREE.Color(portal.accentColor),
    });
    g.add(makePixelProp(3.2, 0.24, 0.68, frameGlowMat, 0, 4.72, 0, 0.02));

    const panelMat = new THREE.MeshStandardMaterial({
      color: isLockedDefault ? 0x1e293b : 0x7c2d12,
      roughness: 0.65,
    });
    g.add(makePixelProp(2.85, 4.0, 0.28, panelMat, 0, 2.0, 0, 0.04));
    // Gold Door Knob + Welcome Mat
    g.add(makePixelProp(0.22, 0.22, 0.36, trimGoldMat, 0.95, 1.85, 0.14, 0.02));
    const matPad = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 1.5),
      new THREE.MeshBasicMaterial({
        color: isLockedDefault ? 0x334155 : new THREE.Color(portal.accentColor),
        transparent: true,
        opacity: 0.35,
      })
    );
    matPad.rotation.x = -Math.PI / 2;
    matPad.position.set(0, 0.03, 0.95);
    g.add(matPad);

    const signTex = createNpcLabelTexture(
      isLockedDefault ? 'LOCKED' : portal.label.toUpperCase(),
      portal.fromRoom === 'outside' ? 'ENTER SCHOOL' : portal.toRoom === 'outside' || portal.toRoom === 'hallway' ? 'EXIT DOOR' : 'CLASSROOM',
      isLockedDefault ? '#94A3B8' : portal.accentColor
    );
    const signSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: signTex, transparent: true, depthWrite: false })
    );
    signSprite.position.set(portal.x, 5.4, portal.z);
    signSprite.scale.set(4.2, 0.9, 1);
    parent.add(g, signSprite);

    doorVisuals.set(portal.id, {
      portal,
      group: g,
      frameGlowMat,
      panelMat,
      signSprite,
      lastStateKey: '',
    });
  };

  // Helper for Papel Picado Garlands
  const papelPalette = ['#F97316', '#EC4899', '#14B8A6', '#FACC15', '#8B5CF6'];
  const addBannerRow = (
    parent: THREE.Group,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    y: number,
    count: number
  ) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const bx = THREE.MathUtils.lerp(x1, x2, t);
      const bz = THREE.MathUtils.lerp(z1, z2, t);
      const sag = Math.sin(t * Math.PI) * 0.55;
      const mat = new THREE.MeshBasicMaterial({
        map: createPapelPicadoTexture(papelPalette[i % papelPalette.length], i),
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), mat);
      flag.position.set(bx, y - sag, bz);
      flag.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
      parent.add(flag);
      papelBanners.push(flag);
    }
  };

  // ============================================================================
  // ROOM 1: 'outside' — EXPANSIVE OPEN-WORLD PUEBLO & SCHOOL BUILDING
  // ============================================================================
  const addGroundPatch = (w: number, d: number, x: number, z: number, mat: THREE.Material) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    f.rotation.x = -Math.PI / 2;
    f.position.set(x, 0, z);
    f.receiveShadow = true;
    outsideGroup.add(f);
    return f;
  };

  // Ambient Pueblo Grass & Surrounding Ground Basin
  const grassBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), grassMat);
  grassBackdrop.rotation.x = -Math.PI / 2;
  grassBackdrop.position.set(0, -0.05, 30);
  grassBackdrop.receiveShadow = true;
  outsideGroup.add(grassBackdrop);

  // Main Paved Pueblo Plazas & Cobblestone Avenues
  addGroundPatch(72, 66, 0, 1, plazaTileMat); // Central Zócalo & School Courtyard (-36..36, -32..34)
  addGroundPatch(48, 38, -60, 17, cobbleMat); // Mercado West Plaza
  addGroundPatch(48, 38, 60, 17, cobbleMat); // Barrio Serenata East
  addGroundPatch(40, 36, 0, 52, cobbleMat); // Paseo de Cempasúchil
  addGroundPatch(132, 42, 0, 86, plazaTileMat); // Panteón SW + Observatorio SE

  // Central Zócalo Ofrenda Altar at (0, 0, 0)
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, 0);
  altarGroup.add(makePixelProp(13.0, 0.62, 13.0, cobbleMat, 0, 0.31, 0, 0.06));
  altarGroup.add(makePixelProp(9.4, 0.72, 9.4, darkWoodMat, 0, 0.98, 0, 0.06));
  altarGroup.add(makePixelProp(5.6, 0.85, 5.6, woodDeskMat, 0, 1.76, 0, 0.06));
  altarGroup.add(makePixelProp(3.6, 0.16, 3.6, trimGoldMat, 0, 2.25, 0, 0.03));
  [-1.1, 1.1].forEach((cx) => {
    [-1.1, 1.1].forEach((cz) => {
      altarGroup.add(makePixelProp(0.28, 0.62, 0.28, waxMat, cx, 2.6, cz, 0.03));
      altarGroup.add(makePixelProp(0.14, 0.24, 0.14, flameMat, cx, 3.04, cz, 0));
    });
  });
  const altarFlameGroup = new THREE.Group();
  altarFlameGroup.position.set(0, 3.2, 0);
  altarFlameGroup.visible = false;
  altarFlameGroup.add(makePixelProp(0.85, 1.35, 0.85, flameMat, 0, 0.5, 0, 0));
  altarGroup.add(altarFlameGroup);
  const altarLight = new THREE.PointLight(0xf59e0b, 2.4, 28);
  altarLight.position.set(0, 4.2, 0);
  altarGroup.add(altarLight);
  outsideGroup.add(altarGroup);
  colliders.push({ room: 'outside', minX: -2.9, maxX: 2.9, minZ: -2.9, maxZ: 2.9 });

  // GRAND SCHOOL BUILDING ("INSTITUTO DEL PUEBLO") on North Side (z: -56..-31, x: -24..24)
  const schoolGroup = new THREE.Group();
  // Main Two-Story Stucco Building Body
  schoolGroup.add(makePixelProp(46, 11.4, 23, creamStuccoMat, 0, 5.7, -43.5, 0.08));
  // Side Wings Flanking Courtyard
  schoolGroup.add(makePixelProp(12, 8.8, 17, terraStuccoMat, -28, 4.4, -42, 0.06));
  schoolGroup.add(makePixelProp(12, 8.8, 17, terraStuccoMat, 28, 4.4, -42, 0.06));
  // Clay Tile Roofs
  schoolGroup.add(makePixelProp(48.5, 1.35, 25.5, clayRoofMat, 0, 12.1, -43.5, 0.08));
  schoolGroup.add(makePixelProp(13.5, 1.1, 18.5, clayRoofMat, -28, 9.35, -42, 0.06));
  schoolGroup.add(makePixelProp(13.5, 1.1, 18.5, clayRoofMat, 28, 9.35, -42, 0.06));
  // School Bell / Clock Tower above Center Entrance
  schoolGroup.add(makePixelProp(8.2, 5.2, 7.2, creamStuccoMat, 0, 15.2, -37.5, 0.08));
  schoolGroup.add(makePixelProp(9.4, 1.2, 8.4, clayRoofMat, 0, 18.4, -37.5, 0.06));
  const schoolClockFace = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 16),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  schoolClockFace.position.set(0, 15.4, -33.8);
  schoolGroup.add(schoolClockFace);
  const schoolSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 2.3),
    new THREE.MeshBasicMaterial({ map: createSignTexture('INSTITUTO DEL PUEBLO', 'MAIN ENTRANCE', '#F59E0B', maxAnisotropy) })
  );
  schoolSign.position.set(0, 7.6, -31.85);
  schoolGroup.add(schoolSign);
  // Exterior Classroom Windows along Front Facade
  [-17, -10.5, 10.5, 17].forEach((wx) => {
    [3.8, 8.4].forEach((wy) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), windowMat);
      win.position.set(wx, wy, -31.82);
      schoolGroup.add(win);
    });
  });
  // Flush Stone Entrance Threshold leading up to Front Door at (0, -31.4) so character feet stay cleanly visible
  schoolGroup.add(makePixelProp(8.4, 0.08, 2.8, cobbleMat, 0, 0.04, -30.5, 0.03));
  outsideGroup.add(schoolGroup);
  colliders.push({ room: 'outside', minX: -34.5, maxX: 34.5, minZ: -56.0, maxZ: -31.6 });

  // Breakable School Roof Slabs (shatter in Boss Intro when El Rey slams down through the roof!)
  const schoolRoofBreakGroup = new THREE.Group();
  schoolRoofBreakGroup.position.set(0, 12.6, -34.5);
  const schoolRoofSlabs: SchoolRoofSlab[] = [];
  for (let i = 0; i < 10; i++) {
    const sx = -9 + (i % 5) * 4.5;
    const sz = i < 5 ? -2.2 : 1.6;
    const slab = makePixelProp(3.8, 0.75, 3.2, clayRoofMat, sx, 0, sz, 0.05);
    schoolRoofBreakGroup.add(slab);
    schoolRoofSlabs.push({
      mesh: slab,
      baseX: sx,
      baseY: 0,
      baseZ: sz,
      vx: sx * 1.45 + (i % 2 === 0 ? -1.8 : 1.8),
      vy: 6.5 + (i % 3) * 2.4,
      vz: 4.0 + sz * 1.8,
      rx: (i % 2 === 0 ? 1 : -1) * 3.8,
      rz: (i % 3 - 1) * 3.4,
    });
  }
  const lavaPoolTex = createPixelPropTexture('lava_pool');
  const schoolRoofGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({
      map: lavaPoolTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  schoolRoofGlow.rotation.x = -Math.PI / 2;
  schoolRoofGlow.position.y = -0.3;
  schoolRoofBreakGroup.add(schoolRoofGlow);
  outsideGroup.add(schoolRoofBreakGroup);

  // Surrounding Open-World Pueblo Houses & Shopfronts (framing the campus & barrios!)
  const houseSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    mat: THREE.Material;
    title?: string;
    accent?: string;
    signZ?: number;
  }> = [
    { x: -58, z: -18, w: 18, h: 7.4, d: 13, mat: roseStuccoMat, title: 'MERCADO ARTESANÍA', accent: '#EC4899', signZ: -11.3 },
    { x: -86, z: 16, w: 11, h: 7.0, d: 24, mat: tealStuccoMat },
    { x: 58, z: -18, w: 18, h: 7.4, d: 13, mat: terraStuccoMat, title: 'CASA SERENATA', accent: '#38BDF8', signZ: -11.3 },
    { x: 86, z: 16, w: 11, h: 7.0, d: 24, mat: creamStuccoMat },
    { x: -52, z: 46, w: 16, h: 6.8, d: 12, mat: creamStuccoMat },
    { x: 52, z: 46, w: 16, h: 6.8, d: 12, mat: roseStuccoMat },
    { x: -72, z: 86, w: 12, h: 7.4, d: 24, mat: terraStuccoMat },
    { x: 72, z: 86, w: 12, h: 7.4, d: 24, mat: tealStuccoMat },
    { x: 0, z: 112, w: 36, h: 6.2, d: 10, mat: creamStuccoMat, title: 'MIRADOR DEL PUEBLO', accent: '#FBBF24', signZ: 106.8 },
  ];
  houseSpecs.forEach((hb) => {
    outsideGroup.add(makePixelProp(hb.w, hb.h, hb.d, hb.mat, hb.x, hb.h / 2, hb.z, 0.06));
    outsideGroup.add(makePixelProp(hb.w + 1.4, 0.9, hb.d + 1.4, clayRoofMat, hb.x, hb.h + 0.45, hb.z, 0.06));
    if (hb.title && hb.signZ !== undefined) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.5, 1.5),
        new THREE.MeshBasicMaterial({ map: createSignTexture(hb.title, 'PUEBLO BARRIO', hb.accent ?? '#F59E0B', maxAnisotropy) })
      );
      sign.position.set(hb.x, 4.6, hb.signZ);
      if (hb.signZ > hb.z + 2) sign.rotation.y = 0;
      else sign.rotation.y = Math.PI;
      outsideGroup.add(sign);
    }
    colliders.push({
      room: 'outside',
      minX: hb.x - hb.w / 2 - 0.3,
      maxX: hb.x + hb.w / 2 + 0.3,
      minZ: hb.z - hb.d / 2 - 0.3,
      maxZ: hb.z + hb.d / 2 + 0.3,
    });
  });

  // Pixel Fountain in West Courtyard (-22, 16) + Pixel Trees & Lamp Posts
  const ftn = new THREE.Group();
  ftn.position.set(-22, 0, 16);
  ftn.add(makePixelProp(5.2, 0.75, 5.2, cobbleMat, 0, 0.375, 0, 0.05));
  const fWater = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), waterMat);
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.78;
  ftn.add(fWater);
  ftn.add(makePixelProp(1.2, 2.1, 1.2, creamStuccoMat, 0, 1.05, 0, 0.04));
  ftn.add(makePixelProp(2.2, 0.35, 2.2, trimGoldMat, 0, 2.2, 0, 0.03));
  outsideGroup.add(ftn);
  colliders.push({ room: 'outside', minX: -24.8, maxX: -19.2, minZ: 13.2, maxZ: 18.8 });

  const addPixelTree = (x: number, z: number) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.add(makePixelProp(0.95, 2.9, 0.95, darkWoodMat, 0, 1.45, 0, 0.04));
    t.add(makePixelProp(3.4, 2.4, 3.4, leafMat, 0, 3.7, 0, 0.05));
    t.add(makePixelProp(2.2, 1.4, 2.2, marigoldMatDecor, 0, 5.1, 0, 0.04));
    outsideGroup.add(t);
    colliders.push({ room: 'outside', minX: x - 0.75, maxX: x + 0.75, minZ: z - 0.75, maxZ: z + 0.75 });
  };
  [
    [-28, -22], [28, -22], [-28, 28], [28, 28],
    [-46, 30], [46, 30], [-18, 48], [18, 48],
    [-58, 72], [58, 72],
  ].forEach(([tx, tz]) => addPixelTree(tx, tz));

  addBannerRow(outsideGroup, -32, -26, 32, -26, 6.8, 18);
  addBannerRow(outsideGroup, -78, 8, -42, 8, 6.4, 12);
  addBannerRow(outsideGroup, 42, 8, 78, 8, 6.4, 12);
  addBannerRow(outsideGroup, -54, 72, 54, 72, 6.6, 22);

  // Pixelated Pre-Boss Courtyard Cracks + Expanding Molten Lava Floor (Outside Courtyard)
  const shockwaveTex = createPixelPropTexture('shockwave_ring');
  const crackBeamTex = createPixelPropTexture('crack_beam');
  const preBossGuideGroup = new THREE.Group();
  preBossGuideGroup.position.set(0, 0.05, -20);
  preBossGuideGroup.visible = false;
  const preBossBeams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 9.5),
      new THREE.MeshBasicMaterial({
        map: crackBeamTex,
        color: 0xfbbf24,
        transparent: true,
        alphaTest: 0.25,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(Math.cos(ang) * 5.2, 0.06, Math.sin(ang) * 5.2);
    beam.rotation.z = -ang + Math.PI / 2;
    preBossGuideGroup.add(beam);
    preBossBeams.push(beam);
  }
  const preBossPulseRing = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2),
    new THREE.MeshBasicMaterial({
      map: shockwaveTex,
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  preBossPulseRing.rotation.x = -Math.PI / 2;
  preBossPulseRing.position.y = 0.08;
  preBossGuideGroup.add(preBossPulseRing);
  outsideGroup.add(preBossGuideGroup);

  const plazaFloorCracksGroup = new THREE.Group();
  plazaFloorCracksGroup.position.set(0, 0.06, -21);
  plazaFloorCracksGroup.visible = false;
  const plazaCrackSlabs: PlazaCrackSlab[] = [];
  const plazaCrackFissures: THREE.Mesh[] = [];
  const plazaCrackEmbers: THREE.Mesh[] = [];

  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const r = 4.2;
    const sx = Math.cos(ang) * r;
    const sz = Math.sin(ang) * r;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 2.2), cobbleMat);
    slab.position.set(sx, 0.04, sz);
    slab.rotation.y = ang;
    plazaFloorCracksGroup.add(slab);
    plazaCrackSlabs.push({
      mesh: slab,
      baseX: sx,
      baseY: 0.04,
      baseZ: sz,
      dirX: Math.cos(ang),
      dirZ: Math.sin(ang),
      tiltAxisX: Math.sin(ang),
      tiltAxisZ: -Math.cos(ang),
      phase: i * 0.65,
    });

    const fissure = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 12.0),
      new THREE.MeshBasicMaterial({
        map: crackBeamTex,
        color: 0xf97316,
        transparent: true,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fissure.rotation.x = -Math.PI / 2;
    fissure.position.set(Math.cos(ang) * 5.2, 0.08, Math.sin(ang) * 5.2);
    fissure.rotation.z = -ang + Math.PI / 2;
    plazaFloorCracksGroup.add(fissure);
    plazaCrackFissures.push(fissure);

    const ember = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.65),
      new THREE.MeshBasicMaterial({
        map: createPixelPropTexture('flame_particle'),
        color: 0xfef08a,
        transparent: true,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
      })
    );
    ember.position.set(Math.cos(ang + 0.3) * 3.8, 0.6, Math.sin(ang + 0.3) * 3.8);
    plazaFloorCracksGroup.add(ember);
    plazaCrackEmbers.push(ember);
  }
  const lavaFloodPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshBasicMaterial({
      map: lavaPoolTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  lavaFloodPlane.rotation.x = -Math.PI / 2;
  lavaFloodPlane.position.y = 0.04;
  lavaFloodPlane.scale.setScalar(0.01);
  const lavaFloodInner = new THREE.Mesh(
    new THREE.PlaneGeometry(29, 29),
    new THREE.MeshBasicMaterial({
      map: lavaPoolTex,
      color: 0xfef08a,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  lavaFloodInner.rotation.x = -Math.PI / 2;
  lavaFloodInner.position.y = 0.07;
  lavaFloodInner.scale.setScalar(0.01);
  plazaFloorCracksGroup.add(lavaFloodPlane, lavaFloodInner);
  outsideGroup.add(plazaFloorCracksGroup);

  // ============================================================================
  // ROOM 2: 'hallway' — SCHOOL MAIN HALLWAY (x: 262..338, z: -9.2..9.2)
  // ============================================================================
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(76, 18.4), hallwayFloorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(300, 0, 0);
  hallFloor.receiveShadow = true;
  hallwayGroup.add(hallFloor);

  const addOneWayWall = (
    parent: THREE.Group,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY: number,
    mat: THREE.Material
  ) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    plane.position.set(x, y, z);
    plane.rotation.y = rotY;
    plane.receiveShadow = true;
    parent.add(plane);
  };

  // One-way inward-facing hallway walls (culled automatically if camera orbits behind a wall)
  addOneWayWall(hallwayGroup, 76.4, 7.2, 300, 3.6, -9.2, 0, hallwayWallMat); // North
  addOneWayWall(hallwayGroup, 76.4, 7.2, 300, 3.6, 9.2, Math.PI, hallwayWallMat); // South
  addOneWayWall(hallwayGroup, 18.4, 7.2, 262.0, 3.6, 0, Math.PI / 2, hallwayWallMat); // West
  addOneWayWall(hallwayGroup, 18.4, 7.2, 338.0, 3.6, 0, -Math.PI / 2, hallwayWallMat); // East
  // Low floor baseboards for crisp room perimeter silhouette
  hallwayGroup.add(makePixelProp(76.6, 0.36, 0.28, darkWoodMat, 300, 0.18, -9.25, 0.03));
  hallwayGroup.add(makePixelProp(76.6, 0.36, 0.28, darkWoodMat, 300, 0.18, 9.25, 0.03));
  hallwayGroup.add(makePixelProp(0.28, 0.36, 18.6, darkWoodMat, 261.95, 0.18, 0, 0.03));
  hallwayGroup.add(makePixelProp(0.28, 0.36, 18.6, darkWoodMat, 338.05, 0.18, 0, 0.03));

  // Lockers between North Classroom Doors + Trophy Case
  [281, 299, 317].forEach((lx) => {
    for (let k = -2; k <= 2; k++) {
      hallwayGroup.add(makePixelProp(1.25, 3.6, 0.95, lockerMat, lx + k * 1.35, 1.8, -8.5, 0.04));
    }
    colliders.push({ room: 'hallway', minX: lx - 3.6, maxX: lx + 3.6, minZ: -9.2, maxZ: -7.8 });
  });
  const hallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 1.8),
    new THREE.MeshBasicMaterial({ map: createSignTexture('CLASSROOM CORRIDOR', 'PERIODS 1 - 6', '#8B5CF6', maxAnisotropy) })
  );
  hallSign.position.set(300, 5.2, -9.08);
  hallwayGroup.add(hallSign);
  // One-way ceiling (visible when looking up from inside, culled when camera looks down from above)
  const hallCeiling = new THREE.Mesh(new THREE.PlaneGeometry(76.4, 18.8), ceilingMat);
  hallCeiling.rotation.x = Math.PI / 2;
  hallCeiling.position.set(300, 7.22, 0);
  hallwayGroup.add(hallCeiling);
  addBannerRow(hallwayGroup, 266, -7.2, 334, -7.2, 6.4, 18);

  // ============================================================================
  // ROOMS 3..8: SIX ISOLATED SUBJECT CLASSROOMS
  // ============================================================================
  const buildClassroomShell = (
    room: SubjectId,
    cx: number,
    cz: number,
    w: number,
    d: number,
    boardTitle: string,
    hasDesks = true
  ) => {
    const g = roomGroups.get(room)!;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), oakFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;
    g.add(floor);

    const wallH = room === 'math' ? 16.0 : 7.4;
    // One-way inward-facing classroom walls (invisible from behind so walls NEVER block camera or gameplay!)
    addOneWayWall(g, w, wallH, cx, wallH / 2, cz - d / 2, 0, classroomWallMat); // North
    addOneWayWall(g, w, wallH, cx, wallH / 2, cz + d / 2, Math.PI, classroomWallMat); // South
    addOneWayWall(g, d, wallH, cx - w / 2, wallH / 2, cz, Math.PI / 2, classroomWallMat); // West
    addOneWayWall(g, d, wallH, cx + w / 2, wallH / 2, cz, -Math.PI / 2, classroomWallMat); // East

    // Low perimeter baseboards for grounding
    g.add(makePixelProp(w + 0.4, 0.36, 0.28, darkWoodMat, cx, 0.18, cz - d / 2 - 0.08, 0.03));
    g.add(makePixelProp(w + 0.4, 0.36, 0.28, darkWoodMat, cx, 0.18, cz + d / 2 + 0.08, 0.03));
    g.add(makePixelProp(0.28, 0.36, d + 0.4, darkWoodMat, cx - w / 2 - 0.08, 0.18, cz, 0.03));
    g.add(makePixelProp(0.28, 0.36, d + 0.4, darkWoodMat, cx + w / 2 + 0.08, 0.18, cz, 0.03));

    // One-way classroom ceiling (visible when looking up, invisible from above)
    const roomCeiling = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.4, d + 0.4), ceilingMat);
    roomCeiling.rotation.x = Math.PI / 2;
    roomCeiling.position.set(cx, wallH + 0.04, cz);
    g.add(roomCeiling);

    // North Chalkboard
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(13.5, w * 0.42), 4.4),
      new THREE.MeshBasicMaterial({ map: createChalkboardTexture(boardTitle) })
    );
    board.position.set(cx, 4.0, cz - d / 2 + 0.08);
    g.add(board);

    // Side Windows
    [-1, 1].forEach((side) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.0), windowMat);
      win.position.set(cx + side * (w / 2 - 0.08), 4.1, cz);
      win.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(win);
    });

    addBannerRow(
      g,
      cx - w / 2 + 2,
      cz - d / 2 + 1.5,
      cx + w / 2 - 2,
      cz - d / 2 + 1.5,
      room === 'math' ? 14.5 : 6.6,
      12
    );

    if (hasDesks) {
      const offsets: Array<[number, number]> = [
        [-7.5, -2.0],
        [7.5, -2.0],
        [-7.5, 4.2],
        [7.5, 4.2],
      ];
      offsets.forEach(([ox, oz]) => {
        const dx = cx + ox;
        const dz = cz + oz;
        const dg = new THREE.Group();
        dg.position.set(dx, 0, dz);
        dg.add(makePixelProp(2.1, 0.16, 1.25, woodDeskMat, 0, 1.02, 0, 0.04));
        dg.add(makePixelProp(0.14, 0.94, 0.14, deskFrameMat, -0.88, 0.47, -0.46, 0.02));
        dg.add(makePixelProp(0.14, 0.94, 0.14, deskFrameMat, 0.88, 0.47, -0.46, 0.02));
        dg.add(makePixelProp(0.14, 0.94, 0.14, deskFrameMat, -0.88, 0.47, 0.46, 0.02));
        dg.add(makePixelProp(0.14, 0.94, 0.14, deskFrameMat, 0.88, 0.47, 0.46, 0.02));
        dg.add(makePixelProp(0.7, 0.06, 0.52, paperMat, -0.25, 1.13, 0.05, 0.02));
        dg.add(makePixelProp(1.05, 0.12, 0.95, darkWoodMat, 0, 0.56, 1.05, 0.03));
        dg.add(makePixelProp(1.05, 0.82, 0.14, darkWoodMat, 0, 1.02, 1.46, 0.03));
        g.add(dg);
        colliders.push({ room, minX: dx - 1.15, maxX: dx + 1.15, minZ: dz - 0.72, maxZ: dz + 1.55 });
      });
    }
    return g;
  };

  const mathGroup = buildClassroomShell('math', 300, -139, 88, 38, 'PERIOD 1 · DON CEMPA GRAPH', false);
  const englishGroup = buildClassroomShell('english', 440, -140, 32, 28, 'PERIOD 2 · MEMORY CHRONICLE');
  const chemGroup = buildClassroomShell('chemistry', 560, -140, 32, 28, 'PERIOD 3 · AVATAR ANATOMY');
  const frenchGroup = buildClassroomShell('french', 680, -140, 32, 28, 'PERIOD 4 · LE JOUR DES MORTS');
  const germanGroup = buildClassroomShell('german', 800, -140, 32, 28, 'PERIOD 5 · DAS BUNTE INTERVIEW');
  const socialGroup = buildClassroomShell('social_studies', 920, -140, 32, 28, 'PERIOD 6 · MEXICO HERITAGE');

  // Build All Door Portals in their respective rooms (all classrooms unlocked from the start!)
  DOOR_PORTALS.forEach((portal) => {
    const parent = roomGroups.get(portal.fromRoom)!;
    buildDoorPortal(portal, parent, false);
  });

  // Subject Station Props & Teacher Beacon Rings (strictly inside each room!)
  const bookshelfMat = new THREE.MeshBasicMaterial({ map: createBookshelfTexture() });
  const earthMat = new THREE.MeshStandardMaterial({
    map: createEarthGlobeTexture(maxAnisotropy),
    roughness: 0.45,
  });

  NPC_PROFILES.forEach((npc) => {
    const rGroup = roomGroups.get(npc.id)!;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.05, 16),
      new THREE.MeshBasicMaterial({
        color: npc.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(npc.position.x, 0.04, npc.position.z);
    rGroup.add(ring);
    beaconRings.set(npc.id, ring);

    if (npc.id === 'english') {
      const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(11.0, 8.2),
        new THREE.MeshStandardMaterial({
          map: createPetalCarpetTexture('#F43F5E', maxAnisotropy),
          roughness: 0.9,
        })
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(440, 0.02, -146.5);
      englishGroup.add(rug);

      [430.5, 449.5].forEach((bx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 1.1), bookshelfMat);
        shelf.position.set(bx, 2.2, -152.6);
        englishGroup.add(shelf);
        colliders.push({ room: 'english', minX: bx - 2.0, maxX: bx + 2.0, minZ: -153.3, maxZ: -151.9 });
      });

      const table = new THREE.Group();
      table.position.set(440, 0, -149.8);
      table.add(makePixelProp(3.6, 0.95, 1.5, darkWoodMat, 0, 0.475, 0, 0.05));
      table.add(makePixelProp(1.0, 0.16, 0.72, paperMat, 0, 1.04, 0, 0.03));
      englishGroup.add(table);
      exhibitGroups.set('english', table);
      colliders.push({ room: 'english', minX: 438.0, maxX: 442.0, minZ: -150.7, maxZ: -148.9 });
    } else if (npc.id === 'social_studies') {
      const worldMapBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 4.0),
        new THREE.MeshBasicMaterial({ map: createWorldMapBoardTexture() })
      );
      worldMapBoard.position.set(930.2, 4.2, -153.92);
      socialGroup.add(worldMapBoard);

      const geoGroup = new THREE.Group();
      geoGroup.position.set(920, 0, -149.8);
      geoGroup.add(makePixelProp(3.6, 0.96, 1.5, darkWoodMat, 0, 0.48, 0, 0.05));
      const stand = makePixelProp(0.24, 0.52, 0.24, trimGoldMat, 0, 1.22, 0, 0.03);
      const globe = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), earthMat);
      globe.position.set(0, 1.95, 0);
      globe.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.22, 1.22), _inkOutlineMat));
      geoGroup.add(stand, globe);
      socialGroup.add(geoGroup);
      exhibitGroups.set('social_studies', geoGroup);
      colliders.push({ room: 'social_studies', minX: 918.1, maxX: 921.9, minZ: -150.7, maxZ: -148.9 });
    } else if (npc.id === 'french') {
      const fGroup = new THREE.Group();
      fGroup.position.set(680, 0, -149.8);
      fGroup.add(makePixelProp(4.6, 0.92, 1.6, darkWoodMat, 0, 0.46, 0, 0.05));
      fGroup.add(makePixelProp(0.55, 1.35, 0.55, trimGoldMat, 0, 1.6, 0, 0.04));
      fGroup.add(makePixelProp(0.32, 0.45, 0.32, marigoldMatDecor, -1.4, 1.15, 0, 0.03));
      frenchGroup.add(fGroup);
      exhibitGroups.set('french', fGroup);
      colliders.push({ room: 'french', minX: 677.6, maxX: 682.4, minZ: -150.7, maxZ: -148.9 });
    } else if (npc.id === 'chemistry') {
      const labGroup = new THREE.Group();
      labGroup.position.set(560, 0, -149.8);
      labGroup.add(makePixelProp(5.2, 0.96, 1.8, deskFrameMat, 0, 0.48, 0, 0.05));
      const flaskMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const orangeFlask = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      labGroup.add(makePixelProp(0.45, 0.65, 0.45, flaskMat, -1.2, 1.28, 0, 0.03));
      labGroup.add(makePixelProp(0.45, 0.78, 0.45, orangeFlask, 0, 1.35, 0, 0.03));
      labGroup.add(makePixelProp(0.45, 0.58, 0.45, flameMat, 1.2, 1.25, 0, 0.03));
      chemGroup.add(labGroup);
      exhibitGroups.set('chemistry', labGroup);
      colliders.push({ room: 'chemistry', minX: 557.3, maxX: 562.7, minZ: -150.8, maxZ: -148.8 });
    } else if (npc.id === 'german') {
      const gGroup = new THREE.Group();
      gGroup.position.set(800, 0, -149.8);
      gGroup.add(makePixelProp(4.6, 0.92, 1.6, darkWoodMat, 0, 0.46, 0, 0.05));
      const cyanCrystal = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      gGroup.add(makePixelProp(0.6, 0.8, 0.6, cyanCrystal, 0, 1.4, 0, 0.04));
      germanGroup.add(gGroup);
      exhibitGroups.set('german', gGroup);
      colliders.push({ room: 'german', minX: 797.6, maxX: 802.4, minZ: -150.7, maxZ: -148.9 });
    }
  });

  // ============================================================================
  // MATH CLASSROOM SKY-GRAPH CATWALK (x: 266..338.6, z = -134)
  // ============================================================================
  const railTealMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x0f766e,
    emissiveIntensity: 0.55,
  });
  const railGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.55,
  });
  const bridgeDeckMat = new THREE.MeshStandardMaterial({
    map: createPetalCarpetTexture('#F59E0B', maxAnisotropy),
    roughness: 0.72,
  });

  const startX = mathXToWorldX(0);
  const endX = mathXToWorldX(44);
  mathGroup.add(makePixelProp(0.7, 5.2, 0.7, darkWoodMat, startX - 1.2, 2.6, BRIDGE_CENTER_Z - 2.6, 0.05));
  mathGroup.add(makePixelProp(0.7, 5.2, 0.7, darkWoodMat, startX - 1.2, 2.6, BRIDGE_CENTER_Z + 2.6, 0.05));
  mathGroup.add(makePixelProp(0.9, 0.75, 6.2, trimGoldMat, startX - 1.2, 5.4, BRIDGE_CENTER_Z, 0.05));

  const stepMx = 0.65;
  for (let mx = 0; mx < 44; mx += stepMx) {
    const nextMx = Math.min(44, mx + stepMx);
    const x1 = mathXToWorldX(mx);
    const x2 = mathXToWorldX(nextMx);
    const y1 = mathYToWorldY(evalMathPathY(mx));
    const y2 = mathYToWorldY(evalMathPathY(nextMx));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const segLen = Math.hypot(dx, dy);
    const pitch = Math.atan2(dy, dx);
    const seg = MATH_SEGMENTS.find((s) => mx >= s.xMin - 0.01 && mx <= s.xMax + 0.01);
    const railMat = seg?.type === 'parabola' ? railGoldMat : railTealMat;

    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(segLen + 0.12, 0.28, BRIDGE_HALF_WIDTH * 2),
      bridgeDeckMat
    );
    plank.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 0.14, BRIDGE_CENTER_Z);
    plank.rotation.z = pitch;
    plank.receiveShadow = true;
    mathGroup.add(plank);

    [-BRIDGE_HALF_WIDTH + 0.14, BRIDGE_HALF_WIDTH - 0.14].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.22, 0.18), railMat);
      rail.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 0.22, BRIDGE_CENTER_Z + rz);
      rail.rotation.z = pitch;
      mathGroup.add(rail);
    });
  }

  const altarY = mathYToWorldY(14);
  mathGroup.add(makePixelProp(5.6, 0.45, 7.2, darkWoodMat, endX + 2.4, altarY - 0.22, BRIDGE_CENTER_Z, 0.06));
  mathGroup.add(makePixelProp(1.2, 1.4, 1.2, trimGoldMat, endX + 3.6, altarY + 0.7, BRIDGE_CENTER_Z, 0.04));

  const axisColorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });
  for (let gx = 0; gx <= 44; gx += 4) {
    const vLine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 12.2, 0.08), axisColorMat);
    vLine.position.set(mathXToWorldX(gx), 6.2, BRIDGE_CENTER_Z - 3.6);
    mathGroup.add(vLine);
  }
  for (let gy = 0; gy <= 16; gy += 4) {
    const hLine = new THREE.Mesh(new THREE.BoxGeometry(74, 0.08, 0.08), axisColorMat);
    hLine.position.set(302.3, mathYToWorldY(gy), BRIDGE_CENTER_Z - 3.6);
    mathGroup.add(hLine);
  }

  const questObjects = new Map<string, WorldQuestObject>();
  QUEST_NODES.forEach((node) => {
    const g = new THREE.Group();
    g.position.set(node.x, node.y, node.z);
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.68),
      new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 0.9,
      })
    );
    core.position.y = 1.45;
    core.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), _inkOutlineMat));
    g.add(core, makePixelProp(0.95, 0.35, 0.95, darkWoodMat, 0, 0.18, 0, 0.03));
    mathGroup.add(g);
    questObjects.set(node.id, { def: node, group: g, coreMesh: core, completed: false });
  });

  // ============================================================================
  // OUTDOOR SIDE QUEST SHRINES (Progressively revealed as Periods are cleared!)
  // ============================================================================
  const sideQuestShrines = new Map<SideQuestId, SideQuestWorldRef>();
  SIDE_QUESTS.forEach((sq) => {
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(sq.x, 0, sq.z);
    shrineGroup.visible = false; // Hidden until player clears prerequisite Period!

    shrineGroup.add(makePixelProp(2.6, 0.55, 2.6, darkWoodMat, 0, 0.275, 0, 0.05));
    shrineGroup.add(makePixelProp(2.1, 0.22, 2.1, trimGoldMat, 0, 0.64, 0, 0.04));

    if (sq.id === 'pinata_mercado') {
      shrineGroup.add(makePixelProp(0.24, 3.4, 0.24, darkWoodMat, -0.9, 2.1, 0, 0.03));
      shrineGroup.add(makePixelProp(1.4, 0.2, 0.2, darkWoodMat, -0.2, 3.7, 0, 0.03));
      shrineGroup.add(
        makePixelProp(
          0.9,
          0.9,
          0.9,
          new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 }),
          0.3,
          2.8,
          0,
          0.04
        )
      );
    } else if (sq.id === 'mariachi_serenata') {
      shrineGroup.add(makePixelProp(0.28, 2.5, 0.28, trimGoldMat, -0.85, 1.85, -0.4, 0.03));
      shrineGroup.add(makePixelProp(0.28, 2.5, 0.28, trimGoldMat, 0.85, 1.85, -0.4, 0.03));
      shrineGroup.add(makePixelProp(2.1, 0.35, 0.35, trimGoldMat, 0, 3.2, -0.4, 0.03));
    } else if (sq.id === 'candles_panteon') {
      [-0.75, 0.75].forEach((cx) => {
        shrineGroup.add(makePixelProp(0.32, 1.0, 0.32, waxMat, cx, 1.2, 0, 0.03));
        shrineGroup.add(makePixelProp(0.18, 0.28, 0.18, flameMat, cx, 1.86, 0, 0));
      });
    } else {
      shrineGroup.add(makePixelProp(1.35, 0.85, 0.95, woodDeskMat, 0, 1.12, 0, 0.04));
      shrineGroup.add(makePixelProp(0.26, 0.34, 1.02, trimGoldMat, 0, 1.18, 0, 0.03));
    }

    const beaconColor = new THREE.Color(sq.accentColor);
    const beaconMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.64, 0.64),
      new THREE.MeshStandardMaterial({
        color: beaconColor,
        emissive: beaconColor,
        emissiveIntensity: 0.85,
      })
    );
    beaconMesh.position.y = 2.6;
    beaconMesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.74), _inkOutlineMat));
    shrineGroup.add(beaconMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.85, 2.2, 12),
      new THREE.MeshBasicMaterial({
        color: sq.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.07;
    shrineGroup.add(ringMesh);

    const npcRig = createRobloxAvatar(
      {
        id: `sq_${sq.id}`,
        skinColor: '#FAF5EE',
        torsoColor: sq.npcColors.torso,
        accentColor: sq.npcColors.accent,
        pantsColor: sq.npcColors.pants,
        shoeColor: '#292524',
        outfitStyle: sq.npcStyle,
        isSkull: true,
      },
      maxAnisotropy
    );
    npcRig.root.position.set(-2.3, 0, -0.6);
    npcRig.root.rotation.y = sq.facingYaw;
    shrineGroup.add(npcRig.root);

    const lblTex = createNpcLabelTexture(sq.npcName, sq.title, sq.accentColor);
    const lbl = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: lblTex, transparent: true, depthWrite: false })
    );
    lbl.position.set(-2.3, 3.2, -0.6);
    lbl.scale.set(3.8, 0.85, 1);
    shrineGroup.add(lbl);
    roomLabels.push({ room: 'outside', sprite: lbl, sideQuestId: sq.id });

    outsideGroup.add(shrineGroup);
    colliders.push({ room: 'outside', minX: sq.x - 1.15, maxX: sq.x + 1.15, minZ: sq.z - 1.15, maxZ: sq.z + 1.15 });

    sideQuestShrines.set(sq.id, {
      def: sq,
      group: shrineGroup,
      beaconMesh,
      ringMesh,
      npcRig,
      labelSprite: lbl,
      completed: false,
      unlocked: false,
    });
  });

  // ============================================================================
  // STROLLING & CHATTING PUEBLO CITIZENS & STUDENTS
  // ============================================================================
  interface AmbientPerson {
    room: RoomId;
    rig: CharacterRig;
    mode: 'stroll' | 'chat';
    x: number;
    z: number;
    yaw: number;
    homeX: number;
    homeZ: number;
    homeYaw: number;
    minX: number;
    maxX: number;
    speed: number;
    talkPhase: number;
    panicVx: number;
    panicVz: number;
  }
  let outsidePanicActive = false;
  const ambientPeople: AmbientPerson[] = [];
  const citizenDefs = [
    { room: 'outside' as RoomId, id: 'cit_1', torso: '#9F1239', accent: '#F59E0B', pants: '#1E1B4B', style: 'coat' as const, mode: 'stroll' as const, x: -12, z: 10, minX: -16, maxX: 16, s: 1.7 },
    { room: 'outside' as RoomId, id: 'cit_2', torso: '#0F766E', accent: '#FCD34D', pants: '#1E293B', style: 'jacket' as const, mode: 'stroll' as const, x: 10, z: -14, minX: -18, maxX: 18, s: -1.4 },
    { room: 'outside' as RoomId, id: 'cit_3', torso: '#4C1D95', accent: '#EC4899', pants: '#1F162E', style: 'poncho' as const, mode: 'chat' as const, x: -14.5, z: -4.5, minX: 0, maxX: 0, s: 0, yaw: 1.1 },
    { room: 'outside' as RoomId, id: 'cit_4', torso: '#1D4ED8', accent: '#34D399', pants: '#0F172A', style: 'hoodie' as const, mode: 'chat' as const, x: -13.0, z: -3.6, minX: 0, maxX: 0, s: 0, yaw: -2.0 },
    { room: 'outside' as RoomId, id: 'cit_5', torso: '#B45309', accent: '#FDE047', pants: '#1E293B', style: 'poncho' as const, mode: 'stroll' as const, x: -7.5, z: -22, minX: -15, maxX: -2, s: 1.5 },
    { room: 'outside' as RoomId, id: 'cit_6', torso: '#BE123C', accent: '#38BDF8', pants: '#0F172A', style: 'coat' as const, mode: 'chat' as const, x: 8.5, z: -21, minX: 0, maxX: 0, s: 0, yaw: -1.3 },
    { room: 'outside' as RoomId, id: 'cit_7', torso: '#047857', accent: '#F472B6', pants: '#1E1B4B', style: 'tunic' as const, mode: 'chat' as const, x: 10.2, z: -20, minX: 0, maxX: 0, s: 0, yaw: 1.7 },
    { room: 'outside' as RoomId, id: 'cit_8', torso: '#6D28D9', accent: '#FBBF24', pants: '#1E293B', style: 'jacket' as const, mode: 'stroll' as const, x: 3.5, z: -10, minX: -10, maxX: 14, s: -1.6 },
    { room: 'hallway' as RoomId, id: 'stu_h1', torso: '#B45309', accent: '#38BDF8', pants: '#292524', style: 'tunic' as const, mode: 'stroll' as const, x: 295, z: 1.2, minX: 274, maxX: 324, s: 1.9 },
    { room: 'hallway' as RoomId, id: 'stu_h2', torso: '#701A75', accent: '#10B981', pants: '#1E1B4B', style: 'coat' as const, mode: 'chat' as const, x: 315, z: -2.5, minX: 0, maxX: 0, s: 0, yaw: -1.4 },
    { room: 'hallway' as RoomId, id: 'stu_h3', torso: '#047857', accent: '#FBBF24', pants: '#1E293B', style: 'jacket' as const, mode: 'chat' as const, x: 316.6, z: -2.2, minX: 0, maxX: 0, s: 0, yaw: 1.6 },
  ];
  citizenDefs.forEach((sd, idx) => {
    const rig = createRobloxAvatar(
      {
        id: sd.id,
        skinColor: idx % 2 === 0 ? '#E6B89C' : '#D49B78',
        torsoColor: sd.torso,
        accentColor: sd.accent,
        pantsColor: sd.pants,
        shoeColor: '#1E1B4B',
        outfitStyle: sd.style,
        isSkull: false,
      },
      maxAnisotropy
    );
    const iyaw = sd.mode === 'chat' ? (sd.yaw ?? 0) : (sd.s > 0 ? Math.PI / 2 : -Math.PI / 2);
    rig.root.position.set(sd.x, 0, sd.z);
    rig.root.rotation.y = iyaw;
    roomGroups.get(sd.room)!.add(rig.root);
    ambientPeople.push({
      room: sd.room,
      rig,
      mode: sd.mode,
      x: sd.x,
      z: sd.z,
      yaw: iyaw,
      homeX: sd.x,
      homeZ: sd.z,
      homeYaw: iyaw,
      minX: sd.minX,
      maxX: sd.maxX,
      speed: sd.s,
      talkPhase: idx * 1.4,
      panicVx: 0,
      panicVz: 0,
    });
  });

  // ============================================================================
  // COLLECTIBLE MARIGOLDS ACROSS OPEN WORLD, HALLWAY & MATH CATWALK
  // ============================================================================
  const marigolds: MarigoldItem[] = [];
  let idx = 0;
  [4, 8, 11, 14, 17, 22, 28, 34, 40, 44].forEach((mx) => {
    const wy = mathYToWorldY(evalMathPathY(mx)) + 0.85;
    marigolds.push({
      id: idx++,
      room: 'math',
      position: new THREE.Vector3(mathXToWorldX(mx), wy, BRIDGE_CENTER_Z),
      collected: false,
    });
  });
  [
    // Outside campus & barrios
    [-14, 10], [14, 10], [-14, -14], [14, -14], [0, -24],
    [-46, 16], [-56, 26], [46, 16], [56, 26],
    [0, 44], [0, 62], [-28, 82], [28, 82], [-50, 92], [50, 92],
  ].forEach(([mx, mz]) => {
    marigolds.push({ id: idx++, room: 'outside', position: new THREE.Vector3(mx, 0.9, mz), collected: false });
  });
  [
    // Hallway blooms
    [276, 0], [292, 0], [308, 0], [324, 0],
  ].forEach(([mx, mz]) => {
    marigolds.push({ id: idx++, room: 'hallway', position: new THREE.Vector3(mx, 0.9, mz), collected: false });
  });

  const dummy = new THREE.Object3D();
  const marigoldBaseGeo = new THREE.DodecahedronGeometry(0.4, 0).toNonIndexed();
  const marigoldCrownGeo = new THREE.DodecahedronGeometry(0.26, 0).toNonIndexed();
  marigoldCrownGeo.translate(0, 0.2, 0);
  const marigoldRuffleGeo = new THREE.TorusGeometry(0.32, 0.12, 6, 10).toNonIndexed();
  marigoldRuffleGeo.rotateX(Math.PI / 2);
  marigoldRuffleGeo.translate(0, -0.05, 0);
  const marigoldGeo =
    mergeGeometries([marigoldBaseGeo, marigoldCrownGeo, marigoldRuffleGeo]) ?? marigoldBaseGeo;

  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  const marigoldInstanced = new THREE.InstancedMesh(marigoldGeo, marigoldMat, marigolds.length);
  marigoldInstanced.frustumCulled = false;
  marigolds.forEach((m, i) => {
    dummy.position.copy(m.position);
    dummy.scale.set(1, 0.78, 1);
    dummy.updateMatrix();
    marigoldInstanced.setMatrixAt(i, dummy.matrix);
  });
  marigoldInstanced.instanceMatrix.needsUpdate = true;
  scene.add(marigoldInstanced);

  const ffCount = 110;
  const ffPos = new Float32Array(ffCount * 3);
  const ffCol = new Float32Array(ffCount * 3);
  const ffPalette = [new THREE.Color(0xfef08a), new THREE.Color(0xfbbf24), new THREE.Color(0xf472b6)];
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 140;
    ffPos[i * 3 + 1] = 1.4 + Math.random() * 6.0;
    ffPos[i * 3 + 2] = (Math.random() - 0.5) * 140 + 20;
    const c = ffPalette[i % ffPalette.length];
    ffCol[i * 3] = c.r;
    ffCol[i * 3 + 1] = c.g;
    ffCol[i * 3 + 2] = c.b;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('color', new THREE.BufferAttribute(ffCol, 3));
  const fireflies = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, opacity: 0.78 })
  );
  outsideGroup.add(fireflies);

  let lastPeriodIdx = -1;

  return {
    roomGroups,
    colliders,
    marigolds,
    marigoldInstanced,
    exhibitGroups,
    beaconRings,
    questObjects,
    sideQuestShrines,
    doorVisuals,
    altarFlameGroup,
    altarLight,
    preBossGuideGroup,
    preBossBeams,
    preBossPulseRing,
    schoolRoofBreakGroup,
    schoolRoofSlabs,
    schoolRoofGlow,
    plazaFloorCracksGroup,
    plazaCrackSlabs,
    plazaCrackFissures,
    plazaCrackEmbers,
    lavaFloodPlane,
    lavaFloodInner,
    fireflies,
    papelBanners,
    roomLabels,
    skyDome,
    setActiveRoom: (room: RoomId) => {
      roomGroups.forEach((grp, id) => {
        grp.visible = id === room;
      });
    },
    updateProgressVisuals: (completedIds: Set<SubjectId>, completedSideQuests: Set<SideQuestId>) => {
      doorVisuals.forEach((dv) => {
        const req = dv.portal.requiredSubjectId;
        if (!req) return;
        const orderIdx = SUBJECT_UNLOCK_ORDER.indexOf(req);
        const done = completedIds.has(req);
        const stateKey = done ? 'done' : 'open';
        if (dv.lastStateKey === stateKey) return;
        dv.lastStateKey = stateKey;

        const accent = done ? '#10B981' : dv.portal.accentColor;
        dv.frameGlowMat.color.set(accent);
        dv.panelMat.color.set(done ? 0x065f46 : 0x7c2d12);

        const title = `PERIOD ${dv.portal.periodNumber ?? orderIdx + 1}`;
        const sub = done ? 'TEACHER CLEARED' : 'ENTER TO CHALLENGE';
        const nextTex = createNpcLabelTexture(title, sub, accent);
        const oldMat = dv.signSprite.material as THREE.SpriteMaterial;
        oldMat.map?.dispose();
        oldMat.map = nextTex;
        oldMat.needsUpdate = true;
      });

      sideQuestShrines.forEach((sq) => {
        const unlocked = completedIds.size >= sq.def.unlockAfterCount;
        sq.unlocked = unlocked;
        sq.group.visible = unlocked;
        sq.completed = completedSideQuests.has(sq.def.id);
      });
    },
    setTimeOfDayProgress: (completedCount: number) => {
      const pIdx =
        completedCount >= 6 ? 3 : completedCount >= 4 ? 2 : completedCount >= 2 ? 1 : 0;
      if (pIdx === lastPeriodIdx) return;
      lastPeriodIdx = pIdx;
      windowMat.map = windowTextures[pIdx];
      windowMat.needsUpdate = true;
      skyMat.color.setHex([0x7dd3fc, 0x38bdf8, 0xfb923c, 0x241247][pIdx]);
    },
    updateBillboards: (cameraPos: THREE.Vector3, activeRoom: RoomId) => {
      if (activeRoom === 'outside') {
        sideQuestShrines.forEach((sq) => {
          if (sq.unlocked) {
            orientRigBillboardToCamera(sq.npcRig, cameraPos);
          }
        });
      }
      for (let i = 0; i < ambientPeople.length; i++) {
        if (ambientPeople[i].room === activeRoom) {
          orientRigBillboardToCamera(ambientPeople[i].rig, cameraPos);
        }
      }
    },
    setOutsidePanicMode: (panic: boolean) => {
      if (panic === outsidePanicActive) return;
      outsidePanicActive = panic;
      for (let i = 0; i < ambientPeople.length; i++) {
        const st = ambientPeople[i];
        if (st.room !== 'outside') continue;
        if (panic) {
          // Sprint away from the erupting school entrance at (0, -32) toward outer barrios & south plaza
          const dx = st.x === 0 ? (i % 2 === 0 ? -1 : 1) : st.x;
          const dz = st.z + 32;
          const len = Math.max(1, Math.hypot(dx, dz));
          const spd = 6.2 + (i % 3) * 0.85;
          st.panicVx = (dx / len) * spd;
          st.panicVz = Math.max(0.45, dz / len) * spd;
        } else {
          st.x = st.homeX;
          st.z = st.homeZ;
          st.yaw = st.homeYaw;
          st.panicVx = 0;
          st.panicVz = 0;
          st.rig.root.position.set(st.x, 0, st.z);
          st.rig.root.rotation.y = st.yaw;
        }
      }
    },
    updateAnimations: (dt: number, elapsed: number, activeRoom: RoomId) => {
      const stepElapsed = Math.floor(elapsed * 12) / 12;

      for (let i = 0; i < ambientPeople.length; i++) {
        const st = ambientPeople[i];
        if (st.room !== activeRoom) continue;
        if (outsidePanicActive && st.room === 'outside') {
          st.x = Math.max(-44, Math.min(44, st.x + st.panicVx * dt));
          st.z = Math.max(-28, Math.min(58, st.z + st.panicVz * dt));
          st.yaw = Math.atan2(st.panicVx, st.panicVz);
          const hop = Math.abs(Math.sin(elapsed * 13 + st.talkPhase)) * 0.24;
          st.rig.root.position.set(st.x, hop, st.z);
          st.rig.root.rotation.y = st.yaw;
          animateCharacterRig(st.rig, dt, 1.0, false, false, elapsed * 1.45);
          // Raised panicked arms waving overhead!
          st.rig.leftArmPivot.rotation.x = -2.45 + Math.sin(elapsed * 14 + st.talkPhase) * 0.35;
          st.rig.rightArmPivot.rotation.x = -2.45 + Math.cos(elapsed * 14 + st.talkPhase) * 0.35;
        } else if (st.mode === 'stroll') {
          st.x += st.speed * dt;
          if (st.x > st.maxX) {
            st.x = st.maxX;
            st.speed = -Math.abs(st.speed);
          } else if (st.x < st.minX) {
            st.x = st.minX;
            st.speed = Math.abs(st.speed);
          }
          st.yaw = st.speed >= 0 ? Math.PI / 2 : -Math.PI / 2;
          st.rig.root.position.set(st.x, 0, st.z);
          st.rig.root.rotation.y = st.yaw;
          animateCharacterRig(st.rig, dt, 0.45, true, false, elapsed);
        } else {
          const talking = Math.sin(elapsed * 1.4 + st.talkPhase) > -0.1;
          animateCharacterRig(st.rig, dt, 0, true, talking, elapsed);
        }
      }

      if (activeRoom === 'outside') {
        sideQuestShrines.forEach((sq, key) => {
          if (!sq.unlocked) return;
          const phase = key.length * 0.8;
          sq.beaconMesh.position.y = 2.6 + Math.sin(stepElapsed * 3 + phase) * 0.22;
          sq.beaconMesh.rotation.y = stepElapsed * 1.4;
          sq.beaconMesh.rotation.x = stepElapsed * 0.9;
          applyRandomizedNpcIdle(sq.npcRig, dt, elapsed + phase, false);
        });
      }
    },
  };
}
