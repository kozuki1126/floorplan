import { describe, expect, it } from 'vitest';
import type { Opening, Wall, Zone } from '../types';
import { analyzeRoomConnectivity } from './roomConnectivity';

function zone(id: string, kind: Zone['kind'], x: number, y: number, width: number, depth: number): Zone {
  return { id, name: id, kind, levelId: 'level_ground', x, y, width, depth, color: '#ccc', locked: false, required: false, notes: '' };
}

function wall(id: string, x1: number, y1: number, x2: number, y2: number): Wall {
  return { id, name: id, levelId: 'level_ground', start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.12, height: 2.7, baseOffset: 0, phase: 'new', locked: false };
}

function opening(id: string, hostWallId: string, offset: number, patch: Partial<Opening> = {}): Opening {
  return { id, name: id, kind: 'door', hostWallId, offset, width: 0.9, height: 2.1, sillHeight: 0, handing: 'left', operation: 'swing-in', locked: false, ...patch };
}

describe('room connectivity through authored openings', () => {
  it('does not treat touching room colours as a physical opening', () => {
    const kitchen = zone('kitchen', 'kitchen', 0, 0, 3, 3);
    const dining = zone('dining', 'dining', 3, 0, 4, 3);
    const result = analyzeRoomConnectivity([kitchen, dining], [], []);
    expect(result.rooms).toEqual([expect.objectContaining({ zoneId: 'kitchen', reachable: false, reason: 'no-passable-opening' })]);
  });

  it('recognises a door crossing from a closed room into an open circulation zone', () => {
    const kitchen = zone('kitchen', 'kitchen', 0, 0, 3, 3);
    const dining = zone('dining', 'dining', 3, 0, 4, 3);
    const divider = wall('divider', 3, 0, 3, 3);
    const door = opening('D-01', divider.id, 1.5);
    const result = analyzeRoomConnectivity([kitchen, dining], [divider], [door]);
    expect(result.rooms[0]).toEqual(expect.objectContaining({
      zoneId: 'kitchen', reachable: true, directlyReachesCirculation: true, openingIds: ['D-01'],
    }));
  });

  it('propagates reachability through a chain of rooms but flags a sealed chain', () => {
    const storage = zone('storage', 'storage', 0, 0, 2, 3);
    const kitchen = zone('kitchen', 'kitchen', 2, 0, 3, 3);
    const dining = zone('dining', 'dining', 5, 0, 3, 3);
    const shared = wall('shared', 2, 0, 2, 3);
    const exit = wall('exit', 5, 0, 5, 3);
    const reachable = analyzeRoomConnectivity(
      [storage, kitchen, dining],
      [shared, exit],
      [opening('D-01', shared.id, 1.5), opening('D-02', exit.id, 1.5)],
    );
    expect(reachable.isolatedRoomIds.size).toBe(0);
    expect(reachable.rooms.find((room) => room.zoneId === 'storage')?.connectedRoomIds).toEqual(['kitchen']);

    const sealed = analyzeRoomConnectivity([storage, kitchen], [shared], [opening('D-01', shared.id, 1.5)]);
    expect(sealed.isolatedRoomIds).toEqual(new Set(['kitchen', 'storage']));
    expect(sealed.rooms.every((room) => room.reason === 'opening-chain-isolated')).toBe(true);
  });

  it('rejects windows, raised openings, narrow doors and a door floating inside one room', () => {
    const room = zone('room', 'office', 0, 0, 4, 4);
    const inside = wall('inside', 2, 1, 2, 3);
    const boundary = wall('boundary', 4, 0, 4, 4);
    const invalid = [
      opening('window', boundary.id, 1, { kind: 'window', operation: 'fixed' }),
      opening('raised', boundary.id, 2, { kind: 'passage', operation: 'none', sillHeight: 0.3 }),
      opening('narrow', boundary.id, 3, { width: 0.5 }),
      opening('floating', inside.id, 1),
    ];
    const result = analyzeRoomConnectivity([room], [inside, boundary], invalid);
    expect(result.rooms[0]).toEqual(expect.objectContaining({ reachable: false, openingIds: [] }));
  });

  it('keeps levels isolated even when coordinates and ids differ only by floor', () => {
    const lower = zone('lower', 'storage', 0, 0, 3, 3);
    const upper = { ...zone('upper', 'storage', 0, 0, 3, 3), levelId: 'level_upper' };
    const lowerWall = wall('lower-wall', 3, 0, 3, 3);
    const upperWall = { ...wall('upper-wall', 3, 0, 3, 3), levelId: 'level_upper' };
    const result = analyzeRoomConnectivity(
      [lower, upper],
      [lowerWall, upperWall],
      [opening('lower-door', lowerWall.id, 1.5)],
    );
    expect(result.rooms.find((room) => room.zoneId === 'lower')?.reachable).toBe(true);
    expect(result.rooms.find((room) => room.zoneId === 'upper')?.reachable).toBe(false);
  });
});
