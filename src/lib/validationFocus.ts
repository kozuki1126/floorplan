import type {
  Ceiling,
  Fixture,
  Level,
  Obstacle,
  Opening,
  Selection,
  ValidationFocus,
  ValidationIssue,
  ValidationSourceSelection,
  VerticalConnection,
  Wall,
  Zone,
} from '../types';

export interface ValidationFocusEntities {
  levels: readonly Level[];
  verticalConnections: readonly VerticalConnection[];
  zones: readonly Zone[];
  fixtures: readonly Fixture[];
  obstacles: readonly Obstacle[];
  walls: readonly Wall[];
  openings: readonly Opening[];
  ceilings: readonly Ceiling[];
}

const TARGET_LABELS: Record<ValidationSourceSelection['type'], string> = {
  'vertical-connection': '階段・EV',
  zone: 'ゾーン',
  fixture: '什器',
  obstacle: '障害物',
  wall: '壁',
  opening: '開口',
  ceiling: '天井',
};

/** Stable across issue reordering and worker/main-thread rendering. */
export function validationIssueStableId(issue: Readonly<ValidationIssue>): string {
  if (issue.diagnosticId?.trim()) return issue.diagnosticId.trim();
  const source = validationIssueSourceSelection(issue);
  return `validation_${fnv1a([
    issue.ruleId ?? '',
    issue.severity,
    issue.category ?? '',
    issue.levelId ?? '',
    source?.type ?? '',
    source?.id ?? '',
    [...(source?.relatedIds ?? [])].sort().join(','),
    issue.message,
  ].join('|'))}`;
}

/** sourceSelection wins contradictory legacy target fields; target fields remain a compatibility fallback. */
export function validationIssueSourceSelection(
  issue: Readonly<ValidationIssue>,
): ValidationSourceSelection | undefined {
  if (issue.sourceSelection?.id) return {
    ...issue.sourceSelection,
    relatedIds: issue.sourceSelection.relatedIds
      ? [...new Set(issue.sourceSelection.relatedIds)].sort()
      : undefined,
  };
  if (!issue.targetId || !issue.targetType) return undefined;
  return { type: issue.targetType, id: issue.targetId };
}

export function validationTargetTypeLabel(type: ValidationSourceSelection['type']): string {
  return TARGET_LABELS[type];
}

export function resolveValidationFocus(
  issue: Readonly<ValidationIssue>,
  entities: Readonly<ValidationFocusEntities>,
  activeLevelId: string,
): ValidationFocus | null {
  const sourceSelection = validationIssueSourceSelection(issue);
  if (!sourceSelection) return null;
  const resolved = resolveSource(sourceSelection, entities, issue.levelId, activeLevelId);
  if (!resolved) return null;
  return {
    issueId: validationIssueStableId(issue),
    levelId: resolved.levelId,
    sourceSelection,
    sourceLabel: resolved.name || issue.sourceLabel?.trim() || `${TARGET_LABELS[sourceSelection.type]} ${sourceSelection.id}`,
  };
}

export function validationFocusSelection(focus: Readonly<ValidationFocus>): Selection {
  return focus.sourceSelection.type === 'vertical-connection'
    ? null
    : { type: focus.sourceSelection.type, id: focus.sourceSelection.id };
}

export function validationFocusExists(
  focus: Readonly<ValidationFocus>,
  entities: Readonly<ValidationFocusEntities>,
): boolean {
  return resolveSource(focus.sourceSelection, entities, focus.levelId, focus.levelId)?.levelId === focus.levelId;
}

function resolveSource(
  source: Readonly<ValidationSourceSelection>,
  entities: Readonly<ValidationFocusEntities>,
  requestedLevelId: string | undefined,
  activeLevelId: string,
): { levelId: string; name: string } | undefined {
  if (source.type === 'vertical-connection') {
    const connection = entities.verticalConnections.find((item) => item.id === source.id);
    if (!connection) return undefined;
    const from = entities.levels.find((level) => level.id === connection.fromLevelId);
    const to = entities.levels.find((level) => level.id === connection.toLevelId);
    if (!from || !to) return undefined;
    const minimum = Math.min(from.elevation, to.elevation);
    const maximum = Math.max(from.elevation, to.elevation);
    const served = entities.levels
      .filter((level) => level.elevation >= minimum && level.elevation <= maximum)
      .sort((first, second) => first.elevation - second.elevation || first.id.localeCompare(second.id));
    const levelId = requestedLevelId && served.some((level) => level.id === requestedLevelId)
      ? requestedLevelId
      : served.some((level) => level.id === activeLevelId)
        ? activeLevelId
        : served[0]?.id;
    return levelId ? { levelId, name: connection.name } : undefined;
  }
  if (source.type === 'zone') return namedLevelEntity(entities.zones, source.id);
  if (source.type === 'fixture') return namedLevelEntity(entities.fixtures, source.id);
  if (source.type === 'obstacle') return namedLevelEntity(entities.obstacles, source.id);
  if (source.type === 'wall') return namedLevelEntity(entities.walls, source.id);
  if (source.type === 'ceiling') return namedLevelEntity(entities.ceilings, source.id);
  const opening = entities.openings.find((item) => item.id === source.id);
  const wall = opening ? entities.walls.find((item) => item.id === opening.hostWallId) : undefined;
  return opening && wall ? { levelId: wall.levelId, name: opening.name } : undefined;
}

function namedLevelEntity<T extends { id: string; levelId: string; name: string }>(
  entities: readonly T[],
  id: string,
): { levelId: string; name: string } | undefined {
  const entity = entities.find((item) => item.id === id);
  return entity ? { levelId: entity.levelId, name: entity.name } : undefined;
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
