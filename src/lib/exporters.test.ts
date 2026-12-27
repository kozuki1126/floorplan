import { equipmentScheduleEntries } from './equipmentSchedule';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { Ceiling, Fixture, Level, Opening, StoreProject, ValidationResult, VerticalConnection, Wall, Zone } from '../types';
import { applyPdfArtifactLineage, dxfBlob, fileStem, fixturesCsvBlob, jsonBlob, pdfArtifactLineage, summaryMarkdown, svgBlob, zipBlob, zonesCsvBlob } from './exporters';
import { deriveFacadeDesign } from './facadeDesign';
import { buildOpeningPlanGeometry, type DraftSegment2D } from './openingGeometry2D';
import { makeDocument, parseDocument } from './storage';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { resolveVerticalPlanGeometryMm } from './verticalPlanGeometry2D';
import { fixturePolygon } from './geometry';
import { planWallFixturePlacement } from './fixturePlacement';

function validPngBlob(): Blob {
  return new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], { type: 'image/png' });
}

function minimalGlbBlob(): Blob {
  const jsonSource = JSON.stringify({ asset: { version: '2.0' } });
  const paddedSource = jsonSource.padEnd(Math.ceil(jsonSource.length / 4) * 4, ' ');
  const json = new TextEncoder().encode(paddedSource);
  const buffer = new ArrayBuffer(20 + json.length);
  const view = new DataView(buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, buffer.byteLength, true);
  view.setUint32(12, json.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  new Uint8Array(buffer, 20).set(json);
  return new Blob([buffer], { type: 'model/gltf-binary' });
}

interface DxfLineEntity {
  layer: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function dxfLines(source: string): DxfLineEntity[] {
  const tokens = source.split(/\r\n/);
  const result: DxfLineEntity[] = [];
  let index = 0;
  while (index < tokens.length - 1) {
    if (tokens[index] !== '0' || tokens[index + 1] !== 'LINE') {
      index += 2;
      continue;
    }
    index += 2;
    const entity = new Map<string, string>();
    while (index < tokens.length - 1 && tokens[index] !== '0') {
      entity.set(tokens[index], tokens[index + 1]);
      index += 2;
    }
    result.push({
      layer: entity.get('8') ?? '',
      x1: Number(entity.get('10')),
      y1: Number(entity.get('20')),
      x2: Number(entity.get('11')),
      y2: Number(entity.get('21')),
    });
  }
  return result;
}

function dxfTextValues(source: string): string[] {
  const tokens = source.split(/\r\n/);
  const result: string[] = [];
  let index = 0;
  while (index < tokens.length - 1) {
    if (tokens[index] !== '0' || tokens[index + 1] !== 'TEXT') {
      index += 2;
      continue;
    }
    index += 2;
    let value = '';
    while (index < tokens.length - 1 && tokens[index] !== '0') {
      if (tokens[index] === '1') value = tokens[index + 1];
      index += 2;
    }
    result.push(value);
  }
  return result;
}

function dxfComments(source: string): string[] {
  const tokens = source.split(/\r\n/);
  const result: string[] = [];
  for (let index = 0; index < tokens.length - 1; index += 2) {
    if (tokens[index] === '999') result.push(tokens[index + 1]);
  }
  return result;
}

function dxfLosslessFacadeLineage(source: string): Map<string, Map<string, string>> {
  const records = new Map<string, Map<string, Array<{ part: number; total: number; value: string }>>>();
  dxfComments(source).forEach((comment) => {
    const match = comment.match(/^FACADE_BOUNDARY_LINEAGE_V2 REF (\S+) FIELD (\S+) ENCODING UTF8HEX PART (\d+)\/(\d+) VALUE ([0-9A-F]*)$/);
    if (!match) return;
    const [, reference, field, part, total, value] = match;
    const fields = records.get(reference) ?? new Map<string, Array<{ part: number; total: number; value: string }>>();
    const parts = fields.get(field) ?? [];
    parts.push({ part: Number(part), total: Number(total), value });
    fields.set(field, parts);
    records.set(reference, fields);
  });
  return new Map([...records.entries()].map(([reference, fields]) => [
    reference,
    new Map([...fields.entries()].map(([field, parts]) => {
      const ordered = [...parts].sort((first, second) => first.part - second.part);
      expect(ordered).toHaveLength(ordered[0]?.total ?? 0);
      const hex = ordered.map((part) => part.value).join('');
      const bytes = new Uint8Array(hex.match(/.{2}/g)?.map((value) => Number.parseInt(value, 16)) ?? []);
      return [field, new TextDecoder().decode(bytes)];
    })),
  ]));
}

function dxfLosslessDrawingLineage(source: string): Map<string, string> {
  const records = new Map<string, Array<{ part: number; total: number; value: string }>>();
  dxfComments(source).forEach((comment) => {
    const match = comment.match(/^DRAWING_LINEAGE_V1 FIELD (\S+) ENCODING UTF8HEX PART (\d+)\/(\d+) VALUE ([0-9A-F]*)$/);
    if (!match) return;
    const [, field, part, total, value] = match;
    const parts = records.get(field) ?? [];
    parts.push({ part: Number(part), total: Number(total), value });
    records.set(field, parts);
  });
  return new Map([...records.entries()].map(([field, parts]) => {
    const ordered = [...parts].sort((first, second) => first.part - second.part);
    expect(ordered).toHaveLength(ordered[0]?.total ?? 0);
    const hex = ordered.map((part) => part.value).join('');
    const bytes = new Uint8Array(hex.match(/.{2}/g)?.map((value) => Number.parseInt(value, 16)) ?? []);
    return [field, new TextDecoder().decode(bytes)];
  }));
}

function facadeEdgeInDxf(
  entities: DxfLineEntity[],
  edge: { start: { xMm: number; yMm: number }; end: { xMm: number; yMm: number } },
  planDepth: number,
): boolean {
  const convert = (point: { xMm: number; yMm: number }) => ({
    x: Number((point.xMm / 1_000).toFixed(3)),
    y: Number((planDepth - point.yMm / 1_000).toFixed(3)),
  });
  const start = convert(edge.start);
  const end = convert(edge.end);
  return entities.some((entity) => entity.layer === 'FACADE' && (
    (entity.x1 === start.x && entity.y1 === start.y && entity.x2 === end.x && entity.y2 === end.y)
    || (entity.x1 === end.x && entity.y1 === end.y && entity.x2 === start.x && entity.y2 === start.y)
  ));
}

function polygonEdgesInDxf(
  entities: DxfLineEntity[],
  layer: string,
  polygon: readonly { xMm: number; yMm: number }[],
  planDepth: number,
): boolean {
  const dxfPoint = (point: { xMm: number; yMm: number }) => ({
    x: Number((point.xMm / 1_000).toFixed(3)),
    y: Number((planDepth - point.yMm / 1_000).toFixed(3)),
  });
  return polygon.every((point, index) => {
    const start = dxfPoint(point);
    const end = dxfPoint(polygon[(index + 1) % polygon.length]);
    return entities.some((entity) => entity.layer === layer && (
      (entity.x1 === start.x && entity.y1 === start.y && entity.x2 === end.x && entity.y2 === end.y)
      || (entity.x1 === end.x && entity.y1 === end.y && entity.x2 === start.x && entity.y2 === start.y)
    ));
  });
}

function zone(id: string, levelId: string, name: string, y = 0): Zone {
  return {
    id,
    levelId,
    name,
    kind: 'sales',
    x: 0,
    y,
    width: 3,
    depth: 2,
    color: '#d5e8de',
    locked: false,
    required: false,
    notes: '',
  };
}

function fixture(id: string, levelId: string, name: string, y = 0): Fixture {
  return {
    id,
    levelId,
    name,
    kind: 'shelf',
    x: 1,
    y,
    width: 1.2,
    depth: 0.5,
    rotation: 0,
    color: '#9aa39e',
    locked: false,
  };
}

describe('full-document drawing exporters', () => {
  it('writes deterministic, scope-unique PDF IDs and project/level/profile metadata', () => {
    const document = makeDocument({ ...createDefaultProject('retail'), id: 'project-lineage', name: 'Lineage' }, [], [], []);
    const ground = document.levels[0];
    const second: Level = { id: 'level_second', name: 'Second', elevation: 3.5, height: 3.2, locked: false };
    document.levels = [ground, second];
    document.updatedAt = '2026-08-09T12:34:56.000Z';

    const capture = (profile: Parameters<typeof applyPdfArtifactLineage>[2], levelId?: string) => {
      let fileId = '';
      const properties = { title: '', subject: '', keywords: '', creator: '' };
      const lineage = applyPdfArtifactLineage({
        setFileId: (value) => { fileId = value; },
        setProperties: (value) => { Object.assign(properties, value); },
      }, document, profile, levelId);
      return { fileId, properties, lineage };
    };

    const groundA3 = capture('a3-jis-plan', ground.id);
    const secondA3 = capture('a3-jis-plan', second.id);
    const groundA4 = capture('a4-level-report', ground.id);
    expect(capture('a3-jis-plan', ground.id)).toEqual(groundA3);
    expect(groundA3.fileId).toBe(groundA3.lineage.fileId);
    expect(groundA3.properties).toMatchObject({
      title: groundA3.lineage.title,
      subject: groundA3.lineage.subject,
      keywords: groundA3.lineage.stableIdentity,
      creator: 'floorplan v3.0',
    });
    expect(groundA3.fileId).toMatch(/^[0-9a-f]{32}$/);
    expect(secondA3.fileId).not.toBe(groundA3.fileId);
    expect(groundA4.fileId).not.toBe(groundA3.fileId);
    expect(secondA3.properties.title).toContain('project:project-lineage');
    expect(secondA3.properties.title).toContain('level:level_second');
    expect(secondA3.properties.title).toContain('a3-jis-plan');
    expect(secondA3.properties.subject).toContain('projectId=project-lineage');
    expect(secondA3.properties.subject).toContain('levelId=level_second');
    expect(secondA3.properties.subject).toContain('profile=a3-jis-plan');
  });

  it('writes canonical finite JSON without changing the schema-v4 round trip', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    document.updatedAt = '2026-02-03T04:05:06.000Z';
    const reorderedProject = Object.fromEntries(Object.entries(document.project).reverse()) as typeof document.project;
    const reordered = {
      ...Object.fromEntries(Object.entries(document).reverse()),
      project: reorderedProject,
    } as typeof document;

    const canonical = await jsonBlob(document).text();
    expect(await jsonBlob(reordered).text()).toBe(canonical);
    expect(parseDocument(canonical)).toEqual(document);

    const invalid = structuredClone(document);
    invalid.project.frontage = Number.NaN;
    expect(() => jsonBlob(invalid)).toThrow(/非有限数.*project\.frontage/);
  });

  it('fails closed across SVG/DXF raster-report source for a malformed authoritative bow-tie', async () => {
    const malformedProject: StoreProject = {
      ...createDefaultProject('retail'),
      shellPolygon: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 12 }, { x: 0, y: 12 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'invalid-export-set',
          regions: [{
            id: 'invalid-export-region',
            outer: { id: 'invalid-export-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const document = makeDocument({ ...malformedProject, footprint: undefined, shellPolygon: undefined }, [], [], []);
    document.project = malformedProject;
    const svg = await (await svgBlob(document)).text();
    const dxf = await dxfBlob(document).text();

    expect(svg).toContain('data-footprint-failure-mode="fail-closed"');
    expect(svg).toContain('data-role="footprint-fail-closed-diagnostic"');
    expect(svg).not.toContain('data-role="footprint-floor"');
    expect(svg).not.toContain('data-role="facade-design-plan"');
    expect(dxfTextValues(dxf)).toContain('FOOTPRINT_REJECTED FAIL_CLOSED self-intersection');
    expect(dxfLines(dxf).filter((entity) => ['SHELL', 'SHELL_VOID', 'FACADE', 'FACADE_BAY', 'FACADE_AWNING'].includes(entity.layer))).toEqual([]);
  });

  it('splits wall outlines and centerlines at every hosted opening and emits ASCII-safe R12 labels', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const ground = document.levels[0];
    const second: Level = { id: 'level_second', name: '2階', elevation: 3.5, height: 3.2, locked: false };
    const wall = (id: string, levelId: string, y: number, phase: Wall['phase'], endX = 10): Wall => ({
      id,
      name: id,
      levelId,
      start: { x: 1, y },
      end: { x: endX, y },
      thickness: 0.18,
      height: 3,
      baseOffset: 0,
      phase,
      locked: false,
    });
    const groundWall = wall('ground_wall', ground.id, 2, 'new');
    const existingWall = wall('existing_wall', ground.id, 5, 'existing', 7);
    const demolishWall = wall('demolish_wall', ground.id, 7, 'demolish', 7);
    const secondWall = wall('second_wall', second.id, 3, 'new', 7);
    const opening = (id: string, kind: Opening['kind'], offset: number, width: number, operation: Opening['operation']): Opening => ({
      id,
      name: `${id} 日本語`,
      kind,
      hostWallId: groundWall.id,
      offset,
      width,
      height: 2.1,
      sillHeight: kind === 'window' ? 0.9 : 0,
      handing: 'right',
      operation,
      locked: false,
    });
    const ceiling: Ceiling = {
      id: 'ceiling', name: '主天井', levelId: ground.id, x: 0.5, y: 0.5, width: 7, depth: 6,
      elevation: 3, thickness: 0.06, locked: false,
    };
    document.levels = [ground, second];
    document.walls = [groundWall, existingWall, demolishWall, secondWall];
    document.openings = [
      opening('door', 'door', 2, 1, 'swing-out'),
      opening('window', 'window', 4.5, 1.4, 'fixed'),
      opening('passage', 'passage', 7, 1.2, 'none'),
    ];
    document.ceilings = [ceiling];

    const svg = await (await svgBlob(document)).text();
    const secondSvg = await (await svgBlob(document, { levelId: second.id })).text();
    const groundDxf = await dxfBlob(document).text();
    const secondDxf = await dxfBlob(document, { levelId: second.id }).text();

    expect(svg).toContain('data-wall-id="ground_wall"');
    expect(svg).not.toContain('data-wall-id="second_wall"');
    expect(secondSvg).toContain('data-wall-id="second_wall"');
    expect(secondSvg).not.toContain('data-wall-id="ground_wall"');
    expect(groundDxf).toContain('ASCII fallback labels');
    expect(groundDxf).toContain('CEILING_1');
    expect(groundDxf).toContain('OPENING_DOOR');
    expect(groundDxf).toContain('OPENING_WINDOW');
    expect(groundDxf).toContain('OPENING_PASSAGE');
    expect(groundDxf).toContain(`WIDTH ${Math.round(document.project.frontage * 1_000)} MM`);
    expect(groundDxf).toContain(`DEPTH ${Math.round(document.project.depth * 1_000)} MM`);
    expect(groundDxf).toContain('DRAWING_PROFILE JIS_ALIGNED_ARCHITECTURAL_CONCEPT NOT_CERTIFIED');
    expect(groundDxf).toContain('MODEL_SPACE UNITS METRE SCALE 1_TO_1 COORDINATE_PRECISION 0.001M DISPLAY_DIMENSIONS MM');
    const groundLineage = dxfLosslessDrawingLineage(groundDxf);
    const secondLineage = dxfLosslessDrawingLineage(secondDxf);
    expect(Object.fromEntries(groundLineage)).toEqual({
      PROJECT_ID: document.project.id,
      LEVEL_ID: ground.id,
      DRAWING_PROFILE: 'dxf-r12-model-1-to-1',
      REVISION: document.updatedAt,
    });
    expect(Object.fromEntries(secondLineage)).toEqual({
      PROJECT_ID: document.project.id,
      LEVEL_ID: second.id,
      DRAWING_PROFILE: 'dxf-r12-model-1-to-1',
      REVISION: document.updatedAt,
    });
    expect(groundDxf).not.toMatch(/[^\x00-\x7f]/);
    expect(secondDxf).not.toMatch(/[^\x00-\x7f]/);
    expect(groundDxf).toContain('LEVEL 1_');
    expect(secondDxf).toContain('LEVEL 2_');
    expect(groundDxf).not.toContain('NaN');
    expect(secondDxf).not.toContain('NaN');

    const cuts = [{ start: 2.5, end: 3.5 }, { start: 4.8, end: 6.2 }, { start: 7.4, end: 8.6 }];
    const groundWallY = document.project.depth - groundWall.start.y;
    const wallEntities = dxfLines(groundDxf).filter((entity) => entity.layer === 'WALL_NEW' || (entity.layer === 'WALL_CENTER' && Math.abs(entity.y1 - groundWallY) < 0.0001 && Math.abs(entity.y2 - groundWallY) < 0.0001));
    const horizontalCenterlines = wallEntities.filter((entity) => entity.layer === 'WALL_CENTER' && Math.abs(entity.y1 - groundWallY) < 0.0001 && Math.abs(entity.y2 - groundWallY) < 0.0001);
    expect(dxfLines(groundDxf).filter((entity) => entity.layer === 'DIMENSION').length).toBeGreaterThanOrEqual(10);
    expect(horizontalCenterlines).toHaveLength(4);
    wallEntities.forEach((entity) => {
      const segmentStart = Math.min(entity.x1, entity.x2);
      const segmentEnd = Math.max(entity.x1, entity.x2);
      cuts.forEach((cut) => expect(segmentStart < cut.end - 0.0001 && segmentEnd > cut.start + 0.0001).toBe(false));
    });
  });

  it('fails closed in DXF for a fatal low-rise stair and emits diagnostic geometry only', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 8 };
    const lower: Level = { id: 'one-lower', name: 'Lower', elevation: 0, height: 2.4, locked: false };
    const upper: Level = { id: 'one-upper', name: 'Upper', elevation: 0.5, height: 3, locked: false };
    const stair: VerticalConnection = {
      id: 'one-flight-dxf', name: 'One flight', kind: 'stair', fromLevelId: lower.id, toLevelId: upper.id,
      from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2, depth: 2,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.168,
        riserCount: 3, landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const document = makeDocument(project, [], [], [], { levels: [lower, upper], verticalConnections: [stair] });
    const source = await dxfBlob(document, { levelId: lower.id }).text();
    const lines = dxfLines(source).filter((entity) => entity.layer === 'VERTICAL_STAIR');
    const diagnostics = dxfLines(source).filter((entity) => entity.layer === 'DIAGNOSTIC');
    const geometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, [lower, upper]), lower.id, [lower, upper]);
    expect(geometry).toBeNull();
    expect(lines).toHaveLength(0);
    expect(diagnostics).toHaveLength(2);
    expect(dxfTextValues(source).some((value) => (
      value.startsWith('VERTICAL_REJECTED FAIL_CLOSED ID one-flight-dxf ')
      && value.includes('stair.headroom.insufficient')
    ))).toBe(true);
  });

  it('exports an express-EV intermediate floor as shaft-only DXF geometry', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 8 };
    const levels: Level[] = [
      { id: 'express-low', name: '1F', elevation: 0, height: 3, locked: false },
      { id: 'express-pass', name: '2F通過', elevation: 3, height: 3, locked: false },
      { id: 'express-high', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const express: VerticalConnection = {
      id: 'express-dxf', name: 'Express EV', kind: 'elevator',
      fromLevelId: 'express-low', toLevelId: 'express-high',
      from: { x: 6, y: 4 }, to: { x: 6, y: 4 }, width: 2.2, depth: 2.4,
      servedLevelIds: ['express-low', 'express-high'],
      elevatorSpecification: {
        shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    };
    const document = makeDocument(project, [], [], [], { levels, verticalConnections: [express] });
    const source = await dxfBlob(document, { levelId: 'express-pass' }).text();
    const elevatorLines = dxfLines(source).filter((entity) => entity.layer === 'VERTICAL_ELEVATOR');
    const texts = dxfTextValues(source);

    expect(elevatorLines).toHaveLength(6);
    expect(texts.some((value) => value.startsWith('VERTICAL ELEVATOR SHAFT ID express-dxf PASS-THROUGH LEVEL express-pass'))).toBe(true);
    expect(texts.some((value) => value.includes('STOP'))).toBe(false);
    expect(dxfLines(source).filter((entity) => entity.layer === 'VERTICAL_CLEARANCE')).toHaveLength(0);
  });

  it('exports level-scoped stair and elevator construction geometry with stable IDs at 1 mm precision', async () => {
    const sourceProject = createDefaultProject('retail');
    const project = {
      ...sourceProject,
      frontage: 12,
      depth: 12,
      facade: {
        ...sourceProject.facade!,
        materialPreset: 'porcelain' as const,
        glassType: 'neutral' as const,
        signText: 'FLAGSHIP 2026',
        signIllumination: 'backlit' as const,
        signLetterHeight: 0.455,
      },
    };
    const ground: Level = { id: 'level_ground', name: 'Ground', elevation: 0, height: 3.6, locked: false };
    const upper: Level = { id: 'level_upper', name: 'Upper', elevation: 3.6, height: 3.2, locked: false };
    const stair: VerticalConnection = {
      id: 'stair_core_A1',
      name: 'Main stair',
      kind: 'stair',
      fromLevelId: ground.id,
      toLevelId: upper.id,
      from: { x: 3.1254, y: 4.2346 },
      to: { x: 3.7774, y: 2.1114 },
      width: 2.5,
      depth: 4,
      stairSpecification: {
        clearWidth: 1.2,
        treadDepth: 0.28,
        riserHeight: 0.18,
        riserCount: 20,
        landingDepth: 1.2,
        guardHeight: 1.1,
      },
      direction: 'both',
      accessible: false,
      locked: false,
    };
    const elevator: VerticalConnection = {
      id: 'elevator_core_B2',
      name: 'Accessible elevator',
      kind: 'elevator',
      fromLevelId: ground.id,
      toLevelId: upper.id,
      from: { x: 8.2344, y: 4.6784 },
      to: { x: 8.2344, y: 4.6784 },
      elevatorSpecification: {
        shaftWidth: 2.2,
        shaftDepth: 2.4,
        carClearWidth: 1.4,
        carClearDepth: 1.3,
        doorClearWidth: 1,
        frontClearDepth: 1.6,
      },
      direction: 'both',
      accessible: true,
      locked: false,
    };
    const document = makeDocument(project, [], [], [], {
      levels: [ground, upper],
      verticalConnections: [stair, elevator],
    });

    const groundDxf = await dxfBlob(document, { levelId: ground.id }).text();
    const upperDxf = await dxfBlob(document, { levelId: upper.id }).text();
    const groundLines = dxfLines(groundDxf);
    const upperLines = dxfLines(upperDxf);
    const groundTexts = dxfTextValues(groundDxf);
    const upperTexts = dxfTextValues(upperDxf);

    expect(groundDxf).toContain('VERTICAL_STAIR');
    expect(groundDxf).toContain('VERTICAL_ELEVATOR');
    expect(groundDxf).toContain('VERTICAL_CLEARANCE');
    expect(groundDxf).toContain('VERTICAL_ANNOTATION');
    expect(groundDxf).toContain('FACADE_BAY');
    expect(groundDxf).toContain('FACADE_AWNING');
    expect(groundDxf).toContain('FACADE_ID facade-design-');
    expect(groundTexts.join(' ')).toContain('MATERIAL porcelain / GLASS neutral');
    expect(groundTexts.join(' ')).toContain('SIGN FLAGSHIP 2026 / LIGHT-backlit H455MM / FIT1000PERMILLE');
    expect(upperTexts.join(' ')).toContain('MATERIAL porcelain / GLASS neutral SIGN NONE');
    const primaryFields=(source:string)=>{
      const grouped=new Map<string,{part:number;total:number;hex:string}[]>();
      for(const value of dxfComments(source)){
        const m=value.match(/^FACADE_PRIMARY_V1 FIELD (\S+) PART (\d+)\/(\d+) UTF8HEX ([0-9A-F]*)$/);
        if(!m)continue;
        const field=m[1]!,items=grouped.get(field)??[];
        items.push({part:Number(m[2]),total:Number(m[3]),hex:m[4]!});grouped.set(field,items);
      }
      return Object.fromEntries([...grouped.entries()].map(([field,items])=>{
        items.sort((a,b)=>a.part-b.part);
        expect(items.map(v=>v.part)).toEqual(Array.from({length:items[0]!.total},(_,i)=>i+1));
        return [field,Buffer.from(items.map(v=>v.hex).join(''),'hex').toString('utf8')];
      }));
    };
    const groundPrimary=primaryFields(groundDxf),upperPrimary=primaryFields(upperDxf);
    expect(groundPrimary).toMatchObject({STOREY_ROLE:'base',MATERIAL:'porcelain',GLASS:'neutral',SIGN_TEXT:'FLAGSHIP 2026',SIGN_LIGHT:'backlit',SIGN_HEIGHT_MM:'455',SIGN_FIT_PERMILLE:'1000'});
    expect(upperPrimary).toMatchObject({STOREY_ROLE:'top',MATERIAL:'porcelain',GLASS:'neutral',SIGN_TEXT:''});
    expect(groundPrimary.DESIGN_ID).toMatch(/^facade-design-/);
    expect(groundPrimary.EDGE_ID).toBeTruthy();expect(groundPrimary.ASSEMBLY).toBeTruthy();
    expect(groundTexts.some(t=>t.startsWith('PRIMARY FACADE / EDGE'))).toBe(true);
    expect(upperTexts.some(t=>t.startsWith('PRIMARY FACADE / EDGE'))).toBe(true);
    expect(groundLines.filter((entity) => entity.layer === 'FACADE_AWNING')).toHaveLength(4);
    expect(upperLines.filter((entity) => entity.layer === 'FACADE_AWNING')).toHaveLength(0);
    expect(groundDxf).not.toMatch(/[^\x00-\x7f]/);
    expect(upperDxf).not.toMatch(/[^\x00-\x7f]/);

    // Envelope + intermediate landing + two flight outlines + 18 resolver treads + U-arrow.
    expect(groundLines.filter((entity) => entity.layer === 'VERTICAL_STAIR')).toHaveLength(39);
    expect(upperLines.filter((entity) => entity.layer === 'VERTICAL_STAIR')).toHaveLength(39);
    // Shaft + car + car diagonals + two door leaves.
    expect(groundLines.filter((entity) => entity.layer === 'VERTICAL_ELEVATOR')).toHaveLength(12);
    // Elevator front clearance remains isolated on the dashed clearance layer.
    expect(groundLines.filter((entity) => entity.layer === 'VERTICAL_CLEARANCE')).toHaveLength(4);
    // Each vertical note gets an enclosure plus a two-segment leader.
    expect(groundLines.filter((entity) => entity.layer === 'VERTICAL_ANNOTATION')).toHaveLength(12);

    const groundStairText = groundTexts.find((value) => value.startsWith('VERTICAL STAIR ID stair_core_A1 UP')) ?? '';
    const upperStairText = upperTexts.find((value) => value.startsWith('VERTICAL STAIR ID stair_core_A1 DN')) ?? '';
    expect(groundStairText).toMatch(/SEG vcd_[a-z0-9_]+ W2500 D4000 R20/);
    expect(groundStairText).toContain('F1:N9:T280:RUN2520 F2:N9:T280:RUN2520 LAND1200');
    expect(upperStairText).toContain('W2500 D4000 R20 F1:N9:T280:RUN2520 F2:N9:T280:RUN2520 LAND1200');
    expect(groundTexts.find((value) => value.startsWith('VERTICAL ELEVATOR ID elevator_core_B2 STOP '))).toContain(' UP W2200 D2400 CAR1400x1300 DOOR1000x2100 SILL160/GAP30 PIT1400 OVR3800 CLEAR1600 ACCESSIBLE');
    expect(upperTexts.find((value) => value.startsWith('VERTICAL ELEVATOR ID elevator_core_B2 STOP '))).toContain(' DN W2200 D2400 CAR1400x1300 DOOR1000x2100 SILL160/GAP30 PIT1400 OVR3800 CLEAR1600 ACCESSIBLE');

    const groundGeometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, [ground, upper]), ground.id, [ground, upper]);
    const upperGeometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, [ground, upper]), upper.id, [ground, upper]);
    expect(groundGeometry?.kind).toBe('stair');
    expect(upperGeometry?.kind).toBe('stair');
    if (groundGeometry?.kind !== 'stair' || upperGeometry?.kind !== 'stair') throw new Error('expected stair projection');
    expect(polygonEdgesInDxf(groundLines, 'VERTICAL_STAIR', groundGeometry.envelope.polygon, project.depth)).toBe(true);
    expect(polygonEdgesInDxf(upperLines, 'VERTICAL_STAIR', upperGeometry.envelope.polygon, project.depth)).toBe(true);
    expect(groundGeometry.envelope.rotationMilliDegrees).toBe(-162_935);
    expect(groundDxf).not.toContain('NaN');
    expect(upperDxf).not.toContain('NaN');
  });

  it('exports served intermediate floors, reverse travel and rotated EV lobbies from shared plan geometry', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 12, depth: 12 };
    const levels: Level[] = [
      { id: 'level-ground', name: '1F', elevation: 0, height: 3.6, locked: false },
      { id: 'level-middle', name: '2F', elevation: 3.6, height: 3.4, locked: false },
      { id: 'level-top', name: '3F', elevation: 7, height: 3.2, locked: false },
    ];
    const stair: VerticalConnection = {
      id: 'stair-mid', name: 'Three-floor stair', kind: 'stair',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 3, y: 4 }, to: { x: 6, y: 4 }, width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18, riserCount: 40, landingDepth: 1.2, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const elevator: VerticalConnection = {
      id: 'ev-mid', name: 'Three-floor EV', kind: 'elevator',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 8, y: 4 }, to: { x: 8.02, y: 4 }, width: 2.2, depth: 2.4,
      elevatorSpecification: { shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4, carClearDepth: 1.3, doorClearWidth: 1, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const document = makeDocument(project, [], [], [], { levels, verticalConnections: [stair, elevator] });
    const middleDxf = await dxfBlob(document, { levelId: 'level-middle' }).text();
    const middleLines = dxfLines(middleDxf);
    const middleTexts = dxfTextValues(middleDxf);
    const stairGeometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, levels), 'level-middle', levels);
    const elevatorGeometry = resolveVerticalPlanGeometryMm(elevator, deriveVerticalConnectionDesign(elevator, levels), 'level-middle', levels);

    expect(stairGeometry?.kind).toBe('stair');
    expect(elevatorGeometry?.kind).toBe('elevator');
    if (stairGeometry?.kind !== 'stair' || elevatorGeometry?.kind !== 'elevator' || elevatorGeometry.stopKind !== 'served') throw new Error('expected served vertical projections');
    expect(stairGeometry.envelope.rotationMilliDegrees).toBe(-90_000);
    expect(elevatorGeometry.lobby.rotationMilliDegrees).toBe(-90_000);
    expect(polygonEdgesInDxf(middleLines, 'VERTICAL_STAIR', stairGeometry.envelope.polygon, project.depth)).toBe(true);
    expect(polygonEdgesInDxf(middleLines, 'VERTICAL_STAIR', stairGeometry.intermediateLanding!.polygon, project.depth)).toBe(true);
    stairGeometry.flights.forEach((flight) => expect(polygonEdgesInDxf(middleLines, 'VERTICAL_STAIR', flight.footprint.polygon, project.depth)).toBe(true));
    expect(polygonEdgesInDxf(middleLines, 'VERTICAL_CLEARANCE', elevatorGeometry.lobby.polygon, project.depth)).toBe(true);
    expect(middleTexts.some((value) => value.startsWith(`VERTICAL STAIR ID stair-mid UP/DN SEG ${stairGeometry.segmentId}`))).toBe(true);
    expect(middleTexts.find((value) => value.startsWith(`VERTICAL ELEVATOR ID ev-mid STOP ${elevatorGeometry.stopId}`))).toContain(' UP/DN W2200 D2400 CAR1400x1300 DOOR1000x2100 SILL160/GAP30 PIT1400 OVR3800 CLEAR1500 ACCESSIBLE');

    const reverse: VerticalConnection = { ...stair, id: 'stair-reverse', fromLevelId: 'level-top', toLevelId: 'level-ground', direction: 'from-to' };
    const reverseDxf = await dxfBlob(makeDocument(project, [], [], [], { levels, verticalConnections: [reverse] }), { levelId: 'level-middle' }).text();
    const reverseTexts = dxfTextValues(reverseDxf);
    expect(reverseTexts.some((value) => value.startsWith('VERTICAL STAIR ID stair-reverse DN SEG '))).toBe(true);
    expect(reverseTexts.some((value) => value.startsWith('VERTICAL STAIR ID stair-reverse UP '))).toBe(false);
    expect(reverseDxf).not.toContain('NaN');
  });

  it('exports the shared opening geometry for explicit swing side, handing and leaf count on a slanted wall', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const level = document.levels[0];
    const wall: Wall = {
      id: 'slanted_host', name: 'Slanted host', levelId: level.id,
      start: { x: 2, y: 2 }, end: { x: 8, y: 5 },
      thickness: 0.18, height: 3, baseOffset: 0, phase: 'new', locked: false,
    };
    document.walls = [wall];

    const pointClose = (first: { x: number; y: number }, second: { x: number; y: number }) => (
      Math.abs(first.x - second.x) <= 0.002 && Math.abs(first.y - second.y) <= 0.002
    );
    const containsSegment = (entities: DxfLineEntity[], segment: DraftSegment2D) => {
      const start = { x: segment.start.x, y: document.project.depth - segment.start.y };
      const end = { x: segment.end.x, y: document.project.depth - segment.end.y };
      return entities.some((entity) => (
        pointClose({ x: entity.x1, y: entity.y1 }, start) && pointClose({ x: entity.x2, y: entity.y2 }, end)
      ) || (
        pointClose({ x: entity.x1, y: entity.y1 }, end) && pointClose({ x: entity.x2, y: entity.y2 }, start)
      ));
    };
    const assertOpeningGeometry = async (opening: Opening) => {
      document.openings = [opening];
      const geometry = buildOpeningPlanGeometry(wall, opening);
      expect(geometry).not.toBeNull();
      const entities = dxfLines(await dxfBlob(document).text())
        .filter((entity) => entity.layer === 'OPENING_DOOR');
      geometry!.jambCenterlines.forEach((segment) => expect(containsSegment(entities, segment)).toBe(true));
      geometry!.leafBodies.forEach((body) => expect(containsSegment(entities, body.centerline)).toBe(true));
      geometry!.slidingTracks.forEach((segment) => expect(containsSegment(entities, segment)).toBe(true));
      geometry!.slidingPanels.forEach((body) => expect(containsSegment(entities, body.centerline)).toBe(true));
      return geometry!;
    };
    const base: Opening = {
      id: 'slanted_door', name: 'Slanted door', kind: 'door', hostWallId: wall.id,
      offset: 3, width: 1.2, height: 2.1, sillHeight: 0,
      handing: 'right', operation: 'swing-in', opensToward: 'negative-normal', leafCount: 1, locked: false,
    };

    const negative = await assertOpeningGeometry(base);
    const positive = await assertOpeningGeometry({ ...base, opensToward: 'positive-normal' });
    expect(negative.leafBodies[0].centerline.end).not.toEqual(positive.leafBodies[0].centerline.end);

    const double = await assertOpeningGeometry({ ...base, id: 'double_door', width: 1.8, leafCount: 2, handing: 'left' });
    expect(double.leafBodies).toHaveLength(2);

    const sliding = await assertOpeningGeometry({ ...base, id: 'sliding_door', width: 1.8, operation: 'sliding', leafCount: 2 });
    expect(sliding.slidingPanels).toHaveLength(2);
  });

  it('neutralizes spreadsheet formulas after leading whitespace and identifies every CSV row by level', async () => {
    const project = { ...createDefaultProject('retail'), name: 'CSV security' };
    const document = makeDocument(project, [], [], []);
    const ground = { ...document.levels[0], name: 'Ground' };
    const second: Level = { id: 'level_second', name: 'Second', elevation: 3.5, height: 3.2, locked: false };
    document.levels = [ground, second];
    document.zones = [
      { ...zone('zone_ground', ground.id, '=1+1'), notes: '  +SUM(A1:A2)' },
      { ...zone('zone_second', second.id, '@command', 3), notes: '-2+3' },
    ];
    document.fixtures = [
      { ...fixture('fixture_ground', ground.id, '+fixture'), manufacturer: '\t-CMD', sourceUrl: '@external' },
      { ...fixture('fixture_second', second.id, '-fixture', 3), model: '=MODEL' },
    ];

    const zonesBlob = zonesCsvBlob(document);
    const fixturesBlob = fixturesCsvBlob(document);
    const zonesAll = await zonesBlob.text();
    const fixturesAll = await fixturesBlob.text();
    const zonesSecond = await zonesCsvBlob(document, { levelId: second.id }).text();
    const fixturesSecond = await fixturesCsvBlob(document, { levelId: second.id }).text();

    expect([...new Uint8Array(await zonesBlob.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect([...new Uint8Array(await fixturesBlob.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(zonesAll.startsWith('番号,ゾーンID,階ID,階名')).toBe(true);
    expect(fixturesAll.startsWith('番号,什器ID,階ID,階名')).toBe(true);
    expect(zonesAll).toContain(`1,${document.zones[0].id},${ground.id},${ground.name}`);
    expect(fixturesAll).toContain(`1,${document.fixtures[0].id},${ground.id},${ground.name}`);
    expect(zonesAll).toContain("'=1+1");
    expect(zonesAll).toContain("'  +SUM(A1:A2)");
    expect(zonesAll).toContain("'@command");
    expect(zonesAll).toContain("'-2+3");
    expect(fixturesAll).toContain("'+fixture");
    expect(fixturesAll).toContain("'\t-CMD");
    expect(fixturesAll).toContain("'@external");
    expect(fixturesAll).toContain("'=MODEL");
    expect(zonesAll).toContain(`${ground.id},${ground.name}`);
    expect(zonesAll).toContain(`${second.id},${second.name}`);
    expect(zonesSecond).toContain("'@command");
    expect(zonesSecond).not.toContain("'=1+1");
    expect(fixturesSecond).toContain("'-fixture");
    expect(fixturesSecond).not.toContain("'+fixture");
  });

  it('uses a building denominator and explicit level names in all-floor tabular summaries', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const document = makeDocument(project, [], [], []);
    const ground = { ...document.levels[0], name: 'Ground' };
    const second: Level = { id: 'level_second', name: 'Second', elevation: 3.5, height: 3.2, locked: false };
    document.levels = [ground, second];
    document.zones = [
      { ...zone('ground_full', ground.id, 'Ground full'), width: 10, depth: 10 },
      { ...zone('second_full', second.id, 'Second full'), width: 10, depth: 10 },
    ];

    const allRows = (await zonesCsvBlob(document).text()).trim().split(/\r?\n/).slice(1);
    const floorRows = (await zonesCsvBlob(document, { levelId: ground.id }).text()).trim().split(/\r?\n/).slice(1);
    const allRatios = allRows.map((row) => Number(row.split(',')[11]));
    const floorRatios = floorRows.map((row) => Number(row.split(',')[11]));
    const markdown = summaryMarkdown(document, { issues: [], score: 100 });

    expect(allRatios).toEqual([50, 50]);
    expect(allRatios.reduce((sum, ratio) => sum + ratio, 0)).toBe(100);
    expect(floorRatios).toEqual([100]);
    expect(markdown).toContain('| # | 階 | 名称 |');
    expect(markdown).toContain('| 1 | Ground | Ground full |');
    expect(markdown).toContain('| 2 | Second | Second full |');
    expect(markdown).toContain('階別外形の正味合計 200.0㎡');
  });

  it('exports every v4 outer and courtyard ring per level and totals level overrides', async () => {
    const ground: Level = { id: 'level_ground', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const second: Level = { id: 'level_second', name: 'Second', elevation: 3.5, height: 3.2, locked: false };
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 18,
      depth: 10,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'set-ground',
          regions: [
            {
              id: 'main',
              outer: { id: 'main-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] },
              holes: [{ id: 'courtyard', points: [{ x: 3, y: 2 }, { x: 3, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 2 }] }],
            },
            {
              id: 'annex',
              outer: { id: 'annex-outer', points: [{ x: 12, y: 1 }, { x: 17, y: 1 }, { x: 17, y: 4 }, { x: 12, y: 4 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [{
          id: 'override-second',
          levelId: second.id,
          footprint: {
            id: 'set-second',
            regions: [{
              id: 'second-main',
              outer: { id: 'second-outer', points: [{ x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const document = makeDocument(project, [], [], [], { levels: [ground, second] });
    const groundDxf = await dxfBlob(document, { levelId: ground.id }).text();
    const secondDxf = await dxfBlob(document, { levelId: second.id }).text();
    const groundSvg = await (await svgBlob(document, { levelId: ground.id })).text();
    const secondSvg = await (await svgBlob(document, { levelId: second.id })).text();
    const groundEntities = dxfLines(groundDxf);
    const secondEntities = dxfLines(secondDxf);
    const groundFacade = deriveFacadeDesign({ project, level: ground, walls: [], openings: [], storeyRole: 'base' });
    const secondFacade = deriveFacadeDesign({ project, level: second, walls: [], openings: [], storeyRole: 'top' });
    const markdown = summaryMarkdown(document, { issues: [], score: 100 });

    expect(groundEntities.filter((entity) => entity.layer === 'SHELL')).toHaveLength(8);
    expect(groundEntities.filter((entity) => entity.layer === 'SHELL_VOID')).toHaveLength(4);
    expect(secondEntities.filter((entity) => entity.layer === 'SHELL')).toHaveLength(4);
    expect(secondEntities.filter((entity) => entity.layer === 'SHELL_VOID')).toHaveLength(0);
    expect(groundFacade.ok).toBe(true);
    expect(secondFacade.ok).toBe(true);
    if (!groundFacade.ok || !secondFacade.ok) throw new Error('Facade parity fixture must derive.');
    expect(groundEntities.filter((entity) => entity.layer === 'FACADE')).toHaveLength(groundFacade.design.facadeElevations.length);
    expect(secondEntities.filter((entity) => entity.layer === 'FACADE')).toHaveLength(secondFacade.design.facadeElevations.length);
    groundFacade.design.edges.forEach((edge) => {
      expect(facadeEdgeInDxf(groundEntities, edge, project.depth)).toBe(true);
      expect(groundSvg).toContain(`data-facade-edge-id="${edge.id}" data-footprint-region-id="${edge.regionId}" data-footprint-ring-id="${edge.ringId}" data-footprint-ring-role="${edge.ringRole}"`);
    });
    secondFacade.design.edges.forEach((edge) => {
      expect(facadeEdgeInDxf(secondEntities, edge, project.depth)).toBe(true);
      expect(secondSvg).toContain(`data-facade-edge-id="${edge.id}" data-footprint-region-id="${edge.regionId}" data-footprint-ring-id="${edge.ringId}" data-footprint-ring-role="${edge.ringRole}"`);
    });
    const groundBoundaryComments = dxfComments(groundDxf).filter((comment) => comment.startsWith('FACADE_BOUNDARY '));
    const secondBoundaryComments = dxfComments(secondDxf).filter((comment) => comment.startsWith('FACADE_BOUNDARY '));
    expect(groundBoundaryComments).toHaveLength(groundFacade.design.facadeElevations.length);
    expect(secondBoundaryComments).toHaveLength(secondFacade.design.facadeElevations.length);
    groundFacade.design.edges.forEach((edge) => {
      const identity = groundBoundaryComments.find((candidate) => candidate.endsWith(` EDGE ${edge.id}`));
      const lineage = dxfComments(groundDxf).find((candidate) => candidate.startsWith(`FACADE_BOUNDARY_LINEAGE EDGE ${edge.id} `));
      const geometry = dxfComments(groundDxf).find((candidate) => candidate.startsWith(`FACADE_BOUNDARY_MM EDGE ${edge.id} `));
      expect(identity).toBeDefined();
      expect(lineage).toContain(` SET ${edge.footprintSetId} REGION ${edge.regionId} RING ${edge.ringId} ROLE ${edge.ringRole.toUpperCase()} INDEX ${edge.edgeIndex}`);
      expect(geometry).toContain(` START ${edge.start.xMm},${edge.start.yMm} END ${edge.end.xMm},${edge.end.yMm} LENGTH ${edge.lengthMm}`);
    });
    secondFacade.design.edges.forEach((edge) => {
      expect(secondBoundaryComments.some((candidate) => candidate.endsWith(` EDGE ${edge.id}`))).toBe(true);
      const geometry = dxfComments(secondDxf).find((candidate) => candidate.startsWith(`FACADE_BOUNDARY_MM EDGE ${edge.id} `));
      expect(geometry).toContain(` START ${edge.start.xMm},${edge.start.yMm} END ${edge.end.xMm},${edge.end.yMm} LENGTH ${edge.lengthMm}`);
    });
    expect(groundDxf).not.toMatch(/[^\x00-\x7f]/);
    expect(secondDxf).not.toMatch(/[^\x00-\x7f]/);
    expect(markdown).toContain('階別外形の正味合計 110.0㎡');
  });

  it('round-trips arbitrarily long Unicode facade lineage through chunked ASCII DXF comments', async () => {
    const level: Level = { id: 'level_long_lineage', name: 'Long lineage', elevation: 0, height: 3.4, locked: false };
    const setId = `set-${'s'.repeat(120)}-東京`;
    const regionId = `region-${'r'.repeat(118)}-中庭`;
    const ringId = `ring-${'g'.repeat(116)}-外周`;
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 9,
      depth: 7,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: setId,
          regions: [{
            id: regionId,
            outer: { id: ringId, points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 7 }, { x: 0, y: 7 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const document = makeDocument(project, [], [], [], { levels: [level] });
    const dxf = await dxfBlob(document, { levelId: level.id }).text();
    const svg = await (await svgBlob(document, { levelId: level.id })).text();
    const facade = deriveFacadeDesign({ project, level, walls: [], openings: [], storeyRole: 'base' });
    expect(facade.ok).toBe(true);
    if (!facade.ok) throw new Error('Long-lineage facade fixture must derive.');
    const lineage = dxfLosslessFacadeLineage(dxf);

    expect(lineage).toHaveLength(facade.design.facadeElevations.length);
    facade.design.facadeElevations.forEach((elevation, index) => {
      const edge = facade.design.edges.find((candidate) => candidate.id === elevation.edgeId);
      expect(edge).toBeDefined();
      if (!edge) return;
      const reference = `F${String(index).padStart(4, '0')}`;
      expect(lineage.get(reference)).toEqual(new Map([
        ['ELEVATION', elevation.id],
        ['EDGE', edge.id],
        ['SET', setId],
        ['REGION', regionId],
        ['RING', ringId],
        ['ROLE', edge.ringRole.toUpperCase()],
        ['INDEX', String(edge.edgeIndex)],
      ]));
      expect(svg).toContain(`data-facade-edge-id="${edge.id}" data-footprint-region-id="${regionId}" data-footprint-ring-id="${ringId}"`);
    });
    expect(dxfComments(dxf).filter((comment) => comment.startsWith('FACADE_BOUNDARY_MM_V2 '))).toHaveLength(facade.design.facadeElevations.length);
    expect(dxfComments(dxf).every((comment) => comment.length <= 160)).toBe(true);
    expect(dxf).not.toMatch(/[^\x00-\x7f]/);
  });

  it('creates a CRC-valid non-empty all-level ZIP without cross-level drawing contamination', async () => {
    const project = { ...createDefaultProject('retail'), name: 'ZIP integration' };
    const ground: Level = { id: 'level_ground', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const second: Level = { id: 'level_second', name: 'Second', elevation: 3.5, height: 1.95, locked: false };
    const groundWall: Wall = { id: 'wall_ground', name: 'Ground wall', levelId: ground.id, start: { x: 1, y: 2 }, end: { x: 7, y: 2 }, thickness: 0.15, height: 3, baseOffset: 0, phase: 'new', locked: false };
    const secondWall: Wall = { ...groundWall, id: 'wall_second', name: 'Second wall', levelId: second.id, start: { x: 1, y: 7 }, end: { x: 7, y: 7 } };
    const document = makeDocument(
      project,
      [zone('zone_ground', ground.id, 'Ground zone'), zone('zone_second', second.id, 'Second zone', 4)],
      [fixture('fixture_ground', ground.id, 'Ground fixture'), fixture('fixture_second', second.id, 'Second fixture', 4)],
      [],
      {
        levels: [ground, second],
        walls: [groundWall, secondWall],
        assets: [
          { id: 'asset_ground', name: 'ground.png', mimeType: 'image/png', storageKey: 'blob_ground', byteLength: 8, updatedAt: '2026-01-01T00:00:00.000Z' },
          { id: 'asset_second', name: 'second.png', mimeType: 'image/png', storageKey: 'blob_second', byteLength: 8, updatedAt: '2026-01-01T00:00:00.000Z' },
          { id: 'asset_unused', name: 'unused.png', mimeType: 'image/png', storageKey: 'blob_unused', byteLength: 4, updatedAt: '2026-01-01T00:00:00.000Z' },
        ],
        underlays: [
          { id: 'underlay_ground', name: 'Ground underlay', levelId: ground.id, assetModelId: 'asset_ground', x: 0, y: 0, scale: 1, rotation: 0, opacity: 0.3, visible: true, locked: true },
          { id: 'underlay_second', name: 'Second underlay', levelId: second.id, assetModelId: 'asset_second', x: 0, y: 0, scale: 1, rotation: 0, opacity: 0.3, visible: true, locked: true },
        ],
      },
    );
    const loadAssetBlob = async (key: string) => key === 'blob_unused' ? null : validPngBlob();
    const renderPng = async (_document: typeof document, options: { levelId?: string }) => new Blob([`PNG:${options.levelId}`], { type: 'image/png' });
    const pdfValidationByScope = new Map<string, ValidationResult>();
    const renderDrawingPdf = async (scopedDocument: typeof document, options: { levelId?: string }) => new Blob([
      JSON.stringify(pdfArtifactLineage(scopedDocument, 'a3-jis-plan', options.levelId)),
    ], { type: 'application/pdf' });
    const renderPdf = async (scopedDocument: typeof document, scopedValidation: ValidationResult, preview: Blob | null, options: { levelId?: string }) => {
      pdfValidationByScope.set(options.levelId ?? 'building', scopedValidation);
      return new Blob([JSON.stringify({
        ...pdfArtifactLineage(scopedDocument, options.levelId ? 'a4-level-report' : 'a4-building-report', options.levelId),
        preview: preview ? 'preview' : 'plan',
      })], { type: 'application/pdf' });
    };
    const archiveBlob = await zipBlob(
      document,
      { issues: [], score: 100 },
      minimalGlbBlob(),
      new Blob(['3D'], { type: 'image/png' }),
      { loadAssetBlob, renderPng, renderDrawingPdf, renderPdf },
    );
    const archive = await JSZip.loadAsync(await archiveBlob.arrayBuffer(), { checkCRC32: true });
    const root = `${fileStem(project, document.updatedAt)}/`;
    const groundPath = `${root}drawings/levels/01_Ground/`;
    const secondPath = `${root}drawings/levels/02_Second/`;

    expect(archive.file(`${root}drawings/plan.svg`)).toBeNull();
    for (const path of [groundPath, secondPath]) {
      for (const filename of ['plan.svg', 'plan.png', 'plan.dxf', 'plan-a3.pdf', 'plan.pdf']) {
        const file = archive.file(`${path}${filename}`);
        expect(file, `${path}${filename}`).not.toBeNull();
        expect((await file!.async('uint8array')).byteLength).toBeGreaterThan(0);
      }
    }
    const groundSvg = await archive.file(`${groundPath}plan.svg`)!.async('string');
    const secondSvg = await archive.file(`${secondPath}plan.svg`)!.async('string');
    expect(groundSvg).toContain('data-wall-id="wall_ground"');
    expect(groundSvg).not.toContain('data-wall-id="wall_second"');
    expect(groundSvg).toContain('data-underlay-id="underlay_ground"');
    expect(groundSvg).not.toContain('data-underlay-id="underlay_second"');
    expect(secondSvg).toContain('data-wall-id="wall_second"');
    expect(secondSvg).not.toContain('data-wall-id="wall_ground"');
    expect(secondSvg).toContain('data-underlay-id="underlay_second"');
    expect(secondSvg).not.toContain('data-underlay-id="underlay_ground"');
    expect(await archive.file(`${groundPath}plan.png`)!.async('string')).toBe(`PNG:${ground.id}`);
    expect(await archive.file(`${secondPath}plan.png`)!.async('string')).toBe(`PNG:${second.id}`);
    const groundA3Lineage = JSON.parse(await archive.file(`${groundPath}plan-a3.pdf`)!.async('string'));
    const secondA3Lineage = JSON.parse(await archive.file(`${secondPath}plan-a3.pdf`)!.async('string'));
    const groundA4Lineage = JSON.parse(await archive.file(`${groundPath}plan.pdf`)!.async('string'));
    const secondA4Lineage = JSON.parse(await archive.file(`${secondPath}plan.pdf`)!.async('string'));
    expect(groundA3Lineage).toEqual(pdfArtifactLineage(document, 'a3-jis-plan', ground.id));
    expect(secondA3Lineage).toEqual(pdfArtifactLineage(document, 'a3-jis-plan', second.id));
    expect(groundA4Lineage).toEqual({ ...pdfArtifactLineage(document, 'a4-level-report', ground.id), preview: 'plan' });
    expect(secondA4Lineage).toEqual({ ...pdfArtifactLineage(document, 'a4-level-report', second.id), preview: 'plan' });
    expect(groundA3Lineage.fileId).not.toBe(secondA3Lineage.fileId);
    expect(groundA4Lineage.fileId).not.toBe(secondA4Lineage.fileId);
    expect(groundA3Lineage.fileId).not.toBe(groundA4Lineage.fileId);
    expect(pdfArtifactLineage(document, 'a3-jis-plan', ground.id)).toEqual(
      pdfArtifactLineage(document, 'a3-jis-plan', ground.id),
    );
    for (const lineage of [groundA3Lineage, secondA3Lineage, groundA4Lineage, secondA4Lineage]) {
      expect(lineage.fileId).toMatch(/^[0-9a-f]{32}$/);
      expect(lineage.title).toContain(`project:${project.id}`);
      expect(lineage.title).toContain(`level:${lineage.levelId}`);
      expect(lineage.title).toContain(lineage.drawingProfile);
      expect(lineage.subject).toContain(`profile=${lineage.drawingProfile}`);
      expect(lineage.subject).toContain(`projectId=${project.id}`);
      expect(lineage.subject).toContain(`levelId=${lineage.levelId}`);
    }
    expect(pdfValidationByScope.get(ground.id)?.issues.some((issue) => issue.ruleId === 'geometry.level.minimum-height')).toBe(false);
    expect(pdfValidationByScope.get(second.id)?.issues.some((issue) => issue.ruleId === 'geometry.level.minimum-height' && issue.levelId === second.id)).toBe(true);
    expect(pdfValidationByScope.get('building')?.issues.some((issue) => issue.ruleId === 'geometry.level.minimum-height' && issue.levelId === second.id)).toBe(true);
    const buildingA4Lineage = JSON.parse(await archive.file(`${root}project/report.pdf`)!.async('string'));
    expect(buildingA4Lineage).toEqual({
      ...pdfArtifactLineage(document, 'a4-building-report'),
      preview: 'preview',
    });
    const groundDxf = await archive.file(`${groundPath}plan.dxf`)!.async('string');
    const secondDxf = await archive.file(`${secondPath}plan.dxf`)!.async('string');
    expect(groundDxf).toContain('LEVEL Ground');
    expect(groundDxf).not.toContain('LEVEL Second');
    expect(secondDxf).toContain('LEVEL Second');
    expect(secondDxf).not.toContain('LEVEL Ground');
    expect(await archive.file(`${root}project/zones.csv`)!.async('string')).toContain(`${second.id},${second.name}`);
    expect(await archive.file(`${root}project/fixtures.csv`)!.async('string')).toContain(`${ground.id},${ground.name}`);
    expect(archive.file(`${root}project/floorplan.json`)).not.toBeNull();
    expect(archive.file(`${root}project/project.json`)).toBeNull();
    expect(await archive.file(`${root}README.txt`)!.async('string')).toContain('全館表紙＋全階ページの統合レポートPDF');
    expect(archive.file(`${root}assets/underlays/asset_ground_ground.png`)).not.toBeNull();
    expect(archive.file(`${root}assets/underlays/asset_second_second.png`)).not.toBeNull();
    expect(Object.keys(archive.files).some((path) => path.includes('asset_unused'))).toBe(false);
    expect(archive.file(`${root}models/scene.glb`)).not.toBeNull();
    expect(archive.file(`${root}models/store.glb`)).toBeNull();

    const nonDirectoryFiles = Object.values(archive.files).filter((entry) => !entry.dir);
    for (const file of nonDirectoryFiles) expect((await file.async('uint8array')).byteLength).toBeGreaterThan(0);
  });

  it('omits corrupt or metadata-mismatched binary artifacts while preserving the complete 2D package', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const level = document.levels[0];
    document.updatedAt = '2026-02-03T04:05:06.000Z';
    document.assets = [
      { id: 'asset_corrupt', name: 'corrupt.png', mimeType: 'image/png', storageKey: 'blob_corrupt', byteLength: 8, updatedAt: document.updatedAt },
      { id: 'asset_mismatch', name: 'mismatch.png', mimeType: 'image/png', storageKey: 'blob_mismatch', byteLength: 9, updatedAt: document.updatedAt },
    ];
    document.underlays = document.assets.map((asset, index) => ({
      id: `underlay_${index}`,
      name: asset.name,
      levelId: level.id,
      assetModelId: asset.id,
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 0.5,
      visible: true,
      locked: true,
    }));
    const archiveBlob = await zipBlob(
      document,
      { issues: [], score: 100 },
      new Blob(['not a glb'], { type: 'model/gltf-binary' }),
      null,
      {
        loadAssetBlob: async (key) => key === 'blob_corrupt' ? new Blob(['12345678'], { type: 'image/png' }) : validPngBlob(),
        renderPng: async () => new Blob(['PLAN PNG'], { type: 'image/png' }),
        renderDrawingPdf: async () => new Blob(['A3 PDF'], { type: 'application/pdf' }),
        renderPdf: async () => new Blob(['PDF'], { type: 'application/pdf' }),
      },
    );
    const archive = await JSZip.loadAsync(await archiveBlob.arrayBuffer(), { checkCRC32: true });
    const root = `${fileStem(document.project, document.updatedAt)}/`;
    const planSvg = await archive.file(`${root}drawings/levels/01_${level.name}/plan.svg`)!.async('string');
    const readme = await archive.file(`${root}README.txt`)!.async('string');

    expect(planSvg).not.toContain('data-underlay-id=');
    expect(Object.keys(archive.files).some((path) => path.includes('asset_corrupt') || path.includes('asset_mismatch'))).toBe(false);
    expect(archive.file(`${root}models/scene.glb`)).toBeNull();
    expect(archive.file(`${root}project/floorplan.json`)).not.toBeNull();
    expect(readme).toContain('3Dモデル: 未収録');
  });

  it('rebuilds byte-identical ZIP envelopes from the same document and renderer outputs', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    document.updatedAt = '2026-02-03T04:05:06.000Z';
    const options = {
      renderPng: async () => new Blob(['PLAN PNG'], { type: 'image/png' }),
      renderDrawingPdf: async () => new Blob(['A3 PDF'], { type: 'application/pdf' }),
      renderPdf: async () => new Blob(['PDF'], { type: 'application/pdf' }),
    };
    const first = new Uint8Array(await (await zipBlob(document, { issues: [], score: 100 }, minimalGlbBlob(), null, options)).arrayBuffer());
    const second = new Uint8Array(await (await zipBlob(document, { issues: [], score: 100 }, minimalGlbBlob(), null, options)).arrayBuffer());

    expect(second).toEqual(first);
  });

  it.each([
    ['both 3D artifacts', true, true],
    ['preview only', true, false],
    ['GLB only', false, true],
    ['neither 3D artifact', false, false],
  ])('keeps the expanded ZIP and README truthful when it contains %s', async (_label, includePreview, includeGlb) => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const preview = includePreview ? new Blob(['PNG'], { type: 'image/png' }) : null;
    const glb = includeGlb ? minimalGlbBlob() : null;
    const archiveBlob = await zipBlob(document, { issues: [], score: 100 }, glb, preview, {
      renderPng: async () => new Blob(['PLAN PNG'], { type: 'image/png' }),
      renderDrawingPdf: async () => new Blob(['A3 PDF'], { type: 'application/pdf' }),
      renderPdf: async () => new Blob(['PDF'], { type: 'application/pdf' }),
    });
    const archive = await JSZip.loadAsync(await archiveBlob.arrayBuffer(), { checkCRC32: true });
    const root = `${fileStem(document.project, document.updatedAt)}/`;
    const readme = await archive.file(`${root}README.txt`)!.async('string');

    expect(archive.file(`${root}views/3d-preview.png`) !== null).toBe(includePreview);
    expect(archive.file(`${root}models/scene.glb`) !== null).toBe(includeGlb);
    if (includePreview) {
      expect(readme).toContain('views/3d-preview.png  3Dビュー画像 (PNG)');
      expect(readme).not.toContain('3Dビュー画像: 未収録');
    } else {
      expect(readme).toContain('3Dビュー画像: 未収録（3D初期化/生成失敗でも2D出力は継続）');
      expect(readme).not.toContain('views/3d-preview.png');
    }
    if (includeGlb) {
      expect(readme).toContain('models/scene.glb  3Dモデル (glTF Binary, 単位m)');
      expect(readme).not.toContain('3Dモデル: 未収録');
    } else {
      expect(readme).toContain('3Dモデル: 未収録（3D初期化/生成失敗でも2D出力は継続）');
      expect(readme).not.toContain('models/scene.glb');
    }
  });
});

it('keeps exact DXF equipment outlines on explicit floor, attached and unverified projection layers',async()=>{
  const project=createDefaultProject('retail');
  const doc=makeDocument(project,[],[],[]);
  const level=doc.levels[0]!;
  const wall:Wall={id:'mount-wall',levelId:level.id,name:'Wall',start:{x:1,y:2},end:{x:8,y:2},height:2.8,thickness:.12,baseOffset:0,phase:'new',locked:false};
  const floor:Fixture={id:'counter',levelId:level.id,kind:'counter',name:'Counter',color:'#777777',x:2,y:4,width:1.5,depth:.8,height:.9,rotation:0,locked:false,placementMode:'floor'};
  const surface:Fixture={...floor,id:'pos',kind:'register',x:2.2,y:4.2,width:.36,depth:.368,height:.332,placementMode:'surface',supportFixtureId:floor.id};
  const missingSurface={...surface,id:'pos-missing',x:6,supportFixtureId:'missing'};
  const ac:Fixture={...floor,id:'ac',kind:'aircon',x:3,y:2,width:.799,depth:.385,height:.295,placementMode:'wall',wallMountBaseElevation:2.2};
  const hosted=planWallFixturePlacement(ac,wall,level.height)!;
  expect(hosted).toBeDefined();
  const unverified={...hosted,id:'ac-missing',hostWallId:'missing',x:7,y:4};
  const ceiling:Fixture={...ac,id:'ceiling-unit',x:5,y:5,placementMode:'ceiling'};
  doc.walls=[wall];doc.fixtures=[floor,surface,missingSurface,hosted,unverified,ceiling];
  const source=await dxfBlob(doc).text(),lines=dxfLines(source);
  for(const [fixture,layer] of [[floor,'FIXTURE'],[surface,'FIXTURE_SURFACE'],[missingSurface,'FIXTURE_SURFACE_UNVERIFIED'],[hosted,'FIXTURE_WALL_PROJECTION'],[unverified,'FIXTURE_WALL_UNVERIFIED'],[ceiling,'FIXTURE_CEILING_PROJECTION']] as const){
    const actual=lines.filter(l=>l.layer===layer);
    const points=fixturePolygon(fixture);
    expect(actual,layer).toHaveLength(4);
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length]!;
      const line=actual[i]!;
      expect([line.x1,line.y1,line.x2,line.y2]).toEqual([a.x,project.depth-a.y,b.x,project.depth-b.y].map(v=>Number(v.toFixed(3))));
    });
  }
  expect(dxfComments(source)).toContain('FIXTURE_MOUNT ID ac LAYER FIXTURE_WALL_PROJECTION HOST mount-wall SIDE '+hosted.hostWallSide+' FL_BASE_MM 2200 GEOMETRY_ONLY');
  expect(dxfComments(source)).toContain('FIXTURE_MOUNT ID pos LAYER FIXTURE_SURFACE SUPPORT counter FL_BASE_MM 900 GEOMETRY_ONLY');
  expect(dxfComments(source).some(v=>v.startsWith('FIXTURE_MOUNT ID ac-missing ')&&v.includes('FL_BASE_MM UNKNOWN'))).toBe(true);
  expect(dxfComments(source).some(v=>v.startsWith('FIXTURE_MOUNT ID pos-missing ')&&v.includes('FL_BASE_MM UNKNOWN'))).toBe(true);
});


it('places the CAD project title above all emitted dimension lines and annotation ascents without moving model geometry',async()=>{
  const base=createDefaultProject('retail');
  for(const shifted of [false,true]){
    const project:StoreProject={...base,name:'LONG PROJECT TITLE TO TEST ITS SEPARATE EXTERIOR ANNOTATION RAIL',frontage:10,depth:7.5,
      ...(shifted?{footprint:{schemaVersion:4 as const,coordinateUnit:'m' as const,base:{id:'shifted-set',regions:[{id:'shifted',outer:{id:'shifted-outer',points:[{x:2,y:1},{x:9,y:1},{x:9,y:6},{x:2,y:6}]},holes:[]}]},levelOverrides:[]}}:{footprint:undefined,shellPolygon:undefined})};
    const doc=makeDocument(project,[],[],[]);
    const source=await dxfBlob(doc).text(),lines=dxfLines(source);
    const tokens=source.split(/\r\n/);
    const texts:Array<{value:string,x:number,y:number,h:number}>=[];
    for(let i=0;i<tokens.length-1;i+=2){
      if(tokens[i]!=='0'||tokens[i+1]!=='TEXT')continue;
      const fields=new Map<string,string>();
      for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2)fields.set(tokens[j]!,tokens[j+1]!);
      texts.push({value:fields.get('1')??'',x:Number(fields.get('10')),y:Number(fields.get('20')),h:Number(fields.get('40'))});
    }
    const title=texts.find(t=>t.value.startsWith('PROJECT '))!;
    const other=texts.filter(t=>t!==title);
    expect(other.some(t=>t.value.startsWith('WIDTH '))).toBe(true);
    expect(title.x).toBe(shifted?2:0);
    const maxPriorY=Math.max(...lines.flatMap(l=>[l.y1,l.y2]),...other.map(t=>t.y+t.h*1.5));
    expect(title.y-maxPriorY).toBeGreaterThanOrEqual(.45-1e-8);
    expect(title.y-maxPriorY).toBeLessThan(.452);
    const shell=lines.filter(l=>l.layer==='SHELL');
    const minX=Math.min(...shell.flatMap(l=>[l.x1,l.x2])),maxX=Math.max(...shell.flatMap(l=>[l.x1,l.x2]));
    expect(maxX-minX).toBe(shifted?7:10);
    expect(lines.filter(l=>l.layer==='DIMENSION')).toHaveLength(10);
    expect(other.map(t=>t.value)).toContain(shifted?'WIDTH 7000 MM':'WIDTH 10000 MM');
  }
});


it('uses R12 centered alignment and rotated depth outside the dimension ticks at unchanged geometry',async()=>{
  for(const [frontage,depth] of [[10,7.5],[1.8,2.1],[45,35]] as const){
    const project={...createDefaultProject('retail'),frontage,depth,footprint:undefined,shellPolygon:undefined};
    const doc=makeDocument(project,[],[],[]);
    const source=await dxfBlob(doc).text(),tokens=source.split(/\r\n/);
    const labels:Map<string,string>[]=[];
    for(let i=0;i<tokens.length-1;i+=2){
      if(tokens[i]!=='0'||tokens[i+1]!=='TEXT')continue;
      const fields=new Map<string,string>();
      for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2)fields.set(tokens[j]!,tokens[j+1]!);
      if(fields.get('8')==='DIMENSION')labels.push(fields);
    }
    const width=labels.find(m=>m.get('1')?.startsWith('WIDTH '))!;
    const length=labels.find(m=>m.get('1')?.startsWith('DEPTH '))!;
    expect(width.get('1')).toBe(`WIDTH ${Math.round(frontage*1000)} MM`);
    expect(length.get('1')).toBe(`DEPTH ${Math.round(depth*1000)} MM`);
    for(const item of [width,length]){
      expect(item.get('72')).toBe('1');expect(item.get('73')).toBe('0');
      expect(item.get('10')).toBe(item.get('11'));expect(item.get('20')).toBe(item.get('21'));
    }
    expect(width.get('50')).toBe('0');expect(length.get('50')).toBe('90');
    expect(Number(width.get('11'))).toBeCloseTo(frontage/2,3);
    expect(Number(length.get('21'))).toBeCloseTo(depth/2,3);
    const lines=dxfLines(source).filter(l=>l.layer==='DIMENSION');
    const horizontal=lines.find(l=>l.y1===l.y2&&Math.abs(l.x2-l.x1-frontage)<.001)!;
    const vertical=lines.find(l=>l.x1===l.x2&&Math.abs(l.y2-l.y1+depth)<.001)!;
    expect(lines).toHaveLength(10);
    expect(Number(width.get('21'))-horizontal.y1).toBeGreaterThanOrEqual(.12-.001);
    expect(vertical.x1-Number(length.get('11'))).toBeGreaterThanOrEqual(.22-.001);
    expect(Number(length.get('11'))).toBeLessThan(Math.min(...lines.flatMap(l=>[l.x1,l.x2]))-.10);
    expect(horizontal.x1).toBe(0);expect(horizontal.x2).toBe(frontage);
    expect(vertical.y1).toBe(depth);expect(vertical.y2).toBe(0);
  }
});


it('fits readable CAD zone labels inside clear authored bounds, and uses coordinate schedule when no fit exists',async()=>{
  const project={...createDefaultProject('retail'),frontage:10,depth:8,footprint:undefined,shellPolygon:undefined};
  const doc=makeDocument(project,[],[],[]),level=doc.levels[0]!;
  const roomy:Zone={id:'roomy',name:'客席',kind:'dining',levelId:level.id,x:1,y:1,width:5,depth:3,color:'#77aa77',locked:false,required:false,notes:''};
  const tiny:Zone={...roomy,id:'tiny',name:'長い名前'+ 'LONG'.repeat(100),x:7,y:1,width:.3,depth:.3};
  doc.zones=[roomy,tiny];
  doc.fixtures=[{id:'blocker',name:'Counter',kind:'counter',levelId:level.id,x:1,y:1,width:5,depth:1,height:.9,rotation:0,color:'#777777',locked:false,placementMode:'floor'}];
  const source=await dxfBlob(doc).text(),tokens=source.split(/\r\n/);
  const textFields:Map<string,string>[]=[];
  for(let i=0;i<tokens.length-1;i+=2){if(tokens[i]!=='0'||tokens[i+1]!=='TEXT')continue;
    const fields=new Map<string,string>();for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2)fields.set(tokens[j]!,tokens[j+1]!);
    textFields.push(fields);
  }
  const roomyLabel=textFields.find(m=>m.get('1')==='ZONE_1 15.0m2')!;
  expect(roomyLabel).toBeDefined();expect(roomyLabel.get('72')).toBe('1');expect(Number(roomyLabel.get('40'))).toBeGreaterThanOrEqual(.18);
  // Convert CAD Y to authored Y; text sits after the upper occupied strip.
  expect(project.depth-Number(roomyLabel.get('20'))).toBeGreaterThan(2.4);
  const schedule=textFields.find(m=>m.get('1')?.startsWith('ZONE SCHEDULE'))!;
  const tinyLabel=textFields.find(m=>m.get('1')?.startsWith('ZONE_2 ')&&m.get('1')?.endsWith('0.1m2'))!;
  const coordinates=textFields.find(m=>m.get('1')?.startsWith('ZONE_2 BOUNDS'))!;
  expect(schedule).toBeDefined();expect(tinyLabel).toBeDefined();expect(coordinates).toBeDefined();
  expect(Number(tinyLabel.get('10'))).toBeGreaterThan(project.frontage);
  expect(coordinates.get('1')).toBe('ZONE_2 BOUNDS X7.000..7.300 Y6.700..7.000');
  expect(Number(tinyLabel.get('40'))).toBeGreaterThanOrEqual(.18);
  expect(dxfLines(source).filter(l=>l.layer==='ZONE')).toHaveLength(8);
  const zoneMeta=dxfComments(source).filter(c=>c.startsWith('ZONE_META_V1 KEY ZONE_2 FIELD NAME '));
  expect(zoneMeta.length).toBeGreaterThan(1);expect(zoneMeta.every(c=>c.length<=160)).toBe(true);
});


it('keeps compact facade schedule below all existing geometry and other annotations, while preserving primary identity',async()=>{
  const project={...createDefaultProject('retail'),frontage:10,depth:7.5,footprint:undefined,shellPolygon:undefined};
  const source=await dxfBlob(makeDocument(project,[],[],[])).text();
  const lines=dxfLines(source),tokens=source.split(/\r\n/);
  const texts:Map<string,string>[]=[];
  for(let i=0;i<tokens.length-1;i+=2){if(tokens[i]!=='0'||tokens[i+1]!=='TEXT')continue;
    const fields=new Map<string,string>();for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2)fields.set(tokens[j]!,tokens[j+1]!);
    texts.push(fields);
  }
  const facade=texts.filter(t=>t.get('8')==='FACADE');
  const other=texts.filter(t=>t.get('8')!=='FACADE');
  expect(facade.length).toBeGreaterThan(2);
  expect(facade[0]!.get('1')).toMatch(/^PRIMARY FACADE/);
  expect(facade.some(t=>t.get('1')?.startsWith('EDGE START (M)'))).toBe(true);
  expect(facade.some(t=>t.get('1')?.startsWith('EDGE END (M)'))).toBe(true);
  expect(facade.every(t=>t.get('1')!=='M')).toBe(true);
  expect(facade.every(t=>Number(t.get('40'))===.18&&(t.get('1')??'').length<=Math.floor(10/(.18*1.5)))).toBe(true);
  const lowerBound=Math.min(...lines.flatMap(l=>[l.y1,l.y2]),...other.map(t=>Number(t.get('20'))-Number(t.get('40'))*.5));
  expect(Math.max(...facade.map(t=>Number(t.get('20'))+.27))).toBeLessThan(lowerBound-.2);
  facade.slice(1).forEach((t,i)=>expect(Number(facade[i]!.get('20'))-Number(t.get('20'))).toBeCloseTo(.39,3));
  expect(dxfComments(source).filter(c=>c.startsWith('FACADE_PRIMARY_V1')).every(c=>c.length<=160)).toBe(true);
});


it('exports readable ACI layer defaults, preserves warning red, and matches linetype pattern length to dash elements',async()=>{
  const source=await dxfBlob(makeDocument(createDefaultProject('retail'),[],[],[])).text();
  const tokens=source.split(/\r\n/);
  const layers=new Map<string,{color:number;linetype:string}>();
  const patterns=new Map<string,{length:number;elements:number[]}>();
  for(let i=0;i<tokens.length-1;i+=2){
    if(tokens[i]!=='0'||!['LAYER','LTYPE'].includes(tokens[i+1]!))continue;
    const type=tokens[i+1],fields=new Map<string,string>(),elements:number[]=[];
    for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2){
      fields.set(tokens[j]!,tokens[j+1]!);if(tokens[j]==='49')elements.push(Number(tokens[j+1]));
    }
    const name=fields.get('2')!;
    if(type==='LAYER')layers.set(name,{color:Number(fields.get('62')),linetype:fields.get('6')!});
    else patterns.set(name,{length:Number(fields.get('40')),elements});
  }
  expect(layers.get('FIXTURE')).toEqual({color:153,linetype:'CONTINUOUS'});
  expect(layers.get('FIXTURE_WALL_PROJECTION')).toEqual({color:135,linetype:'DASHED'});
  expect(layers.get('FIXTURE_SURFACE')).toEqual({color:213,linetype:'CONTINUOUS'});
  expect(layers.get('ZONE')?.color).toBe(95);expect(layers.get('TEXT')?.color).toBe(7);
  expect(layers.get('DIMENSION')?.color).toBe(42);
  for(const name of ['DIAGNOSTIC','WALL_DEMOLISH','FIXTURE_WALL_UNVERIFIED','FIXTURE_SURFACE_UNVERIFIED','OBSTACLE'])expect(layers.get(name)?.color).toBe(1);
  expect(layers.get('WALL_CENTER')?.linetype).toBe('CENTER');
  for(const p of patterns.values())expect(p.length).toBeCloseTo(p.elements.reduce((n,x)=>n+Math.abs(x),0),9);
});


it('declares native R12 and preserves metre coordinate contract and selected entity identities in APPID XDATA',async()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
  doc.zones=[{id:'zone-a',name:'厨房',kind:'dining',levelId:level.id,x:1,y:1,width:3,depth:2,color:'#777777',locked:false,required:false,notes:''}];
  doc.fixtures=[{id:'fixture-a',name:'機器',kind:'counter',levelId:level.id,x:1,y:1,width:1,depth:.6,height:.9,rotation:0,color:'#777777',locked:false,placementMode:'floor'}];
  const source=await dxfBlob(doc).text(),tokens=source.split(/\r\n/);
  expect(source).toContain('9\r\n$ACADVER\r\n1\r\nAC1009');
  expect(source).not.toContain('$INSUNITS');expect(source).not.toContain('$MEASUREMENT');
  expect(source).toContain('0\r\nAPPID\r\n2\r\nFLOORPLAN\r\n70\r\n0');
  expect(source).toContain('AUTO SCALING NOT GUARANTEED');
  const items:{layer:string;types:string[];values:string[]}[]=[];
  for(let i=0;i<tokens.length-1;i+=2){
    if(tokens[i]!=='0'||!['LINE','TEXT'].includes(tokens[i+1]!))continue;
    let layer='',appid='',values:string[]=[],types:string[]=[];
    for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2){
      if(tokens[j]==='8')layer=tokens[j+1]!;
      if(tokens[j]==='1001')appid=tokens[j+1]!;
      if(tokens[j]==='1000'){values.push(tokens[j+1]!);types.push(tokens[j]!);}
    }
    if(appid==='FLOORPLAN')items.push({layer,types,values});
  }
  const shell=items.find(e=>e.layer==='SHELL')!;
  expect(shell.values).toEqual(expect.arrayContaining(['SCHEMA=1','MODEL_UNIT=M','METRES_PER_UNIT=1','PRECISION_MM=1','ROLE=SHELL']));
  const zone=items.find(e=>e.layer==='ZONE')!;
  expect(zone.values).toEqual(expect.arrayContaining(['ROLE=ZONE','KEY=ZONE_1','NAME UTF8HEX 1/1 E58EA8E688BF']));
  const fixture=items.find(e=>e.layer==='FIXTURE')!;
  expect(fixture.values).toEqual(expect.arrayContaining(['ROLE=FIXTURE','NAME UTF8HEX 1/1 E6A99FE599A8']));
  expect(items.some(e=>e.layer==='FACADE'&&e.values.includes('ROLE=FACADE'))).toBe(true);
  expect(items.some(e=>e.layer==='TEXT'&&e.values.includes('ROLE=DRAWING_TITLE')&&e.values.includes('MODEL_UNIT=M'))).toBe(true);
  expect(items.every(e=>e.values.every(v=>v.length<=255))).toBe(true);
  expect(dxfLines(source).filter(l=>l.layer==='SHELL')).toHaveLength(4);
});


it('shares rotated surface support status and reference FL across CSV, SVG, DXF and A4 data, without inventing invalid FL',async()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
  const support:Fixture={id:'rot-support',name:'Support',kind:'counter',levelId:level.id,x:2,y:2,width:1.5,depth:.6,height:.95,rotation:37.125,color:'#888888',locked:false,placementMode:'floor'};
  const child:Fixture={...support,id:'rot-child',name:'POS',kind:'register',width:.36,depth:.368,height:.332,x:2.57,y:2.116,placementMode:'surface',supportFixtureId:support.id};
  const bad:Fixture={...child,id:'rot-invalid',x:6,y:5};
  doc.fixtures=[support,child,bad];
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
  const index=(name:string)=>csv[0]!.indexOf(name);
  const row=(id:string)=>csv.find(l=>l[index('什器ID')]===id)!;
  expect(row(child.id)[index('回転(度)')]).toBe('37.125');
  expect(row(child.id)[index('FL下端参考(mm)')]).toBe('950');
  expect(row(child.id)[index('載置支持状態')]).toBe('幾何検証済・参考高さ');
  expect(row(bad.id)[index('FL下端参考(mm)')]).toBe('');
  expect(row(bad.id)[index('載置支持状態')]).toBe('支持不成立・要確認');
  const a4=equipmentScheduleEntries(doc);
  expect(a4[1]!.lines[4]).toContain('回転 37.125°');
  expect(a4[1]!.lines[5]).toContain('FL+950mm');
  expect(a4[2]!.lines[5]).toContain('要確認');expect(a4[2]!.lines[5]).not.toContain('FL+');
  const svg=await (await svgBlob(doc)).text();
  const polygon=(id:string)=>svg.match(new RegExp('<polygon[^>]*data-fixture-id="'+id+'"[^>]*/>'))?.[0]??'';
  expect(polygon(child.id)).toContain('data-surface-support-id="rot-support" data-surface-support-status="grounded" data-reference-fl-base-mm="950"');
  expect(polygon(bad.id)).toContain('data-surface-support-status="invalid"');expect(polygon(bad.id)).not.toContain('data-reference-fl-base-mm');
  const dxf=await dxfBlob(doc).text();
  expect(dxfComments(dxf)).toContain('FIXTURE_MOUNT ID rot-child LAYER FIXTURE_SURFACE SUPPORT rot-support FL_BASE_MM 950 GEOMETRY_ONLY');
  expect(dxfComments(dxf)).toContain('FIXTURE_MOUNT ID rot-invalid LAYER FIXTURE_SURFACE_UNVERIFIED SUPPORT rot-support FL_BASE_MM UNKNOWN GEOMETRY_ONLY');
  expect(dxfLines(dxf).filter(e=>e.layer==='FIXTURE_SURFACE')).toHaveLength(4);
  expect(dxfLines(dxf).filter(e=>e.layer==='FIXTURE_SURFACE_UNVERIFIED')).toHaveLength(4);
});


it('distinguishes registered local dimensions and unrotated XY anchor from rotated plan projection bounds in CSV/XDATA',async()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
  const fixture:Fixture={id:'angle-fixture',name:'Counter',kind:'counter',levelId:level.id,x:7,y:2.45,width:1.5,depth:.6,height:.95,rotation:37.125,color:'#888888',locked:false,placementMode:'floor'};
  doc.fixtures=[fixture];
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
  const field=(name:string)=>csv[1]![csv[0]!.indexOf(name)];
  expect(field('X(m)')).toBe('7.000');expect(field('Y(m)')).toBe('2.450');
  expect(field('幅(mm)')).toBe('1500');expect(field('奥行(mm)')).toBe('600');
  expect(field('XY位置基準')).toContain('回転前基準矩形左上');
  const angle=37.125*Math.PI/180,wx=Math.abs(1.5*Math.cos(angle))+Math.abs(.6*Math.sin(angle)),wy=Math.abs(1.5*Math.sin(angle))+Math.abs(.6*Math.cos(angle));
  const projectionMm=[(7.75-wx/2)*1000,(2.75-wy/2)*1000,wx*1000,wy*1000];
  const expected=projectionMm.map(value=>Math.round(value)); // Existing SVG/DXF integer-mm contract.
  const csvExpected=projectionMm.map(value=>Number(value.toFixed(3))); // CSV representation only.
  ['平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)'].forEach((name,i)=>expect(Number(field(name))).toBe(csvExpected[i]));
  const dxf=await dxfBlob(doc).text();
  expect(dxf).toContain('XY_ANCHOR=UNROTATED_TOP_LEFT');expect(dxf).toContain('PLAN_AXES=X_RIGHT_Y_DOWN');expect(dxf).toContain('REG_W_MM=1500');expect(dxf).toContain('REG_D_MM=600');
  ['PLAN_X_MIN_MM','PLAN_Y_MIN_MM','PLAN_X_WIDTH_MM','PLAN_Y_WIDTH_MM'].forEach((key,i)=>expect(dxf).toContain(key+'='+expected[i]));
  expect(dxfLines(dxf).filter(e=>e.layer==='FIXTURE')).toHaveLength(4);
  const svg=await (await svgBlob(doc)).text();
  const poly=svg.match(/<polygon[^>]*data-fixture-id="angle-fixture"[^>]*\/>/)?.[0]??'';
  expect(poly).toContain('data-xy-anchor="unrotated-top-left" data-plan-axes="x-right-y-down" data-registered-width-mm="1500" data-registered-depth-mm="600"');
  ['data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm'].forEach((key,i)=>expect(poly).toContain(key+'="'+expected[i]+'"'));
});

it('uses XFX direct-ceiling validated FL in existing CSV and DXF XDATA only, preserves metre geometry and legacy ceiling rows',async()=>{
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
 const light:Fixture={id:'XFX-PLAN',name:'XFX450DEN LE9',kind:'custom',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',levelId:level.id,x:1,y:1,width:1.25,depth:.23,height:.05,rotation:30,color:'#fff',locked:false,placementMode:'ceiling',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface' as Fixture['shapeKey']};
 const panel:Fixture={...light,id:'LEGACY-PANEL',name:'PLP-P160EWF',kind:'aircon',x:4,width:.95,depth:.95,height:.04,assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',shapeKey:'aircon-cassette-panel'};
 const host:Ceiling={id:'light-host',name:'天井',levelId:level.id,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false},other={...host,id:'panel-host',x:3};
 doc.fixtures=[light,panel];doc.ceilings=[host,other];
 const invalid={...doc,ceilings:[{...host,width:1.5},other]},before=JSON.stringify(doc);
 const csv=async(d:typeof doc)=>(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
 const a=await csv(doc),b=await csv(invalid),index=a[0]!.indexOf('FL下端参考(mm)');
 expect(index).toBeGreaterThan(0);expect(a[0]).toEqual(b[0]);expect(a[1]![index]).toBe('2350');expect(b[1]![index]).toBe('');expect(a[2]).toEqual(b[2]);expect(a[2]![index]).toBe('');
 const dx=await dxfBlob(doc).text(),dy=await dxfBlob(invalid).text();
 const xdata=(s:string,id:string)=>{const tokens=s.split('\r\n');for(let i=0;i<tokens.length-1;i+=2){if(tokens[i]!=='0'||tokens[i+1]!=='LINE')continue;const values:string[]=[];for(let j=i+2;j<tokens.length-1&&tokens[j]!=='0';j+=2)if(tokens[j]==='1000')values.push(tokens[j+1]!);if(values.includes('FIXTURE_ID='+id))return values;}return [];};
 expect(xdata(dx,light.id)).toEqual(expect.arrayContaining(['PROJECTION_PURPOSE=CEILING_LIGHT','CEILING_HOST_STATUS=VALID','FL_BASE_MM=2350']));expect(xdata(dy,light.id)).toEqual(expect.arrayContaining(['CEILING_HOST_STATUS=NEEDS_REVIEW','FL_BASE_MM=UNKNOWN']));
 expect(xdata(dx,panel.id)).toEqual(xdata(dy,panel.id));expect(xdata(dx,panel.id).some(t=>t.startsWith('FL_BASE_MM'))).toBe(false);
 expect(dxfComments(dx)).toContain('FIXTURE_MOUNT ID XFX-PLAN LAYER FIXTURE_CEILING_PROJECTION CEILING_HOST VALID FL_BASE_MM 2350 GEOMETRY_ONLY');
 expect(dxfComments(dy)).toContain('FIXTURE_MOUNT ID XFX-PLAN LAYER FIXTURE_CEILING_PROJECTION CEILING_HOST NEEDS_REVIEW FL_BASE_MM UNKNOWN GEOMETRY_ONLY');
 expect(dxfLines(dx).filter(e=>e.layer==='FIXTURE_CEILING_PROJECTION')).toEqual(dxfLines(dy).filter(e=>e.layer==='FIXTURE_CEILING_PROJECTION'));
 const bad={...doc,fixtures:[{...light,placementMode:'floor' as const},panel]};expect((await csv(bad))[1]![index]).toBe('');expect(xdata(await dxfBlob(bad).text(),light.id)).toEqual(expect.arrayContaining(['CEILING_HOST_STATUS=NEEDS_REVIEW','FL_BASE_MM=UNKNOWN','PLACEMENT UTF8HEX 1/1 666C6F6F72']));
 expect(JSON.stringify(doc)).toBe(before);
});

it('QT300 full-envelope support across SVG, CSV, DXF and A4; millimeter spill or absent host never fabricates FL',async()=>{
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
 const support:Fixture={id:'qt-deck',name:'Support',kind:'counter',levelId:level.id,x:2,y:2,width:.6,depth:.4,height:.8,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const qt:Fixture={...support,id:'qt',name:'QT300',kind:'register',manufacturer:'東芝テック',model:'QT-300',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',x:2.1,y:2.06,width:.359,depth:.28,height:.419,placementMode:'surface',supportFixtureId:support.id};
 const invalid={...qt,id:'qt-spill',x:2.242},missing={...qt,id:'qt-missing',supportFixtureId:undefined};
 doc.fixtures=[support,qt,invalid,missing];const before=JSON.stringify(doc);
 const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
 const index=(name:string)=>csv[0]!.indexOf(name),row=(id:string)=>csv.find(l=>l[index('什器ID')]===id)!;
 expect(row(qt.id)[index('FL下端参考(mm)')]).toBe('800');for(const f of [invalid,missing])expect(row(f.id)[index('FL下端参考(mm)')]).toBe('');
 const a4=equipmentScheduleEntries(doc);expect(a4[1]!.lines[5]).toContain('FL+800mm');for(const r of a4.slice(2)){expect(r.lines[5]).toContain('要確認');expect(r.lines[5]).not.toContain('FL+');}
 const svg=await (await svgBlob(doc)).text(),polygon=(id:string)=>svg.match(new RegExp('<polygon[^>]*data-fixture-id="'+id+'"[^>]*/>'))?.[0]??'';
 expect(polygon(qt.id)).toContain('data-reference-fl-base-mm="800"');for(const f of [invalid,missing])expect(polygon(f.id)).not.toContain('data-reference-fl-base-mm');
 const dxf=await dxfBlob(doc).text();expect(dxfComments(dxf)).toContain('FIXTURE_MOUNT ID qt LAYER FIXTURE_SURFACE SUPPORT qt-deck FL_BASE_MM 800 GEOMETRY_ONLY');
 expect(dxfComments(dxf)).toContain('FIXTURE_MOUNT ID qt-spill LAYER FIXTURE_SURFACE_UNVERIFIED SUPPORT qt-deck FL_BASE_MM UNKNOWN GEOMETRY_ONLY');
 expect(JSON.stringify(doc)).toBe(before);
});

it('RFT parent envelope and deck metadata separate while child support FL is geometry-only and CSV unchanged schema',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const parent:Fixture={id:'rft',name:'RFT-120MTCJ',kind:'freezer',manufacturer:'ホシザキ',model:'RFT-120MTCJ',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed' as Fixture['shapeKey'],levelId:level.id,x:1,y:1,width:1.2,depth:.476,height:.8,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const child:Fixture={id:'child',name:'POS',kind:'register',levelId:level.id,x:1.5,y:1.026,width:.2,depth:.2,height:.3,rotation:0,color:'#888',locked:false,placementMode:'surface',supportFixtureId:'rft'};
 const bad={...child,id:'spill',y:1.025};d.fixtures=[parent,child,bad];const before=JSON.stringify(d);
 const a=equipmentScheduleEntries(d);expect(a[0]!.lines[5]).toContain('D450');expect(a[0]!.lines[5]).toContain('取手26mm除外');expect(a[1]!.lines[5]).toContain('FL+800mm');expect(a[2]!.lines[5]).toContain('要確認');expect(a[2]!.lines[5]).not.toContain('FL+');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name),row=(id:string)=>csv.find(l=>l[i('什器ID')]===id)!;
 expect(row('rft')[i('奥行(mm)')]).toBe('476');expect(row('child')[i('FL下端参考(mm)')]).toBe('800');expect(row('spill')[i('FL下端参考(mm)')]).toBe('');expect(csv[0]!.some(s=>s.includes('天板'))).toBe(false);
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-rft-support-deck-status="valid" data-rft-support-deck-w-mm="1200" data-rft-support-deck-d-mm="450"');expect(svg).toContain('data-rft-excluded-handle-mm="26"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('RFT_DECK_D_MM=450');expect(raw).toContain('RFT_EXCLUDED_HANDLE_MM=26');expect(dxfComments(raw)).toContain('FIXTURE_MOUNT ID child LAYER FIXTURE_SURFACE SUPPORT rft FL_BASE_MM 800 GEOMETRY_ONLY');
 const invalid={...d,fixtures:[{...parent,depth:.45},child,bad]};expect(equipmentScheduleEntries(invalid)[0]!.mountNeedsReview).toBe(true);const invalidSvg=await (await svgBlob(invalid)).text();expect(invalidSvg).toContain('data-rft-support-deck-status="needs-review"');expect(invalidSvg).not.toContain('data-rft-support-deck-d-mm=');
 expect(JSON.stringify(d)).toBe(before);
});

it('SAR open-top no-support reference crossformat: no inferred FL or ceiling/surface, old unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'sar',name:'SAR-ES120FU',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass' as Fixture['shapeKey'],levelId:level.id,x:1,y:1,width:1.17,depth:.87,height:.83,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const child:Fixture={id:'sar-child',name:'POS',kind:'register',levelId:level.id,x:1.4,y:1.3,width:.2,depth:.2,height:.3,rotation:0,color:'#888',locked:false,placementMode:'surface',supportFixtureId:f.id};
 const wrong:Fixture={...f,id:'sar-resize',depth:.9};const old:Fixture={...f,id:'sar-old',assetPresetId:'panasonic-sar-es120fu',shapeKey:'showcase-island'};
 d.fixtures=[f,child,wrong,old];const before=JSON.stringify(d);
 const a=equipmentScheduleEntries(d);expect(a[0]!.lines[5]).toContain('上面開放・載置支持面なし');expect(a[1]!.lines[5]).toContain('要確認');expect(a[1]!.lines[5]).not.toContain('FL+');expect(a[2]!.mountNeedsReview).toBe(true);expect(a[3]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name),row=(id:string)=>csv.find(l=>l[i('什器ID')]===id)!;
 expect(row('sar')[i('奥行(mm)')]).toBe('870');expect(row('sar-child')[i('FL下端参考(mm)')]).toBe('');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-sar-open-top-reference="valid" data-sar-top-support="none"');expect(svg).toContain('data-sar-open-top-reference="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('SAR_TOP_SUPPORT=NONE');expect(raw).toContain('SAR_NOMINAL_INNER_W_MM=1090');expect(raw).toContain('SAR_TRAY_FLOOR_LOCAL_REFERENCE_MM=484');expect(dxfComments(raw)).toContain('FIXTURE_MOUNT ID sar-child LAYER FIXTURE_SURFACE_UNVERIFIED SUPPORT sar FL_BASE_MM UNKNOWN GEOMETRY_ONLY');
 expect(JSON.stringify(d)).toBe(before);
});

it('MGTX CSV same schema nominal caveat and A4/SVG/DXF explicitly unknown actual projection, no false FL',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'mgtx',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],levelId:level.id,x:1,y:1,width:1.2,depth:.6,height:1,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);expect(a[0]!.mountNeedsReview).toBe(true);expect(a[0]!.lines[3]).toContain('公称参考');expect(a[0]!.lines[5]).toContain('前面突出・全占有未確認');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('600');expect(csv[1]![i('FL下端参考(mm)')]).toBe('');expect(csv[1]![i('XY位置基準')]).toContain('前面突出・全占有未確認');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-actual-front-projection-status="unverified"');expect(svg).toContain('data-mgtx-top-support="none"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('ACTUAL_FRONT_PROJECTION_STATUS=UNVERIFIED');expect(raw).toContain('MGTX_WORK_HEIGHT_MM=800');expect(raw).toContain('MGTX_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('QT30H fixed18 support reference crossformat: strict whole footprint, no false FL when 1mm overhang or absent host',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const support:Fixture={id:'qt30h-deck',name:'Support',kind:'counter',levelId:level.id,x:2,y:2,width:.6,depth:.4,height:.8,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const f:Fixture={...support,id:'qt30h',name:'QT-30H',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18' as Fixture['shapeKey'],x:2.1,y:2.06,width:.295,depth:.265,height:.142,placementMode:'surface',supportFixtureId:support.id};
 const bad={...f,id:'qt30h-spill',x:2.306},missing={...f,id:'qt30h-missing',supportFixtureId:undefined};d.fixtures=[support,f,bad,missing];const before=JSON.stringify(d);
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name),row=(id:string)=>csv.find(l=>l[i('什器ID')]===id)!;
 expect(row(f.id)[i('FL下端参考(mm)')]).toBe('800');for(const q of [bad,missing])expect(row(q.id)[i('FL下端参考(mm)')]).toBe('');
 const a=equipmentScheduleEntries(d);expect(a[1]!.lines[5]).toContain('FL+800mm');expect(a[1]!.lines[5]).toContain('固定18°参考');for(const q of a.slice(2)){expect(q.lines[5]).toContain('要確認');expect(q.lines[5]).not.toContain('FL+');}
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-qt30h-reference-status="valid" data-qt30h-fixed-tilt-deg="18"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('QT30H_FIXED_TILT_DEG=18');expect(dxfComments(raw)).toContain('FIXTURE_MOUNT ID qt30h LAYER FIXTURE_SURFACE SUPPORT qt30h-deck FL_BASE_MM 800 GEOMETRY_ONLY');expect(dxfComments(raw)).toContain('FIXTURE_MOUNT ID qt30h-spill LAYER FIXTURE_SURFACE_UNVERIFIED SUPPORT qt30h-deck FL_BASE_MM UNKNOWN GEOMETRY_ONLY');
 expect(JSON.stringify(d)).toBe(before);
});

it('BILLY mandatory wall anchoring warning even old family across A4 SVG CSV DXF, no wall host inferred',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'billy',name:'BILLY',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference' as Fixture['shapeKey'],levelId:level.id,x:1,y:1,width:.8,depth:.28,height:2.02,rotation:0,color:'#fff',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'old-billy',model:'BILLY 80×28×202',shapeKey:'shelf-open',x:3}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 for(const e of a){expect(e.mountNeedsReview).toBe(true);expect(e.lines[5]).toContain('壁固定必須');expect(e.lines[5]).toContain('固定未確認');}
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 for(const row of csv.slice(1,3)){expect(row[i('XY位置基準')]).toContain('BILLY壁固定必須・固定未確認');expect(row[i('壁ID')]).toBe('');expect(row[i('FL下端参考(mm)')]).toBe('');}
 const svg=await (await svgBlob(d)).text();expect(svg.match(/data-billy-wall-anchoring-required="true"/g)).toHaveLength(2);expect(svg).toContain('data-billy-reference-status="valid"');expect(svg).toContain('data-billy-reference-status="needs-review"');expect(svg).toContain('title-billy-anchoring-warning');
 const raw=await dxfBlob(d).text();expect(raw).toContain('WALL ANCHORING REQUIRED BY MAKER');expect(raw).toContain('BILLY_WALL_ANCHORING=REQUIRED');expect(raw).toContain('BILLY_ANCHORING_STATUS=UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('MEHX closed reference body and handle distinction cross-format, no inferred upper support',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'mehx',name:'MEHX-T126',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',levelId:level.id,x:1,y:1,width:1.2,depth:.632,height:.8,rotation:0,color:'#fff',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',depth:.6,x:3},{...f,id:'old-mehx',assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid',depth:.6,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('閉時参考D632（本体D600＋取手32）・上面支持なし');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('XY位置基準')]).toContain('閉時参考D632');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('MEHX');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-mehx-reference-status="valid"');expect(svg).toContain('data-mehx-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('MEHX_CLOSED_REFERENCE_D_MM=632');expect(raw).toContain('MEHX_NOMINAL_BODY_D_MM=600');expect(raw).toContain('MEHX_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('Daikin closed body source notes and canonical wall FL agree in A4 SVG CSV DXF, invalid host is unknown',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const wall:Wall={id:'daikin-wall',levelId:level.id,name:'Wall',start:{x:1,y:2},end:{x:8,y:2},height:2.8,thickness:.12,baseOffset:0,phase:'new',locked:false};
 const f:Fixture={id:'daikin',name:'F40ZTEP-W',kind:'aircon',manufacturer:'ダイキン工業',model:'F40ZTEP-W',assetPresetId:'daikin-f40ztep-w-indoor-closed',shapeKey:'aircon-wall-closed-rounded',levelId:level.id,x:3,y:2,width:.77,depth:.233,height:.285,rotation:0,color:'#fff',locked:false,placementMode:'wall',wallMountBaseElevation:2};
 const hosted=planWallFixturePlacement(f,wall,level.height)!;expect(hosted).toBeDefined();
 d.walls=[wall];d.fixtures=[hosted,{...hosted,id:'invalid',hostWallId:'missing',x:5},{...hosted,id:'old-daikin',assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall',x:6}];const before=JSON.stringify(d);
 const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('FL+2000mm');expect(a[0]!.lines[5]).toContain('閉本体D233・据付235/開414は資料値・固定未確認');
 expect(a[1]!.mountNeedsReview).toBe(true);expect(a[1]!.lines[5]).not.toContain('FL+2000mm');expect(a[2]!.lines[5]).not.toContain('閉本体D233');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('FL下端参考(mm)')]).toBe('2000');expect(csv[2]![i('FL下端参考(mm)')]).toBe('');expect(csv[1]![i('XY位置基準')]).toContain('据付235/開414は資料値');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-daikin-closed-reference-status="valid"');expect(svg).toContain('data-daikin-actual-fixing-status="unverified"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('DAIKIN_CLOSED_BODY_D_MM=233');expect(raw).toContain('DAIKIN_INSTALLED_REFERENCE_D_MM=235');expect(raw).toContain('DAIKIN_OPEN_REFERENCE_D_MM=414');expect(dxfComments(raw).some(v=>v.startsWith('FIXTURE_MOUNT ID invalid ')&&v.includes('FL_BASE_MM UNKNOWN'))).toBe(true);expect(JSON.stringify(d)).toBe(before);
});

it('SS-U1 crossformat exact fractional height and support FL, invalid base-only support unknown; legacy rounding unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const support:Fixture={id:'deck',name:'Support',kind:'counter',levelId:level.id,x:2,y:2,width:.6,depth:.4,height:.8005,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const f:Fixture={...support,id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',x:2.1,y:2.06,width:.237,depth:.2,height:.6575,placementMode:'surface',supportFixtureId:support.id};
 const narrow={...support,id:'narrow',x:4,width:.15},bad={...f,id:'base-only',x:3.9565,supportFixtureId:narrow.id},legacy={...f,id:'old-ssu1',assetPresetId:'toshibatec-willpos-one-ssu1',model:'WILLPOS-One SS-U1',shapeKey:'pos-compact' as const,height:.658};d.fixtures=[support,f,narrow,bad,legacy];const before=JSON.stringify(d);
 const a=equipmentScheduleEntries(d);expect(a[1]!.lines[3]).toContain('H657.5 mm');expect(a[1]!.lines[5]).toContain('FL+800.5mm');expect(a[1]!.lines[5]).toContain('FL+1458mm');expect(a[3]!.mountNeedsReview).toBe(true);expect(a[3]!.lines[5]).not.toContain('FL+');expect(a[4]!.lines[3]).toContain('H658 mm');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[2]![i('高さ(mm)')]).toBe('657.5');expect(csv[2]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[2]![i('XY位置基準')]).toContain('FL+1458mm');expect(csv[4]![i('FL下端参考(mm)')]).toBe('');expect(csv[5]![i('高さ(mm)')]).toBe('658');expect(csv[5]![i('FL下端参考(mm)')]).toBe('801');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-registered-height-mm="657.5"');expect(svg).toContain('data-reference-fl-top-mm="1458"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('REG_H_MM=657.5');expect(raw).toContain('SSU1_FL_TOP_MM=1458');expect(raw).toContain('SSU1_FL_TOP_MM=UNKNOWN');expect(dxfComments(raw)).toContain('FIXTURE_MOUNT ID ssu1 LAYER FIXTURE_SURFACE SUPPORT deck FL_BASE_MM 800.5 GEOMETRY_ONLY');expect(JSON.stringify(d)).toBe(before);
});

it('BSM1-126R full H950 and worktop800 crossformat; old R/RN unchanged and no upper support',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'bsm',name:'BSM1-126R',kind:'sink',manufacturer:'マルゼン',model:'BSM1-126R',assetPresetId:'maruzen-bsm1-126r-bg950',shapeKey:'sink-drainboard-right-backguard',levelId:level.id,x:1,y:1,width:1.2,depth:.6,height:.95,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:.8,x:3},{...f,id:'old-r',assetPresetId:'maruzen-bsm1-126r',shapeKey:'sink-single',height:.8,x:5},{...f,id:'old-rn',assetPresetId:'maruzen-bsm1-126rn',shapeKey:'sink-single',model:'BSM1-126RN',height:.8,x:7}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[3]).toContain('H950 mm');expect(a[0]!.lines[5]).toContain('天板H800＋背板150＝参考全高950・上面支持なし');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');expect(a[3]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('高さ(mm)')]).toBe('950');expect(csv[1]![i('XY位置基準')]).toContain('天板H800＋背板150');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[4]![i('XY位置基準')]).not.toContain('BSM1-126R');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-bsm126r-reference-status="valid"');expect(svg).toContain('data-bsm126r-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('BSM126R_FULL_REFERENCE_H_MM=950');expect(raw).toContain('BSM126R_WORKTOP_H_MM=800');expect(raw).toContain('BSM126R_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('SS-U1 project ZIP summary and CSV preserve exact H657.5/H657.6, legacy H658',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'ssu1',name:'SS-U1 exact',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',levelId:level.id,x:2,y:2,width:.237,depth:.2,height:.6575,rotation:0,color:'#888',locked:false,placementMode:'surface'};
 d.fixtures=[f,{...f,id:'edited',name:'SS-U1 edited',height:.6576,x:3},{...f,id:'legacy',name:'SS-U1 legacy',model:'WILLPOS-One SS-U1',assetPresetId:'toshibatec-willpos-one-ssu1',shapeKey:'pos-compact',height:.658,x:4}];
 const before=JSON.stringify(d);const raw=await zipBlob(d,{issues:[],score:100},null,null,{
  loadAssetBlob:async()=>null,renderPng:async()=>new Blob(['PNG'],{type:'image/png'}),renderDrawingPdf:async()=>new Blob(['A3'],{type:'application/pdf'}),renderPdf:async()=>new Blob(['PDF'],{type:'application/pdf'})
 });
 const archive=await JSZip.loadAsync(await raw.arrayBuffer(),{checkCRC32:true});
 const summaryPath=Object.keys(archive.files).find(k=>k.endsWith('/summary.md'))!,csvPath=Object.keys(archive.files).find(k=>k.endsWith('/fixtures.csv'))!;
 const summary=await archive.file(summaryPath)!.async('string'),csv=await archive.file(csvPath)!.async('string');
 for(const [name,h] of [['exact','657.5'],['edited','657.6'],['legacy','658']]){expect(summary.split('\n').find(l=>l.startsWith('- SS-U1 '+name+':'))).toContain('×'+h+'mm');}
 expect(csv).toContain(',657.5,');expect(csv).toContain(',657.6,');expect(csv).toContain(',658,');expect(JSON.stringify(d)).toBe(before);
});

