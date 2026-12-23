import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { FacadeStyle, Level, Opening, Wall } from '../types';
import { createOpening, createWall } from '../data/architecture';
import {
  deriveFacadeAssembly,
  facadeOpeningIntervalsFromPlans,
  type FacadeAssembly,
  type FacadeAssemblyRectMm,
  type FacadeOpeningIntervalMm,
  type FacadeStoreyRole,
} from './facadeAssembly';
import type { ExteriorOpeningPlan2D } from './storefrontPlan2D';
import { deriveFacadeDesign, type FacadeDesign } from './facadeDesign';

const level: Level = {
  id: 'level-facade-assembly',
  name: 'Facade assembly',
  elevation: 0,
  height: 3.2,
  locked: false,
};

function designFor(style: FacadeStyle = 'contemporary'): FacadeDesign {
  const result = deriveFacadeDesign({
    project: createDefaultProject('retail'),
    level,
    walls: [],
    openings: [],
    settings: { style },
  });
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error('Facade fixture must derive.');
  return result.design;
}

function designForTargetRatio(targetGlazingRatio: number): FacadeDesign {
  const result = deriveFacadeDesign({
    project: createDefaultProject('retail'),
    level,
    walls: [],
    openings: [],
    settings: { style: 'contemporary', targetGlazingRatio },
  });
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error('Facade target-ratio fixture must derive.');
  return result.design;
}

function entranceFor(design: FacadeDesign, sourceId = 'actual-main-entrance'): FacadeOpeningIntervalMm {
  const elevation = design.primaryFacadeElevation;
  const centerMm = Math.floor(elevation.widthMm / 2);
  return {
    elevationId: elevation.id,
    sourceId,
    startStationMm: centerMm - 700,
    endStationMm: centerMm + 700,
    bottomMm: 0,
    topMm: 2_200,
    kind: 'entrance',
  };
}

function positiveIntersectionArea(first: FacadeAssemblyRectMm, second: FacadeAssemblyRectMm): number {
  const width = Math.max(0, Math.min(first.xMm + first.widthMm, second.xMm + second.widthMm) - Math.max(first.xMm, second.xMm));
  const height = Math.max(0, Math.min(first.yMm + first.heightMm, second.yMm + second.heightMm) - Math.max(first.yMm, second.yMm));
  return width * height;
}

function openingRect(opening: FacadeOpeningIntervalMm): FacadeAssemblyRectMm {
  return {
    xMm: opening.startStationMm,
    yMm: opening.bottomMm,
    widthMm: opening.endStationMm - opening.startStationMm,
    heightMm: opening.topMm - opening.bottomMm,
  };
}

function assertAssemblyBounds(assembly: FacadeAssembly, design: FacadeDesign): void {
  const elevationById = new Map(design.facadeElevations.map((elevation) => [elevation.id, elevation]));
  assembly.elements.forEach((element) => {
    const elevation = elevationById.get(element.elevationId)!;
    expect(Number.isInteger(element.rect.xMm)).toBe(true);
    expect(Number.isInteger(element.rect.yMm)).toBe(true);
    expect(Number.isInteger(element.rect.widthMm)).toBe(true);
    expect(Number.isInteger(element.rect.heightMm)).toBe(true);
    expect(element.rect.widthMm).toBeGreaterThan(0);
    expect(element.rect.heightMm).toBeGreaterThan(0);
    expect(element.rect.xMm).toBeGreaterThanOrEqual(0);
    expect(element.rect.yMm).toBeGreaterThanOrEqual(0);
    expect(element.rect.xMm + element.rect.widthMm).toBeLessThanOrEqual(elevation.widthMm);
    expect(element.rect.yMm + element.rect.heightMm).toBeLessThanOrEqual(elevation.heightMm);
  });
}

