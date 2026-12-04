import * as THREE from 'three';
import { addInkOutline, createToonMaterial } from './celShading';
import {
  createBossSpriteAtlas,
  createPixelPropTexture,
  createSkeletonMinionAtlas,
} from './pixelSprites';
import { createRunicObsidianTexture } from './textures';

export interface MexicanSwordRig {
  root: THREE.Group;
  flameGroup: THREE.Group;
  bladeMesh: THREE.Mesh;
  flameLight: THREE.PointLight;
  flameHalo: THREE.Mesh;
}

export interface FloorSlab {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVz: number;
  basePos: THREE.Vector3;
  baseRotY: number;
}

export interface RockPlatform {
  group: THREE.Group;
  x: number;
  z: number;
  radius: number;
  restY: number;
  bobPhase: number;
  offsetY: number;
  velY: number;
  tiltX: number;
  tiltZ: number;
  velTiltX: number;
  velTiltZ: number;
  steppedOn: boolean;
}

export type FireParticleKind = 'flame' | 'spark' | 'soul' | 'lava' | 'crimsonTrail' | 'ash';

interface FireParticle {
  active: boolean;
  kind: FireParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ay: number;
  drag: number;
  life: number;
  maxLife: number;
  baseScale: number;
  phase: number;
}

export class FirePhysicsSystem {
  public readonly mesh: THREE.InstancedMesh;
  private particles: FireParticle[] = [];
  private cursor = 0;
  private readonly count: number;
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly targetLook = new THREE.Vector3();

  constructor(maxParticles = 420) {
    this.count = maxParticles;
    const flameTex = createPixelPropTexture('flame_particle');
    const geo = new THREE.PlaneGeometry(0.58, 0.58);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: flameTex,
      transparent: true,
      alphaTest: 0.4,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false,
        kind: 'flame',
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ay: 10,
        drag: 0.96,
        life: 0,
        maxLife: 1,
        baseScale: 1,
        phase: Math.random() * Math.PI * 2,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(0xfbbf24));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public clear() {
    for (let i = 0; i < this.count; i++) {
      this.particles[i].active = false;
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private spawnOne(
    kind: FireParticleKind,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    ay: number,
    drag: number,
    maxLife: number,
    baseScale: number
  ) {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.count;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.ay = ay;
    p.drag = drag;
    p.life = 0;
    p.maxLife = maxLife;
    p.baseScale = baseScale;
    p.phase = Math.random() * Math.PI * 2;
  }

  public emitSwordFlame(
    hiltWorld: THREE.Vector3,
    tipWorld: THREE.Vector3,
    swingBoost = 1,
    count = 6
  ) {
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      const px = THREE.MathUtils.lerp(hiltWorld.x, tipWorld.x, t) + (Math.random() - 0.5) * 0.22;
      const py = THREE.MathUtils.lerp(hiltWorld.y, tipWorld.y, t) + (Math.random() - 0.5) * 0.22;
      const pz = THREE.MathUtils.lerp(hiltWorld.z, tipWorld.z, t) + (Math.random() - 0.5) * 0.22;
      const isSpark = Math.random() < (swingBoost > 1.5 ? 0.45 : 0.22);
      if (isSpark) {
        this.spawnOne(
          'spark',
          px,
          py,
          pz,
          (Math.random() - 0.5) * 4.5 * swingBoost,
          2.2 + Math.random() * 4.2,
          (Math.random() - 0.5) * 4.5 * swingBoost,
          -22,
          0.95,
          0.35 + Math.random() * 0.35,
          0.55 + Math.random() * 0.45
        );
      } else {
        this.spawnOne(
          'flame',
          px,
          py,
          pz,
          (Math.random() - 0.5) * 1.4,
          2.6 + Math.random() * 3.4,
          (Math.random() - 0.5) * 1.4,
          12.5,
          0.93,
          0.28 + Math.random() * 0.3,
          (0.85 + Math.random() * 0.75) * Math.min(1.5, 0.9 + swingBoost * 0.2)
        );
      }
    }
  }

  public emitBurst(
    x: number,
    y: number,
    z: number,
    kind: FireParticleKind,
    count: number,
    speedMin: number,
    speedMax: number,
    scale = 1.0
  ) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const elev = Math.random() * Math.PI * 0.58;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const vx = Math.cos(theta) * Math.cos(elev) * spd;
      const vy = Math.sin(elev) * spd + (kind === 'flame' ? 2.5 : 4.2);
      const vz = Math.sin(theta) * Math.cos(elev) * spd;
      const ay = kind === 'flame' ? 14 : kind === 'soul' ? 8.5 : kind === 'ash' ? 4.2 : -24;
      const maxLife = kind === 'flame' ? 0.58 + Math.random() * 0.45 : kind === 'ash' ? 0.9 + Math.random() * 0.6 : 0.65 + Math.random() * 0.55;
      this.spawnOne(kind, x, y, z, vx, vy, vz, ay, 0.96, maxLife, scale * (0.75 + Math.random() * 0.65));
    }
  }

  public emitAscensionSpiral(x: number, y: number, z: number, elapsed: number, count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = elapsed * 9 + (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const rad = 0.6 + Math.random() * 2.2;
      const px = x + Math.cos(ang) * rad;
      const pz = z + Math.sin(ang) * rad;
      const tangentX = -Math.sin(ang) * 5.2;
      const tangentZ = Math.cos(ang) * 5.2;
      this.spawnOne(
        i % 3 === 0 ? 'flame' : 'soul',
        px,
        y + Math.random() * 1.4,
        pz,
        tangentX,
        7.5 + Math.random() * 6.5,
        tangentZ,
        9.5,
        0.96,
        0.65 + Math.random() * 0.5,
        0.9 + Math.random() * 0.9
      );
    }
  }

  public emitLavaSplash(x: number, y: number, z: number, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      this.spawnOne(
        'lava',
        x + (Math.random() - 0.5) * 0.9,
        y,
        z + (Math.random() - 0.5) * 0.9,
        Math.cos(ang) * spd,
        6.5 + Math.random() * 8.5,
        Math.sin(ang) * spd,
        -26,
        0.97,
        0.55 + Math.random() * 0.45,
        0.85 + Math.random() * 0.75
      );
    }
  }

  public update(dt: number, elapsed: number, floorY = -1.1, camQuat?: THREE.Quaternion) {
    const dragPow = Math.pow(0.92, dt * 60);
    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      // Curl turbulence + buoyancy/gravity
      if (p.kind === 'flame' || p.kind === 'soul' || p.kind === 'ash') {
        p.vx += Math.sin(elapsed * 8.5 + p.y * 1.3 + p.phase) * 9.5 * dt;
        p.vz += Math.cos(elapsed * 7.8 + p.x * 1.1 + p.phase) * 9.5 * dt;
      }
      p.vy += p.ay * dt;
      p.vx *= dragPow;
      p.vz *= dragPow;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if ((p.kind === 'spark' || p.kind === 'lava') && p.y < floorY) {
        p.y = floorY;
        if (Math.abs(p.vy) > 1.8) {
          p.vy = -p.vy * 0.44;
          p.vx *= 0.75;
          p.vz *= 0.75;
        } else {
          p.vy = 0;
        }
      }

      const frac = p.life / p.maxLife;
      const shrink = frac < 0.2 ? 0.65 + (frac / 0.2) * 0.55 : Math.max(0.02, 1.2 * (1 - frac));
      const s = p.baseScale * shrink;

      this.dummy.position.set(p.x, p.y, p.z);
      if (camQuat) {
        this.dummy.quaternion.copy(camQuat);
      } else {
        this.dummy.rotation.set(0, 0, 0);
      }
      const squash = p.kind === 'crimsonTrail' ? 1.3 : p.kind === 'spark' ? 0.85 : 1.05;
      this.dummy.scale.set(s * squash, s * squash, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);

      // Blackbody heat gradient per particle type
      if (p.kind === 'soul') {
        if (frac < 0.3) this.color.setHex(0xffffff);
        else if (frac < 0.7) this.color.setHex(0xfef08a);
        else this.color.setHex(0xf59e0b);
      } else if (p.kind === 'ash') {
        if (frac < 0.25) this.color.setHex(0xf97316);
        else if (frac < 0.6) this.color.setHex(0x7c2d12);
        else this.color.setHex(0x3f2e3e);
      } else if (p.kind === 'crimsonTrail') {
        if (frac < 0.25) this.color.setHex(0xffffff);
        else if (frac < 0.65) this.color.setHex(0xef4444);
        else this.color.setHex(0xf97316);
      } else {
        if (frac < 0.18) this.color.setHex(0xfffbeb);
        else if (frac < 0.45) this.color.setHex(0xfacc15);
        else if (frac < 0.75) this.color.setHex(0xf97316);
        else this.color.setHex(0xdc2626);
      }
      this.mesh.setColorAt(i, this.color);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export interface GiantSkeletonRig {
  root: THREE.Group;
  upperPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  heartCore: THREE.Mesh;
  heartRing: THREE.Mesh;
  hitRing: THREE.Mesh;
  grabArmGroup: THREE.Group;
  grabGripCenter: THREE.Group;
  grabFingerPivots: Array<{ knuckle: THREE.Group; tip: THREE.Group }>;
  grabThumbPivot: { knuckle: THREE.Group; tip: THREE.Group };
  spriteBillboard: THREE.Group;
  spriteAtlas: THREE.CanvasTexture;
  spriteMat: THREE.MeshBasicMaterial;
  spriteDirRow: number;
  spriteFrameCol: number;
}

export type SkeletonRole = 'rusher' | 'thrower' | 'brute';

export interface SkeletonMinionRig {
  root: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  shieldMesh?: THREE.Mesh;
  spriteBillboard: THREE.Group;
  spriteAtlas: THREE.CanvasTexture;
  spriteMat: THREE.MeshBasicMaterial;
  spriteDirRow: number;
  spriteFrameCol: number;
  role: SkeletonRole;
  hp: number;
  maxHp: number;
  alive: boolean;
  dying: boolean;
  deathTimer: number;
  groundBounces: number;
  hasShield: boolean;
  guardBroken: boolean;
  attackTimer: number;
  windupTimer: number;
  hurtFlash: number;
  knockVelX: number;
  velY: number;
  knockVelZ: number;
  rotVelX: number;
  rotVelZ: number;
  fallPitch: number;
  fallRoll: number;
  flankBias: number;
  baseScale: number;
  spawnPos: THREE.Vector3;
}

export interface ArenaProjectile {
  root: THREE.Group;
  sprite: THREE.Sprite;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  active: boolean;
  parried: boolean;
  kind: 'bone' | 'meteor';
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  life: number;
}

export interface TelegraphRing {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

export interface PickupOrb {
  root: THREE.Group;
  sprite: THREE.Sprite;
  active: boolean;
  kind: 'heal' | 'fire';
  vy: number;
  life: number;
}

export interface LavaDrop {
  x: number;
  z: number;
  startY: number;
  endY: number;
  y: number;
  speed: number;
  scale: number;
}

export interface BossArenaRefs {
  root: THREE.Group;
  lavaSea: THREE.Mesh;
  lavaFloorMat: THREE.MeshStandardMaterial;
  lavaSeaLight: THREE.PointLight;
  arenaMagmaRim: THREE.Mesh;
  floorSlabs: FloorSlab[];
  rockPlatforms: RockPlatform[];
  rocksGroup: THREE.Group;
  fireSystem: FirePhysicsSystem;
  throwTrailGroup: THREE.Group;
  thronePos: THREE.Vector3;
  pillarCoords: Array<{ x: number; z: number; radius: number }>;
  throneShieldMesh: THREE.Object3D;
  lavaDropsMesh: THREE.InstancedMesh;
  lavaDrops: LavaDrop[];
  lavaFalls: THREE.Mesh[];
  emberPoints: THREE.Points;
  shockwaveMesh: THREE.Mesh;
  bossWaveRing: THREE.Mesh;
  submergeMistRing: THREE.Mesh;
  slashArcGroup: THREE.Group;
  slashArcMat: THREE.MeshBasicMaterial;
  brazierFlames: THREE.Object3D[];
  projectiles: ArenaProjectile[];
  telegraphRings: TelegraphRing[];
  chargeLaneMesh: THREE.Mesh;
  bossStunStars: THREE.Group;
  pickupOrbs: PickupOrb[];
  volcanoCracksGroup: THREE.Group;
  volcanoCrackFloorMat: THREE.MeshBasicMaterial;
  volcanoCrackCoreMat: THREE.MeshBasicMaterial;
  volcanoCrackWallMeshes: THREE.Mesh[];
  volcanoCrackLightShafts: THREE.Mesh[];
  volcanoCrackLight: THREE.PointLight;
  breakoutFlare: THREE.Sprite;
  ascensionBeam: THREE.Group;
  ascensionSunRays: THREE.Group;
  ascensionHalos: THREE.Mesh[];
  ascensionMotes: THREE.Points;
  ascensionLight: THREE.PointLight;
  giantBoss: GiantSkeletonRig;
  minions: SkeletonMinionRig[];
}

export interface DisassembledBone {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  radius: number;
  bounces: number;
  life: number;
  maxLife: number;
}

const ARENA_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const BOSS_DUMMY_GEO = new THREE.BoxGeometry(0.01, 0.01, 0.01);
const BOSS_DUMMY_MAT = new THREE.MeshBasicMaterial({ visible: false });
const BOSS_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x090612,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
});
const _bossWorldPos = new THREE.Vector3();
const _bossWorldQuat = new THREE.Quaternion();
const _bossWorldFwd = new THREE.Vector3();
const ARENA_INK_MAT = new THREE.MeshBasicMaterial({
  color: 0x090612,
  side: THREE.BackSide,
});

