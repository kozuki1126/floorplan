import { convexPolygonIntersectionArea, fixturePolygon } from './geometry';
import type { Fixture } from '../types';

export type FixtureOverlapRelation = 'registered-support' | 'registered-child' | 'registered-cycle' | 'plan-overlap';
export interface FixtureOverlapCandidate {
  fixture: Fixture;
  relation: FixtureOverlapRelation;
}

/** Read-only discovery from the actual drawn fixture order. This is a 2D
 * projected envelope overlap, not proof of valid support, collision or safety.
 * Ignore numerical line/point contact and fail closed on duplicate/invalid IDs. */
export function planFixtureOverlapCandidates(
  paintOrder: readonly Fixture[], selectedId: string, activeLevelId: string,
): FixtureOverlapCandidate[] {
  const counts = new Map<string, number>();
  for (const fixture of paintOrder) counts.set(fixture.id, (counts.get(fixture.id) ?? 0) + 1);
  const usable = (fixture: Fixture) => fixture.levelId === activeLevelId
    && !!fixture.id && counts.get(fixture.id) === 1
    && [fixture.x, fixture.y, fixture.width, fixture.depth, fixture.rotation].every(Number.isFinite)
    && fixture.width > 0 && fixture.depth > 0;
  const selected = paintOrder.find(fixture => fixture.id === selectedId);
  if (!selected || !usable(selected)) return [];
  const selectedShape = fixturePolygon(selected);
  return [...paintOrder].reverse().flatMap(fixture => {
    if (fixture.id === selected.id || !usable(fixture)) return [];
    const area = convexPolygonIntersectionArea(selectedShape, fixturePolygon(fixture));
    if (!Number.isFinite(area) || area <= 1e-8) return [];
    const parent = selected.supportFixtureId === fixture.id;
    const child = fixture.supportFixtureId === selected.id;
    const relation: FixtureOverlapRelation = parent && child ? 'registered-cycle'
      : parent ? 'registered-support' : child ? 'registered-child' : 'plan-overlap';
    return [{ fixture, relation }];
  });
}