describe('facade assembly kernel', () => {
  it('keeps the authored 320 mm plinth distinct from the contemporary 520 mm base spandrel', () => {
    const design = designFor('contemporary');
    const assembly = deriveFacadeAssembly({ design, storeyRole: 'base' });
    const primaryId = design.primaryFacadeElevation.id;
    const plinths = assembly.elements.filter((element) => (
      element.elevationId === primaryId && element.kind === 'plinth'
    ));
    const bottomSpandrels = assembly.elements.filter((element) => (
      element.elevationId === primaryId && element.role === 'bottom-spandrel'
    ));

    expect(design.primaryFacadeElevation.plinth.heightMm).toBe(320);
    expect(plinths.length).toBeGreaterThan(0);
    expect(plinths.every((element) => (
      element.role === 'authored-plinth'
      && element.rect.yMm === 0
      && element.rect.heightMm === 320
    ))).toBe(true);
    expect(bottomSpandrels.length).toBeGreaterThan(0);
    expect(bottomSpandrels.every((element) => (
      element.rect.yMm === 320
      && element.rect.yMm + element.rect.heightMm === 520
    ))).toBe(true);
    expect(assembly.elements.some((element) => (
      element.kind === 'plinth' && element.rect.heightMm === 520
    ))).toBe(false);
  });

  it('derives the full-width awning and entrance canopy from one assembly source with exact projection', () => {
    const design = designFor('contemporary');
    const primary = design.primaryFacadeElevation;
    expect(primary.awning.enabled).toBe(true);
    if (!primary.awning.enabled) return;

    const genericAssembly = deriveFacadeAssembly({ design, storeyRole: 'base' });
    const genericTop = genericAssembly.elements.find((element) => (
      element.elevationId === primary.id && element.kind === 'canopy-top'
    ));
    expect(genericTop).toMatchObject({
      projectionMm: primary.awning.projectionMm,
      rect: {
        xMm: primary.awning.startStationMm,
        widthMm: primary.awning.widthMm,
      },
    });
    expect(genericTop?.sourceOpeningId).toBeUndefined();

    const entrance = entranceFor(design);
    const entranceAssembly = deriveFacadeAssembly({
      design,
      storeyRole: 'base',
      actualOpeningIntervals: [entrance],
    });
    const entranceTops = entranceAssembly.elements.filter((element) => (
      element.elevationId === primary.id && element.kind === 'canopy-top'
    ));
    expect(entranceTops).toHaveLength(1);
    expect(entranceTops[0]).toMatchObject({
      sourceOpeningId: entrance.sourceId,
      projectionMm: primary.awning.projectionMm,
      rect: {
        xMm: Math.max(0, entrance.startStationMm - 250),
        widthMm: Math.min(primary.widthMm, entrance.endStationMm + 250)
          - Math.max(0, entrance.startStationMm - 250),
      },
    });
  });

  it('normalizes semantic entrance plans once and never promotes authored exterior doors to entrance canopies', () => {
    const design = designFor();
    const elevation = design.primaryFacadeElevation;
    const edge = design.primaryFacadeEdge;
    const fixture = (source: ExteriorOpeningPlan2D['source'], zoneId: string): ExteriorOpeningPlan2D => ({
      source,
      role: 'entrance',
      mark: 'E1',
      zoneId,
      wall: {
        id: `wall-${zoneId}`,
        name: 'Facade wall',
        levelId: level.id,
        start: edge.start,
        end: edge.end,
        thickness: 0.16,
        height: level.height,
        baseOffset: 0,
        phase: 'new',
        locked: false,
      },
      opening: {
        id: `door-${zoneId}`,
        name: 'Door',
        kind: 'door',
        hostWallId: `wall-${zoneId}`,
        offset: 2,
        width: 1.4,
        height: 2.2,
        sillHeight: 0,
        handing: 'left',
        operation: 'sliding',
        leafCount: 2,
        locked: false,
      },
      geometry: {} as ExteriorOpeningPlan2D['geometry'],
      gap: {
        boundaryEdgeId: edge.id,
        footprintSetId: edge.footprintSetId,
        regionId: edge.regionId,
        ringId: edge.ringId,
        ringRole: edge.ringRole,
        ringEdgeIndex: edge.edgeIndex,
        shellEdgeIndex: edge.edgeIndex,
        startStation: 2,
        endStation: 3.4,
        startCoordinate: 2,
        endCoordinate: 3.4,
        width: 1.4,
        start: edge.start,
        end: edge.end,
      },
    });
    const derived = fixture('derived', 'sales-zone');
    const authored = fixture('authored', 'authored-exterior-door-authored');
    const intervals = facadeOpeningIntervalsFromPlans(design, [authored, derived]);

    expect(intervals.find((interval) => interval.sourceId === derived.opening.id)).toMatchObject({
      elevationId: elevation.id,
      kind: 'entrance',
      startStationMm: 2_000,
      endStationMm: 3_400,
    });
    expect(intervals.find((interval) => interval.sourceId === authored.opening.id)).toMatchObject({
      elevationId: elevation.id,
      kind: 'service',
    });
  });

  it('partitions every clear solid bay in integer mm and emits buildable envelope details', () => {
    const design = designFor();
    const entrance = entranceFor(design);
    const assembly = deriveFacadeAssembly({
      design,
      storeyRole: 'base',
      actualOpeningIntervals: [entrance],
    });

    expect(assembly.elements.length).toBeGreaterThan(0);
    expect(assembly.elevations).toHaveLength(design.facadeElevations.length);
    expect(assembly.elevations.every((elevation) => elevation.partitionAreaErrorMm2 <= 1)).toBe(true);
    expect(new Set(assembly.elements.map((element) => element.kind))).toEqual(expect.objectContaining(new Set([
      'glazing',
      'opaque-panel',
      'spandrel',
      'frame-head',
      'frame-jamb',
      'frame-sill',
      'gasket',
      'reveal',
      'flashing',
      'drip',
    ])));
    expect(assembly.elements.filter((element) => element.kind.startsWith('frame-')).every((element) => (
      element.depthMm >= 80 && element.depthMm <= 160
    ))).toBe(true);
    expect(assembly.elements.filter((element) => element.role === 'sill-drip').every((element) => (
      element.rect.heightMm === 20 && element.thicknessMm === 20
    ))).toBe(true);
    assertAssemblyBounds(assembly, design);
  });

  it('keeps every facade and canopy element out of the actual entrance positive area', () => {
    const design = designFor();
    const entrance = entranceFor(design);
    const assembly = deriveFacadeAssembly({
      design,
      storeyRole: 'base',
      actualOpeningIntervals: [entrance],
    });
    const entranceBounds = openingRect(entrance);
    const matchingElements = assembly.elements.filter((element) => element.elevationId === entrance.elevationId);

    expect(matchingElements.every((element) => positiveIntersectionArea(element.rect, entranceBounds) === 0)).toBe(true);
    expect(new Set(matchingElements.filter((element) => element.layer === 'canopy').map((element) => element.kind))).toEqual(new Set([
      'canopy-top',
      'canopy-fascia',
      'canopy-nose',
      'canopy-soffit',
      'canopy-support',
      'canopy-gutter',
      'drip',
    ]));
    expect(matchingElements.find((element) => element.kind === 'canopy-top')).toMatchObject({
      slopePercent: 3,
      sourceOpeningId: entrance.sourceId,
    });
  });

  it('is byte-for-byte deterministic when design and actual-opening arrays are reordered', () => {
    const design = designFor('industrial');
    const entrance = entranceFor(design);
    const service: FacadeOpeningIntervalMm = {
      ...entrance,
      sourceId: 'actual-service-opening',
      startStationMm: 700,
      endStationMm: 1_450,
      bottomMm: 100,
      topMm: 1_900,
      kind: 'service',
    };
    const reordered: FacadeDesign = {
      ...design,
      edges: [...design.edges].reverse(),
      openingProjections: [...design.openingProjections].reverse(),
      facadeElevations: [...design.facadeElevations].reverse().map((elevation) => ({
        ...elevation,
        openings: [...elevation.openings].reverse(),
        bays: [...elevation.bays].reverse(),
        mullions: [...elevation.mullions].reverse(),
      })),
    };

    expect(deriveFacadeAssembly({
      design,
      storeyRole: 'base',
      actualOpeningIntervals: [service, entrance],
    })).toEqual(deriveFacadeAssembly({
      design: reordered,
      storeyRole: 'base',
      actualOpeningIntervals: [entrance, service],
    }));
  });

  it.each([
    ['contemporary', 120, 3],
    ['minimal', 80, 2],
    ['heritage', 140, 4],
    ['industrial', 160, 3],
  ] satisfies [FacadeStyle, number, number][])('resolves %s build-up and canopy slope', (style, expectedDepth, expectedSlope) => {
    const design = designFor(style);
    const assembly = deriveFacadeAssembly({
      design,
      storeyRole: 'base',
      actualOpeningIntervals: [entranceFor(design)],
    });
    expect(new Set(assembly.elements.filter((element) => element.kind.startsWith('frame-')).map((element) => element.depthMm))).toEqual(new Set([expectedDepth]));
    expect(new Set(assembly.elements.filter((element) => element.kind === 'canopy-top').map((element) => element.slopePercent))).toEqual(new Set([expectedSlope]));
  });

  it.each(['base', 'middle', 'top'] satisfies FacadeStoreyRole[])('derives role-specific %s assemblies without duplicating entrance canopies', (storeyRole) => {
    const design = designFor();
    const assembly = deriveFacadeAssembly({
      design,
      storeyRole,
      actualOpeningIntervals: [entranceFor(design)],
    });
    const canopyElements = assembly.elements.filter((element) => element.layer === 'canopy');
    expect(canopyElements.length > 0).toBe(storeyRole === 'base');
    expect(assembly.elevations.every((elevation) => elevation.partitionAreaErrorMm2 <= 1)).toBe(true);
    assertAssemblyBounds(assembly, design);
  });

  it('uses the authored 15/62/92 percent glazing targets monotonically and audits constraint variance', () => {
    const audits = [0.15, 0.62, 0.92].map((targetGlazingRatio) => {
      const design = designForTargetRatio(targetGlazingRatio);
      return deriveFacadeAssembly({ design, storeyRole: 'middle' }).elevations
        .find((elevation) => elevation.elevationId === design.primaryFacadeElevation.id)!;
    });

    expect(audits.map((audit) => audit.targetGlazingPermille)).toEqual([150, 620, 920]);
    expect(audits[0].achievedGlazingAreaMm2).toBeLessThan(audits[1].achievedGlazingAreaMm2);
    expect(audits[1].achievedGlazingAreaMm2).toBeLessThan(audits[2].achievedGlazingAreaMm2);
    audits.forEach((audit) => {
      expect(Number.isInteger(audit.achievedGlazingAreaMm2)).toBe(true);
      expect(audit.glazingConstrained).toBe(Math.abs(audit.glazingVariancePermille) > 10);
    });
  });

  it('subtracts actual windows as 2D rectangles and preserves sill and head partitions', () => {
    const design = designFor();
    const elevation = design.primaryFacadeElevation;
    const bay = elevation.bays.find((candidate) => candidate.role === 'solid')!;
    const centerMm = Math.floor((bay.startStationMm + bay.endStationMm) / 2);
    const windowOpening: FacadeOpeningIntervalMm = {
      elevationId: elevation.id,
      sourceId: 'actual-window-with-sill',
      startStationMm: centerMm - 300,
      endStationMm: centerMm + 300,
      bottomMm: 800,
      topMm: 2_000,
      kind: 'window',
    };
    const assembly = deriveFacadeAssembly({
      design,
      storeyRole: 'middle',
      actualOpeningIntervals: [windowOpening],
    });
    const audit = assembly.elevations.find((candidate) => candidate.elevationId === elevation.id)!;
    const cut = openingRect(windowOpening);
    const partition = assembly.elements.filter((element) => (
      element.elevationId === elevation.id && element.layer === 'envelope-partition'
    ));

    expect(partition.every((element) => positiveIntersectionArea(element.rect, cut) === 0)).toBe(true);
    expect(partition.some((element) => (
      positiveIntersectionArea(element.rect, { ...cut, yMm: 0, heightMm: windowOpening.bottomMm }) > 0
    ))).toBe(true);
    expect(partition.some((element) => (
      positiveIntersectionArea(element.rect, { ...cut, yMm: windowOpening.topMm, heightMm: elevation.heightMm - windowOpening.topMm }) > 0
    ))).toBe(true);
    expect(audit.partitionAreaErrorMm2).toBeLessThanOrEqual(1);
    expect(audit.assemblyAreaMm2).toBe(
      elevation.bays.reduce((area, candidate) => area + candidate.widthMm * elevation.heightMm, 0)
      - positiveIntersectionArea(
        { xMm: bay.startStationMm, yMm: 0, widthMm: bay.widthMm, heightMm: elevation.heightMm },
        cut,
      ),
    );
  });

  it('keeps sill and head mother material through authored wall -> design -> assembly normalization', () => {
    const project = { ...createDefaultProject('retail'), frontage: 12, depth: 10 };
    const wall: Wall = {
      ...createWall(project, { x: 12, y: 10 }, { x: 0, y: 10 }, level.id),
      id: 'authored-facade-wall',
    };
    const windowOpening: Opening = {
      ...createOpening(wall, 'window'),
      id: 'authored-facade-window',
      offset: 5,
      width: 1_400 / 1_000,
      sillHeight: 900 / 1_000,
      height: 1_200 / 1_000,
    };
    const designResult = deriveFacadeDesign({ project, level, walls: [wall], openings: [windowOpening] });
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) throw new Error('Authored facade fixture must derive.');
    const elevation = designResult.design.facadeElevations.find((candidate) => (
      candidate.openings.some((opening) => opening.sourceOpeningId === windowOpening.id)
    ));
    expect(elevation).toBeDefined();
    const projection = elevation!.openings.find((opening) => opening.sourceOpeningId === windowOpening.id)!;
    expect(elevation!.bays.some((bay) => (
      bay.role === 'opening'
      && bay.startStationMm >= projection.startStationMm
      && bay.endStationMm <= projection.endStationMm
    ))).toBe(true);
    const actualWindow: FacadeOpeningIntervalMm = {
      elevationId: elevation!.id,
      sourceId: windowOpening.id,
      startStationMm: projection.startStationMm,
      endStationMm: projection.endStationMm,
      bottomMm: projection.bottomMm,
      topMm: projection.topMm,
      kind: 'window',
    };
    const assembly = deriveFacadeAssembly({
      design: designResult.design,
      storeyRole: 'base',
      actualOpeningIntervals: [actualWindow],
    });
    const partitions = assembly.elements.filter((element) => (
      element.elevationId === elevation!.id && element.layer === 'envelope-partition'
    ));
    const aperture = openingRect(actualWindow);

    expect(partitions.every((element) => positiveIntersectionArea(element.rect, aperture) === 0)).toBe(true);
    expect(partitions.some((element) => positiveIntersectionArea(element.rect, {
      xMm: aperture.xMm,
      yMm: 0,
      widthMm: aperture.widthMm,
      heightMm: aperture.yMm,
    }) > 0)).toBe(true);
    expect(partitions.some((element) => positiveIntersectionArea(element.rect, {
      xMm: aperture.xMm,
      yMm: aperture.yMm + aperture.heightMm,
      widthMm: aperture.widthMm,
      heightMm: elevation!.heightMm - aperture.yMm - aperture.heightMm,
    }) > 0)).toBe(true);
    expect(assembly.elevations.find((candidate) => candidate.elevationId === elevation!.id)?.partitionAreaErrorMm2).toBe(0);
  });

  it('unions duplicate/overlapping actual cuts and fails closed for non-finite intervals', () => {
    const design = designFor();
    const elevation = design.primaryFacadeElevation;
    const first = entranceFor(design, 'overlap-a');
    const second: FacadeOpeningIntervalMm = {
      ...first,
      sourceId: 'overlap-b',
      startStationMm: first.startStationMm + 250,
      endStationMm: first.endStationMm + 450,
      bottomMm: 500,
      topMm: 2_600,
      kind: 'service',
    };
    const invalid: FacadeOpeningIntervalMm = {
      ...first,
      sourceId: 'invalid-nan',
      startStationMm: Number.NaN,
      endStationMm: Number.NaN,
    };
    const withInvalid = deriveFacadeAssembly({ design, storeyRole: 'middle', actualOpeningIntervals: [second, invalid, first, first] });
    const withoutInvalid = deriveFacadeAssembly({ design, storeyRole: 'middle', actualOpeningIntervals: [first, second] });

    expect(withInvalid).toEqual(withoutInvalid);
    const actualRects = [openingRect(first), openingRect(second)];
    expect(withInvalid.elements.filter((element) => element.elevationId === elevation.id).every((element) => (
      actualRects.every((cut) => positiveIntersectionArea(element.rect, cut) === 0)
    ))).toBe(true);
  });
});
