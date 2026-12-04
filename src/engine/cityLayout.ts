import { DoorPortal, RoomId, SubjectId } from '../types/game';
import { BRIDGE_CENTER_Z } from './mathPath';

export interface WalkRect {
  id: string;
  room: RoomId;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  kind: 'bridge' | 'district' | 'promenade';
}

export const PLAZA_WALK_RADIUS = 28.0;
export const PLAZA_DISC_RADIUS = 32.0;

/**
 * Open-World Campus + Separate Multi-Room School Floorplan.
 * - 'outside': Expansive Día de los Muertos Pueblo, Central Zócalo Plaza, Barrios, & School Building Exterior
 * - 'hallway': School Main Hallway (lockers, trophy hall, 6 Classroom Doors + Exit to Campus)
 * - SubjectId ('math'..'social_studies'): Isolated classrooms teleported into via doors
 */
export const ROOM_WALK_RECTS: Record<RoomId, WalkRect[]> = {
  outside: [
    {
      id: 'pueblo_zocalo',
      room: 'outside',
      label: 'Pueblo Zócalo · School Courtyard',
      minX: -36.0,
      maxX: 36.0,
      minZ: -31.5,
      maxZ: 34.0,
      kind: 'district',
    },
    {
      id: 'mercado_west',
      room: 'outside',
      label: 'Mercado West Plaza',
      minX: -84.0,
      maxX: -36.0,
      minZ: -2.0,
      maxZ: 36.0,
      kind: 'district',
    },
    {
      id: 'serenata_east',
      room: 'outside',
      label: 'Barrio Serenata East',
      minX: 36.0,
      maxX: 84.0,
      minZ: -2.0,
      maxZ: 36.0,
      kind: 'district',
    },
    {
      id: 'south_avenue',
      room: 'outside',
      label: 'Paseo de Cempasúchil',
      minX: -20.0,
      maxX: 20.0,
      minZ: 34.0,
      maxZ: 68.0,
      kind: 'promenade',
    },
    {
      id: 'panteon_sw',
      room: 'outside',
      label: 'Panteón de la Luz',
      minX: -66.0,
      maxX: 0.0,
      minZ: 66.0,
      maxZ: 106.0,
      kind: 'district',
    },
    {
      id: 'observatorio_se',
      room: 'outside',
      label: 'Observatorio del Sol',
      minX: 0.0,
      maxX: 66.0,
      minZ: 66.0,
      maxZ: 106.0,
      kind: 'district',
    },
  ],
  hallway: [
    {
      id: 'school_hallway',
      room: 'hallway',
      label: 'Instituto del Pueblo · Main Hallway',
      minX: 262.0,
      maxX: 338.0,
      minZ: -9.2,
      maxZ: 9.2,
      kind: 'promenade',
    },
  ],
  math: [
    {
      id: 'room_math',
      room: 'math',
      label: 'Period 1 · Math Classroom (Sky-Graph Catwalk)',
      minX: 256.0,
      maxX: 344.0,
      minZ: -158.0,
      maxZ: -120.0,
      kind: 'district',
    },
  ],
  english: [
    {
      id: 'room_english',
      room: 'english',
      label: 'Period 2 · English Classroom',
      minX: 424.0,
      maxX: 456.0,
      minZ: -154.0,
      maxZ: -126.0,
      kind: 'district',
    },
  ],
  chemistry: [
    {
      id: 'room_chemistry',
      room: 'chemistry',
      label: 'Period 3 · Chemistry Lab',
      minX: 544.0,
      maxX: 576.0,
      minZ: -154.0,
      maxZ: -126.0,
      kind: 'district',
    },
  ],
  french: [
    {
      id: 'room_french',
      room: 'french',
      label: 'Period 4 · French Classroom',
      minX: 664.0,
      maxX: 696.0,
      minZ: -154.0,
      maxZ: -126.0,
      kind: 'district',
    },
  ],
  german: [
    {
      id: 'room_german',
      room: 'german',
      label: 'Period 5 · German Classroom',
      minX: 784.0,
      maxX: 816.0,
      minZ: -154.0,
      maxZ: -126.0,
      kind: 'district',
    },
  ],
  social_studies: [
    {
      id: 'room_social_studies',
      room: 'social_studies',
      label: 'Period 6 · Social Studies Classroom',
      minX: 904.0,
      maxX: 936.0,
      minZ: -154.0,
      maxZ: -126.0,
      kind: 'district',
    },
  ],
};

