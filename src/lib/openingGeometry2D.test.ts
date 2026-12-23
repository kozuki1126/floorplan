import { describe, expect, it } from 'vitest';
import type { Opening, Point, Wall } from '../types';
import {
  buildOpeningPlanGeometry,
  createWallPlanFrame,
  placeOpeningOnWall,
  resolveOpeningPlanSemantics,
  splitWallAtOpenings,
  type HostedOpeningPlanInput,
} from './openingGeometry2D';

const horizontalWall: Wall = {
  id: 'wall-main',
  name: '主間仕切',
  levelId: 'level-ground',
  start: { x: 0, y: 0 },
  end: { x: 4, y: 0 },
  thickness: 0.12,
  height: 2.7,
  baseOffset: 0,
  phase: 'new',
  locked: false,
};

function opening(patch: Partial<HostedOpeningPlanInput> = {}): HostedOpeningPlanInput {
  return {
    id: 'opening-main',
    name: '主扉',
    kind: 'door',
    hostWallId: horizontalWall.id,
    offset: 2,
    width: 1,
    height: 2.1,
    sillHeight: 0,
    handing: 'left',
    operation: 'swing-in',
    ...patch,
  };
}

function expectPoint(actual: Point, expected: Point): void {
  expect(actual.x).toBeCloseTo(expected.x, 8);
  expect(actual.y).toBeCloseTo(expected.y, 8);
}

describe('wall/opening construction geometry', () => {
  it('creates a normalised wall frame with millimetre dimensions', () => {
    const frame = createWallPlanFrame({ ...horizontalWall, end: { x: 3, y: 4 }, thickness: 0.15 });
    expect(frame).not.toBeNull();
    expect(frame?.lengthM).toBe(5);
    expect(frame?.lengthMm).toBe(5000);
    expect(frame?.thicknessMm).toBe(150);
    expectPoint(frame!.tangent, { x: 0.6, y: 0.8 });
    expectPoint(frame!.normal, { x: -0.8, y: 0.6 });
  });

  it('rejects degenerate/non-finite walls and openings that do not belong to the wall', () => {
    expect(createWallPlanFrame({ ...horizontalWall, end: { ...horizontalWall.start } })).toBeNull();
    expect(createWallPlanFrame({ ...horizontalWall, end: { x: Number.NaN, y: 0 } })).toBeNull();
    expect(placeOpeningOnWall(horizontalWall, opening({ hostWallId: 'another-wall' }))).toBeNull();
    expect(placeOpeningOnWall(horizontalWall, opening({ width: 0 }))).toBeNull();
    expect(placeOpeningOnWall(horizontalWall, opening({ width: -1 }))).toBeNull();
  });

  it('clamps an oversized/off-wall opening while preserving its requested schedule width', () => {
    const placement = placeOpeningOnWall(horizontalWall, opening({ offset: 99, width: 6 }));
    expect(placement).not.toBeNull();
    expect(placement?.requestedWidthMm).toBe(6000);
    expect(placement?.placedWidthMm).toBe(4000);
    expect(placement?.startOffsetMm).toBe(0);
    expect(placement?.endOffsetMm).toBe(4000);
    expectPoint(placement!.start, { x: 0, y: 0 });
    expectPoint(placement!.end, { x: 4, y: 0 });
  });

  it('splits both wall faces and centreline at a real passage void', () => {
    const result = splitWallAtOpenings(horizontalWall, [opening({ id: 'passage', kind: 'passage', width: 1, operation: 'none' })]);
    expect(result).not.toBeNull();
    expect(result?.cuts).toHaveLength(1);
    expect(result?.cuts[0]).toMatchObject({ openingIds: ['passage'], startOffsetMm: 1500, endOffsetMm: 2500, lengthMm: 1000 });
    expect(result?.solids.map((solid) => [solid.startOffsetMm, solid.endOffsetMm])).toEqual([[0, 1500], [2500, 4000]]);
    expectPoint(result!.solids[0].negativeFace.start, { x: 0, y: -0.06 });
    expectPoint(result!.solids[0].positiveFace.end, { x: 1.5, y: 0.06 });
    expectPoint(result!.solids[1].centerline.start, { x: 2.5, y: 0 });
  });

  it('unions overlapping/touching cuts and ignores openings hosted by other walls', () => {
    const result = splitWallAtOpenings(horizontalWall, [
      opening({ id: 'a', offset: 1.5, width: 1 }),
      opening({ id: 'b', offset: 2.4, width: 1 }),
      opening({ id: 'other', hostWallId: 'other-wall', offset: 3.5, width: 1 }),
    ]);
    expect(result?.cuts).toHaveLength(1);
    expect(result?.cuts[0].openingIds).toEqual(['a', 'b']);
    expect(result?.cuts[0].startOffsetMm).toBe(1000);
    expect(result?.cuts[0].endOffsetMm).toBe(2900);
    expect(result?.solids.map((solid) => solid.lengthMm)).toEqual([1000, 1100]);
  });

  it('preserves geometry on a reversed diagonal wall rather than assuming X/Y alignment', () => {
    const diagonal: Wall = { ...horizontalWall, id: 'diagonal', start: { x: 4, y: 4 }, end: { x: 1, y: 0 } };
    const hosted = opening({ hostWallId: diagonal.id, offset: 2, width: 1 });
    const placement = placeOpeningOnWall(diagonal, hosted);
    expect(placement?.startOffsetMm).toBe(1500);
    expect(placement?.endOffsetMm).toBe(2500);
    expectPoint(placement!.start, { x: 3.1, y: 2.8 });
    expectPoint(placement!.end, { x: 2.5, y: 2 });
    const split = splitWallAtOpenings(diagonal, [hosted]);
    expect(split?.solids.map((solid) => solid.lengthMm)).toEqual([1500, 2500]);
  });
});

