import * as THREE from 'three';
import { createCharacterSpriteAtlas, SpriteOutfitStyle } from './pixelSprites';

export interface FingerRig {
  knucklePivot: THREE.Group;
  tipPivot: THREE.Group;
}

export interface HandRig {
  wristPivot: THREE.Group;
  palmMesh: THREE.Mesh;
  fingers: FingerRig[];
  thumbBasePivot: THREE.Group;
  thumbTipPivot: THREE.Group;
  palmSign: number;
}

export type NpcIdleAction =
  | 'breath'
  | 'wave'
  | 'look_around'
  | 'shift_weight'
  | 'stretch_nod';

export interface NpcIdleBehaviorState {
  action: NpcIdleAction;
  timer: number;
  duration: number;
  variant: 1 | -1;
  intensity: number;
  lastEmote: NpcIdleAction;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftHand: HandRig;
  rightHand: HandRig;
  rightHandGripPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftShinPivot: THREE.Group;
  rightShinPivot: THREE.Group;
  leftEyeGroup: THREE.Group;
  rightEyeGroup: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  nosePivot: THREE.Group;
  mouthPivot: THREE.Group;
  mouthCavity?: THREE.Group;
  jawLipPivot: THREE.Group;
  capePivot?: THREE.Group;
  heldPropGroup?: THREE.Group;
  weaponShoulderPivot: THREE.Group;
  weaponGripPivot: THREE.Group;
  hasRightProp: boolean;
  baseBrowY: number;
  baseNoseY: number;
  walkPhase: number;
  wasGrounded: boolean;
  landSquash: number;
  blinkTimer: number;
  lookSeed: number;
  isSkull: boolean;
  baseScale: { x: number; y: number; z: number };
  idleBehavior?: NpcIdleBehaviorState;
  // 2.5D Pixel Billboard Sprite Sheet State
  spriteBillboard: THREE.Group;
  spriteAtlas: THREE.CanvasTexture;
  spriteFrameCol: number;
  spriteDirRow: number;
}

// Shared lightweight dummy geometries/materials for rig compatibility hooks
const DUMMY_GEO = new THREE.BoxGeometry(0.01, 0.01, 0.01);
const DUMMY_MAT = new THREE.MeshBasicMaterial({ visible: false });
const SPRITE_PLANE_GEO = new THREE.PlaneGeometry(1.88, 2.5);
const SHADOW_DISC_GEO = new THREE.CircleGeometry(0.62, 16);
const SHADOW_DISC_MAT = new THREE.MeshBasicMaterial({
  color: 0x090612,
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
});

const _worldPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _worldForward = new THREE.Vector3();

function makeDummyHand(palmSign: number): HandRig {
  const wristPivot = new THREE.Group();
  const palmMesh = new THREE.Mesh(DUMMY_GEO, DUMMY_MAT);
  wristPivot.add(palmMesh);
  const fingers: FingerRig[] = Array.from({ length: 4 }, () => ({
    knucklePivot: new THREE.Group(),
    tipPivot: new THREE.Group(),
  }));
  return {
    wristPivot,
    palmMesh,
    fingers,
    thumbBasePivot: new THREE.Group(),
    thumbTipPivot: new THREE.Group(),
    palmSign,
  };
}

