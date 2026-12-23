import type { Point, Wall } from '../types';

/**
 * Per-end length adjustment of a wall body, in metres along its centreline.
 * Positive values extend the body past the authored endpoint, negative values retract it.
 */
export interface WallEndTrim {
  startM: number;
  endM: number;
}

export type WallJointKind = 'corner-through' | 'corner-butt' | 'tee-butt';

export interface WallJoint {
  wallId: string;
  end: 'start' | 'end';
  otherWallId: string;
  kind: WallJointKind;
  trimM: number;
}

export interface WallJointResolution {
  trims: Map<string, WallEndTrim>;
  joints: WallJoint[];
}

const ENDPOINT_TOLERANCE_M = 0.006;
const COLLINEAR_SINE = 0.02;
/** Below ~12° a butt joint would extend absurdly far; such joints are left untouched. */
const MINIMUM_JOINT_SINE = 0.2;

interface WallFrame {
  wall: Wall;
  lengthM: number;
  ux: number;
  uy: number;
}

function frameFor(wall: Wall): WallFrame | null {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const lengthM = Math.hypot(dx, dy);
  if (!Number.isFinite(lengthM) || lengthM < 0.02) return null;
  return { wall, lengthM, ux: dx / lengthM, uy: dy / lengthM };
}

function samePoint(first: Point, second: Point): boolean {
  return Math.hypot(first.x - second.x, first.y - second.y) <= ENDPOINT_TOLERANCE_M;
}

function verticalOverlap(first: Wall, second: Wall): boolean {
  const firstTop = first.baseOffset + first.height;
  const secondTop = second.baseOffset + second.height;
  return Math.min(firstTop, secondTop) - Math.max(first.baseOffset, second.baseOffset) > 0.01;
}

/** Direction pointing out of the wall body through the given end. */
function outward(frame: WallFrame, end: 'start' | 'end'): { x: number; y: number } {
  return end === 'end' ? { x: frame.ux, y: frame.uy } : { x: -frame.ux, y: -frame.uy };
}

/**
 * Resolves L-corners and T-junctions between straight walls into butt joints, so rectangular
 * wall bodies close without an outside-corner notch or an overlapping inside-corner prism.
 *
 * - L-corner (two ends meet): the wall with the smaller id runs through (extends by the other's
 *   half thickness); the other butts against its face (retracts by the runner's half thickness).
 * - T-junction (an end lands on another wall's centreline span): the ending wall butts onto the
 *   through wall's face instead of overlapping it.
 * - Collinear continuations and very acute joints are left as authored.
 *
 * The result is deterministic for any input order.
 */
export function resolveWallJoints(walls: readonly Wall[]): WallJointResolution {
  const frames = [...walls]
    .map(frameFor)
    .filter((frame): frame is WallFrame => frame !== null)
    .sort((first, second) => first.wall.id.localeCompare(second.wall.id));
  const extend = new Map<string, { startM: number; endM: number }>();
  const retract = new Map<string, { startM: number; endM: number }>();
  const joints: WallJoint[] = [];
  const bump = (map: Map<string, { startM: number; endM: number }>, id: string, end: 'start' | 'end', value: number) => {
    const current = map.get(id) ?? { startM: 0, endM: 0 };
    if (end === 'start') current.startM = Math.max(current.startM, value);
    else current.endM = Math.max(current.endM, value);
    map.set(id, current);
  };

  frames.forEach((frame, index) => {
    (['start', 'end'] as const).forEach((end) => {
      const point = frame.wall[end];
      const direction = outward(frame, end);
      frames.forEach((other, otherIndex) => {
        if (otherIndex === index || !verticalOverlap(frame.wall, other.wall)) return;
        const sine = Math.abs(direction.x * other.uy - direction.y * other.ux);
        if (sine < COLLINEAR_SINE || sine < MINIMUM_JOINT_SINE) return;
        const otherEnd = samePoint(point, other.wall.start) ? 'start' : samePoint(point, other.wall.end) ? 'end' : null;
        if (otherEnd) {
          // Each unordered corner is handled once, from the lower-id wall's perspective.
          if (otherIndex < index) return;
          bump(extend, frame.wall.id, end, other.wall.thickness / 2 / sine);
          bump(retract, other.wall.id, otherEnd, frame.wall.thickness / 2 / sine);
          joints.push(
            { wallId: frame.wall.id, end, otherWallId: other.wall.id, kind: 'corner-through', trimM: other.wall.thickness / 2 / sine },
            { wallId: other.wall.id, end: otherEnd, otherWallId: frame.wall.id, kind: 'corner-butt', trimM: -frame.wall.thickness / 2 / sine },
          );
          return;
        }
        const relativeX = point.x - other.wall.start.x;
        const relativeY = point.y - other.wall.start.y;
        const station = relativeX * other.ux + relativeY * other.uy;
        const offset = Math.abs(relativeX * other.uy - relativeY * other.ux);
        if (offset > ENDPOINT_TOLERANCE_M || station <= ENDPOINT_TOLERANCE_M || station >= other.lengthM - ENDPOINT_TOLERANCE_M) return;
        const trim = other.wall.thickness / 2 / sine;
        // Never retract a wall past its own length.
        if (trim >= frame.lengthM / 2) return;
        bump(retract, frame.wall.id, end, trim);
        joints.push({ wallId: frame.wall.id, end, otherWallId: other.wall.id, kind: 'tee-butt', trimM: -trim });
      });
    });
  });

  const trims = new Map<string, WallEndTrim>();
  frames.forEach(({ wall, lengthM }) => {
    const grow = extend.get(wall.id) ?? { startM: 0, endM: 0 };
    const shrink = retract.get(wall.id) ?? { startM: 0, endM: 0 };
    // A wall that runs through at an end keeps its extension (no gap) even if another joint
    // at the same point would butt it; overlaps are preferable to open corners.
    const startM = grow.startM > 0 ? grow.startM : shrink.startM > 0 ? -shrink.startM : 0;
    const endM = grow.endM > 0 ? grow.endM : shrink.endM > 0 ? -shrink.endM : 0;
    if (startM === 0 && endM === 0) return;
    if (lengthM + startM + endM < 0.02) return;
    trims.set(wall.id, { startM, endM });
  });
  joints.sort((first, second) => first.wallId.localeCompare(second.wallId) || first.end.localeCompare(second.end) || first.otherWallId.localeCompare(second.otherWallId));
  return { trims, joints };
}

/**
 * Adjusts a solid interval [startOffsetM, endOffsetM] of a wall whose authored length is
 * `lengthM`: only intervals touching the wall ends are moved.
 */
export function trimSolidInterval(
  startOffsetM: number,
  endOffsetM: number,
  lengthM: number,
  trim: WallEndTrim | undefined,
): { startOffsetM: number; endOffsetM: number } {
  if (!trim) return { startOffsetM, endOffsetM };
  const epsilon = 1e-6;
  return {
    startOffsetM: startOffsetM <= epsilon ? -trim.startM : startOffsetM,
    endOffsetM: endOffsetM >= lengthM - epsilon ? lengthM + trim.endM : endOffsetM,
  };
}

/** Point on the wall centreline at a (possibly negative or beyond-length) station. */
export function wallPointAt(wall: Wall, stationM: number): Point {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const lengthM = Math.hypot(dx, dy) || 1;
  return { x: wall.start.x + (dx / lengthM) * stationM, y: wall.start.y + (dy / lengthM) * stationM };
}
