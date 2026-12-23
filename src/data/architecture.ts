import type {
  Ceiling,
  FixtureTypeDefinition,
  Level,
  MaterialDefinition,
  Opening,
  OpeningKind,
  StoreProject,
  ViewSettings,
  Wall,
} from '../types';
import { uid } from '../types';

export const DEFAULT_LEVEL_ID = 'level_ground';

export const DEFAULT_MATERIALS: MaterialDefinition[] = [
  { id: 'mat_wall_white', name: '壁・白塗装', category: 'wall', baseColor: '#eee9dd', roughness: 0.86, metalness: 0, opacity: 1, textureScale: 1, unitCostYen: 5600 },
  { id: 'mat_ceiling_white', name: '天井・白', category: 'ceiling', baseColor: '#f5f3ed', roughness: 0.92, metalness: 0, opacity: 1, textureScale: 1, unitCostYen: 6200 },
  { id: 'mat_floor_oak', name: 'オーク調床', category: 'floor', baseColor: '#b8895d', roughness: 0.68, metalness: 0.01, opacity: 1, textureScale: 1.2, unitCostYen: 8900 },
  { id: 'mat_glass_clear', name: '透明ガラス', category: 'glass', baseColor: '#bfe8ee', roughness: 0.12, metalness: 0, opacity: 0.28, textureScale: 1 },
  { id: 'mat_metal_steel', name: 'ステンレス', category: 'metal', baseColor: '#b8c2c1', roughness: 0.28, metalness: 0.72, opacity: 1, textureScale: 1 },
];

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  template: 'work',
  projection: 'perspective',
  layers: {
    spaces: true,
    walls: true,
    openings: true,
    ceilings: false,
    fixtures: true,
    obstacles: true,
    annotations: true,
    underlays: true,
  },
  sectionBox: {
    enabled: false,
    minX: -100,
    maxX: 100,
    minY: -1,
    maxY: 20,
    minZ: -100,
    maxZ: 100,
  },
  showShadows: true,
  showEdges: true,
  showGrid: true,
  exposure: 1.08,
};

export function createDefaultLevel(project: StoreProject): Level {
  return {
    id: DEFAULT_LEVEL_ID,
    name: '1階',
    elevation: project.floorElevation ?? 0,
    height: Math.max(project.ceilingHeight, 2.4),
    locked: false,
  };
}

export function createWall(project: StoreProject, start?: { x: number; y: number }, end?: { x: number; y: number }, levelId = DEFAULT_LEVEL_ID): Wall {
  const y = project.depth / 2;
  return {
    id: uid('wall'),
    name: '新規壁',
    levelId,
    start: start ?? { x: Math.max(0, project.frontage / 2 - 1.5), y },
    end: end ?? { x: Math.min(project.frontage, project.frontage / 2 + 1.5), y },
    thickness: 0.12,
    height: project.ceilingHeight,
    baseOffset: 0,
    materialId: 'mat_wall_white',
    phase: 'new',
    locked: false,
  };
}

export function createOpening(wall: Wall, kind: OpeningKind = 'door'): Opening {
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  const desiredWidth = kind === 'window' ? 1.6 : kind === 'passage' ? 1.2 : 0.9;
  const edgeClearance = Math.min(0.1, length * 0.1);
  const width = Math.max(0, Math.min(desiredWidth, length - edgeClearance * 2));
  return {
    id: uid('opening'),
    name: kind === 'window' ? '新規窓' : kind === 'passage' ? '新規開口' : '新規扉',
    kind,
    hostWallId: wall.id,
    offset: length / 2,
    width,
    height: kind === 'window' ? 1.2 : 2.1,
    sillHeight: kind === 'window' ? 0.9 : 0,
    handing: 'left',
    operation: kind === 'window' ? 'fixed' : kind === 'passage' ? 'none' : 'swing-in',
    opensToward: kind === 'door' ? 'positive-normal' : undefined,
    leafCount: kind === 'door' ? 1 : undefined,
    locked: false,
  };
}

export function createCeiling(project: StoreProject, levelId = DEFAULT_LEVEL_ID): Ceiling {
  return {
    id: uid('ceiling'),
    name: '主天井',
    levelId,
    x: 0,
    y: 0,
    width: project.frontage,
    depth: project.depth,
    elevation: project.ceilingHeight,
    thickness: 0.06,
    materialId: 'mat_ceiling_white',
    locked: false,
  };
}

export function fixtureTypeFromFixture(fixture: {
  id: string;
  name: string;
  manufacturer?: string;
  model?: string;
  width: number;
  depth: number;
  height?: number;
  unitCostYen?: number;
}): FixtureTypeDefinition {
  return {
    id: `type_${fixture.id}`,
    name: fixture.name,
    manufacturer: fixture.manufacturer,
    model: fixture.model,
    width: fixture.width,
    depth: fixture.depth,
    height: fixture.height ?? 1,
    unitCostYen: fixture.unitCostYen,
    frontClearance: 0.9,
    sideClearance: 0.1,
    utilities: [],
  };
}

export function applyViewTemplate(settings: ViewSettings, template: ViewSettings['template']): ViewSettings {
  const base = { ...settings, template, layers: { ...settings.layers }, sectionBox: { ...settings.sectionBox } };
  if (template === 'work') return { ...base, projection: 'orthographic', showShadows: false, showEdges: true, exposure: 1.05 };
  if (template === 'coordination') return { ...base, projection: 'orthographic', showShadows: false, showEdges: true, exposure: 1 };
  if (template === 'presentation') return { ...base, projection: 'perspective', showShadows: true, showEdges: false, exposure: 1.12 };
  return { ...base, projection: 'perspective', showShadows: true, showEdges: false, exposure: 1.06 };
}
