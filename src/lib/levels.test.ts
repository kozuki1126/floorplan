import { describe, expect, it } from 'vitest';
import { createCeiling, createOpening, createWall } from '../data/architecture';
import { autoGenerateFixtures, createFixture } from '../data/fixtures';
import { shellPolygon } from './geometry';
import { createObstacle } from '../data/obstacles';
import { createDefaultProject, generateZones } from '../data/templates';
import type { Level } from '../types';
import { filterSelectionsForLevel, levelWorldY, normalizeLevelPatch, selectionLevelId } from './levels';

const levels: Level[] = [
  { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
  { id: 'level_second', name: '2階', elevation: 3.6, height: 3.2, locked: false },
];

describe('level-scoped model', () => {
  it('normalizes edited level heights to the persisted 1.8m minimum', () => {
    expect(normalizeLevelPatch({ height: 1 }).height).toBe(1.8);
    expect(normalizeLevelPatch({ height: Number.NaN }).height).toBe(1.8);
    expect(normalizeLevelPatch({ height: 2.4 }).height).toBe(2.4);
    expect(normalizeLevelPatch({ height: 31 }).height).toBe(30);
    expect(normalizeLevelPatch({ elevation: -51 }).elevation).toBe(-50);
    expect(normalizeLevelPatch({ elevation: 501 }).elevation).toBe(500);
    expect(normalizeLevelPatch({ elevation: Number.NaN }).elevation).toBe(0);
  });

  it('uses the second-floor elevation as the shared 3D world offset', () => {
    expect(levelWorldY(levels, 'level_second')).toBe(3.6);
    expect(levelWorldY(levels, 'level_second', 1.25)).toBe(4.85);
  });

  it('creates zones, fixtures, obstacles, walls, ceilings, and auto-layout on the requested level', () => {
    const project = createDefaultProject('retail');
    const zones = generateZones(project, 'level_second');
    const generatedFixtures = autoGenerateFixtures(zones, [], shellPolygon(project));

    expect(zones.length).toBeGreaterThan(0);
    expect(generatedFixtures.length).toBeGreaterThan(0);
    expect(zones.every((item) => item.levelId === 'level_second')).toBe(true);
    expect(generatedFixtures.every((item) => item.levelId === 'level_second')).toBe(true);
    expect(createFixture('shelf', 2, 2, 'level_second').levelId).toBe('level_second');
    expect(createObstacle('column', 2, 2, 'level_second').levelId).toBe('level_second');
    expect(createWall(project, undefined, undefined, 'level_second').levelId).toBe('level_second');
    expect(createCeiling(project, 'level_second').levelId).toBe('level_second');
  });

  it('resolves hosted openings and clears hidden selections when switching levels', () => {
    const project = createDefaultProject('retail');
    const firstFixture = createFixture('shelf', 2, 2, 'level_first');
    const secondFixture = createFixture('shelf', 4, 2, 'level_second');
    const secondWall = createWall(project, undefined, undefined, 'level_second');
    const secondOpening = createOpening(secondWall);
    const entities = {
      zones: [],
      fixtures: [firstFixture, secondFixture],
      obstacles: [],
      walls: [secondWall],
      openings: [secondOpening],
      ceilings: [],
    };
    const selections = [
      { type: 'fixture' as const, id: firstFixture.id },
      { type: 'fixture' as const, id: secondFixture.id },
      { type: 'opening' as const, id: secondOpening.id },
    ];

    expect(selectionLevelId(selections[2], entities)).toBe('level_second');
    expect(filterSelectionsForLevel(selections, 'level_second', entities)).toEqual([selections[1], selections[2]]);
  });

  it('ignores obstacles from another floor when auto-layout rejects blocked positions', () => {
    const project = createDefaultProject('retail');
    const zones = generateZones(project, 'level_second');
    const blocker = { ...createObstacle('blocked', project.frontage / 2, project.depth / 2, 'level_first'), x: 0, y: 0, width: project.frontage, depth: project.depth };

    const shell = shellPolygon(project);
    expect(autoGenerateFixtures(zones, [blocker], shell).length).toBe(autoGenerateFixtures(zones, [], shell).length);
  });
});
