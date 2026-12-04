import * as THREE from 'three';
import { BOSS_CUTSCENE_TIMINGS } from '../data/cutsceneTimings';
import { NPC_PROFILES } from '../data/projectContent';
import { PetId } from '../data/petsAndMastery';
import {
  AscensionSubPhase,
  BossStage,
  BossStateSnapshot,
  DoorPortal,
  GamePhase,
  ImpactFrameMode,
  MemoryRealmState,
  QuestNodeDef,
  RefusalSubPhase,
  RoomId,
  SideQuestId,
  SubjectId,
  TelemetrySnapshot,
  ThrowClimaxResult,
} from '../types/game';
import { MemorySanctuarySystem, createMemorySanctuary } from './memorySanctuaryBuilder';
import { audioEngine } from './audioEngine';
import {
  BossArenaRefs,
  DisassembledBone,
  MexicanSwordRig,
  buildVolcanicArena,
  createMexicanSword,
  orientBossBillboardToCamera,
  orientMinionBillboardToCamera,
  setBossGrabHandPose,
  setBossSpriteFrame,
  setMinionSpriteFrame,
  spawnSkeletonBoneDisassembly,
} from './bossArenaBuilder';
import { createPixelPropTexture } from './pixelSprites';
import {
  CharacterRig,
  animateCharacterRig,
  applyRandomizedNpcIdle,
  createRobloxAvatar,
  orientRigBillboardToCamera,
  resetCharacterRigPose,
  setCharacterSpriteCol,
} from './characterRig';
import {
  BRIDGE_CENTER_Z,
  evalMathPathY,
  getMathSegmentAt,
  mathXToWorldX,
  mathYToWorldY,
  sampleBridgeWalkHeight,
  worldXToMathX,
} from './mathPath';
import {
  DOOR_PORTALS,
  clampToWalkableWorld,
  isWalkableWorldPoint,
} from './cityLayout';
import {
  CompanionPetRig,
  createCompanionPetRig,
  orientPetBillboardToCamera,
  updateCompanionPetRig,
} from './petBuilder';
import { WorldRefs, buildPuebloWorld, terrainHeightAt } from './worldBuilder';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _swordHiltW = new THREE.Vector3();
const _swordTipW = new THREE.Vector3();
const _grabHandW = new THREE.Vector3();
const _colorPlaza = new THREE.Color(0x2d174f);
const _colorVolcanic = new THREE.Color(0x360d0e);
const _colorAmber = new THREE.Color(0x69300a);
const _colorHeavenSky = new THREE.Color(0xfef08a);
const _colorHeavenLight = new THREE.Color(0xfffbeb);
const _colorHemiPlaza = new THREE.Color(0xa78bfa);
const _colorHemiBoss = new THREE.Color(0xfdba74);

export interface EngineCallbacks {
  onTelemetry: (snap: TelemetrySnapshot) => void;
  onMarigoldPickup: (collected: number, total: number) => void;
  onInteractNpc: (npcId: SubjectId) => void;
  onInteractSideQuest?: (questId: SideQuestId) => void;
  onOpenQuestChallenge: (node: QuestNodeDef) => void;
  onQuestNodeCompleted: (node: QuestNodeDef) => void;
  onDoorLocked?: (door: DoorPortal) => void;
  onEnterRoom?: (room: RoomId) => void;
  onTutorialComplete?: () => void;
  onEnterBossFight?: () => void;
  onBossStateChange?: (snap: BossStateSnapshot) => void;
  onBossVictoryComplete?: () => void;
}

export type StageProjectedPositions = Record<
  string,
  { x: number; y: number; visible: boolean }
>;

interface StageActor {
  id: string;
  rig: CharacterRig;
  pos: THREE.Vector3;
  localX: number;
  baseYaw: number;
}

