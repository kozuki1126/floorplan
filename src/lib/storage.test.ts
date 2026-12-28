import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultProject, generateZones } from '../data/templates';
import { generateZoneArchitecture } from '../data/zoneArchitecture';
import { createFixture } from '../data/fixtures';
import { planWallFixturePlacement, hasValidWallFixtureHost } from './fixturePlacement';
import type { Level, Opening, VerticalConnection, Wall } from '../types';
import { normalizeFootprintModelV4 } from './projectFootprintV4';
import { createInitialDocument, createInitialDocumentRepairProposal, loadAutosave, loadSnapshots, makeDocument, parseDocument, saveAutosave, saveSnapshots } from './storage';
import { auditRound12GoldenBuilding, inspectInitialLayoutRepairEligibility } from './initialLayout';

afterEach(() => vi.unstubAllGlobals());

describe('document migration', () => {
  it('fails closed on incomplete native-v4 identity instead of generating random replacement IDs', () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const fixture = createFixture('shelf', 1, 1);
    const missingFixtureId = { ...document, fixtures: [{ ...fixture, id: undefined }] };
    const missingCollection = { ...document } as Record<string, unknown>;
    delete missingCollection.walls;

    expect(parseDocument(JSON.stringify(missingFixtureId))).toBeNull();
    expect(parseDocument(JSON.stringify(missingCollection))).toBeNull();
    expect(parseDocument(JSON.stringify({ ...document, project: { ...document.project, id: '  ' } }))).toBeNull();
    expect(parseDocument(JSON.stringify({ ...document, updatedAt: 'not-a-date' }))).toBeNull();

    // Identifier-less migration remains confined to an explicitly older schema.
    const legacy = parseDocument(JSON.stringify({
      ...document,
      version: 3,
      fixtures: [{ ...fixture, id: undefined }],
    }));
    expect(legacy?.fixtures[0].id).toMatch(/^fix_/);
  });

  it('migrates v2 data to schema v4 and preserves 30 degree rotation', () => {
    const project = createDefaultProject('retail');
    const document = parseDocument(JSON.stringify({
      app: 'floorplan', version: 2, project, zones: [], obstacles: [],
      fixtures: [{ id: 'f1', name: '斜め什器', kind: 'shelf', x: 1, y: 1, width: 1, depth: 0.5, height: 1.4, rotation: 30, color: '#123456', locked: false }],
    }));
    expect(document?.version).toBe(4);
    expect(document?.project.footprint?.schemaVersion).toBe(4);
    expect(document?.fixtures[0].rotation).toBe(30);
    expect(document?.levels).toHaveLength(1);
    expect(document?.fixtures[0].levelId).toBe(document?.levels[0].id);
    expect(document?.materials.length).toBeGreaterThan(0);
    expect(document?.viewSettings.layers.walls).toBe(true);
    expect(document?.verticalConnections).toEqual([]);
    expect(document?.project.facade).toMatchObject({
      preferredBayWidth: 1.5,
      targetGlazingRatio: 0.62,
      materialPreset: 'warm-stone',
      glassType: 'clear-low-e',
      signText: 'STORE',
      signIllumination: 'halo',
      signLetterHeight: 0.42,
    });
  });

  it('backfills facade PBR and signage fields in a document saved before those fields existed', () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const legacyFacade = { ...document.project.facade } as Record<string, unknown>;
    legacyFacade.signBandHeight = 0.735;
    legacyFacade.frameColor = '#abcdef';
    delete legacyFacade.materialPreset;
    delete legacyFacade.glassType;
    delete legacyFacade.signText;
    delete legacyFacade.signIllumination;
    delete legacyFacade.signLetterHeight;

    const restored = parseDocument(JSON.stringify({
      ...document,
      project: { ...document.project, facade: legacyFacade },
    }));

    expect(restored?.project.facade).toMatchObject({
      signBandHeight: 0.735,
      frameColor: '#abcdef',
      materialPreset: 'warm-stone',
      glassType: 'clear-low-e',
      signText: 'STORE',
      signIllumination: 'halo',
      signLetterHeight: 0.42,
    });
  });

  it('preserves millimetre-quantized facade design semantics through 100 save/load cycles', () => {
    const project = createDefaultProject('retail');
    project.facade = {
      ...project.facade!,
      style: 'industrial',
      materialPreset: 'brushed-metal',
      glassType: 'bronze',
      preferredBayWidth: 1.337,
      maximumBayWidth: 1.842,
      awningProjection: 1.125,
      signBandHeight: 0.735,
      signText: 'FLAGSHIP 2026',
      signIllumination: 'projected',
      signLetterHeight: 0.427,
      plinthHeight: 0.285,
      targetGlazingRatio: 0.674,
      primaryEdgeId: 'edge:front:stable',
      accentColor: '#a25f35',
    };
    let payload = JSON.stringify(makeDocument(project, [], [], []));
    const expected = parseDocument(payload)?.project.facade;
    for (let index = 0; index < 100; index += 1) {
      const restored = parseDocument(payload);
      expect(restored).not.toBeNull();
      payload = JSON.stringify(restored);
    }
    expect(parseDocument(payload)?.project.facade).toEqual(expected);
  });

  it('round-trips durable vertical connections and defaults older v3 documents to an empty graph', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'main_ev', name: '中央EV', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2.5, y: 2.5 }, width: 1.1, depth: 1.2,
      direction: 'both', accessible: true, locked: false,
    };
    const document = makeDocument(project, [], [], [], { levels, verticalConnections: [connection] });
    const restored = parseDocument(JSON.stringify(document));
    const legacyV3 = parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [], fixtures: [], obstacles: [] }));

    expect(restored?.verticalConnections).toEqual([connection]);
    expect(legacyV3?.verticalConnections).toEqual([]);
  });

  it('round-trips construction specifications and fail-safes non-finite or implausible values', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'ground', name: '1階', elevation: 0, height: 4.1, locked: false },
      { id: 'upper', name: '2階', elevation: 4.1, height: 3.5, locked: false },
    ];
    const stair: VerticalConnection = {
      id: 'main_stair', name: '主階段', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, width: 2.3, depth: 4.2,
      stairSpecification: {
        clearWidth: Number.POSITIVE_INFINITY,
        treadDepth: 0.05,
        riserHeight: 0.6,
        riserCount: 23.6,
        landingDepth: Number.NaN,
        guardHeight: 9,
      },
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.35,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const elevator: VerticalConnection = {
      id: 'main_ev', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 2.05, depth: 2.05,
      elevatorSpecification: {
        shaftWidth: 0.5,
        shaftDepth: Number.POSITIVE_INFINITY,
        carClearWidth: 9,
        carClearDepth: Number.NaN,
        doorClearWidth: 0.2,
        frontClearDepth: 12,
        doorClearHeight: 2.15,
        carClearHeight: 2.35,
        pitDepth: 1.45,
        overrunHeight: 3.9,
        sillDepth: 0.17,
        sillGap: 0.025,
      },
      servedLevelIds: ['ground', 'upper'],
      direction: 'both', accessible: true, locked: false,
    };
    const normalized = makeDocument(project, [], [], [], { levels, verticalConnections: [stair, elevator] });
    const restored = parseDocument(JSON.stringify(normalized));

    expect(normalized.verticalConnections[0]).toMatchObject({
      width: 2.3,
      depth: 4.2,
      stairSpecification: {
        constructionType: 'steel-stringer',
        clearWidth: 1.1,
        treadDepth: 0.15,
        riserHeight: 0.25,
        riserCount: 24,
        landingDepth: 1.1,
        guardHeight: 2,
      },
    });
    expect(normalized.verticalConnections[0].elevatorSpecification).toBeUndefined();
    expect(normalized.verticalConnections[1]).toMatchObject({
      elevatorSpecification: {
        shaftWidth: 1.2,
        shaftDepth: 2,
        carClearWidth: 4,
        carClearDepth: 1.4,
        doorClearWidth: 0.7,
        frontClearDepth: 6,
        doorClearHeight: 2.15,
        carClearHeight: 2.35,
        pitDepth: 1.45,
        overrunHeight: 3.9,
        sillDepth: 0.17,
        sillGap: 0.025,
      },
      servedLevelIds: ['ground', 'upper'],
    });
    expect(normalized.verticalConnections[1].stairSpecification).toBeUndefined();
    expect(restored?.verticalConnections).toEqual(normalized.verticalConnections);
  });

  it('persists a native v4 footprint and rejects missing or unknown-level v4 footprints', () => {
    const baseProject = createDefaultProject('retail');
    const levels = [
      { id: 'ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
    ];
    const normalized = normalizeFootprintModelV4({
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: { regions: [{ id: 'base-main', outer: { points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] }, holes: [] }] },
      levelOverrides: [{
        levelId: 'upper',
        footprint: { regions: [{ sourceRegionId: 'base-main', outer: { points: [{ x: 1, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 6 }, { x: 1, y: 6 }] }, holes: [] }] },
      }],
    }, { knownLevelIds: levels.map((level) => level.id) });
    expect(normalized.ok).toBe(true);
    if (!normalized.ok) return;
    const document = makeDocument({ ...baseProject, footprint: normalized.model }, [], [], [], { levels });
    const restored = parseDocument(JSON.stringify(document));

    expect(document.version).toBe(4);
    expect(restored?.project.footprint).toEqual(normalized.model);
    expect(restored?.project.footprint?.levelOverrides[0].footprint.regions[0].sourceRegionId).toBe('base-main');
    expect(parseDocument(JSON.stringify({ ...document, project: { ...document.project, footprint: undefined } }))).toBeNull();

    const wrongWinding = structuredClone(document);
    wrongWinding.project.footprint!.base.regions[0].outer.points.reverse();
    expect(parseDocument(JSON.stringify(wrongWinding))).toBeNull();
    const missingId = structuredClone(document);
    (missingId.project.footprint!.base.regions[0].outer as { id?: string }).id = undefined;
    expect(parseDocument(JSON.stringify(missingId))).toBeNull();

    const unknownLevel = structuredClone(normalized.model);
    unknownLevel.levelOverrides[0].levelId = 'missing';
    expect(parseDocument(JSON.stringify({
      ...document,
      project: { ...document.project, footprint: unknownLevel },
    }))).toBeNull();
  });

  it('reads a v3 autosave, migrates it to the v4 key, and leaves the source recoverable', () => {
    const legacy = JSON.stringify({
      app: 'floorplan',
      version: 3,
      project: createDefaultProject('retail'),
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      zones: [], fixtures: [], obstacles: [],
    });
    const values = new Map<string, string>([['floorplan.autosave.v3', legacy]]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    });

    const restored = loadAutosave();

    expect(restored?.version).toBe(4);
    expect(restored?.project.footprint?.schemaVersion).toBe(4);
    expect(values.get('floorplan.autosave.v3')).toBe(legacy);
    expect(JSON.parse(values.get('floorplan.autosave.v4') ?? '{}').version).toBe(4);
  });

  it('rejects orphaned, same-level, malformed, out-of-bounds, and duplicate vertical connections', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
    ];
    const valid: VerticalConnection = {
      id: 'main', name: '中央階段', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: false, locked: false,
    };
    const parseWith = (verticalConnections: unknown) => parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [], fixtures: [], obstacles: [], verticalConnections }));

    expect(parseWith([{ ...valid, toLevelId: 'missing' }])).toBeNull();
    expect(parseWith([{ ...valid, toLevelId: 'ground' }])).toBeNull();
    expect(parseWith([{ ...valid, direction: 'sideways' }])).toBeNull();
    expect(parseWith([{ ...valid, from: { x: -1, y: 2 } }])).toBeNull();
    expect(parseWith([valid, { ...valid }])).toBeNull();
    expect(() => makeDocument(project, [], [], [], { levels, verticalConnections: [{ ...valid, toLevelId: 'missing' }] })).toThrow(/Invalid vertical connection/);
    expect(() => makeDocument(project, [], [], [], { levels, verticalConnections: [valid, { ...valid }] })).toThrow(/Duplicate verticalConnections id/);
  });

  it('rejects zero-rise imports and normalizes stairs so they cannot claim accessibility', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'upper', name: '疑似2階', elevation: 0.1, height: 3.5, locked: false },
    ];
    const zeroRise: VerticalConnection = {
      id: 'zero-rise', name: '疑似階段', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: true, locked: false,
    };
    const imported = parseDocument(JSON.stringify({
      app: 'floorplan', version: 3, project, levels, zones: [], fixtures: [], obstacles: [], verticalConnections: [zeroRise],
    }));

    expect(imported).toBeNull();
    expect(() => makeDocument(project, [], [], [], { levels, verticalConnections: [zeroRise] })).toThrow(/Invalid vertical connection/);

    const realUpper = { ...levels[1], elevation: 3.5 };
    const normalized = makeDocument(project, [], [], [], {
      levels: [levels[0], realUpper],
      verticalConnections: [{ ...zeroRise, toLevelId: realUpper.id }],
    });
    const restored = parseDocument(JSON.stringify(normalized));

    expect(normalized.verticalConnections[0].accessible).toBe(false);
    expect(restored?.verticalConnections[0].accessible).toBe(false);
  });

  it('assigns legacy v2 spatial entities with genuinely missing levelId properties to the first level', () => {
    const project = createDefaultProject('retail');
    const document = parseDocument(JSON.stringify({
      app: 'floorplan',
      version: 2,
      project,
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.6, height: 3.2, locked: false },
      ],
      zones: [{ id: 'z1', name: '売場', kind: 'sales', x: 0, y: 0, width: 2, depth: 2 }],
      fixtures: [
        { id: 'support', name: '台', kind: 'table2', x: 0, y: 0, width: 1, depth: 1, height: 0.7 },
        { id: 'child', name: '機器', kind: 'custom', levelId: 'level_second', supportFixtureId: 'support', x: 0, y: 0, width: 0.2, depth: 0.2, height: 0.2 },
      ],
      obstacles: [{ id: 'o1', name: '柱', kind: 'column', x: 1, y: 1, width: 0.5, depth: 0.5 }],
      assets: [{ id: 'a1', name: '下図', mimeType: 'image/png', storageKey: 'a1', byteLength: 1, updatedAt: '2026-01-01T00:00:00.000Z' }],
      underlays: [{ id: 'u1', name: '下図', assetModelId: 'a1', x: 0, y: 0, scale: 1, rotation: 0, opacity: 0.5, visible: true, locked: false }],
    }));

    expect(document).not.toBeNull();
    expect(document?.zones[0].levelId).toBe('level_first');
    expect(document?.fixtures.find((item) => item.id === 'support')?.levelId).toBe('level_first');
    expect(document?.obstacles[0].levelId).toBe('level_first');
    expect(document?.underlays[0].levelId).toBe('level_first');
    expect(document?.fixtures.find((item) => item.id === 'child')?.supportFixtureId).toBeUndefined();
  });

  it('normalizes persisted level height and elevation to the same UI bounds', () => {
    const project = createDefaultProject('retail');
    const document = parseDocument(JSON.stringify({
      app: 'floorplan',
      version: 3,
      project,
      levels: [
        { id: 'low', name: '低すぎる階', elevation: -60, height: 1, locked: false },
        { id: 'high', name: '高すぎる階', elevation: 501, height: 31, locked: false },
      ],
      zones: [],
      fixtures: [],
      obstacles: [],
    }));

    expect(document?.levels[0].height).toBe(1.8);
    expect(document?.levels[0].elevation).toBe(-50);
    expect(document?.levels[1].height).toBe(30);
    expect(document?.levels[1].elevation).toBe(500);
  });

  it('only repairs malformed ceiling polygons for legacy data and rejects them in current v3', () => {
    const project = createDefaultProject('retail');
    const ceiling = (id: string, polygon: Array<{ x: number; y: number }>) => ({ id, name: id, levelId: 'level_ground', x: 0, y: 0, width: 2, depth: 2, polygon, elevation: 2.7, thickness: 0.05 });
    const bounded = ceiling('bounded', [{ x: -3, y: -2 }, { x: 4, y: 0 }, { x: 5, y: 8 }, { x: 0, y: 3 }]);
    const bowtie = ceiling('bowtie', [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 }]);
    const legacy = parseDocument(JSON.stringify({
      app: 'floorplan', version: 2, project, zones: [], fixtures: [], obstacles: [],
      ceilings: [
        bounded,
        bowtie,
      ],
    }));

    expect(legacy?.ceilings.find((item) => item.id === 'bounded')?.polygon).toEqual([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]);
    expect(legacy?.ceilings.find((item) => item.id === 'bowtie')?.polygon).toBeUndefined();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, zones: [], fixtures: [], obstacles: [], ceilings: [bounded] }))).toBeNull();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, zones: [], fixtures: [], obstacles: [], ceilings: [bowtie] }))).toBeNull();

    const valid = ceiling('valid', [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]);
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, zones: [], fixtures: [], obstacles: [], ceilings: [valid] }))?.ceilings[0].polygon).toEqual(valid.polygon);
  });

  it('rejects non-object entries in an explicit v3 level collection', () => {
    const project = createDefaultProject('retail');
    for (const invalidLevel of [null, 42, false, 'level']) {
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels: [invalidLevel], zones: [], fixtures: [], obstacles: [] }))).toBeNull();
    }
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project, levels: [null], zones: [], fixtures: [], obstacles: [] }))).not.toBeNull();
  });

  it('normalizes ceiling vertical geometry consistently at save construction', () => {
    const project = createDefaultProject('retail');
    const ceiling = {
      id: 'invalid_vertical', name: '不正天井', levelId: 'level_ground', x: 0, y: 0, width: 2, depth: 2,
      elevation: -5, thickness: -1, locked: false,
    };

    const document = makeDocument(project, [], [], [], { ceilings: [ceiling] });

    expect(document.ceilings[0]).toMatchObject({ elevation: 0.2, thickness: 0.005 });
  });

  it('rejects invalid explicit v3 shell and zone polygons without silently replacing them with rectangles', () => {
    const project = {
      ...createDefaultProject('retail'),
      shellPolygon: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }],
    };
    const zone = {
      id: 'bowtie_zone', name: '交差ゾーン', kind: 'custom' as const, levelId: 'level_ground',
      x: 0, y: 0, width: 4, depth: 4,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }],
      color: '#cccccc', locked: false, required: false, notes: '',
    };

    const imported = parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, zones: [zone], fixtures: [], obstacles: [] }));
    const legacy = parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project, zones: [{ ...zone, levelId: undefined }], fixtures: [], obstacles: [] }));

    expect(imported).toBeNull();
    expect(legacy).not.toBeNull();
    expect(legacy?.project.shellPolygon).toBeUndefined();
    expect(legacy?.zones[0].polygon).toBeUndefined();
    expect(() => makeDocument(project, [zone], [], [])).toThrow(/Invalid project footprint/);
  });

  it('rejects malformed explicit v3 shell and zone polygons while legacy imports retain safe fallback', () => {
    const baseProject = createDefaultProject('retail');
    const baseZone = { id: 'zone', name: '売場', kind: 'sales', levelId: 'level_ground', x: 0, y: 0, width: 2, depth: 2 };
    const invalidPolygons: unknown[] = [
      null,
      [],
      [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 'bad', y: 2 }],
      [{ x: 0, y: 0 }, { x: 999, y: 0 }, { x: 0, y: 2 }],
    ];

    invalidPolygons.forEach((polygon) => {
      const currentShell = { ...baseProject, shellPolygon: polygon };
      const currentZone = { ...baseZone, polygon };
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project: currentShell, zones: [], fixtures: [], obstacles: [] }))).toBeNull();
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project: baseProject, zones: [currentZone], fixtures: [], obstacles: [] }))).toBeNull();
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project: currentShell, zones: [], fixtures: [], obstacles: [] }))).not.toBeNull();
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project: baseProject, zones: [{ ...currentZone, levelId: undefined }], fixtures: [], obstacles: [] }))).not.toBeNull();
    });
  });

  it('rejects foreign app markers and unsupported future schema versions', () => {
    const project = createDefaultProject('retail');
    expect(parseDocument(JSON.stringify({ app: 'other-app', version: 3, project, zones: [] }))).toBeNull();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 999, project, zones: [] }))).toBeNull();
    expect(parseDocument(JSON.stringify({ project, zones: [] }))).not.toBeNull();
  });

  it('removes self-referential and cyclic fixture supports during import', () => {
    const project = createDefaultProject('retail');
    const fixture = (id: string, supportFixtureId: string) => ({
      id,
      name: id,
      kind: 'custom',
      levelId: 'level_ground',
      supportFixtureId,
      x: 0,
      y: 0,
      width: 0.2,
      depth: 0.2,
      height: 0.2,
    });
    const document = parseDocument(JSON.stringify({
      app: 'floorplan',
      version: 3,
      project,
      zones: [],
      obstacles: [],
      fixtures: [fixture('self', 'self'), fixture('a', 'b'), fixture('b', 'a')],
    }));
    const first = { ...createFixture('custom', 1, 1), id: 'first', supportFixtureId: 'second' };
    const second = { ...createFixture('custom', 2, 1), id: 'second', supportFixtureId: 'first' };
    const constructed = makeDocument(project, [], [first, second], []);

    expect(document?.fixtures.every((item) => item.supportFixtureId === undefined)).toBe(true);
    expect(constructed.fixtures.every((item) => item.supportFixtureId === undefined)).toBe(true);
  });

  it('keeps only same-level surface supports with fully contained footprints on import', () => {
    const project = createDefaultProject('retail');
    const support = { id: 'support', name: '台', kind: 'table2', levelId: 'level_ground', x: 0, y: 0, width: 1, depth: 1, height: 0.75, rotation: 0 };
    const valid = { id: 'valid', name: '卓上機器', kind: 'custom', placementMode: 'surface', supportFixtureId: 'support', levelId: 'level_ground', x: 0.35, y: 0.35, width: 0.3, depth: 0.3, height: 0.2, rotation: 0 };
    const overhang = { ...valid, id: 'overhang', x: 0.85 };
    const floorChild = { ...valid, id: 'floor_child', placementMode: 'floor' };
    const document = parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, zones: [], obstacles: [], fixtures: [support, valid, overhang, floorChild] }));

    expect(document?.fixtures.find((item) => item.id === 'valid')?.supportFixtureId).toBe('support');
    expect(document?.fixtures.find((item) => item.id === 'overhang')?.supportFixtureId).toBeUndefined();
    expect(document?.fixtures.find((item) => item.id === 'floor_child')?.supportFixtureId).toBeUndefined();
  });

  it('rejects duplicate level IDs instead of ambiguously renaming referenced levels', () => {
    const project = createDefaultProject('retail');
    const duplicatedLevels = [
      { id: 'duplicate', name: 'A', elevation: 0, height: 3, locked: false },
      { id: 'duplicate', name: 'B', elevation: 3, height: 3, locked: false },
    ];
    const whitespaceCollision = [duplicatedLevels[0], { ...duplicatedLevels[1], id: ' duplicate ' }];
    const imported = parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels: duplicatedLevels, zones: [], fixtures: [], obstacles: [] }));
    expect(imported).toBeNull();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels: whitespaceCollision, zones: [], fixtures: [], obstacles: [] }))).toBeNull();
    expect(() => makeDocument(project, [], [], [], { levels: duplicatedLevels })).toThrow(/Duplicate levels id/);
    expect(() => makeDocument(project, [], [], [], { levels: whitespaceCollision })).toThrow(/Duplicate levels id/);
  });

  it('rejects a single blank level ID instead of silently renaming it', () => {
    const project = createDefaultProject('retail');
    const blankLevel = [{ id: '   ', name: '名称だけの階', elevation: 0, height: 3, locked: false }];

    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels: blankLevel, zones: [], fixtures: [], obstacles: [] }))).toBeNull();
    expect(() => makeDocument(project, [], [], [], { levels: blankLevel })).toThrow(/Blank level id/);
  });

  it('accepts a missing levelId only for legacy data and rejects explicit invalid values', () => {
    const project = createDefaultProject('retail');
    const levels = [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }];
    const foreignZone = { id: 'foreign', name: '不明階', kind: 'sales', levelId: 'missing', x: 0, y: 0, width: 2, depth: 2 };
    const legacyZone = { id: 'legacy', name: '旧形式', kind: 'sales' as const, x: 0, y: 0, width: 2, depth: 2 };

    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [foreignZone], fixtures: [], obstacles: [] }))).toBeNull();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [legacyZone], fixtures: [], obstacles: [] }))).toBeNull();
    expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project, levels, zones: [legacyZone], fixtures: [], obstacles: [] }))?.zones[0].levelId).toBe('level_ground');
    for (const levelId of [null, 42, false, {}, []]) {
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [{ ...legacyZone, levelId }], fixtures: [], obstacles: [] }))).toBeNull();
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 2, project, levels, zones: [{ ...legacyZone, levelId }], fixtures: [], obstacles: [] }))).toBeNull();
    }
    expect(() => makeDocument(project, [{ ...legacyZone, levelId: 'missing', color: '#cccccc', locked: false, required: false, notes: '' }], [], [], { levels })).toThrow(/Unknown level id/);
  });

  it('applies strict v3 levelId validation to every level-owned entity collection', () => {
    const project = createDefaultProject('retail');
    const levels = [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }];
    const assets = [{ id: 'asset', name: '下図', mimeType: 'image/png', storageKey: 'blob', byteLength: 1, updatedAt: '2026-01-01T00:00:00.000Z' }];
    const cases: Array<Record<string, unknown>> = [
      { zones: [{ id: 'zone', name: '売場', kind: 'sales', levelId: null, x: 0, y: 0, width: 2, depth: 2 }] },
      { fixtures: [{ id: 'fixture', name: '什器', kind: 'custom', levelId: 1, x: 0, y: 0, width: 1, depth: 1, height: 1 }] },
      { obstacles: [{ id: 'obstacle', name: '柱', kind: 'column', levelId: false, x: 0, y: 0, width: 1, depth: 1 }] },
      { walls: [{ id: 'wall', name: '壁', levelId: {}, start: { x: 0, y: 0 }, end: { x: 2, y: 0 }, thickness: 0.1, height: 2.7, baseOffset: 0 }] },
      { ceilings: [{ id: 'ceiling', name: '天井', levelId: [], x: 0, y: 0, width: 2, depth: 2, elevation: 2.7, thickness: 0.05 }] },
      { assets, underlays: [{ id: 'underlay', name: '下図', levelId: null, assetModelId: 'asset', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }] },
    ];

    cases.forEach((entities) => {
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [], fixtures: [], obstacles: [], ...entities }))).toBeNull();
    });
  });

  it('refuses to construct a document with ambiguous duplicate entity IDs', () => {
    const project = createDefaultProject('retail');
    const first = { ...createFixture('shelf', 1, 1), id: 'duplicate' };
    const second = { ...createFixture('shelf', 2, 2), id: 'duplicate' };

    expect(() => makeDocument(project, [], [first, second], [])).toThrow(/Duplicate fixtures id/);
  });

  it('migrates legacy v2 snapshots into the v4 key without deleting the source key', () => {
    const project = createDefaultProject('retail');
    const legacyDocument = { app: 'floorplan', version: 2, project, zones: [], fixtures: [], obstacles: [] };
    const values = new Map<string, string>([
      ['floorplan.snapshots.v2', JSON.stringify([{ id: 'legacy', label: '旧保存', savedAt: '2025-01-01T00:00:00.000Z', document: legacyDocument }])],
    ]);
    const getItem = vi.fn((key: string) => values.get(key) ?? null);
    const setItem = vi.fn((key: string, value: string) => { values.set(key, value); });
    vi.stubGlobal('localStorage', { getItem, setItem });

    const snapshots = loadSnapshots();

    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].document.version).toBe(4);
    expect(values.has('floorplan.snapshots.v2')).toBe(true);
    expect(JSON.parse(values.get('floorplan.snapshots.v4') ?? '[]')[0].id).toBe('legacy');
  });

  it('treats an explicit empty v3 snapshot list as authoritative after migration', () => {
    const project = createDefaultProject('retail');
    const values = new Map<string, string>([
      ['floorplan.snapshots.v3', '[]'],
      ['floorplan.snapshots.v2', JSON.stringify([{ id: 'stale', document: { app: 'floorplan', version: 2, project, zones: [], fixtures: [], obstacles: [] } }])],
    ]);
    vi.stubGlobal('localStorage', { getItem: (key: string) => values.get(key) ?? null, setItem: vi.fn() });

    expect(loadSnapshots()).toEqual([]);
  });

  it('rejects ambiguous duplicate spatial entity IDs before they can affect another level', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'level_second', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const zone = { id: 'duplicate', name: '売場', kind: 'sales', x: 0, y: 0, width: 2, depth: 2 };
    const fixture = { id: 'duplicate', name: '什器', kind: 'custom', x: 0, y: 0, width: 1, depth: 1, height: 1 };
    const obstacle = { id: 'duplicate', name: '柱', kind: 'column', x: 0, y: 0, width: 1, depth: 1 };
    const wall = { id: 'duplicate', name: '壁', start: { x: 0, y: 1 }, end: { x: 3, y: 1 }, thickness: 0.1, height: 2.7, baseOffset: 0 };
    const ceiling = { id: 'duplicate', name: '天井', x: 0, y: 0, width: 2, depth: 2, elevation: 2.7, thickness: 0.05 };
    const duplicateAcrossLevels = (item: Record<string, unknown>) => [
      { ...item, levelId: 'level_first' },
      { ...item, levelId: 'level_second' },
    ];
    const cases = [
      { zones: duplicateAcrossLevels(zone) },
      { fixtures: duplicateAcrossLevels(fixture) },
      { obstacles: duplicateAcrossLevels(obstacle) },
      { walls: duplicateAcrossLevels(wall) },
      { ceilings: duplicateAcrossLevels(ceiling) },
      {
        walls: [{ ...wall, id: 'host', levelId: 'level_first' }],
        openings: [
          { id: 'duplicate', name: '扉A', kind: 'door', hostWallId: 'host', offset: 1, width: 0.9, height: 2.1, sillHeight: 0 },
          { id: 'duplicate', name: '扉B', kind: 'door', hostWallId: 'host', offset: 2, width: 0.9, height: 2.1, sillHeight: 0 },
        ],
      },
      {
        assets: [{ id: 'asset', name: '下図', mimeType: 'image/png', storageKey: 'blob', byteLength: 1, updatedAt: '2026-01-01T00:00:00.000Z' }],
        underlays: duplicateAcrossLevels({ id: 'duplicate', name: '下図', assetModelId: 'asset', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }),
      },
    ];

    cases.forEach((entities) => {
      expect(parseDocument(JSON.stringify({ app: 'floorplan', version: 3, project, levels, zones: [], fixtures: [], obstacles: [], ...entities }))).toBeNull();
    });
  });

  it('reports quota failures instead of claiming autosave or snapshot persistence', () => {
    const quotaError = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    const setItem = vi.fn(() => { throw quotaError; });
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null), setItem });
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const snapshot = { id: 'snapshot', label: '保存', savedAt: document.updatedAt, document };

    expect(saveAutosave(document)).toEqual({ ok: false, reason: 'quota' });
    expect(saveSnapshots([snapshot])).toEqual({ ok: false, reason: 'quota' });
    expect(setItem).toHaveBeenCalledTimes(3);
  });

  it('returns the exact five snapshots persisted by the quota fallback', () => {
    const quotaError = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    let persisted = '';
    const setItem = vi.fn((_key: string, value: string) => {
      if (setItem.mock.calls.length === 1) throw quotaError;
      persisted = value;
    });
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null), setItem });
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const snapshots = Array.from({ length: 8 }, (_, index) => ({ id: `snapshot_${index}`, label: `${index}`, savedAt: document.updatedAt, document }));
    const result = saveSnapshots(snapshots);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.truncated).toBe(true);
    expect(result.snapshots).toHaveLength(5);
    expect(JSON.parse(persisted)).toHaveLength(5);
  });

  it('falls back to a default document when localStorage reads throw SecurityError', () => {
    const securityError = Object.assign(new Error('blocked'), { name: 'SecurityError' });
    const getItem = vi.fn(() => { throw securityError; });
    vi.stubGlobal('localStorage', { getItem });

    expect(loadAutosave()).toBeNull();
    const document = createInitialDocument();
    expect(document.app).toBe('floorplan');
    expect(document.levels).toHaveLength(2);
    expect(document.zones.length).toBeGreaterThan(0);
    expect(document.walls.length).toBeGreaterThan(0);
    expect(document.openings.length).toBeGreaterThan(0);
    expect(document.openings.every((opening) => document.walls.some((wall) => wall.id === opening.hostWallId))).toBe(true);
    expect(getItem).toHaveBeenCalled();
  });

  it('ships a deterministic multilevel golden starter that passes the whole-building gate', () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null) });
    const first = createInitialDocument();
    const second = createInitialDocument();
    const audit = auditRound12GoldenBuilding(first);

    expect({ ...first, updatedAt: 'stable' }).toEqual({ ...second, updatedAt: 'stable' });
    expect(audit).toMatchObject({
      passed: true,
      score: 100,
      errorRuleIds: [],
      warningRuleIds: [],
      routeStatus: 'complete',
      verticalRouteStatus: 'complete',
      accessibleVerticalRouteStatus: 'complete',
      entranceSightlineDiagnosticCount: 0,
      unreachableCriticalZoneIds: [],
    });
  });

  it('preserves saved work and proposes repair only for the exact untouched legacy starter shape', () => {
    const project = createDefaultProject('restaurant');
    const zones = generateZones(project);
    const architecture = generateZoneArchitecture(project, zones);
    const legacy = makeDocument(project, zones, [], [], {
      walls: architecture.walls,
      openings: architecture.openings,
    });
    const before = JSON.stringify(legacy);

    expect(inspectInitialLayoutRepairEligibility(legacy)).toEqual({
      eligible: true,
      reason: 'legacy-generated-incomplete',
    });
    expect(createInitialDocumentRepairProposal(legacy)?.levels).toHaveLength(2);
    expect(JSON.stringify(legacy)).toBe(before);

    const authored = { ...legacy, fixtures: [createFixture('table4', 3, 3)] };
    expect(inspectInitialLayoutRepairEligibility(authored).eligible).toBe(false);
    expect(createInitialDocumentRepairProposal(authored)).toBeNull();
    expect(createInitialDocumentRepairProposal(authored, { allowAuthoredReferenceReplacement: true })?.levels).toHaveLength(2);
    expect(JSON.stringify(authored)).not.toContain('round12-multilevel-restaurant-v1');

    const geometryEdited = {
      ...legacy,
      zones: legacy.zones.map((zone, index) => index === 0 ? { ...zone, x: zone.x + 0.05 } : zone),
    };
    expect(inspectInitialLayoutRepairEligibility(geometryEdited)).toEqual({
      eligible: false,
      reason: 'user-authored-or-unknown',
    });
    expect(createInitialDocumentRepairProposal(geometryEdited)).toBeNull();
  });
});