it('FRBC121EB closed source facts and no implementation of trays/opening/support crossformat',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'frbc',name:'FRBC121EB',kind:'freezer',manufacturer:'フジマック',model:'FRBC121EB',assetPresetId:'fujimak-frbc121eb-closed',shapeKey:'blast-chiller-handleless-split-closed',levelId:level.id,x:1,y:1,width:.84,depth:.88,height:1.95,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:1.96,x:3},{...f,id:'legacy',assetPresetId:'fujimak-frbc121e',model:'FRBC121E',shapeKey:'fridge-vertical',x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('閉扉・停止参考（12段は資料値・内部未実装）・上面支持なし');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('XY位置基準')]).toContain('12段は資料値・内部未実装');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('FRBC');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-frbc-reference-status="valid"');expect(svg).toContain('data-frbc-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('FRBC_STAGE_COUNT_SOURCE=12');expect(raw).toContain('FRBC_INTERNAL_TRAYS_MODELED=NO');expect(raw).toContain('FRBC_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('FOS single-sided outer/shelf reference and no support crossformat; old generic unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'fos',name:'FOS',kind:'shelf',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',shapeKey:'gondola-single-two-shelves',levelId:level.id,x:1,y:1,width:.9,depth:.47,height:1.5,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:1.55,x:3},{...f,id:'legacy',assetPresetId:'rakutana-fos-900-470-1500',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',shapeKey:'shelf-gondola',x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('片面・上棚2枚＋台板／棚高は参考姿勢・支持未検証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('XY位置基準')]).toContain('棚高は参考姿勢');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('FOS');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-fos-reference-status="valid"');expect(svg).toContain('data-fos-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('FOS_BASE_W_MM=880');expect(raw).toContain('FOS_UPPER_D_MM=360');expect(raw).toContain('FOS_SHELF_HEIGHTS=ILLUSTRATIVE');expect(raw).toContain('FOS_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('VEDBO exact table only/0 chairs, rounded visual approximation and no top support crossformat',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'vedbo',name:'VEDBO',kind:'table4',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',assetPresetId:'ikea-vedbo-10417456-white',shapeKey:'dining-table-rounded-splayed',levelId:level.id,x:1,y:1,width:1.6,depth:.95,height:.75,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:.76,x:3},{...f,id:'legacy',assetPresetId:'ikea-vedbo-table',model:'VEDBO 160×95×75',shapeKey:'table-light',x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('テーブル単体・椅子なし（明示座席0）・天板支持未検証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('XY位置基準')]).toContain('明示座席0');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('VEDBO');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-vedbo-reference-status="valid"');expect(svg).toContain('data-vedbo-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('VEDBO_EXPLICIT_SEATS=0');expect(raw).toContain('VEDBO_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('TRE triple sink nominal850/full1000 crossformat, depth source and no support; legacy unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'tre',name:'TRE-3S-120',kind:'sink',manufacturer:'タニコー',model:'TRE-3S-120',assetPresetId:'tanico-tre3s120-bg1000',shapeKey:'sink-triple-backguard-open',levelId:level.id,x:1,y:1,width:1.2,depth:.6,height:1,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:.85,x:3},{...f,id:'legacy',assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi',height:.85,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('天板H850＋背板150＝参考全高1000・3槽・上面支持なし');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('高さ(mm)')]).toBe('1000');expect(csv[1]![i('XY位置基準')]).toContain('天板H850＋背板150');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('TRE-3S');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-tre3s-reference-status="valid"');expect(svg).toContain('data-tre3s-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('TRE3S_FULL_REFERENCE_H_MM=1000');expect(raw).toContain('TRE3S_BOWL_DEPTH_MM=280');expect(raw).toContain('TRE3S_BOWL_PLAN=APPROXIMATE');expect(raw).toContain('TRE3S_TOP_SUPPORT=NONE');expect(JSON.stringify(d)).toBe(before);
});