describe('backward-compatible opening semantics', () => {
  it('defaults an old door with no handing/operation/opensToward to left, swing-in and N+', () => {
    const legacy = opening({ handing: undefined, operation: undefined });
    const semantics = resolveOpeningPlanSemantics(legacy);
    expect(semantics).toEqual({
      variant: 'single',
      handing: 'left',
      operation: 'swing-in',
      opensToward: 'positive-normal',
      normalSign: 1,
      leafCount: 1,
    });
  });

  it('maps legacy swing-out to N- but lets an explicit opensToward override it', () => {
    expect(resolveOpeningPlanSemantics(opening({ operation: 'swing-out' })).opensToward).toBe('negative-normal');
    expect(resolveOpeningPlanSemantics(opening({ operation: 'swing-out', opensToward: 'positive-normal' })).opensToward).toBe('positive-normal');
  });

  it('normalises stale kind/operation combinations before drafting', () => {
    expect(resolveOpeningPlanSemantics(opening({ kind: 'passage', operation: 'swing-out' })).operation).toBe('none');
    expect(resolveOpeningPlanSemantics(opening({ kind: 'window', operation: 'swing-in' })).operation).toBe('fixed');
    expect(resolveOpeningPlanSemantics(opening({ kind: 'window', operation: 'sliding' })).operation).toBe('sliding');
  });

  it('accepts the current required Opening type without adaptation', () => {
    const current: Opening = {
      id: 'typed-opening',
      name: '現行型扉',
      kind: 'door',
      hostWallId: horizontalWall.id,
      offset: 2,
      width: 0.9,
      height: 2.1,
      sillHeight: 0,
      handing: 'right',
      operation: 'swing-in',
      locked: false,
    };
    expect(buildOpeningPlanGeometry(horizontalWall, current)?.semantics.handing).toBe('right');
  });
});