it('round trips independent physical chairs without converting them to generic custom fixtures', () => {
  const document=makeDocument(createDefaultProject('restaurant'),[],[{id:'chair-one',name:'椅子',kind:'chair',levelId:'level_ground',x:1,y:2,width:.48,depth:.52,height:.85,rotation:0,color:'#8c7157',locked:false}],[]);
  const restored=parseDocument(JSON.stringify(document));
  expect(restored?.fixtures[0]).toMatchObject({id:'chair-one',kind:'chair',width:.48,depth:.52,height:.85});
});


it('round trips exact diagonal wall host alignment and removes missing host reference without moving the appliance',()=>{
  const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
  const wall:Wall={id:'diagonal',name:'斜め壁',levelId:level.id,start:{x:1,y:1},end:{x:6,y:3},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
  const source={...createFixture('aircon',3,1.5),placementMode:'wall' as const,width:.799,depth:.385,height:.295};
  const mounted=planWallFixturePlacement(source,wall,level.height)!;
  const doc=makeDocument(createDefaultProject('retail'),[],[mounted],[],{levels:[level],walls:[wall]});
  const restored=parseDocument(JSON.stringify(doc))!;
  expect(restored.fixtures[0]).toMatchObject({hostWallId:wall.id,hostWallSide:mounted.hostWallSide,rotation:mounted.rotation});
  expect(hasValidWallFixtureHost(restored.fixtures[0],restored.walls,level.height)).toBe(true);
  const missing=parseDocument(JSON.stringify({...doc,walls:[]}))!;
  expect(missing.fixtures[0].hostWallId).toBeUndefined();
  expect(missing.fixtures[0].x).toBe(mounted.x);
  expect(missing.fixtures[0].width).toBe(mounted.width);
});


it('clears a previously valid wall host when a saved opening crosses the appliance envelope',()=>{
  const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
  const wall:Wall={id:'wall-open',name:'壁',levelId:level.id,start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
  const source={...createFixture('aircon',2.4,.6),placementMode:'wall' as const,width:.799,depth:.385,height:.295};
  const mounted=planWallFixturePlacement(source,wall,level.height)!;
  const opening:Opening={id:'high-window',name:'高窓',kind:'window',hostWallId:wall.id,offset:mounted.x+mounted.width/2,width:1,height:.4,sillHeight:2.7,handing:'left',operation:'fixed',locked:false};
  const validDoc=makeDocument(createDefaultProject('retail'),[],[mounted],[],{levels:[level],walls:[wall]});
  const restored=parseDocument(JSON.stringify({...validDoc,openings:[opening]}))!;
  expect(restored.fixtures[0]).toMatchObject({x:mounted.x,y:mounted.y,width:mounted.width,depth:mounted.depth,height:mounted.height,rotation:mounted.rotation});
  expect(restored.fixtures[0].hostWallId).toBeUndefined();
  expect(restored.fixtures[0].hostWallSide).toBeUndefined();
  expect(restored.openings[0].id).toBe(opening.id);
});


it('preserves explicit wall mount FL on roundtrip and cannot endorse malformed explicit values',()=>{
  const level:Level={id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false};
  const wall:Wall={id:'wall-ref',name:'壁',levelId:level.id,start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
  const source={...createFixture('aircon',2.4,.6),placementMode:'wall' as const,width:.799,depth:.385,height:.295,wallMountBaseElevation:2.1235};
  const mounted=planWallFixturePlacement(source,wall,level.height)!;
  const doc=makeDocument(createDefaultProject('retail'),[],[mounted],[],{levels:[level],walls:[wall]});
  const restored=parseDocument(JSON.stringify(doc))!;
  expect(restored.fixtures[0]).toMatchObject({wallMountBaseElevation:2.1235,hostWallId:wall.id,x:mounted.x,y:mounted.y,rotation:mounted.rotation});
  const malformed=parseDocument(JSON.stringify({...doc,fixtures:[{...doc.fixtures[0],wallMountBaseElevation:-1}]}))!;
  expect(malformed.fixtures[0].hostWallId).toBeUndefined();
  expect(malformed.fixtures[0].x).toBe(mounted.x);
});

describe('canonical v4 fixture heading round-trip',()=>{
 it('retains fractional authored heading exactly, canonicalizes finite wraparound, and preserves legacy snap',()=>{
  const project=createDefaultProject('retail');
  const fixture={...createFixture('custom',2,2),id:'angle',rotation:37.125};
  const doc=makeDocument(project,[],[fixture],[]);
  const restore=(rotation:number,version=4)=>parseDocument(JSON.stringify({...doc,version,fixtures:[{...doc.fixtures[0],rotation}]}))?.fixtures[0];
  expect(restore(37.125)?.rotation).toBe(37.125);expect(restore(359.875)?.rotation).toBe(359.875);
  expect(restore(-322.875)?.rotation).toBe(37.125);expect(restore(397.125)?.rotation).toBe(37.125);expect(restore(360)?.rotation).toBe(0);
  expect(restore(37.125,3)?.rotation).toBe(30);
  expect(parseDocument(JSON.stringify({...doc,fixtures:[{...doc.fixtures[0],width:-1,rotation:37.125}]}))?.fixtures[0].rotation).toBe(30);
  const restored=parseDocument(JSON.stringify(doc))!;expect(parseDocument(JSON.stringify(restored))?.fixtures[0]).toEqual(restored.fixtures[0]);
 });
 it('keeps exact supported angle when valid and removes invalid support without altering yaw or position',()=>{
  const support={...createFixture('counter',2,2),kind:'counter' as const,id:'support',width:1.8,depth:.8,height:.85,rotation:37.125,x:1.1,y:1.6};
  const child={...createFixture('custom',2,2),id:'child',placementMode:'surface' as const,supportFixtureId:support.id,width:.3,depth:.2,height:.4,rotation:37.125,x:1.85,y:1.9};
  const doc=makeDocument(createDefaultProject('retail'),[],[support,child],[]);
  const valid=parseDocument(JSON.stringify(doc))!;expect(valid.fixtures[0].rotation).toBe(37.125);expect(valid.fixtures[1]).toMatchObject({supportFixtureId:support.id,x:child.x,y:child.y,rotation:37.125});
  const invalid=parseDocument(JSON.stringify({...doc,fixtures:[doc.fixtures[0],{...doc.fixtures[1],x:3.1}]}))!;
  expect(invalid.fixtures[1].supportFixtureId).toBeUndefined();expect(invalid.fixtures[1]).toMatchObject({x:3.1,y:child.y,rotation:37.125});
 });
});

it('retains native MEG-066 envelope, shape, rotation and valid surface relationship through v4 save/import, dropping invalid references only',()=>{
  const support={...createFixture('counter',2,2),id:'meg-support',width:.8,depth:.8,height:.85,x:1.6,y:1.6,rotation:37.125};
  const g={...createFixture('custom',2,2),id:'meg-griddle',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop' as const,placementMode:'surface' as const,supportFixtureId:support.id,width:.6,depth:.63,height:.4,x:1.7,y:1.685,rotation:37.125};
  const doc=makeDocument(createDefaultProject('retail'),[],[support,g],[]);
  const valid=parseDocument(JSON.stringify(doc))!;
  expect(valid.fixtures[1]).toMatchObject({assetPresetId:g.assetPresetId,shapeKey:g.shapeKey,placementMode:g.placementMode,supportFixtureId:support.id,width:.6,depth:.63,height:.4,x:g.x,y:g.y,rotation:37.125});
  expect(parseDocument(JSON.stringify(valid))?.fixtures[1]).toEqual(valid.fixtures[1]);
  const shallow=parseDocument(JSON.stringify({...doc,fixtures:[{...doc.fixtures[0],depth:.6,y:1.7},doc.fixtures[1]]}))!;
  expect(shallow.fixtures[1].supportFixtureId).toBeUndefined();
  expect(shallow.fixtures[1]).toMatchObject({assetPresetId:g.assetPresetId,shapeKey:g.shapeKey,placementMode:g.placementMode,width:.6,depth:.63,height:.4,x:g.x,y:g.y,rotation:37.125});
  const floor=parseDocument(JSON.stringify({...doc,fixtures:[doc.fixtures[0],{...doc.fixtures[1],placementMode:'floor'}]}))!;
  expect(floor.fixtures[1].supportFixtureId).toBeUndefined();expect(floor.fixtures[1]).toMatchObject({shapeKey:g.shapeKey,placementMode:'floor',x:g.x,y:g.y,width:.6,depth:.63,height:.4,rotation:37.125});
});

it('retains existing lateral showcase identity and authored legacy shelf-glass while restoring explicit 61-830-39-2 shape; rejects false support without moving it',()=>{
  const shelf={...createFixture('shelf',2,2),id:'lateral',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed' as const,placementMode:'floor' as const,width:.954,depth:.419,height:1.8,x:1.523,y:1.7905,rotation:37.125};
  const counter={...createFixture('counter',2,2),id:'lateral-counter',width:2,depth:2,height:.85,x:1,y:1};
  const doc=makeDocument(createDefaultProject('retail'),[],[counter,shelf],[]);
  const valid=parseDocument(JSON.stringify(doc))!;
  expect(valid.fixtures[1]).toMatchObject({assetPresetId:shelf.assetPresetId,shapeKey:shelf.shapeKey,placementMode:'floor',width:.954,depth:.419,height:1.8,x:shelf.x,y:shelf.y,rotation:37.125});
  const old=parseDocument(JSON.stringify({...doc,fixtures:[doc.fixtures[0],{...doc.fixtures[1],shapeKey:'shelf-glass'}]}))!;
  expect(old.fixtures[1]).toMatchObject({assetPresetId:shelf.assetPresetId,shapeKey:'shelf-glass',placementMode:'floor',width:.954,depth:.419,height:1.8,x:shelf.x,y:shelf.y,rotation:37.125});
  const wrong=parseDocument(JSON.stringify({...doc,fixtures:[doc.fixtures[0],{...doc.fixtures[1],placementMode:'surface',supportFixtureId:counter.id}]}))!;
  expect(wrong.fixtures[1].supportFixtureId).toBeUndefined();expect(wrong.fixtures[1]).toMatchObject({assetPresetId:shelf.assetPresetId,shapeKey:shelf.shapeKey,placementMode:'surface',width:.954,depth:.419,height:1.8,x:shelf.x,y:shelf.y,rotation:37.125});
});

it('AS-X404R2W retains old aircon-wall shape and restores the authored dedicated closed wall fixture without changing dimensions or position',()=>{
 const wall:Wall={id:'nocria-host',name:'壁',levelId:'level_ground',start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
 const fixture={...createFixture('aircon',2,0),id:'nocria',assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods' as const,placementMode:'wall' as const,width:.798,depth:.396,height:.293,wallMountBaseElevation:2.4};
 const mounted=planWallFixturePlacement(fixture,wall,3.2)!;
 const project=createDefaultProject('retail');const doc=makeDocument(project,[],[mounted],[],{walls:[wall]});
 const good=parseDocument(JSON.stringify(doc))!;expect(good.fixtures[0]).toMatchObject({shapeKey:fixture.shapeKey,width:.798,depth:.396,height:.293,x:mounted.x,y:mounted.y,wallMountBaseElevation:2.4,hostWallId:wall.id,hostWallSide:mounted.hostWallSide,rotation:mounted.rotation});
 const old=parseDocument(JSON.stringify({...doc,fixtures:[{...mounted,shapeKey:'aircon-wall'}]}))!;
 expect(old.fixtures[0]).toMatchObject({assetPresetId:fixture.assetPresetId,shapeKey:'aircon-wall',width:.798,depth:.396,height:.293,x:mounted.x,y:mounted.y});
 const wrong=parseDocument(JSON.stringify({...doc,fixtures:[{...mounted,placementMode:'floor'}]}))!;
 expect(wrong.fixtures[0].hostWallId).toBeUndefined();expect(wrong.fixtures[0]).toMatchObject({shapeKey:fixture.shapeKey,placementMode:'floor',x:mounted.x,y:mounted.y,depth:.396});
});

it('round-trips explicit WebSpeezaSL-S separately from authored legacy S/W, without silently moving or supporting either',()=>{
 const f={...createFixture('register',2,2),id:'ws',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as const,placementMode:'floor' as const,width:1.7,depth:.45,height:1.38,x:1.523,y:2.791,rotation:30};
 const old={...f,id:'legacy',assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout' as const,x:4,y:3};
 const support={...createFixture('counter',2,2),id:'support',width:4,depth:4,height:.8,x:0,y:0};
 const doc=makeDocument(createDefaultProject('retail'),[],[f,old,support],[]);
 const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[0]).toMatchObject({assetPresetId:f.assetPresetId,shapeKey:f.shapeKey,width:1.7,depth:.45,height:1.38,x:1.523,y:2.791,rotation:30,placementMode:'floor'});
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,x:old.x,y:old.y});
 const wrong=parseDocument(JSON.stringify({...doc,fixtures:[{...f,placementMode:'surface',supportFixtureId:support.id},old,support]}))!;
 expect(wrong.fixtures[0].supportFixtureId).toBeUndefined();
 expect(wrong.fixtures[0]).toMatchObject({shapeKey:f.shapeKey,placementMode:'surface',x:f.x,y:f.y,width:f.width,depth:f.depth});
});

it('MSHC existing D1000 body remains separate from new installed ramp-reference D1300, and false support clears without relocating',()=>{
 const fixture={...createFixture('custom',2,2),id:'mshc',assetPresetId:'maruzen-mshc30se-ramp-reference',shapeKey:'cart-in-disinfection-cabinet-ramp-reference' as const,placementMode:'floor' as const,width:1.35,depth:1.3,height:2,x:1.523,y:2.791,rotation:30,manufacturer:'マルゼン',model:'MSHC-30SE'};
 const old={...fixture,id:'legacy-mshc',assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid' as const,depth:1,x:4,y:3};
 const support={...createFixture('counter',2,2),id:'support',width:4,depth:4,height:.8,x:0,y:0};
 const doc=makeDocument(createDefaultProject('retail'),[],[fixture,old,support],[]);
 const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[0]).toMatchObject({assetPresetId:fixture.assetPresetId,shapeKey:fixture.shapeKey,width:1.35,depth:1.3,height:2,x:1.523,y:2.791,rotation:30,placementMode:'floor'});
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,depth:1,x:old.x,y:old.y});
 const wrong=parseDocument(JSON.stringify({...doc,fixtures:[{...fixture,placementMode:'surface',supportFixtureId:support.id},old,support]}))!;
 expect(wrong.fixtures[0].supportFixtureId).toBeUndefined();
 expect(wrong.fixtures[0]).toMatchObject({shapeKey:fixture.shapeKey,placementMode:'surface',x:fixture.x,y:fixture.y,width:fixture.width,depth:fixture.depth,rotation:30});
});

it('XFX ceiling shape, dimensions and pose roundtrip; invalid support references clear without relocating',()=>{
 const f={...createFixture('custom',2,2),id:'xfx',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface' as const,placementMode:'ceiling' as const,width:1.25,depth:.23,height:.05,x:1.523,y:2.791,rotation:30,manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9'};
 const support={...createFixture('counter',2,2),id:'support',width:4,depth:4,height:.8,x:0,y:0};
 const doc=makeDocument(createDefaultProject('retail'),[],[f,support],[]);
 expect(parseDocument(JSON.stringify(doc))!.fixtures[0]).toMatchObject({assetPresetId:f.assetPresetId,shapeKey:f.shapeKey,placementMode:'ceiling',width:1.25,depth:.23,height:.05,x:1.523,y:2.791,rotation:30});
 const wrong=parseDocument(JSON.stringify({...doc,fixtures:[{...f,placementMode:'surface',supportFixtureId:support.id},support]}))!;
 expect(wrong.fixtures[0].supportFixtureId).toBeUndefined();
 expect(wrong.fixtures[0]).toMatchObject({shapeKey:f.shapeKey,placementMode:'surface',x:f.x,y:f.y,width:f.width,depth:f.depth,rotation:30});
});

it('QT300 exact static white shape keeps authored support pose and legacy generic unchanged across storage',()=>{
 const support={...createFixture('counter',2,2),id:'support',width:1.5,depth:1.5,height:.85,x:0,y:0};
 const fixture={...createFixture('register',.6,.6),id:'qt',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer' as const,placementMode:'surface' as const,width:.359,depth:.28,height:.419,x:.4,y:.4,rotation:30,supportFixtureId:support.id,manufacturer:'東芝テック',model:'QT-300'};
 const old={...fixture,id:'old',assetPresetId:'toshibatec-qt300',shapeKey:'pos-compact' as const,x:.9,y:.9};
 const doc=makeDocument(createDefaultProject('retail'),[],[support,fixture,old],[]);
 const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:fixture.assetPresetId,shapeKey:fixture.shapeKey,x:.4,y:.4,width:.359,depth:.28,height:.419,rotation:30,supportFixtureId:support.id});
 expect(restored.fixtures[2]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,x:old.x,y:old.y,name:old.name});
 const invalid=parseDocument(JSON.stringify({...doc,fixtures:[support,{...fixture,x:4},old]}))!;
 expect(invalid.fixtures[1]).toMatchObject({x:4,y:.4,width:.359,depth:.28,height:.419,rotation:30});expect(invalid.fixtures[1].supportFixtureId).toBeUndefined();
});

it('roundtrips RFT-120MTCJ exact closed-envelope support, retains distinct old MNCJ and clears changed deck link only',()=>{
 const rft={...createFixture('freezer',2,2),id:'rft',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed' as const,placementMode:'floor' as const,width:1.2,depth:.476,height:.8,x:1,y:1,rotation:0,manufacturer:'ホシザキ',model:'RFT-120MTCJ'};
 const load={...createFixture('register',1.6,1.2),id:'load',placementMode:'surface' as const,supportFixtureId:rft.id,x:1.4,y:1.1,width:.2,depth:.2,height:.3,rotation:0};
 const old={...rft,id:'old-mncj',assetPresetId:'hoshizaki-rft120mncj',shapeKey:'fridge-counter' as const,depth:.45,model:'RFT-120MNCJ',x:4,y:4};
 const doc=makeDocument(createDefaultProject('retail'),[],[rft,load,old],[]);const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[0]).toMatchObject({assetPresetId:rft.assetPresetId,shapeKey:rft.shapeKey,depth:.476,rotation:0});expect(restored.fixtures[1].supportFixtureId).toBe(rft.id);expect(restored.fixtures[2]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,depth:.45,name:old.name,x:old.x,y:old.y});
 const altered=parseDocument(JSON.stringify({...doc,fixtures:[{...rft,depth:.4765},load,old]}))!;
 expect(altered.fixtures[1].supportFixtureId).toBeUndefined();expect(altered.fixtures[1]).toMatchObject({x:load.x,y:load.y,width:load.width,depth:load.depth,rotation:load.rotation});
});

