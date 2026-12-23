import { describe, expect, it } from 'vitest';
import { createOpening, createWall } from '../data/architecture';
import { createDefaultProject } from '../data/templates';
import type { StoreProject, Zone } from '../types';
import {
  buildExteriorShellSegments2D,
  deriveExteriorOpeningPlans2D,
  deriveStorefrontPlan2D,
  hasAxisAlignedShell,
  hasRectangularFrontShell,
} from './storefrontPlan2D';

function exteriorZone(
  project: StoreProject,
  kind: 'entrance' | 'receiving',
  overrides: Partial<Zone> = {},
): Zone {
  return {
    id: `${kind}-zone`,
    name: kind === 'entrance' ? '正面入口' : '搬入口',
    kind,
    levelId: 'level_ground',
    x: 2,
    y: project.depth - 1.2,
    width: 2,
    depth: 1.2,
    color: '#d9c7a6',
    locked: false,
    required: true,
    notes: '',
    ...overrides,
  };
}

describe('derived exterior opening plan geometry', () => {
  it('derives a transient two-panel storefront and follows entrance edits', () => {
    const project = createDefaultProject('retail');
    const zone = exteriorZone(project, 'entrance');
    const plans = deriveExteriorOpeningPlans2D({ project, zones: [zone], walls: [], openings: [] });
    const plan = plans[0];

    expect(plan).toEqual(expect.objectContaining({ source: 'derived', role: 'entrance', zoneId: zone.id, mark: 'E01' }));
    expect(plan.gap).toEqual(expect.objectContaining({
      startCoordinate: 2,
      endCoordinate: 4,
      width: 2,
      start: { x: 2, y: project.depth },
      end: { x: 4, y: project.depth },
    }));
    expect(plan.wall.start).toEqual({ x: project.frontage, y: project.depth });
    expect(plan.wall.end).toEqual({ x: 0, y: project.depth });
    expect(plan.opening).toEqual(expect.objectContaining({ name: '自動引戸', operation: 'sliding', leafCount: 2, width: 2 }));
    expect(plan.geometry.slidingTracks).toHaveLength(2);
    expect(plan.geometry.slidingPanels).toHaveLength(2);
    expect(plan.geometry.slidingMotionArrows).toHaveLength(6);
    expect(buildExteriorShellSegments2D(project, plans).filter((segment) => segment.role === 'storefront-shell-solid')).toHaveLength(2);

    const moved = deriveStorefrontPlan2D({ project, zones: [exteriorZone(project, 'entrance', { x: 4 })] });
    expect(moved?.gap).toEqual(expect.objectContaining({ startCoordinate: 4, endCoordinate: 6, width: 2 }));
    expect(moved?.opening.id).toBe(plan.opening.id);
  });

  it('supports an L-shaped orthogonal shell, prefers its front edge, and clamps away from corners', () => {
    const base = createDefaultProject('retail');
    const project: StoreProject = {
      ...base,
      frontage: 10,
      depth: 8,
      shellPolygon: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 8 },
        { x: 6, y: 8 },
        { x: 6, y: 5 },
        { x: 0, y: 5 },
      ],
    };
    const entrance = exteriorZone(project, 'entrance', { x: 9.5, y: 6.8, width: 0.5, depth: 1.2 });
    const plan = deriveStorefrontPlan2D({ project, zones: [entrance] });

    expect(hasAxisAlignedShell(project)).toBe(true);
    expect(hasRectangularFrontShell(project)).toBe(false);
    expect(plan?.gap.start.y).toBe(8);
    expect(plan?.gap.end.y).toBe(8);
    expect(plan?.gap.endCoordinate).toBeCloseTo(9.85, 8);
    expect(plan?.gap.width).toBeCloseTo(1.2, 8);
    expect(buildExteriorShellSegments2D(project, plan ? [plan] : [])).toHaveLength(7);
  });

  it('keeps disjoint U-shaped zone contacts separate instead of cutting through the recessed bay', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 12,
      depth: 10,
      shellPolygon: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
    };
    const entrance: Zone = {
      ...exteriorZone(project, 'entrance', { id: 'u-entry', x: 2, y: 8, width: 4, depth: 2 }),
      polygon: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 3, y: 2 },
        { x: 3, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 },
      ],
    };
    const plan = deriveStorefrontPlan2D({ project, zones: [entrance] });

    expect(plan).toEqual(expect.objectContaining({ mark: 'E01' }));
    expect(plan?.gap.width).toBeCloseTo(1.2, 8);
    expect(plan!.gap.endCoordinate - plan!.gap.startCoordinate).toBeCloseTo(1.2, 8);
    expect(plan!.gap.endCoordinate < 3.6 || plan!.gap.startCoordinate > 4.4).toBe(true);
    expect(buildExteriorShellSegments2D(project, [plan!]).filter((segment) => segment.shellEdgeIndex === 2)).toHaveLength(2);
  });

  it('places a side entrance correctly on a negative-direction vertical shell edge', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 8 };
    const sideEntrance = exteriorZone(project, 'entrance', { x: 0, y: 2, width: 1.2, depth: 2 });
    const plan = deriveStorefrontPlan2D({ project, zones: [sideEntrance] });

    expect(plan?.wall.start).toEqual({ x: 0, y: project.depth });
    expect(plan?.wall.end).toEqual({ x: 0, y: 0 });
    expect(plan?.opening.offset).toBeCloseTo(project.depth - 3, 8);
    expect(plan?.gap.startCoordinate).toBeCloseTo(2, 8);
    expect(plan?.gap.endCoordinate).toBeCloseTo(4, 8);
    expect(plan?.gap.start.x).toBe(0);
    expect(plan?.gap.end.x).toBe(0);
    expect(plan?.geometry.placement.center).toEqual({ x: 0, y: 3 });
  });

  it('adds an R01 service slider for an exterior receiving zone while entrance keeps frontage priority', () => {
    const project = { ...createDefaultProject('supermarket'), frontage: 12, depth: 10 };
    const entrance = exteriorZone(project, 'entrance', { x: 5, y: 8.8, width: 2, depth: 1.2 });
    const receiving = exteriorZone(project, 'receiving', { x: 1, y: 0, width: 2.4, depth: 1.4 });
    const plans = deriveExteriorOpeningPlans2D({ project, zones: [receiving, entrance] });
    const entryPlan = plans.find((plan) => plan.role === 'entrance');
    const receivingPlan = plans.find((plan) => plan.role === 'receiving');

    expect(entryPlan).toEqual(expect.objectContaining({ mark: 'E01' }));
    expect(entryPlan?.gap.start.y).toBe(project.depth);
    expect(receivingPlan).toEqual(expect.objectContaining({ mark: 'R01' }));
    expect(receivingPlan?.opening).toEqual(expect.objectContaining({ name: '搬入口サービス引戸', operation: 'sliding', leafCount: 2 }));
    expect(receivingPlan?.gap.start.y).toBe(0);
    expect(receivingPlan?.geometry.slidingPanels).toHaveLength(2);
  });

  it('returns no plan without an exterior zone but keeps a horizontal frontage when another shell edge is diagonal', () => {
    const project = createDefaultProject('retail');
    const nonOrthogonal: StoreProject = {
      ...project,
      shellPolygon: [
        { x: 0, y: 0 },
        { x: project.frontage, y: 0 },
        { x: project.frontage - 1.5, y: project.depth },
        { x: 0, y: project.depth },
      ],
    };

    expect(hasRectangularFrontShell(project)).toBe(true);
    expect(hasAxisAlignedShell(nonOrthogonal)).toBe(false);
    expect(deriveExteriorOpeningPlans2D({ project, zones: [] })).toEqual([]);
    const plan = deriveStorefrontPlan2D({ project: nonOrthogonal, zones: [exteriorZone(nonOrthogonal, 'entrance')] });
    expect(plan).toEqual(expect.objectContaining({ mark: 'E01', role: 'entrance' }));
    expect(plan?.gap.start.y).toBe(nonOrthogonal.depth);
    expect(plan?.gap.end.y).toBe(nonOrthogonal.depth);
    expect(buildExteriorShellSegments2D(nonOrthogonal, plan ? [plan] : []).filter((segment) => segment.shellEdgeIndex === 2)).toHaveLength(2);
  });

  it('derives E01 and R01 on horizontal and sloped trapezoid edges with station-based physical splits', () => {
    const project: StoreProject = {
      ...createDefaultProject('supermarket'),
      frontage: 12,
      depth: 10,
      shellPolygon: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 12, y: 10 },
        { x: 0, y: 10 },
      ],
    };
    const slopedEdgeLength = Math.hypot(2, 10);
    const tangent = { x: 2 / slopedEdgeLength, y: 10 / slopedEdgeLength };
    const inward = { x: -tangent.y, y: tangent.x };
    const pointAt = (station: number) => ({ x: 10 + tangent.x * station, y: tangent.y * station });
    const contactStart = pointAt(3);
    const contactEnd = pointAt(5.4);
    const receiving: Zone = {
      ...exteriorZone(project, 'receiving', { id: 'sloped-receiving', x: 0, y: 0, width: 12, depth: 10 }),
      polygon: [
        contactStart,
        contactEnd,
        { x: contactEnd.x + inward.x * 1.2, y: contactEnd.y + inward.y * 1.2 },
        { x: contactStart.x + inward.x * 1.2, y: contactStart.y + inward.y * 1.2 },
      ],
    };
    const entrance = exteriorZone(project, 'entrance', { id: 'trapezoid-entry', x: 3, y: 8.5, width: 2, depth: 1.5 });
    const plans = deriveExteriorOpeningPlans2D({ project, zones: [receiving, entrance] });
    const entryPlan = plans.find((plan) => plan.mark === 'E01');
    const receivingPlan = plans.find((plan) => plan.mark === 'R01');

    expect(hasAxisAlignedShell(project)).toBe(false);
    expect(entryPlan?.gap).toEqual(expect.objectContaining({ shellEdgeIndex: 2, startCoordinate: 3, endCoordinate: 5, width: 2 }));
    expect(receivingPlan).toEqual(expect.objectContaining({ role: 'receiving', source: 'derived' }));
    expect(receivingPlan?.gap.shellEdgeIndex).toBe(1);
    expect(receivingPlan?.gap.startStation).toBeCloseTo(3, 8);
    expect(receivingPlan?.gap.endStation).toBeCloseTo(5.4, 8);
    expect(receivingPlan?.gap.start.x).toBeCloseTo(contactStart.x, 8);
    expect(receivingPlan?.gap.start.y).toBeCloseTo(contactStart.y, 8);
    expect(receivingPlan?.gap.end.x).toBeCloseTo(contactEnd.x, 8);
    expect(receivingPlan?.gap.end.y).toBeCloseTo(contactEnd.y, 8);

    const segments = buildExteriorShellSegments2D(project, plans);
    expect(segments).toHaveLength(6);
    const slopedSolids = segments.filter((segment) => segment.shellEdgeIndex === 1);
    expect(slopedSolids).toHaveLength(2);
    expect(slopedSolids[0].start).toEqual({ x: 10, y: 0 });
    expect(slopedSolids[0].end.x).toBeCloseTo(contactStart.x, 8);
    expect(slopedSolids[0].end.y).toBeCloseTo(contactStart.y, 8);
    expect(slopedSolids[1].start.x).toBeCloseTo(contactEnd.x, 8);
    expect(slopedSolids[1].start.y).toBeCloseTo(contactEnd.y, 8);
    expect(slopedSolids[1].end).toEqual({ x: 12, y: 10 });

    const slopedEntrance = deriveStorefrontPlan2D({
      project,
      zones: [{ ...receiving, id: 'sloped-entry', kind: 'entrance', name: '斜辺入口' }],
    });
    expect(slopedEntrance).toEqual(expect.objectContaining({ mark: 'E01', role: 'entrance' }));
    expect(slopedEntrance?.gap.shellEdgeIndex).toBe(1);
    expect(slopedEntrance?.gap.startStation).toBeCloseTo(3, 8);
    expect(slopedEntrance?.gap.endStation).toBeCloseTo(5.4, 8);
  });

  it('reuses an authored exterior opening and suppresses derivation behind an authored solid wall', () => {
    const project = createDefaultProject('retail');
    const zone = exteriorZone(project, 'entrance');
    const wall = {
      ...createWall(project, { x: 0, y: project.depth }, { x: project.frontage, y: project.depth }, zone.levelId),
      id: 'authored-front-wall',
    };
    const opening = {
      ...createOpening(wall, 'door'),
      id: 'authored-front-opening',
      offset: zone.x + zone.width / 2,
      width: zone.width,
      operation: 'sliding' as const,
      leafCount: 2 as const,
    };
    const authored = deriveStorefrontPlan2D({ project, zones: [zone], walls: [wall], openings: [opening] });

    expect(authored).toEqual(expect.objectContaining({ source: 'authored', wall, opening }));
    expect(authored?.gap).toEqual(expect.objectContaining({ startCoordinate: zone.x, endCoordinate: zone.x + zone.width }));
    expect(deriveStorefrontPlan2D({ project, zones: [zone], walls: [wall], openings: [] })).toBeNull();
  });

  it('derives a courtyard opening on the exact v4 ring and segments every multi-region boundary', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 16,
      depth: 10,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'multi-set',
          regions: [
            {
              id: 'main-region',
              outer: { id: 'main-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] },
              holes: [{ id: 'main-courtyard', points: [{ x: 3, y: 2 }, { x: 3, y: 6 }, { x: 7, y: 6 }, { x: 7, y: 2 }] }],
            },
            {
              id: 'annex-region',
              outer: { id: 'annex-outer', points: [{ x: 12, y: 1 }, { x: 16, y: 1 }, { x: 16, y: 5 }, { x: 12, y: 5 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [],
      },
    };
    const courtyardEntrance = exteriorZone(project, 'entrance', {
      id: 'courtyard-entry', x: 4, y: 1, width: 2, depth: 1, levelId: 'level_ground',
    });
    const first = deriveExteriorOpeningPlans2D({
      project, zones: [courtyardEntrance], levelId: 'level_ground',
    });
    const reordered: StoreProject = structuredClone(project);
    reordered.footprint!.base.regions.reverse();
    reordered.footprint!.base.regions.find((region) => region.id === 'main-region')!.holes[0].points.reverse();
    const second = deriveExteriorOpeningPlans2D({
      project: reordered, zones: [courtyardEntrance], levelId: 'level_ground',
    });

    expect(first).toHaveLength(1);
    expect(second).toEqual(first);
    expect(first[0].gap).toMatchObject({
      footprintSetId: 'multi-set',
      regionId: 'main-region',
      ringId: 'main-courtyard',
      ringRole: 'courtyard',
      start: { x: 4, y: 2 },
      end: { x: 6, y: 2 },
      width: 2,
    });
    expect(first[0].gap.boundaryEdgeId).toMatch(/^facade-edge-/);
    const segments = buildExteriorShellSegments2D(project, first, 'level_ground');
    expect(segments).toHaveLength(13);
    expect(segments.filter((segment) => segment.ringRole === 'courtyard')).toHaveLength(5);
    expect(new Set(segments.map((segment) => segment.regionId))).toEqual(new Set(['main-region', 'annex-region']));
    expect(segments.every((segment) => segment.boundaryEdgeId.length > 0)).toBe(true);
  });

  it('resolves the requested level override and fails closed instead of using a legacy single ring', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      shellPolygon: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 20 }, { x: 0, y: 20 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base-set',
          regions: [{
            id: 'base-region',
            outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }] },
            holes: [],
          }],
        },
        levelOverrides: [{
          id: 'upper-override',
          levelId: 'upper',
          footprint: {
            id: 'upper-set',
            regions: [{
              id: 'upper-region',
              sourceRegionId: 'base-region',
              outer: { id: 'upper-outer', points: [{ x: 20, y: 2 }, { x: 26, y: 2 }, { x: 26, y: 8 }, { x: 20, y: 8 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const upperEntrance = exteriorZone(project, 'entrance', {
      id: 'upper-entry', levelId: 'upper', x: 22, y: 7, width: 2, depth: 1,
    });
    const upper = deriveExteriorOpeningPlans2D({ project, zones: [upperEntrance], levelId: 'upper' });
    expect(upper).toHaveLength(1);
    expect(upper[0].gap).toMatchObject({
      footprintSetId: 'upper-set', regionId: 'upper-region', ringId: 'upper-outer', ringRole: 'outer',
      start: { x: 22, y: 8 }, end: { x: 24, y: 8 },
    });
    expect(buildExteriorShellSegments2D(project, upper, 'upper')).toHaveLength(5);

    const invalid = structuredClone(project);
    invalid.footprint!.base.regions[0].outer.points = [
      { x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 },
    ];
    expect(deriveExteriorOpeningPlans2D({ project: invalid, zones: [upperEntrance], levelId: 'upper' })).toEqual([]);
    expect(buildExteriorShellSegments2D(invalid, [], 'upper')).toEqual([]);
  });
});