function addVoxelInk(mesh: THREE.Mesh, w: number, h: number, d: number, t = 0.03) {
  if (t <= 0) return;
  const out = new THREE.Mesh(ARENA_UNIT_BOX, ARENA_INK_MAT);
  out.scale.set(
    (w + t * 2) / Math.max(0.01, w),
    (h + t * 2) / Math.max(0.01, h),
    (d + t * 2) / Math.max(0.01, d)
  );
  mesh.add(out);
}

function makeArenaVoxel(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  outline = 0.028,
  castShadow = false
): THREE.Mesh {
  const m = new THREE.Mesh(ARENA_UNIT_BOX, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  if (outline > 0) addVoxelInk(m, w, h, d, outline);
  return m;
}

export function spawnSkeletonBoneDisassembly(
  parent: THREE.Group,
  origin: THREE.Vector3,
  scale = 1.34,
  isBoss = false,
  impactDirX = 0,
  impactDirZ = 0
): DisassembledBone[] {
  const skullTex = createPixelPropTexture('bone_skull');
  const ribTex = createPixelPropTexture('bone_rib');
  const femurTex = createPixelPropTexture('bone_femur');
  const emberTex = createPixelPropTexture('bone_ember');

  const specs: Array<{
    tex: THREE.CanvasTexture;
    size: number;
    offY: number;
    offX: number;
    offZ: number;
    radius: number;
  }> = [
    { tex: skullTex, size: 0.72, offY: 1.55, offX: 0, offZ: 0, radius: 0.24 },
    { tex: ribTex, size: 0.64, offY: 1.1, offX: 0, offZ: 0, radius: 0.18 },
    { tex: ribTex, size: 0.58, offY: 0.88, offX: 0, offZ: 0, radius: 0.17 },
    { tex: emberTex, size: 0.55, offY: 1.0, offX: 0, offZ: 0.08, radius: 0.16 },
    { tex: femurTex, size: 0.54, offY: 0.45, offX: -0.2, offZ: 0, radius: 0.14 },
    { tex: femurTex, size: 0.54, offY: 0.45, offX: 0.2, offZ: 0, radius: 0.14 },
    { tex: femurTex, size: 0.5, offY: 1.1, offX: -0.44, offZ: 0, radius: 0.14 },
    { tex: emberTex, size: 0.62, offY: 0.95, offX: 0.48, offZ: 0.16, radius: 0.16 },
  ];

  const countMult = isBoss ? 2 : 1;
  const spawned: DisassembledBone[] = [];

  for (let m = 0; m < countMult; m++) {
    specs.forEach((spec, idx) => {
      const s = isBoss ? scale * 1.15 : scale;
      const mat = new THREE.SpriteMaterial({
        map: spec.tex,
        transparent: true,
        alphaTest: 0.45,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(spec.size * s, spec.size * s, 1);
      sprite.position.set(
        origin.x + spec.offX * s + (Math.random() - 0.5) * 0.45,
        Math.max(0.24, origin.y + spec.offY * s),
        origin.z + spec.offZ * s + (Math.random() - 0.5) * 0.45
      );
      parent.add(sprite);

      const angle = (idx / specs.length) * Math.PI * 2 + Math.random() * 0.85 + m * 0.45;
      const horiz = (isBoss ? 10.5 : 4.8) + Math.random() * (isBoss ? 12.5 : 6.4);
      spawned.push({
        mesh: sprite,
        vx: Math.cos(angle) * horiz + impactDirX * 3.5,
        vy: (isBoss ? 11.5 : 6.2) + Math.random() * (isBoss ? 11.5 : 6.2),
        vz: Math.sin(angle) * horiz + impactDirZ * 3.5,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        radius: spec.radius * s,
        bounces: 0,
        life: 0,
        maxLife: isBoss ? 5.2 : 3.6,
      });
    });
  }

  return spawned;
}

// Crisp 64x64 pixel-grid volcanic lava tile with NearestFilter & #090612 basalt crusts
function createVolcanicLavaTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#C2410C';
  ctx.fillRect(0, 0, size, size);

  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  };

  for (let i = 0; i < 24; i++) {
    const x = ((i * 19) % 56);
    const y = ((i * 29) % 56);
    const s = 6 + (i % 4) * 3;
    px(x, y, s, s, '#F97316');
    px(x + 1, y + 1, s - 3, s - 3, '#FACC15');
    px(x + 2, y + 2, Math.max(2, s - 6), Math.max(2, s - 6), '#FEF08A');
  }

  for (let i = 0; i < 18; i++) {
    const cx = (i * 23 + 3) % 54;
    const cy = (i * 17 + 5) % 54;
    const cw = 4 + (i % 3) * 2;
    const ch = 3 + (i % 2) * 2;
    px(cx - 1, cy - 1, cw + 2, ch + 2, '#090612');
    px(cx, cy, cw, ch, '#2B1821');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

// Crisp 64x64 pixel-grid volcanic rock tiles with magma pixel veins
function createVolcanicRockTexture(_maxAnisotropy: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#090612';
  ctx.fillRect(0, 0, size, size);

  const tiles = ['#3A293C', '#312334', '#261A2A', '#432E47'];
  for (let y = 0; y < 64; y += 8) {
    const shift = ((y / 8) % 2) * 4;
    for (let x = -4; x < 64; x += 8) {
      ctx.fillStyle = tiles[((x + y) / 4 + 8) % tiles.length];
      ctx.fillRect(x + shift + 1, y + 1, 6, 6);
      ctx.fillStyle = '#523C59';
      ctx.fillRect(x + shift + 1, y + 1, 6, 1);
    }
  }
  // Stepped glowing orange pixel magma cracks
  ctx.fillStyle = '#FB923C';
  for (let s = 0; s < 14; s++) {
    ctx.fillRect((s * 5) % 62, (s * 7) % 62, 2, 1);
    ctx.fillRect((s * 5 + 2) % 62, (s * 7 + 1) % 62, 1, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

function createBeveledArmorPlate(w: number, h: number, d: number, _bevel = 0.08): THREE.BoxGeometry {
  return new THREE.BoxGeometry(w, h, d);
}

// Pure 2D Pixel-Art Sprite Mexican Charro Fire Sabre (single flat 2D sprite plane, zero 3D blocks)
export function createMexicanSword(scale = 1): MexicanSwordRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const swordTex = createPixelPropTexture('sword');
  const swordMat = new THREE.MeshBasicMaterial({
    map: swordTex,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });

  // 24x48 pixel sprite -> grip center sits right at local (0, 0, 0), tip extends up along +Y
  const bladeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.98), swordMat);
  bladeMesh.position.set(0, 0.59, 0);
  root.add(bladeMesh);

  // Pure 2D Pixel-Art Marigold Flame Sheath on the exact same 2D plane
  const flameGroup = new THREE.Group();
  flameGroup.visible = false;

  const flameTex = createPixelPropTexture('sword_flame');
  const flameMat = new THREE.MeshBasicMaterial({
    map: flameTex,
    transparent: true,
    alphaTest: 0.25,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const flameHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 2.18), flameMat);
  flameHalo.position.set(0, 0.78, 0.015);
  flameGroup.add(flameHalo);

  const flameLight = new THREE.PointLight(0xff7b1a, 0, 26, 1.35);
  flameLight.position.set(0, 1.15, 0.25);
  flameGroup.add(flameLight);
  root.add(flameGroup);

  return { root, flameGroup, bladeMesh, flameLight, flameHalo };
}

export function setBossSpriteFrame(rig: GiantSkeletonRig, dirRow: number, frameCol: number) {
  const row = Math.max(0, Math.min(3, dirRow));
  const col = Math.max(0, Math.min(4, frameCol));
  if (rig.spriteDirRow === row && rig.spriteFrameCol === col) return;
  rig.spriteDirRow = row;
  rig.spriteFrameCol = col;
  rig.spriteAtlas.offset.set(col * 0.2, 1 - (row + 1) * 0.25);
}

export function orientBossBillboardToCamera(rig: GiantSkeletonRig, cameraPos: THREE.Vector3) {
  if (!rig.root.visible) return;
  rig.root.getWorldPosition(_bossWorldPos);
  const dx = cameraPos.x - _bossWorldPos.x;
  const dz = cameraPos.z - _bossWorldPos.z;
  const camAzimuth = Math.atan2(dx, dz);

  rig.root.getWorldQuaternion(_bossWorldQuat);
  _bossWorldFwd.set(0, 0, 1).applyQuaternion(_bossWorldQuat);
  const rigWorldYaw = Math.atan2(_bossWorldFwd.x, _bossWorldFwd.z);

  rig.spriteBillboard.rotation.set(0, camAzimuth - rigWorldYaw, 0);

  let rel = rigWorldYaw - camAzimuth;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;

  let dirRow = 0;
  if (Math.abs(rel) < Math.PI * 0.28) {
    dirRow = 0;
  } else if (Math.abs(rel) > Math.PI * 0.72) {
    dirRow = 1;
  } else if (rel > 0) {
    dirRow = 3;
  } else {
    dirRow = 2;
  }
  setBossSpriteFrame(rig, dirRow, rig.spriteFrameCol);
}

export function setMinionSpriteFrame(rig: SkeletonMinionRig, dirRow: number, frameCol: number) {
  const row = Math.max(0, Math.min(3, dirRow));
  const col = Math.max(0, Math.min(3, frameCol));
  if (rig.spriteDirRow === row && rig.spriteFrameCol === col) return;
  rig.spriteDirRow = row;
  rig.spriteFrameCol = col;
  rig.spriteAtlas.offset.set(col * 0.25, 1 - (row + 1) * 0.25);
}

export function orientMinionBillboardToCamera(rig: SkeletonMinionRig, cameraPos: THREE.Vector3) {
  if (!rig.root.visible) return;
  rig.root.getWorldPosition(_bossWorldPos);
  const dx = cameraPos.x - _bossWorldPos.x;
  const dz = cameraPos.z - _bossWorldPos.z;
  const camAzimuth = Math.atan2(dx, dz);

  rig.root.getWorldQuaternion(_bossWorldQuat);
  _bossWorldFwd.set(0, 0, 1).applyQuaternion(_bossWorldQuat);
  const rigWorldYaw = Math.atan2(_bossWorldFwd.x, _bossWorldFwd.z);

  rig.spriteBillboard.rotation.set(0, camAzimuth - rigWorldYaw, 0);

  let rel = rigWorldYaw - camAzimuth;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;

  let dirRow = 0;
  if (Math.abs(rel) < Math.PI * 0.28) {
    dirRow = 0;
  } else if (Math.abs(rel) > Math.PI * 0.72) {
    dirRow = 1;
  } else if (rel > 0) {
    dirRow = 3;
  } else {
    dirRow = 2;
  }
  setMinionSpriteFrame(rig, dirRow, rig.spriteFrameCol);
}

// 2.5D Pixel-Sprite Titan: El Rey Calavera (Matches Avatar Pokemon Nuzlocke Pixel Style!)
export function createGiantSkeletonBoss(_maxAnisotropy = 4): GiantSkeletonRig {
  const root = new THREE.Group();

  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 16), BOSS_SHADOW_MAT);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const spriteBillboard = new THREE.Group();
  root.add(spriteBillboard);

  const spriteAtlas = createBossSpriteAtlas();
  const spriteMat = new THREE.MeshBasicMaterial({
    map: spriteAtlas,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 9.6), spriteMat);
  spriteMesh.position.y = 4.75;
  spriteBillboard.add(spriteMesh);

  // Invisible compatibility rig pivots so boss_grab_crush & combat math work cleanly
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-1.12, 3.35, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(1.12, 3.35, 0);
  root.add(leftLegPivot, rightLegPivot);

  const upperPivot = new THREE.Group();
  upperPivot.position.y = 4.05;
  root.add(upperPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-2.18, 1.45, 0.15);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(2.18, 1.45, 0.15);
  upperPivot.add(leftArmPivot, rightArmPivot);

  // Articulated Pixel-Textured Grab Arm & Clawed Obsidian Gauntlet (visible when grabbing & crushing Don Cempa!)
  const grabArmGroup = new THREE.Group();
  grabArmGroup.visible = false;
  leftArmPivot.add(grabArmGroup);

  const armBoneMat = new THREE.MeshBasicMaterial({
    map: createPixelPropTexture('boss_arm_bone'),
  });
  const palmMat = new THREE.MeshBasicMaterial({
    map: createPixelPropTexture('boss_gauntlet_palm'),
  });
  const clawMat = new THREE.MeshBasicMaterial({
    map: createPixelPropTexture('boss_gauntlet_claw'),
  });
  const obsidianCuffMat = new THREE.MeshBasicMaterial({ color: 0x3b334e });

  const upperArmSeg = makeArenaVoxel(0.68, 1.35, 0.68, armBoneMat, 0, -0.68, 0, 0.045);
  const elbowCuff = makeArenaVoxel(0.84, 0.45, 0.84, obsidianCuffMat, 0, -1.42, 0.06, 0.045);
  const forearmSeg = makeArenaVoxel(0.72, 1.25, 0.72, armBoneMat, 0, -2.15, 0.14, 0.045);
  grabArmGroup.add(upperArmSeg, elbowCuff, forearmSeg);

  // Hand pivot rotated +90deg X so when leftArmPivot reaches forward (-90deg X), +Y is world UP and +Z faces camera
  const grabHandPivot = new THREE.Group();
  grabHandPivot.position.set(0, -2.92, 0.22);
  grabHandPivot.rotation.x = Math.PI / 2;
  grabArmGroup.add(grabHandPivot);

  // Giant Obsidian Palm (sits directly BEHIND Don Cempa)
  const palmBackPlate = makeArenaVoxel(1.04, 0.92, 0.24, palmMat, 0, 0, -0.22, 0.045);
  const wristArmor = makeArenaVoxel(0.88, 0.34, 0.56, obsidianCuffMat, 0, -0.52, -0.08, 0.045);
  grabHandPivot.add(palmBackPlate, wristArmor);

  // Exact world grip center where Don Cempa's torso is held between palm (-Z) and fingers (+Z)
  const grabGripCenter = new THREE.Group();
  grabGripCenter.position.set(0, 0.02, 0.16);
  grabHandPivot.add(grabGripCenter);

  // 4 Massive Curled Obsidian-and-Bone Claw Fingers wrapping around Don Cempa from outer palm edge (-X -> +X across +Z)
  const grabFingerPivots: Array<{ knuckle: THREE.Group; tip: THREE.Group }> = [];
  const fingerYs = [0.33, 0.12, -0.09, -0.30];
  fingerYs.forEach((fy, idx) => {
    const knuckle = new THREE.Group();
    knuckle.position.set(-0.48, fy, -0.10);
    const proxW = idx === 3 ? 0.46 : 0.54;
    const proxMesh = makeArenaVoxel(proxW, 0.17, 0.18, clawMat, proxW * 0.48, 0, 0, 0.036);
    knuckle.add(proxMesh);

    const tip = new THREE.Group();
    tip.position.set(proxW * 0.94, 0, 0);
    const distW = idx === 3 ? 0.38 : 0.44;
    const distMesh = makeArenaVoxel(distW, 0.14, 0.15, clawMat, distW * 0.48, 0, 0, 0.034);
    tip.add(distMesh);
    knuckle.add(tip);

    grabHandPivot.add(knuckle);
    grabFingerPivots.push({ knuckle, tip });
  });

  // 1 Massive Opposable Obsidian Thumb curling inward from inner edge (+X -> -X across +Z)
  const thumbKnuckle = new THREE.Group();
  thumbKnuckle.position.set(0.48, 0.16, -0.06);
  const thumbProx = makeArenaVoxel(0.46, 0.21, 0.21, clawMat, -0.22, 0, 0, 0.038);
  thumbKnuckle.add(thumbProx);
  const thumbTip = new THREE.Group();
  thumbTip.position.set(-0.42, 0, 0);
  const thumbDist = makeArenaVoxel(0.36, 0.17, 0.17, clawMat, -0.17, 0, 0, 0.034);
  thumbTip.add(thumbDist);
  thumbKnuckle.add(thumbTip);
  grabHandPivot.add(thumbKnuckle);
  const grabThumbPivot = { knuckle: thumbKnuckle, tip: thumbTip };

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 3.18, 0.15);
  const jawPivot = new THREE.Group();
  const leftEyeGroup = new THREE.Group();
  const rightEyeGroup = new THREE.Group();
  const leftBrow = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
  const rightBrow = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
  headPivot.add(jawPivot, leftEyeGroup, rightEyeGroup, leftBrow, rightBrow);
  upperPivot.add(headPivot);

  const heartCore = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
  const heartRing = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
  upperPivot.add(heartCore, heartRing);

  const hitRing = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 4.45, 24),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  hitRing.rotation.x = -Math.PI / 2;
  hitRing.position.y = 0.06;
  root.add(hitRing);

  return {
    root,
    upperPivot,
    headPivot,
    jawPivot,
    leftEyeGroup,
    rightEyeGroup,
    leftBrow,
    rightBrow,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    heartCore,
    heartRing,
    hitRing,
    grabArmGroup,
    grabGripCenter,
    grabFingerPivots,
    grabThumbPivot,
    spriteBillboard,
    spriteAtlas,
    spriteMat,
    spriteDirRow: 0,
    spriteFrameCol: 0,
  };
}