it('SAR open four-glass static shape and nominal floor pose roundtrip without changing legacy generic or relocating invalid support',()=>{
 const f={...createFixture('fridge',2,2),id:'sar',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass' as const,placementMode:'floor' as const,width:1.17,depth:.87,height:.83,x:1.523,y:2.791,rotation:30,manufacturer:'パナソニック',model:'SAR-ES120FU'};
 const old={...f,id:'legacy',assetPresetId:'panasonic-sar-es120fu',shapeKey:'showcase-island' as const,x:4,y:4};
 const top={...createFixture('counter',2,2),id:'table',width:5,depth:5,height:.8,x:0,y:0};
 const doc=makeDocument(createDefaultProject('retail'),[],[f,old,top],[]);const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[0]).toMatchObject({assetPresetId:f.assetPresetId,shapeKey:f.shapeKey,placementMode:'floor',width:1.17,depth:.87,height:.83,x:1.523,y:2.791,rotation:30});
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,x:old.x,y:old.y,name:old.name});
 const bad=parseDocument(JSON.stringify({...doc,fixtures:[{...f,placementMode:'surface',supportFixtureId:top.id},old,top]}))!;
 expect(bad.fixtures[0]).toMatchObject({x:f.x,y:f.y,width:f.width,depth:f.depth,rotation:f.rotation,placementMode:'surface'});expect(bad.fixtures[0].supportFixtureId).toBeUndefined();
});