export function createRobloxAvatar(
  config: {
    id: string;
    skinColor: string;
    torsoColor: string;
    accentColor: string;
    pantsColor: string;
    shoeColor: string;
    outfitStyle: SpriteOutfitStyle;
    isSkull?: boolean;
  },
  _maxAnisotropy: number
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const worldScale = 1.08;
  const baseDims =
    config.id === 'german-omar' || config.id === 'german-adam'
      ? { x: 1.04, y: 1.06, z: 1.04 }
      : config.id === 'german-ali'
      ? { x: 0.94, y: 0.96, z: 0.94 }
      : config.id === 'german-alya' || config.id === 'french-remas'
      ? { x: 0.96, y: 1.0, z: 0.96 }
      : config.id === 'chem_ali'
      ? { x: 1.05, y: 1.03, z: 1.05 }
      : { x: 1.0, y: 1.0, z: 1.0 };

  const charScale = {
    x: baseDims.x * worldScale,
    y: baseDims.y * worldScale,
    z: baseDims.z * worldScale,
  };
  bodyPivot.scale.set(charScale.x, charScale.y, charScale.z);
  root.add(bodyPivot);

  // Ground Pixel Contact Shadow
  const shadowDisc = new THREE.Mesh(SHADOW_DISC_GEO, SHADOW_DISC_MAT);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  // 2.5D Upright Pixel Sprite Billboard (Pokemon Nuzlocke / HD-2D aesthetic)
  const spriteBillboard = new THREE.Group();
  bodyPivot.add(spriteBillboard);

  const isSkull = Boolean(config.isSkull);
  const spriteAtlas = createCharacterSpriteAtlas({
    id: config.id,
    skinColor: config.skinColor,
    torsoColor: config.torsoColor,
    accentColor: config.accentColor,
    pantsColor: config.pantsColor,
    shoeColor: config.shoeColor,
    outfitStyle: config.outfitStyle,
    isSkull,
  });

  const spriteMat = new THREE.MeshBasicMaterial({
    map: spriteAtlas,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });

  const spriteMesh = new THREE.Mesh(SPRITE_PLANE_GEO, spriteMat);
  spriteMesh.position.y = 1.24;
  spriteBillboard.add(spriteMesh);

  // Lightweight invisible rig hierarchy so GameEngine sword combat & cutscenes remain 100% compatible
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.0, 0);
  spriteBillboard.add(torsoPivot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, 0);
  torsoPivot.add(headPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.48, 0.35, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.48, 0.35, 0);
  torsoPivot.add(leftArmPivot, rightArmPivot);

  const leftForearmPivot = new THREE.Group();
  leftForearmPivot.position.set(0, -0.35, 0);
  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0, -0.35, 0);
  leftArmPivot.add(leftForearmPivot);
  rightArmPivot.add(rightForearmPivot);

  const leftHand = makeDummyHand(-1);
  const rightHand = makeDummyHand(1);
  leftForearmPivot.add(leftHand.wristPivot);
  rightForearmPivot.add(rightHand.wristPivot);

  const rightHandGripPivot = new THREE.Group();
  rightHandGripPivot.position.set(0, -0.18, 0.14);
  rightHand.wristPivot.add(rightHandGripPivot);

  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const leftShinPivot = new THREE.Group();
  const rightShinPivot = new THREE.Group();
  torsoPivot.add(leftLegPivot, rightLegPivot);

  const capePivot = new THREE.Group();
  const heldPropGroup = new THREE.Group();
  rightHandGripPivot.add(heldPropGroup);

  // 2D sprite-plane weapon pivot mounted on spriteBillboard so the 2D sword always stays flat & swings like a 2D character
  const weaponShoulderPivot = new THREE.Group();
  weaponShoulderPivot.position.set(0.48, 0.90, 0.12);
  spriteBillboard.add(weaponShoulderPivot);
  const weaponGripPivot = new THREE.Group();
  weaponShoulderPivot.add(weaponGripPivot);

  const leftEyeGroup = new THREE.Group();
  const rightEyeGroup = new THREE.Group();
  const leftEyelid = new THREE.Mesh(DUMMY_GEO, DUMMY_MAT);
  const rightEyelid = new THREE.Mesh(DUMMY_GEO, DUMMY_MAT);
  const leftBrow = new THREE.Mesh(DUMMY_GEO, DUMMY_MAT);
  const rightBrow = new THREE.Mesh(DUMMY_GEO, DUMMY_MAT);
  const nosePivot = new THREE.Group();
  const mouthPivot = new THREE.Group();
  const mouthCavity = new THREE.Group();
  const jawLipPivot = new THREE.Group();
  headPivot.add(
    leftEyeGroup,
    rightEyeGroup,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    nosePivot,
    mouthPivot,
    mouthCavity,
    jawLipPivot
  );

  return {
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftForearmPivot,
    rightForearmPivot,
    leftWristPivot: leftHand.wristPivot,
    rightWristPivot: rightHand.wristPivot,
    leftHand,
    rightHand,
    rightHandGripPivot,
    leftLegPivot,
    rightLegPivot,
    leftShinPivot,
    rightShinPivot,
    leftEyeGroup,
    rightEyeGroup,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    nosePivot,
    mouthPivot,
    mouthCavity,
    jawLipPivot,
    capePivot,
    heldPropGroup,
    weaponShoulderPivot,
    weaponGripPivot,
    hasRightProp: false,
    baseBrowY: 0,
    baseNoseY: 0,
    walkPhase: 0,
    wasGrounded: true,
    landSquash: 0,
    blinkTimer: 2 + Math.random() * 2,
    lookSeed: Math.random() * 10,
    isSkull,
    baseScale: charScale,
    spriteBillboard,
    spriteAtlas,
    spriteFrameCol: 0,
    spriteDirRow: 0,
  };
}

