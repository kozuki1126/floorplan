import { describe, expect, it } from 'vitest';
import { buildPlanTopology2D } from '../lib/planTopology2D';
import {
  polygonInsidePolygon,
  polygonIntersectionArea,
  shellPolygon,
  zoneArea,
  zonePolygon,
} from '../lib/geometry';
import { validate } from '../lib/validate';
import { createShellShapePreset2D, type ShellShapePreset2D } from '../lib/shellShapePresets2D';
import type { Point, StoreProject, StoreType, Zone } from '../types';
import { createDefaultProject, generateZones, generateZonesWithDiagnostics, STORE_TEMPLATES, STORE_TYPE_ORDER } from './templates';
import { generateZoneArchitecture } from './zoneArchitecture';

type ComplexShellName = 'L' | 'U' | 'notch' | 'trapezoid';

function complexShell(project: StoreProject, name: ComplexShellName): Point[] {
  const width = project.frontage;
  const depth = project.depth;
  if (name === 'L') {
    return [
      { x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: depth },
      { x: width * 0.55, y: depth }, { x: width * 0.55, y: depth * 0.58 }, { x: 0, y: depth * 0.58 },
    ];
  }
  if (name === 'U') {
    return [
      { x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: depth },
      { x: width * 0.7, y: depth }, { x: width * 0.7, y: depth * 0.52 },
      { x: width * 0.3, y: depth * 0.52 }, { x: width * 0.3, y: depth }, { x: 0, y: depth },
    ];
  }
  if (name === 'notch') {
    return [
      { x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: depth * 0.34 },
      { x: width * 0.82, y: depth * 0.34 }, { x: width * 0.82, y: depth * 0.66 },
      { x: width, y: depth * 0.66 }, { x: width, y: depth }, { x: 0, y: depth },
    ];
  }
  return [
    { x: 0, y: 0 },
    { x: width * 0.88, y: 0 },
    { x: width, y: depth },
    { x: width * 0.1, y: depth },
  ];
}

function zoneSignature(zone: Zone): Omit<Zone, 'id'> {
  const { id: _id, ...rest } = zone;
  return rest;
}

function positiveOverlapPairs(zones: readonly Zone[]): Array<readonly [string, string]> {
  const overlaps: Array<readonly [string, string]> = [];
  zones.forEach((first, firstIndex) => {
    zones.slice(firstIndex + 1).forEach((second) => {
      if (polygonIntersectionArea(zonePolygon(first), zonePolygon(second)) > 1e-6) overlaps.push([first.id, second.id]);
    });
  });
  return overlaps;
}

function expectValidNonOverlappingGeneration(project: StoreProject, zones: Zone[]): void {
  const shell = shellPolygon(project);
  zones.forEach((zone) => {
    expect(zoneArea(zone)).toBeGreaterThan(0.001);
    expect(polygonInsidePolygon(zonePolygon(zone), shell, 0.012)).toBe(true);
  });
  expect(buildPlanTopology2D(zones).issues).toEqual([]);
  expect(positiveOverlapPairs(zones)).toEqual([]);
  const validationIssues = validate(project, zones, [], []).issues;
  expect(validationIssues.filter((issue) => issue.targetType === 'zone' && issue.message.includes('はみ出しています'))).toEqual([]);
  expect(validationIssues.filter((issue) => issue.severity === 'error' && issue.message.includes('重なっています'))).toEqual([]);
}