it('MGTX nominal B/G H1000 reference remains distinct from old E H800 with invalid support cleared only',()=>{
 const f={...createFixture('stove',2,2),id:'mgtx',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as const,placementMode:'floor' as const,width:1.2,depth:.6,height:1,x:1.523,y:2.791,rotation:30,manufacturer:'マルゼン',model:'MGTX-126F'};
 const old={...f,id:'old-e',assetPresetId:'maruzen-mgtx-126e',shapeKey:'stove-range' as const,model:'MGTX-126E',height:.8,x:4,y:4};
 const table={...createFixture('counter',2,2),id:'table',width:5,depth:5,height:.8,x:0,y:0};
 const doc=makeDocument(createDefaultProject('retail'),[],[f,old,table],[]);const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[0]).toMatchObject({assetPresetId:f.assetPresetId,shapeKey:f.shapeKey,height:1,x:f.x,y:f.y,rotation:30});
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,height:.8,x:old.x,y:old.y});
 const bad=parseDocument(JSON.stringify({...doc,fixtures:[{...f,placementMode:'surface',supportFixtureId:table.id},old,table]}))!;expect(bad.fixtures[0].supportFixtureId).toBeUndefined();expect(bad.fixtures[0]).toMatchObject({x:f.x,y:f.y,height:1,placementMode:'surface'});
});

