import { MathSegment } from '../types/game';

/**
 * Exact 6-function piecewise path from Don Cempa's Path graph:
 * 3 lines (teal #14B8A6) + 3 parabolas (gold #F59E0B)
 * Gate (0, 0) -> Sky Altar (44, 14)
 */
export const MATH_SEGMENTS: MathSegment[] = [
  {
    id: 1,
    code: 'L1',
    name: 'Gate Ascent (Line 1)',
    type: 'line',
    equation: 'y = 0.75x',
    desmos: 'y=0.75x {0<=x<=8}',
    domainText: '0 ≤ x ≤ 8',
    xMin: 0,
    xMax: 8,
    calculation:
      'Connects Gate (0, 0) to (8, 6): slope m = (6 - 0) / (8 - 0) = 0.75 → y = 0.75x.',
    color: '#14B8A6',
    evalY: (x: number) => 0.75 * x,
  },
  {
    id: 2,
    code: 'P1',
    name: 'First Arch (Parabola 1)',
    type: 'parabola',
    equation: 'y = -0.25(x - 14)² + 15',
    desmos: 'y=-0.25(x-14)^2+15 {8<=x<=20}',
    domainText: '8 ≤ x ≤ 20',
    xMin: 8,
    xMax: 20,
    calculation:
      'Vertex (14, 15), passes through (8, 6): 6 = a(8 - 14)² + 15 → 36a = -9 → a = -0.25.',
    color: '#F59E0B',
    evalY: (x: number) => -0.25 * (x - 14) ** 2 + 15,
  },
  {
    id: 3,
    code: 'L2',
    name: 'Mid Sky-Bridge (Line 2)',
    type: 'line',
    equation: 'y = 6',
    desmos: 'y=6 {20<=x<=24}',
    domainText: '20 ≤ x ≤ 24',
    xMin: 20,
    xMax: 24,
    calculation:
      'Horizontal bridge from (20, 6) to (24, 6): slope m = 0 → y = 6.',
    color: '#14B8A6',
    evalY: () => 6,
  },
  {
    id: 4,
    code: 'P2',
    name: 'Valley Dip (Parabola 2)',
    type: 'parabola',
    equation: 'y = 0.25(x - 28)² + 2',
    desmos: 'y=0.25(x-28)^2+2 {24<=x<=32}',
    domainText: '24 ≤ x ≤ 32',
    xMin: 24,
    xMax: 32,
    calculation:
      'Vertex (28, 2), passes through (24, 6): 6 = a(24 - 28)² + 2 → 16a = 4 → a = 0.25.',
    color: '#F59E0B',
    evalY: (x: number) => 0.25 * (x - 28) ** 2 + 2,
  },
  {
    id: 5,
    code: 'L3',
    name: 'Altar Ramp (Line 3)',
    type: 'line',
    equation: 'y = 2x - 58',
    desmos: 'y=2x-58 {32<=x<=36}',
    domainText: '32 ≤ x ≤ 36',
    xMin: 32,
    xMax: 36,
    calculation:
      'Connects (32, 6) to (36, 14): m = (14 - 6) / (36 - 32) = 2 → y - 6 = 2(x - 32) → y = 2x - 58.',
    color: '#14B8A6',
    evalY: (x: number) => 2 * x - 58,
  },
  {
    id: 6,
    code: 'P3',
    name: 'Altar Crest (Parabola 3)',
    type: 'parabola',
    equation: 'y = -0.125(x - 40)² + 16',
    desmos: 'y=-0.125(x-40)^2+16 {36<=x<=44}',
    domainText: '36 ≤ x ≤ 44',
    xMin: 36,
    xMax: 44,
    calculation:
      'Vertex (40, 16), passes through (36, 14) & Altar (44, 14): 14 = a(36 - 40)² + 16 → 16a = -2 → a = -0.125.',
    color: '#F59E0B',
    evalY: (x: number) => -0.125 * (x - 40) ** 2 + 16,
  },
];

export const MATH_CONNECTION_POINTS = [
  { x: 0, y: 0, label: 'Gate (0, 0)' },
  { x: 8, y: 6, label: '(8, 6)' },
  { x: 14, y: 15, label: 'Vertex (14, 15)' },
  { x: 20, y: 6, label: '(20, 6)' },
  { x: 24, y: 6, label: '(24, 6)' },
  { x: 28, y: 2, label: 'Vertex (28, 2)' },
  { x: 32, y: 6, label: '(32, 6)' },
  { x: 36, y: 14, label: '(36, 14)' },
  { x: 40, y: 16, label: 'Vertex (40, 16)' },
  { x: 44, y: 14, label: 'Altar (44, 14)' },
];

// World-space placement constants for Don Cempa's Sky-Bridge (inside isolated Math Classroom)
export const BRIDGE_CENTER_Z = -134;
export const BRIDGE_HALF_WIDTH = 2.25;
export const BRIDGE_ORIGIN_WORLD_X = 266.0;
export const BRIDGE_SCALE_X = 1.65; // 44 * 1.65 = 72.6m span (266.0 to 338.6)
export const BRIDGE_SCALE_Y = 0.72; // max height y=16 -> 11.52m high
export const BRIDGE_BASE_OFFSET_Y = 0.08;

export function mathXToWorldX(mathX: number): number {
  return BRIDGE_ORIGIN_WORLD_X + mathX * BRIDGE_SCALE_X;
}

export function worldXToMathX(worldX: number): number {
  return (worldX - BRIDGE_ORIGIN_WORLD_X) / BRIDGE_SCALE_X;
}

export function mathYToWorldY(mathY: number): number {
  return BRIDGE_BASE_OFFSET_Y + mathY * BRIDGE_SCALE_Y;
}

export function getMathSegmentAt(mathX: number): MathSegment | null {
  for (let i = 0; i < MATH_SEGMENTS.length; i++) {
    const seg = MATH_SEGMENTS[i];
    if (mathX >= seg.xMin - 0.001 && mathX <= seg.xMax + 0.001) {
      return seg;
    }
  }
  return null;
}

export function evalMathPathY(mathX: number): number {
  const clamped = Math.max(0, Math.min(44, mathX));
  const seg = getMathSegmentAt(clamped) ?? MATH_SEGMENTS[0];
  return seg.evalY(clamped);
}

/**
 * Walkable height along Don Cempa's Sky-Bridge (Gate (0,0) -> Sky Altar (44,14))
 * including the elevated Sky Altar terrace at the East end.
 */
export function sampleBridgeWalkHeight(worldX: number, worldZ: number): number | null {
  const startX = mathXToWorldX(0); // 266.0
  const endX = mathXToWorldX(44); // 338.6
  const altarWorldY = mathYToWorldY(14); // 10.16m

  // Elevated Sky Altar landing platform around (44, 14)
  if (
    worldX >= endX - 0.4 &&
    worldX <= endX + 5.2 &&
    Math.abs(worldZ - BRIDGE_CENTER_Z) <= 3.6
  ) {
    return altarWorldY;
  }

  if (Math.abs(worldZ - BRIDGE_CENTER_Z) > BRIDGE_HALF_WIDTH) {
    return null;
  }

  // Gentle Gate threshold at x=0
  if (worldX >= startX - 2.6 && worldX < startX) {
    return BRIDGE_BASE_OFFSET_Y;
  }

  if (worldX >= startX && worldX <= endX) {
    const mx = worldXToMathX(worldX);
    const my = evalMathPathY(mx);
    return mathYToWorldY(my);
  }

  return null;
}