/**
 * Opens, grips, or blasts wide the articulated obsidian gauntlet claws around Don Cempa.
 * curl: -0.4 (blasted wide open) .. 0 (open reach) .. 1.0 (closed holding) .. 1.2 (crushing squeeze)
 */
export function setBossGrabHandPose(rig: GiantSkeletonRig, curl: number, visible: boolean) {
  rig.grabArmGroup.visible = visible;
  if (!visible) return;
  const c = THREE.MathUtils.clamp(curl, -0.5, 1.3);
  rig.grabFingerPivots.forEach((f, idx) => {
    const spread = (idx - 1.5) * 0.05 * Math.max(0, 1 - c);
    // Negative Y rotation swings +X fingers forward toward +Z and across Don Cempa's front
    f.knuckle.rotation.y = THREE.MathUtils.lerp(0.22, -0.92, c);
    f.knuckle.rotation.z = spread;
    f.tip.rotation.y = THREE.MathUtils.lerp(0.18, -1.05, c);
  });
  // Positive Y rotation swings -X thumb forward toward +Z across the opposite side of Don Cempa
  rig.grabThumbPivot.knuckle.rotation.y = THREE.MathUtils.lerp(-0.24, 0.88, c);
  rig.grabThumbPivot.tip.rotation.y = THREE.MathUtils.lerp(-0.18, 0.96, c);
}