it('QT30H exact static black fixed18 shape keeps authored support pose and legacy generic unchanged across storage',()=>{
 const support={...createFixture('counter',2,2),id:'support',width:1.5,depth:1.5,height:.85,x:0,y:0};
 const fixture={...createFixture('register',.6,.6),id:'qt',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18' as const,placementMode:'surface' as const,width:.295,depth:.265,height:.142,x:.4,y:.4,rotation:30,supportFixtureId:support.id,manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型'};
 const old={...fixture,id:'old',assetPresetId:'toshibatec-qt30h-12',shapeKey:'pos-flat' as const,x:.9,y:.9};
 const doc=makeDocument(createDefaultProject('retail'),[],[support,fixture,old],[]);
 const restored=parseDocument(JSON.stringify(doc))!;
 expect(restored.fixtures[1]).toMatchObject({assetPresetId:fixture.assetPresetId,shapeKey:fixture.shapeKey,x:.4,y:.4,width:.295,depth:.265,height:.142,rotation:30,supportFixtureId:support.id});
 expect(restored.fixtures[2]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:old.shapeKey,x:old.x,y:old.y,name:old.name});
 const invalid=parseDocument(JSON.stringify({...doc,fixtures:[support,{...fixture,x:4},old]}))!;
 expect(invalid.fixtures[1]).toMatchObject({x:4,y:.4,width:.295,depth:.265,height:.142,rotation:30});expect(invalid.fixtures[1].supportFixtureId).toBeUndefined();
});