const _upAxis = new THREE.Vector3(0, 1, 0);

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private plazaGroup = new THREE.Group();
  private world: WorldRefs;
  private bossArena: BossArenaRefs;
  private playerRig: CharacterRig;
  private playerSword: MexicanSwordRig;
  private thrownSword: MexicanSwordRig;
  private petRig: CompanionPetRig | null = null;
  private npcRigs = new Map<SubjectId, CharacterRig>();
  private stageActors = new Map<SubjectId, StageActor[]>();
  private stagePavilionTransform = new Map<
    SubjectId,
    { bx: number; bz: number; rotY: number }
  >();
  private stagePositionListener: ((positions: StageProjectedPositions) => void) | null = null;

  private currentRoom: RoomId = 'outside';
  private playerPos = new THREE.Vector3(0, 0, 14);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerYaw = Math.PI;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private stepAccum = 0;

  private camYaw = 0;
  private camPitch = 0.48;
  private camDist = 16.5;
  private isDragging = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerDownAt = 0;

  private heldKeys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;

  private phase: GamePhase = 'title';
  private activeDialogueNpcId: SubjectId | null = null;
  private activeSpeakerId: string | null = null;
  private modalOpen = false;
  private fullscreenOverlay = false;
  private cachedMarigoldPositions: TelemetrySnapshot['marigoldPositions'] = [];
  private cachedMarigoldCollected = -1;
  private autoTracing = false;
  private autoTraceMathX = 0;
  private tutorialPlaying = false;
  private tutorialElapsed = 0;
  private readonly tutorialDuration = 51.0;
  private telemetryTimer = 0;
  private nearbyNpcId: SubjectId | null = null;
  private nearbySideQuestId: SideQuestId | null = null;
  private nearbyQuestNode: QuestNodeDef | null = null;
  private nearbyDoor: DoorPortal | null = null;
  private nearMainAltar = false;
  private altarLit = false;
  private shiftLock = false;
  private completedSubjectIds = new Set<SubjectId>();
  private completedSideQuestIds = new Set<SideQuestId>();
  private preBossRoofSmashed = false;
  private preBossGroundStomped = false;
  private baseFov = 34;

  // Boss Fight State
  private bossStage: BossStage = 'idle';
  private bossDefeatedOnce = false;
  private bossHp = 300;
  private readonly bossMaxHp = 300;
  private playerHp = 100;
  private readonly playerMaxHp = 100;
  private swordInfused = false;
  private swordInfuseAnimTimer = 0;
  private minionsDefeated = 0;
  private readonly armyTotal = 12;
  private armySpawned = 0;
  private bossSeatedOnThrone = true;
  private bossStandAnimTimer = 0;
  private bossWaveActive = false;
  private bossWaveRadius = 0;
  private bossWaveHitPlayer = false;
  private bossAttackTimer = 1.45;
  private bossWindupTimer = 0;
  private bossHurtFlash = 0;
  private bossAttackPattern: 'wave' | 'charge' | 'meteors' = 'wave';
  private bossPatternIndex = 0;
  private bossChargeTimer = 0;
  private bossChargeDirX = 0;
  private bossChargeDirZ = 1;
  private bossChargeDidHit = false;
  private bossStunTimer = 0;
  private bossRageTriggered = false;
  private throneMeteorTimer = 2.6;
  private swordSwingTimer = 0;
  private swordSwingCooldown = 0;
  private swordSwingDidHit = false;
  private airSlamActive = false;
  private playerInvulnTimer = 0;
  private playerHurtFlash = 0;
  private playerKnockVelX = 0;
  private playerKnockVelZ = 0;
  private camShakeTimer = 0;
  private bossCutsceneTime = 0;
  private bossImpactPlayed = false;
  private volcanoCrackPlayed = false;
  private heavenlyBreakoutPlayed = false;
  private bossStatusHint: string | null = null;
  private bossStatusHintTimer = 0;
  private minionRespawnTimer = 0;
  private bossDuelTimer = 0;
  private impactFrameMode: ImpactFrameMode = 'none';
  private ascensionPhase: AscensionSubPhase | null = null;
  private bossEmitTimer = 0;

  // Modern Combat Physics, 90s Pixel Boss Mode, Pre-Cutscene, Map Submersion & Bone Disassembly
  private pixelBossMode = false;
  private submergeProgress = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private styleCombo = 0;
  private styleResetTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private readonly dashCooldownMax = 1.1;
  private dashDirX = 0;
  private dashDirZ = 0;
  private hitStopTimer = 0;
  private lastHitText: string | null = null;
  private lastHitTimer = 0;
  private activeBones: DisassembledBone[] = [];
  private dustParticles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number }> = [];

  // Undertale Refusal -> Ascension, Sword Ignition + Stomp Destruction, Molten Lava Rocks, 5-Star Climax Throw
  private hasRefusedThisFight = false;
  private refusalSubPhase: RefusalSubPhase | null = null;
  private mapDestroyed = false;
  private onLavaHazard = false;
  private lavaBurnCooldown = 0;
  private stompExecuted = false;
  private rockPopProgress = 0;
  private throwClimaxResult: ThrowClimaxResult | null = null;
  private throwAttempts = 0;
  private throwRetryTimer = 0;
  private soulCrackPlayed = false;
  private whisperPlayed = false;
  private memoryChorusPlayed = false;
  private soulFusePlayed = false;
  private ascensionBurstPlayed = false;
  private calamitySlamDone = false;
  private crushBeatIndex = 0;
  private grabStartBossPos = new THREE.Vector3(0, 0, -14);
  private grabStartPlayerPos = new THREE.Vector3(0, 0, 7.5);
  private finisherStartPos = new THREE.Vector3(0, 0.55, 11.2);
  private finisherHitPos = new THREE.Vector3(0, 11.2, -16.5);
  private memorySanctuary: MemorySanctuarySystem;
  private memoryRealmState: MemoryRealmState | null = null;
  private memoryRealmDoneThisFight = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer = renderer;

    this.isSoftwareGl = (() => {
      try {
        const gl = this.renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0x281c45, 0.0011);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 600);
    this.camera.fov = this.getResponsiveFov(34);
    this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 12, 24);

    this.hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x3f2c5c, 1.68);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.92);
    this.keyLight.position.set(-28, 42, -22);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 175;
    const d = 72;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xfbbf24, 0.72);
    this.rimLight.position.set(30, 18, 36);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.scene.add(this.plazaGroup);
    this.world = buildPuebloWorld(this.plazaGroup, maxAniso);

    this.bossArena = buildVolcanicArena(maxAniso);
    this.scene.add(this.bossArena.root);

    this.memorySanctuary = createMemorySanctuary();
    this.scene.add(this.memorySanctuary.root);

    this.playerRig = createRobloxAvatar(
      {
        id: 'player',
        skinColor: '#FAF5EE',
        torsoColor: '#1E1433',
        accentColor: '#F59E0B',
        pantsColor: '#181029',
        shoeColor: '#451A03',
        outfitStyle: 'charro',
        isSkull: true,
      },
      maxAniso
    );
    this.playerSword = createMexicanSword(1.0);
    this.playerSword.root.position.set(0, 0, 0);
    this.playerSword.root.rotation.set(Math.PI * 0.34, 0, -0.08);
    this.playerSword.root.visible = false;
    this.playerRig.weaponGripPivot.add(this.playerSword.root);

    this.thrownSword = createMexicanSword(1.55);
    this.thrownSword.flameGroup.visible = true;
    this.thrownSword.root.visible = false;
    this.bossArena.root.add(this.thrownSword.root);

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    const npcStyles: Record<
      SubjectId,
      {
        skin: string;
        torso: string;
        pants: string;
        shoe: string;
        style: 'jacket' | 'coat' | 'lab' | 'tunic' | 'poncho' | 'hoodie';
      }
    > = {
      math: { skin: '#E6B89C', torso: '#134E4A', pants: '#0F172A', shoe: '#14B8A6', style: 'jacket' },
      english: { skin: '#F1C7A8', torso: '#881337', pants: '#1F162E', shoe: '#450A0A', style: 'coat' },
      chemistry: { skin: '#DCA885', torso: '#F8FAFC', pants: '#1E293B', shoe: '#064E3B', style: 'lab' },
      french: { skin: '#F2CBB2', torso: '#4C1D95', pants: '#1E1B4B', shoe: '#312E81', style: 'poncho' },
      german: { skin: '#E2B293', torso: '#0F172A', pants: '#1E293B', shoe: '#0891B2', style: 'hoodie' },
      social_studies: { skin: '#D69F7E', torso: '#9A3412', pants: '#1C1917', shoe: '#451A03', style: 'tunic' },
    };

    NPC_PROFILES.forEach((npc) => {
      if (npc.id === 'french' || npc.id === 'german' || npc.id === 'chemistry') {
        const bx = npc.position.x;
        const bz = npc.position.z;
        const rotY = npc.facingYaw;
        this.stagePavilionTransform.set(npc.id, { bx, bz, rotY });

        const toStageWorld = (lx: number, ly: number, lz: number) =>
          new THREE.Vector3(lx, ly, lz)
            .applyAxisAngle(_upAxis, rotY)
            .add(new THREE.Vector3(bx, 0, bz));

        const stageCenterWorld = toStageWorld(0, 0, 0.45);

        const defs =
          npc.id === 'chemistry'
            ? [
                {
                  id: 'chem_adam',
                  rigId: 'chemistry-adam',
                  lx: -1.25,
                  lz: 0.75,
                  skin: '#DCA885',
                  torso: '#F8FAFC',
                  accent: '#10B981',
                  pants: '#1E293B',
                  shoe: '#064E3B',
                  style: 'lab' as const,
                },
                {
                  id: 'chem_ali',
                  rigId: 'chemistry-ali',
                  lx: 1.25,
                  lz: 0.75,
                  skin: '#D49B78',
                  torso: '#F8FAFC',
                  accent: '#10B981',
                  pants: '#1E293B',
                  shoe: '#064E3B',
                  style: 'lab' as const,
                },
              ]
            : npc.id === 'french'
            ? [
                {
                  id: 'remas',
                  rigId: 'french-remas',
                  lx: -1.85,
                  lz: 0.9,
                  skin: '#F1C7A8',
                  torso: '#881337',
                  accent: '#F43F5E',
                  pants: '#1F162E',
                  shoe: '#450A0A',
                  style: 'coat' as const,
                },
                {
                  id: 'karma',
                  rigId: 'french-karma',
                  lx: 0.0,
                  lz: -0.3,
                  skin: '#F2CBB2',
                  torso: '#4C1D95',
                  accent: '#8B5CF6',
                  pants: '#1E1B4B',
                  shoe: '#312E81',
                  style: 'poncho' as const,
                },
                {
                  id: 'anas',
                  rigId: 'french-anas',
                  lx: 1.85,
                  lz: 0.9,
                  skin: '#D69F7E',
                  torso: '#9A3412',
                  accent: '#F59E0B',
                  pants: '#1C1917',
                  shoe: '#451A03',
                  style: 'tunic' as const,
                },
              ]
            : [
                {
                  id: 'alya',
                  rigId: 'german-alya',
                  lx: -2.35,
                  lz: 0.9,
                  skin: '#E2B293',
                  torso: '#0F172A',
                  accent: '#06B6D4',
                  pants: '#1E293B',
                  shoe: '#0F172A',
                  style: 'coat' as const,
                },
                {
                  id: 'omar',
                  rigId: 'german-omar',
                  lx: -0.82,
                  lz: -0.35,
                  skin: '#E6B89C',
                  torso: '#111827',
                  accent: '#14B8A6',
                  pants: '#0F172A',
                  shoe: '#1E293B',
                  style: 'jacket' as const,
                },
                {
                  id: 'ali',
                  rigId: 'german-ali',
                  lx: 0.82,
                  lz: -0.35,
                  skin: '#D49B78',
                  torso: '#F8FAFC',
                  accent: '#F59E0B',
                  pants: '#334155',
                  shoe: '#451A03',
                  style: 'hoodie' as const,
                },
                {
                  id: 'adam',
                  rigId: 'german-adam',
                  lx: 2.35,
                  lz: 0.9,
                  skin: '#DCA885',
                  torso: '#1E293B',
                  accent: '#10B981',
                  pants: '#1C1917',
                  shoe: '#064E3B',
                  style: 'jacket' as const,
                },
              ];

        const actors: StageActor[] = defs.map((d) => {
          const worldPos = toStageWorld(d.lx, 0, d.lz);
          const lookTarget = d.id === 'karma' ? toStageWorld(0, 0, 1.8) : stageCenterWorld;
          const baseYaw = Math.atan2(lookTarget.x - worldPos.x, lookTarget.z - worldPos.z);
          const rig = createRobloxAvatar(
            {
              id: d.rigId,
              skinColor: d.skin,
              torsoColor: d.torso,
              accentColor: d.accent,
              pantsColor: d.pants,
              shoeColor: d.shoe,
              outfitStyle: d.style,
              isSkull: false,
            },
            maxAniso
          );
          rig.root.position.copy(worldPos);
          rig.root.rotation.y = baseYaw;
          this.world.roomGroups.get(npc.id)!.add(rig.root);
          return { id: d.id, rig, pos: worldPos, localX: d.lx, baseYaw };
        });

        this.stageActors.set(npc.id, actors);
        return;
      }

      const s = npcStyles[npc.id];
      const rig = createRobloxAvatar(
        {
          id: npc.id,
          skinColor: s.skin,
          torsoColor: s.torso,
          accentColor: npc.accentColor,
          pantsColor: s.pants,
          shoeColor: s.shoe,
          outfitStyle: s.style,
          isSkull: false,
        },
        maxAniso
      );
      rig.root.position.set(npc.position.x, 0, npc.position.z);
      rig.root.rotation.y = npc.facingYaw;
      this.world.roomGroups.get(npc.id)!.add(rig.root);
      this.npcRigs.set(npc.id, rig);
    });

    this.world.setActiveRoom('outside');
    this.world.updateProgressVisuals(this.completedSubjectIds, this.completedSideQuestIds);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    document.addEventListener('keyup', this.onKeyUp, true);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pagehide', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private clearInputs() {
    this.heldKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.playerVel.x = 0;
    this.playerVel.z = 0;
  }

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.onBlur();
    }
  };

  private getResponsiveFov(baseFov: number): number {
    const aspect = Math.max(0.42, this.camera?.aspect || 1);
    if (aspect >= 1.0) return baseFov;
    const targetHorizRad = THREE.MathUtils.degToRad(Math.max(54, baseFov * 1.48));
    const vFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(targetHorizRad * 0.5) / aspect));
    return THREE.MathUtils.clamp(vFov, baseFov, 70);
  }

  private setBaseFov(baseFov: number) {
    this.baseFov = baseFov;
    this.camera.fov = this.getResponsiveFov(baseFov);
    this.camera.updateProjectionMatrix();
  }

  private applyRendererResolution() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.fov = this.getResponsiveFov(this.baseFov);
    this.camera.updateProjectionMatrix();
    const dom = this.renderer.domElement;
    if (this.pixelBossMode) {
      const pixelW = Math.max(320, Math.round(w * 0.42));
      const pixelH = Math.max(180, Math.round(h * 0.42));
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(pixelW, pixelH, false);
      dom.style.imageRendering = 'pixelated';
    } else {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h, true);
      dom.style.imageRendering = 'auto';
    }
    dom.style.width = '100%';
    dom.style.height = '100%';
  }

  private setPixelBossMode(enabled: boolean) {
    if (this.pixelBossMode === enabled) return;
    this.pixelBossMode = enabled;
    this.applyRendererResolution();
  }

  private onResize = () => {
    if (this.disposed) return;
    this.applyRendererResolution();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
      return;
    }

    if (this.modalOpen || this.activeDialogueNpcId || this.tutorialPlaying || this.phase !== 'playing') {
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) {
      this.clearInputs();
      return;
    }

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
        this.toggleShiftLock();
      }
      if (this.bossStage === 'combat') {
        if (e.code === 'Space') {
          this.jumpBufferTimer = 0.14;
        } else if (e.code === 'KeyF' || e.code === 'KeyJ') {
          this.swingSword();
        } else if (e.code === 'KeyC' || e.code === 'KeyK') {
          this.triggerDodgeDash();
        }
      } else if (this.bossStage === 'pre_cutscene') {
        if (e.code === 'Space' || e.code === 'KeyE') {
          this.skipPreBossCutscene();
        }
      } else if (this.bossStage === 'memory_realm') {
        if (e.code === 'Space') {
          this.jumpBufferTimer = 0.14;
        } else if (e.code === 'KeyE' || e.code === 'KeyF') {
          this.triggerMemoryRealmAction();
        }
      } else if (this.bossStage === 'idle') {
        if (e.code === 'Space') {
          this.jumpBufferTimer = 0.14;
        }
        if (e.code === 'KeyE' || e.code === 'KeyF') {
          if (this.nearbyQuestNode) {
            this.triggerQuestNodeInteraction(this.nearbyQuestNode);
          } else if (this.nearbyNpcId) {
            this.callbacks.onInteractNpc(this.nearbyNpcId);
          } else if (this.nearbySideQuestId) {
            this.callbacks.onInteractSideQuest?.(this.nearbySideQuestId);
          } else if (this.nearbyDoor) {
            this.enterDoor(this.nearbyDoor);
          }
        }
      }
    }

    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
    const k = e.key?.toLowerCase();
    if (k === 'w') this.heldKeys.delete('KeyW');
    else if (k === 'a') this.heldKeys.delete('KeyA');
    else if (k === 's') this.heldKeys.delete('KeyS');
    else if (k === 'd') this.heldKeys.delete('KeyD');
    else if (k === 'q') this.heldKeys.delete('KeyQ');
    else if (k === 'r') this.heldKeys.delete('KeyR');

    if (e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') {
      this.heldKeys.clear();
    }
  };

  private onBlur = () => {
    this.clearInputs();
    this.isDragging = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent) => {
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && typeof active.blur === 'function') {
      active.blur();
    }
    const dom = this.renderer.domElement;
    if (this.shiftLock && this.phase === 'playing' && !this.modalOpen && document.pointerLockElement !== dom) {
      try {
        dom.requestPointerLock?.();
      } catch {
        // Fallback smoothly to drag look if iframe blocks pointer lock
      }
    }
    if (
      document.pointerLockElement === dom &&
      this.bossStage === 'combat' &&
      this.phase === 'playing' &&
      !this.modalOpen
    ) {
      this.swingSword();
      return;
    }
    this.isDragging = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerDownAt = performance.now();
  };

  private onPointerMove = (e: PointerEvent) => {
    const minPitch = -0.82;
    const maxPitch = 1.15;
    const dom = this.renderer.domElement;
    if (document.pointerLockElement === dom) {
      this.camYaw -= e.movementX * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0042, minPitch, maxPitch);
      return;
    }
    if (!this.isDragging || (this.dragPointerId !== null && e.pointerId !== this.dragPointerId)) {
      return;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const yawSens = e.pointerType === 'touch' ? 0.0072 : 0.0055;
    const pitchSens = e.pointerType === 'touch' ? 0.0062 : 0.0048;
    this.camYaw -= dx * yawSens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * pitchSens, minPitch, maxPitch);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    if (this.isDragging && this.bossStage === 'combat' && this.phase === 'playing' && !this.modalOpen) {
      const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      const heldMs = performance.now() - this.pointerDownAt;
      if (moved < 18 && heldMs < 380) {
        this.swingSword();
      }
    }
    this.isDragging = false;
    this.dragPointerId = null;
  };

  private onWheel = (e: WheelEvent) => {
    const minD = this.bossStage === 'idle' ? 9.5 : 5.5;
    const maxD = this.bossStage === 'idle' ? 24.5 : 28;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, minD, maxD);
  };

  public toggleShiftLock(force?: boolean) {
    const next = typeof force === 'boolean' ? force : !this.shiftLock;
    this.shiftLock = next;
    const dom = this.renderer.domElement;
    if (!next && document.pointerLockElement === dom) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
    this.emitBossState(true);
    this.emitTelemetry(0.1);
  }

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'playing') {
      this.clearInputs();
    }
  }

  public setActiveDialogueNpc(npcId: SubjectId | null) {
    this.activeDialogueNpcId = npcId;
    if (!npcId) {
      this.activeSpeakerId = null;
      this.fullscreenOverlay = false;
    } else {
      this.clearInputs();
    }
  }

  public setActiveDialogueSpeaker(speakerId: string | null) {
    this.activeSpeakerId = speakerId;
  }

  public setStagePositionListener(
    listener: ((positions: StageProjectedPositions) => void) | null
  ) {
    this.stagePositionListener = listener;
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.clearInputs();
    }
  }

  public setFullscreenOverlay(active: boolean) {
    this.fullscreenOverlay = active;
    if (active) {
      this.clearInputs();
    }
  }

  public setTouchInput(x: number, z: number) {
    this.touchMoveX = x;
    this.touchMoveZ = z;
  }

  public triggerTouchJump() {
    this.jumpBufferTimer = 0.15;
  }

  public triggerQuestNodeInteraction(nodeOrId: QuestNodeDef | string) {
    const id = typeof nodeOrId === 'string' ? nodeOrId : nodeOrId.id;
    const obj = this.world.questObjects.get(id);
    if (!obj || obj.completed) return;

    if (obj.def.challenge) {
      this.heldKeys.clear();
      audioEngine.playUiClick();
      this.callbacks.onOpenQuestChallenge(obj.def);
    } else {
      this.completeQuestNode(id);
    }
  }

  public completeQuestNode(nodeId: string) {
    const obj = this.world.questObjects.get(nodeId);
    if (!obj || obj.completed) return;
    obj.completed = true;

    const mat = obj.coreMesh.material as THREE.MeshStandardMaterial;
    if (obj.def.kind === 'storyPillar') {
      mat.color.set('#F59E0B');
      mat.emissive.set('#EA580C');
      mat.emissiveIntensity = 1.6;
    } else {
      mat.color.set('#10B981');
      mat.emissive.set('#10B981');
      mat.emissiveIntensity = 1.5;
    }

    audioEngine.playMarigoldPickup(4);
    this.callbacks.onQuestNodeCompleted(obj.def);
  }

  public isSubjectUnlocked(_id: SubjectId): boolean {
    return true;
  }

  public isSideQuestUnlocked(id: SideQuestId): boolean {
    const shrine = this.world.sideQuestShrines.get(id);
    if (!shrine) return false;
    return this.completedSubjectIds.size >= shrine.def.unlockAfterCount;
  }

  private setRoomPosition(room: RoomId, x: number, z: number, yaw: number) {
    this.currentRoom = room;
    this.world.setActiveRoom(room);
    this.autoTracing = false;
    this.nearbyDoor = null;
    this.nearbyNpcId = null;
    this.nearbySideQuestId = null;
    this.nearbyQuestNode = null;
    this.playerPos.set(x, 0, z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = yaw;
    this.camYaw = yaw + Math.PI;
    this.isGrounded = true;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.set(0, this.playerYaw, 0);
    resetCharacterRigPose(this.playerRig);
    this.callbacks.onEnterRoom?.(room);
    this.emitTelemetry(0.2);
  }

  public enterDoor(door: DoorPortal) {
    if (door.requiredSubjectId && !this.isSubjectUnlocked(door.requiredSubjectId)) {
      audioEngine.playUiClick();
      this.callbacks.onDoorLocked?.(door);
      return;
    }
    audioEngine.playDoorTransition();
    this.setRoomPosition(door.toRoom, door.spawnX, door.spawnZ, door.spawnYaw);
  }

  public enterNearbyDoor() {
    if (this.nearbyDoor) {
      this.enterDoor(this.nearbyDoor);
    }
  }

  public teleportToOutside() {
    this.setRoomPosition('outside', 0, 14, Math.PI);
  }

  public teleportToHallway() {
    this.setRoomPosition('hallway', 300, 5.5, Math.PI);
  }

  public teleportToNpc(npcId: SubjectId) {
    if (!this.isSubjectUnlocked(npcId)) return;
    const npc = NPC_PROFILES.find((n) => n.id === npcId);
    if (!npc) return;
    const fx = Math.sin(npc.facingYaw);
    const fz = Math.cos(npc.facingYaw);
    this.setRoomPosition(npcId, npc.position.x + fx * 3.8, npc.position.z + fz * 3.8, Math.atan2(-fx, -fz));
  }

  public teleportToMathBridge(startAutoTrace = false) {
    this.currentRoom = 'math';
    this.world.setActiveRoom('math');
    this.autoTracing = startAutoTrace;
    this.autoTraceMathX = 0;
    const startWorldY = mathYToWorldY(evalMathPathY(0));
    this.playerPos.set(mathXToWorldX(0), startWorldY, BRIDGE_CENTER_Z);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI / 2;
    this.camYaw = 0;
    this.isGrounded = true;
    this.emitTelemetry(0.2);
  }

  public stopAutoTrace() {
    this.autoTracing = false;
  }

  public startTutorial() {
    this.tutorialPlaying = true;
    this.tutorialElapsed = 0;
    this.autoTracing = false;
    this.activeDialogueNpcId = null;
    this.clearInputs();
    this.emitTelemetry(0.1);
  }

  public stopTutorial() {
    if (!this.tutorialPlaying) return;
    this.tutorialPlaying = false;
    this.tutorialElapsed = 0;
    this.setRoomPosition('outside', 0, 14, Math.PI);
    const omarNpc = NPC_PROFILES.find((n) => n.id === 'math');
    const omarRig = this.npcRigs.get('math');
    if (omarNpc && omarRig) {
      omarRig.root.position.set(omarNpc.position.x, 0, omarNpc.position.z);
      omarRig.root.rotation.y = omarNpc.facingYaw;
    }
    this.callbacks.onTutorialComplete?.();
  }

  public setEquippedPet(petId: PetId | null) {
    if (this.petRig) {
      this.scene.remove(this.petRig.root);
      this.petRig = null;
    }
    if (!petId) return;
    const pet = createCompanionPetRig(petId);
    updateCompanionPetRig(pet, this.playerPos, this.playerYaw, 0.016, 0, true);
    this.scene.add(pet.root);
    this.petRig = pet;
  }

  public markRelicCompleted(npcId: SubjectId, allCompleted: boolean) {
    this.completedSubjectIds.add(npcId);
    const doneCount = this.completedSubjectIds.size;
    this.world.setTimeOfDayProgress(doneCount);
    this.world.updateProgressVisuals(this.completedSubjectIds, this.completedSideQuestIds);

    if (doneCount >= 6 || allCompleted) {
      this.scene.background = _colorPlaza.clone();
      this.hemiLight.color.copy(_colorHemiPlaza);
      this.hemiLight.intensity = 1.25;
      this.keyLight.color.setHex(0xffe4b8);
      this.keyLight.intensity = 1.65;
    } else if (doneCount >= 4) {
      this.scene.background = new THREE.Color(0xfb923c);
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.intensity = 1.55;
      this.keyLight.color.setHex(0xfdba74);
      this.keyLight.intensity = 2.0;
    } else if (doneCount >= 2) {
      this.scene.background = new THREE.Color(0x38bdf8);
      this.hemiLight.color.setHex(0xfef9c3);
      this.hemiLight.intensity = 1.72;
      this.keyLight.color.setHex(0xffffff);
      this.keyLight.intensity = 1.98;
    }

    const ring = this.world.beaconRings.get(npcId);
    if (ring) {
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.color.set('#10B981');
      mat.opacity = 0.92;
    }
    if (allCompleted) {
      this.altarLit = true;
      this.world.altarFlameGroup.visible = true;
      this.world.altarLight.intensity = 5.2;
    }
  }

  public markSideQuestCompleted(questId: SideQuestId) {
    this.completedSideQuestIds.add(questId);
    this.world.updateProgressVisuals(this.completedSubjectIds, this.completedSideQuestIds);
    const sq = this.world.sideQuestShrines.get(questId);
    if (!sq) return;
    sq.completed = true;
    const ringMat = sq.ringMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.set('#10B981');
    const beaconMat = sq.beaconMesh.material as THREE.MeshStandardMaterial;
    beaconMat.color.set('#10B981');
    beaconMat.emissive.set('#059669');
  }

  private setBossHint(msg: string, duration = 2.6) {
    this.bossStatusHint = msg;
    this.bossStatusHintTimer = duration;
    this.emitBossState(true);
  }

  private getBossPhaseLabel(): string {
    if (this.bossStage === 'boss_grab_crush') return 'CRUSHING GRIP!';
    if (this.bossStage === 'refused_ascension') return 'IT REFUSED!';
    if (this.bossStage === 'ignition_stomp_cutscene') return 'IGNITION & STOMP!';
    if (this.bossStage === 'throw_climax') return 'FINAL THROW!';
    if (this.mapDestroyed) return 'MOLTEN COLLAPSE!';
    if (this.bossSeatedOnThrone) return 'THRONE SIEGE';
    if (this.bossStunTimer > 0) return 'STUNNED 2X CRIT!';
    if (this.bossAttackPattern === 'charge' && (this.bossWindupTimer > 0 || this.bossChargeTimer > 0)) {
      return 'TITAN CHARGE!';
    }
    if (this.bossAttackPattern === 'meteors' && this.bossWindupTimer > 0) {
      return 'METEOR VOLLEY!';
    }
    if (this.bossRageTriggered) return 'RAGE MODE!';
    if (!this.hasRefusedThisFight) return 'OVERWHELMING EMPEROR!';
    return 'CALDERA KING';
  }

  private emitBossState(force = false) {
    if (!force && this.bossEmitTimer < 0.06) return;
    this.bossEmitTimer = 0;
    const minionsAlive = this.bossArena.minions.filter((m) => m.alive && !m.dying).length;
    this.callbacks.onBossStateChange?.({
      active: this.bossStage !== 'idle',
      stage: this.bossStage,
      submergeProgress: this.submergeProgress,
      bossHp: Math.max(0, Math.round(this.bossHp)),
      bossMaxHp: this.bossMaxHp,
      playerHp: Math.max(0, Math.round(this.playerHp)),
      playerMaxHp: this.playerMaxHp,
      swordInfused: this.swordInfused,
      minionsAlive,
      minionsDefeated: this.minionsDefeated,
      armyTotal: this.armyTotal,
      bossSeatedOnThrone: this.bossSeatedOnThrone,
      statusHint: this.bossStatusHint,
      cutsceneTime: this.bossCutsceneTime,
      bossDefeatedOnce: this.bossDefeatedOnce,
      playerHurtFlash: this.playerHurtFlash,
      shiftLock: this.shiftLock,
      comboStep: this.comboStep,
      styleCombo: this.styleCombo,
      dashCooldownRatio: THREE.MathUtils.clamp(this.dashCooldown / this.dashCooldownMax, 0, 1),
      lastHitText: this.lastHitText,
      bossPhaseLabel: this.getBossPhaseLabel(),
      bossStunned: this.bossStunTimer > 0,
      refusalSubPhase: this.refusalSubPhase,
      ascensionPhase: this.ascensionPhase,
      impactFrameMode: this.impactFrameMode,
      mapDestroyed: this.mapDestroyed,
      onLavaHazard: this.onLavaHazard,
      throwClimaxResult: this.throwClimaxResult,
      throwAttempts: this.throwAttempts,
      memoryRealm: this.memoryRealmState,
    });
  }

  private resetBossArenaGeometry() {
    const arena = this.bossArena;
    arena.floorSlabs.forEach((slab) => {
      slab.mesh.position.copy(slab.basePos);
      slab.mesh.rotation.set(0, slab.baseRotY, 0);
      slab.mesh.visible = true;
      slab.vx = 0;
      slab.vy = 0;
      slab.vz = 0;
      slab.rotVx = 0;
      slab.rotVz = 0;
    });
    arena.lavaSea.position.y = -2.6;
    arena.lavaSeaLight.intensity = 0;
    arena.rocksGroup.visible = false;
    arena.rockPlatforms.forEach((rock) => {
      rock.group.position.set(rock.x, -4.5, rock.z);
      rock.group.rotation.set(0, 0, 0);
      rock.offsetY = 0;
      rock.velY = 0;
      rock.tiltX = 0;
      rock.tiltZ = 0;
      rock.velTiltX = 0;
      rock.velTiltZ = 0;
      rock.steppedOn = false;
    });
    arena.fireSystem.clear();
    arena.throwTrailGroup.visible = false;
    setBossGrabHandPose(arena.giantBoss, 0, false);
    this.playerSword.flameLight.intensity = 0;
    this.thrownSword.flameLight.intensity = 0;

    this.hasRefusedThisFight = false;
    this.refusalSubPhase = null;
    this.ascensionPhase = null;
    this.impactFrameMode = 'none';
    this.bossDuelTimer = 0;
    this.mapDestroyed = false;
    this.onLavaHazard = false;
    this.lavaBurnCooldown = 0;
    this.stompExecuted = false;
    this.rockPopProgress = 0;
    this.throwClimaxResult = null;
    this.throwAttempts = 0;
    this.throwRetryTimer = 0;
    this.soulCrackPlayed = false;
    this.whisperPlayed = false;
    this.memoryChorusPlayed = false;
    this.soulFusePlayed = false;
    this.ascensionBurstPlayed = false;
    this.calamitySlamDone = false;
    this.crushBeatIndex = 0;
    this.memoryRealmState = null;
    this.memoryRealmDoneThisFight = false;
    this.memorySanctuary.root.visible = false;
    this.memorySanctuary.reset();
  }

  private clearDisassembledBonesAndDust() {
    for (let i = 0; i < this.activeBones.length; i++) {
      const b = this.activeBones[i];
      b.mesh.parent?.remove(b.mesh);
    }
    this.activeBones = [];
    for (let i = 0; i < this.dustParticles.length; i++) {
      const d = this.dustParticles[i];
      d.mesh.parent?.remove(d.mesh);
    }
    this.dustParticles = [];

    this.bossArena.projectiles.forEach((p) => {
      p.active = false;
      p.root.visible = false;
    });
    this.bossArena.telegraphRings.forEach((t) => {
      t.active = false;
      t.mesh.visible = false;
    });
    this.bossArena.pickupOrbs.forEach((o) => {
      o.active = false;
      o.root.visible = false;
    });
    this.bossArena.chargeLaneMesh.visible = false;
    this.bossArena.bossStunStars.visible = false;
  }

  private spawnDustBurst(x: number, y: number, z: number, colorHex = 0xfef3c7, count = 7) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78 });
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.4 + Math.random() * 3.2;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y + 0.14, z);
      this.scene.add(mesh);
      this.dustParticles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 1.4 + Math.random() * 2.2,
        vz: Math.sin(a) * spd,
        life: 0.42,
      });
    }
  }

  private resetMinionRig(m: BossArenaRefs['minions'][number], idx: number, active: boolean, pos?: THREE.Vector3) {
    m.alive = active;
    m.dying = false;
    m.deathTimer = 0;
    m.groundBounces = 0;
    m.hp = m.maxHp;
    m.guardBroken = false;
    if (m.shieldMesh) {
      m.shieldMesh.visible = m.hasShield;
    }
    m.spriteMat.color.setHex(0xffffff);
    setMinionSpriteFrame(m, 0, 0);
    m.attackTimer = 0.35 + (idx % 4) * 0.2;
    m.windupTimer = 0;
    m.hurtFlash = 0;
    m.knockVelX = 0;
    m.velY = 0;
    m.knockVelZ = 0;
    m.rotVelX = 0;
    m.rotVelZ = 0;
    m.fallPitch = 0;
    m.fallRoll = 0;
    m.root.visible = active;
    m.root.position.copy(pos ?? m.spawnPos);
    m.root.rotation.set(0, 0, 0);
    m.root.scale.setScalar(m.baseScale);
  }

  public startBossFight() {
    this.phase = 'playing';
    this.tutorialPlaying = false;
    this.autoTracing = false;
    this.activeDialogueNpcId = null;
    this.activeSpeakerId = null;
    this.fullscreenOverlay = false;
    this.modalOpen = false;
    audioEngine.setCutsceneMusicLevel(1);
    this.clearInputs();
    this.clearDisassembledBonesAndDust();
    this.resetBossArenaGeometry();

    // Place Don Cempa in Outside School Courtyard facing the Grand School Building!
    this.currentRoom = 'outside';
    this.world.setActiveRoom('outside');
    this.plazaGroup.visible = true;
    this.plazaGroup.position.set(0, 0, 0);
    this.world.altarFlameGroup.visible = true;
    this.world.preBossGuideGroup.visible = false;
    this.world.plazaFloorCracksGroup.visible = false;
    this.preBossRoofSmashed = false;
    this.preBossGroundStomped = false;

    this.world.schoolRoofSlabs.forEach((s) => {
      s.mesh.position.set(s.baseX, s.baseY, s.baseZ);
      s.mesh.rotation.set(0, 0, 0);
    });
    (this.world.schoolRoofGlow.material as THREE.MeshBasicMaterial).opacity = 0;
    this.world.lavaFloodPlane.scale.setScalar(0.01);
    this.world.lavaFloodInner.scale.setScalar(0.01);
    this.world.lavaFloodPlane.position.y = 0.04;
    this.world.lavaFloodInner.position.y = 0.06;

    this.world.plazaCrackFissures.forEach((f) => {
      f.scale.set(0.15, 0.25, 0.15);
    });
    this.world.plazaCrackSlabs.forEach((s) => {
      s.mesh.position.set(s.baseX, s.baseY, s.baseZ);
      s.mesh.rotation.set(0, 0, 0);
    });

    this.bossArena.root.visible = false;
    this.bossArena.root.position.set(0, -34, 0);
    this.bossArena.submergeMistRing.visible = false;
    this.bossArena.slashArcGroup.visible = false;
    this.bossArena.shockwaveMesh.visible = false;
    this.bossArena.bossWaveRing.visible = false;
    this.bossArena.volcanoCracksGroup.visible = false;
    this.bossArena.breakoutFlare.visible = false;
    this.bossArena.ascensionBeam.visible = false;
    this.bossArena.throneShieldMesh.visible = true;

    this.setPixelBossMode(true);
    this.world.skyDome.visible = true;
    this.scene.background = _colorPlaza.clone();
    this.scene.fog = new THREE.FogExp2(0x2d174f, 0.0031);
    this.hemiLight.color.copy(_colorHemiPlaza);
    this.hemiLight.groundColor.setHex(0x26153d);
    this.hemiLight.intensity = 1.15;
    this.keyLight.color.setHex(0xffe4b8);
    this.keyLight.intensity = 1.75;
    this.rimLight.color.setHex(0xf472b6);

    if (this.playerRig.heldPropGroup) {
      this.playerRig.heldPropGroup.visible = true;
    }
    this.playerSword.root.visible = false;
    this.playerSword.flameGroup.visible = false;
    this.thrownSword.root.visible = false;

    this.playerPos.set(0, 0, -4.0);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.setBaseFov(52);
    this.camYaw = 0;
    this.camPitch = 0.25;
    this.camDist = 14.5;

    // Temporarily attach Giant Boss & FirePhysicsSystem to Scene for Pre-Cutscene Roof-Smash & Skull Fire!
    const boss = this.bossArena.giantBoss;
    this.scene.add(boss.root);
    this.scene.add(this.bossArena.fireSystem.mesh);
    this.world.setOutsidePanicMode(false);
    boss.root.position.set(0, 38, -34.5);
    boss.root.rotation.set(0, 0, 0);
    boss.root.scale.setScalar(2.35);
    boss.root.visible = true;
    boss.leftLegPivot.rotation.x = 0;
    boss.rightLegPivot.rotation.x = 0;
    (boss.hitRing.material as THREE.MeshBasicMaterial).opacity = 0;

    this.armySpawned = 5;
    this.bossArena.minions.forEach((m, idx) => {
      this.resetMinionRig(m, idx, idx < 5);
    });

    this.bossStage = 'pre_cutscene';
    this.submergeProgress = 0;
    this.bossSeatedOnThrone = true;
    this.bossStandAnimTimer = 0;
    this.bossWaveActive = false;
    this.bossWaveRadius = 0;
    this.bossWaveHitPlayer = false;
    this.bossHp = this.bossMaxHp;
    this.playerHp = this.playerMaxHp;
    this.swordInfused = false;
    this.swordInfuseAnimTimer = 0;
    this.minionsDefeated = 0;
    this.bossAttackTimer = 1.65;
    this.bossWindupTimer = 0;
    this.bossHurtFlash = 0;
    this.bossAttackPattern = 'wave';
    this.bossPatternIndex = 0;
    this.bossChargeTimer = 0;
    this.bossChargeDidHit = false;
    this.bossStunTimer = 0;
    this.bossRageTriggered = false;
    this.throneMeteorTimer = 3.5;
    this.swordSwingTimer = 0;
    this.swordSwingCooldown = 0;
    this.airSlamActive = false;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.styleCombo = 0;
    this.styleResetTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hitStopTimer = 0;
    this.lastHitText = null;
    this.lastHitTimer = 0;
    this.playerInvulnTimer = 0;
    this.playerHurtFlash = 0;
    this.playerKnockVelX = 0;
    this.playerKnockVelZ = 0;
    this.camShakeTimer = 0;
    this.bossCutsceneTime = 0;
    this.bossImpactPlayed = false;
    this.volcanoCrackPlayed = false;
    this.heavenlyBreakoutPlayed = false;
    this.bossStatusHint = null;
    this.bossStatusHintTimer = 0;
    this.minionRespawnTimer = 0;

    audioEngine.playRelicUnlock();
    this.emitBossState(true);
  }

  public skipPreBossCutscene() {
    if (this.bossStage === 'pre_cutscene') {
      // Return giantBoss & fireSystem cleanly to volcanic arena
      const boss = this.bossArena.giantBoss;
      this.bossArena.root.add(boss.root);
      this.bossArena.root.add(this.bossArena.fireSystem.mesh);
      this.bossArena.fireSystem.clear();
      this.world.setOutsidePanicMode(false);
      boss.root.position.set(0, 2.4, -33.2);
      boss.root.rotation.set(0, 0, 0);
      boss.root.scale.setScalar(2.55);
      boss.leftLegPivot.rotation.x = -1.35;
      boss.rightLegPivot.rotation.x = -1.35;

      this.bossStage = 'submerging';
      this.bossCutsceneTime = 0;
      this.submergeProgress = 0;
      this.world.preBossGuideGroup.visible = false;
      this.world.plazaFloorCracksGroup.visible = true;
      this.bossArena.root.visible = true;
      this.bossArena.root.position.y = -34;
      this.bossArena.submergeMistRing.visible = true;
      audioEngine.playVolcanoCrack();
      this.emitBossState(true);
    }
  }

  public beginBossCombat() {
    if (this.bossStage !== 'intro_dialogue' && this.bossStage !== 'defeat') return;
    if (this.bossStage === 'defeat') {
      this.clearDisassembledBonesAndDust();
      this.resetBossArenaGeometry();
      this.bossArena.minions.forEach((m, idx) => {
        this.resetMinionRig(m, idx, idx < 5);
      });
      this.armySpawned = 5;
      this.minionsDefeated = 0;
      this.swordInfused = false;
      this.playerSword.flameGroup.visible = false;
      this.bossHp = this.bossMaxHp;
      this.playerHp = this.playerMaxHp;
      this.bossSeatedOnThrone = true;
      this.bossAttackPattern = 'wave';
      this.bossPatternIndex = 0;
      this.bossChargeTimer = 0;
      this.bossStunTimer = 0;
      this.bossRageTriggered = false;
      this.throneMeteorTimer = 2.6;
      this.styleCombo = 0;
      this.styleResetTimer = 0;
      this.airSlamActive = false;
      this.bossArena.throneShieldMesh.visible = true;
      this.bossArena.giantBoss.root.position.set(0, 2.4, -33.2);
      this.bossArena.giantBoss.root.rotation.set(0, 0, 0);
      this.bossArena.giantBoss.root.scale.setScalar(2.55);
      this.bossArena.giantBoss.root.visible = true;
      this.playerPos.set(0, 0, 29.0);
      this.playerVel.set(0, 0, 0);
    }
    this.bossStage = 'combat';
    this.setPixelBossMode(true);
    this.bossStatusHint = 'Parry [F] throws, Air-Slam [Space+F], & bait Boss into Pillars!';
    this.bossStatusHintTimer = 4.2;
    this.clearInputs();
    this.emitBossState(true);
  }

  public submitThrowMultiplier(stars: number) {
    if (this.bossStage !== 'throw_climax') return;
    const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
    this.throwAttempts += 1;
    const success = clampedStars >= 3;
    const ratingLabels = [
      '',
      '1★ GRAZED! TOO WEAK!',
      '2★ GLANCING! TRY AGAIN!',
      '3★ HEROIC LAUNCH!',
      '4★ BLAZING LANCE!',
      '5★ SUPERCRITICAL SPEAR!',
    ];
    this.throwClimaxResult = {
      stars: clampedStars,
      success,
      multiplierText: ratingLabels[clampedStars] ?? '3★ HEROIC LAUNCH!',
    };
    audioEngine.playTimingStarHit(clampedStars);

    if (success) {
      this.bossHp = 0;
      this.bossStage = 'finisher_cutscene';
      this.bossCutsceneTime = 0;
      this.bossImpactPlayed = false;
      this.volcanoCrackPlayed = false;
      this.heavenlyBreakoutPlayed = false;
      this.swordSwingTimer = 0;
      this.bossStatusHint = null;
      this.lastHitText = `${clampedStars}★ FINISHER THROW!`;
      this.lastHitTimer = 1.6;
      this.finisherStartPos.copy(this.playerPos);
      this.finisherHitPos.set(
        this.bossArena.giantBoss.root.position.x,
        11.2,
        this.bossArena.giantBoss.root.position.z
      );
      resetCharacterRigPose(this.playerRig);
    } else {
      this.throwRetryTimer = 1.05;
      this.camShakeTimer = 0.28;
      this.bossArena.fireSystem.emitLavaSplash(0, -0.95, 4, 14);
    }
    this.emitBossState(true);
  }

  public triggerDodgeDash() {
    if (this.bossStage !== 'combat' || this.phase !== 'playing' || this.modalOpen) return;
    if (this.dashCooldown > 0 || this.swordInfuseAnimTimer > 0) return;

    let inX = this.touchMoveX;
    let inZ = this.touchMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inZ -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inZ += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inX += 1;

    if (Math.hypot(inX, inZ) > 0.1) {
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const wx = inX * cosY + inZ * sinY;
      const wz = -inX * sinY + inZ * cosY;
      const l = Math.hypot(wx, wz) || 1;
      this.dashDirX = wx / l;
      this.dashDirZ = wz / l;
      this.playerYaw = Math.atan2(this.dashDirX, this.dashDirZ);
    } else {
      this.dashDirX = Math.sin(this.playerYaw);
      this.dashDirZ = Math.cos(this.playerYaw);
    }

    this.dashTimer = 0.24;
    this.dashCooldown = this.dashCooldownMax;
    this.playerInvulnTimer = Math.max(this.playerInvulnTimer, 0.36);
    this.spawnDustBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 0xfef08a, 8);
    audioEngine.playDash();
    this.emitBossState(true);
  }

  public swingSword() {
    if (this.bossStage !== 'combat' || this.phase !== 'playing' || this.modalOpen) return;
    if (this.swordSwingCooldown > 0 || this.swordInfuseAnimTimer > 0) return;

    // 1. Check immediate Projectile Parry/Deflect window right on swing!
    this.tryParryProjectiles();

    // 2. Air Meteor Slam if swinging while mid-air!
    if (!this.isGrounded && this.playerPos.y > 0.75 && !this.airSlamActive) {
      this.airSlamActive = true;
      this.playerVel.y = -22.0;
      this.swordSwingTimer = 0.48;
      this.swordSwingCooldown = 0.4;
      this.swordSwingDidHit = true;
      const arc = this.bossArena.slashArcGroup;
      arc.visible = true;
      arc.position.set(this.playerPos.x, this.playerPos.y + 0.95, this.playerPos.z);
      arc.lookAt(this.camera.position.x, this.playerPos.y + 0.95, this.camera.position.z);
      if (arc.children[0]) {
        arc.children[0].rotation.set(0, 0, Math.PI);
        arc.children[0].scale.set(1, 1, 1);
      }
      arc.scale.setScalar(1.25);
      this.bossArena.slashArcMat.color.setHex(0xfef08a);
      this.bossArena.slashArcMat.opacity = 0.95;
      this.lastHitText = 'AIR METEOR SLAM!';
      this.lastHitTimer = 0.7;
      audioEngine.playSwordSwing(true);
      this.emitBossState(true);
      return;
    }

    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = 1.25;
    this.swordSwingTimer = 0.44;
    this.swordSwingCooldown = this.comboStep === 3 ? 0.48 : 0.36;
    this.swordSwingDidHit = false;

    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    const lunge = this.dashTimer > 0 ? 11.5 : this.comboStep === 3 ? 7.6 : 4.8;
    this.playerVel.x = fwdX * lunge;
    this.playerVel.z = fwdZ * lunge;

    const dirRow = this.playerRig.spriteDirRow;
    const baseSlashZ =
      dirRow === 0
        ? Math.PI
        : dirRow === 1
        ? 0
        : dirRow === 2
        ? Math.PI * 0.5
        : -Math.PI * 0.5;
    const arc = this.bossArena.slashArcGroup;
    arc.visible = true;
    arc.position.set(this.playerPos.x, this.playerPos.y + 1.22, this.playerPos.z);
    arc.lookAt(this.camera.position.x, this.playerPos.y + 1.22, this.camera.position.z);
    if (arc.children[0]) {
      arc.children[0].rotation.set(0, 0, baseSlashZ);
      arc.children[0].scale.set(this.comboStep === 2 ? -1 : 1, 1, 1);
    }
    arc.scale.setScalar(this.comboStep === 3 || this.dashTimer > 0 ? 1.38 : 1.08);
    this.bossArena.slashArcMat.color.setHex(this.swordInfused ? 0xf97316 : 0xfef08a);
    this.bossArena.slashArcMat.opacity = 0.96;

    audioEngine.playSwordSwing(this.swordInfused, this.comboStep);
    this.emitBossState(true);
  }

  public infuseSwordWithAltarFire() {
    // Sword ignition now triggers dramatically inside the post-Refusal Ascension cutscene
  }

  public advanceBossCutsceneDialogue() {
    if (this.bossStage === 'pre_cutscene') {
      this.skipPreBossCutscene();
      return;
    }
    if (this.bossStage !== 'finisher_cutscene') return;
    const T = BOSS_CUTSCENE_TIMINGS;
    if (this.bossCutsceneTime >= T.FINISHER_DEATH_PAUSE_END && this.bossCutsceneTime < T.FINISHER_SPEECH_END) {
      this.bossCutsceneTime = T.FINISHER_PRE_BACKSTORY_PAUSE_END;
      audioEngine.setCutsceneMusicLevel(0.45);
      this.emitBossState(true);
    } else if (
      this.bossCutsceneTime >= T.FINISHER_PRE_BACKSTORY_PAUSE_END &&
      this.bossCutsceneTime < T.FINISHER_BEAT1_END
    ) {
      this.bossCutsceneTime = T.FINISHER_BEAT1_END;
      this.emitBossState(true);
    } else if (this.bossCutsceneTime >= T.FINISHER_BEAT1_END && this.bossCutsceneTime < T.FINISHER_BEAT2_END) {
      this.bossCutsceneTime = T.FINISHER_BEAT2_END;
      this.emitBossState(true);
    } else if (this.bossCutsceneTime >= T.FINISHER_BEAT2_END && this.bossCutsceneTime < T.FINISHER_BEAT3_END) {
      this.bossCutsceneTime = T.FINISHER_BEAT3_END;
      this.emitBossState(true);
    }
  }

  public skipBossCutscene() {
    if (this.bossStage === 'pre_cutscene') {
      this.skipPreBossCutscene();
      return;
    }
    if (this.bossStage === 'boss_grab_crush') {
      this.impactFrameMode = 'none';
      this.playerRig.torsoPivot.scale.set(1, 1, 1);
      setBossGrabHandPose(this.bossArena.giantBoss, 0, false);
      this.bossArena.giantBoss.root.position.set(0, 0, -14.0);
      this.bossArena.giantBoss.root.rotation.set(0, 0, 0);
      this.bossArena.giantBoss.upperPivot.rotation.set(0, 0, 0);
      this.bossArena.giantBoss.leftArmPivot.rotation.set(0, 0, 0);
      this.bossArena.giantBoss.rightArmPivot.rotation.set(0, 0, 0);
      this.playerPos.set(0, 0, 5.5);
      resetCharacterRigPose(this.playerRig);
      this.triggerUndertaleRefusal();
      return;
    }
    if (this.bossStage === 'refused_ascension') {
      audioEngine.setCutsceneMusicLevel(1);
      this.playerHp = this.playerMaxHp;
      this.swordInfused = true;
      this.playerSword.root.visible = true;
      this.playerSword.flameGroup.visible = true;
      setBossGrabHandPose(this.bossArena.giantBoss, 0, false);
      this.bossStage = 'ignition_stomp_cutscene';
      this.bossCutsceneTime = BOSS_CUTSCENE_TIMINGS.STOMP_LANDING_END * 0.65;
      this.refusalSubPhase = null;
      this.ascensionPhase = null;
      this.impactFrameMode = 'none';
      this.stompExecuted = false;
      this.rockPopProgress = 0;
      this.bossArena.ascensionBeam.visible = false;
      resetCharacterRigPose(this.playerRig);
      this.emitBossState(true);
      return;
    }
    if (this.bossStage === 'ignition_stomp_cutscene') {
      if (!this.stompExecuted) {
        this.executeBossFloorShatterStomp();
      }
      this.swordInfused = true;
      this.playerSword.root.visible = true;
      this.playerSword.flameGroup.visible = true;
      this.bossArena.rocksGroup.visible = true;
      this.rockPopProgress = 1;
      this.bossArena.rockPlatforms.forEach((rock) => {
        rock.group.position.y = rock.restY;
        rock.group.rotation.set(0, 0, 0);
        rock.offsetY = 0;
        rock.velY = 0;
        rock.tiltX = 0;
        rock.tiltZ = 0;
      });
      this.bossArena.lavaSea.position.y = -1.15;
      this.bossArena.lavaSeaLight.intensity = 9.2;
      this.playerPos.set(0, this.bossArena.rockPlatforms[2]?.restY ?? 0.55, 14.0);
      this.playerVel.set(0, 0, 0);
      this.isGrounded = true;
      this.bossArena.giantBoss.root.position.set(0, 0.72, -18.5);
      this.bossStage = 'combat';
      this.setPixelBossMode(true);
      resetCharacterRigPose(this.playerRig);
      this.setBossHint('FLOOR IS LAVA! Hop Basalt Rocks & Drain El Rey Calavera!', 3.2);
      this.emitBossState(true);
      return;
    }
    if (this.bossStage === 'memory_realm') {
      this.completeMemoryRealmToBackstory();
      return;
    }
    if (this.bossStage !== 'finisher_cutscene') return;
    this.bossDefeatedOnce = true;
    this.exitBossFight();
    this.callbacks.onBossVictoryComplete?.();
  }

  public triggerMemoryRealmAction() {
    if (this.bossStage !== 'memory_realm') return;
    const res = this.memorySanctuary.triggerContextAction();
    if (res === 'candle') {
      const count = Math.max(1, (this.memoryRealmState?.memoriesKindled ?? 0) + 1);
      audioEngine.playMemoryCandleKindle(count);
    } else if (res === 'summit') {
      audioEngine.playSummitOfrendaLight();
    }
  }

  private enterMemorySanctuaryRealm() {
    this.memoryRealmDoneThisFight = true;
    this.bossStage = 'memory_realm';
    this.memorySanctuary.reset();
    this.memorySanctuary.root.visible = true;
    this.bossArena.root.visible = false;
    this.plazaGroup.visible = false;
    this.world.skyDome.visible = false;
    this.setPixelBossMode(true);

    this.scene.background = new THREE.Color(0x090714);
    this.scene.fog = new THREE.FogExp2(0x0c091a, 0.0115);
    this.hemiLight.color.setHex(0xc4b5fd);
    this.hemiLight.groundColor.setHex(0x16112b);
    this.hemiLight.intensity = 1.05;
    this.keyLight.color.setHex(0xddd6fe);
    this.keyLight.intensity = 1.15;
    this.rimLight.color.setHex(0xf59e0b);

    this.playerSword.root.visible = false;
    this.playerSword.flameGroup.visible = false;
    this.thrownSword.root.visible = false;
    this.playerPos.copy(this.memorySanctuary.spawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerKnockVelX = 0;
    this.playerKnockVelZ = 0;
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDist = 14.5;
    this.isGrounded = true;
    resetCharacterRigPose(this.playerRig);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.camera.position.set(0, 9.5, this.playerPos.z + 13.5);
    this.camera.lookAt(0, 1.8, this.playerPos.z - 6);

    audioEngine.setCutsceneMusicLevel(0.85, 20000);
    this.emitBossState(true);
  }

  public completeMemoryRealmToBackstory() {
    this.memorySanctuary.root.visible = false;
    this.memoryRealmState = null;
    this.bossArena.root.visible = true;
    this.bossStage = 'finisher_cutscene';
    this.bossCutsceneTime = BOSS_CUTSCENE_TIMINGS.FINISHER_PRE_BACKSTORY_PAUSE_END;

    this.scene.background = _colorVolcanic.clone();
    this.scene.fog = new THREE.FogExp2(0x360d0e, 0.0068);
    this.hemiLight.color.copy(_colorHemiBoss);
    this.hemiLight.groundColor.setHex(0x3b0f0a);
    this.hemiLight.intensity = 1.05;
    this.keyLight.color.setHex(0xffb454);
    this.keyLight.intensity = 1.45;
    this.rimLight.color.setHex(0xef4444);

    audioEngine.setCutsceneMusicLevel(0.7, 19500);
    this.emitBossState(true);
  }

  public exitBossFight() {
    this.bossStage = 'idle';
    this.submergeProgress = 0;
    this.swordInfuseAnimTimer = 0;
    this.swordSwingTimer = 0;
    this.swordSwingCooldown = 0;
    this.airSlamActive = false;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.styleCombo = 0;
    this.styleResetTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.bossWindupTimer = 0;
    this.bossWaveActive = false;
    this.bossChargeTimer = 0;
    this.bossStunTimer = 0;
    this.bossRageTriggered = false;
    this.bossAttackPattern = 'wave';
    this.bossPatternIndex = 0;
    this.hitStopTimer = 0;
    this.lastHitText = null;
    this.lastHitTimer = 0;
    this.camShakeTimer = 0;
    this.playerHurtFlash = 0;
    this.playerKnockVelX = 0;
    this.playerKnockVelZ = 0;
    this.volcanoCrackPlayed = false;
    this.heavenlyBreakoutPlayed = false;
    this.whisperPlayed = false;
    audioEngine.setCutsceneMusicLevel(1);
    this.clearInputs();
    this.clearDisassembledBonesAndDust();
    this.resetBossArenaGeometry();
    this.setPixelBossMode(false);

    if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
    this.bossArena.root.add(this.bossArena.giantBoss.root);
    this.bossArena.root.add(this.bossArena.fireSystem.mesh);
    this.world.setOutsidePanicMode(false);
    this.bossArena.root.visible = false;
    this.memorySanctuary.root.visible = false;
    this.memoryRealmState = null;
    this.bossArena.root.position.set(0, 0, 0);
    this.bossArena.submergeMistRing.visible = false;
    this.bossArena.slashArcGroup.visible = false;
    this.bossArena.volcanoCracksGroup.visible = false;
    this.bossArena.breakoutFlare.visible = false;
    this.bossArena.ascensionBeam.visible = false;
    this.bossArena.bossWaveRing.visible = false;
    this.world.preBossGuideGroup.visible = false;
    this.world.plazaFloorCracksGroup.visible = false;
    this.world.schoolRoofSlabs.forEach((s) => {
      s.mesh.position.set(s.baseX, s.baseY, s.baseZ);
      s.mesh.rotation.set(0, 0, 0);
    });
    (this.world.schoolRoofGlow.material as THREE.MeshBasicMaterial).opacity = 0;
    this.plazaGroup.visible = true;
    this.plazaGroup.position.set(0, 0, 0);
    this.playerRig.torsoPivot.scale.set(1, 1, 1);

    this.world.skyDome.visible = true;
    this.scene.background = _colorPlaza.clone();
    this.scene.fog = new THREE.FogExp2(0x2d174f, 0.0031);
    this.hemiLight.color.copy(_colorHemiPlaza);
    this.hemiLight.groundColor.setHex(0x26153d);
    this.hemiLight.intensity = 1.15;
    this.keyLight.color.setHex(0xffe4b8);
    this.keyLight.intensity = 1.75;
    this.rimLight.color.setHex(0xf472b6);

    if (this.playerRig.heldPropGroup) {
      this.playerRig.heldPropGroup.visible = true;
    }
    this.playerSword.root.visible = false;
    this.playerSword.flameGroup.visible = false;
    this.thrownSword.root.visible = false;

    this.currentRoom = 'outside';
    this.world.setActiveRoom('outside');
    this.playerPos.set(0, 0, 14);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.setBaseFov(34);
    this.camYaw = 0;
    this.camPitch = 0.48;
    this.camDist = 16.5;
    this.isGrounded = true;
    resetCharacterRigPose(this.playerRig);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.set(0, this.playerYaw, 0);
    this.camera.position.set(0, 12, 24);
    this.camera.lookAt(0, 1.8, 10);

    this.emitBossState(true);
    this.emitTelemetry(0.1);
  }

  private sampleGroundHeight(x: number, z: number): number {
    if (this.bossStage === 'memory_realm') {
      return this.memorySanctuary.sampleGroundHeight(x, z);
    }
    if (this.bossStage !== 'idle') {
      if (this.mapDestroyed) {
        for (let i = 0; i < this.bossArena.rockPlatforms.length; i++) {
          const rock = this.bossArena.rockPlatforms[i];
          if (Math.hypot(x - rock.x, z - rock.z) < rock.radius + 0.35) {
            return Math.max(-0.5, rock.group.position.y);
          }
        }
        for (let i = 0; i < this.bossArena.pillarCoords.length; i++) {
          const p = this.bossArena.pillarCoords[i];
          if (Math.hypot(x - p.x, z - p.z) < p.radius + 1.25) {
            return 0.45;
          }
        }
        if (Math.abs(x) < 10.2 && z < -22.2) return 0.65;
        return -1.05;
      }
      return 0;
    }

    if (this.currentRoom === 'math') {
      const bridgeH = sampleBridgeWalkHeight(x, z);
      if (bridgeH !== null) return bridgeH;
    }

    if (this.currentRoom === 'outside') {
      const distCenter = Math.hypot(x, z);
      if (distCenter < 2.95) return 2.16;
      if (distCenter < 4.8) return 1.34;
      if (distCenter < 6.7) return 0.62;
    }

    if (isWalkableWorldPoint(x, z, 0, this.currentRoom)) return 0;
    return terrainHeightAt(x, z, this.currentRoom);
  }

  private resolveHorizontalCollisions(nextX: number, nextZ: number): { x: number; z: number } {
    if (this.bossStage === 'memory_realm') {
      return this.memorySanctuary.resolveCollision(nextX, nextZ);
    }
    let x = nextX;
    let z = nextZ;
    const radius = 0.65;

    if (this.bossStage !== 'idle') {
      const arenaR = 48.5;
      const d = Math.hypot(x, z);
      if (d > arenaR) {
        x = (x / d) * arenaR;
        z = (z / d) * arenaR;
      }
      for (let i = 0; i < this.bossArena.pillarCoords.length; i++) {
        const p = this.bossArena.pillarCoords[i];
        const dp = Math.hypot(x - p.x, z - p.z);
        const minR = p.radius + 0.45;
        if (dp < minR && dp > 0.001) {
          x = p.x + ((x - p.x) / dp) * minR;
          z = p.z + ((z - p.z) / dp) * minR;
        }
      }
      if (Math.abs(x) < 9.8 && z < -26.5) {
        z = -26.5;
      }
      return { x, z };
    }

    const onBridgeCorridor =
      this.currentRoom === 'math' &&
      Math.abs(z - BRIDGE_CENTER_Z) <= 2.9 &&
      x >= 263.5 &&
      x <= 343.5;
    if (!onBridgeCorridor) {
      const clamped = clampToWalkableWorld(
        this.playerPos.x,
        this.playerPos.z,
        x,
        z,
        this.currentRoom
      );
      x = clamped.x;
      z = clamped.z;
    }

    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (c.room !== this.currentRoom) continue;
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        const pushLeft = x + radius - c.minX;
        const pushRight = c.maxX - (x - radius);
        const pushTop = z + radius - c.minZ;
        const pushBottom = c.maxZ - (z - radius);
        const minPush = Math.min(pushLeft, pushRight, pushTop, pushBottom);
        if (minPush === pushLeft) x = c.minX - radius;
        else if (minPush === pushRight) x = c.maxX + radius;
        else if (minPush === pushTop) z = c.minZ - radius;
        else z = c.maxZ + radius;
      }
    }

    if (!onBridgeCorridor && !isWalkableWorldPoint(x, z, 0.25, this.currentRoom)) {
      const safe = clampToWalkableWorld(
        this.playerPos.x,
        this.playerPos.z,
        x,
        z,
        this.currentRoom
      );
      x = safe.x;
      z = safe.z;
    }

    return { x, z };
  }

  private updatePlayer(dt: number, elapsed: number) {
    const bossLocked =
      this.bossStage === 'pre_cutscene' ||
      this.bossStage === 'submerging' ||
      this.bossStage === 'intro_dialogue' ||
      this.bossStage === 'boss_grab_crush' ||
      this.bossStage === 'refused_ascension' ||
      this.bossStage === 'ignition_stomp_cutscene' ||
      this.bossStage === 'throw_climax' ||
      this.bossStage === 'finisher_cutscene' ||
      this.bossStage === 'defeat';

    if (
      this.phase !== 'playing' ||
      this.activeDialogueNpcId ||
      this.modalOpen ||
      this.tutorialPlaying ||
      bossLocked
    ) {
      this.clearInputs();
      if (
        this.bossStage !== 'boss_grab_crush' &&
        this.bossStage !== 'refused_ascension' &&
        this.bossStage !== 'ignition_stomp_cutscene' &&
        this.bossStage !== 'throw_climax' &&
        this.bossStage !== 'finisher_cutscene'
      ) {
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
      }
      return;
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
      if (this.comboResetTimer === 0) this.comboStep = 0;
    }
    if (this.styleResetTimer > 0) {
      this.styleResetTimer = Math.max(0, this.styleResetTimer - dt);
      if (this.styleResetTimer === 0) this.styleCombo = 0;
    }
    if (this.lastHitTimer > 0) {
      this.lastHitTimer = Math.max(0, this.lastHitTimer - dt);
      if (this.lastHitTimer === 0) this.lastHitText = null;
    }

    if (!document.hasFocus()) {
      this.heldKeys.clear();
    }

    if (this.heldKeys.has('KeyQ')) this.camYaw += 1.9 * dt;
    if (this.heldKeys.has('KeyR')) this.camYaw -= 1.9 * dt;

    if (this.autoTracing) {
      this.autoTraceMathX += dt * 3.8;
      if (this.autoTraceMathX >= 44) {
        this.autoTraceMathX = 44;
        this.autoTracing = false;
      }
      const wx = mathXToWorldX(this.autoTraceMathX);
      const wy = mathYToWorldY(evalMathPathY(this.autoTraceMathX));
      this.playerPos.set(wx, wy, BRIDGE_CENTER_Z);
      this.playerYaw = Math.PI / 2;
      this.isGrounded = true;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      animateCharacterRig(this.playerRig, dt, 0.85, true, false, elapsed);
      return;
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.playerVel.x = this.dashDirX * 18.5;
      this.playerVel.z = this.dashDirZ * 18.5;
    } else {
      let inX = this.touchMoveX;
      let inZ = this.touchMoveZ;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inZ -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inZ += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inX -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inX += 1;

      const inputLen = Math.hypot(inX, inZ);
      if (inputLen > 1) {
        inX /= inputLen;
        inZ /= inputLen;
      }

      const maxSpeed = this.bossStage === 'combat' ? 9.8 : 7.6;
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const moveWorldX = inX * cosY + inZ * sinY;
      const moveWorldZ = -inX * sinY + inZ * cosY;

      const damping = this.isGrounded
        ? inputLen > 0
          ? 14
          : 22
        : inputLen > 0
        ? 7.5
        : 4.2;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, moveWorldX * maxSpeed, damping, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, moveWorldZ * maxSpeed, damping, dt);
      if (this.isGrounded && inputLen === 0 && Math.hypot(this.playerVel.x, this.playerVel.z) < 0.25) {
        this.playerVel.x = 0;
        this.playerVel.z = 0;
      }
    }

    if (Math.hypot(this.playerKnockVelX, this.playerKnockVelZ) > 0.1) {
      this.playerKnockVelX *= Math.max(0, 1 - dt * 6.5);
      this.playerKnockVelZ *= Math.max(0, 1 - dt * 6.5);
    } else {
      this.playerKnockVelX = 0;
      this.playerKnockVelZ = 0;
    }

    if (this.isGrounded) this.coyoteTimer = 0.12;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVel.y = 9.4;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.spawnDustBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 0xfef3c7, 5);
      audioEngine.playJump();
    }

    this.playerVel.y -= 25 * dt;

    const nextX = this.playerPos.x + (this.playerVel.x + this.playerKnockVelX) * dt;
    const nextZ = this.playerPos.z + (this.playerVel.z + this.playerKnockVelZ) * dt;
    const resolved = this.resolveHorizontalCollisions(nextX, nextZ);
    this.playerPos.x = resolved.x;
    this.playerPos.z = resolved.z;

    this.playerPos.y += this.playerVel.y * dt;
    const floorY = this.sampleGroundHeight(this.playerPos.x, this.playerPos.z);

    if (this.lavaBurnCooldown > 0) {
      this.lavaBurnCooldown = Math.max(0, this.lavaBurnCooldown - dt);
    }

    // Molten Lava Pool Hazard when Arena Floor has been Destroyed!
    if (this.bossStage === 'combat' && this.mapDestroyed && floorY < -0.5) {
      this.onLavaHazard = true;
      if (this.playerPos.y <= -0.72) {
        this.playerPos.y = -0.72;
        this.playerVel.y = 10.6;
        this.isGrounded = false;
        this.bossArena.fireSystem.emitLavaSplash(this.playerPos.x, -0.95, this.playerPos.z, 12);
        audioEngine.playLavaSplash();

        // Nudge toward nearest safe basalt rock platform
        let bestRock = this.bossArena.rockPlatforms[0];
        let bestDist = Infinity;
        for (let r = 0; r < this.bossArena.rockPlatforms.length; r++) {
          const rock = this.bossArena.rockPlatforms[r];
          const rd = Math.hypot(rock.x - this.playerPos.x, rock.z - this.playerPos.z);
          if (rd < bestDist) {
            bestDist = rd;
            bestRock = rock;
          }
        }
        if (bestRock) {
          const nx = (bestRock.x - this.playerPos.x) / (bestDist || 1);
          const nz = (bestRock.z - this.playerPos.z) / (bestDist || 1);
          this.playerKnockVelX = nx * 7.2;
          this.playerKnockVelZ = nz * 7.2;
        }
        if (this.lavaBurnCooldown <= 0) {
          this.lavaBurnCooldown = 0.72;
          this.damagePlayer(8, this.playerPos.x, this.playerPos.z - 1, 0);
        }
      }
    } else {
      this.onLavaHazard = false;
    }

    if (this.playerPos.y <= floorY) {
      const wasAirborne = !this.isGrounded;
      const impactSpeed = this.playerVel.y;
      if (wasAirborne && impactSpeed < -5) {
        this.spawnDustBurst(this.playerPos.x, floorY, this.playerPos.z, 0xfef3c7, 6);
        audioEngine.playLand();
      }
      this.playerPos.y = floorY;
      this.playerVel.y = 0;
      this.isGrounded = true;

      // Apply buoyant lava wobble impulse & continuous off-center lean torque when standing on broken basalt rocks!
      if (this.bossStage === 'combat' && this.mapDestroyed && floorY >= -0.5) {
        for (let i = 0; i < this.bossArena.rockPlatforms.length; i++) {
          const rock = this.bossArena.rockPlatforms[i];
          const offX = this.playerPos.x - rock.x;
          const offZ = this.playerPos.z - rock.z;
          if (Math.hypot(offX, offZ) < rock.radius + 0.35) {
            if (wasAirborne && impactSpeed < -2.5) {
              rock.velY -= Math.min(4.6, Math.abs(impactSpeed) * 0.32);
              this.bossArena.fireSystem.emitLavaSplash(rock.x, -1.02, rock.z, 8);
              if (!rock.steppedOn) {
                rock.steppedOn = true;
                audioEngine.playLand();
              }
            }
            const leverX = THREE.MathUtils.clamp(offX / rock.radius, -1, 1);
            const leverZ = THREE.MathUtils.clamp(offZ / rock.radius, -1, 1);
            rock.velTiltX += leverZ * 1.45 * dt;
            rock.velTiltZ -= leverX * 1.45 * dt;
            break;
          }
        }
      }

      if (this.airSlamActive && this.bossStage === 'combat') {
        this.airSlamActive = false;
        this.triggerAirSlamExplosion();
      } else {
        this.airSlamActive = false;
      }
    } else if (this.playerPos.y > floorY + 0.14) {
      this.isGrounded = false;
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.shiftLock) {
      this.playerYaw = this.camYaw + Math.PI;
    } else if (horizSpeed > 0.6 && this.dashTimer <= 0) {
      const targetYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, 14 * dt);
    }

    if (horizSpeed > 0.6 && this.isGrounded && this.dashTimer <= 0) {
      this.stepAccum += horizSpeed * dt;
      if (this.stepAccum > 2.35) {
        this.stepAccum = 0;
        const onBridge = sampleBridgeWalkHeight(this.playerPos.x, this.playerPos.z) !== null;
        audioEngine.playFootstep(onBridge);
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    animateCharacterRig(
      this.playerRig,
      dt,
      Math.min(1.15, horizSpeed / 7.8),
      this.isGrounded,
      false,
      elapsed
    );

    if (this.dashTimer > 0) {
      this.playerRig.torsoPivot.rotation.x = 0.52;
    }

    if (this.bossStage === 'combat' || this.bossStage === 'intro_dialogue') {
      const dirRow = this.playerRig.spriteDirRow; // 0=down, 1=up, 2=left, 3=right
      const facingLeft = dirRow === 2;
      const facingUp = dirRow === 1;
      const facingDown = dirRow === 0;
      const sideSign = facingLeft ? -1 : 1;

      this.playerSword.root.rotation.set(0, 0, 0);

      if (this.bossStage === 'combat' && this.swordSwingTimer > 0) {
        setCharacterSpriteCol(this.playerRig, 3);
        this.playerRig.weaponShoulderPivot.rotation.x = 0;
        this.playerRig.weaponShoulderPivot.rotation.y = 0;

        if (this.airSlamActive) {
          // 2D Downward Plunge Thrust
          this.playerRig.weaponGripPivot.scale.set(sideSign, 1, 1);
          this.playerRig.weaponShoulderPivot.position.set(0.28 * sideSign, 0.72, 0.16);
          this.playerRig.weaponShoulderPivot.rotation.z = Math.PI;
          this.playerRig.weaponShoulderPivot.scale.setScalar(1.12);
          this.playerRig.spriteBillboard.rotation.z = 0;
        } else {
          // Classic 2D Action-RPG Swing Curve: quick cock-back -> whip sweep -> crisp follow-through
          const p = 1 - Math.min(1, this.swordSwingTimer / 0.44);
          let sweep = 0;
          if (p < 0.14) {
            sweep = -(p / 0.14) * 0.18;
          } else if (p < 0.72) {
            const s = (p - 0.14) / 0.58;
            sweep = -0.18 + (1 - Math.pow(1 - s, 3)) * 1.18;
          } else {
            sweep = 1.0;
          }
          const tSweep = THREE.MathUtils.clamp(sweep, -0.2, 1.0);
          const scalePop = this.comboStep === 3 ? 1.24 : 1.12;
          this.playerRig.weaponShoulderPivot.scale.setScalar(scalePop);

          if (facingUp) {
            // Facing away toward boss: wide 2D overhead arc across 12 o'clock
            this.playerRig.weaponGripPivot.scale.set(this.comboStep === 2 ? -1 : 1, 1, 1);
            const fromZ = this.comboStep === 2 ? 1.35 : this.comboStep === 3 ? -1.72 : -1.38;
            const toZ = this.comboStep === 2 ? -1.35 : this.comboStep === 3 ? 1.72 : 1.38;
            const zAng = THREE.MathUtils.lerp(fromZ, toZ, tSweep);
            this.playerRig.weaponShoulderPivot.position.set(
              THREE.MathUtils.lerp(this.comboStep === 2 ? -0.46 : 0.46, this.comboStep === 2 ? 0.46 : -0.46, tSweep),
              1.24,
              0.14
            );
            this.playerRig.weaponShoulderPivot.rotation.z = zAng;
            this.playerRig.spriteBillboard.rotation.z = Math.sin(p * Math.PI) * (this.comboStep === 2 ? -0.11 : 0.11);
          } else if (facingDown) {
            // Facing camera: wide 2D sweep across front (6 o'clock)
            this.playerRig.weaponGripPivot.scale.set(this.comboStep === 2 ? -1 : 1, 1, 1);
            const fromZ = this.comboStep === 2 ? -4.42 : this.comboStep === 3 ? 0.35 : -1.85;
            const toZ = this.comboStep === 2 ? -1.85 : this.comboStep === 3 ? -Math.PI : -4.42;
            this.playerRig.weaponShoulderPivot.position.set(
              THREE.MathUtils.lerp(this.comboStep === 2 ? -0.46 : 0.46, this.comboStep === 2 ? 0.46 : -0.46, tSweep),
              0.78,
              0.16
            );
            this.playerRig.weaponShoulderPivot.rotation.z = THREE.MathUtils.lerp(fromZ, toZ, tSweep);
            this.playerRig.spriteBillboard.rotation.z = Math.sin(p * Math.PI) * (this.comboStep === 2 ? 0.11 : -0.11);
          } else {
            // Facing Left or Right: 2D overhead chop / rising up-slash / heavy cleave
            this.playerRig.weaponGripPivot.scale.set(sideSign, 1, 1);
            const fromZ =
              this.comboStep === 2 ? -2.18 * sideSign : this.comboStep === 3 ? 1.42 * sideSign : 0.96 * sideSign;
            const toZ =
              this.comboStep === 2 ? 0.92 * sideSign : this.comboStep === 3 ? -2.55 * sideSign : -2.22 * sideSign;
            this.playerRig.weaponShoulderPivot.position.set(
              0.50 * sideSign,
              THREE.MathUtils.lerp(this.comboStep === 2 ? 0.82 : 1.04, this.comboStep === 2 ? 1.04 : 0.84, tSweep),
              0.15
            );
            this.playerRig.weaponShoulderPivot.rotation.z = THREE.MathUtils.lerp(fromZ, toZ, tSweep);
            this.playerRig.spriteBillboard.rotation.z = -Math.sin(p * Math.PI) * 0.14 * sideSign;
          }
        }
      } else {
        // Ready 2D Guard Stance matching Don Cempa's current 2D sprite facing direction
        this.playerRig.weaponGripPivot.scale.set(facingLeft ? -1 : 1, 1, 1);
        const targetX = facingLeft ? -0.48 : 0.50;
        const targetY = 0.90;
        const targetZ = facingUp ? -0.06 : 0.13;
        const targetZRot = facingLeft
          ? 0.62 + Math.sin(elapsed * 4.2) * 0.05
          : (facingDown ? -0.46 : -0.56) - Math.sin(elapsed * 4.2) * 0.05;

        this.playerRig.weaponShoulderPivot.position.x = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.position.x,
          targetX,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.position.y = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.position.y,
          targetY,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.position.z = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.position.z,
          targetZ,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.rotation.x = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.rotation.x,
          0,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.rotation.y = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.rotation.y,
          0,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.rotation.z = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.rotation.z,
          targetZRot,
          16,
          dt
        );
        this.playerRig.weaponShoulderPivot.scale.x = THREE.MathUtils.damp(
          this.playerRig.weaponShoulderPivot.scale.x,
          1,
          14,
          dt
        );
        this.playerRig.weaponShoulderPivot.scale.y = this.playerRig.weaponShoulderPivot.scale.x;
        this.playerRig.weaponShoulderPivot.scale.z = this.playerRig.weaponShoulderPivot.scale.x;
        this.playerRig.spriteBillboard.rotation.z = THREE.MathUtils.damp(
          this.playerRig.spriteBillboard.rotation.z,
          0,
          14,
          dt
        );
      }
    }
  }

  private updateDisassembledBonesAndDust(dt: number) {
    const pillars = this.bossArena.pillarCoords;
    for (let i = this.activeBones.length - 1; i >= 0; i--) {
      const b = this.activeBones[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        b.mesh.parent?.remove(b.mesh);
        this.activeBones.splice(i, 1);
        continue;
      }
      b.vy -= 28 * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.x += b.rx * dt;
      b.mesh.rotation.y += b.ry * dt;
      b.mesh.rotation.z += b.rz * dt;

      // Collide & ricochet rolling/flying bones off Obsidian Pillars
      for (let pIdx = 0; pIdx < pillars.length; pIdx++) {
        const p = pillars[pIdx];
        const dx = b.mesh.position.x - p.x;
        const dz = b.mesh.position.z - p.z;
        const dist = Math.hypot(dx, dz);
        const hitDist = p.radius + b.radius;
        if (dist < hitDist && dist > 0.001 && b.mesh.position.y < 11.5) {
          const nx = dx / dist;
          const nz = dz / dist;
          b.mesh.position.x = p.x + nx * hitDist;
          b.mesh.position.z = p.z + nz * hitDist;
          const dot = b.vx * nx + b.vz * nz;
          if (dot < 0) {
            b.vx -= 1.65 * dot * nx;
            b.vz -= 1.65 * dot * nz;
            b.rx *= -0.8;
            b.rz *= -0.8;
          }
        }
      }

      const restY = Math.max(0.14, b.radius * 0.72);
      if (b.mesh.position.y < restY) {
        b.mesh.position.y = restY;
        if (b.vy < -1.8) {
          b.bounces += 1;
          b.vy = -b.vy * (b.bounces <= 2 ? 0.48 : 0.25);
          b.vx *= 0.72;
          b.vz *= 0.72;
          b.rx *= 0.58;
          b.ry *= 0.58;
          b.rz *= 0.58;
        } else {
          b.vy = 0;
          b.vx *= Math.max(0, 1 - dt * 5.0);
          b.vz *= Math.max(0, 1 - dt * 5.0);
          b.rx *= Math.max(0, 1 - dt * 5.0);
          b.ry *= Math.max(0, 1 - dt * 5.0);
          b.rz *= Math.max(0, 1 - dt * 5.0);
        }
      }
      const fadeStart = b.maxLife * 0.75;
      if (b.life > fadeStart) {
        const s = Math.max(0.01, 1 - (b.life - fadeStart) / (b.maxLife - fadeStart));
        b.mesh.scale.setScalar(s);
      }
    }

    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const d = this.dustParticles[i];
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.parent?.remove(d.mesh);
        this.dustParticles.splice(i, 1);
        continue;
      }
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.scale.setScalar(Math.max(0.01, d.life * 2.2));
    }
  }

  private bumpStyleCombo(amount = 1) {
    this.styleCombo += amount;
    this.styleResetTimer = 4.2;
  }

  private registerMinionDefeated() {
    this.minionsDefeated += 1;
  }

  private spawnPickupOrb(x: number, z: number) {
    const orb = this.bossArena.pickupOrbs.find((o) => !o.active);
    if (!orb) return;
    orb.active = true;
    orb.kind = 'heal';
    orb.vy = 6.2;
    orb.life = 11.0;
    orb.sprite.material.map = createPixelPropTexture('orb_heal');
    orb.sprite.material.needsUpdate = true;
    orb.root.position.set(x, 0.9, z);
    orb.root.visible = true;
  }

  private startMinionFallDeath(
    m: BossArenaRefs['minions'][number],
    dirX: number,
    dirZ: number,
    launchUp = 7.8
  ) {
    if (m.dying || !m.alive) return;
    m.dying = true;
    m.deathTimer = 0;
    m.groundBounces = 0;
    m.windupTimer = 0;
    const l = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / l;
    const nz = dirZ / l;
    m.knockVelX = nx * 12.5;
    m.knockVelZ = nz * 12.5;
    m.velY = launchUp;
    // Tip skeleton cleanly backward/sideways along impact vector!
    m.rotVelX = -8.5 - Math.random() * 4.0;
    m.rotVelZ = (Math.random() - 0.5) * 9.5;
  }

  private shatterFallingMinion(m: BossArenaRefs['minions'][number]) {
    m.alive = false;
    m.dying = false;
    m.root.visible = false;
    const scattered = spawnSkeletonBoneDisassembly(
      this.bossArena.root,
      m.root.position,
      m.baseScale,
      false,
      m.knockVelX * 0.25,
      m.knockVelZ * 0.25
    );
    this.activeBones.push(...scattered);
    this.spawnDustBurst(m.root.position.x, 0.25, m.root.position.z, 0xfef3c7, 8);
    audioEngine.playBoneClatter();
    if (Math.random() < 0.72) {
      this.spawnPickupOrb(m.root.position.x, m.root.position.z);
    }
    this.registerMinionDefeated();
  }

  private spawnProjectile(
    kind: 'bone' | 'meteor',
    startX: number,
    startY: number,
    startZ: number,
    vx: number,
    vy: number,
    vz: number,
    targetX?: number,
    targetZ?: number
  ) {
    const proj = this.bossArena.projectiles.find((p) => !p.active);
    if (!proj) return;
    proj.active = true;
    proj.parried = false;
    proj.kind = kind;
    proj.vx = vx;
    proj.vy = vy;
    proj.vz = vz;
    proj.radius = kind === 'meteor' ? 1.15 : 0.75;
    proj.life = kind === 'meteor' ? 3.2 : 3.6;
    proj.root.position.set(startX, startY, startZ);
    proj.root.scale.setScalar(kind === 'meteor' ? 1.55 : 0.95);
    proj.root.visible = true;
    proj.sprite.material.map = createPixelPropTexture(
      kind === 'meteor' ? 'projectile_meteor' : 'projectile_bone'
    );
    proj.sprite.material.needsUpdate = true;

    if (kind === 'meteor' && targetX !== undefined && targetZ !== undefined) {
      const ring = this.bossArena.telegraphRings.find((r) => !r.active);
      if (ring) {
        ring.active = true;
        ring.life = 0;
        ring.maxLife = 1.15;
        ring.mesh.position.set(targetX, 0.09, targetZ);
        ring.mesh.scale.setScalar(1);
        ring.mesh.visible = true;
      }
    }
  }

  private tryParryProjectiles(): boolean {
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);
    let deflected = false;

    for (let i = 0; i < this.bossArena.projectiles.length; i++) {
      const p = this.bossArena.projectiles[i];
      if (!p.active || p.parried) continue;
      const dx = p.root.position.x - this.playerPos.x;
      const dz = p.root.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const heightOk = p.root.position.y < this.playerPos.y + 4.4;
      if (dist < 4.8 && heightOk) {
        p.parried = true;
        p.life = 2.6;
        // Aim golden counter-shot straight toward El Rey Calavera!
        const bossPos = this.bossArena.giantBoss.root.position;
        const tx = bossPos.x - p.root.position.x;
        const ty = bossPos.y + 4.2 - p.root.position.y;
        const tz = bossPos.z - p.root.position.z;
        const tl = Math.hypot(tx, ty, tz) || 1;
        const spd = 40;
        p.vx = (tx / tl) * spd + fwdX * 2;
        p.vy = (ty / tl) * spd;
        p.vz = (tz / tl) * spd + fwdZ * 2;
        p.sprite.material.map = createPixelPropTexture('projectile_parried');
        p.sprite.material.needsUpdate = true;
        p.root.scale.multiplyScalar(1.25);
        deflected = true;
      }
    }

    if (deflected) {
      this.hitStopTimer = 0.055;
      this.camShakeTimer = 0.16;
      this.bumpStyleCombo(2);
      this.lastHitText = 'PARRY! REFLECTED!';
      this.lastHitTimer = 1.0;
      audioEngine.playParryDeflect();
      this.spawnDustBurst(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, 0xfef08a, 8);
      this.emitBossState(true);
    }
    return deflected;
  }

  private triggerBossGrabAndCrush() {
    this.hasRefusedThisFight = true;
    this.bossStage = 'boss_grab_crush';
    this.bossCutsceneTime = 0;
    this.crushBeatIndex = 0;
    this.grabStartBossPos.copy(this.bossArena.giantBoss.root.position);
    this.grabStartPlayerPos.copy(this.playerPos);
    this.bossWaveActive = false;
    this.bossChargeTimer = 0;
    this.bossWindupTimer = 0;
    this.bossStunTimer = 0;
    this.bossHurtFlash = 0;
    this.playerHurtFlash = 0.65;
    this.bossStatusHint = null;
    this.clearInputs();
    this.bossArena.bossWaveRing.visible = false;
    this.bossArena.chargeLaneMesh.visible = false;
    this.bossArena.bossStunStars.visible = false;
    this.bossArena.projectiles.forEach((p) => {
      p.active = false;
      p.root.visible = false;
    });
    this.bossArena.telegraphRings.forEach((t) => {
      t.active = false;
      t.mesh.visible = false;
    });
    this.setPixelBossMode(true);
    if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
    audioEngine.playBossRoar();
    this.emitBossState(true);
  }

  private triggerUndertaleRefusal() {
    this.hasRefusedThisFight = true;
    this.playerHp = 0;
    this.bossStage = 'refused_ascension';
    this.bossCutsceneTime = 0;
    this.refusalSubPhase = 'death_pause';
    this.soulCrackPlayed = false;
    this.whisperPlayed = false;
    this.memoryChorusPlayed = false;
    this.soulFusePlayed = false;
    this.ascensionBurstPlayed = false;
    this.stompExecuted = false;
    this.rockPopProgress = 0;
    this.bossWaveActive = false;
    this.bossChargeTimer = 0;
    this.bossWindupTimer = 0;
    this.bossStunTimer = 0;
    this.bossHurtFlash = 0;
    this.playerHurtFlash = 0;
    this.bossStatusHint = null;
    audioEngine.setCutsceneMusicLevel(0);
    this.clearInputs();
    this.bossArena.bossWaveRing.visible = false;
    this.bossArena.chargeLaneMesh.visible = false;
    this.bossArena.bossStunStars.visible = false;
    this.bossArena.projectiles.forEach((p) => {
      p.active = false;
      p.root.visible = false;
    });
    this.bossArena.telegraphRings.forEach((t) => {
      t.active = false;
      t.mesh.visible = false;
    });
    this.setPixelBossMode(true);
    if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
    this.emitBossState(true);
  }

  private executeBossFloorShatterStomp() {
    if (this.stompExecuted) return;
    this.stompExecuted = true;
    this.mapDestroyed = true;
    this.camShakeTimer = 0.85;
    audioEngine.playVolcanoCrack();
    audioEngine.playAirSlam();

    const arena = this.bossArena;
    arena.floorSlabs.forEach((slab) => {
      const ang = Math.atan2(slab.basePos.z, slab.basePos.x) + (Math.random() - 0.5) * 0.45;
      const push = 9.5 + Math.random() * 10;
      slab.vx = Math.cos(ang) * push;
      slab.vz = Math.sin(ang) * push;
      slab.vy = 6.5 + Math.random() * 9.5;
      slab.rotVx = (Math.random() - 0.5) * 4.5;
      slab.rotVz = (Math.random() - 0.5) * 4.5;
    });
    arena.rocksGroup.visible = true;
    arena.fireSystem.emitBurst(0, 0.5, 0, 'lava', 42, 6, 18, 1.5);
    arena.shockwaveMesh.visible = true;
    arena.shockwaveMesh.position.set(0, 0.6, 0);
    arena.shockwaveMesh.scale.setScalar(4.0);
    (arena.shockwaveMesh.material as THREE.MeshBasicMaterial).opacity = 0.88;
  }

  private damageBossDirect(dmg: number, label: string): boolean {
    const mult = this.bossStunTimer > 0 ? 2.0 : 1.0;
    const rawTotal = Math.round(dmg * mult);

    // Before awakening (* But it refused.), El Rey's obsidian armor shrugs off unawakened hits!
    if (!this.hasRefusedThisFight) {
      const chipped = Math.min(7, Math.max(2, Math.round(rawTotal * 0.18)));
      this.bossHp = Math.max(220, this.bossHp - chipped);
      this.bossHurtFlash = 0.22;
      this.bumpStyleCombo(1);
      this.lastHitText = `ARMORED! -${chipped} (UNAWAKENED)`;
      this.lastHitTimer = 0.95;

      if (!this.bossSeatedOnThrone && !this.calamitySlamDone && this.bossHp <= 232 && this.bossDuelTimer >= 7.5) {
        this.calamitySlamDone = true;
        this.triggerBossGrabAndCrush();
        return true;
      }
      return false;
    }

    this.bossHp = Math.max(0, this.bossHp - rawTotal);
    this.bossHurtFlash = 0.34;
    this.bumpStyleCombo(1);
    this.lastHitText = this.bossStunTimer > 0 ? `${label} -${rawTotal} (2X!)` : `${label} -${rawTotal}`;
    this.lastHitTimer = 0.95;

    // Throw Climax can ONLY trigger after Don Cempa awakens via Boss Grab & It Refused!
    if (this.bossHp <= 0 && this.hasRefusedThisFight && this.swordInfused) {
      this.bossHp = 1;
      this.bossStage = 'throw_climax';
      this.bossCutsceneTime = 0;
      this.throwClimaxResult = null;
      this.throwRetryTimer = 0;
      this.swordSwingTimer = 0;
      this.bossStatusHint = null;
      this.lastHitText = 'STRIKE THE TIMING BAR!';
      this.lastHitTimer = 1.6;
      this.bossWaveActive = false;
      this.bossChargeTimer = 0;
      this.bossWindupTimer = 0;
      this.bossStunTimer = 0;
      this.bossArena.bossWaveRing.visible = false;
      this.bossArena.chargeLaneMesh.visible = false;
      this.bossArena.bossStunStars.visible = false;
      this.bossArena.projectiles.forEach((p) => {
        p.active = false;
        p.root.visible = false;
      });
      this.bossArena.telegraphRings.forEach((t) => {
        t.active = false;
        t.mesh.visible = false;
      });
      this.clearInputs();
      this.setPixelBossMode(true);
      if (document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore
        }
      }
      this.playerPos.set(0, 0.55, 11.2);
      this.playerVel.set(0, 0, 0);
      this.playerYaw = Math.PI;
      this.bossArena.giantBoss.root.position.set(0, 0.72, -16.5);
      this.bossArena.giantBoss.root.rotation.set(0, 0, 0);
      this.finisherStartPos.copy(this.playerPos);
      this.finisherHitPos.set(0, 11.2, -16.5);
      this.emitBossState(true);
      return true;
    }
    return false;
  }

  private triggerAirSlamExplosion() {
    const arena = this.bossArena;
    audioEngine.playAirSlam();
    this.camShakeTimer = 0.28;
    this.spawnDustBurst(this.playerPos.x, 0.2, this.playerPos.z, 0xfbbf24, 12);
    arena.shockwaveMesh.visible = true;
    arena.shockwaveMesh.position.set(this.playerPos.x, 0.5, this.playerPos.z);
    arena.shockwaveMesh.scale.setScalar(2.4);
    (arena.shockwaveMesh.material as THREE.MeshBasicMaterial).opacity = 0.72;

    let hitAny = false;
    for (let i = 0; i < arena.minions.length; i++) {
      const m = arena.minions[i];
      if (!m.alive || m.dying) continue;
      const dx = m.root.position.x - this.playerPos.x;
      const dz = m.root.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      if (dist < 6.4) {
        hitAny = true;
        if (m.hasShield && !m.guardBroken) {
          m.guardBroken = true;
          if (m.shieldMesh) m.shieldMesh.visible = false;
          audioEngine.playGuardBreak();
        }
        m.hp -= this.swordInfused ? 4 : 2;
        m.hurtFlash = 0.3;
        if (m.hp <= 0) {
          this.startMinionFallDeath(m, dx / dist, dz / dist, 10.5);
          this.bumpStyleCombo(2);
          this.lastHitText = 'METEOR SHATTER!';
        } else {
          m.knockVelX = (dx / dist) * 14;
          m.knockVelZ = (dz / dist) * 14;
          m.velY = 8.2;
          m.fallPitch = -0.45;
          this.bumpStyleCombo(1);
        }
      }
    }

    const boss = arena.giantBoss;
    const bDist = Math.hypot(boss.root.position.x - this.playerPos.x, boss.root.position.z - this.playerPos.z);
    if (!this.bossSeatedOnThrone && bDist < 9.5) {
      hitAny = true;
      if (
        this.damageBossDirect(
          this.swordInfused ? 50 : 28,
          this.swordInfused ? 'SIX-SEAL METEOR SLAM' : 'CHARRO SLAM'
        )
      ) {
        return;
      }
    }

    if (hitAny) {
      this.hitStopTimer = 0.05;
      this.lastHitTimer = 1.0;
      this.emitBossState(true);
    }
  }

  private updateBossArena(dt: number, elapsed: number) {
    this.bossEmitTimer += dt;
    if (this.bossStage === 'memory_realm') {
      const mRes = this.memorySanctuary.update(dt, elapsed, this.playerPos, this.camera.position);
      if (mRes.newlyCollectedPetal) {
        audioEngine.playMarigoldPickup(2);
      }
      if (mRes.newlyKindledStep !== null) {
        audioEngine.playMemoryCandleKindle(mRes.newlyKindledStep);
      }
      if (mRes.newlyKindledSummit) {
        audioEngine.playSummitOfrendaLight();
      }
      if (this.playerPos.y < -1.55) {
        this.spawnDustBurst(this.playerPos.x, this.playerPos.y + 0.5, this.playerPos.z, 0xc4b5fd, 8);
        this.playerPos.copy(this.memorySanctuary.bridgeRespawnPos);
        this.playerVel.set(0, 0, 0);
        this.isGrounded = true;
        audioEngine.playDoorTransition();
      }
      if (mRes.summitTriggered) {
        this.completeMemoryRealmToBackstory();
        return;
      }
      this.memoryRealmState = {
        memoriesKindled: mRes.memoriesKindled,
        totalMemories: mRes.totalMemories,
        petalsCollected: mRes.petalsCollected,
        totalPetals: mRes.totalPetals,
        activeCaptionTitle: mRes.activeCaptionTitle,
        activeCaptionText: mRes.activeCaptionText,
        activeCaptionColor: mRes.activeCaptionColor,
        nearbyActionLabel: mRes.nearbyActionLabel,
        readyForSummit: mRes.readyForSummit,
      };
      this.emitBossState();
      return;
    }
    const arena = this.bossArena;
    this.updateDisassembledBonesAndDust(dt);

    // Handle Pre-Boss Cutscene (12.0s): Courtyard tremors -> Civilians panic & run ->
    // Flaming skull dive smashing through school roof -> Smoldering roof crater fire -> Stomp turns courtyard to lava!
    if (this.bossStage === 'pre_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const prevCt = this.bossCutsceneTime;
      this.bossCutsceneTime += dt;
      const ct = this.bossCutsceneTime;
      const boss = this.bossArena.giantBoss;

      this.world.updateAnimations(dt, elapsed, 'outside');
      arena.fireSystem.update(dt, elapsed, 0.05, this.camera.quaternion);
      setBossSpriteFrame(
        boss,
        0,
        ct >= T.PRE_ROOF_CRASH_END && ct < T.PRE_LEAP_STOMP_END ? 2 : ct >= T.PRE_LEAP_STOMP_END ? 2 : 1
      );

      if (prevCt < 0.45 && ct >= 0.45) {
        audioEngine.playVolcanoCrack();
        this.camShakeTimer = 0.55;
        this.world.setOutsidePanicMode(true);
      }

      if (ct < T.PRE_TREMORS_END) {
        // Phase 0 (0.0 -> 2.2s): Courtyard tremors, citizens panic and sprint out from the schoolfront
        boss.root.position.set(0, 42, -34.5);
        if (Math.random() < 0.5) {
          arena.fireSystem.emitBurst((Math.random() - 0.5) * 4, 34, -34.5, 'flame', 2, 1.5, 5, 1.2);
        }
      } else if (ct < T.PRE_ROOF_CRASH_END) {
        // Phase A (2.2 -> 5.0s): Flaming skull meteor plummets & SMASHES through the School Roof Top!
        const crashDur = T.PRE_ROOF_CRASH_END - T.PRE_TREMORS_END;
        const f = THREE.MathUtils.clamp((ct - T.PRE_TREMORS_END) / (crashDur * 0.85), 0, 1);
        const fallEase = f * f;
        boss.root.position.set(0, THREE.MathUtils.lerp(38, 11.4, fallEase), -34.5);
        boss.leftArmPivot.rotation.x = -2.4;
        boss.rightArmPivot.rotation.x = -2.4;
        arena.fireSystem.emitBurst(
          boss.root.position.x + (Math.random() - 0.5) * 2.4,
          boss.root.position.y + 9.2,
          boss.root.position.z + (Math.random() - 0.5) * 1.4,
          'flame',
          4,
          2,
          7,
          1.45
        );
        if (f >= 0.95 && !this.preBossRoofSmashed) {
          this.preBossRoofSmashed = true;
          audioEngine.playVolcanoCrack();
          audioEngine.playAirSlam();
          this.camShakeTimer = 0.55;
          (this.world.schoolRoofGlow.material as THREE.MeshBasicMaterial).opacity = 0.92;
          arena.fireSystem.emitBurst(0, 12.6, -34.5, 'flame', 32, 5, 16, 1.55);
          arena.fireSystem.emitBurst(0, 12.6, -34.5, 'spark', 18, 5, 14, 1.15);
        }
      }

      if (ct >= T.PRE_ROOF_CRASH_END - 0.35) {
        // Shattered roof slabs burst outward & crater keeps roaring with pixel fire!
        const tSmash = Math.min(2.8, (ct - (T.PRE_ROOF_CRASH_END - 0.35)) * 0.72);
        this.world.schoolRoofSlabs.forEach((s) => {
          s.mesh.position.set(
            s.baseX + s.vx * tSmash * 0.42,
            s.baseY + s.vy * tSmash * 0.36 - 9.5 * tSmash * tSmash,
            s.baseZ + s.vz * tSmash * 0.42
          );
          s.mesh.rotation.set(s.rx * tSmash, 0, s.rz * tSmash);
        });
        if (Math.random() < 0.72) {
          arena.fireSystem.emitBurst(
            (Math.random() - 0.5) * 11,
            12.5,
            -34.5 + (Math.random() - 0.5) * 3.5,
            'flame',
            3,
            2,
            7,
            1.35
          );
        }
      }

      // Phase B (5.0 -> 7.6s): El Rey leaps off the burning rooftop into the courtyard & STOMPS!
      if (ct >= T.PRE_ROOF_CRASH_END && ct < T.PRE_LEAP_STOMP_END) {
        const leapDur = T.PRE_LEAP_STOMP_END - T.PRE_ROOF_CRASH_END;
        const jf = THREE.MathUtils.clamp((ct - T.PRE_ROOF_CRASH_END) / (leapDur * 0.92), 0, 1);
        const arcY = Math.sin(jf * Math.PI) * 8.2;
        boss.root.position.set(
          0,
          THREE.MathUtils.lerp(11.4, 0.2, jf) + arcY,
          THREE.MathUtils.lerp(-34.5, -21.0, jf)
        );
        boss.rightLegPivot.rotation.x = jf > 0.65 ? -0.95 : 0.2;
        boss.leftLegPivot.rotation.x = jf > 0.65 ? 0.35 : -0.2;
        if (Math.random() < 0.8) {
          arena.fireSystem.emitBurst(
            boss.root.position.x + (Math.random() - 0.5) * 2,
            boss.root.position.y + 8.6,
            boss.root.position.z,
            'flame',
            2,
            1.5,
            5,
            1.25
          );
        }
        if (jf >= 0.96 && !this.preBossGroundStomped) {
          this.preBossGroundStomped = true;
          audioEngine.playAirSlam();
          audioEngine.playBossRoar();
          this.camShakeTimer = 0.55;
          this.world.preBossGuideGroup.visible = true;
          arena.fireSystem.emitLavaSplash(0, 0.2, -21.0, 18);
        }
      }

      // Phase C (7.6 -> 12.0s): Courtyard fractures and pixelated lava floods the schoolyard!
      if (ct >= T.PRE_LEAP_STOMP_END - 0.1) {
        if (ct >= T.PRE_LEAP_STOMP_END) {
          boss.root.position.set(0, 0.2, -21.0);
          boss.leftLegPivot.rotation.x = 0;
          boss.rightLegPivot.rotation.x = 0;
          boss.leftArmPivot.rotation.x = -1.1 + Math.sin(elapsed * 7) * 0.25;
          boss.rightArmPivot.rotation.x = -1.1 + Math.cos(elapsed * 7) * 0.25;
          boss.jawPivot.rotation.x = 0.35 + Math.sin(elapsed * 10) * 0.14;
        }
        const floodDur = T.PRE_TOTAL_END - T.PRE_LEAP_STOMP_END;
        const lavaFrac = THREE.MathUtils.clamp((ct - T.PRE_LEAP_STOMP_END) / (floodDur * 0.85), 0, 1);
        const lavaEase = 1 - Math.pow(1 - lavaFrac, 2);
        this.camShakeTimer = 0.18;

        if (prevCt < T.PRE_LEAP_STOMP_END && ct >= T.PRE_LEAP_STOMP_END) {
          audioEngine.playVolcanoCrack();
        }

        if (Math.random() < 0.65) {
          arena.fireSystem.emitLavaSplash(
            (Math.random() - 0.5) * lavaEase * 24,
            0.1,
            -21.0 + (Math.random() - 0.5) * lavaEase * 24,
            3
          );
        }

        this.world.plazaFloorCracksGroup.visible = true;
        this.world.lavaFloodPlane.scale.setScalar(Math.max(0.05, lavaEase * 1.15));
        this.world.lavaFloodInner.scale.setScalar(Math.max(0.05, lavaEase * 1.05));
        this.world.preBossPulseRing.scale.setScalar(0.9 + Math.sin(elapsed * 8) * 0.2);
        this.world.preBossBeams.forEach((bm, idx) => {
          bm.visible = ct > T.PRE_LEAP_STOMP_END + idx * 0.22;
        });
        this.world.plazaCrackFissures.forEach((f, idx) => {
          const delay = (idx % 5) * 0.06;
          const localP = THREE.MathUtils.clamp((lavaFrac - delay) / (1 - delay), 0.1, 1);
          f.scale.set(localP, localP, 1);
        });
        this.world.plazaCrackSlabs.forEach((slab) => {
          const heave = lavaEase * (0.42 + Math.sin(elapsed * 16 + slab.phase) * 0.1);
          slab.mesh.position.set(
            slab.baseX + slab.dirX * lavaEase * 0.85,
            slab.baseY + heave,
            slab.baseZ + slab.dirZ * lavaEase * 0.85
          );
          slab.mesh.rotation.set(
            slab.tiltAxisX * lavaEase * 0.38,
            0,
            slab.tiltAxisZ * lavaEase * 0.38
          );
        });
        this.world.plazaCrackEmbers.forEach((ember, idx) => {
          const rise = ((elapsed * 4.0 + idx * 0.47) % 3.6) * (0.4 + lavaEase * 0.9);
          ember.position.y = 0.16 + rise;
          ember.rotation.y += dt * 3.5;
        });
      }

      if (ct >= T.PRE_TOTAL_END) {
        this.skipPreBossCutscene();
        return;
      }
      this.emitBossState();
      return;
    }

    // Handle Plaza-to-Caldera Submersion Transition!
    if (this.bossStage === 'submerging') {
      this.bossCutsceneTime += dt;
      const p = THREE.MathUtils.clamp(this.bossCutsceneTime / BOSS_CUTSCENE_TIMINGS.SUBMERGE_DURATION, 0, 1);
      const ease = p * p * (3 - 2 * p);
      this.submergeProgress = ease;

      this.plazaGroup.visible = true;
      this.plazaGroup.position.y = -ease * 36;
      arena.root.visible = true;
      arena.root.position.y = THREE.MathUtils.lerp(-36, 0, ease);
      arena.submergeMistRing.visible = true;
      arena.submergeMistRing.rotation.z += dt * 1.8;
      arena.submergeMistRing.scale.setScalar(0.92 + Math.sin(elapsed * 8) * 0.08);
      this.camShakeTimer = 0.14;

      if (ease > 0.35) {
        this.world.skyDome.visible = false;
      }
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerpColors(_colorPlaza, _colorVolcanic, ease);
      }
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.lerpColors(_colorPlaza, _colorVolcanic, ease);
        this.scene.fog.density = THREE.MathUtils.lerp(0.0044, 0.0042, ease);
      }
      this.hemiLight.color.lerpColors(_colorHemiPlaza, _colorHemiBoss, ease);
      this.hemiLight.intensity = THREE.MathUtils.lerp(1.08, 1.25, ease);

      // Keep Don Cempa surfing atop the rising obsidian caldera floor toward battle spawn (0,0,29)
      this.playerPos.set(0, Math.sin(p * Math.PI) * 1.35, THREE.MathUtils.lerp(8.2, 29.0, ease));
      this.playerYaw = Math.PI;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      animateCharacterRig(this.playerRig, dt, 0, p > 0.15 && p < 0.85 ? false : true, false, elapsed);

      if (p >= 1) {
        this.world.skyDome.visible = false;
        this.world.plazaFloorCracksGroup.visible = false;
        this.plazaGroup.visible = false;
        this.plazaGroup.position.set(0, 0, 0);
        arena.root.position.set(0, 0, 0);
        arena.submergeMistRing.visible = false;
        this.camShakeTimer = 0;

        if (this.playerRig.heldPropGroup) this.playerRig.heldPropGroup.visible = false;
        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = false;

        this.bossStage = 'intro_dialogue';
        this.bossCutsceneTime = 0;
        this.setPixelBossMode(true);
        audioEngine.playBossRoar();
        this.emitBossState(true);
        return;
      }
      this.emitBossState();
      return;
    }

    // 1. Animate molten lava sea, braziers & waterfalls
    if (arena.lavaFloorMat.map) {
      arena.lavaFloorMat.map.offset.x = (elapsed * 0.025) % 1;
      arena.lavaFloorMat.map.offset.y = (elapsed * 0.018) % 1;
    }
    arena.lavaFloorMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 4.2) * 0.25;
    for (let i = 0; i < arena.brazierFlames.length; i++) {
      const bf = arena.brazierFlames[i];
      bf.scale.y = 0.85 + Math.sin(elapsed * 12 + i) * 0.25;
    }

    // Fade Pixel Sword Slash Arc cleanly in the 2D camera plane
    if (arena.slashArcGroup.visible) {
      arena.slashArcGroup.position.set(this.playerPos.x, this.playerPos.y + 1.22, this.playerPos.z);
      arena.slashArcGroup.lookAt(this.camera.position.x, this.playerPos.y + 1.22, this.camera.position.z);
      arena.slashArcMat.opacity = Math.max(0, arena.slashArcMat.opacity - dt * 2.4);
      arena.slashArcGroup.scale.multiplyScalar(1 + dt * 0.75);
      if (arena.slashArcMat.opacity <= 0.02) arena.slashArcGroup.visible = false;
    }

    // 2. Animate dripping lava droplets
    for (let i = 0; i < arena.lavaDrops.length; i++) {
      const drop = arena.lavaDrops[i];
      drop.y -= drop.speed * dt;
      if (drop.y < drop.endY) {
        drop.y = drop.startY;
      }
      _dummy.position.set(drop.x, drop.y, drop.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(drop.scale * 0.68, drop.scale * 2.15, drop.scale * 0.68);
      _dummy.updateMatrix();
      arena.lavaDropsMesh.setMatrixAt(i, _dummy.matrix);
    }
    arena.lavaDropsMesh.instanceMatrix.needsUpdate = true;

    // 3. Animate rising volcanic embers
    const emberAttr = arena.emberPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < emberAttr.count; i++) {
      let y = emberAttr.getY(i) + (2.2 + (i % 4) * 0.7) * dt;
      if (y > 35) y = 0.5;
      emberAttr.setY(i, y);
      emberAttr.setX(i, emberAttr.getX(i) + Math.sin(elapsed * 1.4 + i) * dt * 0.55);
    }
    emberAttr.needsUpdate = true;

    // 4. Animate Throne Shield, Sword Flame & Shockwaves
    arena.throneShieldMesh.visible = this.bossSeatedOnThrone && this.bossStage !== 'finisher_cutscene';
    if (arena.throneShieldMesh.visible) {
      arena.throneShieldMesh.rotation.y += dt * 0.45;
    }

    if (this.playerSword.flameGroup.visible) {
      const sf = 1 + Math.sin(elapsed * 18) * 0.1;
      this.playerSword.flameGroup.scale.set(sf, 1 + Math.cos(elapsed * 14) * 0.08, 1);
    }
    if (this.bossStage === 'combat' && arena.shockwaveMesh.visible) {
      arena.shockwaveMesh.scale.multiplyScalar(1 + dt * 4);
      const sMat = arena.shockwaveMesh.material as THREE.MeshBasicMaterial;
      sMat.opacity = Math.max(0, sMat.opacity - dt * 1.6);
      if (sMat.opacity <= 0.02) arena.shockwaveMesh.visible = false;
    }

    // Update Physics-Driven Fire Particles, Sword Dynamic Light, Shattered Floor Slabs, Lava Sea & Wobbling Basalt Rocks
    if (this.playerSword.root.visible && this.playerSword.flameGroup.visible) {
      this.playerSword.root.updateMatrixWorld(true);
      this.playerSword.root.getWorldPosition(_swordHiltW);
      _swordTipW.set(0, 1.44, 0).applyMatrix4(this.playerSword.root.matrixWorld);
      const boost = this.swordSwingTimer > 0 ? 2.4 : this.bossStage === 'ignition_stomp_cutscene' ? 1.8 : 1.0;
      arena.fireSystem.emitSwordFlame(_swordHiltW, _swordTipW, boost, boost > 1.5 ? 9 : 4);
      this.playerSword.flameLight.intensity =
        (this.swordSwingTimer > 0 ? 12.5 : 8.2) + Math.sin(elapsed * 29) * 1.9 + Math.cos(elapsed * 43) * 1.1;
      const hs = 1 + Math.sin(elapsed * 22) * 0.1;
      this.playerSword.flameHalo.scale.set(hs, 1 + Math.cos(elapsed * 16) * 0.08, 1);
    } else {
      this.playerSword.flameLight.intensity = 0;
    }

    if (this.mapDestroyed) {
      arena.lavaSea.position.y = THREE.MathUtils.damp(arena.lavaSea.position.y, -1.15, 4.2, dt);
      arena.lavaSeaLight.intensity = 9.2 + Math.sin(elapsed * 7.5) * 1.4;
      arena.floorSlabs.forEach((slab) => {
        if (!slab.mesh.visible) return;
        slab.vy -= 28 * dt;
        slab.mesh.position.x += slab.vx * dt;
        slab.mesh.position.y += slab.vy * dt;
        slab.mesh.position.z += slab.vz * dt;
        slab.mesh.rotation.x += slab.rotVx * dt;
        slab.mesh.rotation.z += slab.rotVz * dt;
        if (slab.mesh.position.y < -14) {
          slab.mesh.visible = false;
        }
      });
      if (this.rockPopProgress < 1) {
        this.rockPopProgress = Math.min(1, this.rockPopProgress + dt * 1.25);
      }
      const rockEase = 1 - Math.pow(1 - this.rockPopProgress, 3);
      arena.rockPlatforms.forEach((rock) => {
        // Spring-damper magma buoyancy & weight wobble physics
        rock.velY += (-38 * rock.offsetY - 6.2 * rock.velY) * dt;
        rock.offsetY = THREE.MathUtils.clamp(rock.offsetY + rock.velY * dt, -0.42, 0.35);

        rock.velTiltX += (-30 * rock.tiltX - 5.6 * rock.velTiltX) * dt;
        rock.velTiltZ += (-30 * rock.tiltZ - 5.6 * rock.velTiltZ) * dt;
        rock.tiltX = THREE.MathUtils.clamp(rock.tiltX + rock.velTiltX * dt, -0.22, 0.22);
        rock.tiltZ = THREE.MathUtils.clamp(rock.tiltZ + rock.velTiltZ * dt, -0.22, 0.22);

        const bob = Math.sin(elapsed * 2.1 + rock.bobPhase) * 0.08;
        const gentleSwayX = Math.sin(elapsed * 1.4 + rock.bobPhase) * 0.025;
        const gentleSwayZ = Math.cos(elapsed * 1.6 + rock.bobPhase) * 0.025;
        rock.group.position.y =
          THREE.MathUtils.lerp(-4.5, rock.restY, rockEase) +
          (this.rockPopProgress >= 1 ? bob + rock.offsetY : 0);
        rock.group.rotation.set(rock.tiltX + gentleSwayX, 0, rock.tiltZ + gentleSwayZ);
      });
      if (Math.random() < 0.45) {
        const lx = (Math.random() - 0.5) * 44;
        const lz = (Math.random() - 0.5) * 44;
        arena.fireSystem.emitLavaSplash(lx, -1.05, lz, 2);
      }
    }

    arena.fireSystem.update(dt, elapsed, this.mapDestroyed ? -1.05 : 0.05, this.camera.quaternion);

    // 5. Boss idle/speaking jaw + heart pulse + pixel sprite frame animation
    const boss = arena.giantBoss;
    boss.spriteMat.color.setHex(this.bossHurtFlash > 0 ? 0xff9999 : 0xffffff);
    boss.heartCore.rotation.y += dt * 2.2;
    boss.heartRing.rotation.x += dt * 1.6;
    boss.heartRing.rotation.z -= dt * 1.3;
    const isIntroBossTalking = this.bossStage === 'intro_dialogue';
    if (isIntroBossTalking) {
      setBossSpriteFrame(boss, boss.spriteDirRow, Math.floor(elapsed * 6) % 2 === 0 ? 2 : 0);
      boss.jawPivot.rotation.x = Math.max(0, Math.sin(elapsed * 9) * 0.24);
      boss.upperPivot.rotation.y = Math.sin(elapsed * 1.5) * 0.08;
      boss.leftEyeGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.16;
      boss.rightEyeGroup.rotation.y = boss.leftEyeGroup.rotation.y;
      boss.leftBrow.rotation.z = -0.22 - Math.sin(elapsed * 4.5) * 0.08;
      boss.rightBrow.rotation.z = 0.22 + Math.sin(elapsed * 4.5) * 0.08;
      boss.leftLegPivot.rotation.x = -1.35;
      boss.rightLegPivot.rotation.x = -1.35;
      boss.root.position.set(0, 2.4, -33.2);
      boss.root.rotation.y = 0;
      this.emitBossState();
      return;
    }

    // 5A. BOSS GRABS DON CEMPA & CRUSHES HIM -> B&W IMPACT FRAMES -> 3s PAUSE AFTER DEATH!
    if (this.bossStage === 'boss_grab_crush') {
      const T = BOSS_CUTSCENE_TIMINGS;
      setBossSpriteFrame(boss, 0, 4);
      this.bossCutsceneTime += dt;
      const ct = this.bossCutsceneTime;
      if (this.playerHurtFlash > 0) {
        this.playerHurtFlash = Math.max(0, this.playerHurtFlash - dt * 1.6);
      }
      if (this.camShakeTimer > 0) {
        this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
      }

      if (ct < T.CRUSH_LUNGE_END) {
        // Lunge toward Don Cempa & snatch him cleanly inside El Rey's massive articulated clawed gauntlet
        const p = ct / T.CRUSH_LUNGE_END;
        const ease = p * p * (3 - 2 * p);
        boss.root.position.set(
          THREE.MathUtils.lerp(this.grabStartBossPos.x, 0, ease),
          0,
          THREE.MathUtils.lerp(this.grabStartBossPos.z, 1.5, ease)
        );
        boss.root.rotation.set(0, 0, 0);
        boss.upperPivot.rotation.x = THREE.MathUtils.lerp(0, 0.28, ease);
        boss.leftLegPivot.rotation.x = Math.sin(p * Math.PI * 2) * 0.35;
        boss.rightLegPivot.rotation.x = -Math.sin(p * Math.PI * 2) * 0.35;
        boss.leftArmPivot.rotation.x = THREE.MathUtils.lerp(-0.35, -1.48, ease);
        boss.leftArmPivot.rotation.z = THREE.MathUtils.lerp(0.05, 0.42, ease);
        boss.rightArmPivot.rotation.x = -0.55;
        boss.jawPivot.rotation.x = 0.38;

        const fingerCurl = p < 0.65 ? 0.1 : THREE.MathUtils.lerp(0.1, 1.0, (p - 0.65) / 0.35);
        setBossGrabHandPose(boss, fingerCurl, true);

        boss.root.updateMatrixWorld(true);
        boss.grabGripCenter.getWorldPosition(_grabHandW);

        if (p < 0.68) {
          this.playerPos.set(
            THREE.MathUtils.lerp(this.grabStartPlayerPos.x, _grabHandW.x, p / 0.68),
            0,
            THREE.MathUtils.lerp(this.grabStartPlayerPos.z, _grabHandW.z, p / 0.68)
          );
          this.playerYaw = Math.PI;
          resetCharacterRigPose(this.playerRig);
          this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.42);
          this.playerSword.root.rotation.set(0, 0, 0);
        } else {
          if (this.crushBeatIndex === 0) {
            this.crushBeatIndex = 1;
            this.camShakeTimer = 0.25;
            this.playerHurtFlash = 0.85;
            audioEngine.playGuardBreak();
            arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'spark', 14, 3, 10, 1.0);
          }
          const snapP = (p - 0.68) / 0.32;
          this.playerPos.set(
            _grabHandW.x,
            THREE.MathUtils.lerp(0, _grabHandW.y - 1.24, snapP),
            _grabHandW.z
          );
          this.playerYaw = Math.PI;
          resetCharacterRigPose(this.playerRig);
          this.playerRig.torsoPivot.rotation.x = 0.35;
          this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.78);
          this.playerSword.root.rotation.set(0, 0, 0);
        }
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.impactFrameMode = 'none';
      } else if (ct < T.CRUSH_SQUEEZE_END) {
        // Hoist Don Cempa inside the closed obsidian claws directly in front of El Rey Calavera's roaring skull & CRUSH him!
        const liftP = Math.min(1, (ct - T.CRUSH_LUNGE_END) / 0.9);
        const liftEase = 1 - Math.pow(1 - liftP, 2);
        const squeezeJitter = Math.sin(elapsed * 42) * 0.045;
        const squeezePulse = Math.abs(Math.sin(elapsed * 10)) * 0.22;

        boss.root.position.set(0, 0, 1.5);
        boss.root.rotation.set(0, 0, 0);
        boss.leftLegPivot.rotation.x = 0;
        boss.rightLegPivot.rotation.x = 0;
        boss.upperPivot.rotation.x = THREE.MathUtils.lerp(0.28, -0.04, liftEase);
        boss.leftArmPivot.rotation.x = THREE.MathUtils.lerp(-1.48, -1.86, liftEase) + squeezeJitter;
        boss.leftArmPivot.rotation.z = THREE.MathUtils.lerp(0.42, 0.52, liftEase) + Math.sin(elapsed * 34) * 0.04;
        boss.rightArmPivot.rotation.x = -0.95;
        boss.rightArmPivot.rotation.z = 0.28;
        boss.jawPivot.rotation.x = 0.42 + Math.sin(elapsed * 14) * 0.14;
        setBossGrabHandPose(boss, 0.98 + squeezePulse, true);

        boss.root.updateMatrixWorld(true);
        boss.grabGripCenter.getWorldPosition(_grabHandW);

        this.playerPos.set(_grabHandW.x, _grabHandW.y - 1.24, _grabHandW.z);
        this.playerYaw = Math.PI + Math.sin(elapsed * 11) * 0.14;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        resetCharacterRigPose(this.playerRig);
        const squash = 1 - Math.abs(Math.sin(elapsed * 10)) * 0.12;
        this.playerRig.torsoPivot.scale.set(1.12, squash, 0.84);
        this.playerRig.torsoPivot.rotation.x = 0.58 + Math.sin(elapsed * 16) * 0.14;
        this.playerRig.headPivot.rotation.x = -0.35;
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.95);
        this.playerSword.root.rotation.set(0, 0, 0);
        this.impactFrameMode = 'none';

        if (this.crushBeatIndex === 1 && ct >= 2.1) {
          this.crushBeatIndex = 2;
          this.playerHp = Math.min(this.playerHp, 52);
          this.playerHurtFlash = 0.95;
          this.camShakeTimer = 0.3;
          audioEngine.playBossGrabCrush();
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'spark', 18, 4, 12, 1.15);
          this.emitBossState(true);
        } else if (this.crushBeatIndex === 2 && ct >= 2.95) {
          this.crushBeatIndex = 3;
          this.playerHp = Math.min(this.playerHp, 18);
          this.playerHurtFlash = 1.0;
          this.camShakeTimer = 0.35;
          audioEngine.playBossGrabCrush();
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'spark', 22, 5, 14, 1.25);
          this.emitBossState(true);
        } else if (this.crushBeatIndex === 3 && ct >= 3.85) {
          this.crushBeatIndex = 4;
          this.playerHp = 0;
          this.playerHurtFlash = 1.0;
          this.camShakeTimer = 0.45;
          audioEngine.playBossGrabCrush();
          audioEngine.playBossRoar();
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'flame', 24, 5, 14, 1.3);
          this.emitBossState(true);
        }
      } else if (ct < T.CRUSH_STROBE_END) {
        // Lethal Crush Clamp + Crisp Pixelated B&W Impact Frames!
        boss.root.position.set(0, 0, 1.5);
        boss.upperPivot.rotation.x = -0.06;
        boss.leftArmPivot.rotation.x = -1.90;
        boss.leftArmPivot.rotation.z = 0.54;
        boss.jawPivot.rotation.x = 0.56;
        setBossGrabHandPose(boss, 1.18, true);

        boss.root.updateMatrixWorld(true);
        boss.grabGripCenter.getWorldPosition(_grabHandW);

        this.playerPos.set(_grabHandW.x, _grabHandW.y - 1.24, _grabHandW.z);
        this.playerRig.root.position.copy(this.playerPos);
        resetCharacterRigPose(this.playerRig);
        this.playerRig.torsoPivot.scale.set(1.18, 0.8, 0.8);
        this.playerRig.torsoPivot.rotation.x = 0.72;

        this.impactFrameMode =
          Math.floor((ct - T.CRUSH_SQUEEZE_END) / 0.11) % 2 === 0 ? 'black_on_white' : 'white_on_black';

        if (this.crushBeatIndex === 4) {
          this.crushBeatIndex = 5;
          this.playerHp = 0;
          this.camShakeTimer = 0.55;
          audioEngine.playAirSlam();
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'spark', 32, 6, 18, 1.4);
          this.emitBossState(true);
        }
      } else {
        this.impactFrameMode = 'none';
        this.playerRig.torsoPivot.scale.set(1, 1, 1);
        setBossGrabHandPose(boss, 0, false);
        resetCharacterRigPose(this.playerRig);
        this.triggerUndertaleRefusal();
        return;
      }
      this.emitBossState();
      return;
    }

    // 5B. 3s DEATH PAUSE -> SOUL CRACK -> "* But it refused." -> RESTITCH -> WHISPER -> DON CEMPA + 7 TEACHERS FLASHBACK -> 3s PAUSE BEFORE AWAKENING -> LIGHT!
    if (this.bossStage === 'refused_ascension') {
      const T = BOSS_CUTSCENE_TIMINGS;
      setBossSpriteFrame(boss, boss.spriteDirRow, 2);
      this.bossCutsceneTime += dt;
      const ct = this.bossCutsceneTime;
      this.impactFrameMode = 'none';

      if (ct < T.REFUSAL_DEATH_PAUSE_END) {
        // 3.0s silent black screen pause right after death
        this.refusalSubPhase = 'death_pause';
        this.ascensionPhase = null;
      } else if (ct < T.REFUSAL_HEART_CRACK_END) {
        this.refusalSubPhase = 'black_crack';
        this.ascensionPhase = null;
        if (!this.soulCrackPlayed && ct >= T.REFUSAL_HEART_CRACK_AT) {
          this.soulCrackPlayed = true;
          audioEngine.playSoulCrack();
        }
      } else if (ct < T.REFUSAL_TEXT_END) {
        this.refusalSubPhase = 'refused_text';
        this.ascensionPhase = null;
      } else if (ct < T.REFUSAL_RESTITCH_END) {
        this.refusalSubPhase = 'restitch';
        this.ascensionPhase = null;
        if (!this.soulFusePlayed) {
          this.soulFusePlayed = true;
          this.playerHp = this.playerMaxHp;
          audioEngine.playSoulRefuseFuse();
        }
      } else if (ct < T.REFUSAL_WHISPER_END) {
        // Voice whispers: "It's not over yet..."
        this.refusalSubPhase = 'whisper';
        this.ascensionPhase = null;
        if (!this.whisperPlayed) {
          this.whisperPlayed = true;
          audioEngine.playWhisperNotOverYet();
        }
      } else if (ct < T.REFUSAL_CHORUS_END) {
        // Don Cempa in front of all 7 teachers telling him the lessons already in game
        this.refusalSubPhase = 'memory_chorus';
        this.ascensionPhase = null;
        if (!this.memoryChorusPlayed) {
          this.memoryChorusPlayed = true;
          audioEngine.setCutsceneMusicLevel(0.26);
          audioEngine.playMarigoldPickup(2);
        }
      } else if (ct < T.REFUSAL_BLACK_PAUSE_END) {
        // 3.0s blank black pause right before awakening
        this.refusalSubPhase = 'black_pause';
        this.ascensionPhase = null;
        audioEngine.setCutsceneMusicLevel(0);
      } else if (ct < T.REFUSAL_HAND_LIGHT_END) {
        // Sub-beat 1: Return to 2.5D Pixel Caldera — blinding remembrance light blasts OUT of El Rey's clenched bone fist!
        setBossSpriteFrame(boss, 0, 4);
        this.refusalSubPhase = 'ascension';
        this.ascensionPhase = 'hand_light';
        const lightDur = T.REFUSAL_HAND_LIGHT_END - T.REFUSAL_BLACK_PAUSE_END;
        const pLight = (ct - T.REFUSAL_BLACK_PAUSE_END) / lightDur;

        boss.root.position.set(0, 0, 1.5);
        boss.root.rotation.set(0, 0, 0);
        boss.upperPivot.rotation.x = -0.04 - pLight * 0.12;
        boss.leftArmPivot.rotation.x = -1.86 + Math.sin(elapsed * 32) * 0.05;
        boss.leftArmPivot.rotation.z = 0.52 + Math.cos(elapsed * 28) * 0.04;
        boss.rightArmPivot.rotation.x = -0.95;
        boss.jawPivot.rotation.x = 0.28 + pLight * 0.25;
        setBossGrabHandPose(boss, THREE.MathUtils.lerp(1.05, 0.45, pLight), true);
        boss.root.updateMatrixWorld(true);
        boss.grabGripCenter.getWorldPosition(_grabHandW);

        this.playerPos.set(_grabHandW.x, _grabHandW.y - 1.24, _grabHandW.z);
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = Math.PI;
        resetCharacterRigPose(this.playerRig);
        this.playerRig.torsoPivot.scale.set(1, 1, 1);
        this.playerRig.headPivot.rotation.x = -0.35;

        if (!this.ascensionBurstPlayed) {
          this.ascensionBurstPlayed = true;
          audioEngine.setCutsceneMusicLevel(1);
          audioEngine.playHeavenlyBreakout();
          this.camShakeTimer = 0.55;
        }
        if (Math.random() < 0.85) {
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'soul', 7, 5, 16, 1.25);
        }

        arena.ascensionBeam.visible = true;
        arena.ascensionBeam.position.set(_grabHandW.x, Math.max(0, _grabHandW.y - 5.5), _grabHandW.z);
        const beamExpand = 0.25 + pLight * 0.95;
        arena.ascensionBeam.scale.set(beamExpand, 1, beamExpand);
        arena.ascensionBeam.rotation.y = elapsed * 1.4;
        arena.ascensionSunRays.rotation.y = -elapsed * 1.8;
        arena.ascensionLight.intensity = 10 + pLight * 12;
      } else if (ct < T.REFUSAL_HAND_JUMP_END) {
        // Sub-beat 2: Boss's fist blasts open & recoils; Don Cempa leaps high out awakened by all six subjects!
        const jumpDur = T.REFUSAL_HAND_JUMP_END - T.REFUSAL_HAND_LIGHT_END;
        const t = (ct - T.REFUSAL_HAND_LIGHT_END) / jumpDur;
        setBossSpriteFrame(boss, 0, t < 0.45 ? 4 : 2);
        this.refusalSubPhase = 'ascension';
        this.ascensionPhase = 'hand_jump';

        boss.root.position.set(0, 0, THREE.MathUtils.lerp(1.5, -14.0, Math.min(1, t * 1.15)));
        boss.root.rotation.set(0, 0, 0);
        boss.upperPivot.rotation.x = THREE.MathUtils.lerp(-0.16, -0.42, Math.sin(Math.min(1, t * 2) * Math.PI));
        boss.leftArmPivot.rotation.x = THREE.MathUtils.lerp(-1.86, -2.95, Math.min(1, t * 2.5));
        boss.leftArmPivot.rotation.z = THREE.MathUtils.lerp(0.52, -0.55, Math.min(1, t * 2.2));
        boss.rightArmPivot.rotation.x = -1.6;
        boss.jawPivot.rotation.x = 0.52;
        setBossGrabHandPose(boss, -0.35, t < 0.45);
        boss.root.updateMatrixWorld(true);
        boss.grabGripCenter.getWorldPosition(_grabHandW);

        if (!this.swordInfused) {
          this.swordInfused = true;
          this.playerSword.root.visible = true;
          this.playerSword.flameGroup.visible = true;
          audioEngine.playAltarInfuse();
          arena.fireSystem.emitBurst(_grabHandW.x, _grabHandW.y, _grabHandW.z, 'soul', 42, 7, 22, 1.5);
          arena.shockwaveMesh.visible = true;
          arena.shockwaveMesh.position.copy(_grabHandW);
          arena.shockwaveMesh.scale.setScalar(2.5);
          (arena.shockwaveMesh.material as THREE.MeshBasicMaterial).opacity = 0.92;
        }

        const easeX = 1 - Math.pow(1 - t, 2);
        const startX = _grabHandW.x;
        const startZ = _grabHandW.z;
        const arcY = THREE.MathUtils.lerp(Math.max(1.0, _grabHandW.y - 1.0), 0.55, t) + Math.sin(t * Math.PI) * 8.5;
        const curX = THREE.MathUtils.lerp(startX, 0, easeX);
        const curZ = THREE.MathUtils.lerp(startZ, 14.0, easeX);

        this.playerPos.set(curX, Math.max(0, arcY), curZ);
        this.playerYaw = Math.PI + Math.sin(t * Math.PI) * Math.PI * 2;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, false, false, elapsed);
        this.playerRig.torsoPivot.rotation.x = -0.26;
        this.playerRig.weaponShoulderPivot.position.set(0.42, 1.18, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.22);
        this.playerSword.root.rotation.set(0, 0, 0);

        arena.ascensionBeam.visible = true;
        arena.ascensionBeam.position.set(curX, Math.max(0, arcY - 2), curZ);
        arena.ascensionBeam.scale.set(0.95, 1, 0.95);
        arena.ascensionBeam.rotation.y = elapsed * 1.4;
        arena.ascensionSunRays.rotation.y = -elapsed * 1.9;
        arena.ascensionLight.intensity = 15 + Math.sin(elapsed * 12) * 3.0;

        arena.ascensionHalos.forEach((halo, idx) => {
          halo.position.y = ((elapsed * 15 + idx * 14) % 68) + 1.5;
          halo.scale.setScalar(0.9 + Math.sin(elapsed * 6 + idx) * 0.2);
        });
        arena.fireSystem.emitAscensionSpiral(curX, Math.max(0.5, arcY), curZ, elapsed, 8);

        if (arena.shockwaveMesh.visible) {
          arena.shockwaveMesh.scale.multiplyScalar(1 + dt * 4);
          const sMat = arena.shockwaveMesh.material as THREE.MeshBasicMaterial;
          sMat.opacity = Math.max(0, sMat.opacity - dt * 1.15);
          if (sMat.opacity <= 0.02) arena.shockwaveMesh.visible = false;
        }
      } else {
        audioEngine.setCutsceneMusicLevel(1);
        arena.ascensionBeam.visible = false;
        arena.shockwaveMesh.visible = false;
        setBossGrabHandPose(boss, 0, false);
        this.refusalSubPhase = null;
        this.ascensionPhase = null;
        this.playerPos.set(0, 0, 14.0);
        this.playerYaw = Math.PI;
        resetCharacterRigPose(this.playerRig);
        this.bossStage = 'ignition_stomp_cutscene';
        this.bossCutsceneTime = 0;
        this.stompExecuted = false;
        this.rockPopProgress = 0;
        audioEngine.playLand();
        this.emitBossState(true);
        return;
      }
      this.emitBossState();
      return;
    }

    // 5C. BLAZING SABRE HERO LANDING -> BOSS STOMPS MAP INTO MOLTEN LAVA ROCKS!
    if (this.bossStage === 'ignition_stomp_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      this.bossCutsceneTime += dt;
      const ct = this.bossCutsceneTime;
      setBossSpriteFrame(
        boss,
        boss.spriteDirRow,
        ct >= T.STOMP_LANDING_END && ct < T.STOMP_LEAP_END ? 2 : 0
      );
      this.swordInfused = true;
      this.playerSword.root.visible = true;
      this.playerSword.flameGroup.visible = true;

      if (ct < T.STOMP_LANDING_END) {
        const p = ct / T.STOMP_LANDING_END;
        this.playerPos.set(0, 0, 14.0);
        this.playerYaw = Math.PI;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        this.playerRig.torsoPivot.rotation.x = THREE.MathUtils.lerp(0.25, -0.18, p);
        this.playerRig.weaponShoulderPivot.position.set(0.50, 0.92, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, THREE.MathUtils.lerp(-0.22, -0.58, p));
        this.playerSword.root.rotation.set(0, 0, 0);
        boss.root.position.set(0, 0, -14.0);
        boss.root.rotation.set(0, 0, 0);
        boss.leftArmPivot.rotation.x = 0;
        boss.leftArmPivot.rotation.z = 0;
        boss.jawPivot.rotation.x = 0.42;
      } else if (ct < T.STOMP_LEAP_END) {
        const p = (ct - T.STOMP_LANDING_END) / (T.STOMP_LEAP_END - T.STOMP_LANDING_END);
        this.playerPos.set(0, this.mapDestroyed ? 0.52 : 0, 14.0);
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = Math.PI;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        this.playerRig.weaponShoulderPivot.position.set(0.50, 0.92, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.58);

        if (p < 0.65) {
          const jumpT = p / 0.65;
          boss.root.position.set(0, Math.sin(jumpT * Math.PI) * 11.2, -14.0);
          boss.leftLegPivot.rotation.x = -0.78 * jumpT;
          boss.rightLegPivot.rotation.x = -0.78 * jumpT;
          boss.leftArmPivot.rotation.x = -2.45;
          boss.rightArmPivot.rotation.x = -2.45;
        } else {
          if (!this.stompExecuted) {
            this.executeBossFloorShatterStomp();
          }
          boss.root.position.set(0, 0, -14.0);
          boss.leftLegPivot.rotation.x = 0.15;
          boss.rightLegPivot.rotation.x = 0.15;
          boss.upperPivot.rotation.x = 0.48;
          boss.jawPivot.rotation.x = 0.55;
        }
      } else if (ct < T.STOMP_TOTAL_END) {
        const p = (ct - T.STOMP_LEAP_END) / (T.STOMP_TOTAL_END - T.STOMP_LEAP_END);
        const playerRockY = arena.rockPlatforms[2]?.group.position.y ?? 0.52;
        this.playerPos.set(0, Math.max(-0.2, playerRockY), 14.0);
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = Math.PI;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        this.playerRig.weaponShoulderPivot.position.set(0.50, 0.92, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.58 + Math.sin(elapsed * 6) * 0.06);

        boss.upperPivot.rotation.x = THREE.MathUtils.damp(boss.upperPivot.rotation.x, 0, 6, dt);
        boss.leftLegPivot.rotation.x = 0;
        boss.rightLegPivot.rotation.x = 0;
        boss.root.position.set(
          0,
          THREE.MathUtils.lerp(0, 0.72, Math.min(1, p * 2)) + Math.sin(Math.min(1, p * 2) * Math.PI) * 5.2,
          THREE.MathUtils.lerp(-14.0, -18.5, Math.min(1, p * 2))
        );
        if (arena.shockwaveMesh.visible) {
          arena.shockwaveMesh.scale.multiplyScalar(1 + dt * 3.5);
          const sMat = arena.shockwaveMesh.material as THREE.MeshBasicMaterial;
          sMat.opacity = Math.max(0, sMat.opacity - dt * 1.15);
          if (sMat.opacity <= 0.02) arena.shockwaveMesh.visible = false;
        }
      } else {
        arena.shockwaveMesh.visible = false;
        this.bossStage = 'combat';
        this.setPixelBossMode(true);
        resetCharacterRigPose(this.playerRig);
        this.playerPos.set(0, arena.rockPlatforms[2]?.group.position.y ?? 0.52, 14.0);
        this.playerVel.set(0, 0, 0);
        this.isGrounded = true;
        this.bossAttackTimer = 1.2;
        this.setBossHint('THE FLOOR IS LAVA! Hop Basalt Rocks & Drain El Rey Calavera!', 3.6);
        this.emitBossState(true);
        return;
      }
      this.emitBossState();
      return;
    }

    // 5D. FINAL 5-STAR TIMING MULTIPLIER THROW STANCE
    if (this.bossStage === 'throw_climax') {
      this.bossCutsceneTime += dt;
      if (this.throwRetryTimer > 0) {
        this.throwRetryTimer = Math.max(0, this.throwRetryTimer - dt);
        if (this.throwRetryTimer === 0) {
          this.throwClimaxResult = null;
          this.emitBossState(true);
        }
      }
      const rockY = arena.rockPlatforms[1]?.group.position.y ?? 0.55;
      this.playerPos.set(0, rockY, 11.2);
      this.playerYaw = Math.PI;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      resetCharacterRigPose(this.playerRig);
      this.playerRig.torsoPivot.rotation.x = 0.28;
      this.playerRig.leftLegPivot.rotation.x = -0.38;
      this.playerRig.leftShinPivot.rotation.x = 0.65;
      this.playerRig.rightLegPivot.rotation.x = 0.35;
      this.playerRig.rightShinPivot.rotation.x = 0.45;
      this.playerRig.weaponShoulderPivot.position.set(0.46, 1.08, 0.14);
      this.playerRig.weaponShoulderPivot.rotation.set(0, 0, 0.55);
      this.playerSword.root.rotation.set(0, 0, 0);
      this.playerSword.root.visible = true;
      this.playerSword.flameGroup.visible = true;

      boss.root.position.set(0, 0.72, -16.5);
      boss.root.rotation.set(0, 0, 0);
      boss.jawPivot.rotation.x = 0.34 + Math.sin(elapsed * 10) * 0.12;
      this.emitBossState();
      return;
    }

    if (this.bossStage === 'finisher_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      this.bossCutsceneTime += dt;
      const ct = this.bossCutsceneTime;
      arena.bossWaveRing.visible = false;
      const startY = this.finisherStartPos.y;
      const startZ = this.finisherStartPos.z;

      if (ct < T.FINISHER_POSE1_END) {
        // POSE 1: Deep Low Crouch -> Snap 2D Weapon Up Ready
        const p = ct / T.FINISHER_POSE1_END;
        const ease = p * p * (3 - 2 * p);
        resetCharacterRigPose(this.playerRig);
        this.playerPos.set(0, startY - 0.34, startZ);
        this.playerYaw = Math.PI;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.playerRig.torsoPivot.rotation.x = THREE.MathUtils.lerp(0.45, 0.25, ease);
        this.playerRig.torsoPivot.rotation.y = THREE.MathUtils.lerp(0.25, -0.35, ease);
        this.playerRig.leftLegPivot.rotation.x = -0.82;
        this.playerRig.leftShinPivot.rotation.x = 1.12;
        this.playerRig.rightLegPivot.rotation.x = -0.65;
        this.playerRig.rightShinPivot.rotation.x = 1.05;
        this.playerRig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(-0.4, -1.25, ease);
        this.playerRig.weaponShoulderPivot.position.set(0.48, 0.96, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, THREE.MathUtils.lerp(-0.55, 0.25, ease));
        this.playerSword.root.rotation.set(0, 0, 0);
        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = true;
        this.thrownSword.root.visible = false;
        arena.throwTrailGroup.visible = false;
        arena.ascensionBeam.visible = false;
        boss.root.position.set(this.finisherHitPos.x, 0.72, this.finisherHitPos.z);
        boss.root.rotation.set(0, 0, 0);
        boss.root.scale.setScalar(2.55);
        boss.jawPivot.rotation.x = 0.28 + Math.sin(elapsed * 14) * 0.1;
      } else if (ct < T.FINISHER_POSE2_END) {
        // POSE 2: Forward Sprint-Lunge Horizontally Across Stepping Rock
        const p = (ct - T.FINISHER_POSE1_END) / (T.FINISHER_POSE2_END - T.FINISHER_POSE1_END);
        const ease = 1 - Math.pow(1 - p, 2);
        resetCharacterRigPose(this.playerRig);
        const curZ = THREE.MathUtils.lerp(startZ, startZ - 4.8, ease);
        this.playerPos.set(0, startY, curZ);
        this.playerYaw = Math.PI;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.playerRig.torsoPivot.rotation.x = 0.78;
        this.playerRig.torsoPivot.rotation.y = -0.25;
        this.playerRig.weaponShoulderPivot.position.set(0.48, 1.04, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, 0.42);
        this.playerSword.root.rotation.set(0, 0, 0);
        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = true;
        this.thrownSword.root.visible = false;
        arena.fireSystem.emitBurst(0, startY + 0.9, curZ + 0.6, 'crimsonTrail', 3, 2, 6, 1.15);
      } else if (ct < T.FINISHER_POSE3_END) {
        // POSE 3: Airborne Vault + 2D Windup Over Shoulder
        const p = (ct - T.FINISHER_POSE2_END) / (T.FINISHER_POSE3_END - T.FINISHER_POSE2_END);
        const ease = p * p * (3 - 2 * p);
        resetCharacterRigPose(this.playerRig);
        const jumpY = startY + Math.sin(p * Math.PI * 0.72) * 3.1;
        const curZ = THREE.MathUtils.lerp(startZ - 4.8, startZ - 7.5, ease);
        this.playerPos.set(0, jumpY, curZ);
        this.playerYaw = Math.PI;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.playerRig.torsoPivot.rotation.x = -0.18;
        this.playerRig.torsoPivot.rotation.y = THREE.MathUtils.lerp(-0.25, -0.95, ease);
        this.playerRig.weaponShoulderPivot.position.set(0.44, 1.16, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, THREE.MathUtils.lerp(0.42, 1.35, ease));
        this.playerSword.root.rotation.set(0, 0, 0);
      } else if (ct < T.FINISHER_THROW_END) {
        // POSE 4: Whipping 2D Throw Follow-Through + Spinning 2D Sword Launch + Boss Shatter
        const p = (ct - T.FINISHER_POSE3_END) / (T.FINISHER_THROW_END - T.FINISHER_POSE3_END);
        const whipP = Math.min(1, p / 0.35);
        resetCharacterRigPose(this.playerRig);
        const landY = THREE.MathUtils.lerp(startY + 2.35, startY - 0.2, Math.min(1, p / 0.55));
        this.playerPos.set(0, landY, startZ - 7.8);
        this.playerYaw = Math.PI;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.playerRig.torsoPivot.rotation.y = THREE.MathUtils.lerp(-0.95, 1.15, whipP);
        this.playerRig.torsoPivot.rotation.x = THREE.MathUtils.lerp(-0.1, 0.65, whipP);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, THREE.MathUtils.lerp(1.35, -1.8, whipP));

        this.playerSword.root.visible = false;
        const flightP = THREE.MathUtils.clamp(
          (ct - T.FINISHER_POSE3_END) / (T.FINISHER_FLIGHT_END - T.FINISHER_POSE3_END),
          0,
          1
        );
        const sx = THREE.MathUtils.lerp(0.4, this.finisherHitPos.x, flightP);
        const sy = THREE.MathUtils.lerp(startY + 3.1, this.finisherHitPos.y, flightP);
        const sz = THREE.MathUtils.lerp(startZ - 7.8, this.finisherHitPos.z, flightP);

        if (flightP < 1) {
          this.thrownSword.root.visible = true;
          this.thrownSword.root.position.set(sx, sy, sz);
          this.thrownSword.root.lookAt(this.camera.position.x, sy, this.camera.position.z);
          this.thrownSword.root.rotateZ(flightP * Math.PI * 10);

          arena.throwTrailGroup.visible = true;
          arena.throwTrailGroup.position.set(sx, sy, sz);
          arena.throwTrailGroup.lookAt(this.finisherHitPos);
          arena.throwTrailGroup.children.forEach((ring, idx) => {
            ring.rotation.z += dt * (11 + idx * 2.5);
          });
          arena.fireSystem.emitBurst(sx, sy, sz, 'crimsonTrail', 5, 2, 8, 1.45);
        } else {
          if (!this.bossImpactPlayed) {
            this.bossImpactPlayed = true;
            this.camShakeTimer = 0.75;
            audioEngine.playBossThrowImpact();
            audioEngine.playBossRoar();
            const bossScatter = spawnSkeletonBoneDisassembly(
              arena.root,
              new THREE.Vector3(this.finisherHitPos.x, 0.72, this.finisherHitPos.z),
              2.45,
              true,
              0,
              -2.2
            );
            this.activeBones.push(...bossScatter);
            arena.fireSystem.emitBurst(this.finisherHitPos.x, 8.5, this.finisherHitPos.z, 'flame', 42, 7, 22, 1.8);
          }
          const boomT = (ct - T.FINISHER_FLIGHT_END) / (T.FINISHER_THROW_END - T.FINISHER_FLIGHT_END);
          this.thrownSword.root.visible = boomT < 0.45;
          arena.throwTrailGroup.visible = false;
          arena.shockwaveMesh.visible = true;
          arena.shockwaveMesh.position.set(this.finisherHitPos.x, 11.2, this.finisherHitPos.z);
          arena.shockwaveMesh.scale.setScalar(1 + boomT * 42);
          (arena.shockwaveMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - boomT));
          boss.root.visible = false;
          (boss.hitRing.material as THREE.MeshBasicMaterial).opacity = 0;
          arena.minions.forEach((m) => {
            m.alive = false;
            m.root.visible = false;
          });
        }
      } else if (ct < T.FINISHER_DEATH_PAUSE_END) {
        // Phase D0: 3-second quiet pause right after El Rey Calavera's death before speaking
        audioEngine.setCutsceneMusicLevel(0.14);
        arena.shockwaveMesh.visible = false;
        arena.throwTrailGroup.visible = false;
        boss.root.visible = false;
        this.thrownSword.root.visible = false;
        arena.volcanoCracksGroup.visible = false;
        arena.breakoutFlare.visible = false;
        arena.ascensionBeam.visible = false;

        resetCharacterRigPose(this.playerRig);
        const standY = this.mapDestroyed ? (arena.rockPlatforms[6]?.group.position.y ?? 0.55) : 0;
        this.playerPos.set(0, standY, 0);
        this.playerYaw = 0;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);

        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = true;
        this.playerRig.weaponShoulderPivot.position.set(0.50, 0.92, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.45);
        this.playerSword.root.rotation.set(0, 0, 0);
      } else if (ct < T.FINISHER_SPEECH_END) {
        // Phase D: Don Cempa stands atop basalt stone and celebrates with unhurried speech window
        audioEngine.setCutsceneMusicLevel(0.62);
        arena.shockwaveMesh.visible = false;
        arena.throwTrailGroup.visible = false;
        boss.root.visible = false;
        this.thrownSword.root.visible = false;
        arena.volcanoCracksGroup.visible = false;
        arena.breakoutFlare.visible = false;
        arena.ascensionBeam.visible = false;

        resetCharacterRigPose(this.playerRig);
        const standY = this.mapDestroyed ? (arena.rockPlatforms[6]?.group.position.y ?? 0.55) : 0;
        this.playerPos.set(0, standY, 0);
        this.playerYaw = 0;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, true, true, elapsed);

        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = true;
        this.playerRig.weaponShoulderPivot.position.set(0.50, 0.96, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.35 + Math.sin(elapsed * 5.5) * 0.12);
        this.playerSword.root.rotation.set(0, 0, 0);
      } else if (ct < T.FINISHER_PRE_BACKSTORY_PAUSE_END) {
        // Phase D1.5: 3-second blank screen pause where celebratory victory audio slims & distances before entering Mateo's Memory Realm
        const fadeP = THREE.MathUtils.clamp(
          (ct - T.FINISHER_SPEECH_END) / (T.FINISHER_PRE_BACKSTORY_PAUSE_END - T.FINISHER_SPEECH_END),
          0,
          1
        );
        audioEngine.setCutsceneMusicLevel(Math.max(0.015, 0.62 * (1 - fadeP)));
        arena.shockwaveMesh.visible = false;
        arena.throwTrailGroup.visible = false;
        boss.root.visible = false;
        this.thrownSword.root.visible = false;
        arena.volcanoCracksGroup.visible = false;
        arena.breakoutFlare.visible = false;
        arena.ascensionBeam.visible = false;
      } else if (ct < T.FINISHER_BEAT3_END) {
        if (!this.memoryRealmDoneThisFight) {
          this.enterMemorySanctuaryRealm();
          return;
        }
        // Phase D2: 3-beat animated pixel-art Mateo Backstory Cutscene with warm melancholic lament track
        audioEngine.setCutsceneMusicLevel(0.68, 19500);
        arena.shockwaveMesh.visible = false;
        arena.throwTrailGroup.visible = false;
        boss.root.visible = false;
        this.thrownSword.root.visible = false;
        arena.volcanoCracksGroup.visible = false;
        arena.breakoutFlare.visible = false;
        arena.ascensionBeam.visible = false;
        const standY = this.mapDestroyed ? (arena.rockPlatforms[6]?.group.position.y ?? 0.55) : 0;
        this.playerPos.set(0, standY, 0);
        this.playerYaw = 0;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
      } else if (ct < T.FINISHER_POST_BACKSTORY_PAUSE_END) {
        // Phase D3: 3-second quiet pause right before volcanic awakening cracks open
        audioEngine.setCutsceneMusicLevel(0.06);
        arena.shockwaveMesh.visible = false;
        arena.throwTrailGroup.visible = false;
        boss.root.visible = false;
        this.thrownSword.root.visible = false;
        arena.volcanoCracksGroup.visible = false;
        arena.breakoutFlare.visible = false;
        arena.ascensionBeam.visible = false;
      } else if (ct < T.FINISHER_CRACK_END) {
        // Phase E: Volcano begins cracking from the inside (pixelated floor fissures & caldera wall cracks)
        audioEngine.setCutsceneMusicLevel(0.8);
        if (!this.volcanoCrackPlayed) {
          this.volcanoCrackPlayed = true;
          audioEngine.playVolcanoCrack();
        }
        const crackDur = T.FINISHER_CRACK_END - T.FINISHER_POST_BACKSTORY_PAUSE_END;
        const crackT = (ct - T.FINISHER_POST_BACKSTORY_PAUSE_END) / crackDur;
        const pulse = 0.85 + Math.sin(elapsed * 20) * 0.15;
        const standY = this.mapDestroyed ? (arena.rockPlatforms[6]?.group.position.y ?? 0.55) : 0;

        this.playerPos.set(0, standY, 0);
        this.playerYaw = Math.sin(crackT * Math.PI * 1.5) * 0.45;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        this.playerRig.headPivot.rotation.x = -0.18 + Math.sin(elapsed * 3.5) * 0.12;
        this.playerRig.rightArmPivot.rotation.x = -0.5;

        arena.volcanoCracksGroup.visible = true;
        arena.volcanoCrackFloorMat.opacity = Math.min(0.95, (0.25 + crackT * 0.72) * pulse);
        arena.volcanoCrackCoreMat.opacity = Math.min(1, 0.35 + crackT * 0.65);
        arena.volcanoCrackLight.intensity = 2 + crackT * 14;
        arena.volcanoCrackLightShafts.forEach((shaft, idx) => {
          const delay = (idx % 4) * 0.12;
          const localP = THREE.MathUtils.clamp((crackT - delay) / (1 - delay), 0.04, 1);
          shaft.scale.set(0.35 + localP * 1.15, localP * 1.45, 1);
        });
        arena.volcanoCrackWallMeshes.forEach((wallCrack, idx) => {
          const delay = (idx % 5) * 0.1;
          const localP = THREE.MathUtils.clamp((crackT - delay) / (1 - delay), 0.03, 1);
          wallCrack.scale.set(0.3 + localP * 1.4, localP, 1);
        });

        this.camShakeTimer = 0.12;
        if (this.scene.background instanceof THREE.Color) {
          this.scene.background.lerpColors(_colorVolcanic, _colorAmber, crackT);
        }
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.lerpColors(_colorVolcanic, _colorAmber, crackT);
          this.scene.fog.density = THREE.MathUtils.lerp(0.0068, 0.0046, crackT);
        }
        this.hemiLight.color.setHex(0xf97316).lerp(_colorHeavenLight, crackT * 0.38);
        this.hemiLight.intensity = 1.0 + crackT * 0.55;
      } else if (ct < T.FINISHER_ASCENT_END) {
        // Phase F: Heavenly Pixel Light breaks out of the shattered volcano and Don Cempa ascends to freedom!
        audioEngine.setCutsceneMusicLevel(1);
        if (!this.heavenlyBreakoutPlayed) {
          this.heavenlyBreakoutPlayed = true;
          audioEngine.playHeavenlyBreakout();
          this.camShakeTimer = 0.55;
        }
        const ascentDur = T.FINISHER_ASCENT_END - T.FINISHER_CRACK_END;
        const t = (ct - T.FINISHER_CRACK_END) / ascentDur;
        const easeAscent = t * t * (1.6 - 0.6 * t);

        if (t < 0.38) {
          const flareT = t / 0.38;
          arena.breakoutFlare.visible = true;
          arena.breakoutFlare.scale.setScalar(1 + flareT * 62);
          (arena.breakoutFlare.material as THREE.SpriteMaterial).opacity = Math.max(
            0,
            0.94 * (1 - flareT)
          );
        } else {
          arena.breakoutFlare.visible = false;
        }

        arena.volcanoCracksGroup.visible = true;
        arena.volcanoCrackFloorMat.opacity = 0.92;
        arena.volcanoCrackCoreMat.opacity = 1;
        arena.volcanoCrackLight.intensity = 18;

        const skyBlend = Math.min(1, t * 1.85);
        if (this.scene.background instanceof THREE.Color) {
          this.scene.background.lerpColors(_colorAmber, _colorHeavenSky, skyBlend);
        }
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.lerpColors(_colorAmber, _colorHeavenSky, skyBlend);
          this.scene.fog.density = THREE.MathUtils.lerp(0.0046, 0.0022, skyBlend);
        }
        this.hemiLight.color.copy(_colorHeavenLight);
        this.hemiLight.groundColor.setHex(0xfbbf24);
        this.hemiLight.intensity = 1.65 + skyBlend * 1.1;
        this.keyLight.color.setHex(0xfffbeb);
        this.keyLight.intensity = 1.8 + skyBlend * 0.9;

        const beamOpen = Math.min(1, t * 4.5);
        arena.ascensionBeam.visible = true;
        arena.ascensionBeam.position.set(0, 0, 0);
        arena.ascensionBeam.scale.set(beamOpen, 1, beamOpen);
        arena.ascensionBeam.rotation.y = elapsed * 0.65;
        arena.ascensionSunRays.rotation.y = -elapsed * 1.05;
        arena.ascensionLight.intensity = 14 + Math.sin(elapsed * 9) * 2.5;

        arena.ascensionHalos.forEach((halo, idx) => {
          const hy = ((elapsed * 16 + idx * 16) % 78) + 2;
          halo.position.y = hy;
          const pulseScale = 0.85 + Math.sin(elapsed * 4 + idx) * 0.14;
          halo.scale.setScalar(pulseScale);
        });

        const moteAttr = arena.ascensionMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < moteAttr.count; i++) {
          let my = moteAttr.getY(i) + dt * (15 + (i % 5) * 3.5);
          if (my > 88) my = 0.5;
          moteAttr.setY(i, my);
        }
        moteAttr.needsUpdate = true;
        arena.ascensionMotes.rotation.y += dt * 1.4;

        const ascendY = easeAscent * 74;
        this.playerPos.set(0, ascendY, 0);
        this.playerYaw = t * Math.PI * 0.75;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, dt, 0, false, false, elapsed);

        this.playerSword.root.visible = true;
        this.playerSword.flameGroup.visible = true;
        this.playerRig.weaponShoulderPivot.position.set(0.46, 1.15, 0.14);
        this.playerRig.weaponShoulderPivot.rotation.set(0, 0, -0.22);
        this.playerSword.root.rotation.set(0, 0, 0);
      } else {
        audioEngine.setCutsceneMusicLevel(1);
        this.bossDefeatedOnce = true;
        this.exitBossFight();
        this.callbacks.onBossVictoryComplete?.();
        return;
      }

      this.emitBossState();
      return;
    }

    if (this.bossStage !== 'combat') {
      this.emitBossState();
      return;
    }

    // Combat timers & status hint decay
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.emitBossState();
      return;
    }
    if (this.bossStatusHintTimer > 0) {
      this.bossStatusHintTimer -= dt;
      if (this.bossStatusHintTimer <= 0) this.bossStatusHint = null;
    }
    if (this.playerInvulnTimer > 0) this.playerInvulnTimer -= dt;
    if (this.playerHurtFlash > 0) this.playerHurtFlash = Math.max(0, this.playerHurtFlash - dt * 2.5);
    if (this.camShakeTimer > 0) this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    if (this.swordSwingCooldown > 0) this.swordSwingCooldown -= dt;
    if (this.bossHurtFlash > 0) this.bossHurtFlash -= dt;

    // Update active Projectiles (Bone Throws, Boss Magma Skull Meteors, & Golden Parried Shots)
    for (let i = 0; i < arena.projectiles.length; i++) {
      const p = arena.projectiles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.kind === 'meteor' && !p.parried) {
        p.vy -= 14.5 * dt;
      }
      p.root.position.x += p.vx * dt;
      p.root.position.y += p.vy * dt;
      p.root.position.z += p.vz * dt;
      p.root.rotation.x += dt * 11;
      p.root.rotation.y += dt * 9;

      if (p.parried) {
        const bPos = boss.root.position;
        const dBoss = Math.hypot(p.root.position.x - bPos.x, p.root.position.z - bPos.z);
        if (dBoss < 6.4 && p.root.position.y < 14) {
          p.active = false;
          p.root.visible = false;
          this.spawnDustBurst(bPos.x, 4.5, bPos.z, 0xfef08a, 10);
          audioEngine.playSwordHit(true);
          if (this.bossSeatedOnThrone) {
            this.bossHp = Math.max(220, this.bossHp - 8);
            this.bossHurtFlash = 0.25;
            this.lastHitText = 'ARMORED THRONE! -8';
            this.lastHitTimer = 1.0;
          } else {
            if (this.damageBossDirect(this.swordInfused ? 65 : 36, 'METEOR COUNTER')) return;
          }
          continue;
        }
        // Check if parried shot hits a skeleton minion!
        for (let mIdx = 0; mIdx < arena.minions.length; mIdx++) {
          const m = arena.minions[mIdx];
          if (!m.alive || m.dying) continue;
          if (Math.hypot(p.root.position.x - m.root.position.x, p.root.position.z - m.root.position.z) < 2.2) {
            p.active = false;
            p.root.visible = false;
            if (m.hasShield && !m.guardBroken) {
              m.guardBroken = true;
              if (m.shieldMesh) m.shieldMesh.visible = false;
              audioEngine.playGuardBreak();
            }
            this.startMinionFallDeath(m, p.vx, p.vz, 11.0);
            this.bumpStyleCombo(2);
            this.lastHitText = 'SNIPED WITH PARRY!';
            this.lastHitTimer = 0.9;
            break;
          }
        }
      } else {
        // Enemy projectile hitting Don Cempa
        const dPlayer = Math.hypot(
          p.root.position.x - this.playerPos.x,
          p.root.position.z - this.playerPos.z
        );
        if (
          dPlayer < p.radius + 0.85 &&
          Math.abs(p.root.position.y - (this.playerPos.y + 1.0)) < 1.65 &&
          this.playerInvulnTimer <= 0
        ) {
          p.active = false;
          p.root.visible = false;
          const bossFuryPhase = !this.hasRefusedThisFight && !this.bossSeatedOnThrone;
          const projDmg = p.kind === 'meteor' ? (bossFuryPhase ? 38 : 18) : 11;
          this.damagePlayer(projDmg, p.root.position.x, p.root.position.z, bossFuryPhase ? 16 : 10);
          continue;
        }
      }

      if (p.root.position.y <= 0.3 || p.life <= 0) {
        if (p.kind === 'meteor' && !p.parried && p.root.position.y <= 0.3) {
          this.spawnDustBurst(p.root.position.x, 0.2, p.root.position.z, 0xf97316, 8);
          const bossFuryPhase = !this.hasRefusedThisFight && !this.bossSeatedOnThrone;
          const splashDist = Math.hypot(
            this.playerPos.x - p.root.position.x,
            this.playerPos.z - p.root.position.z
          );
          if (splashDist < (bossFuryPhase ? 4.2 : 3.1) && this.playerPos.y < 1.5 && this.playerInvulnTimer <= 0) {
            this.damagePlayer(bossFuryPhase ? 30 : 16, p.root.position.x, p.root.position.z, 14);
          }
        }
        p.active = false;
        p.root.visible = false;
      }
    }

    // Update Meteor Red Ground Telegraph Rings
    for (let i = 0; i < arena.telegraphRings.length; i++) {
      const tr = arena.telegraphRings[i];
      if (!tr.active) continue;
      tr.life += dt;
      const frac = Math.min(1, tr.life / tr.maxLife);
      tr.mesh.scale.setScalar(0.65 + frac * 0.75);
      (tr.mesh.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - frac * 0.45);
      if (frac >= 1) {
        tr.active = false;
        tr.mesh.visible = false;
      }
    }

    // Update Collectible Marigold Heal & Altar Fire Orbs
    for (let i = 0; i < arena.pickupOrbs.length; i++) {
      const orb = arena.pickupOrbs[i];
      if (!orb.active) continue;
      orb.life -= dt;
      orb.vy -= 18 * dt;
      orb.root.position.y += orb.vy * dt;
      if (orb.root.position.y < 0.7) {
        orb.root.position.y = 0.7;
        orb.vy = Math.abs(orb.vy) > 1.5 ? -orb.vy * 0.38 : 0;
      }
      orb.root.rotation.y += dt * 3.5;
      const d = Math.hypot(orb.root.position.x - this.playerPos.x, orb.root.position.z - this.playerPos.z);
      if (d < 2.35) {
        orb.active = false;
        orb.root.visible = false;
        audioEngine.playOrbPickup();
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 16);
        this.lastHitText = '+16 HP MARIGOLD ORB!';
        this.lastHitTimer = 0.85;
        this.emitBossState(true);
      } else if (orb.life <= 0) {
        orb.active = false;
        orb.root.visible = false;
      }
    }

    // 6. Sword Hit Detection during Swing Window (Combo + Guard Break + Ragdoll Fall!)
    if (this.swordSwingTimer > 0) {
      this.swordSwingTimer -= dt;
      if (!this.swordSwingDidHit && this.swordSwingTimer < 0.34) {
        this.tryParryProjectiles();
        const fwdX = Math.sin(this.playerYaw);
        const fwdZ = Math.cos(this.playerYaw);
        const reachX = this.playerPos.x + fwdX * 2.2;
        const reachZ = this.playerPos.z + fwdZ * 2.2;
        const isHeavyHit = this.comboStep === 3 || this.dashTimer > 0;
        let hitSomething = false;
        let hitLabel =
          this.dashTimer > 0
            ? 'DASH STRIKE!'
            : this.comboStep === 3
            ? 'SIX-SEAL CLEAVE! x3'
            : this.comboStep === 2
            ? 'CROSS CUT! x2'
            : 'SLASH!';

        // Check Skeleton Army minions
        for (let i = 0; i < arena.minions.length; i++) {
          const m = arena.minions[i];
          if (!m.alive || m.dying) continue;
          const distM = Math.hypot(m.root.position.x - reachX, m.root.position.z - reachZ);
          if (distM < (isHeavyHit ? 3.45 : 3.0)) {
            hitSomething = true;
            const kx = m.root.position.x - this.playerPos.x;
            const kz = m.root.position.z - this.playerPos.z;
            const kl = Math.hypot(kx, kz) || 1;
            const nx = kx / kl;
            const nz = kz / kl;

            // Check Brute Shield Guard if hitting from front with a light non-dash slash
            const mFwdX = Math.sin(m.root.rotation.y);
            const mFwdZ = Math.cos(m.root.rotation.y);
            const frontalDot = -(mFwdX * nx + mFwdZ * nz);
            if (m.hasShield && !m.guardBroken && frontalDot > 0.25 && !isHeavyHit && !this.swordInfused) {
              m.knockVelX = nx * 7.5;
              m.knockVelZ = nz * 7.5;
              hitLabel = 'SHIELD GUARD! DASH/3RD HIT!';
              audioEngine.playSwordHit(false);
              continue;
            }

            if (m.hasShield && !m.guardBroken && (isHeavyHit || this.swordInfused)) {
              m.guardBroken = true;
              if (m.shieldMesh) m.shieldMesh.visible = false;
              audioEngine.playGuardBreak();
              hitLabel = 'SHIELD SHATTERED!';
            }

            const dmg = (this.swordInfused ? 3 : 1) + (isHeavyHit ? 1 : 0);
            m.hp -= dmg;
            m.hurtFlash = 0.25;
            this.bumpStyleCombo(1);

            if (m.hp <= 0) {
              this.startMinionFallDeath(m, nx, nz, isHeavyHit ? 9.6 : 6.8);
              hitLabel = 'BONES LAUNCHED!';
            } else {
              const kb = isHeavyHit ? 16 : 11.5;
              m.knockVelX = nx * kb;
              m.knockVelZ = nz * kb;
              m.velY = Math.max(m.velY, isHeavyHit ? 7.2 : 4.8);
              m.fallPitch = -0.38;
              m.fallRoll = (Math.random() - 0.5) * 0.3;
            }
          }
        }

        // Check Giant Skeleton Boss
        const distBoss = Math.hypot(boss.root.position.x - reachX, boss.root.position.z - reachZ);
        if (distBoss < 8.6) {
          hitSomething = true;
          if (this.bossSeatedOnThrone) {
            this.setBossHint('Protected on his Throne! Defeat the Skeleton Army or Parry his Meteors!', 2.6);
          } else {
            const baseDmg = this.swordInfused
              ? this.dashTimer > 0
                ? 54
                : this.comboStep === 3
                ? 46
                : 35
              : this.dashTimer > 0
              ? 24
              : this.comboStep === 3
              ? 22
              : 16;
            const lbl = this.swordInfused
              ? this.dashTimer > 0
                ? 'REMEMBRANCE CRIT'
                : this.comboStep === 3
                ? 'SIX-SEAL CLEAVE'
                : 'OFRENDA SEAL'
              : this.dashTimer > 0
              ? 'DASH STRIKE'
              : this.comboStep === 3
              ? 'CROSS CLEAVE'
              : 'CHARRO SLASH';
            if (this.damageBossDirect(baseDmg, lbl)) return;
            hitLabel = this.lastHitText ?? hitLabel;
          }
        }

        if (hitSomething) {
          this.swordSwingDidHit = true;
          this.hitStopTimer = 0.042;
          this.camShakeTimer = Math.max(this.camShakeTimer, 0.12);
          this.lastHitText = hitLabel;
          this.lastHitTimer = 0.9;
          audioEngine.playSwordHit(this.swordInfused);
          this.emitBossState(true);
        }
      }
    }

    // 7. Skeleton Army AI (Rushers, Bone Throwers, Shield Brutes) + Realistic Topple & Bounce Physics
    let aliveStanding = 0;
    for (let i = 0; i < arena.minions.length; i++) {
      const m = arena.minions[i];
      if (!m.alive) continue;

      if (m.dying) {
        setMinionSpriteFrame(m, m.spriteDirRow, 3);
        m.spriteMat.color.setHex(0xff9999);
        m.deathTimer += dt;
        m.velY -= 29 * dt;
        m.root.position.x += m.knockVelX * dt;
        m.root.position.z += m.knockVelZ * dt;
        m.root.position.y += m.velY * dt;
        m.root.rotation.x += m.rotVelX * dt;
        m.root.rotation.z += m.rotVelZ * dt;

        // Pillar impact ricochet for launched dying skeletons!
        for (let pIdx = 0; pIdx < arena.pillarCoords.length; pIdx++) {
          const p = arena.pillarCoords[pIdx];
          const px = m.root.position.x - p.x;
          const pz = m.root.position.z - p.z;
          const pd = Math.hypot(px, pz);
          if (pd < p.radius + 0.8 && pd > 0.001) {
            const nx = px / pd;
            const nz = pz / pd;
            m.root.position.x = p.x + nx * (p.radius + 0.8);
            m.root.position.z = p.z + nz * (p.radius + 0.8);
            m.knockVelX = nx * 8;
            m.knockVelZ = nz * 8;
            this.shatterFallingMinion(m);
            break;
          }
        }
        if (!m.alive) continue;

        if (m.root.position.y <= 0.12) {
          m.root.position.y = 0.12;
          m.groundBounces += 1;
          this.spawnDustBurst(m.root.position.x, 0.15, m.root.position.z, 0xe2e8f0, 5);
          audioEngine.playBoneClatter();
          if (m.groundBounces >= 1 && (m.deathTimer > 0.24 || Math.abs(m.velY) > 7.5)) {
            this.shatterFallingMinion(m);
            continue;
          } else {
            m.velY = -m.velY * 0.42;
            m.knockVelX *= 0.65;
            m.knockVelZ *= 0.65;
          }
        }

        if (m.deathTimer >= 0.48) {
          this.shatterFallingMinion(m);
        }
        continue;
      }

      aliveStanding += 1;
      if (m.hurtFlash > 0) m.hurtFlash -= dt;
      m.spriteMat.color.setHex(m.hurtFlash > 0 ? 0xff8888 : 0xffffff);

      // Air / gravity & horizontal knockback for staggered skeletons
      if (m.root.position.y > 0 || m.velY !== 0) {
        m.velY -= 26 * dt;
        m.root.position.y += m.velY * dt;
        if (m.root.position.y <= 0) {
          m.root.position.y = 0;
          m.velY = 0;
          this.spawnDustBurst(m.root.position.x, 0.1, m.root.position.z, 0xfef3c7, 4);
        }
      }
      m.fallPitch = THREE.MathUtils.damp(m.fallPitch, 0, 10, dt);
      m.fallRoll = THREE.MathUtils.damp(m.fallRoll, 0, 10, dt);

      if (Math.hypot(m.knockVelX, m.knockVelZ) > 0.2) {
        m.root.position.x += m.knockVelX * dt;
        m.root.position.z += m.knockVelZ * dt;
        m.knockVelX *= Math.max(0, 1 - dt * 7.5);
        m.knockVelZ *= Math.max(0, 1 - dt * 7.5);

        // Pillar wall slam for knocked-back living skeletons!
        for (let pIdx = 0; pIdx < arena.pillarCoords.length; pIdx++) {
          const p = arena.pillarCoords[pIdx];
          const px = m.root.position.x - p.x;
          const pz = m.root.position.z - p.z;
          const pd = Math.hypot(px, pz);
          if (pd < p.radius + 0.85 && pd > 0.001) {
            const nx = px / pd;
            const nz = pz / pd;
            m.root.position.x = p.x + nx * (p.radius + 0.85);
            m.root.position.z = p.z + nz * (p.radius + 0.85);
            if (Math.hypot(m.knockVelX, m.knockVelZ) > 6.5) {
              m.hp -= 1;
              m.knockVelX = nx * 5;
              m.knockVelZ = nz * 5;
              this.spawnDustBurst(m.root.position.x, 1.0, m.root.position.z, 0xfef08a, 6);
              if (m.hp <= 0) {
                this.startMinionFallDeath(m, nx, nz, 5.5);
                this.lastHitText = 'WALL SLAM!';
                this.lastHitTimer = 0.8;
              }
            }
          }
        }
      }
      if (!m.alive || m.dying) continue;

      const dx = this.playerPos.x - m.root.position.x;
      const dz = this.playerPos.z - m.root.position.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      m.root.rotation.y = Math.atan2(dx, dz);
      m.root.rotation.x = m.fallPitch;
      m.root.rotation.z = m.fallRoll;

      const bossStepT = Math.floor(elapsed * 12) / 12;
      if (m.role === 'thrower') {
        // Bone Thrower kites at mid-range (11-19m) and lobs parryable Bone Orbs
        const dirX = dx / dist;
        const dirZ = dz / dist;
        if (dist > 17.5) {
          m.root.position.x += dirX * 5.2 * dt;
          m.root.position.z += dirZ * 5.2 * dt;
          const w = Math.sin(bossStepT * 12 + i) * 0.68;
          m.leftLegPivot.rotation.x = w;
          m.rightLegPivot.rotation.x = -w;
        } else if (dist < 8.5) {
          m.root.position.x -= dirX * 4.2 * dt;
          m.root.position.z -= dirZ * 4.2 * dt;
          const w = Math.sin(bossStepT * 10 + i) * 0.55;
          m.leftLegPivot.rotation.x = w;
          m.rightLegPivot.rotation.x = -w;
        } else {
          m.leftLegPivot.rotation.x = 0;
          m.rightLegPivot.rotation.x = 0;
        }
        m.attackTimer -= dt;
        if (m.attackTimer <= 0 && m.windupTimer <= 0) {
          m.windupTimer = 0.52;
        }
        if (m.windupTimer > 0) {
          m.windupTimer -= dt;
          m.rightArmPivot.rotation.x = -2.2;
          if (m.windupTimer <= 0) {
            m.attackTimer = 2.8;
            m.rightArmPivot.rotation.x = 0.45;
            const aimY = (this.playerPos.y + 1.0 - 1.55) / Math.max(4, dist);
            const spd = 14.5;
            this.spawnProjectile(
              'bone',
              m.root.position.x + dirX * 0.9,
              1.6,
              m.root.position.z + dirZ * 0.9,
              dirX * spd,
              aimY * spd,
              dirZ * spd
            );
          }
        }
      } else {
        // Rusher & Brute melee pursuit
        const pursueDist = m.role === 'brute' ? 3.0 : 2.5;
        if (dist > pursueDist) {
          const speed = m.role === 'brute' ? 5.0 : 6.6;
          const steer = dist > 5.0 ? m.flankBias : 0;
          const dirX = dx / dist;
          const dirZ = dz / dist;
          const moveX = dirX * Math.cos(steer) - dirZ * Math.sin(steer);
          const moveZ = dirX * Math.sin(steer) + dirZ * Math.cos(steer);
          m.root.position.x += moveX * speed * dt;
          m.root.position.z += moveZ * speed * dt;
          const w = Math.sin(bossStepT * (m.role === 'brute' ? 9 : 12) + i) * 0.78;
          m.leftLegPivot.rotation.x = w;
          m.rightLegPivot.rotation.x = -w;
          m.leftArmPivot.rotation.x = m.hasShield && !m.guardBroken ? -0.65 : -w * 0.7;
          m.rightArmPivot.rotation.x = w * 0.65;
          m.torsoPivot.rotation.x = 0.2;
        } else {
          m.leftLegPivot.rotation.x = 0;
          m.rightLegPivot.rotation.x = 0;
          m.torsoPivot.rotation.x = 0.1;
          m.attackTimer -= dt;
          if (m.attackTimer <= 0 && m.windupTimer <= 0) {
            m.windupTimer = m.role === 'brute' ? 0.42 : 0.3;
          }
        }

        if (m.windupTimer > 0) {
          m.windupTimer -= dt;
          m.rightArmPivot.rotation.x = -2.0;
          m.torsoPivot.rotation.y = -0.35;
          if (dist > 1.4) {
            m.root.position.x += (dx / dist) * 4.2 * dt;
            m.root.position.z += (dz / dist) * 4.2 * dt;
          }
          if (m.windupTimer <= 0) {
            m.attackTimer = m.role === 'brute' ? 1.45 : 0.95;
            m.rightArmPivot.rotation.x = 0.55;
            m.torsoPivot.rotation.y = 0.35;
            if (dist < (m.role === 'brute' ? 3.8 : 3.2) && this.playerPos.y < 1.3 && this.playerInvulnTimer <= 0) {
              this.damagePlayer(m.role === 'brute' ? 18 : 13, m.root.position.x, m.root.position.z, 12);
            }
          }
        } else {
          m.torsoPivot.rotation.y = THREE.MathUtils.damp(m.torsoPivot.rotation.y, 0, 10, dt);
        }
      }

      // Update Skeleton Minion 2.5D Pixel Sprite Stride / Attack Frame
      const isMinionMoving = Math.abs(m.leftLegPivot.rotation.x) > 0.08;
      let mCol = 0;
      if (m.windupTimer > 0) {
        mCol = 3;
      } else if (isMinionMoving) {
        const step = Math.floor(elapsed * 9 + i) % 4;
        mCol = step === 0 ? 1 : step === 2 ? 2 : 0;
      }
      setMinionSpriteFrame(m, m.spriteDirRow, mCol);
    }

    // Skeletons keep spawning rapidly until Don Cempa slays all `armyTotal` skeletons!
    if (this.armySpawned < this.armyTotal && aliveStanding < 5) {
      this.minionRespawnTimer += dt;
      if (this.minionRespawnTimer > 0.62) {
        this.minionRespawnTimer = 0;
        const slotIdx = arena.minions.findIndex((m) => !m.alive);
        if (slotIdx !== -1) {
          const deadMinion = arena.minions[slotIdx];
          this.armySpawned += 1;
          const angle = Math.random() * Math.PI * 2;
          const spawnR = 14 + Math.random() * 14;
          const pos = new THREE.Vector3(
            Math.cos(angle) * spawnR,
            0,
            Math.min(18, Math.sin(angle) * spawnR - 4)
          );
          this.resetMinionRig(deadMinion, slotIdx, true, pos);
          this.spawnDustBurst(pos.x, 0.2, pos.z, 0xa855f7, 6);
        }
      }
    }

    // Check if the entire Skeleton Army is defeated -> Boss stands up off Throne & Don Cempa heals for the duel!
    if (this.bossSeatedOnThrone && this.minionsDefeated >= this.armyTotal) {
      this.bossSeatedOnThrone = false;
      this.bossStandAnimTimer = 1.65;
      this.bossDuelTimer = 0;
      this.bossAttackTimer = 0.45;
      this.playerHp = Math.max(this.playerHp, 75);
      audioEngine.playBossRoar();
      this.setBossHint(
        'Legion Shattered! El Rey Calavera descends in OVERWHELMING FURY!',
        3.8
      );
    }

    // 8. Giant Skeleton Boss: Active Throne Bombardment OR Multi-Pattern Caldera Duel!
    const ringMat = boss.hitRing.material as THREE.MeshBasicMaterial;
    if (this.bossSeatedOnThrone) {
      boss.root.position.set(0, 2.4, -33.2);
      boss.leftLegPivot.rotation.x = -1.35;
      boss.rightLegPivot.rotation.x = -1.35;
      boss.leftArmPivot.rotation.x = -0.75;
      const stepBossT = Math.floor(elapsed * 12) / 12;
      boss.rightArmPivot.rotation.x = -0.75 + Math.sin(stepBossT * 2.2) * 0.1;
      boss.jawPivot.rotation.x = 0.08 + Math.max(0, Math.sin(stepBossT * 5.5) * 0.18);
      const lookYaw = Math.atan2(this.playerPos.x, this.playerPos.z + 33.2);
      boss.root.rotation.y = THREE.MathUtils.clamp(lookYaw, -0.55, 0.55);
      ringMat.opacity = 0;

      // Active Throne Harassment: Hurls Telegraphed Magma Skull Meteors you can Dodge or Parry!
      this.throneMeteorTimer -= dt;
      if (this.throneMeteorTimer <= 0) {
        this.throneMeteorTimer = 3.6;
        boss.rightArmPivot.rotation.x = -2.1;
        const tx = THREE.MathUtils.clamp(this.playerPos.x + (Math.random() - 0.5) * 4, -32, 32);
        const tz = THREE.MathUtils.clamp(this.playerPos.z + (Math.random() - 0.5) * 4, -20, 36);
        const startY = 14.5;
        const flightTime = 1.15;
        const vx = tx / flightTime;
        const vz = (tz - -27.0) / flightTime;
        const vy = (-startY + 0.5 * 14.5 * flightTime * flightTime) / flightTime;
        this.spawnProjectile('meteor', 0, startY, -27.0, vx, vy, vz, tx, tz);
      }

      this.emitBossState();
      return;
    }

    if (this.bossStandAnimTimer > 0) {
      this.bossStandAnimTimer -= dt;
      const p = 1 - this.bossStandAnimTimer / 1.65;
      boss.leftLegPivot.rotation.x = THREE.MathUtils.lerp(-1.35, 0, p);
      boss.rightLegPivot.rotation.x = THREE.MathUtils.lerp(-1.35, 0, p);
      boss.root.position.set(
        0,
        THREE.MathUtils.lerp(2.4, 0, p) + Math.sin(p * Math.PI) * 5.0,
        THREE.MathUtils.lerp(-33.2, -16.5, p)
      );
      boss.jawPivot.rotation.x = 0.42;
      this.emitBossState();
      return;
    }

    const preAwakenOverpower = !this.hasRefusedThisFight;
    this.bossDuelTimer += dt;
    if (preAwakenOverpower && !this.calamitySlamDone && this.bossDuelTimer >= 14.5) {
      this.calamitySlamDone = true;
      this.triggerBossGrabAndCrush();
      return;
    }

    // Trigger Rage Mode at <= 50% HP once (post-awakening, summons 2 guard skeletons & speeds patterns up!)
    if (this.hasRefusedThisFight && !this.bossRageTriggered && this.bossHp <= this.bossMaxHp * 0.5) {
      this.bossRageTriggered = true;
      audioEngine.playBossRoar();
      this.camShakeTimer = 0.42;
      this.setBossHint('RAGE MODE! El Rey Calavera summons 2 Bone Guards & unleashes fury!', 3.8);
      for (let g = 0; g < 2; g++) {
        const slot = arena.minions.findIndex((m) => !m.alive);
        if (slot !== -1) {
          const gPos = new THREE.Vector3(g === 0 ? -12 : 12, 0, boss.root.position.z + 6);
          this.resetMinionRig(arena.minions[slot], slot, true, gPos);
          this.spawnDustBurst(gPos.x, 0.3, gPos.z, 0xef4444, 8);
        }
      }
    }

    // Check Pillar-Stunned Dizzy State (2x Crit Window!)
    if (this.bossStunTimer > 0) {
      setBossSpriteFrame(boss, boss.spriteDirRow, 3);
      this.bossStunTimer = Math.max(0, this.bossStunTimer - dt);
      arena.bossStunStars.visible = true;
      arena.bossStunStars.rotation.y += dt * 4.5;
      arena.chargeLaneMesh.visible = false;
      boss.leftLegPivot.rotation.x = -0.35;
      boss.rightLegPivot.rotation.x = -0.35;
      boss.upperPivot.rotation.x = 0.48;
      boss.upperPivot.position.y = 3.2;
      boss.headPivot.rotation.y = Math.sin(elapsed * 8) * 0.28;
      boss.jawPivot.rotation.x = 0.25;
      ringMat.opacity = 0;
      if (this.bossStunTimer <= 0) {
        arena.bossStunStars.visible = false;
        boss.upperPivot.rotation.x = 0;
        boss.headPivot.rotation.y = 0;
        this.bossAttackTimer = 0.9;
      }
      this.emitBossState();
      return;
    }
    arena.bossStunStars.visible = false;
    boss.upperPivot.rotation.x = THREE.MathUtils.damp(boss.upperPivot.rotation.x, 0, 8, dt);
    boss.headPivot.rotation.y = THREE.MathUtils.damp(boss.headPivot.rotation.y, 0, 8, dt);

    // Handle Active Bull-Horn Titan Charge!
    if (this.bossChargeTimer > 0) {
      this.bossChargeTimer -= dt;
      arena.chargeLaneMesh.visible = false;
      const spd = preAwakenOverpower ? 29 : this.bossRageTriggered ? 24 : 21;
      boss.root.position.x += this.bossChargeDirX * spd * dt;
      boss.root.position.z += this.bossChargeDirZ * spd * dt;
      boss.upperPivot.rotation.x = 0.42;
      const bw = Math.sin(elapsed * 18) * 0.72;
      boss.leftLegPivot.rotation.x = bw;
      boss.rightLegPivot.rotation.x = -bw;

      // Did Charge slam into any of the 6 Obsidian Pillars?! -> STUNNED 2X CRIT!
      for (let i = 0; i < arena.pillarCoords.length; i++) {
        const p = arena.pillarCoords[i];
        const dp = Math.hypot(boss.root.position.x - p.x, boss.root.position.z - p.z);
        if (dp < 5.4) {
          this.bossChargeTimer = 0;
          this.bossStunTimer = preAwakenOverpower ? 1.5 : 2.8;
          this.bossAttackTimer = preAwakenOverpower ? 0.65 : 1.8;
          this.camShakeTimer = 0.55;
          audioEngine.playGuardBreak();
          this.spawnDustBurst(p.x, 2.2, p.z, 0xfef08a, 14);
          this.lastHitText = preAwakenOverpower ? 'PILLAR CRACK! ARMOR HOLDS!' : 'PILLAR CRASH! STUNNED 2X CRIT!';
          this.lastHitTimer = 2.2;
          this.setBossHint(
            preAwakenOverpower
              ? 'Even Pillar Crash barely dents El Rey before Awakening!'
              : 'Boss crashed into Obsidian Pillar! Strike now for 2X CRITICAL DAMAGE!',
            3.2
          );
          this.emitBossState(true);
          return;
        }
      }

      // Check Charge hitting Don Cempa
      const hitDist = Math.hypot(
        this.playerPos.x - boss.root.position.x,
        this.playerPos.z - boss.root.position.z
      );
      if (!this.bossChargeDidHit && hitDist < (preAwakenOverpower ? 7.6 : 6.8) && this.playerInvulnTimer <= 0) {
        this.bossChargeDidHit = true;
        this.damagePlayer(preAwakenOverpower ? 46 : 26, boss.root.position.x, boss.root.position.z, 24);
        if (this.bossStage !== 'combat') return;
      }

      // Keep Boss inside caldera rim
      const br = Math.hypot(boss.root.position.x, boss.root.position.z);
      if (br > 42 || this.bossChargeTimer <= 0) {
        if (br > 42) {
          boss.root.position.x = (boss.root.position.x / br) * 42;
          boss.root.position.z = (boss.root.position.z / br) * 42;
        }
        this.bossChargeTimer = 0;
        this.bossAttackTimer = preAwakenOverpower ? 0.55 : this.bossRageTriggered ? 0.95 : 1.35;
      }
      this.emitBossState();
      return;
    }

    // Active Giant Skeleton Boss Chase & Pattern Cycle
    const bdx = this.playerPos.x - boss.root.position.x;
    const bdz = this.playerPos.z - boss.root.position.z;
    const bdist = Math.hypot(bdx, bdz) || 0.001;
    const bossYaw = Math.atan2(bdx, bdz);
    let bDiff = bossYaw - boss.root.rotation.y;
    while (bDiff > Math.PI) bDiff -= Math.PI * 2;
    while (bDiff < -Math.PI) bDiff += Math.PI * 2;
    if (this.bossWindupTimer <= 0 || this.bossAttackPattern !== 'charge') {
      boss.root.rotation.y += bDiff * Math.min(1, (preAwakenOverpower ? 8.5 : 5.2) * dt);
    }

    if (bdist > (preAwakenOverpower ? 6.8 : 9.5) && this.bossWindupTimer <= 0) {
      const bossSpeed = preAwakenOverpower ? 9.8 : this.bossRageTriggered ? 7.2 : 6.2;
      boss.root.position.x += (bdx / bdist) * bossSpeed * dt;
      boss.root.position.z += (bdz / bdist) * bossSpeed * dt;
      const stepBossT = Math.floor(elapsed * 12) / 12;
      const bw = Math.sin(stepBossT * (preAwakenOverpower ? 8.8 : 5.6)) * 0.56;
      boss.leftLegPivot.rotation.x = bw;
      boss.rightLegPivot.rotation.x = -bw;
    } else {
      boss.leftLegPivot.rotation.x = THREE.MathUtils.damp(boss.leftLegPivot.rotation.x, 0, 8, dt);
      boss.rightLegPivot.rotation.x = THREE.MathUtils.damp(boss.rightLegPivot.rotation.x, 0, 8, dt);
    }

    if (preAwakenOverpower && bdist < 8.8 && this.bossWindupTimer <= 0 && this.bossAttackTimer > 0.2) {
      this.bossAttackTimer = 0.2;
    }

    this.bossAttackTimer -= dt;
    if (this.bossAttackTimer <= 0 && this.bossWindupTimer <= 0) {
      const seq: Array<'wave' | 'charge' | 'meteors'> = ['wave', 'charge', 'meteors'];
      this.bossAttackPattern = seq[this.bossPatternIndex % seq.length];
      this.bossPatternIndex += 1;

      if (this.bossAttackPattern === 'charge') {
        this.bossWindupTimer = preAwakenOverpower ? 0.56 : 0.9;
        this.bossChargeDirX = bdx / bdist;
        this.bossChargeDirZ = bdz / bdist;
        boss.root.rotation.y = Math.atan2(this.bossChargeDirX, this.bossChargeDirZ);
        arena.chargeLaneMesh.visible = true;
        arena.chargeLaneMesh.position.set(
          boss.root.position.x + this.bossChargeDirX * 22,
          0.1,
          boss.root.position.z + this.bossChargeDirZ * 22
        );
        arena.chargeLaneMesh.rotation.z = -boss.root.rotation.y;
        this.setBossHint(
          preAwakenOverpower
            ? 'OVERWHELMING CHARGE! El Rey Calavera hunts you down!'
            : 'TITAN CHARGE! Lure El Rey Calavera into an Obsidian Pillar!',
          2.2
        );
      } else if (this.bossAttackPattern === 'meteors') {
        this.bossWindupTimer = preAwakenOverpower ? 0.45 : 0.72;
        this.setBossHint(
          preAwakenOverpower
            ? 'INFERNAL METEOR BARRAGE! Brace for impact!'
            : 'METEOR VOLLEY! Dash or Parry [F] a Skull Meteor back!',
          2.2
        );
      } else {
        this.bossWindupTimer = preAwakenOverpower ? 0.42 : 0.65;
      }
      audioEngine.playBossRoar();
    }

    if (this.bossWindupTimer > 0) {
      this.bossWindupTimer -= dt;
      if (this.bossAttackPattern === 'charge') {
        boss.upperPivot.rotation.x = 0.32;
        boss.rightArmPivot.rotation.x = -0.9;
        boss.leftArmPivot.rotation.x = -0.9;
        (arena.chargeLaneMesh.material as THREE.MeshBasicMaterial).opacity =
          0.32 + Math.sin(elapsed * 26) * 0.18;
      } else if (this.bossAttackPattern === 'meteors') {
        boss.rightArmPivot.rotation.x = -2.4;
        boss.leftArmPivot.rotation.x = -2.4;
      } else {
        boss.rightArmPivot.rotation.x = -2.2;
      }
      boss.jawPivot.rotation.x = 0.42;
      boss.leftBrow.position.y = 0.44;
      boss.rightBrow.position.y = 0.44;
      boss.leftBrow.rotation.z = -0.34;
      boss.rightBrow.rotation.z = 0.34;
      boss.leftEyeGroup.scale.setScalar(1.18);
      boss.rightEyeGroup.scale.setScalar(1.18);
      ringMat.opacity = 0.65 + Math.sin(elapsed * 22) * 0.25;

      if (this.bossWindupTimer <= 0) {
        boss.rightArmPivot.rotation.x = 0.55;
        boss.leftArmPivot.rotation.x = 0;
        boss.jawPivot.rotation.x = 0.05;
        ringMat.opacity = 0;

        if (this.bossAttackPattern === 'charge') {
          arena.chargeLaneMesh.visible = false;
          this.bossChargeTimer = preAwakenOverpower ? 1.35 : 1.25;
          this.bossChargeDidHit = false;
        } else if (this.bossAttackPattern === 'meteors') {
          this.bossAttackTimer = preAwakenOverpower ? 0.68 : this.bossRageTriggered ? 1.45 : 1.95;
          const mMin = preAwakenOverpower ? -2 : -1;
          const mMax = preAwakenOverpower ? 2 : 1;
          const spread = preAwakenOverpower ? 0.22 : 0.26;
          const flightTime = preAwakenOverpower ? 0.88 : 1.15;
          for (let m = mMin; m <= mMax; m++) {
            const angle = Math.atan2(this.playerPos.x - boss.root.position.x, this.playerPos.z - boss.root.position.z) + m * spread;
            const targetDist = Math.min(34, Math.max(8, bdist + m * 1.8));
            const tx = boss.root.position.x + Math.sin(angle) * targetDist;
            const tz = boss.root.position.z + Math.cos(angle) * targetDist;
            const startY = 10.5;
            const vx = (tx - boss.root.position.x) / flightTime;
            const vz = (tz - boss.root.position.z) / flightTime;
            const vy = (-startY + 0.5 * 14.5 * flightTime * flightTime) / flightTime;
            this.spawnProjectile('meteor', boss.root.position.x, startY, boss.root.position.z, vx, vy, vz, tx, tz);
          }
        } else {
          this.bossAttackTimer = preAwakenOverpower ? 0.55 : this.bossRageTriggered ? 1.25 : 1.65;
          this.camShakeTimer = 0.45;
          this.bossWaveActive = true;
          this.bossWaveRadius = 4.0;
          this.bossWaveHitPlayer = false;
          audioEngine.playBossWave();
          arena.bossWaveRing.visible = true;
          arena.bossWaveRing.position.set(boss.root.position.x, 0.14, boss.root.position.z);
          arena.bossWaveRing.scale.setScalar(4.0);
          (arena.bossWaveRing.material as THREE.MeshBasicMaterial).opacity = 0.92;

          if (
            bdist < (preAwakenOverpower ? 13.5 : 11.8) &&
            this.playerPos.y < (preAwakenOverpower ? 1.95 : 1.65) &&
            this.playerInvulnTimer <= 0
          ) {
            this.damagePlayer(preAwakenOverpower ? 44 : 22, boss.root.position.x, boss.root.position.z, 23);
            if (this.bossStage !== 'combat') return;
          }
        }
      }
    } else {
      boss.rightArmPivot.rotation.x = THREE.MathUtils.damp(
        boss.rightArmPivot.rotation.x,
        Math.sin(elapsed * 2) * 0.14,
        6,
        dt
      );
      boss.jawPivot.rotation.x = THREE.MathUtils.damp(boss.jawPivot.rotation.x, 0.04, 6, dt);
      boss.leftBrow.position.y = THREE.MathUtils.damp(boss.leftBrow.position.y, 0.48, 8, dt);
      boss.rightBrow.position.y = THREE.MathUtils.damp(boss.rightBrow.position.y, 0.48, 8, dt);
      boss.leftBrow.rotation.z = THREE.MathUtils.damp(boss.leftBrow.rotation.z, -0.22, 8, dt);
      boss.rightBrow.rotation.z = THREE.MathUtils.damp(boss.rightBrow.rotation.z, 0.22, 8, dt);
      boss.leftEyeGroup.scale.setScalar(1.0);
      boss.rightEyeGroup.scale.setScalar(1.0);
      const eyeLookY = THREE.MathUtils.clamp(bDiff * 0.4, -0.28, 0.28);
      boss.leftEyeGroup.rotation.y = eyeLookY;
      boss.rightEyeGroup.rotation.y = eyeLookY;
      ringMat.opacity = 0;
    }

    if (this.bossWaveActive) {
      this.bossWaveRadius += (preAwakenOverpower ? 28.0 : this.bossRageTriggered ? 24.0 : 21.0) * dt;
      arena.bossWaveRing.scale.setScalar(this.bossWaveRadius);
      const waveOpacity = Math.max(0, 0.88 * (1 - this.bossWaveRadius / 38));
      (arena.bossWaveRing.material as THREE.MeshBasicMaterial).opacity = waveOpacity;

      const distToWaveCenter = Math.hypot(
        this.playerPos.x - arena.bossWaveRing.position.x,
        this.playerPos.z - arena.bossWaveRing.position.z
      );
      if (
        !this.bossWaveHitPlayer &&
        Math.abs(distToWaveCenter - this.bossWaveRadius) < (preAwakenOverpower ? 2.5 : 2.0) &&
        this.playerPos.y < (preAwakenOverpower ? 1.75 : 1.35) &&
        this.playerInvulnTimer <= 0
      ) {
        this.bossWaveHitPlayer = true;
        this.damagePlayer(preAwakenOverpower ? 38 : 18, arena.bossWaveRing.position.x, arena.bossWaveRing.position.z, 17);
        if (this.bossStage !== 'combat') return;
      }

      if (this.bossWaveRadius >= 38) {
        this.bossWaveActive = false;
        arena.bossWaveRing.visible = false;
      }
    }

    const stepBossT = Math.floor(elapsed * 12) / 12;
    if (this.bossHurtFlash > 0) {
      boss.upperPivot.position.y = 4.0 + Math.sin(stepBossT * 40) * 0.18;
    } else {
      boss.upperPivot.position.y = 4.0 + Math.sin(stepBossT * 2.5) * 0.08;
    }

    // Select El Rey Calavera 2.5D Pixel Sprite Frame based on active state
    let bossFrameCol = 0;
    if (this.bossWindupTimer > 0) {
      bossFrameCol = 2;
    } else if (this.bossChargeTimer > 0) {
      bossFrameCol = Math.floor(elapsed * 12) % 2 === 0 ? 1 : 2;
    } else if (bdist > (preAwakenOverpower ? 6.8 : 9.5)) {
      bossFrameCol = Math.floor(elapsed * 7) % 2 === 0 ? 1 : 0;
    }
    setBossSpriteFrame(boss, boss.spriteDirRow, bossFrameCol);

    this.emitBossState();
  }

  private damagePlayer(amount: number, srcX: number, srcZ: number, knockStrength = 12) {
    if (this.bossStage !== 'combat') return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.playerInvulnTimer = 0.52;
    this.playerHurtFlash = 1.0;
    this.camShakeTimer = 0.28;

    const kx = this.playerPos.x - srcX;
    const kz = this.playerPos.z - srcZ;
    const kl = Math.hypot(kx, kz) || 1;
    this.playerKnockVelX = (kx / kl) * knockStrength;
    this.playerKnockVelZ = (kz / kl) * knockStrength;
    if (this.isGrounded) {
      this.playerVel.y = 4.5;
      this.isGrounded = false;
    }

    audioEngine.playPlayerHurt();
    if (this.playerHp <= 0) {
      if (!this.hasRefusedThisFight) {
        this.calamitySlamDone = true;
        this.playerHp = 65;
        this.triggerBossGrabAndCrush();
        return;
      }
      this.bossStage = 'defeat';
      this.clearInputs();
      if (document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore
        }
      }
      this.emitBossState(true);
    } else {
      this.emitBossState(true);
    }
  }

  private updateWorldAndNpcs(dt: number, elapsed: number) {
    if (this.bossStage !== 'idle') {
      if (this.petRig) {
        updateCompanionPetRig(this.petRig, this.playerPos, this.playerYaw, dt, elapsed);
      }
      this.updateBossArena(dt, elapsed);
      return;
    }

    if (this.tutorialPlaying && this.phase === 'playing') {
      this.tutorialElapsed += dt;
      if (this.tutorialElapsed >= this.tutorialDuration) {
        this.stopTutorial();
      } else {
        const pav = this.stagePavilionTransform.get('french');
        const gateStandX = mathXToWorldX(0) - 0.1; // -36.4
        const gateStandZ = BRIDGE_CENTER_Z - 2.4; // 37.6
        const omarGateX = mathXToWorldX(0) - 3.8; // -40.1
        const omarGateZ = BRIDGE_CENTER_Z - 4.2; // 35.8

        if (this.tutorialElapsed < 21.6) {
          // Don Cempa watches Omar at Gate (0,0) and along the Sky-Bridge
          this.playerPos.set(gateStandX, 0, gateStandZ);
          this.playerRig.root.position.copy(this.playerPos);
          this.playerYaw = Math.atan2(omarGateX - gateStandX, omarGateZ - gateStandZ);
          this.playerRig.root.rotation.y = this.playerYaw;
          animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        } else if (this.tutorialElapsed < 28.0) {
          // thank_omar: Don Cempa faces Omar and talks to thank him
          this.playerPos.set(gateStandX, 0, gateStandZ);
          this.playerRig.root.position.copy(this.playerPos);
          this.playerYaw = Math.atan2(omarGateX - gateStandX, omarGateZ - gateStandZ);
          this.playerRig.root.rotation.y = this.playerYaw;
          animateCharacterRig(this.playerRig, dt, 0, true, true, elapsed);
        } else if (this.tutorialElapsed < 34.5) {
          // wandering: Don Cempa turns and wanders across the moonlit plaza toward Café Français
          const tW = THREE.MathUtils.clamp((this.tutorialElapsed - 28.0) / 6.5, 0, 1);
          const s = tW * tW * (3 - 2 * tW);
          // Smooth quadratic curve clearing the center altar (0,0) cleanly through (-7, 14) -> (20.5, -11.5)
          const inv = 1 - s;
          const wx = inv * inv * gateStandX + 2 * inv * s * -7.0 + s * s * 20.5;
          const wz = inv * inv * gateStandZ + 2 * inv * s * 14.0 + s * s * -11.5;
          const dx = wx - this.playerPos.x;
          const dz = wz - this.playerPos.z;
          this.playerPos.set(wx, 0, wz);
          this.playerRig.root.position.copy(this.playerPos);
          if (Math.hypot(dx, dz) > 0.001) {
            this.playerYaw = Math.atan2(dx, dz);
            this.playerRig.root.rotation.y = this.playerYaw;
          }
          animateCharacterRig(this.playerRig, dt, 0.56, true, false, elapsed);
        } else if (this.tutorialElapsed < 45.5 && pav) {
          // french_booth: Don Cempa seamlessly arrives at Café Français and stumbles upon 3 talking characters
          const tBooth = this.tutorialElapsed - 34.5;
          const walkFrac = THREE.MathUtils.clamp(tBooth / 3.2, 0, 1);
          const smoothWalk = walkFrac * walkFrac * (3 - 2 * walkFrac);
          _vec3B
            .set(1.3, 0, 6.2)
            .applyAxisAngle(_upAxis, pav.rotY)
            .add(_vec3A.set(pav.bx, 0, pav.bz));
          const wx = THREE.MathUtils.lerp(20.5, _vec3B.x, smoothWalk);
          const wz = THREE.MathUtils.lerp(-11.5, _vec3B.z, smoothWalk);
          this.playerPos.set(wx, 0, wz);
          this.playerRig.root.position.copy(this.playerPos);

          const stageLook = _vec3B
            .set(0, 0, 0.35)
            .applyAxisAngle(_upAxis, pav.rotY)
            .add(_vec3A.set(pav.bx, 0, pav.bz));
          this.playerYaw = Math.atan2(
            stageLook.x - this.playerPos.x,
            stageLook.z - this.playerPos.z
          );
          this.playerRig.root.rotation.y = this.playerYaw;
          const isWalkingUp = walkFrac < 0.96;
          animateCharacterRig(
            this.playerRig,
            dt,
            isWalkingUp ? 0.52 : 0,
            true,
            !isWalkingUp,
            elapsed
          );
        } else {
          // handoff: Back at plaza courtyard ready for player exploration
          this.playerPos.set(0, 0, 14);
          this.playerYaw = Math.PI;
          this.playerRig.root.position.copy(this.playerPos);
          this.playerRig.root.rotation.y = this.playerYaw;
          animateCharacterRig(this.playerRig, dt, 0, true, false, elapsed);
        }
      }
    }

    if (this.petRig) {
      updateCompanionPetRig(this.petRig, this.playerPos, this.playerYaw, dt, elapsed);
    }

    const showFloatingLabels = !this.tutorialPlaying && !this.activeDialogueNpcId;
    this.world.roomLabels.forEach((rl) => {
      if (rl.room !== this.currentRoom) {
        rl.sprite.visible = false;
        return;
      }
      if (rl.sideQuestId) {
        rl.sprite.visible = showFloatingLabels && this.isSideQuestUnlocked(rl.sideQuestId);
      } else {
        rl.sprite.visible = showFloatingLabels;
      }
    });

    if (this.currentRoom === 'social_studies') {
      const geoExhibit = this.world.exhibitGroups.get('social_studies');
      if (geoExhibit && geoExhibit.children[2]) {
        geoExhibit.children[2].rotation.y += dt * 0.55;
      }
    }
    this.world.updateAnimations(dt, elapsed, this.currentRoom);

    // NPC proximity (only in active room!)
    let closestNpc: SubjectId | null = null;
    let closestDist = 4.6;

    NPC_PROFILES.forEach((npc) => {
      if (npc.id !== this.currentRoom) return;

      const dx = this.playerPos.x - npc.position.x;
      const dz = this.playerPos.z - npc.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < closestDist) {
        closestDist = dist;
        closestNpc = npc.id;
      }

      const isTalking = this.activeDialogueNpcId === npc.id;
      const actors = this.stageActors.get(npc.id);

      if (actors && actors.length > 0) {
        const speakerActor = actors.find((a) => a.id === this.activeSpeakerId) ?? null;

        actors.forEach((actor, idx) => {
          const isActorSpeaking =
            isTalking &&
            (this.activeSpeakerId === actor.id ||
              (this.activeSpeakerId === 'both' &&
                (npc.id === 'chemistry'
                  ? actor.id === 'chem_adam' || actor.id === 'chem_ali'
                  : actor.id === 'karma' || actor.id === 'anas')));

          let targetYaw = actor.baseYaw;
          if (isTalking && speakerActor && speakerActor.id !== actor.id) {
            targetYaw = Math.atan2(
              speakerActor.pos.x - actor.pos.x,
              speakerActor.pos.z - actor.pos.z
            );
          }

          let diff = targetYaw - actor.rig.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          actor.rig.root.rotation.y += diff * Math.min(1, 6 * dt);

          applyRandomizedNpcIdle(
            actor.rig,
            dt,
            elapsed + idx * 1.35,
            isActorSpeaking
          );
        });
        return;
      }

      const rig = this.npcRigs.get(npc.id);
      if (!rig) return;

      rig.root.position.set(npc.position.x, 0, npc.position.z);

      if (dist < 7.5 || isTalking) {
        const lookYaw = Math.atan2(dx, dz);
        let diff = lookYaw - rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rig.root.rotation.y += diff * Math.min(1, 6 * dt);
      } else {
        let diff = npc.facingYaw - rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rig.root.rotation.y += diff * Math.min(1, 4 * dt);
      }

      applyRandomizedNpcIdle(
        rig,
        dt,
        elapsed + npc.chirpBaseHz * 0.01,
        isTalking
      );
    });
    this.nearbyNpcId = this.tutorialPlaying ? null : closestNpc;

    // Unlocked Outdoor Side Quest proximity
    let closestSideQuest: SideQuestId | null = null;
    if (this.currentRoom === 'outside') {
      let closestSqDist = 6.2;
      this.world.sideQuestShrines.forEach((sq, id) => {
        if (!sq.unlocked) return;
        const sd = Math.hypot(this.playerPos.x - sq.def.x, this.playerPos.z - sq.def.z);
        if (sd < closestSqDist) {
          closestSqDist = sd;
          closestSideQuest = id;
        }
      });
    }
    this.nearbySideQuestId = this.tutorialPlaying ? null : closestSideQuest;

    // Door Portal proximity (only in active room!)
    let closestDoor: DoorPortal | null = null;
    let closestDoorDist = 4.2;
    for (let i = 0; i < DOOR_PORTALS.length; i++) {
      const dp = DOOR_PORTALS[i];
      if (dp.fromRoom !== this.currentRoom) continue;
      const d = Math.hypot(this.playerPos.x - dp.x, this.playerPos.z - dp.z);
      if (d < closestDoorDist && this.playerPos.y < 1.6) {
        closestDoorDist = d;
        closestDoor = dp;
      }
    }
    this.nearbyDoor = this.tutorialPlaying ? null : closestDoor;

    this.nearMainAltar =
      !this.tutorialPlaying &&
      this.currentRoom === 'outside' &&
      Math.hypot(this.playerPos.x, this.playerPos.z) < 7.6;

    // Playable 3D Quest Nodes (only in active room!)
    let closestQuestNode: QuestNodeDef | null = null;
    let closestQuestDist = 3.8;

    this.world.questObjects.forEach((obj) => {
      if (obj.def.subjectId !== this.currentRoom) return;
      if (obj.completed) {
        if (obj.def.kind === 'storyPillar' || obj.def.kind === 'chemStation') {
          obj.coreMesh.rotation.y += dt * 0.8;
        }
        return;
      }

      if (obj.def.kind === 'mathGate') {
        obj.coreMesh.rotation.x += dt * 0.9;
      } else {
        obj.coreMesh.rotation.y += dt * 1.15;
      }

      const d = Math.hypot(this.playerPos.x - obj.def.x, this.playerPos.z - obj.def.z);
      const dy = Math.abs(this.playerPos.y + 1.0 - obj.def.y);

      if (
        this.phase === 'playing' &&
        !this.tutorialPlaying &&
        obj.def.kind === 'mathGate' &&
        d < 2.25 &&
        dy < 2.6
      ) {
        this.completeQuestNode(obj.def.id);
      } else if (
        this.phase === 'playing' &&
        !this.tutorialPlaying &&
        (obj.def.kind === 'storyPillar' || obj.def.kind === 'chemStation') &&
        d < closestQuestDist
      ) {
        closestQuestDist = d;
        closestQuestNode = obj.def;
      }
    });
    this.nearbyQuestNode = this.tutorialPlaying ? null : closestQuestNode;

    // Collectibles (hide marigolds outside the active room!)
    let pickedAny = false;
    let totalCollected = 0;
    this.world.marigolds.forEach((m, i) => {
      if (m.collected) {
        totalCollected++;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.world.marigoldInstanced.setMatrixAt(i, _dummy.matrix);
        return;
      }

      if (m.room !== this.currentRoom) {
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.world.marigoldInstanced.setMatrixAt(i, _dummy.matrix);
        return;
      }

      const d = m.position.distanceTo(
        _vec3A.set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z)
      );
      if (d < 1.8 && this.phase === 'playing' && !this.tutorialPlaying) {
        m.collected = true;
        pickedAny = true;
        totalCollected++;
        audioEngine.playMarigoldPickup(totalCollected);
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.world.marigoldInstanced.setMatrixAt(i, _dummy.matrix);
      } else {
        _dummy.position.set(
          m.position.x,
          m.position.y + Math.sin(elapsed * 2.6 + i) * 0.16,
          m.position.z
        );
        _dummy.rotation.set(0, elapsed * 1.8 + i * 0.4, 0);
        _dummy.scale.set(1, 0.72, 1);
        _dummy.updateMatrix();
        this.world.marigoldInstanced.setMatrixAt(i, _dummy.matrix);
      }
    });
    this.world.marigoldInstanced.instanceMatrix.needsUpdate = true;
    if (pickedAny) {
      this.callbacks.onMarigoldPickup(totalCollected, this.world.marigolds.length);
    }

    this.world.papelBanners.forEach((b, i) => {
      b.rotation.x = Math.sin(elapsed * 2.2 + i * 0.7) * 0.14;
    });

    if (this.world.altarFlameGroup.visible) {
      const flicker = 1 + Math.sin(elapsed * 11) * 0.12 + Math.cos(elapsed * 17) * 0.08;
      this.world.altarFlameGroup.scale.set(1, flicker, 1);
      this.world.altarLight.intensity = 4.6 + Math.sin(elapsed * 9) * 0.8;
    }

    this.world.fireflies.rotation.y += dt * 0.035;
    this.world.fireflies.position.y = Math.sin(elapsed * 0.9) * 0.35;
  }

  private updateCamera(dt: number, elapsed: number) {
    if (this.bossStage === 'pre_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const ct = this.bossCutsceneTime;
      const shakeX = this.camShakeTimer > 0 ? Math.sin(elapsed * 45) * 0.3 : 0;
      const shakeY = this.camShakeTimer > 0 ? Math.cos(elapsed * 50) * 0.25 : 0;
      if (ct < T.PRE_TREMORS_END) {
        _camDesired.set(14.0 + shakeX, 4.8 + shakeY, 1.5);
        _camTarget.set(0, 3.6, -24.0);
      } else if (ct < T.PRE_ROOF_CRASH_END) {
        const crashDur = T.PRE_ROOF_CRASH_END - T.PRE_TREMORS_END;
        const f = THREE.MathUtils.clamp((ct - T.PRE_TREMORS_END) / (crashDur * 0.85), 0, 1);
        _camDesired.set(14.5 + shakeX, 8.2 + shakeY, -9.5);
        _camTarget.set(0, THREE.MathUtils.lerp(28, 12.5, f), -34.5);
      } else if (ct < T.PRE_LEAP_STOMP_END) {
        _camDesired.set(16.5 + shakeX, 9.2 + shakeY, -5.5);
        _camTarget.set(0, 4.5, -23.5);
      } else {
        _camDesired.set(20.0 + shakeX, 13.8 + shakeY, 4.5);
        _camTarget.set(0, 1.5, -20.0);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 5.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 5.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 5.2, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'submerging') {
      const p = THREE.MathUtils.clamp(this.bossCutsceneTime / BOSS_CUTSCENE_TIMINGS.SUBMERGE_DURATION, 0, 1);
      const shakeX = Math.sin(elapsed * 40) * 0.24;
      const shakeY = Math.cos(elapsed * 46) * 0.2;
      _camDesired.set(
        THREE.MathUtils.lerp(16, 14, p) + shakeX,
        THREE.MathUtils.lerp(11, 13, p) + shakeY,
        THREE.MathUtils.lerp(24, 34, p)
      );
      _camTarget.set(0, 3.0, THREE.MathUtils.lerp(4, -6, p));
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 4.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 4.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 4.8, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'intro_dialogue') {
      _camDesired.set(16.0, 14.5, 22.0);
      _camTarget.set(0, 10.5, -24.0);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 3.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 3.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 3.8, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'boss_grab_crush') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const ct = this.bossCutsceneTime;
      const shakeX = this.camShakeTimer > 0 ? Math.sin(elapsed * 48) * 0.26 : 0;
      const shakeY = this.camShakeTimer > 0 ? Math.cos(elapsed * 54) * 0.2 : 0;
      const boss = this.bossArena.giantBoss;
      boss.root.updateMatrixWorld(true);
      boss.grabGripCenter.getWorldPosition(_grabHandW);

      if (ct < T.CRUSH_LUNGE_END) {
        _camDesired.set(_grabHandW.x + 11.2 + shakeX, Math.max(3.6, _grabHandW.y + 1.8) + shakeY, _grabHandW.z + 9.2);
        _camTarget.set(_grabHandW.x * 0.5, _grabHandW.y - 0.4, _grabHandW.z);
      } else if (ct < T.CRUSH_SQUEEZE_END) {
        _camDesired.set(_grabHandW.x - 6.8 + shakeX, _grabHandW.y + 0.6 + shakeY, _grabHandW.z + 9.8);
        _camTarget.set(_grabHandW.x, _grabHandW.y - 0.35, _grabHandW.z);
      } else {
        _camDesired.set(_grabHandW.x + 5.8 + shakeX, _grabHandW.y - 0.4 + shakeY, _grabHandW.z + 7.2);
        _camTarget.set(_grabHandW.x, _grabHandW.y - 0.45, _grabHandW.z);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 7.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 7.5, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'refused_ascension') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const ct = this.bossCutsceneTime;
      const boss = this.bossArena.giantBoss;
      boss.root.updateMatrixWorld(true);
      boss.grabGripCenter.getWorldPosition(_grabHandW);

      if (ct < T.REFUSAL_HAND_LIGHT_END) {
        const lightDur = T.REFUSAL_HAND_LIGHT_END - T.REFUSAL_BLACK_PAUSE_END;
        const pLight = THREE.MathUtils.clamp((ct - T.REFUSAL_BLACK_PAUSE_END) / lightDur, 0, 1);
        const ang = -0.65 + pLight * 0.85;
        _camDesired.set(
          _grabHandW.x + Math.sin(ang) * 7.8,
          _grabHandW.y + 0.4 - pLight * 0.8,
          _grabHandW.z + Math.cos(ang) * 7.8
        );
        _camTarget.set(_grabHandW.x, _grabHandW.y - 0.35, _grabHandW.z);
      } else {
        const jumpDur = T.REFUSAL_HAND_JUMP_END - T.REFUSAL_HAND_LIGHT_END;
        const t = THREE.MathUtils.clamp((ct - T.REFUSAL_HAND_LIGHT_END) / jumpDur, 0, 1);
        const ang = 0.25 + t * Math.PI * 0.95;
        _camDesired.set(
          this.playerPos.x + Math.sin(ang) * (8.2 + t * 4.5),
          Math.max(1.8, this.playerPos.y - 1.6),
          this.playerPos.z + Math.cos(ang) * (8.2 + t * 4.5)
        );
        _camTarget.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 7.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 7.0, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'ignition_stomp_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const ct = this.bossCutsceneTime;
      if (ct < T.STOMP_LANDING_END) {
        _camDesired.set(4.8, 2.4, 20.5);
        _camTarget.set(0, 1.6, 14.0);
      } else if (ct < T.STOMP_LEAP_END + 0.2) {
        const shakeX = this.camShakeTimer > 0 ? Math.sin(elapsed * 46) * 0.38 : 0;
        const shakeY = this.camShakeTimer > 0 ? Math.cos(elapsed * 52) * 0.32 : 0;
        _camDesired.set(16.0 + shakeX, 11.5 + shakeY, 12.0);
        _camTarget.set(0, 3.2, -10.5);
      } else {
        _camDesired.set(19.0, 14.5, 22.0);
        _camTarget.set(0, 2.0, -2.0);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 5.5, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'throw_climax') {
      _camDesired.set(4.6, 2.9, 17.5);
      _camTarget.set(0, 4.8, -11.0);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 5.5, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.bossStage === 'finisher_cutscene') {
      const T = BOSS_CUTSCENE_TIMINGS;
      const ct = this.bossCutsceneTime;
      if (ct < T.FINISHER_POSE2_END) {
        _camDesired.set(this.playerPos.x + 6.5, this.playerPos.y + 2.2, this.playerPos.z + 3.8);
        _camTarget.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z - 2.5);
      } else if (ct < T.FINISHER_POSE3_END) {
        _camDesired.set(-5.8, this.playerPos.y + 1.4, this.playerPos.z + 4.4);
        _camTarget.set(this.playerPos.x, this.playerPos.y + 1.6, this.playerPos.z - 1.5);
      } else if (ct < T.FINISHER_FLIGHT_END) {
        const sp = this.thrownSword.root.position;
        _camDesired.set(sp.x + 5.8, sp.y + 2.0, sp.z + 5.4);
        _camTarget.set(sp.x, sp.y, sp.z - 4.0);
      } else if (ct < T.FINISHER_THROW_END) {
        _camDesired.set(18.0, 14.0, 4.0);
        _camTarget.set(this.finisherHitPos.x, 11.0, this.finisherHitPos.z);
      } else if (ct < T.FINISHER_POST_BACKSTORY_PAUSE_END) {
        _camDesired.set(-1.5, this.playerPos.y + 2.3, 6.5);
        _camTarget.set(0, this.playerPos.y + 1.45, 0);
      } else if (ct < T.FINISHER_CRACK_END) {
        const crackDur = T.FINISHER_CRACK_END - T.FINISHER_POST_BACKSTORY_PAUSE_END;
        const crackT = (ct - T.FINISHER_POST_BACKSTORY_PAUSE_END) / crackDur;
        const ang = crackT * 1.05;
        const shakeX = Math.sin(elapsed * 42) * 0.26;
        const shakeY = Math.cos(elapsed * 48) * 0.2;
        _camDesired.set(
          Math.sin(ang) * (17 + crackT * 8) + shakeX,
          5.8 - crackT * 1.8 + shakeY,
          Math.cos(ang) * (17 + crackT * 8)
        );
        _camTarget.set(0, 3.2 + crackT * 3.5, -crackT * 10.0);
      } else {
        const ascentDur = T.FINISHER_ASCENT_END - T.FINISHER_CRACK_END;
        const t = (ct - T.FINISHER_CRACK_END) / ascentDur;
        const pY = this.playerPos.y;
        const ang = 0.65 + t * Math.PI * 1.05;
        _camDesired.set(
          Math.sin(ang) * (13 + t * 9),
          Math.max(2.2, pY - 5.2),
          Math.cos(ang) * (13 + t * 9)
        );
        _camTarget.set(0, pY + 3.2, 0);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 5.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 5.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 5.0, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.phase === 'title') {
      this.camera.position.set(0, 7, 25);
      this.camera.lookAt(0, 1.5, 10);
      return;
    }

    if (this.tutorialPlaying) {
      const omarRig = this.npcRigs.get('math');
      const pavFrench = this.stagePavilionTransform.get('french');
      if (this.tutorialElapsed < 5.2) {
        const p = this.tutorialElapsed / 5.2;
        _camDesired.set(
          THREE.MathUtils.lerp(-31, mathXToWorldX(0) - 5.5, p),
          THREE.MathUtils.lerp(9.5, 4.6, p),
          THREE.MathUtils.lerp(48, BRIDGE_CENTER_Z + 9.5, p)
        );
        _camTarget.set(
          THREE.MathUtils.lerp(-36, mathXToWorldX(0) - 1.5, p),
          THREE.MathUtils.lerp(2.2, 1.75, p),
          THREE.MathUtils.lerp(38, BRIDGE_CENTER_Z - 2.0, p)
        );
      } else if (this.tutorialElapsed < 21.6 && omarRig) {
        const op = omarRig.root.position;
        _camDesired.set(op.x + 2.0, op.y + 4.2, BRIDGE_CENTER_Z + 16.0);
        _camTarget.set(op.x + 1.4, op.y + 1.5, BRIDGE_CENTER_Z);
      } else if (this.tutorialElapsed < 28.0) {
        // thank_omar: Frame Don Cempa and Omar standing face-to-face near Gate (0,0)
        _camDesired.set(mathXToWorldX(0) + 1.8, 3.0, BRIDGE_CENTER_Z + 3.2);
        _camTarget.set(mathXToWorldX(0) - 2.0, 1.6, BRIDGE_CENTER_Z - 3.2);
      } else if (this.tutorialElapsed < 34.5) {
        // wandering: Follow Don Cempa from behind/side as he wanders off across the plaza
        const backX = -Math.sin(this.playerYaw) * 7.8;
        const backZ = -Math.cos(this.playerYaw) * 7.8;
        _camDesired.set(this.playerPos.x + backX, 4.2, this.playerPos.z + backZ);
        _camTarget.set(this.playerPos.x, 1.65, this.playerPos.z);
      } else if (this.tutorialElapsed < 45.5 && pavFrench) {
        // french_booth: Don Cempa arrives at Café Français & watches Remas, Karma, Anas
        const pBooth = THREE.MathUtils.clamp((this.tutorialElapsed - 34.5) / 11.0, 0, 1);
        const camLX = THREE.MathUtils.lerp(4.4, -2.5, pBooth);
        const camLY = THREE.MathUtils.lerp(3.6, 2.8, pBooth);
        const camLZ = THREE.MathUtils.lerp(10.8, 7.8, pBooth);
        _camDesired
          .set(camLX, camLY, camLZ)
          .applyAxisAngle(_upAxis, pavFrench.rotY)
          .add(_vec3A.set(pavFrench.bx, 0, pavFrench.bz));
        _camTarget
          .set(0.35, 1.55, 1.65)
          .applyAxisAngle(_upAxis, pavFrench.rotY)
          .add(_vec3A.set(pavFrench.bx, 0, pavFrench.bz));
      } else {
        const horizDist = Math.cos(this.camPitch) * this.camDist;
        const vertDist = Math.sin(this.camPitch) * this.camDist;
        _camDesired.set(
          this.playerPos.x + Math.sin(this.camYaw) * horizDist,
          Math.max(1.2, this.playerPos.y + 1.8 + vertDist),
          this.playerPos.z + Math.cos(this.camYaw) * horizDist
        );
        _camTarget.set(this.playerPos.x, this.playerPos.y + 1.75, this.playerPos.z);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 3.4, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 3.4, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 3.4, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.activeDialogueNpcId) {
      const npc = NPC_PROFILES.find((n) => n.id === this.activeDialogueNpcId);
      if (npc) {
        const pav = this.stagePavilionTransform.get(npc.id);
        const actors = this.stageActors.get(npc.id);
        if (pav && actors) {
          const activeActor = actors.find((a) => a.id === this.activeSpeakerId);
          const biasX = activeActor ? THREE.MathUtils.clamp(activeActor.localX, -1.5, 1.5) : 0;

          _camDesired
            .set(biasX * 0.35, 3.8, 8.4)
            .applyAxisAngle(_upAxis, pav.rotY)
            .add(_vec3A.set(pav.bx, 0, pav.bz));

          _camTarget
            .set(biasX * 0.25, 1.45, 0.2)
            .applyAxisAngle(_upAxis, pav.rotY)
            .add(_vec3A.set(pav.bx, 0, pav.bz));

          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 5.5, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 5.5, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 5.5, dt);
          this.camera.lookAt(_camTarget);
          return;
        }

        _vec3A.set(
          (this.playerPos.x + npc.position.x) * 0.5,
          1.75,
          (this.playerPos.z + npc.position.z) * 0.5
        );
        const dx = this.playerPos.x - npc.position.x;
        const dz = this.playerPos.z - npc.position.z;
        const perpX = -dz;
        const perpZ = dx;
        const len = Math.hypot(perpX, perpZ) || 1;
        _camDesired.set(_vec3A.x + (perpX / len) * 5.2, 2.8, _vec3A.z + (perpZ / len) * 5.2);
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 7, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 7, dt);
        this.camera.lookAt(_vec3A);
        return;
      }
    }

    if (this.autoTracing) {
      _camDesired.set(this.playerPos.x + 2.5, this.playerPos.y + 4.8, BRIDGE_CENTER_Z + 17.5);
      _camTarget.set(this.playerPos.x + 1.5, this.playerPos.y + 1.4, BRIDGE_CENTER_Z);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 8, dt);
      this.camera.lookAt(_camTarget);
      return;
    }

    const portraitScale = this.camera.aspect < 0.85 ? 1.14 : 1.0;
    const effDist = (this.shiftLock ? Math.min(this.camDist, 9.5) : this.camDist) * portraitScale;
    const horizDist = Math.cos(this.camPitch) * effDist;
    const vertDist = Math.sin(this.camPitch) * effDist;
    const shoulderOffset = this.shiftLock ? 1.65 : 0;
    const rightX = Math.cos(this.camYaw) * shoulderOffset;
    const rightZ = -Math.sin(this.camYaw) * shoulderOffset;
    if (this.bossStage === 'idle') {
      this.camShakeTimer = 0;
    } else if (this.camShakeTimer > 0) {
      this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    }
    const shakeActive = this.bossStage !== 'idle' && this.camShakeTimer > 0;
    const shakeX = shakeActive ? (Math.random() - 0.5) * 0.55 : 0;
    const shakeY = shakeActive ? (Math.random() - 0.5) * 0.55 : 0;

    // Allow pitching downward behind Don Cempa so player can smoothly look ALL the way up at the sky, school roof, or Boss!
    const lookUpLift = Math.max(0, -this.camPitch) * 9.5;
    const camX = this.playerPos.x + Math.sin(this.camYaw) * horizDist + rightX + shakeX;
    const camZ = this.playerPos.z + Math.cos(this.camYaw) * horizDist + rightZ;
    const minGroundY =
      this.bossStage === 'idle'
        ? Math.max(
            -6,
            (isWalkableWorldPoint(camX, camZ, 0, this.currentRoom)
              ? 0
              : terrainHeightAt(camX, camZ, this.currentRoom)) + 1.1
          )
        : this.bossStage === 'memory_realm'
        ? Math.max(-1.0, this.playerPos.y + 0.8)
        : 0.45;
    _camDesired.set(
      camX,
      Math.max(minGroundY, this.playerPos.y + 1.85 + vertDist + shakeY),
      camZ
    );

    _camTarget.set(
      this.playerPos.x + rightX * 0.85,
      this.playerPos.y + 1.8 + lookUpLift,
      this.playerPos.z + rightZ * 0.85
    );

    // Keep camera outside solid exterior building boxes in 'outside' room so outdoor walls never clip the view
    if (this.currentRoom === 'outside' && this.bossStage === 'idle') {
      const hitsBuilding = (px: number, py: number, pz: number) => {
        if (py > 12.2) return false;
        for (let i = 0; i < this.world.colliders.length; i++) {
          const c = this.world.colliders[i];
          if (c.room !== 'outside') continue;
          if (c.maxX - c.minX < 4 && c.maxZ - c.minZ < 4) continue;
          if (px > c.minX - 0.5 && px < c.maxX + 0.5 && pz > c.minZ - 0.5 && pz < c.maxZ + 0.5) {
            return true;
          }
        }
        return false;
      };
      if (hitsBuilding(_camDesired.x, _camDesired.y, _camDesired.z)) {
        for (let s = 0.85; s >= 0.25; s -= 0.12) {
          const tx = THREE.MathUtils.lerp(_camTarget.x, _camDesired.x, s);
          const ty = THREE.MathUtils.lerp(_camTarget.y, _camDesired.y, s);
          const tz = THREE.MathUtils.lerp(_camTarget.z, _camDesired.z, s);
          if (!hitsBuilding(tx, ty, tz)) {
            _camDesired.set(tx, Math.max(minGroundY, ty), tz);
            break;
          }
        }
      }
    }

    const camSharp = this.shiftLock ? 15 : 9.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, camSharp, dt);
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      _camDesired.y,
      Math.min(camSharp, 7.2),
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, camSharp, dt);
    this.camera.lookAt(_camTarget);
    this.world.skyDome.position.copy(this.camera.position);
    if (this.bossStage === 'idle' || this.bossStage === 'memory_realm') {
      this.keyLight.position.set(this.playerPos.x - 28, 42, this.playerPos.z - 22);
      this.keyLight.target.position.copy(this.playerPos);
      this.keyLight.target.updateMatrixWorld();
    }
  }

  private emitTelemetry(dt: number) {
    this.telemetryTimer += dt;
    if (this.telemetryTimer < 0.15) return;
    this.telemetryTimer = 0;

    const bridgeH =
      this.currentRoom === 'math'
        ? sampleBridgeWalkHeight(this.playerPos.x, this.playerPos.z)
        : null;
    const onMathBridge = bridgeH !== null && Math.abs(this.playerPos.y - bridgeH) < 0.9;
    let mathX: number | null = null;
    let mathY: number | null = null;
    let activeSegment = null;

    let tutorialPhase: TelemetrySnapshot['tutorialPhase'] = null;
    let tutorialMathX: number | null = null;
    if (this.tutorialPlaying) {
      if (this.tutorialElapsed < 5.2) {
        tutorialPhase = 'plaza';
        tutorialMathX = 0;
        activeSegment = getMathSegmentAt(0);
      } else if (this.tutorialElapsed < 21.6) {
        tutorialPhase = 'omar_math';
        tutorialMathX = THREE.MathUtils.clamp(((this.tutorialElapsed - 5.2) / 16.4) * 44, 0, 44);
        activeSegment = getMathSegmentAt(tutorialMathX);
      } else if (this.tutorialElapsed < 28.0) {
        tutorialPhase = 'thank_omar';
        tutorialMathX = null;
        activeSegment = null;
      } else if (this.tutorialElapsed < 34.5) {
        tutorialPhase = 'wandering';
        tutorialMathX = null;
        activeSegment = null;
      } else if (this.tutorialElapsed < 45.5) {
        tutorialPhase = 'french_booth';
        tutorialMathX = null;
        activeSegment = null;
      } else {
        tutorialPhase = 'handoff';
        tutorialMathX = null;
        activeSegment = null;
      }
    } else if (onMathBridge) {
      const mx = THREE.MathUtils.clamp(worldXToMathX(this.playerPos.x), 0, 44);
      mathX = mx;
      mathY = evalMathPathY(mx);
      activeSegment = getMathSegmentAt(mx);
    }

    let marigoldsCollected = 0;
    for (let i = 0; i < this.world.marigolds.length; i++) {
      if (this.world.marigolds[i].collected) marigoldsCollected++;
    }
    if (
      marigoldsCollected !== this.cachedMarigoldCollected ||
      this.cachedMarigoldPositions.length === 0
    ) {
      this.cachedMarigoldCollected = marigoldsCollected;
      this.cachedMarigoldPositions = this.world.marigolds.map((m) => ({
        x: m.position.x,
        z: m.position.z,
        collected: m.collected,
        room: m.room,
      }));
    }

    this.callbacks.onTelemetry({
      currentRoom: this.currentRoom,
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      camYaw: this.camYaw,
      shiftLock: this.shiftLock,
      onMathBridge,
      mathX,
      mathY,
      activeSegment,
      nearbyNpcId: this.nearbyNpcId,
      nearbySideQuestId: this.nearbySideQuestId,
      nearbyQuestNode: this.nearbyQuestNode,
      nearbyDoor: this.nearbyDoor,
      nearMainAltar: this.nearMainAltar,
      autoTracing: this.autoTracing,
      tutorialPlaying: this.tutorialPlaying,
      tutorialPhase,
      tutorialProgress: this.tutorialPlaying
        ? THREE.MathUtils.clamp(this.tutorialElapsed / this.tutorialDuration, 0, 1)
        : 0,
      tutorialMathX,
      marigoldsCollected,
      totalMarigolds: this.world.marigolds.length,
      marigoldPositions: this.cachedMarigoldPositions,
    });
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      const fullScreen2DOverlay =
        this.modalOpen ||
        this.fullscreenOverlay ||
        this.activeDialogueNpcId === 'math' ||
        this.activeDialogueNpcId === 'english' ||
        this.activeDialogueNpcId === 'social_studies';

      if (this.phase === 'playing' && !fullScreen2DOverlay) {
        this.updatePlayer(dt, elapsed);
        this.updateWorldAndNpcs(dt, elapsed);
        this.updateCamera(dt, elapsed);
        this.emitTelemetry(dt);

        // Orient visible 2.5D pixel sprite billboards toward the active camera azimuth
        orientRigBillboardToCamera(this.playerRig, this.camera.position);
        if (this.petRig) orientPetBillboardToCamera(this.petRig, this.camera.position);
        if (this.bossStage !== 'idle') {
          orientBossBillboardToCamera(this.bossArena.giantBoss, this.camera.position);
          for (let i = 0; i < this.bossArena.minions.length; i++) {
            const m = this.bossArena.minions[i];
            if (m.root.visible) orientMinionBillboardToCamera(m, this.camera.position);
          }
        }
        const activeNpcRig = this.npcRigs.get(this.currentRoom as SubjectId);
        if (activeNpcRig) orientRigBillboardToCamera(activeNpcRig, this.camera.position);
        const activeStage = this.stageActors.get(this.currentRoom as SubjectId);
        if (activeStage) {
          for (let i = 0; i < activeStage.length; i++) {
            orientRigBillboardToCamera(activeStage[i].rig, this.camera.position);
          }
        }
        this.world.updateBillboards(this.camera.position, this.currentRoom);

        this.renderer.render(this.scene, this.camera);
      }

      if (this.stagePositionListener) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        if (this.tutorialPlaying) {
          const omarRig = this.npcRigs.get('math');
          if (omarRig) {
            this.camera.updateMatrixWorld();
            _vec3A.set(
              omarRig.root.position.x,
              omarRig.root.position.y + 3.15,
              omarRig.root.position.z
            );
            _vec3A.project(this.camera);
            this.stagePositionListener({
              'tutorial-omar': {
                x: (_vec3A.x * 0.5 + 0.5) * w,
                y: (-_vec3A.y * 0.5 + 0.5) * h,
                visible: _vec3A.z > -1 && _vec3A.z < 1,
              },
            });
          }
        } else if (this.activeDialogueNpcId) {
          const actors = this.stageActors.get(this.activeDialogueNpcId);
          if (actors && actors.length > 0) {
            this.camera.updateMatrixWorld();
            const out: StageProjectedPositions = {};
            for (let i = 0; i < actors.length; i++) {
              const a = actors[i];
              _vec3A.set(a.pos.x, a.pos.y + 3.15, a.pos.z);
              _vec3A.project(this.camera);
              out[a.id] = {
                x: (_vec3A.x * 0.5 + 0.5) * w,
                y: (-_vec3A.y * 0.5 + 0.5) * h,
                visible: _vec3A.z > -1 && _vec3A.z < 1,
              };
            }
            this.stagePositionListener(out);
          } else {
            const npcRig = this.npcRigs.get(this.activeDialogueNpcId);
            if (npcRig) {
              this.camera.updateMatrixWorld();
              _vec3A.set(
                npcRig.root.position.x,
                npcRig.root.position.y + 3.15,
                npcRig.root.position.z
              );
              _vec3A.project(this.camera);
              this.stagePositionListener({
                [this.activeDialogueNpcId]: {
                  x: (_vec3A.x * 0.5 + 0.5) * w,
                  y: (-_vec3A.y * 0.5 + 0.5) * h,
                  visible: _vec3A.z > -1 && _vec3A.z < 1,
                },
              });
            }
          }
        }
      }

      this.frameId = requestAnimationFrame(tick);
    };

    this.frameId = requestAnimationFrame(tick);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    document.removeEventListener('keyup', this.onKeyUp, true);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pagehide', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentNode) {
      dom.parentNode.removeChild(dom);
    }
  }
}