// 2.5D Pixel-Sprite Skeleton Legion Warriors (Rusher, Bone Thrower, Shield Brute)
export function createSkeletonMinion(
  spawnPos: THREE.Vector3,
  index = 0,
  _maxAnisotropy = 4
): SkeletonMinionRig {
  const role: SkeletonRole =
    index % 3 === 1 ? 'thrower' : index % 3 === 2 ? 'brute' : 'rusher';
  const baseScale = role === 'brute' ? 1.56 : role === 'thrower' ? 1.32 : 1.34;
  const maxHp = role === 'brute' ? 4 : 2;
  const hasShield = role === 'brute';

  const root = new THREE.Group();
  root.position.copy(spawnPos);
  root.scale.setScalar(baseScale);

  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.64, 14), BOSS_SHADOW_MAT);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  const spriteBillboard = new THREE.Group();
  root.add(spriteBillboard);

  const spriteAtlas = createSkeletonMinionAtlas(role);
  const spriteMat = new THREE.MeshBasicMaterial({
    map: spriteAtlas,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 2.56), spriteMat);
  spriteMesh.position.y = 1.26;
  spriteBillboard.add(spriteMesh);

  let shieldMesh: THREE.Mesh | undefined;
  if (hasShield) {
    const shieldTex = createPixelPropTexture('shield');
    shieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 1.22),
      new THREE.MeshBasicMaterial({
        map: shieldTex,
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      })
    );
    shieldMesh.position.set(-0.62, 1.18, 0.14);
    spriteBillboard.add(shieldMesh);
  }

  // Invisible compatibility pivots
  const torsoPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  root.add(torsoPivot, headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);

  return {
    root,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    shieldMesh,
    spriteBillboard,
    spriteAtlas,
    spriteMat,
    spriteDirRow: 0,
    spriteFrameCol: 0,
    role,
    hp: maxHp,
    maxHp,
    alive: true,
    dying: false,
    deathTimer: 0,
    groundBounces: 0,
    hasShield,
    guardBroken: false,
    attackTimer: 0.3 + (index % 4) * 0.18,
    windupTimer: 0,
    hurtFlash: 0,
    knockVelX: 0,
    velY: 0,
    knockVelZ: 0,
    rotVelX: 0,
    rotVelZ: 0,
    fallPitch: 0,
    fallRoll: 0,
    flankBias: ((index % 5) - 2) * 0.34,
    baseScale,
    spawnPos: spawnPos.clone(),
  };
}

