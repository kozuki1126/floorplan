import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { Fixture, Level, Obstacle, Opening, VerticalConnection, Wall } from '../types';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { analyzeVerticalFootprintSafety } from './verticalFootprintSafety';

const LEVELS: Level[] = [
  { id: 'ground', name: '1F', elevation: 0, height: 3, locked: false },
  { id: 'upper', name: '2F', elevation: 3, height: 3, locked: false },
];

function stair(overrides: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'stair-a', name: 'Stair A', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
    from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 3, depth: 4,
    stairSpecification: {
      clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17, riserCount: 18,
      landingDepth: 1.2, guardHeight: 1.1,
    },
    direction: 'both', accessible: false, locked: false,
    ...overrides,
  };
}

function elevator(overrides: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'ev-a', name: 'EV A', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
    from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 2, depth: 2,
    elevatorSpecification: {
      shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4,
      doorClearWidth: 0.9, frontClearDepth: 1.5,
    },
    direction: 'both', accessible: true, locked: false,
    ...overrides,
  };
}

function design(connection: VerticalConnection) {
  const result = deriveVerticalConnectionDesign(connection, LEVELS);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error('Expected valid vertical design');
  return result.design;
}

describe('vertical resolved-footprint safety', () => {
  it('checks each served-level shaft at its translated endpoint rather than reusing the average centre', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const stairDesign = design(stair({ from: { x: 1, y: 5 }, to: { x: 8, y: 5 } }));
    const diagnostics = analyzeVerticalFootprintSafety({ project, designs: [stairDesign] });
    const outside = diagnostics.filter((item) => item.ruleId === 'geometry.vertical.resolved-footprint.outside');

    expect(outside).toEqual([
      expect.objectContaining({
        levelId: 'ground',
        sourceConnectionId: 'stair-a',
        sourceRole: 'shaft-envelope',
        sourceSelection: { type: 'vertical-connection', id: 'stair-a' },
        id: expect.stringMatching(/^vfs_[a-z0-9]+$/),
      }),
    ]);
  });

  it('rejects shafts entering a courtyard hole and filters deterministically to the active level', () => {
    const project = {
      ...createDefaultProject('retail'),
      frontage: 10,
      depth: 10,
      footprint: {
        schemaVersion: 4 as const,
        coordinateUnit: 'm' as const,
        base: {
          id: 'base',
          regions: [{
            id: 'main',
            outer: { id: 'outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] },
            holes: [{ id: 'court', points: [{ x: 4, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 6 }, { x: 4, y: 6 }] }],
          }],
        },
        levelOverrides: [],
      },
    };
    const elevatorDesign = design(elevator());
    const all = analyzeVerticalFootprintSafety({ project, designs: [elevatorDesign] });
    const ground = analyzeVerticalFootprintSafety({ project, designs: [elevatorDesign], levelId: 'ground' });

    expect(all.filter((item) => item.sourceRole === 'shaft-envelope')).toHaveLength(2);
    expect(ground.filter((item) => item.sourceRole === 'shaft-envelope')).toHaveLength(1);
    expect(ground.every((item) => item.levelId === 'ground')).toBe(true);
    expect(analyzeVerticalFootprintSafety({ project, designs: [elevatorDesign], levelId: 'ground' })).toEqual(ground);
  });

  it('finds positive-area landing collisions while allowing contact, demolition, non-floor fixtures and door voids', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const stairDesign = design(stair());
    const fixture = (id: string, x: number, y: number, patch: Partial<Fixture> = {}): Fixture => ({
      id, name: id, kind: 'shelf', levelId: 'ground', x, y, width: 0.6, depth: 0.6,
      rotation: 0, color: '#777777', locked: false, ...patch,
    });
    const fixtures = [
      fixture('fixture-hit', 4.7, 4.7),
      fixture('fixture-touch', 6.5, 4.7),
      fixture('fixture-demolish', 4.7, 4.7, { phase: 'demolish' }),
      fixture('fixture-ceiling', 4.7, 4.7, { placementMode: 'ceiling' }),
    ];
    const obstacle: Obstacle = {
      id: 'column-hit', name: 'Column', kind: 'column', levelId: 'ground',
      x: 4.8, y: 4.8, width: 0.3, depth: 0.3, locked: false,
    };
    const doorWall: Wall = {
      id: 'door-wall', name: 'Door wall', levelId: 'ground', start: { x: 2, y: 5 }, end: { x: 8, y: 5 },
      thickness: 0.15, height: 3, baseOffset: 0, phase: 'new', locked: false,
    };
    const opening: Opening = {
      id: 'door', name: 'Door', kind: 'door', hostWallId: doorWall.id, offset: 3, width: 4,
      height: 2.1, sillHeight: 0, handing: 'right', operation: 'swing-in', locked: false,
    };
    const solidWall: Wall = {
      ...doorWall,
      id: 'solid-wall',
      name: 'Solid wall',
      start: { x: 2, y: 5.4 },
      end: { x: 8, y: 5.4 },
    };
    const diagnostics = analyzeVerticalFootprintSafety({
      project,
      designs: [stairDesign],
      fixtures,
      obstacles: [obstacle],
      walls: [doorWall, solidWall],
      openings: [opening],
      levelId: 'ground',
    });

    expect(diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: 'geometry.vertical.resolved-footprint.fixture-collision', blocker: { type: 'fixture', id: 'fixture-hit' } }),
      expect.objectContaining({ ruleId: 'geometry.vertical.resolved-footprint.obstacle-collision', blocker: { type: 'obstacle', id: 'column-hit' } }),
      expect.objectContaining({ ruleId: 'geometry.vertical.resolved-footprint.wall-collision', blocker: { type: 'wall', id: 'solid-wall' } }),
    ]));
    expect(diagnostics.some((item) => item.blocker?.id === 'fixture-touch')).toBe(false);
    expect(diagnostics.some((item) => item.blocker?.id === 'fixture-demolish')).toBe(false);
    expect(diagnostics.some((item) => item.blocker?.id === 'fixture-ceiling')).toBe(false);
    expect(diagnostics.some((item) => item.blocker?.id === 'door-wall')).toBe(false);
    expect(diagnostics.filter((item) => item.blocker).every((item) => item.overlapAreaMm2 > 0)).toBe(true);
  });

  it('checks shaft envelopes against non-demolition fixtures, physical obstacles and solid walls', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const elevatorDesign = design(elevator());
    const fixtures: Fixture[] = [
      {
        id: 'shaft-fixture', name: 'Shaft fixture', kind: 'shelf', levelId: 'ground',
        x: 4.1, y: 4.1, width: 0.4, depth: 0.4, rotation: 0, color: '#777777', locked: false,
      },
      {
        id: 'shaft-fixture-demolish', name: 'Removed shaft fixture', kind: 'shelf', levelId: 'ground',
        x: 4.1, y: 4.1, width: 0.4, depth: 0.4, rotation: 0, color: '#777777', phase: 'demolish', locked: false,
      },
    ];
    const obstacles: Obstacle[] = [{
      id: 'shaft-column', name: 'Shaft column', kind: 'column', levelId: 'ground',
      x: 5.2, y: 4.1, width: 0.3, depth: 0.3, locked: false,
    }];
    const walls: Wall[] = [{
      id: 'shaft-wall', name: 'Shaft wall', levelId: 'ground',
      start: { x: 4, y: 5.7 }, end: { x: 6, y: 5.7 }, thickness: 0.1,
      height: 3, baseOffset: 0, phase: 'new', locked: false,
    }];
    const input = {
      project,
      designs: [elevatorDesign],
      fixtures,
      obstacles,
      walls,
      levelId: 'ground',
    } as const;
    const diagnostics = analyzeVerticalFootprintSafety(input);

    expect(diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceRole: 'shaft-envelope',
        ruleId: 'geometry.vertical.resolved-footprint.fixture-collision',
        blocker: { type: 'fixture', id: 'shaft-fixture' },
      }),
      expect.objectContaining({
        sourceRole: 'shaft-envelope',
        ruleId: 'geometry.vertical.resolved-footprint.obstacle-collision',
        blocker: { type: 'obstacle', id: 'shaft-column' },
      }),
      expect.objectContaining({
        sourceRole: 'shaft-envelope',
        ruleId: 'geometry.vertical.resolved-footprint.wall-collision',
        blocker: { type: 'wall', id: 'shaft-wall' },
      }),
    ]));
    expect(diagnostics.some((item) => item.blocker?.id === 'shaft-fixture-demolish')).toBe(false);
    expect(analyzeVerticalFootprintSafety({
      ...input,
      fixtures: [...fixtures].reverse(),
      obstacles: [...obstacles].reverse(),
      walls: [...walls].reverse(),
    })).toEqual(diagnostics);
  });
});
