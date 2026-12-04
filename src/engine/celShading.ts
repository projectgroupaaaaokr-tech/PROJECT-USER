import * as THREE from 'three';

let cachedToonGradient: THREE.DataTexture | null = null;
const outlineMaterialCache = new Map<number, THREE.MeshBasicMaterial>();

/**
 * Shared 4-band crisp cel-shading gradient map (Pokémon FireRed / anime toon steps).
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;

  const bands = new Uint8Array([72, 148, 218, 255]);
  const tex = new THREE.DataTexture(bands, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

export function createToonMaterial(params: {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  vertexColors?: boolean;
}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: params.color ?? 0xffffff,
    map: params.map ?? null,
    gradientMap: getToonGradientMap(),
    emissive: params.emissive ?? 0x000000,
    emissiveIntensity: params.emissiveIntensity ?? 0,
    transparent: params.transparent ?? false,
    opacity: params.opacity ?? 1,
    side: params.side ?? THREE.FrontSide,
    vertexColors: params.vertexColors ?? false,
  });
}

function getOutlineMaterial(colorHex: number): THREE.MeshBasicMaterial {
  let mat = outlineMaterialCache.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.BackSide,
    });
    outlineMaterialCache.set(colorHex, mat);
  }
  return mat;
}

/**
 * Generates an extruded BackSide ink-outline mesh by pushing vertices along
 * position-averaged smoothed vertex normals so sharp-edged boxes/blades never split seams.
 */
export function addInkOutline(
  mesh: THREE.Mesh,
  thickness = 0.022,
  colorHex = 0x090711
): THREE.Mesh {
  const srcGeo = mesh.geometry;
  const posAttr = srcGeo.getAttribute('position');
  const normAttr = srcGeo.getAttribute('normal');
  if (!posAttr || !normAttr) return mesh;

  const outlineGeo = new THREE.BufferGeometry();
  const outPos = new Float32Array(posAttr.count * 3);

  // Average normals at shared spatial coordinates so faceted corners stay welded
  const avgNormals = new Map<string, [number, number, number]>();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);
    const existing = avgNormals.get(key);
    if (existing) {
      existing[0] += nx;
      existing[1] += ny;
      existing[2] += nz;
    } else {
      avgNormals.set(key, [nx, ny, nz]);
    }
  }

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    const sum = avgNormals.get(key)!;
    const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    outPos[i * 3] = x + (sum[0] / len) * thickness;
    outPos[i * 3 + 1] = y + (sum[1] / len) * thickness;
    outPos[i * 3 + 2] = z + (sum[2] / len) * thickness;
  }

  outlineGeo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  if (srcGeo.index) {
    outlineGeo.setIndex(srcGeo.index.clone());
  }

  const outlineMesh = new THREE.Mesh(outlineGeo, getOutlineMaterial(colorHex));
  outlineMesh.name = '__inkOutline';
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  mesh.add(outlineMesh);
  return outlineMesh;
}