export function setCharacterSpriteCol(rig: CharacterRig, frameCol: number) {
  setSpriteFrame(rig, rig.spriteDirRow, frameCol);
}

function setSpriteFrame(rig: CharacterRig, dirRow: number, frameCol: number) {
  const row = Math.max(0, Math.min(3, dirRow));
  const col = Math.max(0, Math.min(3, frameCol));
  if (rig.spriteDirRow === row && rig.spriteFrameCol === col) return;
  rig.spriteDirRow = row;
  rig.spriteFrameCol = col;
  // Canvas top-down row -> WebGL bottom-up V offset
  rig.spriteAtlas.offset.set(col * 0.25, 1 - (row + 1) * 0.25);
}

/**
 * Orients the 2.5D pixel sprite billboard horizontally toward the camera while
 * selecting the matching 4-directional sprite sheet row (down/up/left/right).
 */
export function orientRigBillboardToCamera(rig: CharacterRig, cameraPos: THREE.Vector3) {
  if (!rig.root.visible) return;
  rig.root.getWorldPosition(_worldPos);
  const dx = cameraPos.x - _worldPos.x;
  const dz = cameraPos.z - _worldPos.z;
  const camAzimuth = Math.atan2(dx, dz);

  // Cancel parent world rotation so billboard stands upright facing camera azimuth
  rig.root.getWorldQuaternion(_worldQuat);
  _worldForward.set(0, 0, 1).applyQuaternion(_worldQuat);
  const rigWorldYaw = Math.atan2(_worldForward.x, _worldForward.z);

  rig.spriteBillboard.rotation.set(0, camAzimuth - rigWorldYaw, 0);

  let rel = rigWorldYaw - camAzimuth;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;

  let dirRow = 0; // 0 = front/down
  if (Math.abs(rel) < Math.PI * 0.28) {
    dirRow = 0;
  } else if (Math.abs(rel) > Math.PI * 0.72) {
    dirRow = 1; // back/up
  } else if (rel > 0) {
    dirRow = 3; // facing right
  } else {
    dirRow = 2; // facing left
  }

  setSpriteFrame(rig, dirRow, rig.spriteFrameCol);
}

export function resetCharacterRigPose(rig: CharacterRig) {
  rig.bodyPivot.position.set(0, 0, 0);
  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.scale.set(rig.baseScale.x, rig.baseScale.y, rig.baseScale.z);
  rig.torsoPivot.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftArmPivot.rotation.set(0, 0, 0);
  rig.rightArmPivot.rotation.set(0, 0, 0);
  rig.leftForearmPivot.rotation.set(0, 0, 0);
  rig.rightForearmPivot.rotation.set(0, 0, 0);
  rig.leftWristPivot.rotation.set(0, 0, 0);
  rig.rightWristPivot.rotation.set(0, 0, 0);
  rig.leftLegPivot.rotation.set(0, 0, 0);
  rig.rightLegPivot.rotation.set(0, 0, 0);
  rig.spriteBillboard.rotation.z = 0;
  rig.spriteBillboard.scale.set(1, 1, 1);
  rig.weaponShoulderPivot.position.set(0.48, 0.90, 0.12);
  rig.weaponShoulderPivot.rotation.set(0, 0, 0);
  rig.weaponShoulderPivot.scale.set(1, 1, 1);
  rig.weaponGripPivot.position.set(0, 0, 0);
  rig.weaponGripPivot.rotation.set(0, 0, 0);
  rig.weaponGripPivot.scale.set(1, 1, 1);
  setSpriteFrame(rig, 0, 0);
}