export const CITY_WALK_RECTS: WalkRect[] = Object.values(ROOM_WALK_RECTS).flat();

export const CLASSROOM_SPAWNS: Record<SubjectId, { x: number; z: number; yaw: number }> = {
  math: { x: 262.0, z: -124.5, yaw: Math.PI },
  english: { x: 440.0, z: -130.5, yaw: Math.PI },
  chemistry: { x: 560.0, z: -130.5, yaw: Math.PI },
  french: { x: 680.0, z: -130.5, yaw: Math.PI },
  german: { x: 800.0, z: -130.5, yaw: Math.PI },
  social_studies: { x: 920.0, z: -130.5, yaw: Math.PI },
};

export const DOOR_PORTALS: DoorPortal[] = [
  // Outside -> School Main Hallway
  {
    id: 'school_entrance',
    label: 'School Front Entrance',
    fromRoom: 'outside',
    toRoom: 'hallway',
    x: 0,
    z: -31.4,
    spawnX: 300,
    spawnZ: 5.5,
    spawnYaw: Math.PI,
    accentColor: '#F59E0B',
  },
  // Hallway -> Outside Campus
  {
    id: 'hallway_exit',
    label: 'Exit to Pueblo Courtyard',
    fromRoom: 'hallway',
    toRoom: 'outside',
    x: 300,
    z: 8.95,
    spawnX: 0,
    spawnZ: -26.5,
    spawnYaw: 0,
    accentColor: '#FBBF24',
  },
  // Hallway -> 6 Period Classrooms
  {
    id: 'door_math',
    label: 'Period 1 · Math Classroom',
    fromRoom: 'hallway',
    toRoom: 'math',
    x: 272,
    z: -8.95,
    spawnX: CLASSROOM_SPAWNS.math.x,
    spawnZ: CLASSROOM_SPAWNS.math.z,
    spawnYaw: CLASSROOM_SPAWNS.math.yaw,
    requiredSubjectId: 'math',
    periodNumber: 1,
    accentColor: '#14B8A6',
  },
  {
    id: 'door_english',
    label: 'Period 2 · English Classroom',
    fromRoom: 'hallway',
    toRoom: 'english',
    x: 290,
    z: -8.95,
    spawnX: CLASSROOM_SPAWNS.english.x,
    spawnZ: CLASSROOM_SPAWNS.english.z,
    spawnYaw: CLASSROOM_SPAWNS.english.yaw,
    requiredSubjectId: 'english',
    periodNumber: 2,
    accentColor: '#F43F5E',
  },
  {
    id: 'door_chemistry',
    label: 'Period 3 · Chemistry Lab',
    fromRoom: 'hallway',
    toRoom: 'chemistry',
    x: 308,
    z: -8.95,
    spawnX: CLASSROOM_SPAWNS.chemistry.x,
    spawnZ: CLASSROOM_SPAWNS.chemistry.z,
    spawnYaw: CLASSROOM_SPAWNS.chemistry.yaw,
    requiredSubjectId: 'chemistry',
    periodNumber: 3,
    accentColor: '#10B981',
  },
  {
    id: 'door_french',
    label: 'Period 4 · French Classroom',
    fromRoom: 'hallway',
    toRoom: 'french',
    x: 326,
    z: -8.95,
    spawnX: CLASSROOM_SPAWNS.french.x,
    spawnZ: CLASSROOM_SPAWNS.french.z,
    spawnYaw: CLASSROOM_SPAWNS.french.yaw,
    requiredSubjectId: 'french',
    periodNumber: 4,
    accentColor: '#8B5CF6',
  },
  {
    id: 'door_german',
    label: 'Period 5 · German Classroom',
    fromRoom: 'hallway',
    toRoom: 'german',
    x: 274,
    z: 8.95,
    spawnX: CLASSROOM_SPAWNS.german.x,
    spawnZ: CLASSROOM_SPAWNS.german.z,
    spawnYaw: CLASSROOM_SPAWNS.german.yaw,
    requiredSubjectId: 'german',
    periodNumber: 5,
    accentColor: '#06B6D4',
  },
  {
    id: 'door_social_studies',
    label: 'Period 6 · Social Studies Classroom',
    fromRoom: 'hallway',
    toRoom: 'social_studies',
    x: 326,
    z: 8.95,
    spawnX: CLASSROOM_SPAWNS.social_studies.x,
    spawnZ: CLASSROOM_SPAWNS.social_studies.z,
    spawnYaw: CLASSROOM_SPAWNS.social_studies.yaw,
    requiredSubjectId: 'social_studies',
    periodNumber: 6,
    accentColor: '#3B82F6',
  },
  // Classroom Exits -> Hallway
  {
    id: 'exit_math',
    label: 'Exit to Hallway',
    fromRoom: 'math',
    toRoom: 'hallway',
    x: 261,
    z: -120.25,
    spawnX: 272,
    spawnZ: -5.2,
    spawnYaw: 0,
    accentColor: '#14B8A6',
  },
  {
    id: 'exit_english',
    label: 'Exit to Hallway',
    fromRoom: 'english',
    toRoom: 'hallway',
    x: 440,
    z: -126.25,
    spawnX: 290,
    spawnZ: -5.2,
    spawnYaw: 0,
    accentColor: '#F43F5E',
  },
  {
    id: 'exit_chemistry',
    label: 'Exit to Hallway',
    fromRoom: 'chemistry',
    toRoom: 'hallway',
    x: 560,
    z: -126.25,
    spawnX: 308,
    spawnZ: -5.2,
    spawnYaw: 0,
    accentColor: '#10B981',
  },
  {
    id: 'exit_french',
    label: 'Exit to Hallway',
    fromRoom: 'french',
    toRoom: 'hallway',
    x: 680,
    z: -126.25,
    spawnX: 326,
    spawnZ: -5.2,
    spawnYaw: 0,
    accentColor: '#8B5CF6',
  },
  {
    id: 'exit_german',
    label: 'Exit to Hallway',
    fromRoom: 'german',
    toRoom: 'hallway',
    x: 800,
    z: -126.25,
    spawnX: 274,
    spawnZ: 5.2,
    spawnYaw: Math.PI,
    accentColor: '#06B6D4',
  },
  {
    id: 'exit_social_studies',
    label: 'Exit to Hallway',
    fromRoom: 'social_studies',
    toRoom: 'hallway',
    x: 920,
    z: -126.25,
    spawnX: 326,
    spawnZ: 5.2,
    spawnYaw: Math.PI,
    accentColor: '#3B82F6',
  },
];

