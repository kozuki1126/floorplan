import type { Obstacle, ObstacleKind } from '../types';
import { uid } from '../types';

export interface ObstacleKindMeta {
  label: string;
  color: string;
  /** 3D表現で天井まで伸ばすか（柱・シャフト=true） */
  fullHeight: boolean;
  defaultSize: { width: number; depth: number };
}

export const OBSTACLE_KINDS: Record<ObstacleKind, ObstacleKindMeta> = {
  column: { label: '柱', color: '#6b7076', fullHeight: true, defaultSize: { width: 0.6, depth: 0.6 } },
  shaft: { label: 'シャフト・PS', color: '#7a7480', fullHeight: true, defaultSize: { width: 0.9, depth: 0.9 } },
  equipment: { label: '既存設備', color: '#8a7f6a', fullHeight: false, defaultSize: { width: 1.2, depth: 0.8 } },
  blocked: { label: '使用不可', color: '#9a5f5f', fullHeight: false, defaultSize: { width: 1.5, depth: 1.5 } },
  door: { label: '扉開口', color: '#4f9c8c', fullHeight: false, defaultSize: { width: 0.9, depth: 0.16 } },
  window: { label: '窓開口', color: '#71a9c7', fullHeight: false, defaultSize: { width: 1.8, depth: 0.14 } },
};

export const OBSTACLE_PALETTE: ObstacleKind[] = ['column', 'shaft', 'equipment', 'blocked', 'door', 'window'];

export function obstacleKindLabel(kind: ObstacleKind): string {
  return OBSTACLE_KINDS[kind]?.label ?? kind;
}

export function createObstacle(kind: ObstacleKind, x: number, y: number, levelId = 'level_ground'): Obstacle {
  const meta = OBSTACLE_KINDS[kind];
  const { width, depth } = meta.defaultSize;
  return {
    id: uid('obs'),
    name: meta.label,
    kind,
    levelId,
    x: Math.round((x - width / 2) * 20) / 20,
    y: Math.round((y - depth / 2) * 20) / 20,
    width,
    depth,
    locked: false,
  };
}