describe('construction-plan opening symbols', () => {
  it('generates a single left-hung leaf body, exact quarter arc and mm tag', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening());
    expect(geometry).not.toBeNull();
    expect(geometry?.semantics.variant).toBe('single');
    expect(geometry?.jambBodies).toHaveLength(2);
    expect(geometry?.closedLeafCenterlines).toHaveLength(1);
    expect(geometry?.leafBodies).toHaveLength(1);
    expect(geometry?.swingArcs).toHaveLength(1);
    expectPoint(geometry!.closedLeafCenterlines[0].start, { x: 1.5, y: 0 });
    expectPoint(geometry!.closedLeafCenterlines[0].end, { x: 2.5, y: 0 });
    expectPoint(geometry!.leafBodies[0].centerline.end, { x: 1.5, y: 1 });
    expect(geometry?.swingArcs[0].radiusMm).toBe(1000);
    expect(geometry?.swingArcs[0].sweepRadians).toBeCloseTo(Math.PI / 2, 8);
    expect(geometry?.swingEnvelopes[0].at(0)).toEqual(geometry?.swingEnvelopes[0].at(-1));
    expect(geometry?.tag).toMatchObject({
      typeCode: 'D-S', handingCode: 'L', opensTowardCode: 'N+', nominalWidthMm: 1000,
      placedWidthMm: 1000, heightMm: 2100, sillHeightMm: 0, leafWidthsMm: [1000],
      dimensionText: 'W1000×H2100', labelText: 'D-S-L-N+ W1000×H2100',
    });
  });

  it('places a right-hung swing-out leaf on the negative wall normal', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({ handing: 'right', operation: 'swing-out' }));
    expectPoint(geometry!.closedLeafCenterlines[0].start, { x: 2.5, y: 0 });
    expectPoint(geometry!.closedLeafCenterlines[0].end, { x: 1.5, y: 0 });
    expectPoint(geometry!.leafBodies[0].centerline.end, { x: 2.5, y: -1 });
    expect(geometry?.tag.opensTowardCode).toBe('N-');
  });

  it('generates two equal door leaves, two arcs and an active-leaf handing code', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({ width: 1.8, leafCount: 2, handing: 'right' }));
    expect(geometry?.semantics).toMatchObject({ variant: 'double', leafCount: 2, handing: 'right' });
    expect(geometry?.closedLeafCenterlines).toHaveLength(2);
    expect(geometry?.leafBodies).toHaveLength(2);
    expect(geometry?.swingArcs).toHaveLength(2);
    expect(geometry?.swingArcs.map((arc) => arc.radiusMm)).toEqual([900, 900]);
    expect(geometry?.swingArcs.map((arc) => Math.sign(arc.sweepRadians)).sort()).toEqual([-1, 1]);
    expect(geometry?.tag).toMatchObject({ typeCode: 'D-D', handingCode: 'R', leafWidthsMm: [900, 900] });
  });

  it('generates the backward-compatible two-panel sliding symbol with tracks and arrows', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({ operation: 'sliding', width: 1.8 }));
    expect(geometry?.semantics).toMatchObject({ variant: 'sliding', leafCount: 2 });
    expect(geometry?.slidingTracks).toHaveLength(2);
    expect(geometry?.slidingPanels).toHaveLength(2);
    expect(geometry?.slidingMotionArrows).toHaveLength(6);
    expect(geometry?.leafBodies).toHaveLength(0);
    expect(geometry?.swingArcs).toHaveLength(0);
    expect(geometry?.tag).toMatchObject({ typeCode: 'D-SL', operationLabelJa: '引違い', leafWidthsMm: [900, 900] });
  });

  it('also supports an explicit single sliding panel and handing direction', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({ operation: 'sliding', leafCount: 1, handing: 'left' }));
    expect(geometry?.semantics.leafCount).toBe(1);
    expect(geometry?.slidingPanels).toHaveLength(1);
    expect(geometry?.slidingMotionArrows).toHaveLength(3);
    expect(geometry?.slidingPanels[0].centerline.start.y).toBeGreaterThan(0);
    expect(geometry?.tag.operationLabelJa).toBe('片引き');
  });

  it('keeps a passage as a true wall void with jambs but no door/window body', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({ kind: 'passage', operation: undefined, width: 1.2 }));
    expect(geometry?.semantics).toMatchObject({ variant: 'passage', operation: 'none', leafCount: 0 });
    expect(geometry?.jambBodies).toHaveLength(2);
    expect(geometry?.leafBodies).toHaveLength(0);
    expect(geometry?.swingArcs).toHaveLength(0);
    expect(geometry?.slidingPanels).toHaveLength(0);
    expect(geometry?.glazingLines).toHaveLength(0);
    expect(geometry?.tag).toMatchObject({ typeCode: 'P', nominalWidthMm: 1200, operationLabelJa: '通路開口' });
  });

  it('generates a three-line window symbol and sill-aware schedule tag', () => {
    const geometry = buildOpeningPlanGeometry(horizontalWall, opening({
      kind: 'window', operation: undefined, width: 1.6, height: 1.2, sillHeight: 0.9,
    }));
    expect(geometry?.semantics).toMatchObject({ variant: 'window', operation: 'fixed', leafCount: 0 });
    expect(geometry?.glazingLines.map((line) => line.role)).toEqual([
      'window-glazing-negative', 'window-glazing-center', 'window-glazing-positive',
    ]);
    expect(geometry?.leafBodies).toHaveLength(0);
    expect(geometry?.tag).toMatchObject({
      typeCode: 'W-FIX', nominalWidthMm: 1600, heightMm: 1200, sillHeightMm: 900,
      dimensionText: 'W1600×H1200 / SL900',
    });
  });

  it('does not mutate wall or opening inputs while applying custom drafting dimensions', () => {
    const wall = structuredClone(horizontalWall);
    const hosted = opening();
    const beforeWall = structuredClone(wall);
    const beforeOpening = structuredClone(hosted);
    const geometry = buildOpeningPlanGeometry(wall, hosted, {
      frameFaceWidthMm: 30,
      frameProjectionMm: 15,
      doorLeafThicknessMm: 42,
      arcSteps: 8,
    });
    expect(geometry?.jambBodies.every((body) => body.thicknessMm === 30)).toBe(true);
    expect(geometry?.leafBodies[0].thicknessMm).toBe(42);
    expect(geometry?.swingArcs[0].points).toHaveLength(9);
    expect(wall).toEqual(beforeWall);
    expect(hosted).toEqual(beforeOpening);
  });
});
