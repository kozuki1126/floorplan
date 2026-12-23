import { describe, expect, it } from 'vitest';
import type { FloorplanDocument } from '../types';
import {
  auditRound12GoldenBuilding,
  createRound12GoldenInitialLayoutSource,
  ROUND12_GOLDEN_LAYOUT_POLICY,
  round12GoldenLayoutGeometrySignature,
} from './initialLayout';
import { analyzeRoomConnectivity } from './roomConnectivity';
import { makeDocument } from './storage';
import { validateDesignScope } from './validate';

function goldenDocument(): FloorplanDocument {
  const source = createRound12GoldenInitialLayoutSource();
  return makeDocument(source.project, source.zones, source.fixtures, source.obstacles, {
    levels: source.levels,
    verticalConnections: source.verticalConnections,
    walls: source.walls,
    openings: source.openings,
  });
}

describe('Round 12 multilevel golden building fixture', () => {
  it('is deterministic after fixture generation and passes the independent whole-building gate', () => {
    const firstSource = createRound12GoldenInitialLayoutSource();
    const secondSource = createRound12GoldenInitialLayoutSource();
    const document = goldenDocument();
    const audit = auditRound12GoldenBuilding(document);

    expect(round12GoldenLayoutGeometrySignature(firstSource))
      .toBe(round12GoldenLayoutGeometrySignature(secondSource));
    expect(document.fixtures.map((fixture) => fixture.id).sort()).toEqual([
      'ground_sink',
      'ground_storage_shelf',
      'ground_stove',
      'ground_table',
      'upper_storage_shelf',
      'upper_table',
    ]);
    expect(audit.score).toBeGreaterThanOrEqual(ROUND12_GOLDEN_LAYOUT_POLICY.minimumBuildingScore);
    expect(audit).toMatchObject({
      passed: true,
      score: 100,
      errorRuleIds: [],
      warningRuleIds: [],
      routeStatus: 'complete',
      verticalRouteStatus: 'complete',
      accessibleVerticalRouteStatus: 'complete',
      entranceSightlineDiagnosticCount: 0,
      unreachableCriticalZoneIds: [],
    });
    expect(audit.entranceSightlinePositiveEvidenceCount).toBeGreaterThan(0);
    expect(audit.checks).toEqual(expect.objectContaining({
      wholeBuildingRoute: true,
      verticalEgress: true,
      accessibleVerticalRoute: true,
      entranceSightline: true,
      criticalRoomsReachable: true,
      stairAndElevator: true,
    }));
  });

  it('proves the building assertion is not replaced by a green active-floor score', () => {
    const disconnected = { ...goldenDocument(), verticalConnections: [] };
    const groundScore = validateDesignScope(disconnected, 'level_ground').result.score;
    const buildingAudit = auditRound12GoldenBuilding(disconnected);

    expect(groundScore).toBe(100);
    expect(buildingAudit.passed).toBe(false);
    expect(buildingAudit.score).toBeLessThan(groundScore);
    expect(buildingAudit.errorRuleIds).toEqual(expect.arrayContaining([
      'egress.vertical.disconnected-level',
      'egress.vertical.missing',
    ]));
    expect(buildingAudit.checks.wholeBuildingRoute).toBe(false);
    expect(buildingAudit.checks.accessibleVerticalRoute).toBe(false);
  });

  it('fails the golden gate when an EV is moved into the principal entrance sightline', () => {
    const document = goldenDocument();
    const obstructed = {
      ...document,
      verticalConnections: document.verticalConnections.map((connection) => (
        connection.kind === 'elevator'
          ? { ...connection, from: { x: 6, y: 12.2 }, to: { x: 6, y: 12.2 } }
          : connection
      )),
    };
    const audit = auditRound12GoldenBuilding(obstructed);

    expect(audit.passed).toBe(false);
    expect(audit.entranceSightlineDiagnosticCount).toBeGreaterThan(0);
    expect(audit.warningRuleIds).toContain('entrance.sightline.service-core');
    expect(audit.checks.entranceSightline).toBe(false);
  });

  it('fails the gate when the kitchen door chain is removed', () => {
    const document = goldenDocument();
    const kitchen = document.zones.find((zone) => zone.id === 'ground_kitchen')!;
    const connectivity = analyzeRoomConnectivity(document.zones, document.walls, document.openings);
    const kitchenOpeningIds = connectivity.rooms.find((room) => room.zoneId === kitchen.id)?.openingIds ?? [];
    const sealed = {
      ...document,
      openings: document.openings.filter((opening) => !kitchenOpeningIds.includes(opening.id)),
    };
    const audit = auditRound12GoldenBuilding(sealed);

    expect(kitchenOpeningIds.length).toBeGreaterThan(0);
    expect(audit.passed).toBe(false);
    expect(audit.errorRuleIds).toContain('geometry.room.passable-opening');
    expect(audit.unreachableCriticalZoneIds).toContain(kitchen.id);
    expect(audit.checks.criticalRoomsReachable).toBe(false);
  });
});
