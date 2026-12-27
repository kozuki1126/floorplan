import { describe, expect, it } from 'vitest';
import { generateZoneArchitecture } from '../data/zoneArchitecture';
import { createDefaultProject } from '../data/templates';
import type { Opening, Wall, Zone } from '../types';
import {
  projectPatchAffectsGeneratedArchitecture,
  projectArchitectureGeometrySignature,
  synchronizeGeneratedZoneArchitecture,
  zoneArchitectureGeometrySignature,
  zonePatchAffectsGeneratedArchitecture,
} from './zoneArchitectureSync';

function zone(id: string, kind: Zone['kind'], x: number, y: number, width: number, depth: number): Zone {
  return {
    id, name: id, kind, levelId: 'level_ground', x, y, width, depth,
    color: '#999999', locked: false, required: false, notes: '',
  };
}

describe('generated zone architecture synchronization', () => {
  it('replaces stale rectangular generated walls in the same transaction as a polygon edit', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const originalZones = [zone('storage', 'storage', 1, 1, 4, 4), zone('sales', 'sales', 0, 0, 8, 8)];
    const original = generateZoneArchitecture(project, originalZones);
    const polygonZones = originalZones.map((item) => item.id !== 'storage' ? item : {
      ...item,
      polygon: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 },
        { x: 2, y: 2 }, { x: 2, y: 4 }, { x: 0, y: 4 },
      ],
    });
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones: polygonZones, walls: original.walls, openings: original.openings,
    }, ['level_ground']);

    expect(result.synchronizedLevelIds).toEqual(['level_ground']);
    expect(result.conflicts).toEqual([]);
    expect(result.topologyIssues).toEqual([]);
    expect(result.walls).toHaveLength(6);
    expect(result.walls.some((wall) => wall.start.x === 3 && wall.end.x === 5
      && wall.start.y === 3 && wall.end.y === 3)).toBe(true);
    expect(result.walls.some((wall) => wall.start.x === 1 && wall.end.x === 5
      && wall.start.y === 5 && wall.end.y === 5)).toBe(false);
    expect(result.openings).toHaveLength(1);
    expect(result.openings[0].hostWallId).toMatch(/^za-wall-/);
  });

  it('preserves manual elements and levels without generated architecture', () => {
    const project = createDefaultProject('retail');
    const zones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const manualWall: Wall = {
      id: 'manual-wall', name: 'Manual', levelId: 'level_ground',
      start: { x: 0, y: 0 }, end: { x: 1, y: 0 }, thickness: 0.1, height: 2.7,
      baseOffset: 0, phase: 'new', locked: false,
    };
    const manualOpening: Opening = {
      id: 'manual-opening', name: 'Manual door', kind: 'door', hostWallId: manualWall.id,
      offset: 0.5, width: 0.8, height: 2, sillHeight: 0, handing: 'left',
      operation: 'sliding', leafCount: 1, locked: false,
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones, walls: [manualWall], openings: [manualOpening],
    }, ['level_ground']);

    expect(result.synchronizedLevelIds).toEqual([]);
    expect(result.conflicts).toEqual([]);
    expect(result.topologyIssues).toEqual([]);
    expect(result.walls).toEqual([manualWall]);
    expect(result.openings).toEqual([manualOpening]);
  });

  it('preserves manual windows and doors on stable generated wall ids through an unrelated freeform edit', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const originalZones = [zone('storage', 'storage', 1, 1, 3, 3), zone('sales', 'sales', 1, 4, 3, 2)];
    const original = generateZoneArchitecture(project, originalZones);
    const generatedOpeningHosts = new Set(original.openings.map((opening) => opening.hostWallId));
    const manualHosts = original.walls.filter((wall) => !generatedOpeningHosts.has(wall.id));
    expect(manualHosts.length).toBeGreaterThanOrEqual(2);
    const manualWindow: Opening = {
      id: 'manual-window-on-generated', name: '追加窓', kind: 'window', hostWallId: manualHosts[0].id,
      offset: 0.7, width: 0.6, height: 1, sillHeight: 1, handing: 'left', operation: 'fixed', locked: false,
    };
    const manualDoor: Opening = {
      id: 'manual-door-on-generated', name: '追加扉', kind: 'door', hostWallId: manualHosts[1].id,
      offset: 0.8, width: 0.7, height: 2, sillHeight: 0, handing: 'right', operation: 'sliding', leafCount: 1, locked: false,
    };
    const unrelatedFreeform: Zone = {
      ...zone('unrelated', 'custom', 7, 7, 1, 1),
      polygon: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.3, y: 1 }],
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project,
      zones: [...originalZones, unrelatedFreeform],
      walls: original.walls,
      openings: [...original.openings, manualWindow, manualDoor],
      baselineProject: project,
      baselineZones: originalZones,
    }, ['level_ground']);

    expect(result.conflicts).toEqual([]);
    expect(result.openings).toContainEqual(manualWindow);
    expect(result.openings).toContainEqual(manualDoor);
  });

  it('safely clamps a manual opening to a stable generated host wall', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const zones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const original = generateZoneArchitecture(project, zones);
    const host = original.walls.find((wall) => wall.id !== original.openings[0].hostWallId)!;
    const oversized: Opening = {
      id: 'manual-oversized-window', name: '大型窓', kind: 'window', hostWallId: host.id,
      offset: 99, width: 99, height: 1.2, sillHeight: 0.8, handing: 'left', operation: 'fixed', locked: false,
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project,
      zones,
      walls: original.walls,
      openings: [...original.openings, oversized],
      baselineProject: project,
      baselineZones: zones,
    }, ['level_ground']);
    const wallLength = Math.hypot(host.end.x - host.start.x, host.end.y - host.start.y);

    expect(result.conflicts).toEqual([]);
    expect(result.openings.find((opening) => opening.id === oversized.id)).toMatchObject({
      hostWallId: host.id,
      width: wallLength,
      offset: wallLength / 2,
    });
  });

  it('reports a manual generated-wall opening only when its host disappears', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const originalZones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const original = generateZoneArchitecture(project, originalZones);
    const host = original.walls[0];
    const manualWindow: Opening = {
      id: 'manual-orphan-window', name: '残置窓', kind: 'window', hostWallId: host.id,
      offset: 0.8, width: 0.6, height: 1, sillHeight: 1, handing: 'left', operation: 'fixed', locked: false,
    };
    const movedZones = originalZones.map((item) => ({ ...item, x: item.x + 0.25 }));
    const result = synchronizeGeneratedZoneArchitecture({
      project,
      zones: movedZones,
      walls: original.walls,
      openings: [...original.openings, manualWindow],
      baselineProject: project,
      baselineZones: originalZones,
    }, ['level_ground']);

    expect(result.conflicts).toContainEqual({
      levelId: 'level_ground', type: 'opening', id: manualWindow.id, name: manualWindow.name,
    });
    expect(result.openings.some((opening) => opening.id === manualWindow.id)).toBe(false);
  });

  it('reports a manual opening that cannot meet its minimum constructible width on a stable host', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const zones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const original = generateZoneArchitecture(project, zones);
    const impossibleDoor: Opening = {
      id: 'manual-impossible-door', name: '成立不能扉', kind: 'door', hostWallId: original.walls[0].id,
      offset: 0.5, width: 0.2, height: 2, sillHeight: 0, handing: 'left', operation: 'sliding', leafCount: 1, locked: false,
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project,
      zones,
      walls: original.walls,
      openings: [...original.openings, impossibleDoor],
      baselineProject: project,
      baselineZones: zones,
    }, ['level_ground']);

    expect(result.conflicts).toContainEqual({
      levelId: 'level_ground', type: 'opening', id: impossibleDoor.id, name: impossibleDoor.name,
    });
    expect(result.openings.some((opening) => opening.id === impossibleDoor.id)).toBe(false);
  });

  it('rejects overlapping or wall-height-exceeding manual openings during synchronization', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const zones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const original = generateZoneArchitecture(project, zones);
    const generatedHosts = new Set(original.openings.map((opening) => opening.hostWallId));
    const host = original.walls.find((wall) => !generatedHosts.has(wall.id))!;
    const first: Opening = {
      id: 'manual-first-window', name: '先行窓', kind: 'window', hostWallId: host.id,
      offset: 1, width: 0.8, height: 1, sillHeight: 1, handing: 'left', operation: 'fixed', locked: false,
    };
    const overlapping: Opening = { ...first, id: 'manual-overlap-window', name: '重複窓', offset: 1.2 };
    const tooTall: Opening = { ...first, id: 'manual-tall-window', name: '高さ超過窓', offset: 2.2, sillHeight: host.height - 0.4 };
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones, walls: original.walls,
      openings: [...original.openings, first, overlapping, tooTall],
      baselineProject: project, baselineZones: zones,
    }, ['level_ground']);

    expect(result.openings.some((opening) => opening.id === first.id)).toBe(true);
    expect(result.openings.some((opening) => opening.id === overlapping.id)).toBe(false);
    expect(result.openings.some((opening) => opening.id === tooTall.id)).toBe(false);
    expect(result.conflicts.map((conflict) => conflict.id)).toEqual(expect.arrayContaining([overlapping.id, tooTall.id]));
  });

  it('rejects invalid free-vertex geometry before architecture has been generated', () => {
    const project = createDefaultProject('retail');
    const invalid = {
      ...zone('freeform', 'sales', 1, 1, 4, 4),
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }],
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones: [invalid], walls: [], openings: [],
    }, ['level_ground']);

    expect(result.synchronizedLevelIds).toEqual([]);
    expect(result.topologyIssues).toContainEqual(expect.objectContaining({
      zoneId: 'freeform', code: 'self-intersection',
    }));
    expect(result.walls).toEqual([]);
    expect(result.openings).toEqual([]);
  });

  it('rejects a self-intersecting freeform project shell before it can be persisted', () => {
    const project = {
      ...createDefaultProject('retail'), frontage: 8, depth: 8,
      shellPolygon: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }],
    };
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones: [], walls: [], openings: [],
    }, ['level_ground']);

    expect(result.topologyIssues).toContainEqual(expect.objectContaining({
      zoneId: '__project-shell__', levelId: '__building__', code: 'self-intersection',
    }));
    expect(result.synchronizedLevelIds).toEqual([]);
    expect(result.walls).toEqual([]);
    expect(result.openings).toEqual([]);
  });

  it('propagates an architectural room to a previously empty destination level', () => {
    const project = createDefaultProject('retail');
    const groundZones = [zone('storage', 'storage', 1, 1, 3, 3)];
    const ground = generateZoneArchitecture(project, groundZones);
    const movedZones = groundZones.map((item) => ({ ...item, levelId: 'level_upper' }));
    const result = synchronizeGeneratedZoneArchitecture({
      project, zones: movedZones, walls: ground.walls, openings: ground.openings,
    }, ['level_ground', 'level_upper'], ['level_upper']);

    expect(result.walls.some((wall) => wall.levelId === 'level_ground')).toBe(false);
    expect(result.walls.filter((wall) => wall.levelId === 'level_upper').length).toBeGreaterThan(0);
    expect(result.openings).toHaveLength(1);
    expect(result.conflicts).toEqual([]);
    expect(result.topologyIssues).toEqual([]);
  });

  it('preserves metadata on stable edges and reports customized edges that disappear', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const originalZones = [zone('storage', 'storage', 1, 1, 4, 4), zone('sales', 'sales', 0, 0, 8, 8)];
    const original = generateZoneArchitecture(project, originalZones);
    const customizedWall = { ...original.walls[0], name: '防火間仕切', thickness: 0.2, materialId: 'custom-wall' };
    const customizedOpening = { ...original.openings[0], name: '管理扉', height: 2.3, operation: 'sliding' as const };
    const sameGeometry = synchronizeGeneratedZoneArchitecture({
      project: { ...project, ceilingHeight: project.ceilingHeight + 0.4 },
      zones: originalZones,
      walls: [customizedWall, ...original.walls.slice(1)],
      openings: [customizedOpening],
      baselineProject: project,
      baselineZones: originalZones,
    }, ['level_ground']);

    expect(sameGeometry.conflicts).toEqual([]);
    expect(sameGeometry.walls.find((wall) => wall.id === customizedWall.id)).toMatchObject({
      name: '防火間仕切', thickness: 0.2, materialId: 'custom-wall',
    });
    expect(sameGeometry.openings[0]).toMatchObject({ name: '管理扉', height: 2.3, operation: 'sliding' });

    const movedZones = originalZones.map((item) => item.id === 'storage' ? { ...item, x: item.x + 0.001 } : item);
    const moved = synchronizeGeneratedZoneArchitecture({
      project, zones: movedZones,
      walls: [customizedWall, ...original.walls.slice(1)],
      openings: [customizedOpening],
      baselineProject: project,
      baselineZones: originalZones,
    }, ['level_ground']);
    expect(moved.conflicts.some((conflict) => conflict.id === customizedWall.id)).toBe(true);
    expect(moved.conflicts.some((conflict) => conflict.id === customizedOpening.id)).toBe(true);
  });

  it('retains explicit appearance on a stable generated door and reports exact changed-edge conflict even without a supplied baseline',()=>{
    const project={...createDefaultProject('retail'),frontage:8,depth:8};
    const zones=[zone('storage','storage',1,1,4,4),zone('sales','sales',0,0,8,8)];
    const original=generateZoneArchitecture(project,zones);
    const authored:Opening={...original.openings[0],leafAppearance:{schemaVersion:1,kind:'glazed-frame',basis:'authored-design-reference'}};
    expect(authored.kind).toBe('door');expect(authored.operation).not.toBe('none');
    const stable=synchronizeGeneratedZoneArchitecture({project:{...project,ceilingHeight:project.ceilingHeight+.4},zones,walls:original.walls,openings:[authored],baselineProject:project,baselineZones:zones},['level_ground']);
    expect(stable.conflicts).toEqual([]);
    expect(stable.openings.find(opening=>opening.id===authored.id)?.leafAppearance).toEqual(authored.leafAppearance);
    const moved=zones.map(item=>item.id==='storage'?{...item,x:item.x+.001}:item);
    for(const baseline of [{baselineProject:project,baselineZones:zones},{}]){
      const next=synchronizeGeneratedZoneArchitecture({project,zones:moved,walls:original.walls,openings:[authored],...baseline},['level_ground']);
      expect(next.conflicts).toContainEqual({levelId:'level_ground',type:'opening',id:authored.id,name:authored.name});
      expect(next.openings.every(opening=>opening.leafAppearance===undefined)).toBe(true);
    }
    expect(authored.leafAppearance?.kind).toBe('glazed-frame');
  });

  it('preserves a glazed manual door on its still stable generated host without modifying the source',()=>{
    const project={...createDefaultProject('retail'),frontage:10,depth:10};
    const zones=[zone('storage','storage',1,1,3,3),zone('sales','sales',1,4,3,2)];
    const original=generateZoneArchitecture(project,zones);
    const host=original.walls.find(wall=>!original.openings.some(opening=>opening.hostWallId===wall.id))!;
    const door:Opening={id:'manual-glazed',name:'追加透明扉',kind:'door',hostWallId:host.id,offset:.8,width:.7,height:2,sillHeight:0,handing:'right',operation:'sliding',leafCount:1,locked:false,leafAppearance:{schemaVersion:1,kind:'glazed-frame',basis:'authored-design-reference'}};
    const result=synchronizeGeneratedZoneArchitecture({project,zones,walls:original.walls,openings:[...original.openings,door],baselineProject:project,baselineZones:zones},['level_ground']);
    expect(result.conflicts).toEqual([]);expect(result.openings).toContainEqual(door);
  });

  it('keeps the previous valid architecture when an edited polygon becomes invalid', () => {
    const project = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const originalZones = [zone('storage', 'storage', 1, 1, 4, 4), zone('sales', 'sales', 0, 0, 8, 8)];
    const original = generateZoneArchitecture(project, originalZones);
    const invalidZones = originalZones.map((item) => item.id !== 'storage' ? item : {
      ...item,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }, { x: 3, y: 4 }],
    });
    const result = synchronizeGeneratedZoneArchitecture({
      project,
      zones: invalidZones,
      walls: original.walls,
      openings: original.openings,
      baselineProject: project,
      baselineZones: originalZones,
    }, ['level_ground']);

    expect(result.topologyIssues).toContainEqual(expect.objectContaining({
      zoneId: 'storage', code: 'self-intersection',
    }));
    expect(result.walls).toEqual(original.walls);
    expect(result.openings).toEqual(original.openings);
  });

  it('detects only architecture-affecting patches and signatures', () => {
    expect(zonePatchAffectsGeneratedArchitecture({ polygon: [] })).toBe(true);
    expect(zonePatchAffectsGeneratedArchitecture({ name: 'new' })).toBe(false);
    expect(projectPatchAffectsGeneratedArchitecture({ shellPolygon: [] })).toBe(true);
    expect(projectPatchAffectsGeneratedArchitecture({ floorFinish: 'oak' })).toBe(false);
    expect(projectArchitectureGeometrySignature(createDefaultProject('retail')))
      .not.toBe(projectArchitectureGeometrySignature({ ...createDefaultProject('retail'), frontage: 99 }));
    const zones = [zone('a', 'storage', 1, 1, 2, 2)];
    expect(zoneArchitectureGeometrySignature(zones, 'level_ground'))
      .not.toBe(zoneArchitectureGeometrySignature([{ ...zones[0], x: 1.5 }], 'level_ground'));
    expect(zoneArchitectureGeometrySignature(zones, 'level_ground'))
      .toBe(zoneArchitectureGeometrySignature([{ ...zones[0], name: 'renamed' }], 'level_ground'));
  });
});