it('BW-126 registered fullness versus worktop and model flat deck across formats, legacy unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'bw',name:'BW-126',kind:'counter',manufacturer:'マルゼン',model:'BW-126',assetPresetId:'maruzen-bw126-bg950',shapeKey:'worktable-backguard-shelf-open',levelId:level.id,x:1,y:1,width:1.2,depth:.6,height:.95,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:.8,x:3},{...f,id:'legacy',assetPresetId:'maruzen-bw126',shapeKey:'worktable-open',height:.8,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('天板H800＋背板150＝参考全高950・平面D530参考・上面支持未認証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('高さ(mm)')]).toBe('950');expect(csv[1]![i('XY位置基準')]).toContain('天板H800＋背板150');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('BW-126');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-bw126-reference-status="valid"');expect(svg).toContain('data-bw126-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('BW126_FULL_REFERENCE_H_MM=950');expect(raw).toContain('BW126_NOMINAL_DECK_D_MM=540');expect(raw).toContain('BW126_MODEL_FLAT_D_MM=530');expect(raw).toContain('BW126_TOP_SUPPORT=UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('FT-90SNJ closed D626 versus D600 nominal and open reference across formats, legacy unchanged',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'ft',name:'FT-90SNJ',kind:'freezer',manufacturer:'ホシザキ',model:'FT-90SNJ',assetPresetId:'hoshizaki-ft90snj-handle626',shapeKey:'coldtable-single-left-unit-closed',levelId:level.id,x:1,y:1,width:.9,depth:.626,height:.8,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',depth:.6,x:3},{...f,id:'legacy',assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter',model:'Jタイプ 900×600',depth:.6,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('本体D600＋取手26＝閉時参考D626・上面支持未認証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('626');expect(csv[1]![i('XY位置基準')]).toContain('本体D600＋取手26');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('FT-90SNJ');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-ft90-reference-status="valid"');expect(svg).toContain('data-ft90-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('FT90_CLOSED_D_MM=626');expect(raw).toContain('FT90_OPEN_D_REFERENCE_MM=1143');expect(raw).toContain('FT90_OPEN_CLEARANCE=UNVERIFIED');expect(raw).toContain('FT90_TOP_SUPPORT=UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('METOD H80-5 wall fixing required and rail depth reference crossformat, legacy untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'h80',name:'METOD H80-5',kind:'shelf',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers',levelId:level.id,x:1,y:1,width:.8,depth:.405,height:2.08,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:2,x:3},{...f,id:'legacy',assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open',model:'H80-5相当',x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('壁固定必須・未確認／本体D405・レール含D415資料のみ');expect(a[0]!.mountNeedsReview).toBe(true);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('405');expect(csv[1]![i('XY位置基準')]).toContain('壁固定必須・未確認');expect(csv[2]![i('XY位置基準')]).toContain('壁固定必須・未確認');expect(csv[3]![i('XY位置基準')]).not.toContain('壁固定');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-h80-reference-status="valid"');expect(svg).toContain('data-h80-reference-status="needs-review"');expect(svg).toContain('METOD H80-5: 壁固定必須・未確認');
 const raw=await dxfBlob(d).text();expect(raw).toContain('H80_WALL_ANCHORING=REQUIRED');expect(raw).toContain('H80_ANCHORING_STATUS=UNVERIFIED');expect(raw).toContain('H80_RAIL_INCLUSIVE_D_REFERENCE_MM=415');expect(raw).toContain('METOD H80-5: WALL FIXING REQUIRED / ACTUAL FIXING UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('6H75LG actual 1240, catalogue nominal linked 1200, legacy 940 unchanged crossformat',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'6h',name:'6H75LG ZA75',kind:'shelf',manufacturer:'オカムラ',model:'6H75LG ZA75',assetPresetId:'okamura-6h75lg-za75-single1240',shapeKey:'rack-five-level-open-medium',levelId:level.id,x:1,y:1,width:1.24,depth:.45,height:2.1,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',width:1.2,x:3},{...f,id:'legacy',assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open',width:.94,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('単体W1240・呼称／連結W1200別・棚5段・支持未認証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('幅(mm)')]).toBe('1240');expect(csv[1]![i('XY位置基準')]).toContain('単体W1240');expect(csv[2]![i('幅(mm)')]).toBe('1200');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('幅(mm)')]).toBe('940');expect(csv[3]![i('XY位置基準')]).not.toContain('単体W1240');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-6h-reference-status="valid"');expect(svg).toContain('data-6h-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('OKAMURA6H_STANDALONE_W_MM=1240');expect(raw).toContain('OKAMURA6H_CATALOGUE_NOMINAL_W_MM=1200');expect(raw).toContain('OKAMURA6H_SHELF_POSITIONS=APPROXIMATE');expect(raw).toContain('OKAMURA6H_TOP_SUPPORT=UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('EPD0945C-M exact source interior H272 with closed static OFF reference across formats',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'epd',name:'EPD0945C-M',kind:'shelf',manufacturer:'チヨダディステム',model:'EPD0945C-M',assetPresetId:'chiyoda-epd0945c-m-closed',shapeKey:'frameless-glass-counter-closed',levelId:level.id,x:1,y:1,width:.9,depth:.45,height:.9,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:.85,x:3},{...f,id:'legacy',assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass',model:'エスプランドル W900 D450',x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('展示内高272資料・閉時展示／照明停止参考・支持未認証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('高さ(mm)')]).toBe('900');expect(csv[1]![i('XY位置基準')]).toContain('展示内高272資料');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('展示内高');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-epd-reference-status="valid"');expect(svg).toContain('data-epd-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('EPD_DISPLAY_INNER_H_MM=272');expect(raw).toContain('EPD_DISPLAY_INNER_W_D=UNVERIFIED');expect(raw).toContain('EPD_LIGHT_STATE=OFF_REFERENCE');expect(raw).toContain('EPD_TOP_SUPPORT=UNVERIFIED');expect(JSON.stringify(d)).toBe(before);
});