it('BILLY same ID storage preserves old explicit and absent generic shape/model while new exact shape round-trips',()=>{
 const old={...createFixture('shelf',1,1),id:'old',assetPresetId:'ikea-billy-80-202',shapeKey:'shelf-open' as const,manufacturer:'IKEA',model:'BILLY 80×28×202',width:.8,depth:.28,height:2.02,x:1,y:1,rotation:30};
 const absent={...old,id:'absent',shapeKey:undefined,model:undefined,x:2};
 const fresh={...old,id:'fresh',shapeKey:'bookcase-six-bay-anchoring-reference' as const,model:'BILLY 005.220.47 / white',placementMode:'floor' as const,x:3};
 const doc=makeDocument(createDefaultProject('retail'),[],[old,absent,fresh],[]);const got=parseDocument(JSON.stringify(doc))!;
 expect(got.fixtures[0]).toMatchObject({shapeKey:'shelf-open',model:'BILLY 80×28×202',x:1,y:1,rotation:30});expect(got.fixtures[1].shapeKey).toBeUndefined();expect(got.fixtures[1].model).toBeUndefined();expect(got.fixtures[2]).toMatchObject({shapeKey:'bookcase-six-bay-anchoring-reference',model:'BILLY 005.220.47 / white',x:3});
});

