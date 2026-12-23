import { describe, expect, it } from 'vitest';
import { createOpening, createWall } from '../data/architecture';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import type { Obstacle, VerticalConnection, Zone } from '../types';
import { protectLockedLevelEdits } from './levelLocks';
import { makeDocument } from './storage';

describe('level lock edit boundary', () => {
  it('rejects add, update, and delete operations for a locked level including hosted openings', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_locked', name: '1階', elevation: 0, height: 3, locked: true };
    const zone: Zone = { id: 'zone', name: '売場', kind: 'sales', levelId: level.id, x: 1, y: 1, width: 2, depth: 2, color: '#668899', locked: false, required: false, notes: '' };
    const wall = createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, level.id);
    const opening = createOpening(wall, 'door');
    const fixture = createFixture('shelf', 2, 2, level.id);
    const asset = { id: 'asset', name: '下図', mimeType: 'image/png' as const, storageKey: 'blob', byteLength: 1, updatedAt: '2026-01-01T00:00:00.000Z' };
    const underlay = { id: 'underlay', name: '下図', levelId: level.id, assetModelId: asset.id, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, locked: false };
    const previous = makeDocument(project, [zone], [fixture], [], { levels: [level], walls: [wall], openings: [opening], assets: [asset], underlays: [underlay] });
    const added: Obstacle = { id: 'new', name: '柱', kind: 'column', levelId: level.id, x: 1, y: 1, width: 0.5, depth: 0.5, locked: false };
    const proposed = {
      ...previous,
      project: { ...previous.project, frontage: previous.project.frontage + 2, depth: previous.project.depth + 3 },
      levels: [{ ...level, name: '改ざん', height: 9 }],
      zones: [{ ...zone, x: 9 }, { ...zone, id: 'generated', name: '自動生成', x: 5 }],
      walls: [],
      openings: [],
      fixtures: [{ ...fixture, x: 8 }],
      obstacles: [added],
      underlays: [],
    };

    const guarded = protectLockedLevelEdits(previous, proposed);

    expect(guarded.levels[0]).toBe(previous.levels[0]);
    expect(guarded.zones[0]).toBe(previous.zones[0]);
    expect(guarded.zones).toHaveLength(1);
    expect(guarded.walls).toEqual(previous.walls);
    expect(guarded.openings).toEqual(previous.openings);
    expect(guarded.fixtures[0]).toBe(previous.fixtures[0]);
    expect(guarded.underlays).toEqual(previous.underlays);
    expect(guarded.obstacles).toHaveLength(0);
    // 共有外形は全階へ波及するため、1階でもロック中なら中央境界で原子的に拒否する。
    expect(guarded.project).toBe(previous.project);
    expect(guarded.zones[0]).toMatchObject({ x: 1, y: 1, width: 2, depth: 2 });
  });

  it('protects shared project structure until every level is unlocked while allowing metadata changes', () => {
    const project = createDefaultProject('retail');
    const locked = { id: 'level_locked', name: '承認階', elevation: 0, height: 3, locked: true };
    const open = { id: 'level_open', name: '編集中階', elevation: 3.5, height: 3, locked: false };
    const previous = makeDocument(project, [], [], [], { levels: [locked, open] });
    const proposedProject = {
      ...previous.project,
      name: '名称変更は許可',
      frontage: previous.project.frontage + 3,
      depth: previous.project.depth + 2,
      ceilingHeight: previous.project.ceilingHeight + 1,
      floorFinish: 'oak' as const,
      shellPolygon: [{ x: 0, y: 0 }, { x: previous.project.frontage + 3, y: 0 }, { x: 0, y: previous.project.depth + 2 }],
    };
    const guarded = protectLockedLevelEdits(previous, { ...previous, project: proposedProject });

    expect(guarded.project).toMatchObject({
      name: '名称変更は許可',
      frontage: previous.project.frontage,
      depth: previous.project.depth,
      ceilingHeight: previous.project.ceilingHeight,
      floorFinish: previous.project.floorFinish,
      shellPolygon: previous.project.shellPolygon,
    });

    const unlockAndChange = protectLockedLevelEdits(previous, {
      ...previous,
      project: proposedProject,
      levels: [{ ...locked, locked: false }, open],
    });
    expect(unlockAndChange.levels[0].locked).toBe(false);
    expect(unlockAndChange.project.frontage).toBe(previous.project.frontage);

    const afterUnlock = protectLockedLevelEdits(unlockAndChange, { ...unlockAndChange, project: proposedProject });
    expect(afterUnlock.project).toBe(proposedProject);
  });

  it('allows only unlocking in the unlock commit and permits edits afterward', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_locked', name: '1階', elevation: 0, height: 3, locked: true };
    const zone: Zone = { id: 'zone', name: '売場', kind: 'sales', levelId: level.id, x: 1, y: 1, width: 2, depth: 2, color: '#668899', locked: false, required: false, notes: '' };
    const previous = makeDocument(project, [zone], [], [], { levels: [level] });
    const unlockAttempt = { ...previous, levels: [{ ...level, locked: false, name: '同時変更' }], zones: [{ ...zone, x: 8 }] };
    const unlocked = protectLockedLevelEdits(previous, unlockAttempt);

    expect(unlocked.levels[0]).toMatchObject({ locked: false, name: '1階' });
    expect(unlocked.zones[0].x).toBe(1);

    const edited = protectLockedLevelEdits(unlocked, { ...unlocked, zones: [{ ...unlocked.zones[0], x: 8 }] });
    expect(edited.zones[0].x).toBe(8);
  });

  it('protects individually locked entities from update and deletion while allowing an unlock-only patch', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_open', name: '1階', elevation: 0, height: 3, locked: false };
    const zone: Zone = { id: 'zone', name: '売場', kind: 'sales', levelId: level.id, x: 1, y: 1, width: 2, depth: 2, color: '#668899', locked: true, required: false, notes: '' };
    const wall = { ...createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, level.id), locked: true };
    const opening = { ...createOpening(wall, 'passage'), locked: true };
    const previous = makeDocument(project, [zone], [], [], { levels: [level], walls: [wall], openings: [opening] });

    const guarded = protectLockedLevelEdits(previous, {
      ...previous,
      zones: [{ ...zone, x: 9 }],
      walls: [],
      openings: [{ ...opening, width: opening.width + 2 }],
    });
    expect(guarded.zones[0]).toBe(previous.zones[0]);
    expect(guarded.walls[0]).toBe(previous.walls[0]);
    expect(guarded.openings[0]).toBe(previous.openings[0]);

    const unlocked = protectLockedLevelEdits(previous, {
      ...previous,
      zones: [{ ...previous.zones[0], locked: false }],
      walls: [{ ...previous.walls[0], locked: false }],
      openings: [{ ...previous.openings[0], locked: false }],
    });
    expect(unlocked.zones[0].locked).toBe(false);
    expect(unlocked.walls[0].locked).toBe(false);
    expect(unlocked.openings[0].locked).toBe(false);

    const smuggled = protectLockedLevelEdits(previous, {
      ...previous,
      zones: [{ ...previous.zones[0], locked: false, x: 99 }],
    });
    expect(smuggled.zones[0]).toBe(previous.zones[0]);
  });

  it('rolls back generated descendant movement when a locked support parent is edited or deleted', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_open', name: '1階', elevation: 0, height: 3, locked: false };
    const parent = { ...createFixture('table2', 1, 1, level.id), id: 'parent', width: 1.4, depth: 0.8, locked: true };
    const child = { ...createFixture('custom', 1.4, 1.2, level.id), id: 'child', placementMode: 'surface' as const, supportFixtureId: parent.id, width: 0.2, depth: 0.2 };
    const previous = makeDocument(project, [], [parent, child], [], { levels: [level] });
    const moved = {
      ...previous,
      fixtures: previous.fixtures.map((fixture) => fixture.id === parent.id
        ? { ...fixture, x: fixture.x + 2 }
        : { ...fixture, x: fixture.x + 2 }),
    };
    const guardedMove = protectLockedLevelEdits(previous, moved);
    expect(guardedMove.fixtures[0]).toBe(previous.fixtures[0]);
    expect(guardedMove.fixtures[1]).toBe(previous.fixtures[1]);

    const guardedDelete = protectLockedLevelEdits(previous, {
      ...previous,
      fixtures: [{ ...previous.fixtures[1], supportFixtureId: undefined }],
    });
    expect(guardedDelete.fixtures).toEqual(previous.fixtures);
  });

  it('rejects deleting an unlocked support while a locked descendant still references it', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_open', name: '1階', elevation: 0, height: 3, locked: false };
    const parent = { ...createFixture('table2', 1, 1, level.id), id: 'parent', width: 1.4, depth: 0.8 };
    const child = { ...createFixture('custom', 1.4, 1.2, level.id), id: 'child', placementMode: 'surface' as const, supportFixtureId: parent.id, width: 0.2, depth: 0.2, locked: true };
    const previous = makeDocument(project, [], [parent, child], [], { levels: [level] });
    const guarded = protectLockedLevelEdits(previous, {
      ...previous,
      fixtures: [{ ...previous.fixtures[1], supportFixtureId: undefined }],
    });

    expect(guarded.fixtures).toEqual(previous.fixtures);
  });

  it('keeps locked wall-opening relationships atomic in both lock directions', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_open', name: '1階', elevation: 0, height: 3, locked: false };
    const baseWall = createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, level.id);

    const lockedWall = { ...baseWall, id: 'locked-wall', locked: true };
    const hosted = { ...createOpening(lockedWall, 'door'), id: 'hosted', locked: false };
    const lockedWallState = makeDocument(project, [], [], [], { levels: [level], walls: [lockedWall], openings: [hosted] });
    const rejectedHostedEdit = protectLockedLevelEdits(lockedWallState, {
      ...lockedWallState,
      openings: [{ ...lockedWallState.openings[0], width: 3 }],
    });
    expect(rejectedHostedEdit.openings[0]).toBe(lockedWallState.openings[0]);
    const rejectedAddition = protectLockedLevelEdits(lockedWallState, {
      ...lockedWallState,
      openings: [...lockedWallState.openings, { ...createOpening(lockedWallState.walls[0], 'passage'), id: 'added' }],
    });
    expect(rejectedAddition.openings).toEqual(lockedWallState.openings);
    const rejectedLockedWallDelete = protectLockedLevelEdits(lockedWallState, { ...lockedWallState, walls: [], openings: [] });
    expect(rejectedLockedWallDelete.walls).toEqual(lockedWallState.walls);
    expect(rejectedLockedWallDelete.openings).toEqual(lockedWallState.openings);

    const openWall = { ...baseWall, id: 'open-wall', locked: false };
    const lockedOpening = { ...createOpening(openWall, 'window'), id: 'locked-opening', locked: true };
    const lockedOpeningState = makeDocument(project, [], [], [], { levels: [level], walls: [openWall], openings: [lockedOpening] });
    const rejectedHostDelete = protectLockedLevelEdits(lockedOpeningState, { ...lockedOpeningState, walls: [], openings: [] });
    expect(rejectedHostDelete.walls).toEqual(lockedOpeningState.walls);
    expect(rejectedHostDelete.openings).toEqual(lockedOpeningState.openings);

    const otherLockedWall = { ...baseWall, id: 'other-locked-wall', locked: true };
    const rehostState = makeDocument(project, [], [], [], { levels: [level], walls: [openWall, otherLockedWall], openings: [{ ...createOpening(openWall, 'door'), id: 'movable-opening' }] });
    const rejectedRehost = protectLockedLevelEdits(rehostState, {
      ...rehostState,
      openings: [{ ...rehostState.openings[0], hostWallId: otherLockedWall.id }],
    });
    expect(rejectedRehost.openings[0]).toBe(rehostState.openings[0]);
  });

  it('protects a vertical connection transaction when either endpoint level or the connector is locked', () => {
    const project = createDefaultProject('retail');
    const ground = { id: 'ground', name: '1階', elevation: 0, height: 3.5, locked: false };
    const upper = { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: true };
    const third = { id: 'third', name: '3階', elevation: 7, height: 3.5, locked: false };
    const connection: VerticalConnection = {
      id: 'vertical', name: '中央EV', kind: 'elevator', fromLevelId: ground.id, toLevelId: upper.id,
      from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: true, locked: false,
    };
    const previous = makeDocument(project, [], [], [], { levels: [ground, upper, third], verticalConnections: [connection] });

    expect(protectLockedLevelEdits(previous, { ...previous, verticalConnections: [] }).verticalConnections[0]).toBe(previous.verticalConnections[0]);
    expect(protectLockedLevelEdits(previous, {
      ...previous,
      verticalConnections: [{ ...connection, name: '改ざん', toLevelId: third.id }],
    }).verticalConnections[0]).toBe(previous.verticalConnections[0]);
    expect(protectLockedLevelEdits(previous, {
      ...previous,
      verticalConnections: [...previous.verticalConnections, { ...connection, id: 'added' }],
    }).verticalConnections).toEqual(previous.verticalConnections);

    const unlockedState = makeDocument(project, [], [], [], {
      levels: [ground, { ...upper, locked: false }],
      verticalConnections: [{ ...connection, locked: true }],
    });
    const unlockedConnector = protectLockedLevelEdits(unlockedState, {
      ...unlockedState,
      verticalConnections: [{ ...unlockedState.verticalConnections[0], locked: false }],
    });
    expect(unlockedConnector.verticalConnections[0].locked).toBe(false);
    const smuggledEdit = protectLockedLevelEdits(unlockedState, {
      ...unlockedState,
      verticalConnections: [{ ...unlockedState.verticalConnections[0], locked: false, name: '同時変更' }],
    });
    expect(smuggledEdit.verticalConnections[0]).toBe(unlockedState.verticalConnections[0]);
  });
});