export function isInsideWalkRect(x: number, z: number, rect: WalkRect, margin = 0): boolean {
  return (
    x >= rect.minX + margin &&
    x <= rect.maxX - margin &&
    z >= rect.minZ + margin &&
    z <= rect.maxZ - margin
  );
}

/**
 * Returns true if (x, z) lies inside the active room's floorplan (or Math Catwalk in Math Room).
 */
export function isWalkableWorldPoint(
  x: number,
  z: number,
  margin = 0,
  room: RoomId = 'outside'
): boolean {
  if (room === 'math' && Math.abs(z - BRIDGE_CENTER_Z) <= 2.9 && x >= 263.5 && x <= 343.5) {
    return true;
  }

  const rects = ROOM_WALK_RECTS[room] ?? [];
  for (let i = 0; i < rects.length; i++) {
    if (isInsideWalkRect(x, z, rects[i], margin)) {
      return true;
    }
  }
  return false;
}

export function isPerimeterPortalGap(_x: number, _z: number): boolean {
  return true;
}

/**
 * Smoothly slides movement along walls and doorways within the current room.
 */
export function clampToWalkableWorld(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  room: RoomId = 'outside'
): { x: number; z: number } {
  if (isWalkableWorldPoint(nextX, nextZ, 0.45, room)) {
    return { x: nextX, z: nextZ };
  }
  if (isWalkableWorldPoint(nextX, prevZ, 0.45, room)) {
    return { x: nextX, z: prevZ };
  }
  if (isWalkableWorldPoint(prevX, nextZ, 0.45, room)) {
    return { x: prevX, z: nextZ };
  }
  return { x: prevX, z: prevZ };
}