it('BYFP56D exact C−8..C direct ceiling FL with fractional host, invalid unknown, old generic unaffected',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'byfp',name:'BYFP56D',kind:'aircon',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',assetPresetId:'daikin-byfp56d-visible8',shapeKey:'ceiling-cassette-compact-panel-visible',levelId:level.id,x:1,y:1,width:.62,depth:.62,height:.008,rotation:30,color:'#fff',locked:false,placementMode:'ceiling'};
 const host:Ceiling={id:'host-byfp',name:'天井',levelId:level.id,x:0,y:0,width:3,depth:3,elevation:2.4005,thickness:.08,locked:false};
 d.fixtures=[f,{...f,id:'invalid',x:4},{...f,id:'wrong-mode',placementMode:'floor',x:6},{...f,id:'legacy',assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette',manufacturer:'ダイキン',model:'大規模店舗用マルチフロー P40-P71相当',width:.71,depth:.78,height:.256,x:8}];d.ceilings=[host];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('FL+2392.5mm（参考下端） / FL上端2400.5mm');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.mountNeedsReview).toBe(true);
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(',')),i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('FL下端参考(mm)')]).toBe('2392.5');expect(csv[2]![i('FL下端参考(mm)')]).toBe('');expect(csv[3]![i('FL下端参考(mm)')]).toBe('');expect(csv[4]![i('FL下端参考(mm)')]).toBe('');expect(csv[1]![i('XY位置基準')]).toContain('BYFP56D室内露出8mm資料・隠蔽未モデル');expect(csv[2]![i('XY位置基準')]).toContain('天井面未確認');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-byfp-reference-fl-top-mm="2400.5"');expect(svg).toContain('data-ceiling-host-status="valid" data-reference-fl-base-mm="2392.5"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('FL_BASE_MM=2392.5');expect(raw).toContain('BYFP_FL_TOP_MM=2400.5');expect(raw).toContain('FL_BASE_MM=UNKNOWN');expect(raw).toContain('BYFP_FL_TOP_MM=UNKNOWN');expect(raw).toContain('BYFP_CONCEALED_MODELED=NO');expect(JSON.stringify(d)).toBe(before);
});

