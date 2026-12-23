import type { ElevatorSpecification, Level, StairSpecification, VerticalConnection } from '../types';

/**
 * Minimum floor-level delta represented by a vertical connector.
 * Smaller changes belong in the same-level circulation model (for example a ramp),
 * not in the building stair/elevator graph.
 */
export const MIN_VERTICAL_CONNECTION_RISE = 0.5;

export const DEFAULT_STAIR_SPECIFICATION: Readonly<StairSpecification> = {
  constructionType: 'steel-stringer',
  clearWidth: 1.1,
  treadDepth: 0.26,
  riserHeight: 0.175,
  riserCount: 20,
  landingDepth: 1.1,
  guardHeight: 1.1,
};

export const DEFAULT_ELEVATOR_SPECIFICATION: Readonly<ElevatorSpecification> = {
  shaftWidth: 2,
  shaftDepth: 2,
  carClearWidth: 1.4,
  carClearDepth: 1.4,
  doorClearWidth: 0.9,
  frontClearDepth: 1.5,
  doorClearHeight: 2.1,
  carClearHeight: 2.3,
  pitDepth: 1.4,
  overrunHeight: 3.8,
  sillDepth: 0.16,
  sillGap: 0.03,
};

function boundedSpecificationNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  integer = false,
): number {
  const finite = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  const bounded = Math.min(max, Math.max(min, finite));
  return integer ? Math.round(bounded) : bounded;
}

/**
 * 旧データでは仕様自体が存在しないため undefined を維持する。
 * 一度仕様オブジェクトが登録された後は、部分欠落・非有限値を安全な既定値へ戻す。
 */
export function normalizeStairSpecification(value: unknown): StairSpecification | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const spec = value as Record<string, unknown>;
  return {
    constructionType: spec.constructionType === 'rc-waist-slab'
      ? 'rc-waist-slab'
      : 'steel-stringer',
    clearWidth: boundedSpecificationNumber(spec.clearWidth, DEFAULT_STAIR_SPECIFICATION.clearWidth, 0.75, 4),
    treadDepth: boundedSpecificationNumber(spec.treadDepth, DEFAULT_STAIR_SPECIFICATION.treadDepth, 0.15, 0.6),
    riserHeight: boundedSpecificationNumber(spec.riserHeight, DEFAULT_STAIR_SPECIFICATION.riserHeight, 0.08, 0.25),
    riserCount: boundedSpecificationNumber(spec.riserCount, DEFAULT_STAIR_SPECIFICATION.riserCount, 2, 80, true),
    landingDepth: boundedSpecificationNumber(spec.landingDepth, DEFAULT_STAIR_SPECIFICATION.landingDepth, 0.75, 6),
    guardHeight: boundedSpecificationNumber(spec.guardHeight, DEFAULT_STAIR_SPECIFICATION.guardHeight, 0.8, 2),
  };
}

export function normalizeElevatorSpecification(value: unknown): ElevatorSpecification | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const spec = value as Record<string, unknown>;
  return {
    shaftWidth: boundedSpecificationNumber(spec.shaftWidth, DEFAULT_ELEVATOR_SPECIFICATION.shaftWidth, 1.2, 8),
    shaftDepth: boundedSpecificationNumber(spec.shaftDepth, DEFAULT_ELEVATOR_SPECIFICATION.shaftDepth, 1.2, 8),
    carClearWidth: boundedSpecificationNumber(spec.carClearWidth, DEFAULT_ELEVATOR_SPECIFICATION.carClearWidth, 0.8, 4),
    carClearDepth: boundedSpecificationNumber(spec.carClearDepth, DEFAULT_ELEVATOR_SPECIFICATION.carClearDepth, 0.8, 4),
    doorClearWidth: boundedSpecificationNumber(spec.doorClearWidth, DEFAULT_ELEVATOR_SPECIFICATION.doorClearWidth, 0.7, 3),
    frontClearDepth: boundedSpecificationNumber(spec.frontClearDepth, DEFAULT_ELEVATOR_SPECIFICATION.frontClearDepth, 1, 6),
    doorClearHeight: boundedSpecificationNumber(spec.doorClearHeight, DEFAULT_ELEVATOR_SPECIFICATION.doorClearHeight ?? 2.1, 1.8, 4),
    carClearHeight: boundedSpecificationNumber(spec.carClearHeight, DEFAULT_ELEVATOR_SPECIFICATION.carClearHeight ?? 2.3, 1.8, 5),
    pitDepth: boundedSpecificationNumber(spec.pitDepth, DEFAULT_ELEVATOR_SPECIFICATION.pitDepth ?? 1.4, 0.3, 6),
    overrunHeight: boundedSpecificationNumber(spec.overrunHeight, DEFAULT_ELEVATOR_SPECIFICATION.overrunHeight ?? 3.8, 2, 12),
    sillDepth: boundedSpecificationNumber(spec.sillDepth, DEFAULT_ELEVATOR_SPECIFICATION.sillDepth ?? 0.16, 0.08, 0.5),
    sillGap: boundedSpecificationNumber(spec.sillGap, DEFAULT_ELEVATOR_SPECIFICATION.sillGap ?? 0.03, 0.005, 0.1),
  };
}

export function verticalConnectionRise(
  levels: Pick<Level, 'id' | 'elevation'>[],
  fromLevelId: string,
  toLevelId: string,
): number | undefined {
  const fromElevation = levels.find((level) => level.id === fromLevelId)?.elevation;
  const toElevation = levels.find((level) => level.id === toLevelId)?.elevation;
  if (!Number.isFinite(fromElevation) || !Number.isFinite(toElevation)) return undefined;
  return Math.abs(toElevation! - fromElevation!);
}

export function hasMeaningfulVerticalRise(
  levels: Pick<Level, 'id' | 'elevation'>[],
  fromLevelId: string,
  toLevelId: string,
): boolean {
  const rise = verticalConnectionRise(levels, fromLevelId, toLevelId);
  return rise !== undefined && rise >= MIN_VERTICAL_CONNECTION_RISE;
}

export function normalizeVerticalAccessibility(
  kind: VerticalConnection['kind'],
  accessible: boolean,
): boolean {
  return kind === 'elevator' && accessible;
}

/**
 * Applies the same level transition used by the UI only when every existing
 * connector still spans a real floor-height change. Returning the original
 * array makes rejection explicit and keeps render-time document creation safe.
 */
export function updateLevelPreservingVerticalConnections(
  levels: Level[],
  verticalConnections: VerticalConnection[],
  levelId: string,
  patch: Partial<Level>,
): { accepted: boolean; levels: Level[] } {
  const nextLevels = levels.map((level) => level.id === levelId ? { ...level, ...patch } : level);
  const accepted = verticalConnections.every((connection) => hasMeaningfulVerticalRise(
    nextLevels,
    connection.fromLevelId,
    connection.toLevelId,
  ));
  return accepted ? { accepted: true, levels: nextLevels } : { accepted: false, levels };
}