describe('shell-aware template zone generation', () => {
  it.each(STORE_TYPE_ORDER)('preserves exact rectangular template geometry and order for %s', (storeType) => {
    const project = createDefaultProject(storeType);
    const expected = STORE_TEMPLATES[storeType].zones.map((templateZone) => ({
      kind: templateZone.kind,
      x: Math.round(templateZone.x * project.frontage * 20) / 20,
      y: Math.round(templateZone.y * project.depth * 20) / 20,
      width: Math.round(templateZone.w * project.frontage * 20) / 20,
      depth: Math.round(templateZone.d * project.depth * 20) / 20,
    }));
    const plain = generateZones(project);
    const explicitRectangle = generateZones({
      ...project,
      shellPolygon: [
        { x: 0, y: 0 }, { x: project.frontage, y: 0 },
        { x: project.frontage, y: project.depth }, { x: 0, y: project.depth },
      ],
    });

    expect(plain.map(({ kind, x, y, width, depth }) => ({ kind, x, y, width, depth }))).toEqual(expected);
    expect(explicitRectangle.map(zoneSignature)).toEqual(plain.map(zoneSignature));
    expect(plain.map((zone) => zone.kind)).toEqual(STORE_TEMPLATES[storeType].zones.map((zone) => zone.kind));
  });

  const cases = STORE_TYPE_ORDER.flatMap((storeType) => (
    (['L', 'U', 'notch', 'trapezoid'] as const).map((shape) => ({ storeType, shape }))
  ));

  it.each(cases)('keeps every $storeType zone valid and inside a $shape shell', ({ storeType, shape }) => {
    const baseProject = createDefaultProject(storeType);
    const baseline = generateZones(baseProject);
    const project: StoreProject = { ...baseProject, shellPolygon: complexShell(baseProject, shape) };
    const zones = generateZones(project);
    const repeated = generateZones(project);
    const shell = shellPolygon(project);

    expect(zones).toHaveLength(STORE_TEMPLATES[storeType].zones.length);
    expect(zones.map((zone) => zone.kind)).toEqual(STORE_TEMPLATES[storeType].zones.map((zone) => zone.kind));
    expect(zones.map((zone) => zone.required)).toEqual(baseline.map((zone) => zone.required));
    expect(new Set(zones.map((zone) => zone.id)).size).toBe(zones.length);
    expect(zones.map(zoneSignature)).toEqual(repeated.map(zoneSignature));
    expectValidNonOverlappingGeneration(project, zones);

    const intersectionArea = baseline.reduce((sum, zone) => sum + polygonIntersectionArea(zonePolygon(zone), shell), 0);
    const generatedArea = zones.reduce((sum, zone) => sum + zoneArea(zone), 0);
    expect(generatedArea).toBeGreaterThanOrEqual(intersectionArea * 0.5);
    expect(generatedArea).toBeLessThanOrEqual(baseline.reduce((sum, zone) => sum + zoneArea(zone), 0) * 1.01);
  });

  const presetCases = STORE_TYPE_ORDER.flatMap((storeType) => (
    (['l', 'notch-right', 'notch-left', 'u', 'trapezoid'] as ShellShapePreset2D[]).map((shape) => ({ storeType, shape }))
  ));

  it.each(presetCases)('packs standard 12x9 $shape preset zones without overlap for $storeType', ({ storeType, shape }) => {
    const base = createDefaultProject(storeType);
    const project: StoreProject = {
      ...base,
      frontage: 12,
      depth: 9,
      shellPolygon: createShellShapePreset2D(12, 9, shape),
    };
    const result = generateZonesWithDiagnostics(project);
    expect(result.ok).toBe(true);
    expect(result.zones).toHaveLength(STORE_TEMPLATES[storeType].zones.length);
    expect(result.zones.map((zone) => zone.kind)).toEqual(STORE_TEMPLATES[storeType].zones.map((zone) => zone.kind));
    expectValidNonOverlappingGeneration(project, result.zones);
    const baseline = generateZones({ ...project, shellPolygon: undefined });
    result.zones.forEach((zone, index) => {
      expect(zoneArea(zone) / zoneArea(baseline[index])).toBeGreaterThanOrEqual(0.2 - 1e-6);
    });
    const architecture = generateZoneArchitecture(project, result.zones);
    const architectureIssues = validate(project, result.zones, [], [], {
      walls: architecture.walls,
      openings: architecture.openings,
    }).issues;
    expect(architectureIssues.filter((issue) => (
      issue.ruleId === 'geometry.room.passable-opening' || issue.ruleId === 'egress.room.opening-chain'
    ))).toEqual([]);
  });

  const pathologicalCases = STORE_TYPE_ORDER.flatMap((storeType) => ([
    {
      storeType,
      shape: 'extreme-triangle',
      polygon: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 0.35, y: 9 }],
    },
    {
      storeType,
      shape: 'narrow-L',
      polygon: [
        { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 0.55 },
        { x: 0.55, y: 0.55 }, { x: 0.55, y: 9 }, { x: 0, y: 9 },
      ],
    },
  ]));

  it.each(pathologicalCases)('returns a complete valid plan or fails closed for $storeType / $shape', ({ storeType, polygon }) => {
    const base = createDefaultProject(storeType);
    const project: StoreProject = { ...base, frontage: 12, depth: 9, shellPolygon: polygon };
    const result = generateZonesWithDiagnostics(project);
    if (result.ok) {
      expect(result.zones).toHaveLength(STORE_TEMPLATES[storeType].zones.length);
      expectValidNonOverlappingGeneration(project, result.zones);
    } else {
      expect(result.zones).toEqual([]);
      expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'insufficient-space')).toBe(true);
      expect(generateZones(project)).toEqual([]);
    }
  });

  it('fails closed for a malformed authored shell instead of returning destructive partial zones', () => {
    const project = {
      ...createDefaultProject('retail'),
      shellPolygon: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
    };
    const result = generateZonesWithDiagnostics(project);
    expect(result).toEqual(expect.objectContaining({ ok: false, zones: [] }));
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'invalid-shell' })]);
    expect(generateZones(project)).toEqual([]);
  });

  it.each(STORE_TYPE_ORDER)('retains every required %s zone kind after shell fitting', (storeType: StoreType) => {
    const project = createDefaultProject(storeType);
    const zones = generateZones({ ...project, shellPolygon: complexShell(project, 'U') });
    STORE_TEMPLATES[storeType].requiredKinds.forEach((kind) => {
      expect(zones.some((zone) => zone.kind === kind && zone.required)).toBe(true);
    });
  });
});