it('ZAP A25706 standalone versus nominal and supplied base level across formats, legacy untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'zap',name:'A25706',kind:'shelf',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',assetPresetId:'zap-a25706-single-mesh-925515',shapeKey:'gondola-single-mesh-base',levelId:level.id,x:1,y:1,width:.925,depth:.515,height:1.2,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',width:.9,depth:.45,x:3},{...f,id:'legacy',assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45,x:5}];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('単体925×515・呼称900×450・基台FL110・上棚なし・支持未認証');expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('幅(mm)')]).toBe('925');expect(csv[1]![i('奥行(mm)')]).toBe('515');expect(csv[1]![i('XY位置基準')]).toContain('呼称900×450');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('単体925×515');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-zap-a25706-reference-status="valid"');expect(svg).toContain('data-zap-a25706-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('ZAP_A25706_STANDALONE_W_MM=925');expect(raw).toContain('ZAP_A25706_CATALOGUE_D_MM=450');expect(raw).toContain('ZAP_A25706_BASE_FL_MM=110');expect(raw).toContain('ZAP_A25706_UPPER_SHELVES=EXCLUDED');expect(JSON.stringify(d)).toBe(before);
});

it('AGV-G390X precision depth474.5/474.6 and old475 across CSV/A4/SVG/native metre DXF',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'agv',name:'AGV-G390X exact',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',levelId:level.id,x:1,y:1,width:.423,depth:.4745,height:1.378,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 const r={...f,id:'rotated',rotation:30,x:3},e={...f,id:'edited',depth:.4746,x:5},l={...f,id:'legacy',assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass' as const,manufacturer:'サンデン',model:'AGV-90X-E',depth:.475,x:7};d.fixtures=[f,r,e,l];const before=JSON.stringify(d);const a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[3]).toContain('D474.5');expect(a[2]!.lines[3]).toContain('D474.6');expect(a[3]!.lines[3]).toContain('D475');expect(a[0]!.lines[5]).toContain('本体D460＋取手14.5＝閉時D474.5');expect(a[2]!.mountNeedsReview).toBe(true);expect(a[3]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect([csv[1]!,csv[2]!,csv[3]!,csv[4]!].map(v=>v[i('奥行(mm)')])).toEqual(['474.5','474.5','474.6','475']);
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-registered-depth-mm="474.5"');expect(svg).toContain('data-registered-depth-mm="474.6"');expect(svg).toContain('data-registered-depth-mm="475"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('REG_D_MM=474.5');expect(raw).toContain('REG_D_MM=474.6');expect(raw).toContain('REG_D_MM=475');expect(raw).toContain('AGV_COORD_PRECISION_M=0.000001');expect(raw).toContain('AGV-G390X ROLE ONLY');
 const lines=dxfLines(raw).filter(v=>v.layer==='FIXTURE');expect(lines).toHaveLength(16);
 for(const [index,D] of [[0,474.5],[4,474.5],[8,474.6],[12,475]]){const lens=lines.slice(index,index+4).map(q=>Math.hypot(q.x2-q.x1,q.y2-q.y1)*1000).sort((a,b)=>a-b);expect(Math.abs(lens[0]!-423)).toBeLessThanOrEqual(.001);expect(Math.abs(lens[2]!-D)).toBeLessThanOrEqual(.001);}
 const old=await dxfBlob({...d,fixtures:[l]}).text();expect(old).not.toContain('AGV-G390X ROLE ONLY');expect(old).not.toContain('AGV_COORD_PRECISION_M');expect(JSON.stringify(d)).toBe(before);
});
it('AGV-G390X project ZIP summary preserves precise D474.5 and edited474.6, legacy475',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'agv',name:'AGV exact',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',levelId:level.id,x:1,y:1,width:.423,depth:.4745,height:1.378,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',name:'AGV edited',depth:.4746,x:3},{...f,id:'legacy',name:'AGV legacy',assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass',manufacturer:'サンデン',model:'AGV-90X-E',depth:.475,x:5}];const before=JSON.stringify(d);
 const raw=await zipBlob(d,{issues:[],score:100},null,null,{loadAssetBlob:async()=>null,renderPng:async()=>new Blob(['PNG'],{type:'image/png'}),renderDrawingPdf:async()=>new Blob(['A3'],{type:'application/pdf'}),renderPdf:async()=>new Blob(['PDF'],{type:'application/pdf'})});
 const archive=await JSZip.loadAsync(await raw.arrayBuffer(),{checkCRC32:true}),summaryPath=Object.keys(archive.files).find(k=>k.endsWith('/summary.md'))!,csvPath=Object.keys(archive.files).find(k=>k.endsWith('/fixtures.csv'))!;
 const summary=await archive.file(summaryPath)!.async('string'),csv=await archive.file(csvPath)!.async('string');for(const [name,D] of [['exact','474.5'],['edited','474.6'],['legacy','475']])expect(summary.split('\n').find(l=>l.startsWith('- AGV '+name+':'))).toContain('423×'+D+'×1378mm');
 expect(csv).toContain(',474.5,');expect(csv).toContain(',474.6,');expect(csv).toContain(',475,');expect(JSON.stringify(d)).toBe(before);
});

