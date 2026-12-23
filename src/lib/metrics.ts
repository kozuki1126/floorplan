import { FIXTURE_KINDS, fixtureKindLabel } from '../data/fixtures';
import type { Fixture, StoreProject, Zone, ZoneKind } from '../types';
import { shellArea, zoneArea } from './geometry';
import { customerSeatCapacity, customerSeatFixtures } from './seating';

const CUSTOMER_KINDS: ZoneKind[] = ['sales', 'display', 'dining', 'produce', 'deli', 'dairy', 'frozen', 'queue', 'entrance', 'checkout', 'service', 'fitting'];
const BACKYARD_KINDS: ZoneKind[] = ['storage', 'staff', 'office', 'receiving', 'restroom', 'kitchen'];

export interface AreaBreakdown {
  total: number;
  customer: number;
  backyard: number;
  circulation: number;
  customerRatio: number;
  backyardRatio: number;
  circulationRatio: number;
}

export interface CostLine {
  kind: string;
  label: string;
  count: number;
  unitPrice: number;
  subtotal: number;
}

export interface Metrics {
  area: AreaBreakdown;
  seats: number;
  /** Individually authored floor chairs in a customer dining zone, not inferred table capacity. */
  explicitChairSeats: number;
  seatArea: number;
  registers: number;
  registerLoad: number | null;
  fixtureCost: number;
  costLines: CostLine[];
  budgetYen: number;
  budgetUsedRatio: number | null;
  salesFloorArea: number;
}

export function computeMetrics(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  levelCount = 1,
  scopeKind: 'active-level' | 'building' = 'building',
  activeLevelId?: string,
): Metrics {
  const safeLevelCount = Math.max(1, levelCount);
  const total = scopeKind === 'active-level'
    ? shellArea(project, activeLevelId)
    : project.footprint
      ? project.footprint.levelOverrides.reduce(
          (sum, override) => sum + shellArea(project, override.levelId),
          shellArea(project) * Math.max(0, safeLevelCount - project.footprint.levelOverrides.length),
        )
      : shellArea(project) * safeLevelCount;
  const areaOf = (kinds: ZoneKind[]) =>
    zones.filter((zone) => kinds.includes(zone.kind)).reduce((sum, zone) => sum + zoneArea(zone), 0);
  const customer = areaOf(CUSTOMER_KINDS);
  const backyard = areaOf(BACKYARD_KINDS);
  const zoned = zones.reduce((sum, zone) => sum + zoneArea(zone), 0);
  const circulation = Math.max(0, total - zoned);

  const seatingFixtures = customerSeatFixtures(zones, fixtures);
  const seats = customerSeatCapacity(zones, fixtures);
  const explicitChairSeats = seatingFixtures.filter(fixture => fixture.kind === 'chair').length;
  const seatArea = seatingFixtures
    .reduce((sum, fixture) => sum + fixture.width * fixture.depth, 0);
  const registers = fixtures.filter((fixture) => fixture.kind === 'register').length;
  const registerLoad = scopeKind === 'building' && registers > 0 ? Math.round(project.expectedCustomers / registers) : null;

  const counts = fixtures.reduce<Record<string, number>>((acc, fixture) => {
    acc[fixture.kind] = (acc[fixture.kind] ?? 0) + 1;
    return acc;
  }, {});
  const costLines: CostLine[] = Object.entries(counts)
    .map(([kind, count]) => {
      const meta = FIXTURE_KINDS[kind as Fixture['kind']];
      return { kind, label: fixtureKindLabel(kind as Fixture['kind']), count, unitPrice: meta.unitPriceYen, subtotal: meta.unitPriceYen * count };
    })
    .sort((a, b) => b.subtotal - a.subtotal);
  const fixtureCost = costLines.reduce((sum, line) => sum + line.subtotal, 0);

  return {
    area: {
      total,
      customer,
      backyard,
      circulation,
      customerRatio: total > 0 ? customer / total : 0,
      backyardRatio: total > 0 ? backyard / total : 0,
      circulationRatio: total > 0 ? circulation / total : 0,
    },
    seats,
    explicitChairSeats,
    seatArea,
    registers,
    registerLoad,
    fixtureCost,
    costLines,
    budgetYen: project.budgetYen,
    budgetUsedRatio: project.budgetYen > 0 ? fixtureCost / project.budgetYen : null,
    salesFloorArea: areaOf(['sales', 'display', 'produce', 'deli', 'dairy', 'frozen']),
  };
}
