import { describe, expect, it } from 'vitest';
import type { Level, Opening, StoreProject, Wall } from '../types';
import { createDefaultProject } from '../data/templates';
import {
  createFacadeEdgeId,
  createFacadeEdgeSignature,
  deriveFacadeDesign,
  facadeStoreyRoleForLevel,
} from './facadeDesign';

const level: Level = {
  id: 'level_ground',
  name: 'Ground',
  elevation: 0,
  height: 2.7,
  locked: false,
};

function wall(
  id: string,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Wall {
  return {
    id,
    name: id,
    levelId: level.id,
    start,
    end,
    thickness: 0.16,
    height: 2.7,
    baseOffset: 0,
    phase: 'new',
    locked: false,
  };
}

function opening(
  id: string,
  hostWallId: string,
  offset: number,
  width: number,
  kind: Opening['kind'] = 'window',
): Opening {
  return {
    id,
    name: id,
    kind,
    hostWallId,
    offset,
    width,
    height: kind === 'window' ? 1.2 : 2.1,
    sillHeight: kind === 'window' ? 0.9 : 0,
    handing: 'left',
    operation: kind === 'window' ? 'fixed' : 'sliding',
    leafCount: kind === 'door' ? 2 : undefined,
    locked: false,
  };
}

function rectangularSource() {
  const project = createDefaultProject('restaurant');
  const facadeWall = wall('wall-front', { x: 0, y: project.depth }, { x: project.frontage, y: project.depth });
  return {
    project,
    walls: [facadeWall],
    openings: [
      opening('window-front', facadeWall.id, 2, 1.2),
      opening('door-front', facadeWall.id, 6.5, 1.8, 'door'),
    ],
  };
}

describe('facade design derivation', () => {
  it('uses one deterministic storey-role contract and rejects ground-floor-only facade proposals above the base', () => {
    const lower = { ...level, id: 'level-lower', elevation: -0.5 };
    const middle = { ...level, id: 'level-middle', elevation: 3.2 };
    const upper = { ...level, id: 'level-upper', elevation: 6.4 };
    const shuffled = [upper, lower, middle];

    expect(facadeStoreyRoleForLevel(shuffled, lower.id)).toBe('base');
    expect(facadeStoreyRoleForLevel(shuffled, middle.id)).toBe('middle');
    expect(facadeStoreyRoleForLevel(shuffled, upper.id)).toBe('top');
    expect(facadeStoreyRoleForLevel([upper], upper.id)).toBe('base');

    const project = createDefaultProject('retail');
    const baseResult = deriveFacadeDesign({ project, level: lower, walls: [], openings: [], storeyRole: 'base' });
    const topResult = deriveFacadeDesign({ project, level: upper, walls: [], openings: [], storeyRole: 'top' });
    expect(baseResult.ok).toBe(true);
    expect(topResult.ok).toBe(true);
    if (!baseResult.ok || !topResult.ok) return;

    expect(topResult.design.storeyRole).toBe('top');
    expect(topResult.design.primaryFacadeElevation.awning).toEqual(expect.objectContaining({
      enabled: false,
      reason: 'non-base-storey',
    }));
    expect(topResult.design.primaryFacadeElevation.signBand).toEqual(expect.objectContaining({
      enabled: false,
      reason: 'non-base-storey',
    }));
    expect(topResult.design.facadeElevations.every((elevation) => (
      !elevation.plinth.enabled && elevation.plinth.heightMm === 0
    ))).toBe(true);
    expect(topResult.design.revisionKey).not.toBe(baseResult.design.revisionKey);
  });

  it('keeps storefront glazing on the street edge and makes flanks and rear mostly solid', () => {
    const source = rectangularSource();
    const result = deriveFacadeDesign({ ...source, level });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const byOrientation = new Map(result.design.edges.map((edge) => [edge.orientation, edge.id]));
    const glazingFor = (orientation: string) => result.design.facadeElevations
      .find((elevation) => elevation.edgeId === byOrientation.get(orientation as never))!.glazing;
    expect(glazingFor('south')).toMatchObject({ envelopeRole: 'storefront', targetGlazingPermille: 620 });
    expect(glazingFor('east')).toMatchObject({ envelopeRole: 'side', targetGlazingPermille: 200 });
    expect(glazingFor('west')).toMatchObject({ envelopeRole: 'side', targetGlazingPermille: 200 });
    expect(glazingFor('north')).toMatchObject({ envelopeRole: 'rear', targetGlazingPermille: 100 });
    // A lower authored storefront target also lowers any cap it undercuts.
    const lowResult = deriveFacadeDesign({ ...source, level, settings: { targetGlazingRatio: 0.15 } });
    expect(lowResult.ok && lowResult.design.facadeElevations.every((elevation) => elevation.glazing.targetGlazingPermille <= 150)).toBe(true);
  });

  it('derives a millimetre-normalized primary elevation, openings, bays and facade proposals', () => {
    const source = rectangularSource();
    const result = deriveFacadeDesign({ ...source, level });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { design } = result;
    expect(result.issues).toEqual([]);
    expect(design.edges).toHaveLength(4);
    expect(design.primaryFacadeEdge).toMatchObject({
      orientation: 'south',
      bearingMilliDegrees: 180_000,
      lengthMm: Math.round(source.project.frontage * 1_000),
      isFrontage: true,
      isPrimary: true,
    });
    expect(design.primaryFacadeElevation.openings.map((item) => item.sourceOpeningId)).toEqual([
      'door-front',
      'window-front',
    ].sort((a, b) => {
      const first = design.primaryFacadeElevation.openings.find((item) => item.sourceOpeningId === a)!;
      const second = design.primaryFacadeElevation.openings.find((item) => item.sourceOpeningId === b)!;
      return first.startStationMm - second.startStationMm;
    }));
    expect(design.openingProjections.map((item) => item.widthMm).sort((a, b) => a - b)).toEqual([1_200, 1_800]);
    expect(design.openingProjections.every((item) => Number.isInteger(item.startStationMm))).toBe(true);
    expect(design.primaryFacadeElevation.bays.reduce((sum, bay) => sum + bay.widthMm, 0)).toBe(9_000);
    expect(design.primaryFacadeElevation.bays.every((bay) => bay.widthMm <= design.settings.maximumBayWidthMm)).toBe(true);
    expect(design.primaryFacadeElevation.mullions.some((mullion) => mullion.role === 'combined')).toBe(true);
    expect(design.primaryFacadeElevation.signBand).toMatchObject({ enabled: true, heightMm: 500 });
    expect(design.primaryFacadeElevation.awning).toMatchObject({ enabled: true, projectionMm: 900 });
    expect(design.primaryFacadeElevation.plinth).toMatchObject({ enabled: true, heightMm: 320 });
    expect(design.primaryFacadeElevation.glazing).toMatchObject({
      knownGlazingAreaMm2: 1_440_000,
      targetGlazingPermille: 620,
    });
  });

  it('keeps ids and the complete result stable across source ordering, winding and sub-mm noise', () => {
    const first = rectangularSource();
    first.project.shellPolygon = [
      { x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 14 }, { x: 0, y: 14 },
    ];
    const secondProject: StoreProject = {
      ...first.project,
      shellPolygon: [
        { x: 8.9996, y: 13.9996 },
        { x: 8.9996, y: 0.0004 },
        { x: 0.0004, y: 0.0004 },
        { x: 0.0004, y: 13.9996 },
      ],
    };
    const secondWall = wall('wall-front', { x: 0.0004, y: 13.9996 }, { x: 8.9996, y: 13.9996 });
    const secondOpenings = [
      { ...opening('door-front', secondWall.id, 6.5004, 1.8004, 'door') },
      { ...opening('window-front', secondWall.id, 2.0004, 1.2004) },
    ];
    const firstResult = deriveFacadeDesign({ ...first, level });
    const secondResult = deriveFacadeDesign({ project: secondProject, level, walls: [secondWall], openings: secondOpenings });
    expect(firstResult.ok).toBe(true);
    expect(secondResult.ok).toBe(true);
    if (!firstResult.ok || !secondResult.ok) return;
    expect(secondResult.design).toEqual(firstResult.design);
    expect(createFacadeEdgeId(
      level.id,
      firstResult.design.primaryFacadeEdge.regionId,
      firstResult.design.primaryFacadeEdge.outerRingId,
      firstResult.design.primaryFacadeEdge.start,
      firstResult.design.primaryFacadeEdge.end,
    )).toBe(firstResult.design.primaryFacadeEdge.id);
  });

  it('supports multiple outer regions and honors a saved primary edge with stale-id fallback', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 10,
      depth: 11,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'set-base',
          regions: [
            {
              id: 'region-a',
              outer: { id: 'outer-a', points: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }] },
              holes: [],
            },
            {
              id: 'region-b',
              outer: { id: 'outer-b', points: [{ x: 6, y: 7 }, { x: 10, y: 7 }, { x: 10, y: 11 }, { x: 6, y: 11 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [],
      },
    };
    const first = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.design.edges).toHaveLength(8);
    expect(first.design.facadeElevations).toHaveLength(8);
    expect(first.design.primaryFacadeEdge.regionId).toBe('region-b');

    const eastEdge = first.design.edges.find((edge) => edge.regionId === 'region-a' && edge.orientation === 'east')!;
    const selected = deriveFacadeDesign({
      project,
      level,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: eastEdge.id },
    });
    expect(selected.ok).toBe(true);
    if (selected.ok) {
      expect(selected.design.primaryFacadeEdge.id).toBe(eastEdge.id);
      expect(selected.design.facadeElevations).toHaveLength(8);
    }

    const stale = deriveFacadeDesign({
      project,
      level,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: 'facade-edge-stale' },
    });
    expect(stale.ok).toBe(true);
    if (stale.ok) {
      expect(stale.design.primaryFacadeEdge.id).toBe(first.design.primaryFacadeEdge.id);
      expect(stale.issues).toEqual([expect.objectContaining({ code: 'stale-primary-edge-id', severity: 'warning' })]);
    }
  });

  it('materializes every outer and courtyard face from the resolved level set with persistent ring provenance', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 18,
      depth: 10,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base-multi-set',
          regions: [
            {
              id: 'base-main-region',
              outer: { id: 'base-main-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] },
              holes: [{ id: 'base-courtyard', points: [{ x: 3, y: 2 }, { x: 3, y: 6 }, { x: 7, y: 6 }, { x: 7, y: 2 }] }],
            },
            {
              id: 'base-annex-region',
              outer: { id: 'base-annex-outer', points: [{ x: 12, y: 1 }, { x: 18, y: 1 }, { x: 18, y: 5 }, { x: 12, y: 5 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [{
          id: 'upper-set-override',
          levelId: 'level_upper',
          footprint: {
            id: 'upper-multi-set',
            regions: [{
              id: 'upper-main-region',
              sourceRegionId: 'base-main-region',
              outer: { id: 'upper-main-outer', points: [{ x: 1, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 9 }, { x: 1, y: 9 }] },
              holes: [{ id: 'upper-courtyard', points: [{ x: 3, y: 3 }, { x: 3, y: 6 }, { x: 7, y: 6 }, { x: 7, y: 3 }] }],
            }],
          },
        }],
      },
    };
    const upper: Level = { ...level, id: 'level_upper', elevation: 3_200 / 1_000, height: 3_000 / 1_000 };
    const courtyardWall: Wall = {
      ...wall('upper-courtyard-wall', { x: 7, y: 3 }, { x: 3, y: 3 }),
      levelId: upper.id,
      height: upper.height,
    };
    const courtyardWindow = opening('upper-courtyard-window', courtyardWall.id, 2, 1.2);
    const result = deriveFacadeDesign({ project, level: upper, walls: [courtyardWall], openings: [courtyardWindow] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.design.edges).toHaveLength(8);
    expect(result.design.facadeElevations).toHaveLength(8);
    expect(new Set(result.design.edges.map((edge) => edge.footprintSetId))).toEqual(new Set(['upper-multi-set']));
    expect(new Set(result.design.edges.map((edge) => edge.sourceRegionId))).toEqual(new Set(['base-main-region']));
    expect(result.design.edges.filter((edge) => edge.ringRole === 'courtyard')).toHaveLength(4);
    expect(new Set(result.design.edges.filter((edge) => edge.ringRole === 'courtyard').map((edge) => edge.ringId)))
      .toEqual(new Set(['upper-courtyard']));
    expect(result.design.openingProjections).toEqual([
      expect.objectContaining({ sourceOpeningId: courtyardWindow.id, widthMm: 1_200 }),
    ]);
    const openingEdge = result.design.edges.find((edge) => edge.id === result.design.openingProjections[0].edgeId);
    expect(openingEdge).toMatchObject({ ringRole: 'courtyard', ringId: 'upper-courtyard' });
    expect(result.design.facadeElevations.filter((item) => item.isPrimary)).toHaveLength(1);
    expect(result.design.facadeElevations.filter((item) => !item.isPrimary).every((item) => (
      !item.signBand.enabled && item.signBand.reason === 'not-primary'
      && !item.awning.enabled && item.awning.reason === 'not-primary'
    ))).toBe(true);
    expect(result.design.edges.every((edge) => Number.isInteger(edge.start.xMm)
      && Number.isInteger(edge.start.yMm)
      && Number.isInteger(edge.end.xMm)
      && Number.isInteger(edge.end.yMm))).toBe(true);
  });

  it('persists the same physical facade selection across levels with a level-independent signature', () => {
    const project = createDefaultProject('retail');
    const upper: Level = { ...level, id: 'level_upper', name: 'Upper', elevation: 3.5 };
    const groundResult = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(groundResult.ok).toBe(true);
    if (!groundResult.ok) return;
    const groundEast = groundResult.design.edges.find((edge) => edge.orientation === 'east')!;

    const upperResult = deriveFacadeDesign({
      project,
      level: upper,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: groundEast.signature },
    });
    expect(upperResult.ok).toBe(true);
    if (!upperResult.ok) return;

    expect(groundEast.signature).toBe(createFacadeEdgeSignature(groundEast.end, groundEast.start));
    expect(upperResult.issues).toEqual([]);
    expect(upperResult.design.primaryFacadeEdge.orientation).toBe('east');
    expect(upperResult.design.primaryFacadeEdge.signature).toBe(groundEast.signature);
    expect(upperResult.design.primaryFacadeEdge.id).not.toBe(groundEast.id);
  });

  it('resolves a normalized facade signature through a two-millimetre cross-level outline tolerance', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base-set',
          regions: [{
            id: 'base-region',
            outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 14 }, { x: 0, y: 14 }] },
            holes: [],
          }],
        },
        levelOverrides: [{
          id: 'upper-override',
          levelId: 'level_upper',
          footprint: {
            id: 'upper-set',
            regions: [{
              id: 'upper-region',
              sourceRegionId: 'base-region',
              outer: { id: 'upper-outer', points: [{ x: 0.001, y: 0.001 }, { x: 9.001, y: 0.001 }, { x: 9.001, y: 14.001 }, { x: 0.001, y: 14.001 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const groundResult = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(groundResult.ok).toBe(true);
    if (!groundResult.ok) return;
    const groundEast = groundResult.design.edges.find((edge) => edge.orientation === 'east')!;
    const upper: Level = { ...level, id: 'level_upper', name: 'Upper', elevation: 3.5 };

    const upperResult = deriveFacadeDesign({
      project,
      level: upper,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: groundEast.signature },
    });
    expect(upperResult.ok).toBe(true);
    if (!upperResult.ok) return;
    expect(upperResult.issues).toEqual([]);
    expect(upperResult.design.primaryFacadeEdge.orientation).toBe('east');
  });

  it('diagnoses a saved signature as stale when a different level outline has no matching physical edge', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base-set',
          regions: [{
            id: 'base-region',
            outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 14 }, { x: 0, y: 14 }] },
            holes: [],
          }],
        },
        levelOverrides: [{
          id: 'upper-override',
          levelId: 'level_upper',
          footprint: {
            id: 'upper-set',
            regions: [{
              id: 'upper-region',
              sourceRegionId: 'base-region',
              outer: { id: 'upper-outer', points: [{ x: 1, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 10 }, { x: 1, y: 10 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const groundResult = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(groundResult.ok).toBe(true);
    if (!groundResult.ok) return;
    const groundEast = groundResult.design.edges.find((edge) => edge.orientation === 'east')!;
    const upper: Level = { ...level, id: 'level_upper', name: 'Upper', elevation: 3.5 };

    const upperResult = deriveFacadeDesign({
      project,
      level: upper,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: groundEast.signature },
    });
    expect(upperResult.ok).toBe(true);
    if (!upperResult.ok) return;
    expect(upperResult.design.primaryFacadeEdge.orientation).toBe('south');
    expect(upperResult.issues).toEqual([
      expect.objectContaining({ code: 'stale-primary-edge-id', severity: 'warning' }),
    ]);
  });

  it('keeps legacy level-scoped edge ids compatible on their source level and safely falls back elsewhere', () => {
    const project = createDefaultProject('retail');
    const first = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const legacyEastId = first.design.edges.find((edge) => edge.orientation === 'east')!.id;

    const sameLevel = deriveFacadeDesign({
      project,
      level,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: legacyEastId },
    });
    expect(sameLevel.ok).toBe(true);
    if (!sameLevel.ok) return;
    expect(sameLevel.issues).toEqual([]);
    expect(sameLevel.design.primaryFacadeEdge.orientation).toBe('east');

    const upper: Level = { ...level, id: 'level_upper', name: 'Upper', elevation: 3.5 };
    const otherLevel = deriveFacadeDesign({
      project,
      level: upper,
      walls: [],
      openings: [],
      settings: { primaryEdgeId: legacyEastId },
    });
    expect(otherLevel.ok).toBe(true);
    if (!otherLevel.ok) return;
    expect(otherLevel.design.primaryFacadeEdge.orientation).toBe('south');
    expect(otherLevel.issues).toEqual([
      expect.objectContaining({ code: 'stale-primary-edge-id', severity: 'warning' }),
    ]);
  });

  it('uses a level override and quantizes facade settings to the same mm contract', () => {
    const project = createDefaultProject('cafe');
    project.footprint = {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: {
        id: 'base-set',
        regions: [{ id: 'base-region', outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 14 }, { x: 0, y: 14 }] }, holes: [] }],
      },
      levelOverrides: [{
        id: 'upper-override',
        levelId: 'upper',
        footprint: {
          id: 'upper-set',
          regions: [{
            id: 'upper-region',
            sourceRegionId: 'base-region',
            outer: { id: 'upper-outer', points: [{ x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 8 }, { x: 1, y: 8 }] },
            holes: [],
          }],
        },
      }],
    };
    const upper = { ...level, id: 'upper', elevation: 3.2, height: 3 };
    const result = deriveFacadeDesign({
      project,
      level: upper,
      walls: [],
      openings: [],
      settings: { preferredBayWidth: 1.23456, maximumBayWidth: 1.6004, awningProjection: 0.7555 },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.design.primaryFacadeEdge.lengthMm).toBe(6_000);
    expect(result.design.settings).toMatchObject({
      preferredBayWidth: 1.235,
      preferredBayWidthMm: 1_235,
      maximumBayWidth: 1.6,
      maximumBayWidthMm: 1_600,
      awningProjection: 0.756,
      awningProjectionMm: 756,
    });
    expect(result.design.levelElevationMm).toBe(3_200);
  });

  it('derives stable material roles and an explicit overflow-safe signage layout', () => {
    const source = rectangularSource();
    source.project.facade = {
      ...source.project.facade!,
      materialPreset: 'timber',
      glassType: 'bronze',
      signText: '景'.repeat(48),
      signIllumination: 'backlit',
      signLetterHeight: 1.2,
      frameColor: '#123456',
      panelColor: '#234567',
      accentColor: '#345678',
      glassTint: '#456789',
    };
    const first = deriveFacadeDesign({ ...source, level });
    const reordered = deriveFacadeDesign({
      project: source.project,
      level,
      walls: [...source.walls].reverse(),
      openings: [...source.openings].reverse(),
    });
    expect(first.ok).toBe(true);
    expect(reordered.ok).toBe(true);
    if (!first.ok || !reordered.ok) return;

    const signBand = first.design.primaryFacadeElevation.signBand;
    expect(signBand.enabled).toBe(true);
    if (!signBand.enabled) return;
    expect(signBand.signage).toMatchObject({
      text: '景'.repeat(48),
      illumination: 'backlit',
      safeMarginMm: 270,
      availableWidthMm: 8_460,
      availableHeightMm: 420,
      requestedLetterHeightMm: 1_200,
      overflowWarning: true,
    });
    expect(signBand.signage.fitPermille).toBeLessThan(1_000);
    expect(signBand.signage.letterHeightMm).toBeLessThan(signBand.signage.requestedLetterHeightMm);
    expect(signBand.signage.fittedTextWidthMm).toBeLessThanOrEqual(signBand.signage.availableWidthMm);
    expect(signBand.signage.warning).toContain('収まり率');
    expect(first.design.materials).toMatchObject({
      preset: 'timber',
      glassType: 'bronze',
      roles: {
        panel: { profileId: 'facade-pbr-v1:timber:panel', authoredTint: '#234567' },
        glass: { profileId: 'facade-pbr-v1:timber:glass:bronze', authoredTint: '#456789' },
      },
    });
    expect(reordered.design.primaryFacadeElevation.signBand).toEqual(signBand);
    expect(reordered.design.materials).toEqual(first.design.materials);
    expect(reordered.design.revisionKey).toBe(first.design.revisionKey);

    const blank = deriveFacadeDesign({ ...source, level, settings: { signText: '', signLetterHeight: 1.2 } });
    expect(blank.ok).toBe(true);
    if (!blank.ok || !blank.design.primaryFacadeElevation.signBand.enabled) return;
    expect(blank.design.primaryFacadeElevation.signBand.signage).toMatchObject({
      id: signBand.signage.id,
      text: '',
      fitPermille: 1_000,
      overflowWarning: false,
    });
    expect(blank.design.revisionKey).not.toBe(first.design.revisionKey);
  });

  it('fails closed for invalid footprint, wall/opening source truth and overlapping projections', () => {
    const source = rectangularSource();
    const invalidFootprint = {
      ...source.project,
      shellPolygon: undefined,
      footprint: {
        schemaVersion: 4 as const,
        coordinateUnit: 'm' as const,
        base: {
          id: 'bad-set',
          regions: [{
            id: 'bad-region',
            outer: { id: 'bad-outer', points: [{ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const invalidFootprintResult = deriveFacadeDesign({ project: invalidFootprint, level, walls: [], openings: [] });
    expect(invalidFootprintResult).toMatchObject({ ok: false, issues: [expect.objectContaining({ code: 'invalid-footprint' })] });
    expect('design' in invalidFootprintResult).toBe(false);

    const unknownHost = deriveFacadeDesign({
      project: source.project,
      level,
      walls: source.walls,
      openings: [opening('orphan', 'missing-wall', 1, 1)],
    });
    expect(unknownHost).toMatchObject({ ok: false, issues: [expect.objectContaining({ code: 'unknown-host-wall' })] });

    const invalidWall = deriveFacadeDesign({
      project: source.project,
      level,
      walls: [{ ...source.walls[0], start: { x: Number.NaN, y: source.project.depth } }],
      openings: [],
    });
    expect(invalidWall).toMatchObject({ ok: false, issues: [expect.objectContaining({ code: 'invalid-wall' })] });

    const overlapping = deriveFacadeDesign({
      project: source.project,
      level,
      walls: source.walls,
      openings: [
        opening('overlap-a', source.walls[0].id, 3, 2),
        opening('overlap-b', source.walls[0].id, 4, 2),
      ],
    });
    expect(overlapping).toMatchObject({ ok: false, issues: [expect.objectContaining({ code: 'overlapping-openings' })] });
    expect('design' in overlapping).toBe(false);
  });
});
