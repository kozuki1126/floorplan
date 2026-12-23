import { FIXTURE_KINDS } from '../data/fixtures';
import type { Fixture, Zone } from '../types';
import { fixturePlacementMode } from './fixturePlacement';
import { fixturePolygon, polygonInsidePolygon, zonePolygon } from './geometry';

/** Actual footprint, not only the catalog kind, determines usable seat capacity. */
export function fixtureSeatCapacity(fixture: Fixture): number {
  const meta = FIXTURE_KINDS[fixture.kind];
  if (meta.seats <= 0) return 0;
  if (fixturePlacementMode(fixture) !== 'floor') return 0;
  const height = fixture.height ?? meta.height;
  if (![fixture.width, fixture.depth, height].every((value) => Number.isFinite(value) && value > 0)) return 0;
  if (fixture.width < meta.width * 0.5 || fixture.depth < meta.depth * 0.5 || height < meta.height * 0.6) return 0;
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

export function customerSeatCapacity(zones: Zone[], fixtures: Fixture[]): number {
  return customerSeatFixtures(zones, fixtures)
    .reduce((sum, fixture) => sum + fixtureSeatCapacity(fixture), 0);
}
