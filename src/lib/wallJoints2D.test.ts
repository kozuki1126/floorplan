import { describe, expect, it } from 'vitest';
import type { Wall } from '../types';
import { splitWallAtOpenings } from './openingGeometry2D';
import { resolveWallJoints, trimSolidInterval } from './wallJoints2D';

function wall(id: string, start: [number, number], end: [number, number], thickness = 0.12): Wall {
  return {
    id,
    name: id,
    start: { x: start[0], y: start[1] },
    end: { x: end[0], y: end[1] },
    thickness,
    height: 2.8,
    baseOffset: 0,
    materialId: 'mat-wall',
    phase: 'new',
  } as Wall;
}

/** Axis-aligned body rectangle of a trimmed horizontal/vertical wall. */
function body(target: Wall, trim?: { startM: number; endM: number }) {
  const length = Math.hypot(target.end.x - target.start.x, target.end.y - target.start.y);
  const { startOffsetM, endOffsetM } = trimSolidInterval(0, length, length, trim);
  const ux = (target.end.x - target.start.x) / length;
  const uy = (target.end.y - target.start.y) / length;
  const a = { x: target.start.x + ux * startOffsetM, y: target.start.y + uy * startOffsetM };
  const b = { x: target.start.x + ux * endOffsetM, y: target.start.y + uy * endOffsetM };
  const half = target.thickness / 2;
  return {
    minX: Math.min(a.x, b.x) - Math.abs(uy) * half,
    maxX: Math.max(a.x, b.x) + Math.abs(uy) * half,
    minY: Math.min(a.y, b.y) - Math.abs(ux) * half,
    maxY: Math.max(a.y, b.y) + Math.abs(ux) * half,
  };
}

function covered(point: { x: number; y: number }, rects: ReturnType<typeof body>[]): number {
  return rects.filter((rect) => point.x > rect.minX && point.x < rect.maxX && point.y > rect.minY && point.y < rect.maxY).length;
}

describe('wall joints', () => {
  it('closes an L-corner: the outside corner is filled and the inside is not double-covered', () => {
    const horizontal = wall('a-horizontal', [0, 0], [4, 0], 0.12);
    const vertical = wall('b-vertical', [4, 0], [4, 3], 0.2);
    const { trims, joints } = resolveWallJoints([vertical, horizontal]);
    expect(trims.get('a-horizontal')).toEqual({ startM: 0, endM: 0.1 });
    expect(trims.get('b-vertical')!.startM).toBeCloseTo(-0.06);
    expect(joints.map((joint) => joint.kind)).toEqual(['corner-through', 'corner-butt']);
    const rects = [body(horizontal, trims.get('a-horizontal')), body(vertical, trims.get('b-vertical'))];
    // Outside corner quadrant (x > 4, y < 0) was the notch before joining.
    expect(covered({ x: 4.05, y: -0.03 }, rects)).toBe(1);
    // Inside corner square is covered exactly once (no coplanar overlap).
    expect(covered({ x: 3.95, y: 0.03 }, rects)).toBe(1);
    expect(covered({ x: 4.05, y: 0.03 }, rects)).toBe(1);
  });

  it('butts a T-junction onto the through wall face', () => {
    const through = wall('through', [0, 0], [6, 0], 0.2);
    const stem = wall('stem', [3, 0], [3, 2.5], 0.1);
    const { trims } = resolveWallJoints([through, stem]);
    expect(trims.has('through')).toBe(false);
    expect(trims.get('stem')).toEqual({ startM: -0.1, endM: 0 });
  });

  it('leaves collinear continuations and unrelated walls untouched and is order independent', () => {
    const first = wall('first', [0, 0], [3, 0]);
    const second = wall('second', [3, 0], [6, 0]);
    const away = wall('away', [10, 10], [12, 10]);
    expect(resolveWallJoints([first, second, away]).trims.size).toBe(0);
    const square = [
      wall('s1', [0, 0], [5, 0]), wall('s2', [5, 0], [5, 4]), wall('s3', [5, 4], [0, 4]), wall('s4', [0, 4], [0, 0]),
    ];
    const forward = resolveWallJoints(square);
    const reversed = resolveWallJoints([...square].reverse());
    expect([...reversed.trims.entries()].sort()).toEqual([...forward.trims.entries()].sort());
    expect(forward.joints).toHaveLength(8);
  });

  it('ignores walls on non-overlapping vertical ranges', () => {
    const lower = wall('lower', [0, 0], [4, 0]);
    const upper = { ...wall('upper', [4, 0], [4, 3]), baseOffset: 3 } as Wall;
    expect(resolveWallJoints([lower, upper]).trims.size).toBe(0);
  });

  it('moves only end-touching solids when splitting at openings', () => {
    const host = wall('host', [0, 0], [4, 0], 0.12);
    const split = splitWallAtOpenings(host, [{ id: 'door', hostWallId: 'host', kind: 'door', offset: 2, width: 0.9, height: 2.1, sillHeight: 0 } as never], {
      endTrim: { startM: 0.1, endM: -0.05 },
    })!;
    expect(split.solids).toHaveLength(2);
    expect(split.solids[0]!.startOffsetM).toBeCloseTo(-0.1);
    expect(split.solids[0]!.endOffsetM).toBeCloseTo(1.55);
    expect(split.solids[1]!.startOffsetM).toBeCloseTo(2.45);
    expect(split.solids[1]!.endOffsetM).toBeCloseTo(3.95);
    expect(split.solids[0]!.centerline.start.x).toBeCloseTo(-0.1);
  });
});
