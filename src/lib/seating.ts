import { FIXTURE_KINDS, isTableOnlyFixture } from '../data/fixtures';
import type { Fixture, Zone } from '../types';
import { fixturePlacementMode, isBkw62kOpenReference, isGk2509s3Reference, isJtsb116lhReference, isYh650Reference, isKzDoubleReference } from './fixturePlacement';
import { fixturePolygon, polygonDistance, polygonInsidePolygon, zonePolygon } from './geometry';

/** Actual footprint, not only the catalog kind, determines usable seat capacity. */
export function fixtureSeatCapacity(fixture: Fixture): number {
  const meta = FIXTURE_KINDS[fixture.kind];
  if (isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture)||isKzDoubleReference(fixture)||meta.seats <= 0 || isTableOnlyFixture(fixture)) return 0;
  if (fixturePlacementMode(fixture) !== 'floor') return 0;
  const height = fixture.height ?? meta.height;
  if (![fixture.width, fixture.depth, height].every((value) => Number.isFinite(value) && value > 0)) return 0;
  if (fixture.width < meta.width * 0.5 || fixture.depth < meta.depth * 0.5 || height < meta.height * 0.6) return 0;
  if (fixture.kind === 'chair') return 1;
  const nominalArea = meta.width * meta.depth;
  const actualArea = fixture.width * fixture.depth;
  if (nominalArea <= 0 || actualArea <= 0) return 0;
  return Math.max(0, Math.min(meta.seats, Math.floor(meta.seats * actualArea / nominalArea + 1e-9)));
}

/** Customer seat fixtures count only when fully installed inside a dining zone. */
export function customerSeatFixtures(zones: Zone[], fixtures: Fixture[]): Fixture[] {
  const diningByLevel = new Map<string, Zone[]>();
  zones.forEach((zone) => {
    if (zone.kind !== 'dining') return;
    const levelZones = diningByLevel.get(zone.levelId) ?? [];
    levelZones.push(zone);
    diningByLevel.set(zone.levelId, levelZones);
  });
  return fixtures.filter((fixture) => (
    fixture.phase !== 'demolish'
    && fixtureSeatCapacity(fixture) > 0
    && (diningByLevel.get(fixture.levelId) ?? []).some((zone) => (
      polygonInsidePolygon(fixturePolygon(fixture), zonePolygon(zone), 0.002)
    ))
  ));
}

/** A physical chair adjacent to a nominal table replaces one implicit planning seat,
 * not an extra supplied seat. Distance is an association heuristic, not clearance compliance. */
export function customerSeatCapacity(zones: Zone[], fixtures: Fixture[]): number {
  const seats = customerSeatFixtures(zones, fixtures);
  const capacity = seats.reduce((sum, fixture) => sum + fixtureSeatCapacity(fixture), 0);
  const chairs = seats.filter(fixture => fixture.kind === 'chair');
  if (!chairs.length) return capacity;
  const dining = zones.filter(zone => zone.kind === 'dining');
  const memberships = (fixture: Fixture) => dining.filter(zone =>
    zone.levelId === fixture.levelId && polygonInsidePolygon(fixturePolygon(fixture), zonePolygon(zone), .002));
  const tables = fixtures.filter(fixture => fixture.phase !== 'demolish'
    && fixturePlacementMode(fixture) === 'floor'
    && [fixture.width, fixture.depth, fixture.height ?? FIXTURE_KINDS[fixture.kind].height].every(value => Number.isFinite(value) && value > 0)
    && !isBkw62kOpenReference(fixture) && !isGk2509s3Reference(fixture) && !isJtsb116lhReference(fixture) && !isYh650Reference(fixture) && !isKzDoubleReference(fixture)
    && ['table2', 'table4', 'counter'].includes(fixture.kind)
    && (isTableOnlyFixture(fixture) || fixtureSeatCapacity(fixture) > 0))
    .map(fixture => ({ fixture, zones: memberships(fixture), polygon: fixturePolygon(fixture) }));
  const replacements = new Map<string, number>();
  for (const chair of chairs) {
    const chairZones = memberships(chair);
    const polygon = fixturePolygon(chair);
    const nearest = tables.filter(table => table.zones.some(zone => chairZones.includes(zone)))
      .map(table => ({ table, gap: polygonDistance(polygon, table.polygon) }))
      .filter(candidate => candidate.gap <= .45 + 1e-9)
      .sort((a,b) => a.gap-b.gap || Number(isTableOnlyFixture(b.table.fixture))-Number(isTableOnlyFixture(a.table.fixture))
        || a.table.fixture.id.localeCompare(b.table.fixture.id))[0]?.table.fixture;
    if (!nearest || isTableOnlyFixture(nearest)) continue;
    replacements.set(nearest.id, Math.min(fixtureSeatCapacity(nearest), (replacements.get(nearest.id) ?? 0) + 1));
  }
  return capacity - [...replacements.values()].reduce((sum, count) => sum + count, 0);
}
