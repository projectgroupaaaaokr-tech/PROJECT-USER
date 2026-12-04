import * as THREE from 'three';
import { PETS_CATALOG, PetId } from '../data/petsAndMastery';
import { createPetSpriteAtlas } from './pixelSprites';

export interface CompanionPetRig {
  petId: PetId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  spriteBillboard: THREE.Group;
  spriteAtlas: THREE.CanvasTexture;
  spriteFrameCol: number;
  spriteDirRow: number;
  movementStyle: 'hop' | 'float' | 'fly';
}

const PET_PLANE_GEO = new THREE.PlaneGeometry(1.18, 1.18);
const PET_SHADOW_GEO = new THREE.CircleGeometry(0.42, 12);
const PET_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x090612,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
});

const _petPos = new THREE.Vector3();

export function createCompanionPetRig(petId: PetId): CompanionPetRig {
  const def = PETS_CATALOG.find((p) => p.id === petId) ?? PETS_CATALOG[0];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadow = new THREE.Mesh(PET_SHADOW_GEO, PET_SHADOW_MAT);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const spriteBillboard = new THREE.Group();
  bodyPivot.add(spriteBillboard);

  const spriteAtlas = createPetSpriteAtlas(petId);
  const spriteMat = new THREE.MeshBasicMaterial({
    map: spriteAtlas,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const spriteMesh = new THREE.Mesh(PET_PLANE_GEO, spriteMat);
  spriteMesh.position.y = def.movementStyle === 'hop' ? 0.55 : 0.95;
  spriteBillboard.add(spriteMesh);

  return {
    petId,
    root,
    bodyPivot,
    spriteBillboard,
    spriteAtlas,
    spriteFrameCol: 0,
    spriteDirRow: 0,
    movementStyle: def.movementStyle,
  };
}

function setPetFrame(pet: CompanionPetRig, row: number, col: number) {
  const r = Math.max(0, Math.min(3, row));
  const c = Math.max(0, Math.min(3, col));
  if (pet.spriteDirRow === r && pet.spriteFrameCol === c) return;
  pet.spriteDirRow = r;
  pet.spriteFrameCol = c;
  pet.spriteAtlas.offset.set(c * 0.25, 1 - (r + 1) * 0.25);
}

export function orientPetBillboardToCamera(pet: CompanionPetRig, cameraPos: THREE.Vector3) {
  if (!pet.root.visible) return;
  pet.root.getWorldPosition(_petPos);
  const camAzimuth = Math.atan2(cameraPos.x - _petPos.x, cameraPos.z - _petPos.z);
  pet.spriteBillboard.rotation.set(0, camAzimuth - pet.root.rotation.y, 0);

  let rel = pet.root.rotation.y - camAzimuth;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;

  let dirRow = 0;
  if (Math.abs(rel) < Math.PI * 0.28) dirRow = 0;
  else if (Math.abs(rel) > Math.PI * 0.72) dirRow = 1;
  else if (rel > 0) dirRow = 3;
  else dirRow = 2;

  setPetFrame(pet, dirRow, pet.spriteFrameCol);
}

export function updateCompanionPetRig(
  pet: CompanionPetRig,
  playerPos: THREE.Vector3,
  playerYaw: number,
  dt: number,
  elapsed: number,
  snap = false
) {
  const forwardX = Math.sin(playerYaw);
  const forwardZ = Math.cos(playerYaw);
  const rightX = Math.cos(playerYaw);
  const rightZ = -Math.sin(playerYaw);

  const targetX = playerPos.x - forwardX * 1.45 + rightX * 1.28;
  const targetZ = playerPos.z - forwardZ * 1.45 + rightZ * 1.28;
  const targetY = playerPos.y;

  if (snap) {
    pet.root.position.set(targetX, targetY, targetZ);
  } else {
    pet.root.position.x = THREE.MathUtils.damp(pet.root.position.x, targetX, 6.5, dt);
    pet.root.position.y = THREE.MathUtils.damp(pet.root.position.y, targetY, 7.5, dt);
    pet.root.position.z = THREE.MathUtils.damp(pet.root.position.z, targetZ, 6.5, dt);
  }

  const dx = targetX - pet.root.position.x;
  const dz = targetZ - pet.root.position.z;
  const moveDist = Math.hypot(dx, dz);
  const desiredYaw = moveDist > 0.14 ? Math.atan2(dx, dz) : playerYaw;

  let diff = desiredYaw - pet.root.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  pet.root.rotation.y += diff * Math.min(1, 8 * dt);

  const frameStep = Math.floor(elapsed * 8) % 3;
  if (pet.movementStyle === 'hop') {
    const hopAmp = moveDist > 0.12 ? 0.14 : 0.04;
    pet.bodyPivot.position.y = Math.abs(Math.sin(Math.floor(elapsed * 10) / 10 * 7)) * hopAmp;
    setPetFrame(pet, pet.spriteDirRow, moveDist > 0.12 ? (frameStep === 1 ? 1 : 2) : 0);
  } else {
    pet.bodyPivot.position.y = Math.sin(Math.floor(elapsed * 10) / 10 * 3.6) * 0.14;
    setPetFrame(pet, pet.spriteDirRow, frameStep === 1 ? 1 : 0);
  }
}