export function animateCharacterRig(
  rig: CharacterRig,
  dt: number,
  speedRatio: number,
  isGrounded: boolean,
  isTalking: boolean,
  elapsed: number,
  skipIdlePose = false
) {
  if (!rig.wasGrounded && isGrounded) {
    rig.landSquash = 1.0;
  }
  rig.wasGrounded = isGrounded;
  if (rig.landSquash > 0) {
    rig.landSquash = Math.max(0, rig.landSquash - dt * 5.2);
  }

  const steppedSquash = Math.round(rig.landSquash * 4) / 4;
  const squashY = 1 - steppedSquash * 0.12;
  const squashXZ = 1 + steppedSquash * 0.08;
  rig.bodyPivot.scale.set(
    rig.baseScale.x * squashXZ,
    rig.baseScale.y * squashY,
    rig.baseScale.z * squashXZ
  );

  let nextCol = 0;
  if (!isGrounded) {
    nextCol = 1;
    rig.bodyPivot.position.y = 0;
    rig.bodyPivot.rotation.z = 0;
  } else if (speedRatio > 0.05) {
    rig.walkPhase += dt * (7.2 + speedRatio * 5.2);
    const step = Math.floor(rig.walkPhase) % 4;
    // Stride cycle: walk1 -> idle -> walk2 -> idle (classic Pokemon stride)
    nextCol = step === 0 ? 1 : step === 2 ? 2 : 0;
    rig.bodyPivot.position.y = step % 2 === 0 ? 0.055 : 0;
    rig.bodyPivot.rotation.z = 0;
  } else if (isTalking) {
    const talkBeat = Math.floor((elapsed * 6 + rig.lookSeed) % 2);
    nextCol = talkBeat === 0 ? 3 : 0;
    rig.bodyPivot.position.y = talkBeat === 0 ? 0.035 : 0;
    rig.bodyPivot.rotation.z = 0;
  } else if (!skipIdlePose) {
    const breath = Math.floor((elapsed * 2 + rig.lookSeed) % 2);
    nextCol = 0;
    rig.bodyPivot.position.y = breath * 0.015;
    rig.bodyPivot.rotation.z = 0;
  }

  setSpriteFrame(rig, rig.spriteDirRow, nextCol);
}

const NPC_EMOTE_POOL: NpcIdleAction[] = ['wave', 'look_around', 'shift_weight', 'stretch_nod'];

function pickNextIdleState(prev?: NpcIdleBehaviorState): NpcIdleBehaviorState {
  const shouldRest = prev ? prev.action !== 'breath' && Math.random() < 0.45 : Math.random() < 0.35;
  if (shouldRest) {
    const d = 2.0 + Math.random() * 2.0;
    return {
      action: 'breath',
      duration: d,
      timer: d,
      variant: Math.random() < 0.5 ? 1 : -1,
      intensity: 1,
      lastEmote: prev?.lastEmote ?? 'wave',
    };
  }
  const candidates = NPC_EMOTE_POOL.filter((a) => a !== prev?.lastEmote);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? 'wave';
  const d = 1.6 + Math.random() * 1.4;
  return {
    action: chosen,
    duration: d,
    timer: d,
    variant: Math.random() < 0.5 ? 1 : -1,
    intensity: 1,
    lastEmote: chosen,
  };
}

export function applyRandomizedNpcIdle(
  rig: CharacterRig,
  dt: number,
  elapsed: number,
  isTalking = false
): void {
  if (!rig.idleBehavior) {
    const initial = pickNextIdleState();
    initial.timer = Math.max(0.4, initial.duration * Math.random());
    rig.idleBehavior = initial;
  }

  if (isTalking) {
    animateCharacterRig(rig, dt, 0, true, true, elapsed, false);
    return;
  }

  const state = rig.idleBehavior;
  state.timer -= dt;
  if (state.timer <= 0) {
    rig.idleBehavior = pickNextIdleState(state);
  }

  const active = rig.idleBehavior;
  if (active.action === 'wave') {
    const waveCol = Math.floor((elapsed * 4 + rig.lookSeed) % 2) === 0 ? 3 : 0;
    setSpriteFrame(rig, rig.spriteDirRow, waveCol);
    rig.bodyPivot.position.y = waveCol === 3 ? 0.03 : 0;
  } else {
    animateCharacterRig(rig, dt, 0, true, false, elapsed, false);
  }
}