it('SSC-05MSD full grounded fixed reference and precise FL, edited supported authored geometry, invalid unconfirmed',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'ssc',name:'SSC-05MSD',kind:'custom',manufacturer:'マルゼン',model:'SSC-05MSD',assetPresetId:'maruzen-ssc05msd-fixed740625715',shapeKey:'combi-oven-static-glass-closed',levelId:level.id,x:1,y:1,width:.74,depth:.625,height:.715,rotation:0,color:'#888',locked:false,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 d.fixtures=[h,f,{...f,id:'edited',height:.7145},{...f,id:'edge',x:1.37},{...f,id:'missing',supportFixtureId:'absent'},{...f,id:'wrong-mode',placementMode:'floor',supportFixtureId:undefined}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[1]!.lines[5]).toContain('FL+800.5mm（参考下端）');expect(a[1]!.lines[5]).toContain('FL+1515.5mm（参考上端）');expect(a[1]!.lines[5]).toContain('現占有未確認');expect(a[1]!.mountNeedsReview).toBe(false);expect(a[2]!.lines[5]).toContain('FL+1515mm（参考上端）');expect(a[2]!.mountNeedsReview).toBe(true);
 for(const e of a.slice(3)){expect(e.mountNeedsReview).toBe(true);expect(e.lines[5]).not.toContain('FL+');}
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[2]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[3]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[4]![i('FL下端参考(mm)')]).toBe('');expect(csv[5]![i('FL下端参考(mm)')]).toBe('');expect(csv[6]![i('FL下端参考(mm)')]).toBe('');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-ssc-reference-status="valid"');expect(svg).toContain('data-ssc-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('SSC_FIXED_W_MM=740');expect(raw).toContain('SSC_ACTUAL_OCCUPIED_EXTENT=UNVERIFIED');expect(raw).toContain('SSC_FL_TOP_MM=1515.5');expect(raw).toContain('SSC_FL_TOP_MM=1515');expect(raw).toContain('SSC_FL_TOP_MM=UNKNOWN');
 expect(summaryMarkdown(d,{issues:[],score:100})).toContain('740×625×715mm（図面固定参考・現占有未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('M26-DT/2CPT(TS) full grounded fixed reference and precise FL, edited supported authored geometry, invalid unconfirmed',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'cimbali',name:'M26-DT/2CPT(TS)',kind:'custom',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',assetPresetId:'cimbali-m26dt2cptts-handle600',shapeKey:'espresso-two-group-static',levelId:level.id,x:1,y:1,width:.604,depth:.6,height:.558,rotation:0,color:'#888',locked:false,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 d.fixtures=[h,f,{...f,id:'edited',height:.5575},{...f,id:'edge',x:1.6},{...f,id:'missing',supportFixtureId:'absent'},{...f,id:'wrong-mode',placementMode:'floor',supportFixtureId:undefined}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[1]!.lines[5]).toContain('FL+800.5mm（参考下端）');expect(a[1]!.lines[5]).toContain('FL+1358.5mm（参考上端）');expect(a[1]!.lines[5]).toContain('現占有未確認');expect(a[1]!.mountNeedsReview).toBe(false);expect(a[2]!.lines[5]).toContain('FL+1358mm（参考上端）');expect(a[2]!.mountNeedsReview).toBe(true);
 for(const e of a.slice(3)){expect(e.mountNeedsReview).toBe(true);expect(e.lines[5]).not.toContain('FL+');}
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[2]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[3]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[4]![i('FL下端参考(mm)')]).toBe('');expect(csv[5]![i('FL下端参考(mm)')]).toBe('');expect(csv[6]![i('FL下端参考(mm)')]).toBe('');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-cimbali-reference-status="valid"');expect(svg).toContain('data-cimbali-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('CIMBALI_FIXED_W_MM=604');expect(raw).toContain('CIMBALI_ACTUAL_OCCUPIED_EXTENT=UNVERIFIED');expect(raw).toContain('CIMBALI_FL_TOP_MM=1358.5');expect(raw).toContain('CIMBALI_FL_TOP_MM=1358');expect(raw).toContain('CIMBALI_FL_TOP_MM=UNKNOWN');
 expect(summaryMarkdown(d,{issues:[],score:100})).toContain('604×600×558mm（図面固定参考・現占有未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('KALLAX mandatory wall fixing crossformat and edited warning, generic untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'kallax',name:'KALLAX',kind:'shelf',manufacturer:'IKEA',model:'KALLAX 203.518.84',assetPresetId:'ikea-kallax-20351884-white-upright',shapeKey:'shelf-cube-eight-open-upright',levelId:level.id,x:1,y:1,width:.765,depth:.39,height:1.465,rotation:0,color:'#eee',locked:false,placementMode:'floor'};
 d.fixtures=[f,{...f,id:'edited',height:1.46,x:3},{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic',x:5}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('壁固定必須・未確認／縦置き8開口参考');expect(a[0]!.mountNeedsReview).toBe(true);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('390');expect(csv[1]![i('XY位置基準')]).toContain('壁固定必須・未確認');expect(csv[2]![i('XY位置基準')]).toContain('壁固定必須・未確認');expect(csv[3]![i('XY位置基準')]).not.toContain('壁固定');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-kallax-reference-status="valid"');expect(svg).toContain('data-kallax-reference-status="needs-review"');expect(svg).toContain('KALLAX: 壁固定必須・未確認');
 const raw=await dxfBlob(d).text();expect(raw).toContain('KALLAX_WALL_ANCHORING=REQUIRED');expect(raw).toContain('KALLAX_ANCHORING_STATUS=UNVERIFIED');expect(raw).toContain('KALLAX: WALL FIXING REQUIRED / ACTUAL FIXING UNVERIFIED');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('765×390×1465mm（壁固定必須・未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('wire wagon static approximate shelf and adjustment caveats crossformat, generic untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'wagon',name:'61-753-26-4',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',width:.6,depth:.45,height:.86,placementMode:'floor',levelId:level.id,x:1,y:1,rotation:0,color:'#333',locked:false};
 d.fixtures=[f,{...f,id:'edited',height:.859,x:3},{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic',x:5}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('最深棚FL150独自参考／調整・荷重・走行未確認');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('450');expect(csv[1]![i('XY位置基準')]).toContain('FL150独自参考');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('走行');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-wirewagon-reference-status="valid"');expect(svg).toContain('data-wirewagon-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('WIRE_WAGON_SHELF_FL_STATUS=APPROXIMATE');expect(raw).toContain('WIRE_WAGON_ADJUSTMENT_STATUS=UNVERIFIED');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('600×450×860mm（最深棚参考・調整／荷重／走行未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('JCMC closed and lower body nominal exports, current occupation/opening unverified, generic untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'jcmc',name:'JCMC-310',kind:'fridge',manufacturer:'JCM',model:'JCMC-310',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',width:1.104,depth:.743,height:.852,placementMode:'floor',levelId:level.id,x:1,y:1,rotation:0,color:'#eee',locked:false};
 d.fixtures=[f,{...f,id:'edited',height:.851,x:3},{...f,id:'legacy',assetPresetId:undefined,shapeKey:'fridge-vertical',model:'generic',x:5}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('閉時1104×743×852（下部本体1100×690×716）・現占有／開蓋未確認');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('743');expect(csv[1]![i('XY位置基準')]).toContain('下部本体1100×690×716');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('開蓋');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-jcmc-reference-status="valid"');expect(svg).toContain('data-jcmc-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('JCMC_BODY_D_MM=690');expect(raw).toContain('JCMC_ACTUAL_OCCUPIED_EXTENT=UNVERIFIED');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('1104×743×852mm（閉時参考・現占有／開蓋未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('three-tier basket source dims and approximate mesh/elevations crossformat, generic untouched',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'basketstand',name:'61-778-61-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',width:.32,depth:.345,height:.9,placementMode:'floor',levelId:level.id,x:1,y:1,rotation:0,color:'#333',locked:false};
 d.fixtures=[f,{...f,id:'edited',height:.899,x:3},{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic',x:5}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('カゴ3個290×330×200／段位置・網目独自参考・荷重未確認');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('345');expect(csv[1]![i('XY位置基準')]).toContain('カゴ3個290×330×200');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('網目');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-basketstand-reference-status="valid"');expect(svg).toContain('data-basketstand-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('BASKET_STAND_QUANTITY=3');expect(raw).toContain('BASKET_STAND_MESH_DRAWING=SCHEMATIC');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('320×345×900mm（3段カゴ・段位置／網目／荷重未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('BK-W62K explicit authored wall base only, source seat450 independent of actual mount, mandatory reinforcement',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const wall:Wall={id:'bkw-wall',levelId:level.id,name:'Wall',start:{x:1,y:2},end:{x:8,y:2},height:2.8,thickness:.12,baseOffset:0,phase:'new',locked:false};
 const f:Fixture={id:'bkw',name:'BK-W62K',kind:'custom',manufacturer:'コンビウィズ',model:'BK-W62K',assetPresetId:'combiwith-bkw62k-open-reference',shapeKey:'baby-seat-wall-open-reference',width:.286,depth:.28,height:.676,placementMode:'wall',wallMountBaseElevation:.3005,levelId:level.id,x:3,y:2,rotation:0,color:'#eee',locked:false};
 const hosted=planWallFixturePlacement(f,wall,level.height)!;expect(hosted).toBeDefined();
 d.walls=[wall];d.fixtures=[hosted,{...hosted,id:'missing',hostWallId:'missing',x:4},{...hosted,id:'no-base',wallMountBaseElevation:undefined,x:5},{...hosted,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic',x:6}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('FL+300.5mm（参考下端）');expect(a[0]!.lines[5]).toContain('座面FL450は資料のみ');expect(a[0]!.mountNeedsReview).toBe(true);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.mountNeedsReview).toBe(true);expect(a[1]!.lines[5]).not.toContain('FL+');expect(a[2]!.lines[5]).not.toContain('FL+');expect(a[3]!.lines[5]).not.toContain('壁固定・補強必須');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('FL下端参考(mm)')]).toBe('300.5');expect(csv[2]![i('FL下端参考(mm)')]).toBe('');expect(csv[3]![i('FL下端参考(mm)')]).toBe('');expect(csv[1]![i('XY位置基準')]).toContain('座面FL450は資料のみ');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-bkw62k-reference-status="valid"');expect(svg).toContain('data-bkw62k-reference-status="needs-review"');expect(svg).toContain('BK-W62K: 壁固定・補強必須・未確認');
 const raw=await dxfBlob(d).text();expect(raw).toContain('BKW62K_SEAT_FL_SOURCE_MM=450');expect(raw).toContain('BKW62K_REINFORCEMENT=REQUIRED');expect(raw).toContain('BKW62K_ACTUAL_SEAT_FL=UNVERIFIED');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('286×280×676mm（壁固定・補強必須・未確認／座面FL450資料のみ）');expect(JSON.stringify(d)).toBe(before);
});

it('MOD-2 strict complete grounded support and precise authored FL, invalid no FL and old generic unaffected',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'mod2',name:'MOD-2',kind:'custom',manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',assetPresetId:'cimbali-mod2-empty-hopper',shapeKey:'coffee-grinder-empty-hopper-static',width:.215,depth:.405,height:.625,placementMode:'surface',supportFixtureId:'host',levelId:level.id,x:1,y:1,rotation:0,color:'#eee',locked:false};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 d.fixtures=[h,f,{...f,id:'edited',height:.624},{...f,id:'edge',x:2.05},{...f,id:'missing',supportFixtureId:'absent'},{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic'}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[1]!.lines[5]).toContain('FL+800.5mm（参考下端）');expect(a[1]!.lines[5]).toContain('FL+1425.5mm（参考上端）');expect(a[1]!.lines[5]).toContain('空ホッパー');expect(a[1]!.mountNeedsReview).toBe(false);expect(a[2]!.lines[5]).toContain('FL+1424.5mm（参考上端）');expect(a[2]!.mountNeedsReview).toBe(true);
 for(const e of a.slice(3,5)){expect(e.mountNeedsReview).toBe(true);expect(e.lines[5]).not.toContain('FL+');}expect(a[5]!.lines[5]).not.toContain('空ホッパー');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[2]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[3]![i('FL下端参考(mm)')]).toBe('800.5');expect(csv[4]![i('FL下端参考(mm)')]).toBe('');expect(csv[5]![i('FL下端参考(mm)')]).toBe('');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-mod2-reference-status="valid"');expect(svg).toContain('data-mod2-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('MOD2_HOPPER_DIA_MM=190');expect(raw).toContain('MOD2_FL_TOP_MM=1425.5');expect(raw).toContain('MOD2_FL_TOP_MM=1424.5');expect(raw).toContain('MOD2_FL_TOP_MM=UNKNOWN');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('215×405×625mm（空ホッパー・作動／荷重未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('CL513 closed static source scope crossformat, old generic unaffected',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'cl513',name:'CL513-000X-MB',kind:'custom',manufacturer:'山崎産業',model:'CL513-000X-MB',assetPresetId:'yamazaki-cl513000xmb-closed',shapeKey:'cleaning-locker-single-door-closed',width:.455,depth:.4,height:1.79,placementMode:'floor',levelId:level.id,x:1,y:1,rotation:0,color:'#eee',locked:false};
 d.fixtures=[f,{...f,id:'edited',height:1.789,x:3},{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic',x:5}];const before=JSON.stringify(d),a=equipmentScheduleEntries(d);
 expect(a[0]!.lines[5]).toContain('閉時静止外観／内部・開閉・転倒防止・通風未確認');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.mountNeedsReview).toBe(true);expect(a[2]!.lines[5]).toBe('床置き');
 const csv=(await fixturesCsvBlob(d).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=(name:string)=>csv[0]!.indexOf(name);
 expect(csv[1]![i('奥行(mm)')]).toBe('400');expect(csv[1]![i('XY位置基準')]).toContain('転倒防止・通風未確認');expect(csv[2]![i('XY位置基準')]).toContain('要確認');expect(csv[3]![i('XY位置基準')]).not.toContain('転倒防止');
 const svg=await (await svgBlob(d)).text();expect(svg).toContain('data-cl513-reference-status="valid"');expect(svg).toContain('data-cl513-reference-status="needs-review"');
 const raw=await dxfBlob(d).text();expect(raw).toContain('CL513_LOUVERS_DECORATIVE=YES');expect(raw).toContain('CL513_AIRFLOW_VERIFIED=NO');expect(summaryMarkdown(d,{issues:[],score:100})).toContain('455×400×1790mm（閉時・内部／開閉／固定未確認）');expect(JSON.stringify(d)).toBe(before);
});

it('retains actual MRS quarter-mm authored XY and half-mm projected width only in the fixture CSV representation',async()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
  const freezer:Fixture={id:'fractional-mrs',name:'MRS-060',kind:'freezer',levelId:level.id,x:11.72075,y:6.22925,width:.602,depth:.7435,height:1.5,rotation:90,color:'#888888',locked:false,placementMode:'floor'};
  const integral:Fixture={...freezer,id:'integral',name:'legacy',x:2.45,y:3,width:1.2,depth:.6,rotation:0};
  const negative:Fixture={...integral,id:'negative',name:'-formula remains escaped',x:-1.234567,y:-0};
  doc.fixtures=[freezer,integral,negative];
  const original=JSON.stringify(doc),blob=fixturesCsvBlob(doc);
  const csv=(await blob.text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
  const field=(id:string,key:string)=>csv.find(row=>row[csv[0]!.indexOf('什器ID')]===id)![csv[0]!.indexOf(key)];
  expect([...new Uint8Array(await blob.arrayBuffer()).slice(0,3)]).toEqual([0xef,0xbb,0xbf]);
  expect(csv[0]).toHaveLength(28);expect(csv.slice(1).every(row=>row.length===28)).toBe(true);
  const coords=['X(m)','Y(m)','平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)'];
  expect(coords.map(k=>field(freezer.id,k))).toEqual(['11.72075','6.22925','11650','6300','743.5','602']);
  expect(['幅(mm)','奥行(mm)','高さ(mm)','回転(度)'].map(k=>field(freezer.id,k))).toEqual(['602','743.5','1500','90']);
  expect(coords.map(k=>field(integral.id,k))).toEqual(['2.450','3.000','2450','3000','1200','600']);
  expect(field(negative.id,'X(m)')).toBe("'-1.234567");expect(field(negative.id,'Y(m)')).toBe('0.000');
  expect(field(negative.id,'名称')).toBe("'-formula remains escaped");
  expect(JSON.stringify(doc)).toBe(original);
  expect(await fixturesCsvBlob(doc,{levelId:level.id}).text()).toBe(await blob.text());
  const dxf=await dxfBlob(doc).text();
  expect(dxf).toContain('PLAN_X_WIDTH_MM=744'); // existing integer-mm metadata remains distinct.
  const invalid={...doc,fixtures:[{...freezer,x:NaN}]};
  expect(()=>fixturesCsvBlob(invalid)).toThrow('什器 fractional-mrs のXが有限数ではないため出力できません');
});