export function buildVolcanicArena(maxAnisotropy: number): BossArenaRefs {
  const root = new THREE.Group();
  root.visible = false;

  const lavaTex = createVolcanicLavaTexture(maxAnisotropy);
  const rockTex = createVolcanicRockTexture(maxAnisotropy);
  const obsidianTex = createRunicObsidianTexture(maxAnisotropy);

  const lavaFloorMat = new THREE.MeshStandardMaterial({
    map: lavaTex,
    emissive: 0xf97316,
    emissiveMap: lavaTex,
    emissiveIntensity: 1.55,
    roughness: 0.28,
  });
  const lavaSea = new THREE.Mesh(new THREE.CircleGeometry(210, 64), lavaFloorMat);
  lavaSea.rotation.x = -Math.PI / 2;
  lavaSea.position.y = -2.6;
  root.add(lavaSea);

  // Unshadowed Lava Pool Dynamic Underglow Light
  const lavaSeaLight = new THREE.PointLight(0xff4d00, 0, 95, 1.05);
  lavaSeaLight.position.set(0, 1.6, 4);
  root.add(lavaSeaLight);

  const stoneMat = createToonMaterial({
    color: 0xffffff,
    map: rockTex,
  });
  const rimGlowMat = createToonMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 1.25,
  });

  // Shatterable Irregular Jagged Obsidian Floor Shards (20 asymmetric plates + magma seam edges!)
  const floorSlabs: FloorSlab[] = [];
  const createJaggedShard = (
    rInner: number,
    rOuter: number,
    ang0: number,
    ang1: number,
    seed: number
  ): { mesh: THREE.Mesh; cx: number; cz: number } => {
    const shape = new THREE.Shape();
    const pts: Array<[number, number]> = [];
    const subCount = 4;
    if (rInner <= 0.5) {
      pts.push([
        Math.cos((ang0 + ang1) * 0.5) * 0.4,
        Math.sin((ang0 + ang1) * 0.5) * 0.4,
      ]);
    } else {
      for (let s = 0; s <= subCount; s++) {
        const t = s / subCount;
        const a = THREE.MathUtils.lerp(ang0, ang1, t);
        const jag = Math.sin(seed * 3.1 + s * 2.7) * 1.15;
        pts.push([Math.cos(a) * (rInner + jag), Math.sin(a) * (rInner + jag)]);
      }
    }
    for (let s = subCount; s >= 0; s--) {
      const t = s / subCount;
      const a = THREE.MathUtils.lerp(ang0, ang1, t);
      const jag = Math.cos(seed * 2.4 + s * 3.3) * 1.45;
      pts.push([Math.cos(a) * (rOuter + jag), Math.sin(a) * (rOuter + jag)]);
    }

    let sumX = 0;
    let sumZ = 0;
    pts.forEach(([px, pz]) => {
      sumX += px;
      sumZ += pz;
    });
    const cx = sumX / pts.length;
    const cz = sumZ / pts.length;

    pts.forEach(([px, pz], idx) => {
      if (idx === 0) shape.moveTo(px - cx, -(pz - cz));
      else shape.lineTo(px - cx, -(pz - cz));
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.35,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 0.16,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, stoneMat);
    mesh.position.set(cx, -2.35, cz);
    mesh.receiveShadow = true;

    // Glowing magma rim plate underneath shard so fractures glow dramatically when Boss stomps
    const glowLip = new THREE.Mesh(
      new THREE.RingGeometry(0.4, Math.max(2.2, (rOuter - rInner) * 0.36), 6),
      rimGlowMat
    );
    glowLip.rotation.x = Math.PI / 2;
    glowLip.position.y = 0.08;
    mesh.add(glowLip);

    return { mesh, cx, cz };
  };

  // Inner Ring: 8 jagged slabs (r = 0 -> 19)
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + (i % 2 === 0 ? 0.04 : -0.03);
    const a1 = ((i + 1) / 8) * Math.PI * 2 + ((i + 1) % 2 === 0 ? 0.04 : -0.03);
    const { mesh, cx, cz } = createJaggedShard(0.4, 19.5, a0, a1, i + 1);
    root.add(mesh);
    floorSlabs.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      rotVx: 0,
      rotVz: 0,
      basePos: new THREE.Vector3(cx, -2.35, cz),
      baseRotY: 0,
    });
  }
  // Outer Ring: 12 jagged slabs (r = 18.5 -> 51.5)
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 + (i % 2 === 0 ? -0.05 : 0.04);
    const a1 = ((i + 1) / 12) * Math.PI * 2 + ((i + 1) % 2 === 0 ? -0.05 : 0.04);
    const { mesh, cx, cz } = createJaggedShard(18.5, 51.5, a0, a1, i + 11);
    root.add(mesh);
    floorSlabs.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      rotVx: 0,
      rotVz: 0,
      basePos: new THREE.Vector3(cx, -2.35, cz),
      baseRotY: 0,
    });
  }

  const arenaMagmaRim = new THREE.Mesh(new THREE.TorusGeometry(50.3, 0.44, 8, 64), rimGlowMat);
  arenaMagmaRim.rotation.x = Math.PI / 2;
  arenaMagmaRim.position.y = 0.04;
  addInkOutline(arenaMagmaRim, 0.08);
  root.add(arenaMagmaRim);

  // 15 Craggy Irregular Basalt Stepping Rocks with Lava Buoyancy Wobble Physics
  const rocksGroup = new THREE.Group();
  rocksGroup.visible = false;
  const rockSpecs: Array<[number, number, number, number]> = [
    [0, 19.0, 3.6, 0.52],
    [0, 11.2, 3.4, 0.42],
    [-8.5, 14.0, 3.2, 0.5],
    [8.5, 14.0, 3.2, 0.5],
    [-12.5, 6.0, 3.3, 0.62],
    [0, 4.2, 3.5, 0.48],
    [12.5, 6.0, 3.3, 0.58],
    [-9.5, -3.2, 3.2, 0.65],
    [0, -3.8, 3.6, 0.55],
    [9.5, -3.2, 3.2, 0.68],
    [-14.0, -10.8, 3.1, 0.52],
    [-5.5, -11.2, 3.4, 0.6],
    [5.5, -11.2, 3.4, 0.6],
    [14.0, -10.8, 3.1, 0.52],
    [0, -18.5, 3.8, 0.72],
  ];
  const rockPlatforms: RockPlatform[] = rockSpecs.map(([rx, rz, rad, topY], idx) => {
    const rGroup = new THREE.Group();

    // Build an irregular craggy basalt polygon top slab + sculpted volcanic base
    const shape = new THREE.Shape();
    const corners = 9;
    for (let c = 0; c < corners; c++) {
      const a = (c / corners) * Math.PI * 2 + idx * 0.4;
      const rVar = rad * (0.86 + Math.sin(c * 2.9 + idx * 1.7) * 0.16);
      if (c === 0) shape.moveTo(Math.cos(a) * rVar, Math.sin(a) * rVar);
      else shape.lineTo(Math.cos(a) * rVar, Math.sin(a) * rVar);
    }
    shape.closePath();

    const slabGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.24,
      bevelSize: 0.22,
      bevelSegments: 2,
    });
    slabGeo.rotateX(Math.PI / 2);
    const topRock = new THREE.Mesh(slabGeo, stoneMat);
    topRock.position.y = 0.08;
    topRock.receiveShadow = true;
    addInkOutline(topRock, 0.085);

    const underRock = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad * 1.32, 2.3, 7), stoneMat);
    underRock.position.y = -2.1;
    underRock.rotation.y = idx * 0.55;
    addInkOutline(underRock, 0.08);

    const glowRim = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.96, 0.16, 6, 14), rimGlowMat);
    glowRim.rotation.x = Math.PI / 2;
    glowRim.position.y = -1.25;

    rGroup.add(topRock, underRock, glowRim);
    rGroup.position.set(rx, -4.5, rz);
    rocksGroup.add(rGroup);
    return {
      group: rGroup,
      x: rx,
      z: rz,
      radius: rad,
      restY: topY,
      bobPhase: idx * 0.75,
      offsetY: 0,
      velY: 0,
      tiltX: 0,
      tiltZ: 0,
      velTiltX: 0,
      velTiltZ: 0,
      steppedOn: false,
    };
  });
  root.add(rocksGroup);

  // Real-time Physics Fire, Spark, Ash & Lava Splash Pool
  const fireSystem = new FirePhysicsSystem(420);
  root.add(fireSystem.mesh);

  // Pixelated Crimson-Gold Speed Rings for Final Spear/Sword Throw
  const speedRingTex = createPixelPropTexture('speed_ring');
  const throwTrailGroup = new THREE.Group();
  throwTrailGroup.visible = false;
  for (let i = 0; i < 5; i++) {
    const ringSize = 2.3 + i * 0.85;
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(ringSize, ringSize),
      new THREE.MeshBasicMaterial({
        map: speedRingTex,
        color: i % 2 === 0 ? 0xff7755 : 0xfef08a,
        transparent: true,
        alphaTest: 0.3,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.z = -i * 1.65;
    ring.rotation.z = i * 1.1;
    throwTrailGroup.add(ring);
  }
  root.add(throwTrailGroup);

  // Glowing Runic Magma Floor Veins & Skull-Totem Perimeter Braziers with 2.5D Pixel Flames
  const obsidianMat = createToonMaterial({
    color: 0x3b334e,
    map: obsidianTex,
  });
  const brazierFlameTex = createPixelPropTexture('brazier_flame');
  const brazierFlames: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const vein = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 38), rimGlowMat);
    vein.rotation.x = -Math.PI / 2;
    vein.rotation.z = -a;
    vein.position.set(Math.sin(a) * 24, 0.03, Math.cos(a) * 24);
    floorSlabs[i % floorSlabs.length].mesh.add(vein);

    const bx = Math.cos(a) * 43;
    const bz = Math.sin(a) * 43;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.45, 3.8, 7), obsidianMat);
    ped.position.set(bx, 1.9, bz);
    addInkOutline(ped, 0.07);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.9, 1.0, 8), rimGlowMat);
    bowl.position.set(bx, 4.1, bz);
    addInkOutline(bowl, 0.06);
    const flame = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: brazierFlameTex,
        transparent: true,
        alphaTest: 0.35,
      })
    );
    flame.scale.set(2.4, 3.2, 1);
    flame.position.set(bx, 5.9, bz);
    root.add(ped, bowl, flame);
    brazierFlames.push(flame);
  }

  // Pixelated Arena Boundary Submerge Vortex Ring
  const shockwaveTex = createPixelPropTexture('shockwave_ring');
  const submergeMistRing = new THREE.Mesh(
    new THREE.PlaneGeometry(108, 108),
    new THREE.MeshBasicMaterial({
      map: shockwaveTex,
      color: 0xf97316,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  submergeMistRing.rotation.x = -Math.PI / 2;
  submergeMistRing.position.y = 1.2;
  submergeMistRing.visible = false;
  root.add(submergeMistRing);

  // Pixelated Crescent Sword Slash Arc VFX
  const slashArcTex = createPixelPropTexture('slash_arc');
  const slashArcGroup = new THREE.Group();
  const slashArcMat = new THREE.MeshBasicMaterial({
    map: slashArcTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.3,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slashCrescent = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), slashArcMat);
  slashArcGroup.add(slashCrescent);
  slashArcGroup.visible = false;
  root.add(slashArcGroup);

  const pillarCoords: Array<{ x: number; z: number; radius: number }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const px = Math.cos(a) * 34;
    const pz = Math.sin(a) * 34;
    pillarCoords.push({ x: px, z: pz, radius: 2.25 });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 11.5, 8), obsidianMat);
    pillar.position.set(px, 5.5, pz);
    pillar.castShadow = true;
    addInkOutline(pillar, 0.09);

    const cap = new THREE.Mesh(createBeveledArmorPlate(3.2, 1.1, 3.2, 0.14), obsidianMat);
    cap.position.set(px, 11.4, pz);
    addInkOutline(cap, 0.08);

    const obsidianCrown = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 6), obsidianMat);
    obsidianCrown.position.set(px, 13.4, pz);
    addInkOutline(obsidianCrown, 0.07);

    const band = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.18, 6, 14), rimGlowMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(px, 4.5, pz);
    addInkOutline(band, 0.05);
    root.add(pillar, cap, obsidianCrown, band);
  }

  const cliffMat = createToonMaterial({
    color: 0x311d28,
  });
  const lavaFalls: THREE.Mesh[] = [];
  const overhangSources: { x: number; y: number; z: number }[] = [];

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = 70 + (i % 3) * 10;
    const height = 34 + (i % 5) * 8;
    const width = 14 + (i % 4) * 5;
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(width * 0.58, 1), cliffMat);
    cliff.scale.set(1.3, height / (width * 0.72), 1.15);
    cliff.position.set(Math.cos(a) * dist, height * 0.34 - 3, Math.sin(a) * dist);
    cliff.rotation.y = a + i * 0.4;
    addInkOutline(cliff, 0.22);
    root.add(cliff);

    if (i % 3 === 0) {
      const fallDist = dist - width * 0.48;
      const fallH = height * 0.82;
      const fall = new THREE.Mesh(new THREE.BoxGeometry(4.2, fallH, 1.1), lavaFloorMat);
      fall.position.set(Math.cos(a) * fallDist, fallH * 0.42 - 2, Math.sin(a) * fallDist);
      fall.rotation.y = -a + Math.PI / 2;
      root.add(fall);
      lavaFalls.push(fall);

      const archDist = 54 + (i % 2) * 5.5;
      const archY = 20 + (i % 3) * 4;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 11.5, 6), cliffMat);
      spire.position.set(Math.cos(a) * archDist, archY, Math.sin(a) * archDist);
      spire.rotation.z = Math.cos(a) * 0.98;
      spire.rotation.x = -Math.sin(a) * 0.98;
      addInkOutline(spire, 0.16);
      root.add(spire);

      overhangSources.push({
        x: Math.cos(a) * (archDist - 4.5),
        y: archY - 2.0,
        z: Math.sin(a) * (archDist - 4.5),
      });
    }
  }

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.15;
    overhangSources.push({
      x: Math.cos(a) * 48.5,
      y: 16.5 + (i % 3) * 4,
      z: Math.sin(a) * 48.5,
    });
  }

  const dropCount = 130;
  const lavaDrops: LavaDrop[] = [];
  const dropGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
  const lavaDropsMesh = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  lavaDropsMesh.frustumCulled = false;

  for (let i = 0; i < dropCount; i++) {
    const src = overhangSources[i % overhangSources.length];
    const startY = src.y + (Math.random() - 0.5) * 2.5;
    const endY = -2.5;
    lavaDrops.push({
      x: src.x + (Math.random() - 0.5) * 6.5,
      z: src.z + (Math.random() - 0.5) * 6.5,
      startY,
      endY,
      y: endY + Math.random() * (startY - endY),
      speed: 7.5 + Math.random() * 8.5,
      scale: 0.75 + Math.random() * 1.15,
    });
  }
  root.add(lavaDropsMesh);

  const emberCount = 320;
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 115;
    emberPos[i * 3 + 1] = Math.random() * 34;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 115;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberPoints = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.36, transparent: true, opacity: 0.9 })
  );
  root.add(emberPoints);

  // Monumental Pixel-Voxel Obsidian & Magma Throne with Blocky Carved Skull Crest (No Sphere Ball / No Hologram Dome!)
  const thronePos = new THREE.Vector3(0, 0, -34);
  const throneGroup = new THREE.Group();
  throneGroup.position.copy(thronePos);

  const throneInkMat = new THREE.MeshBasicMaterial({ color: 0x090612 });
  const throneGoldMat = createToonMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });

  throneGroup.add(makeArenaVoxel(19.5, 1.3, 14.5, stoneMat, 0, 0.65, 0, 0.1));
  throneGroup.add(makeArenaVoxel(16.0, 1.4, 11.4, obsidianMat, 0, 1.9, -0.5, 0.1));
  throneGroup.add(makeArenaVoxel(10.8, 3.9, 7.8, obsidianMat, 0, 4.4, -0.8, 0.1));
  throneGroup.add(makeArenaVoxel(12.2, 21.2, 3.2, obsidianMat, 0, 12.8, -4.4, 0.12));

  // Stepped Pixel-Voxel Obsidian Skull Crest crowning the Throne
  const throneSkull = new THREE.Group();
  throneSkull.position.set(0, 21.5, -2.9);
  throneSkull.add(makeArenaVoxel(4.6, 3.4, 3.2, obsidianMat, 0, 0.4, 0, 0.1));
  throneSkull.add(makeArenaVoxel(3.6, 2.2, 1.4, obsidianMat, 0, -0.2, 1.4, 0.09));
  throneSkull.add(makeArenaVoxel(2.8, 0.9, 1.2, obsidianMat, 0, -1.5, 1.4, 0.08));
  // Deep ink sockets + glowing square magma eyes + pixel nose & fangs
  [-0.92, 0.92].forEach((ex) => {
    throneSkull.add(makeArenaVoxel(1.1, 0.9, 0.35, throneInkMat, ex, 0.35, 2.0, 0));
    throneSkull.add(makeArenaVoxel(0.68, 0.56, 0.42, rimGlowMat, ex, 0.35, 2.06, 0));
  });
  throneSkull.add(makeArenaVoxel(0.6, 0.72, 0.3, throneInkMat, 0, -0.45, 2.06, 0));
  for (let fx = -1.0; fx <= 1.01; fx += 0.5) {
    throneSkull.add(makeArenaVoxel(0.28, 0.48, 0.28, throneGoldMat, fx, -1.05, 2.05, 0.02));
  }
  throneGroup.add(throneSkull);

  [-5.2, 0, 5.2].forEach((sx, idx) => {
    const spireH = idx === 1 ? 8.4 : 6.2;
    throneGroup.add(makeArenaVoxel(2.0, spireH, 1.8, idx === 1 ? rimGlowMat : obsidianMat, sx, 23.5 + spireH * 0.4, -4.4, 0.09));
    throneGroup.add(makeArenaVoxel(1.0, 1.8, 1.0, throneGoldMat, sx, 23.5 + spireH * 0.85, -4.4, 0.06));
  });

  [-5.8, 5.8].forEach((ax) => {
    throneGroup.add(makeArenaVoxel(2.0, 5.3, 8.0, obsidianMat, ax, 5.6, -0.6, 0.09));
    throneGroup.add(makeArenaVoxel(2.1, 0.4, 8.1, rimGlowMat, ax, 8.25, -0.6, 0));
  });

  // Grounded Pixel-Rune Obsidian Seal Ring (Replaces the weird wireframe hologram ball!)
  const throneShieldMesh = new THREE.Group();
  throneShieldMesh.position.set(0, 0.1, 0);
  const sealRing = new THREE.Mesh(
    new THREE.RingGeometry(10.2, 11.4, 8),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  sealRing.rotation.x = -Math.PI / 2;
  throneShieldMesh.add(sealRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 10.8;
    const rz = Math.sin(a) * 10.8;
    throneShieldMesh.add(makeArenaVoxel(1.05, 2.6, 1.05, obsidianMat, rx, 1.3, rz, 0.06));
    throneShieldMesh.add(makeArenaVoxel(0.55, 0.75, 0.55, rimGlowMat, rx, 2.9, rz, 0.04));
  }
  throneGroup.add(throneShieldMesh);
  root.add(throneGroup);

  const giantBoss = createGiantSkeletonBoss(maxAnisotropy);
  giantBoss.root.scale.setScalar(2.55);
  giantBoss.root.position.set(0, 2.4, -33.2);
  root.add(giantBoss.root);

  const armyOffsets = [
    new THREE.Vector3(-12, 0, -6),
    new THREE.Vector3(-5, 0, -10),
    new THREE.Vector3(5, 0, -10),
    new THREE.Vector3(12, 0, -6),
    new THREE.Vector3(-15, 0, 5),
    new THREE.Vector3(15, 0, 5),
  ];
  const minions = armyOffsets.map((pos, idx) => {
    const m = createSkeletonMinion(pos, idx, maxAnisotropy);
    root.add(m.root);
    return m;
  });

  const bossWaveRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({
      map: shockwaveTex,
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0,
      depthWrite: false,
    })
  );
  bossWaveRing.rotation.x = -Math.PI / 2;
  bossWaveRing.position.y = 0.14;
  bossWaveRing.visible = false;
  root.add(bossWaveRing);

  const shockwaveMat = new THREE.MeshBasicMaterial({
    map: shockwaveTex,
    color: 0xfef08a,
    transparent: true,
    alphaTest: 0.25,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), shockwaveMat);
  shockwaveMesh.rotation.x = -Math.PI / 2;
  const shockwaveVert = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), shockwaveMat);
  shockwaveVert.rotation.x = Math.PI / 2;
  shockwaveMesh.add(shockwaveVert);
  shockwaveMesh.visible = false;
  root.add(shockwaveMesh);

  // Reusable 2.5D Pixel-Sprite Projectiles Pool (Bone Throws + Boss Magma Skull Meteors + Golden Counter-Shots)
  const boneProjTex = createPixelPropTexture('projectile_bone');
  const projectiles: ArenaProjectile[] = [];
  for (let i = 0; i < 14; i++) {
    const pRoot = new THREE.Group();
    pRoot.visible = false;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: boneProjTex,
        transparent: true,
        alphaTest: 0.35,
      })
    );
    sprite.scale.set(1.55, 1.55, 1);
    const coreMesh = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
    const ringMesh = new THREE.Mesh(BOSS_DUMMY_GEO, BOSS_DUMMY_MAT);
    pRoot.add(sprite, coreMesh, ringMesh);
    root.add(pRoot);
    projectiles.push({
      root: pRoot,
      sprite,
      coreMesh,
      ringMesh,
      active: false,
      parried: false,
      kind: 'bone',
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 0.7,
      life: 0,
    });
  }

  // Pixelated Ground Danger Telegraph Rings for Meteor Strikes
  const dangerRingTex = createPixelPropTexture('danger_ring');
  const telegraphRings: TelegraphRing[] = [];
  for (let i = 0; i < 8; i++) {
    const tRing = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 4.8),
      new THREE.MeshBasicMaterial({
        map: dangerRingTex,
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        alphaTest: 0.3,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    tRing.rotation.x = -Math.PI / 2;
    tRing.position.y = 0.1;
    tRing.visible = false;
    root.add(tRing);
    telegraphRings.push({ mesh: tRing, active: false, life: 0, maxLife: 1.0 });
  }

  // Boss Titan Bull-Horn Charge Lane Telegraph
  const chargeLaneMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 46),
    new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  chargeLaneMesh.rotation.x = -Math.PI / 2;
  chargeLaneMesh.visible = false;
  root.add(chargeLaneMesh);

  // Orbiting Golden Pixel Stun Stars above El Rey Calavera's horns when crashed into an obsidian pillar!
  const stunStarTex = createPixelPropTexture('stun_star');
  const bossStunStars = new THREE.Group();
  bossStunStars.position.y = 9.9;
  bossStunStars.visible = false;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const star = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: stunStarTex,
        transparent: true,
        alphaTest: 0.35,
      })
    );
    star.scale.set(0.9, 0.9, 1);
    star.position.set(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95);
    bossStunStars.add(star);
  }
  giantBoss.root.add(bossStunStars);

  // Collectible Marigold Heal & Altar Fire Pixel Sprite Orbs dropped by Slain Skeletons
  const orbHealTex = createPixelPropTexture('orb_heal');
  const orbFireTex = createPixelPropTexture('orb_fire');
  const pickupOrbs: PickupOrb[] = [];
  for (let i = 0; i < 10; i++) {
    const oRoot = new THREE.Group();
    oRoot.visible = false;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: i % 2 === 0 ? orbHealTex : orbFireTex,
        transparent: true,
        alphaTest: 0.35,
      })
    );
    sprite.scale.set(1.15, 1.15, 1);
    oRoot.add(sprite);
    root.add(oRoot);
    pickupOrbs.push({
      root: oRoot,
      sprite,
      active: false,
      kind: i % 2 === 0 ? 'heal' : 'fire',
      vy: 0,
      life: 0,
    });
  }

  // Pixelated Volcano Interior Fractures (Floor Fissures around Don Cempa + Vertical Caldera Wall Cracks)
  const crackBeamTex = createPixelPropTexture('crack_beam');
  const volcanoCracksGroup = new THREE.Group();
  const volcanoCrackFloorMat = new THREE.MeshBasicMaterial({
    map: crackBeamTex,
    color: 0xfef08a,
    transparent: true,
    alphaTest: 0.25,
    opacity: 0.94,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const volcanoCrackCoreMat = new THREE.MeshBasicMaterial({
    map: crackBeamTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    opacity: 0.98,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const volcanoCrackWallMeshes: THREE.Mesh[] = [];
  const volcanoCrackLightShafts: THREE.Mesh[] = [];

  const crackHub = new THREE.Group();
  crackHub.position.set(0, 0.08, 14.0);
  const centerCoreDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: createPixelPropTexture('pixel_flare'),
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.25,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  centerCoreDisc.rotation.x = -Math.PI / 2;
  crackHub.add(centerCoreDisc);

  const floorBranchCount = 12;
  for (let i = 0; i < floorBranchCount; i++) {
    const baseAngle = (i / floorBranchCount) * Math.PI * 2 + (i % 2) * 0.14;
    let curX = 0;
    let curZ = 0;
    for (let seg = 0; seg < 4; seg++) {
      const segLen = 5.5 + ((i + seg) % 3) * 2.4;
      const segAngle = baseAngle + Math.sin(i * 2.3 + seg * 1.9) * 0.34;
      const width = Math.max(0.55, 1.35 - seg * 0.2);
      const crackStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(width, segLen),
        seg < 2 ? volcanoCrackCoreMat : volcanoCrackFloorMat
      );
      crackStrip.rotation.x = -Math.PI / 2;
      crackStrip.rotation.z = -segAngle;
      const midX = curX + Math.sin(segAngle) * (segLen * 0.5);
      const midZ = curZ + Math.cos(segAngle) * (segLen * 0.5);
      crackStrip.position.set(midX, 0.02 + seg * 0.005, midZ);
      crackHub.add(crackStrip);

      if (seg === 1 || seg === 2) {
        const shaft = new THREE.Mesh(
          new THREE.PlaneGeometry(width * 2.1, 15 + seg * 5),
          volcanoCrackFloorMat
        );
        shaft.position.set(midX, 7.5 + seg * 2.2, midZ);
        shaft.rotation.y = segAngle + Math.PI * 0.5;
        shaft.rotation.z = (seg % 2 === 0 ? 1 : -1) * 0.16;
        crackHub.add(shaft);
        volcanoCrackLightShafts.push(shaft);
      }

      curX += Math.sin(segAngle) * segLen;
      curZ += Math.cos(segAngle) * segLen;
    }
  }
  volcanoCracksGroup.add(crackHub);

  // Vertical pixelated lightning fissures tearing UP the caldera walls
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.12;
    const wallRadius = 56 + (i % 3) * 3.5;
    const wallHeight = 28 + (i % 4) * 5;
    const wallCrack = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2 + (i % 3) * 0.7, wallHeight),
      i % 2 === 0 ? volcanoCrackCoreMat : volcanoCrackFloorMat
    );
    wallCrack.position.set(Math.cos(a) * wallRadius, wallHeight * 0.45, Math.sin(a) * wallRadius);
    wallCrack.lookAt(0, wallHeight * 0.45, 14);
    wallCrack.rotation.z += Math.sin(i * 3.1) * 0.18;
    volcanoCracksGroup.add(wallCrack);
    volcanoCrackWallMeshes.push(wallCrack);
  }

  const volcanoCrackLight = new THREE.PointLight(0xfde047, 0, 95, 1.1);
  volcanoCrackLight.position.set(0, 4.5, 14.0);
  volcanoCracksGroup.add(volcanoCrackLight);
  volcanoCracksGroup.visible = false;
  root.add(volcanoCracksGroup);

  // Pixelated Starburst Heavenly Breakout Flare
  const breakoutFlare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createPixelPropTexture('pixel_flare'),
      color: 0xfffbeb,
      transparent: true,
      alphaTest: 0.2,
      opacity: 0.96,
      depthWrite: false,
    })
  );
  breakoutFlare.position.set(0, 2.2, 14.0);
  breakoutFlare.visible = false;
  root.add(breakoutFlare);

  // Pixelated Volumetric Heavenly Ascension Sanctuary (Crossed Pixel Light Sheets — Zero Smooth Cones/Cylinders!)
  const lightBeamTex = createPixelPropTexture('light_beam');
  const lightRayTex = createPixelPropTexture('light_ray');
  const haloRingTex = createPixelPropTexture('halo_ring');

  const ascensionBeam = new THREE.Group();
  const coreBeamMat = new THREE.MeshBasicMaterial({
    map: lightBeamTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.1,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const midBeamMat = new THREE.MeshBasicMaterial({
    map: lightBeamTex,
    color: 0xfef08a,
    transparent: true,
    alphaTest: 0.1,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const outerBeamMat = new THREE.MeshBasicMaterial({
    map: lightRayTex,
    color: 0xfde68a,
    transparent: true,
    alphaTest: 0.1,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (let s = 0; s < 4; s++) {
    const ang = (s / 4) * Math.PI;
    const coreSheet = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 114), coreBeamMat);
    coreSheet.position.y = 56;
    coreSheet.rotation.y = ang;
    const midSheet = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 114), midBeamMat);
    midSheet.position.y = 56;
    midSheet.rotation.y = ang + 0.18;
    const outerSheet = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 114), outerBeamMat);
    outerSheet.position.y = 56;
    outerSheet.rotation.y = ang + 0.36;
    ascensionBeam.add(coreSheet, midSheet, outerSheet);
  }

  // 10 Diagonal Pixel Sunburst Rays radiating heavenward
  const ascensionSunRays = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    map: lightRayTex,
    color: 0xfef9c3,
    transparent: true,
    alphaTest: 0.12,
    opacity: 0.58,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rayPivot = new THREE.Group();
    rayPivot.position.set(Math.cos(a) * 10, 48, Math.sin(a) * 10);
    rayPivot.rotation.z = -Math.cos(a) * 0.24;
    rayPivot.rotation.x = Math.sin(a) * 0.24;
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 104), rayMat);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 104), rayMat);
    p2.rotation.y = Math.PI / 2;
    rayPivot.add(p1, p2);
    ascensionSunRays.add(rayPivot);
  }
  ascensionBeam.add(ascensionSunRays);

  // 5 Ascending Pixel Golden Halo Rings
  const ascensionHalos: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const size = 6.2 + (i % 2) * 2.2;
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: haloRingTex,
        color: i % 2 === 0 ? 0xffffff : 0xfef08a,
        transparent: true,
        alphaTest: 0.25,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 4 + i * 14;
    ascensionBeam.add(halo);
    ascensionHalos.push(halo);
  }

  // 360 Spiraling Heavenly Golden Light Motes
  const moteCount = 360;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const ang = (i / moteCount) * Math.PI * 28;
    const rad = 0.8 + Math.random() * 8.5;
    motePos[i * 3] = Math.cos(ang) * rad;
    motePos[i * 3 + 1] = Math.random() * 88;
    motePos[i * 3 + 2] = Math.sin(ang) * rad;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const ascensionMotes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: 0xfffbeb,
      size: 0.52,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ascensionBeam.add(ascensionMotes);

  const ascensionLight = new THREE.PointLight(0xfffbeb, 0, 125, 0.9);
  ascensionLight.position.set(0, 12, 0);
  ascensionBeam.add(ascensionLight);

  ascensionBeam.visible = false;
  root.add(ascensionBeam);

  return {
    root,
    lavaSea,
    lavaFloorMat,
    lavaSeaLight,
    arenaMagmaRim,
    floorSlabs,
    rockPlatforms,
    rocksGroup,
    fireSystem,
    throwTrailGroup,
    thronePos,
    pillarCoords,
    throneShieldMesh,
    lavaDropsMesh,
    lavaDrops,
    lavaFalls,
    emberPoints,
    shockwaveMesh,
    bossWaveRing,
    submergeMistRing,
    slashArcGroup,
    slashArcMat,
    brazierFlames,
    projectiles,
    telegraphRings,
    chargeLaneMesh,
    bossStunStars,
    pickupOrbs,
    volcanoCracksGroup,
    volcanoCrackFloorMat,
    volcanoCrackCoreMat,
    volcanoCrackWallMeshes,
    volcanoCrackLightShafts,
    volcanoCrackLight,
    breakoutFlare,
    ascensionBeam,
    ascensionSunRays,
    ascensionHalos,
    ascensionMotes,
    ascensionLight,
    giantBoss,
    minions,
  };
}