it('MEHX new closed632 reference roundtrips distinct from legacy nominalD600; invalid support ref clears only',()=>{
 const old={...createFixture('counter',1,1),id:'old',assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid' as const,width:1.2,depth:.6,height:.8,manufacturer:'マルゼン',model:'MEHX-T126',x:1,y:1};
 const fresh={...createFixture('custom',3,2),id:'new',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed' as const,placementMode:'floor' as const,width:1.2,depth:.632,height:.8,manufacturer:'マルゼン',model:'MEHX-T126',x:3,y:2,rotation:30};
 const doc=makeDocument(createDefaultProject('retail'),[],[old,fresh],[]),got=parseDocument(JSON.stringify(doc))!;expect(got.fixtures[0]).toMatchObject({assetPresetId:old.assetPresetId,shapeKey:'cabinet-solid',depth:.6,x:1,y:1});expect(got.fixtures[1]).toMatchObject({assetPresetId:fresh.assetPresetId,shapeKey:'hot-storage-glass-double-closed',depth:.632,x:3,y:2,rotation:30});
 const invalid=parseDocument(JSON.stringify({...doc,fixtures:[old,{...fresh,placementMode:'surface',supportFixtureId:'old'}]}))!;expect(invalid.fixtures[1].supportFixtureId).toBeUndefined();expect(invalid.fixtures[1]).toMatchObject({x:3,y:2,rotation:30,depth:.632});
});
