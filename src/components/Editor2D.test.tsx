import {SAR350TVC_SHAPE} from '../lib/fixturePlacement';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_VIEW_SETTINGS } from '../data/architecture';
import { createFixture } from '../data/fixtures';
import { createObstacle } from '../data/obstacles';
import { createDefaultProject, generateZones } from '../data/templates';
import { fixtureBounds, fixturePolygon, zonePolygon } from '../lib/geometry';
import { normalizeFootprintModelV4 } from '../lib/projectFootprintV4';
import { deriveVerticalConnectionDesign } from '../lib/verticalCirculationDesign';
import { resolveVerticalPlanGeometryMm } from '../lib/verticalPlanGeometry2D';
import type { Ceiling, EntitySelection, Fixture, Level, Obstacle, Opening, Point, Selection, StoreProject, ValidationFocus, VerticalConnection, ViewSettings, Wall, Zone } from '../types';
import {
  canShowShellEdgeInsertHandle,
  canShowShellPolygonHandles,
  canShowZonePolygonHandles,
  canShowZoneResizeHandles,
  Editor2D,
  orderedPlanFixtures,
  footprintDraftAnnotationPosition2D,
  footprintDraftAnnotationPositions2D,
  footprintDraftEdgeAnnotations2D,
  footprintDraftEstimatedLabelWidthPx2D,
  footprintNumericVertex2D,
  handleFootprintNumericInputKey2D,
  footprintSetBounds2D,
  footprintSetCompoundPath2D,
  fitRenderedExtents2D,
  focusFixtureBounds2D,
  resolveSelectedFixtureLabelAnchor2D,
  formatFixtureDimensionMm,
  formatSelectedFixtureDimensions,
  formatOverlapFixtureDimensions,
  overlapFixtureModelLabel,
  overlapFixtureAriaLabel,
  viewportTransform2D,
  renderedFitCommitGate2D,
  fixtureRotationGuideRadius,
  formatFootprintDraftCoordinate2D,
  formatFootprintDraftLength2D,
  layoutExteriorPlanAnnotations2D,
  layoutVerticalConnectionTags2D,
  resolvePlanAnnotationLod2D,
  resolveVerticalPlanLod2D,
  stageFootprintDraftUnmount2D,
  verticalPlanGeometryLabelBlockers2D,
  visibleStairTreadIndexes2D,
  zoneResizeStatusHint,
} from './Editor2D';

const project = createDefaultProject('retail');
const zones = generateZones(project);
const fixture = createFixture('shelf', 4, 4);
const obstacle = createObstacle('column', 6, 5);

interface RenderOptions {
  project?: StoreProject;
  activeLevelId?: string;
  initialScale?: number;
  zones?: Zone[];
  fixtures?: Fixture[];
  obstacles?: Obstacle[];
  walls?: Wall[];
  openings?: Opening[];
  ceilings?: Ceiling[];
  viewSettings?: ViewSettings;
  levels?: Level[];
  verticalConnections?: VerticalConnection[];
  selection?: Selection;
  selections?: EntitySelection[];
  validationFocus?: ValidationFocus | null;
}

function renderEditor(readOnly: boolean, options: RenderOptions = {}) {
  const noop = vi.fn();
  const renderedZones = options.zones ?? zones;
  const renderedFixtures = options.fixtures ?? [fixture];
  const renderedProject = options.project ?? project;
  const renderedSelection = options.selection === undefined ? { type: 'zone' as const, id: renderedZones[0].id } : options.selection;
  const renderedSelections = options.selections ?? (renderedSelection ? [renderedSelection] : []);
  return renderToStaticMarkup(
    <Editor2D
      readOnly={readOnly}
      interactionMode={readOnly ? 'viewing' : 'editing'}
      initialScale={options.initialScale}
      activeLevelId={options.activeLevelId ?? 'level_ground'}
      levelIds={options.levels?.map((level) => level.id) ?? ['level_ground', 'level_upper']}
      levels={options.levels}
      verticalConnections={options.verticalConnections}
      project={renderedProject}
      zones={renderedZones}
      fixtures={renderedFixtures}
      obstacles={options.obstacles ?? [obstacle]}
      walls={options.walls ?? []}
      openings={options.openings ?? []}
      ceilings={options.ceilings ?? []}
      assets={[]}
      underlays={[]}
      viewSettings={options.viewSettings ?? DEFAULT_VIEW_SETTINGS}
      selection={renderedSelection}
      selections={renderedSelections}
      validationFocus={options.validationFocus}
      snapEnabled
      snapStep={0.1}
      showGrid
      onToggleSnap={noop}
      onToggleGrid={noop}
      onSelect={noop}
      onSelectMany={noop}
      onBeginGesture={noop}
      onEndGesture={noop}
      onUpdateProject={noop}
      onCommitFootprint={noop}
      onUpdateZone={noop}
      onUpdateFixture={noop}
      onUpdateObstacle={noop}
    />,
  );
}

function verticalLodTestModel(): { levels: Level[]; verticalConnections: VerticalConnection[] } {
  const levels: Level[] = [
    { id: 'level_ground', name: '1階', elevation: 0, height: 3.2, locked: false },
    { id: 'level_upper', name: '2階', elevation: 3.2, height: 3.2, locked: false },
  ];
  return {
    levels,
    verticalConnections: [
      {
        id: 'stair-lod', name: 'LOD主階段', kind: 'stair', fromLevelId: 'level_ground', toLevelId: 'level_upper',
        from: { x: 3, y: 3 }, to: { x: 3, y: 3 }, width: 2.5, depth: 3.72,
        stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17, riserCount: 19, landingDepth: 1.2, guardHeight: 1.1 },
        direction: 'both', accessible: false, locked: false,
      },
      {
        id: 'ev-lod', name: 'LODEV', kind: 'elevator', fromLevelId: 'level_ground', toLevelId: 'level_upper',
        from: { x: 7, y: 3 }, to: { x: 7, y: 3 }, width: 2, depth: 2,
        elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.35, doorClearWidth: 0.9, frontClearDepth: 1.5 },
        direction: 'both', accessible: true, locked: false,
      },
    ],
  };
}

describe('Editor2D vertical circulation', () => {
  it('uses a bounded mobile annotation LOD while retaining complete source values', () => {
    expect(resolvePlanAnnotationLod2D(15)).toMatchObject({
      name: 'overview', compactExterior: true, compactVerticalTags: true,
      zoneMaxFontPx: 12, zoneLabelAreaRatio: 0.18, showZoneSublabels: false,
    });
    expect(resolvePlanAnnotationLod2D(40)).toMatchObject({
      name: 'standard', compactExterior: false, compactVerticalTags: false,
      zoneMaxFontPx: 22, zoneLabelAreaRatio: 1, showZoneSublabels: true,
    });

    const fullFacade = 'FACADE · 6 BAY · GL 70%';
    const fullStreet = ['▼ 道路・入口側', '間口 12.0m × 奥行 10.0m'];
    const overview = layoutExteriorPlanAnnotations2D({ x: 0, y: 0, width: 12, depth: 10 }, {
      facade: {
        start: { x: 0, y: 10 }, end: { x: 12, y: 10 }, outwardNormal: { x: 0, y: 1 },
        awningProjection: 0, label: fullFacade,
      },
      streetLines: fullStreet,
    }, 15);

    expect(overview.facade?.sourceLines).toEqual([fullFacade]);
    expect(overview.facade?.lines).toEqual(['FACADE · 6B · GL70%']);
    expect(overview.street.sourceLines).toEqual(fullStreet);
    expect(overview.street.lines).toEqual(['▼ 道路側', '12.0×10.0m']);
  });

  it('keeps compact ST/EV tags inside horizontal plan rails at mobile fit scale', () => {
    const planBounds = { x: 0, y: 0, width: 12, depth: 10 };
    const placements = layoutVerticalConnectionTags2D([
      { id: 'stair-mobile', anchor: { x: 2, y: 5 }, geometryBounds: { x: 1, y: 4, width: 2, depth: 2 }, label: 'ST UP · 2階', detail: 'W2500×D3720' },
      { id: 'ev-mobile', anchor: { x: 10, y: 5 }, geometryBounds: { x: 9, y: 4, width: 2, depth: 2 }, label: 'EV UP · 2階', detail: 'W2000×D2000' },
    ], planBounds, [], 15, { compact: true, preferHorizontalRails: true });

    expect(placements.size).toBe(2);
    placements.forEach((placement) => {
      expect(['top', 'bottom']).toContain(placement.side);
      expect(placement.bounds.x).toBeGreaterThanOrEqual(planBounds.x);
      expect(placement.bounds.x + placement.bounds.width).toBeLessThanOrEqual(planBounds.x + planBounds.width);
    });
  });

  it('caps overview zone-label occupancy and preserves every suppressed label in metadata', () => {
    const denseZones = Array.from({ length: 34 }, (_, index): Zone => ({
      ...zones[index % zones.length],
      id: `mobile-zone-${String(index).padStart(2, '0')}`,
      name: `検証区画${String(index + 1).padStart(2, '0')}`,
      x: (index % 3) * 3.8,
      y: (index % 2) * 3.2,
      width: 4,
      depth: 3,
      required: index < 8,
    }));
    const markup = renderEditor(false, {
      initialScale: 15,
      zones: denseZones,
      fixtures: [], obstacles: [],
      selection: { type: 'zone', id: denseZones[33].id },
      selections: [{ type: 'zone', id: denseZones[33].id }],
    });
    const ratio = Number(markup.match(/data-zone-label-area-ratio="([^"]+)"/)?.[1]);
    const visible = Number(markup.match(/data-visible-zone-label-count="([^"]+)"/)?.[1]);
    const suppressed = Number(markup.match(/data-suppressed-zone-label-count="([^"]+)"/)?.[1]);

    expect(markup).toContain('data-role="zone-annotations" data-annotation-lod="overview"');
    expect(ratio).toBeLessThanOrEqual(0.18);
    expect(visible).toBeGreaterThan(0);
    expect(visible).toBeLessThan(34);
    expect(suppressed).toBe(34 - visible);
    expect(markup).toContain('data-role="zone-annotation-index"');
    denseZones.forEach((zone) => expect(markup).toContain(zone.name));
    expect(markup).toContain(`data-zone-label="${denseZones[33].id}"`);
    expect(markup).toContain('>入口</text>');
    [...markup.matchAll(/data-screen-font-px="([^"]+)"/g)]
      .filter((match) => Number(match[1]) <= 12)
      .forEach((match) => expect(Number(match[1])).toBeGreaterThanOrEqual(11));
  });

  it.each([15, 20.833])('keeps a 2.0 by 1.6 metre entrance visibly labelled at %spx/m', (scale) => {
    const entrance: Zone = {
      ...zones.find((zone) => zone.kind === 'entrance')!,
      id: 'ground-entrance-mobile',
      name: 'メインエントランス',
      kind: 'entrance',
      x: 4,
      y: 10,
      width: 2,
      depth: 1.6,
    };
    const markup = renderEditor(false, {
      initialScale: scale,
      zones: [entrance], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(markup).toContain('data-zone-label="ground-entrance-mobile"');
    expect(markup).toContain('data-source-label="メインエントランス"');
    expect(markup).toContain('>入口</text>');
    expect(markup).toContain('&quot;visible&quot;:true');
  });

  it('keeps facade, road and stair notes on collision-free exterior rails', () => {
    const scale = 40;
    const planBounds = { x: 0, y: 0, width: 12, depth: 10 };
    const exterior = layoutExteriorPlanAnnotations2D(planBounds, {
      facade: {
        start: { x: 0, y: 10 },
        end: { x: 12, y: 10 },
        outwardNormal: { x: 0, y: 1 },
        awningProjection: 0,
        label: 'FACADE · 6 BAY · GL 70%',
      },
      streetLines: ['▼ 道路・入口側', '間口 12.0m × 奥行 10.0m'],
    }, scale);
    const stair = layoutVerticalConnectionTags2D([{
      id: 'stair-frontage',
      anchor: { x: 6, y: 9 },
      geometryBounds: { x: 5, y: 8.4, width: 2, depth: 1.4 },
      label: 'ST UP · 2階',
      detail: 'W2500×D3720',
    }], planBounds, exterior.blockers, scale).get('stair-frontage');

    expect(exterior.facade).toBeDefined();
    expect(rectClearancePx(exterior.facade!.bounds, exterior.street.bounds, scale)).toBeGreaterThanOrEqual(8 - 1e-6);
    expect(stair).toBeDefined();
    exterior.blockers.forEach((blocker) => expect(rectClearancePx(stair!.bounds, blocker, scale)).toBeGreaterThanOrEqual(8 - 1e-6));
    if (stair!.side === 'top' || stair!.side === 'bottom') {
      expect(stair!.center.x).toBeGreaterThanOrEqual(planBounds.x);
      expect(stair!.center.x).toBeLessThanOrEqual(planBounds.x + planBounds.width);
    } else {
      expect(stair!.center.y).toBeGreaterThanOrEqual(planBounds.y);
      expect(stair!.center.y).toBeLessThanOrEqual(planBounds.y + planBounds.depth);
    }
  });

  it('tries the next exterior side instead of escaping beyond a narrow plan rail', () => {
    const planBounds = { x: 0, y: 0, width: 4, depth: 6 };
    const placement = layoutVerticalConnectionTags2D([{
      id: 'stair-narrow',
      anchor: { x: 2, y: 5 },
      geometryBounds: { x: 1.5, y: 4.5, width: 1, depth: 1 },
      label: 'ST UP · 2階',
      detail: 'W1200×D2800',
    }], planBounds, [{ x: -5, y: 5, width: 14, depth: 1.2 }], 40).get('stair-narrow');

    expect(placement).toBeDefined();
    expect(placement!.side).toBe('right');
    expect(placement!.center.y).toBeGreaterThanOrEqual(planBounds.y);
    expect(placement!.center.y).toBeLessThanOrEqual(planBounds.y + planBounds.depth);
    expect(placement!.stackIndex).toBeLessThan(64);
  });

  it('renders authored stair treads and EV shaft, car, door and lobby clearance on the active level', () => {
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3.2, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.2, height: 3.2, locked: false },
    ];
    const verticalConnections: VerticalConnection[] = [
      {
        id: 'stair-a', name: '主階段', kind: 'stair', fromLevelId: 'level_ground', toLevelId: 'level_upper',
        from: { x: 3, y: 3 }, to: { x: 3, y: 3 }, width: 2.5, depth: 3.72,
        stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17, riserCount: 19, landingDepth: 1.2, guardHeight: 1.1 },
        direction: 'both', accessible: false, locked: false,
      },
      {
        id: 'ev-a', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: 'level_ground', toLevelId: 'level_upper',
        from: { x: 7, y: 3 }, to: { x: 7, y: 3 }, width: 2, depth: 2,
        elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.35, doorClearWidth: 0.9, frontClearDepth: 1.5 },
        direction: 'both', accessible: true, locked: false,
      },
    ];
    const markup = renderEditor(false, { initialScale: 72, levels, verticalConnections, zones: [], fixtures: [], obstacles: [], selection: null, selections: [] });
    expect(markup).toContain('data-role="vertical-circulation-plan"');
    expect(markup).toContain('data-vertical-connection="stair-a" data-vertical-kind="stair"');
    expect(markup).toContain('data-vertical-connection="ev-a" data-vertical-kind="elevator"');
    expect(markup).toContain('EV UP · 2階');
    expect(markup).toContain('ST UP · 2階');
    expect(markup).toContain('data-role="stair-intermediate-landing"');
    expect(markup).toContain('data-role="stair-flight" data-flight-index="0" data-flight-lane="0" data-flight-direction="forward" data-tread-count="9" data-tread-mm="280"');
    expect(markup).toContain('data-role="stair-flight" data-flight-index="1" data-flight-lane="1" data-flight-direction="return" data-tread-count="8" data-tread-mm="280"');
    expect((markup.match(/data-role="stair-tread"/g) ?? [])).toHaveLength(17);
    expect(markup).toContain('data-role="stair-direction-arrow" data-travel="up" data-fold="u-return"');
    expect(markup).toContain('data-role="vertical-tag-leader"');
    expect(markup).toContain('data-role="elevator-call-panel"');
    expect(markup).toContain('data-role="elevator-floor-indicator"');
    expect(markup).toContain('data-role="facade-design-plan" data-fit-extent="true"');
    expect(markup).toContain('data-role="facade-design-label"');
    expect(markup).toContain('data-role="street-annotation" data-fit-extent="true"');
    expect(markup).toContain('▼ 道路・入口側');
    expect(markup).toContain(`間口 ${project.frontage.toFixed(1)}m × 奥行 ${project.depth.toFixed(1)}m`);
    expect(markup).toContain(':landing-device:level_ground:call-panel" data-floor-label="1階" data-mounting-height-mm="1050" data-screen-width-px="4.5"');
    expect(markup).toContain(':landing-device:level_ground:floor-indicator" data-floor-label="1階"');

    const tags = [...markup.matchAll(/data-vertical-tag="([^"]+)"[^>]*data-tag-x="([^"]+)" data-tag-y="([^"]+)" data-tag-width="([^"]+)" data-tag-depth="([^"]+)"/g)]
      .map((match) => ({ id: match[1], x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    expect(tags.map((tag) => tag.id).sort()).toEqual(['ev-a', 'stair-a']);
    expect(rectOverlapArea(tags[0], tags[1])).toBe(0);
    expect(rectClearancePx(tags[0], tags[1], 72)).toBeGreaterThanOrEqual(8 - 1e-6);

    const projected = verticalConnections.flatMap((connection) => {
      const geometry = resolveVerticalPlanGeometryMm(
        connection,
        deriveVerticalConnectionDesign(connection, levels),
        'level_ground',
        levels,
      );
      return geometry ? [geometry] : [];
    });
    expect(verticalPlanGeometryLabelBlockers2D([...projected].reverse()))
      .toEqual(verticalPlanGeometryLabelBlockers2D(projected));
  });

  it('uses the same base/top facade role contract and suppresses ground-floor canopy graphics upstairs', () => {
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3.2, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.2, height: 3.2, locked: false },
    ];
    const ground = renderEditor(false, {
      activeLevelId: 'level_ground', levels, zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const upper = renderEditor(false, {
      activeLevelId: 'level_upper', levels, zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(ground).toContain('data-facade-storey-role="base"');
    expect(ground).toContain('data-role="facade-awning-footprint"');
    expect(upper).toContain('data-facade-storey-role="top"');
    expect(upper).toContain('data-facade-canopy-count="0"');
    expect(upper).not.toContain('data-role="facade-awning-footprint"');
    expect(upper).not.toContain('data-role="facade-entrance-canopy-footprint"');
  });

  it('fails closed instead of rendering a low-rise one-flight proposal as construction geometry', () => {
    const levels: Level[] = [
      { id: 'one-low', name: 'Low', elevation: 0, height: 2.4, locked: false },
      { id: 'one-high', name: 'High', elevation: 0.5, height: 3, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'stair-one-flight', name: 'One flight', kind: 'stair', fromLevelId: 'one-low', toLevelId: 'one-high',
      from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2, depth: 2,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.168,
        riserCount: 3, landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const markup = renderEditor(false, {
      activeLevelId: 'one-low', levels, verticalConnections: [connection],
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(markup).toContain('data-role="vertical-circulation-diagnostic"');
    expect(markup).toContain('data-vertical-connection="stair-one-flight" data-vertical-kind="stair"');
    expect(markup).toContain('階段 計画無効');
    expect(markup).not.toContain('data-role="stair-envelope"');
    expect(markup).not.toContain('data-role="stair-flight"');
    expect(markup).not.toContain('data-role="stair-direction-arrow"');
  });

  it('renders an express EV pass-through floor as shaft-only and fatal connectors as diagnostics only', () => {
    const levels: Level[] = [
      { id: 'express-low', name: '1F', elevation: 0, height: 3, locked: false },
      { id: 'express-pass', name: '2F通過', elevation: 3, height: 3, locked: false },
      { id: 'express-high', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const express: VerticalConnection = {
      id: 'express-editor', name: '直通EV', kind: 'elevator', fromLevelId: 'express-low', toLevelId: 'express-high',
      from: { x: 6, y: 4 }, to: { x: 6, y: 4 }, width: 2, depth: 2,
      servedLevelIds: ['express-low', 'express-high'],
      elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4, doorClearWidth: 0.9, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const passThrough = renderEditor(false, {
      activeLevelId: 'express-pass', levels, verticalConnections: [express],
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    expect(passThrough).toContain('data-elevator-stop-kind="pass-through"');
    expect(passThrough).toContain('data-role="elevator-pass-through-shaft"');
    expect(passThrough.match(/data-role="elevator-pass-through-opening"/g)).toHaveLength(2);
    expect(passThrough).toContain('EV SHAFT · 通過階');
    expect(passThrough).not.toContain('data-role="elevator-car"');
    expect(passThrough).not.toContain('data-role="elevator-door-clear-opening"');
    expect(passThrough).not.toContain('data-role="elevator-call-panel"');

    const invalidStair: VerticalConnection = {
      id: 'invalid-editor-stair', name: '無効階段', kind: 'stair', fromLevelId: 'express-low', toLevelId: 'express-high',
      from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18, riserCount: 34, landingDepth: 0.5, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const invalid = renderEditor(false, {
      activeLevelId: 'express-low', levels, verticalConnections: [invalidStair],
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    expect(invalid).toContain('data-role="vertical-circulation-diagnostic"');
    expect(invalid).toContain('data-vertical-connection="invalid-editor-stair" data-vertical-kind="stair"');
    expect(invalid).toContain('階段 計画無効');
    expect(invalid).not.toContain('data-role="stair-envelope"');
    expect(invalid).not.toContain('data-role="stair-flight"');
    expect(invalid).not.toContain('data-vertical-tag="invalid-editor-stair"');
  });

  it.each([
    { scale: 36, lod: 'overview', stride: 3, fontPx: 11, strokePx: 2, renderedTreads: 8 },
    { scale: 50, lod: 'standard', stride: 2, fontPx: 12, strokePx: 2.25, renderedTreads: 10 },
    { scale: 72, lod: 'detail', stride: 1, fontPx: 13, strokePx: 2.5, renderedTreads: 17 },
  ])('keeps stair/EV direction hierarchy legible at $scale px/m', ({ scale, lod, stride, fontPx, strokePx, renderedTreads }) => {
    const { levels, verticalConnections } = verticalLodTestModel();
    const markup = renderEditor(false, {
      initialScale: scale, levels, verticalConnections,
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(resolveVerticalPlanLod2D(scale)).toMatchObject({ name: lod, treadStride: stride, directionFontPx: fontPx, majorStrokePx: strokePx });
    expect(markup).toContain(`data-vertical-lod="${lod}"`);
    expect(markup).toContain(`data-scale-px-per-m="${scale}"`);
    expect(markup).toContain(`data-direction-font-px="${fontPx}"`);
    expect(markup).toContain(`data-major-stroke-px="${strokePx}"`);
    expect(markup).toContain(`data-tread-stride="${stride}"`);
    expect(markup).toContain('data-min-clearance-px="8"');
    expect(markup.match(/data-role="stair-flight"/g)).toHaveLength(2);
    expect(markup).toContain('data-role="stair-intermediate-landing"');
    expect(markup).toContain(`data-role="stair-direction-arrow" data-travel="up" data-fold="u-return" data-screen-stroke-px="${strokePx}"`);
    expect(markup).toContain(`data-role="stair-direction-label" data-screen-font-px="${fontPx}" data-contrast-ratio="13.26"`);
    expect(markup).toContain(`data-role="elevator-direction-label" data-screen-font-px="${fontPx}" data-contrast-ratio="11.15"`);
    expect(markup).toContain('data-role="elevator-call-panel"');
    expect(markup).toContain('data-screen-width-px="4.5"');
    expect(markup).toContain('data-role="elevator-floor-indicator"');
    expect(markup).toContain('data-screen-width-px="7"');
    expect(visibleStairTreadIndexes2D(9, stride as 1 | 2 | 3).length + visibleStairTreadIndexes2D(8, stride as 1 | 2 | 3).length)
      .toBe(renderedTreads);
    expect((markup.match(/data-role="stair-tread"/g) ?? [])).toHaveLength(renderedTreads);
    [...markup.matchAll(/data-contrast-ratio="([^"]+)"/g)]
      .forEach((match) => expect(Number(match[1])).toBeGreaterThanOrEqual(4.5));
    expect(fontPx).toBeGreaterThanOrEqual(11);
    expect(strokePx).toBeGreaterThanOrEqual(2);
  });

  it('keeps stair/EV construction geometry visible when annotations are off', () => {
    const { levels, verticalConnections } = verticalLodTestModel();
    const markup = renderEditor(false, {
      initialScale: 36, levels, verticalConnections,
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
      viewSettings: {
        ...DEFAULT_VIEW_SETTINGS,
        layers: { ...DEFAULT_VIEW_SETTINGS.layers, annotations: false, walls: true },
      },
    });

    expect(markup).toContain('data-role="vertical-circulation-plan"');
    expect(markup.match(/data-role="vertical-circulation-structure"/g)).toHaveLength(2);
    expect(markup).toContain('data-role="stair-envelope"');
    expect(markup).toContain('data-role="stair-flight"');
    expect(markup).toContain('data-role="stair-intermediate-landing"');
    expect(markup).toContain('data-role="elevator-shaft-envelope"');
    expect(markup).toContain('data-role="elevator-car"');
    expect(markup.match(/data-role="vertical-circulation-operational-symbols"/g)).toHaveLength(2);
    expect(markup).toContain('data-essential-symbol-layer="walls"');
    expect(markup).toContain('data-role="stair-direction-arrow"');
    expect(markup).toContain('data-role="stair-direction-label"');
    expect(markup).toContain('data-role="elevator-call-panel"');
    expect(markup).toContain('data-role="elevator-floor-indicator"');
    expect(markup).toContain('data-role="elevator-direction-label"');
    expect(markup).not.toContain('data-role="vertical-circulation-annotations"');
    expect(markup).not.toContain('data-role="vertical-annotation-tag"');
    expect(markup).not.toContain('data-role="elevator-front-clearance"');
  });

  it('renders rotated stair and EV construction geometry on an inferred intermediate floor with resolver travel labels', () => {
    const levels: Level[] = [
      { id: 'level-ground', name: '1F', elevation: 0, height: 3.6, locked: false },
      { id: 'level-middle', name: '2F', elevation: 3.6, height: 3.4, locked: false },
      { id: 'level-top', name: '3F', elevation: 7, height: 3.2, locked: false },
    ];
    const stair: VerticalConnection = {
      id: 'stair-3f', name: 'Three-floor stair', kind: 'stair',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 3, y: 4 }, to: { x: 6, y: 4 }, width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18, riserCount: 40, landingDepth: 1.2, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const elevator: VerticalConnection = {
      id: 'ev-3f', name: 'Three-floor EV', kind: 'elevator',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 7, y: 4 }, to: { x: 7.02, y: 4 }, width: 2.2, depth: 2.4,
      elevatorSpecification: { shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4, carClearDepth: 1.3, doorClearWidth: 1, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const markup = renderEditor(false, {
      activeLevelId: 'level-middle', levels, verticalConnections: [stair, elevator],
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const sharedStairGeometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, levels), 'level-middle', levels);
    if (sharedStairGeometry?.kind !== 'stair') throw new Error('expected stair projection');
    const planPoints = (polygon: readonly { xMm: number; yMm: number }[]) => polygon.map((point) => `${point.xMm / 1_000},${point.yMm / 1_000}`).join(' ');

    expect(markup).toContain('data-vertical-connection="stair-3f" data-vertical-kind="stair"');
    expect(markup).toContain('data-served-level-id="level-middle" data-travel="both" data-rotation-mdeg="-90000"');
    expect(markup).toContain('data-role="stair-direction-arrowhead" data-travel="up"');
    expect(markup).toContain('data-role="stair-direction-arrowhead" data-travel="down"');
    expect(markup).toContain('ST UP/DN · 1F / 3F');
    expect(markup).toContain(`data-geometry-id="${sharedStairGeometry.intermediateLanding!.id}" points="${planPoints(sharedStairGeometry.intermediateLanding!.polygon)}"`);
    sharedStairGeometry.flights.forEach((flight) => expect(markup).toContain(`points="${planPoints(flight.footprint.polygon)}"`));
    expect(markup).toContain(`points="${sharedStairGeometry.direction.path.map((point) => `${point.xMm / 1_000},${point.yMm / 1_000}`).join(' ')}"`);
    expect(markup).toContain('data-vertical-connection="ev-3f" data-vertical-kind="elevator"');
    expect(markup).toContain('data-role="elevator-front-clearance"');
    expect(markup).toContain('EV UP/DN · 1F / 3F');

    const reverse = renderEditor(false, {
      activeLevelId: 'level-middle', levels,
      verticalConnections: [{ ...stair, id: 'stair-reverse', fromLevelId: 'level-top', toLevelId: 'level-ground', direction: 'from-to' }],
      zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    expect(reverse).toContain('data-vertical-connection="stair-reverse" data-vertical-kind="stair"');
    expect(reverse).toContain('data-served-level-id="level-middle" data-travel="down"');
    expect(reverse).toContain('ST DN · 1F');
    expect(reverse).not.toContain('data-role="stair-direction-arrowhead" data-travel="up"');
  });

  it('moves the seating label clear of the EV shaft, required footprint and lobby projection', () => {
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3.2, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.2, height: 3.2, locked: false },
    ];
    const dining: Zone = {
      ...zones[0], id: 'dining-ev', name: '客席', kind: 'dining', levelId: 'level_ground',
      x: 0, y: 0, width: project.frontage, depth: project.depth, polygon: undefined,
    };
    const elevator: VerticalConnection = {
      id: 'ev-label-blocker', name: '客席EV', kind: 'elevator',
      fromLevelId: 'level_ground', toLevelId: 'level_upper',
      from: { x: project.frontage / 2, y: project.depth / 2 },
      to: { x: project.frontage / 2, y: project.depth / 2 },
      width: 2, depth: 2,
      elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.35, doorClearWidth: 0.9, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const withoutElevator = renderEditor(false, {
      levels, zones: [dining], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const withElevator = renderEditor(false, {
      levels, verticalConnections: [elevator], zones: [dining], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const naturalLabel = annotationRects(withoutElevator, 'zone')[0];
    const protectedLabel = annotationRects(withElevator, 'zone')[0];
    const designResult = deriveVerticalConnectionDesign(elevator, levels);
    const geometry = resolveVerticalPlanGeometryMm(elevator, designResult, 'level_ground', levels);

    expect(geometry?.kind).toBe('elevator');
    expect(naturalLabel).toBeDefined();
    expect(protectedLabel).toBeDefined();
    const blockers = verticalPlanGeometryLabelBlockers2D(geometry ? [geometry] : []);
    expect(blockers.length).toBeGreaterThanOrEqual(2);
    expect(blockers.some((blocker) => rectOverlapArea(naturalLabel, blocker) > 0)).toBe(true);
    blockers.forEach((blocker) => expect(rectOverlapArea(protectedLabel, blocker)).toBe(0));
    expect({ x: protectedLabel.x, y: protectedLabel.y }).not.toEqual({ x: naturalLabel.x, y: naturalLabel.y });
    const evTag = [...withElevator.matchAll(/data-vertical-tag="([^"]+)"[^>]*data-tag-x="([^"]+)" data-tag-y="([^"]+)" data-tag-width="([^"]+)" data-tag-depth="([^"]+)"/g)]
      .map((match) => ({ id: match[1], x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }))[0];
    expect(rectClearancePx(protectedLabel, evTag, 40)).toBeGreaterThanOrEqual(8 - 1e-6);
  });

  it('keeps an 8px drafting gap from the seating label to the upper-right table chair symbol', () => {
    const scale = 50;
    const dining: Zone = {
      ...zones[0], id: 'dining-chair-clearance', name: '客席', kind: 'dining', levelId: 'level_ground',
      x: 1, y: 1, width: 6, depth: 5, polygon: undefined,
    };
    const table = createFixture(
      'table4',
      dining.x + dining.width * 0.65,
      dining.y + dining.depth * 0.35,
      dining.levelId,
    );
    table.id = 'upper-right-table';
    const withoutTable = renderEditor(false, {
      initialScale: scale, zones: [dining], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const withTable = renderEditor(false, {
      initialScale: scale, zones: [dining], fixtures: [table], obstacles: [], selection: null, selections: [],
    });
    const naturalLabel = annotationRects(withoutTable, 'zone')[0];
    const protectedLabel = annotationRects(withTable, 'zone')[0];
    const tableBounds = { x: table.x, y: table.y, width: table.width, depth: table.depth };

    expect(rectOverlapArea(naturalLabel, tableBounds)).toBeGreaterThan(0);
    expect(rectOverlapArea(protectedLabel, tableBounds)).toBe(0);
    expect(rectClearancePx(protectedLabel, tableBounds, scale)).toBeGreaterThanOrEqual(8 - 1e-6);
    expect(withTable).toContain('data-editor-entity="fixture" id="floorplan-editor-fixture-upper-right-table"');
  });

  it('uses rotated shared-projection bounds to protect a room label on an intermediate floor', () => {
    const levels: Level[] = [
      { id: 'level-ground', name: '1F', elevation: 0, height: 3.6, locked: false },
      { id: 'level-middle', name: '2F', elevation: 3.6, height: 3.4, locked: false },
      { id: 'level-top', name: '3F', elevation: 7, height: 3.2, locked: false },
    ];
    const dining: Zone = {
      ...zones[0], id: 'dining-intermediate', name: '客席', kind: 'dining', levelId: 'level-middle',
      x: 0, y: 0, width: project.frontage, depth: project.depth, polygon: undefined,
    };
    const stair: VerticalConnection = {
      id: 'stair-label-blocker', name: '三層主階段', kind: 'stair',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 4, y: project.depth / 2 }, to: { x: 7, y: project.depth / 2 },
      width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18, riserCount: 40, landingDepth: 1.2, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const withoutStair = renderEditor(false, {
      activeLevelId: 'level-middle', levels, zones: [dining], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const withStair = renderEditor(false, {
      activeLevelId: 'level-middle', levels, verticalConnections: [stair], zones: [dining], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    const naturalLabel = annotationRects(withoutStair, 'zone')[0];
    const protectedLabel = annotationRects(withStair, 'zone')[0];
    const designResult = deriveVerticalConnectionDesign(stair, levels);
    const geometry = resolveVerticalPlanGeometryMm(stair, designResult, 'level-middle', levels);

    expect(geometry?.kind).toBe('stair');
    expect(geometry?.envelope.rotationMilliDegrees).toBe(-90_000);
    expect(withStair).toContain('data-served-level-id="level-middle" data-travel="both" data-rotation-mdeg="-90000"');
    const blockers = verticalPlanGeometryLabelBlockers2D(geometry ? [geometry] : []);
    expect(blockers.some((blocker) => rectOverlapArea(naturalLabel, blocker) > 0)).toBe(true);
    blockers.forEach((blocker) => expect(rectOverlapArea(protectedLabel, blocker)).toBe(0));
    expect(protectedLabel.x).toBeGreaterThanOrEqual(dining.x);
    expect(protectedLabel.y).toBeGreaterThanOrEqual(dining.y);
    expect(protectedLabel.x + protectedLabel.width).toBeLessThanOrEqual(dining.x + dining.width);
    expect(protectedLabel.y + protectedLabel.depth).toBeLessThanOrEqual(dining.y + dining.depth);
  });
});

function buttonByLabel(markup: string, label: string): string | undefined {
  return markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0];
}

function annotationRects(markup: string, role: 'opening' | 'zone') {
  const pattern = role === 'opening'
    ? /data-opening-tag="([^"]+)" data-tag-x="([^"]+)" data-tag-y="([^"]+)" data-tag-width="([^"]+)" data-tag-depth="([^"]+)"/g
    : /data-zone-label="([^"]+)" data-label-x="([^"]+)" data-label-y="([^"]+)" data-label-width="([^"]+)" data-label-depth="([^"]+)"/g;
  return [...markup.matchAll(pattern)].map((match) => ({
    id: match[1],
    x: Number(match[2]),
    y: Number(match[3]),
    width: Number(match[4]),
    depth: Number(match[5]),
  }));
}

function rectOverlapArea(
  a: { x: number; y: number; width: number; depth: number },
  b: { x: number; y: number; width: number; depth: number },
) {
  return Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.depth, b.y + b.depth) - Math.max(a.y, b.y));
}

function rectClearancePx(
  a: { x: number; y: number; width: number; depth: number },
  b: { x: number; y: number; width: number; depth: number },
  scale: number,
) {
  const gapX = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width), 0);
  const gapY = Math.max(a.y - (b.y + b.depth), b.y - (a.y + a.depth), 0);
  return Math.hypot(gapX, gapY) * scale;
}

function rectanglePoints(x: number, y: number, width: number, depth: number): Point[] {
  return [
    { x, y }, { x: x + width, y },
    { x: x + width, y: y + depth }, { x, y: y + depth },
  ];
}

function normalizedFootprint(
  baseRegions: Array<{ outer: Point[]; holes?: Point[][] }>,
  levelOverrides: Array<{ levelId: string; regions: Array<{ outer: Point[]; holes?: Point[][] }> }> = [],
) {
  const set = (regions: Array<{ outer: Point[]; holes?: Point[][] }>) => ({
    regions: regions.map((region) => ({
      outer: { points: region.outer },
      holes: (region.holes ?? []).map((points) => ({ points })),
    })),
  });
  const result = normalizeFootprintModelV4({
    schemaVersion: 4,
    coordinateUnit: 'm',
    base: set(baseRegions),
    levelOverrides: levelOverrides.map((override) => ({
      levelId: override.levelId,
      footprint: set(override.regions),
    })),
  });
  if (!result.ok) throw new Error(result.issues.map((issue) => issue.code).join(','));
  return result.model;
}

describe('Editor2D rendered-extent fit', () => {
  it('waits for the precise SVG commit before interpreting its extent and aborts bounded retries',()=>{
    const initial={scale:56.666666666666664,x:84,y:70};
    const expected={...initial,y:80.3046875};
    expect(viewportTransform2D(expected)).toBe('translate(84 80.3046875) scale(56.666666666666664)');
    expect(renderedFitCommitGate2D(viewportTransform2D(initial),expected,8)).toBe('retry');
    expect(renderedFitCommitGate2D(viewportTransform2D(initial),expected,0)).toBe('abort');
    expect(renderedFitCommitGate2D(null,expected,0)).toBe('abort');
    expect(renderedFitCommitGate2D(viewportTransform2D(expected),expected,0)).toBe('ready');
    expect(renderedFitCommitGate2D(viewportTransform2D({...expected,x:83.99998474121094}),expected,1)).toBe('retry');
  });

  it('reduces and recentres the view so fixed-pixel drafting annotations clear the usable footer gutter', () => {
    const current = { scale: 40, x: 70, y: 70 };
    const rendered = { left: 70, top: 50, right: 430, bottom: 750 };
    const usable = { left: 12, top: 52, right: 1268, bottom: 628 };
    const next = fitRenderedExtents2D(current, usable, rendered);
    const projectPoint = (screen: number, currentOffset: number, nextOffset: number) => (
      nextOffset + (screen - currentOffset) / current.scale * next.scale
    );

    expect(next.scale).toBeLessThan(current.scale);
    expect(projectPoint(rendered.left, current.x, next.x)).toBeGreaterThanOrEqual(usable.left - 1e-6);
    expect(projectPoint(rendered.right, current.x, next.x)).toBeLessThanOrEqual(usable.right + 1e-6);
    expect(projectPoint(rendered.top, current.y, next.y)).toBeGreaterThanOrEqual(usable.top - 1e-6);
    expect(projectPoint(rendered.bottom, current.y, next.y)).toBeLessThanOrEqual(usable.bottom + 1e-6);
  });

  it('recentres an off-axis extent without enlarging an already fitting drawing', () => {
    const current = { scale: 20, x: 0, y: 0 };
    const next = fitRenderedExtents2D(
      current,
      { left: 12, top: 12, right: 200, bottom: 200 },
      { left: 0, top: 0, right: 100, bottom: 100 },
    );

    expect(next.scale).toBe(current.scale);
    expect(next.x).toBeCloseTo(56);
    expect(next.y).toBeCloseTo(56);
  });
});

describe('Editor2D v4 floor footprint rendering', () => {
  it('uses the active-level multi-outer/holes set as one even-odd floor, clip and outline', () => {
    const footprint = normalizedFootprint(
      [{ outer: rectanglePoints(0, 0, 6, 4) }],
      [{
        levelId: 'level_upper',
        regions: [
          { outer: rectanglePoints(-4, -2, 12, 10), holes: [rectanglePoints(0, 1, 3, 3)] },
          { outer: rectanglePoints(12, 0, 4, 5) },
        ],
      }],
    );
    const activeSet = footprint.levelOverrides[0].footprint;
    const expectedPath = footprintSetCompoundPath2D(activeSet);
    const expectedBounds = footprintSetBounds2D(activeSet, { x: 0, y: 0, width: 1, depth: 1 });
    const complexProject: StoreProject = { ...project, frontage: 20, depth: 12, footprint };
    const entrance: Zone = {
      ...zones[0], id: 'complex-entrance', name: '複雑外形入口', kind: 'entrance',
      levelId: 'level_upper', x: 1, y: 9, width: 2, depth: 1,
    };
    const markup = renderEditor(false, {
      project: complexProject,
      activeLevelId: 'level_upper',
      zones: [entrance], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(expectedBounds).toEqual({ x: -4, y: -2, width: 20, depth: 10 });
    expect(expectedPath.match(/\bM\b/g)).toHaveLength(3);
    expect(markup).toContain('data-footprint-source="v4"');
    expect(markup).toContain(`data-footprint-set-id="${activeSet.id}"`);
    expect(markup).toContain('data-footprint-region-count="2"');
    expect(markup).toContain('data-footprint-hole-count="1"');
    expect(markup).toContain('data-footprint-complex="true"');
    expect(markup).toContain(`<path d="${expectedPath}" fill-rule="evenodd" clip-rule="evenodd"></path>`);
    expect(markup).toContain(`d="${expectedPath}" class="shell-floor" data-role="footprint-floor" data-fit-extent="true" fill-rule="evenodd" clip-rule="evenodd"`);
    expect(markup).toContain('data-role="footprint-clipped-content" clip-path="url(#editor-shell-clip)"');
    expect(markup).toContain(`d="${expectedPath}" class="shell-outline" data-role="v4-footprint-outline"`);
    expect(markup).not.toContain('data-role="derived-storefront-opening"');
    expect(markup).not.toContain('data-role="storefront-shell-outline"');
    expect(markup).not.toContain('data-shell-edit-controls');
    const disabledButton = buttonByLabel(markup, '建物外形をキャンバス編集、複雑v4外形では使用不可');
    expect(disabledButton).toContain('disabled=""');
    expect(disabledButton).toContain('aria-describedby=');
    expect(markup).toContain('複雑v4外形: 単一外周編集(B)は無効');
    expect(buttonByLabel(markup, '現在階に外周リングを追加')).not.toContain('disabled');
    expect(buttonByLabel(markup, '現在階に穴リングを追加')).not.toContain('disabled');
  });

  it('keeps the existing single-ring editor and outline for v4 without holes or overrides', () => {
    const footprint = normalizedFootprint([{ outer: rectanglePoints(0, 0, project.frontage, project.depth) }]);
    const compatibleProject = { ...project, footprint };
    const activeRing = footprint.base.regions[0].outer.points;
    const markup = renderEditor(false, {
      project: compatibleProject, zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });
    expect(markup).toContain('data-footprint-source="v4"');
    expect(markup).not.toContain('data-footprint-complex=');
    expect(markup).toContain(`points="${activeRing.map((point) => `${point.x},${point.y}`).join(' ')}" class="shell-outline"`);
    const shellButton = buttonByLabel(markup, '建物外形をキャンバス編集');
    expect(shellButton).not.toContain('disabled');
    expect(markup).not.toContain('v4-footprint-outline');
  });

  it('fails closed with an explicit diagnostic for a malformed authoritative bow-tie', () => {
    const malformedProject: StoreProject = {
      ...project,
      shellPolygon: rectanglePoints(0, 0, project.frontage, project.depth),
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'invalid-editor-set',
          regions: [{
            id: 'invalid-editor-region',
            outer: { id: 'invalid-editor-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const markup = renderEditor(false, {
      project: malformedProject, zones: [], fixtures: [], obstacles: [], selection: null, selections: [],
    });

    expect(markup).toContain('data-footprint-failure-mode="fail-closed"');
    expect(markup).toContain('data-footprint-issue-codes="self-intersection"');
    expect(markup).toContain('data-role="footprint-fail-closed-diagnostic"');
    expect(markup).toContain('外形データが不正なため描画を停止しました');
    expect(markup).not.toContain('data-role="footprint-floor"');
    expect(markup).not.toContain('data-role="v4-footprint-outline"');
    expect(markup).not.toContain('data-role="facade-design-plan"');
    expect(buttonByLabel(markup, '現在階に外周リングを追加')).toContain('disabled=""');
    expect(buttonByLabel(markup, '現在階に穴リングを追加')).toContain('disabled=""');
  });
});

describe('Editor2D read-only mode', () => {
  it('keeps selection and view controls while removing all edit affordances', () => {
    const markup = renderEditor(true);

    expect(markup).toContain('data-read-only="true"');
    expect(markup).toContain('aria-label="2D施工図ビューア、閲覧モード"');
    expect(markup).toContain('role="button" tabindex="-1" aria-label="ゾーン');
    expect(markup.match(/tabindex="0"/g)).toHaveLength(1);
    expect(markup).toContain(`aria-activedescendant="floorplan-editor-zone-${zones[0].id}"`);
    expect(markup).toContain('aria-keyshortcuts="B O H Enter Escape Backspace + - 0 N P"');
    expect(markup).not.toContain('class="resize-handle"');
    expect(markup).toContain('閲覧モード / 施工図詳細・編集保護');
    expect(markup).toContain('data-role="selection-dimensions" data-dimension-unit="mm"');
    expect(markup).toContain('ドラッグ:範囲選択 / Alt・Space:パン');
    expect(buttonByLabel(markup, '建物外形をキャンバス編集')).toContain('disabled=""');
    expect(buttonByLabel(markup, '現在階に外周リングを追加')).toContain('disabled=""');
    expect(buttonByLabel(markup, '現在階に穴リングを追加')).toContain('disabled=""');

    const snapButton = buttonByLabel(markup, 'マグネットスナップ、グリッド間隔0.1メートル');
    const gridButton = buttonByLabel(markup, 'グリッド表示');
    const zoomInButton = buttonByLabel(markup, '図面を拡大');
    const fitButton = buttonByLabel(markup, '図面全体を表示');
    expect(snapButton).toContain('disabled=""');
    expect(gridButton).not.toContain('disabled');
    expect(zoomInButton).not.toContain('disabled');
    expect(fitButton).not.toContain('disabled');
  });

  it('restores eight resize handles and snapping for an editable level', () => {
    const markup = renderEditor(false);
    expect(markup).not.toContain('data-read-only="true"');
    expect(markup.match(/class="resize-handle"/g)).toHaveLength(8);
    expect(markup.match(/class="resize-handle-hit"/g)).toHaveLength(8);
    expect(markup.match(/data-resize-visual-px="8"/g)).toHaveLength(8);
    expect(markup.match(/data-resize-hit-px="24"/g)).toHaveLength(8);
    expect(buttonByLabel(markup, 'マグネットスナップ、グリッド間隔0.1メートル')).not.toContain('disabled');
  });
});

describe('Editor2D selection affordances', () => {
  const baseZone = zones[0];
  const rectangle: Zone = {
    ...baseZone,
    id: 'zone-rectangle',
    name: '矩形テスト',
    x: 0.5,
    y: 0.75,
    width: 3,
    depth: 2,
    polygon: undefined,
  };
  const lShape: Zone = {
    ...baseZone,
    id: 'zone-l-shape',
    name: 'L字テスト',
    x: 4,
    y: 1,
    width: 4,
    depth: 3,
    polygon: [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 1.25 },
      { x: 2.1, y: 1.25 },
      { x: 2.1, y: 3 },
      { x: 0, y: 3 },
    ],
  };
  const arbitrary: Zone = {
    ...baseZone,
    id: 'zone-arbitrary',
    name: '任意形状テスト',
    x: 1.25,
    y: 5,
    width: 3.5,
    depth: 3,
    polygon: [
      { x: 0, y: 0.4 },
      { x: 1.6, y: 0 },
      { x: 3.5, y: 0.8 },
      { x: 2.8, y: 3 },
      { x: 0.25, y: 2.5 },
    ],
  };

  it('keeps rectangle, L-shape and arbitrary polygon boundaries exact during multi-select', () => {
    const renderedZones = [rectangle, lShape, arbitrary];
    const selected = renderedZones.map((zone) => ({ type: 'zone' as const, id: zone.id }));
    const markup = renderEditor(false, {
      zones: renderedZones,
      fixtures: [],
      selection: selected[1],
      selections: selected,
    });

    renderedZones.forEach((zone) => {
      const points = zonePolygon(zone).map((point) => `${point.x},${point.y}`).join(' ');
      expect(markup).toContain(`points="${points}"`);
    });
    expect(markup.match(/data-editor-entity="zone"/g)).toHaveLength(3);
    expect(markup.match(/data-editor-entity="zone"[^>]*aria-pressed="true"/g)).toHaveLength(3);
    expect(markup.match(/vector-effect="non-scaling-stroke"/g)?.length).toBeGreaterThanOrEqual(3);
    expect(markup).not.toContain('data-resize-handle=');
    expect(markup.match(/data-zone-vertex="/g)).toHaveLength(lShape.polygon?.length ?? 0);
    expect(markup.match(/data-zone-edge-insert="/g)).toHaveLength(lShape.polygon?.length ?? 0);
  });

  it('uses compact fixed-screen polygon handles and hides them before hit targets overlap', () => {
    const markup = renderEditor(false, {
      zones: [arbitrary], fixtures: [], obstacles: [],
      selection: { type: 'zone', id: arbitrary.id },
    });
    expect(markup.match(/data-zone-vertex="/g)).toHaveLength(arbitrary.polygon?.length ?? 0);
    expect(markup.match(/data-zone-edge-insert="/g)).toHaveLength(arbitrary.polygon?.length ?? 0);
    expect(markup).not.toContain('data-resize-handle=');
    const points = zonePolygon(arbitrary);
    expect(canShowZonePolygonHandles(points, 40)).toBe(true);
    expect(canShowZonePolygonHandles(points, 2)).toBe(false);
  });

  it('exposes a dedicated shell edit mode and keeps shell hit targets zoom-safe', () => {
    const markup = renderEditor(false, { selection: null, selections: [] });
    const shellButton = buttonByLabel(markup, '建物外形をキャンバス編集');
    expect(shellButton).toContain('data-shell-edit-toggle="true"');
    expect(shellButton).toContain('aria-keyshortcuts="B"');
    expect(shellButton).toContain('aria-pressed="false"');
    expect(shellButton).not.toContain('disabled');
    expect(markup).not.toContain('data-shell-edit-controls');

    const shell = [
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 },
    ];
    expect(canShowShellPolygonHandles(shell, 40)).toBe(true);
    expect(canShowShellEdgeInsertHandle(shell, 0, 40)).toBe(true);
    expect(canShowShellPolygonHandles(shell, 2)).toBe(false);
    expect(canShowShellEdgeInsertHandle(shell, 0, 2)).toBe(false);
  });

  it('exposes explicit active-level outer/hole authoring modes with keyboard and recovery copy', () => {
    const markup = renderEditor(false, { selection: null, selections: [] });
    const outer = buttonByLabel(markup, '現在階に外周リングを追加');
    const hole = buttonByLabel(markup, '現在階に穴リングを追加');
    expect(outer).toContain('data-footprint-outer-toggle="true"');
    expect(outer).toContain('aria-keyshortcuts="O"');
    expect(outer).toContain('aria-pressed="false"');
    expect(hole).toContain('data-footprint-hole-toggle="true"');
    expect(hole).toContain('aria-keyshortcuts="H"');
    expect(hole).toContain('aria-pressed="false"');
    expect(markup).toContain('class="footprint-author-label" aria-hidden="true">外周</span>');
    expect(markup).toContain('class="tool-shortcut" aria-hidden="true">O</kbd>');
    expect(markup).toContain('class="footprint-author-label" aria-hidden="true">穴</span>');
    expect(markup).toContain('Shiftで直交');
    expect(markup).toContain('始点またはEnterで確定');
    expect(markup).toContain('data-footprint-numeric-entry="true"');
    expect(markup).toMatch(/data-footprint-numeric-entry="true"[^>]*aria-label="外形の数値作図"[^>]*hidden=""/);
    expect(markup).toContain('aria-label="次辺の長さ、ミリメートル"');
    expect(markup).toContain('aria-label="次辺の平面角度、度"');
    expect(markup.match(/data-footprint-numeric-key-handler="explicit"/g)).toHaveLength(2);
    expect(markup.match(/aria-keyshortcuts="Enter Escape"/g)).toHaveLength(2);
    expect(markup).toContain('data-cursor-status-react-owned="true">移動モード</span>');
    expect(buttonByLabel(markup, '数値を適用して次頂点を追加')).toContain('disabled=""');
  });

  it('builds scale-independent engineering annotations for every placed footprint edge', () => {
    const annotations = footprintDraftEdgeAnnotations2D([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: -0.75 },
    ]);

    expect(annotations).toHaveLength(2);
    expect(annotations[0]).toMatchObject({ lengthMeters: 2, angleDegrees: 0, lengthLabel: '2.000 m' });
    expect(annotations[1]).toMatchObject({ lengthMeters: 0.75, angleDegrees: 90, lengthLabel: '750 mm' });
    expect(formatFootprintDraftLength2D(0.9994)).toBe('999 mm');
    expect(formatFootprintDraftLength2D(1.2345)).toBe('1.234 m');
    expect(formatFootprintDraftCoordinate2D(-12.345)).toBe('-12,345 mm');

    const label = footprintDraftAnnotationPosition2D(annotations[0], 0.25);
    expect(label.x).toBeCloseTo(1, 8);
    expect(label.y).toBeCloseTo(-0.25, 8);
  });

  it('quantizes numeric length/angle entry to 1mm and fails closed outside its contract', () => {
    expect(footprintNumericVertex2D({ x: 1.234, y: 2.345 }, 2_500, 90)).toEqual({
      ok: true,
      point: { x: 1.234, y: -0.155 },
      normalizedAngleDegrees: 90,
    });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, 1_000, 45)).toEqual({
      ok: true,
      point: { x: 0.707, y: -0.707 },
      normalizedAngleDegrees: 45,
    });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, 1_000, -90)).toEqual({
      ok: true,
      point: { x: 0, y: 1 },
      normalizedAngleDegrees: 270,
    });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, 0, 0)).toEqual({ ok: false, reason: 'length-too-short' });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, 20_000_001, 0)).toEqual({ ok: false, reason: 'length-out-of-range' });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, 1_000, 361)).toEqual({ ok: false, reason: 'angle-out-of-range' });
    expect(footprintNumericVertex2D({ x: 9_999.999, y: 0 }, 2, 0)).toEqual({ ok: false, reason: 'coordinate-out-of-range' });
    expect(footprintNumericVertex2D({ x: 0, y: 0 }, Number.NaN, 0)).toEqual({ ok: false, reason: 'non-finite' });
  });

  it('routes real input keydown semantics explicitly without relying on implicit form submit', () => {
    const submit = vi.fn();
    const cancel = vi.fn();
    const enterEvent = { key: 'Enter', preventDefault: vi.fn(), stopPropagation: vi.fn() };
    expect(handleFootprintNumericInputKey2D(enterEvent, { submit, cancel })).toBe('submit');
    expect(enterEvent.preventDefault).toHaveBeenCalledOnce();
    expect(enterEvent.stopPropagation).toHaveBeenCalledOnce();
    expect(submit).toHaveBeenCalledOnce();
    expect(cancel).not.toHaveBeenCalled();

    const escapeEvent = { key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() };
    expect(handleFootprintNumericInputKey2D(escapeEvent, { submit, cancel })).toBe('cancel');
    expect(escapeEvent.preventDefault).toHaveBeenCalledOnce();
    expect(escapeEvent.stopPropagation).toHaveBeenCalledOnce();
    expect(cancel).toHaveBeenCalledOnce();

    const backspaceEvent = { key: 'Backspace', preventDefault: vi.fn(), stopPropagation: vi.fn() };
    expect(handleFootprintNumericInputKey2D(backspaceEvent, { submit, cancel })).toBe('edit');
    expect(backspaceEvent.preventDefault).not.toHaveBeenCalled();
    expect(backspaceEvent.stopPropagation).not.toHaveBeenCalled();
    expect(submit).toHaveBeenCalledOnce();
    expect(cancel).toHaveBeenCalledOnce();

    const composingEnter = { key: 'Enter', isComposing: true, preventDefault: vi.fn(), stopPropagation: vi.fn() };
    expect(handleFootprintNumericInputKey2D(composingEnter, { submit, cancel })).toBe('edit');
    expect(composingEnter.preventDefault).not.toHaveBeenCalled();
    expect(composingEnter.stopPropagation).not.toHaveBeenCalled();
    expect(submit).toHaveBeenCalledOnce();
  });

  it('moves focus and clears SVG children one commit before a focused-input Escape unmount', () => {
    const calls: string[] = [];
    let scheduled: (() => void) | null = null;
    let mounted = true;
    stageFootprintDraftUnmount2D({
      clearChildren: () => calls.push('clear-children'),
      focusEditor: () => calls.push('focus-editor'),
      scheduleFrame: (callback) => { scheduled = callback; },
      isMounted: () => mounted,
      unmountDraft: () => calls.push('unmount-draft'),
    });
    expect(calls).toEqual(['clear-children', 'focus-editor']);
    expect(scheduled).not.toBeNull();
    expect(calls).not.toContain('unmount-draft');
    (scheduled as unknown as () => void)();
    expect(calls).toEqual(['clear-children', 'focus-editor', 'unmount-draft']);

    calls.length = 0;
    scheduled = null;
    mounted = false;
    stageFootprintDraftUnmount2D({
      clearChildren: () => calls.push('clear-children'),
      focusEditor: () => calls.push('focus-editor'),
      scheduleFrame: (callback) => { scheduled = callback; },
      isMounted: () => mounted,
      unmountDraft: () => calls.push('unmount-draft'),
    });
    (scheduled as unknown as () => void)();
    expect(calls).toEqual(['clear-children', 'focus-editor']);
  });

  it('keeps cursor status Text fully React-owned across draft transitions', () => {
    const source = readFileSync(new URL('./Editor2D.tsx', import.meta.url), 'utf8');
    expect(source).toContain('data-cursor-status-react-owned="true"');
    expect(source).toContain('data-vertex-clearance-px={FOOTPRINT_DRAFT_VERTEX_CLEARANCE_PX}');
    expect(source).not.toMatch(/cursorReadoutRef\.current\.textContent\s*=/);
    expect(source).not.toMatch(/cursorReadoutRef\.current\.innerHTML\s*=/);
  });

  it('alternates short-edge labels in screen space with a 24px collision gap', () => {
    const annotations = footprintDraftEdgeAnnotations2D([
      { x: 0, y: 0 },
      { x: 0.2, y: 0 },
      { x: 0.4, y: 0 },
      { x: 0.6, y: 0 },
    ]);
    const at40 = footprintDraftAnnotationPositions2D(annotations, 40);
    const at80 = footprintDraftAnnotationPositions2D(annotations, 80);
    expect(at40).toHaveLength(3);
    for (let index = 1; index < at40.length; index += 1) {
      expect(Math.abs(at40[index].y - at40[index - 1].y) * 40).toBeGreaterThanOrEqual(24);
    }
    const vertexScreens = [0, 0.2, 0.4, 0.6].map((x) => ({ x: x * 40, y: 0 }));
    at40.forEach((position, index) => {
      const center = { x: position.x * 40, y: position.y * 40 };
      const halfWidth = footprintDraftEstimatedLabelWidthPx2D(annotations[index].lengthLabel) / 2;
      const halfHeight = 7;
      vertexScreens.forEach((vertex) => {
        const clearsByEightPixels = center.x + halfWidth + 8 <= vertex.x - 9
          || vertex.x + 9 + 8 <= center.x - halfWidth
          || center.y + halfHeight + 8 <= vertex.y - 9
          || vertex.y + 9 + 8 <= center.y - halfHeight;
        expect(clearsByEightPixels).toBe(true);
      });
    });
    at40.forEach((position, index) => {
      expect((position.x - annotations[index].midpoint.x) * 40).toBeCloseTo((at80[index].x - annotations[index].midpoint.x) * 80, 8);
      expect((position.y - annotations[index].midpoint.y) * 40).toBeCloseTo((at80[index].y - annotations[index].midpoint.y) * 80, 8);
    });
  });

  it('keeps the compact footprint toolbar and drafting status inside a 375px viewport contract', () => {
    const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.editor2d-tools\s*\{[\s\S]*?flex-wrap:\s*wrap[\s\S]*?max-width:\s*calc\(100% - 20px\)/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.editor2d-tools\s*\{[\s\S]*?left:\s*10px[\s\S]*?right:\s*10px[\s\S]*?max-width:\s*none/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.icon-tool\s*\{[\s\S]*?width:\s*44px;[\s\S]*?height:\s*44px;/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.interaction-button\s*\{[\s\S]*?min-width:\s*52px;[\s\S]*?min-height:\s*44px;/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.view-button,[\s\S]*?\.tab,[\s\S]*?min-width:\s*44px;[\s\S]*?min-height:\s*44px;/);
    expect(css).toMatch(/\.editor2d-status\.is-footprint-drafting\s*\{[\s\S]*?overflow:\s*hidden[\s\S]*?white-space:\s*nowrap/);
    expect(css).toMatch(/\.editor2d-status-mobile\s*\{[\s\S]*?display:\s*none;/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.editor2d-status-desktop\s*\{[\s\S]*?display:\s*none;[\s\S]*?\.editor2d-status-mobile\s*\{[\s\S]*?display:\s*inline;/);
    expect(css).toMatch(/\.footprint-numeric-entry\s*\{[\s\S]*?width:\s*min\(430px, calc\(100% - 20px\)\)/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*?\.footprint-numeric-entry\s*\{[\s\S]*?right:\s*10px[\s\S]*?width:\s*auto/);
  });

  it('uses the rotated fixture footprint and an 8px rotation-guide clearance at every zoom', () => {
    const rotated: Fixture = { ...fixture, id: 'fixture-rotated', x: 2.2, y: 3.4, rotation: 37 };
    const markup = renderEditor(false, {
      zones: [rectangle],
      fixtures: [rotated],
      selection: { type: 'fixture', id: rotated.id },
      selections: [{ type: 'zone', id: rectangle.id }, { type: 'fixture', id: rotated.id }],
    });
    const cx = rotated.x + rotated.width / 2;
    const cy = rotated.y + rotated.depth / 2;
    const footprint = fixturePolygon(rotated).map((point) => `${point.x},${point.y}`).join(' ');

    expect(markup).toContain(`transform="rotate(37 ${cx} ${cy})"`);
    expect(markup).toContain(`points="${footprint}" fill="none" stroke="#ffd34e"`);
    expect(markup.match(/data-editor-entity="(?:zone|fixture)"[^>]*aria-pressed="true"/g)).toHaveLength(2);
    [8, 20, 80, 320].forEach((scale) => {
      const footprintRadius = Math.hypot(rotated.width, rotated.depth) / 2;
      expect((fixtureRotationGuideRadius(rotated, scale) - footprintRadius) * scale).toBeCloseTo(8, 8);
    });
  });

  it('cuts the physical wall at hosted openings and renders construction door semantics without a background knockout', () => {
    const wall: Wall = {
      id: 'construction-wall', name: '間仕切 W-01', levelId: rectangle.levelId,
      start: { x: 0, y: 2 }, end: { x: 4, y: 2 }, thickness: 0.12, height: 2.7,
      baseOffset: 0, phase: 'new', locked: false,
    };
    const door: Opening = {
      id: 'construction-door', name: 'D-01', kind: 'door', hostWallId: wall.id,
      offset: 2, width: 0.9, height: 2.1, sillHeight: 0, handing: 'right', operation: 'swing-out', locked: false,
    };
    const markup = renderEditor(true, {
      zones: [], fixtures: [], obstacles: [], walls: [wall], openings: [door],
      selection: { type: 'opening', id: door.id },
    });

    expect(markup.match(/data-wall-solid="construction-wall:\d"/g)).toHaveLength(2);
    expect(markup).toContain('data-wall-hit-segments="2"');
    expect(markup).not.toContain('d="M 0 2 L 6 2"');
    expect(markup).toContain('data-opening-role="door-leaf-primary"');
    expect(markup).toContain('data-opening-role="door-leaf-primary-swing"');
    expect(markup).toContain('class="opening-plan-tag"');
    expect(markup).toContain('data-wall-face="wall-face-negative"');
    expect(markup).toContain('data-opening-role="door-swing-clearance"');
    expect(markup).toContain('W900×H2100');
    expect(markup).not.toContain('stroke="#f7f8f5"');

    const editingMarkup = renderEditor(false, {
      zones: [], fixtures: [], obstacles: [], walls: [wall], openings: [door],
      selection: { type: 'opening', id: door.id },
    });
    expect(editingMarkup).not.toContain('class="opening-plan-tag"');
    expect(editingMarkup).not.toContain('data-wall-face=');
    expect(editingMarkup).not.toContain('data-opening-role="door-swing-clearance"');
    expect(editingMarkup).toContain('data-opening-role="door-leaf-primary-swing"');

    const hiddenSymbols = renderEditor(true, {
      zones: [], fixtures: [], obstacles: [], walls: [wall], openings: [door], selection: null,
      viewSettings: { ...DEFAULT_VIEW_SETTINGS, layers: { ...DEFAULT_VIEW_SETTINGS.layers, openings: false } },
    });
    expect(hiddenSymbols).not.toContain('data-editor-entity="opening"');
    expect(hiddenSymbols.match(/data-wall-solid="construction-wall:\d"/g)).toHaveLength(2);
  });

  it('packs dense opening tags away from each other and protected room labels', () => {
    const room: Zone = {
      ...rectangle,
      id: 'annotation-room',
      name: '厨房作業室',
      kind: 'kitchen',
      x: 1,
      y: 1.4,
      width: 3.4,
      depth: 2.5,
    };
    const wall: Wall = {
      id: 'annotation-wall', name: '注記密集壁', levelId: room.levelId,
      start: { x: 0.8, y: 2 }, end: { x: 5.2, y: 2 }, thickness: 0.12, height: 2.7,
      baseOffset: 0, phase: 'new', locked: false,
    };
    const openings: Opening[] = ['D-01', 'D-02', 'P-01'].map((name, index) => ({
      id: `annotation-opening-${index + 1}`,
      name,
      kind: index === 2 ? 'passage' : 'door',
      hostWallId: wall.id,
      offset: 1.85 + index * 0.42,
      width: index === 2 ? 0.75 : 0.8,
      height: 2.1,
      sillHeight: 0,
      handing: index % 2 === 0 ? 'left' : 'right',
      operation: index === 2 ? 'none' : 'swing-in',
      locked: false,
    }));
    const markup = renderEditor(true, {
      zones: [room], fixtures: [], obstacles: [], walls: [wall], openings,
      selection: { type: 'zone', id: room.id },
    });
    const tags = annotationRects(markup, 'opening');
    const labels = annotationRects(markup, 'zone');

    expect(tags).toHaveLength(3);
    expect(labels).toHaveLength(1);
    tags.forEach((tag, index) => {
      tags.slice(index + 1).forEach((other) => expect(rectOverlapArea(tag, other)).toBe(0));
      labels.forEach((label) => expect(rectOverlapArea(tag, label)).toBe(0));
    });
    expect(markup).toContain('data-opening-role="opening-tag-leader"');
  });

  it('derives a two-panel storefront while keeping its shell gap when opening symbols are hidden', () => {
    const entrance: Zone = {
      ...rectangle,
      id: 'front-entrance-zone',
      name: '正面入口',
      kind: 'entrance',
      x: 2,
      y: project.depth - 1.2,
      width: 2,
      depth: 1.2,
    };
    const markup = renderEditor(true, {
      zones: [entrance],
      fixtures: [],
      obstacles: [],
      walls: [],
      openings: [],
      selection: null,
    });

    expect(markup).toContain('data-role="derived-storefront-opening"');
    expect(markup).toContain('data-role="facade-entrance-canopy-footprint"');
    expect(markup).toContain('data-facade-canopy-kind="entrance"');
    expect(markup).toContain('data-projection-mm="900"');
    expect(markup).not.toContain('data-role="facade-awning-footprint"');
    expect(markup).toMatch(new RegExp(`data-role="storefront-opening-gap"[^>]+data-exterior-opening-mark="E01"[^>]+data-exterior-zone-id="${entrance.id}"[^>]+x1="2" y1="${project.depth}" x2="4"`));
    expect(markup).toMatch(/data-role="storefront-opening-gap"[^>]+data-boundary-edge-id="facade-edge-[^"]+"[^>]+data-footprint-ring-role="outer"/);
    expect(markup.match(/data-role="storefront-shell-solid"/g)).toHaveLength(2);
    expect(markup.match(/data-role="storefront-opening-frame"/g)).toHaveLength(2);
    expect(markup.match(/data-role="storefront-sliding-track"/g)).toHaveLength(2);
    expect(markup.match(/data-role="storefront-sliding-panel"/g)).toHaveLength(2);
    expect(markup.match(/data-role="storefront-sliding-motion"/g)).toHaveLength(6);
    expect(markup).not.toContain(`points="0,0 ${project.frontage},0 ${project.frontage},${project.depth} 0,${project.depth}" class="shell-outline"`);
    expect(markup).not.toContain('data-editor-entity="opening"');

    const hiddenSymbols = renderEditor(true, {
      zones: [entrance],
      fixtures: [],
      obstacles: [],
      walls: [],
      openings: [],
      selection: null,
      viewSettings: { ...DEFAULT_VIEW_SETTINGS, layers: { ...DEFAULT_VIEW_SETTINGS.layers, openings: false } },
    });
    expect(hiddenSymbols).not.toContain('data-role="derived-storefront-opening"');
    expect(hiddenSymbols).toContain('data-role="storefront-opening-gap"');
    expect(hiddenSymbols.match(/data-role="storefront-shell-solid"/g)).toHaveLength(2);
  });

  it('renders a background-independent two-layer focus ring for every SVG entity kind', () => {
    const wall: Wall = {
      id: 'wall-focus',
      name: '焦点壁',
      levelId: rectangle.levelId,
      start: { x: 0.5, y: 0.5 },
      end: { x: 6, y: 0.5 },
      thickness: 0.15,
      height: 3,
      baseOffset: 0,
      phase: 'new',
      locked: false,
    };
    const opening: Opening = {
      id: 'opening-focus',
      name: '焦点扉',
      kind: 'door',
      hostWallId: wall.id,
      offset: 2,
      width: 0.9,
      height: 2.1,
      sillHeight: 0,
      handing: 'left',
      operation: 'swing-in',
      locked: false,
    };
    const ceiling: Ceiling = {
      id: 'ceiling-focus',
      name: '焦点天井',
      levelId: rectangle.levelId,
      x: 1,
      y: 1,
      width: 2,
      depth: 1.5,
      elevation: 2.7,
      thickness: 0.12,
      locked: false,
    };
    const markup = renderEditor(false, {
      zones: [rectangle],
      fixtures: [fixture],
      obstacles: [obstacle],
      walls: [wall],
      openings: [opening],
      ceilings: [ceiling],
      viewSettings: {
        ...DEFAULT_VIEW_SETTINGS,
        layers: { ...DEFAULT_VIEW_SETTINGS.layers, ceilings: true },
      },
    });
    const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

    expect(markup).not.toContain('drop-shadow');
    ['zone', 'fixture', 'obstacle', 'wall', 'opening', 'ceiling'].forEach((kind) => {
      expect(markup).toContain(`data-editor-entity="${kind}"`);
    });
    expect(markup.match(/data-editor-focus-layer="backdrop"/g)).toHaveLength(6);
    expect(markup.match(/data-editor-focus-layer="foreground"/g)).toHaveLength(6);
    expect(markup.match(/class="editor-focus-ring[^>]*fill="none" pointer-events="none" vector-effect="non-scaling-stroke" aria-hidden="true"/g)).toHaveLength(12);
    const entityWrappers = markup.split('class="editor-entity-node"').slice(1);
    expect(entityWrappers).toHaveLength(6);
    entityWrappers.forEach((wrapper) => expect(wrapper.match(/data-editor-focus-layer=/g)).toHaveLength(2));
    expect(css).toMatch(/\[data-editor-entity\]:focus[\s\S]*?outline:\s*none\s*!important/);
    expect(css).toMatch(/\[data-editor-entity\]:focus[\s\S]*?filter:\s*none\s*!important/);
    expect(css).toMatch(/\.editor-focus-ring-backdrop\s*\{[\s\S]*?stroke:\s*#071411[\s\S]*?stroke-width:\s*5px/);
    expect(css).toMatch(/\.editor-focus-ring-foreground\s*\{[\s\S]*?stroke:\s*#9fffe3[\s\S]*?stroke-width:\s*2\.4px/);
    expect(css).toMatch(/\.editor-entity-node\s*>\s*\[data-editor-entity\]:focus-visible\s*~\s*\.editor-focus-ring/);
    expect(css).toMatch(/\.editor-entity-node\[data-editor-entity\]:focus-visible\s*>\s*\.editor-focus-ring/);
    expect(css).toContain('vector-effect: non-scaling-stroke');
  });

  it('hides all resize hit targets at overview zoom and exposes an explicit zoom hint', () => {
    const diningSize = { width: 7.9, depth: 5.9 };

    expect(canShowZoneResizeHandles(diningSize, 2)).toBe(false);
    expect(zoneResizeStatusHint(diningSize, 2)).toBe('拡大してサイズ変更');
    expect(canShowZoneResizeHandles(diningSize, 13)).toBe(true);
    expect(zoneResizeStatusHint(diningSize, 13)).toBeNull();
    expect(canShowZoneResizeHandles({ width: 12, depth: 3.9 }, 12)).toBe(false);
  });

  it('keeps the two-node focus overlay cost linear and bounded for 500 zones', () => {
    const denseZones: Zone[] = Array.from({ length: 500 }, (_, index) => ({
      ...rectangle,
      id: `dense-zone-${index}`,
      name: `高密度${index}`,
      x: (index % 20) * 0.5,
      y: Math.floor(index / 20) * 0.45,
      width: 0.42,
      depth: 0.38,
    }));
    const startedAt = performance.now();
    const markup = renderEditor(false, {
      zones: denseZones,
      fixtures: [],
      obstacles: [],
      selection: null,
      selections: [],
    });
    const elapsedMs = performance.now() - startedAt;

    expect(markup.match(/data-editor-entity="zone"/g)).toHaveLength(500);
    expect(markup.match(/data-editor-focus-layer="backdrop"/g)).toHaveLength(500);
    expect(markup.match(/data-editor-focus-layer="foreground"/g)).toHaveLength(500);
    expect(elapsedMs).toBeLessThan(2_000);
  });

  it('renders a validation halo for a zone even when its normal layer is hidden and the floor is read-only', () => {
    const target = zones[0];
    const markup = renderEditor(true, {
      selection: null,
      selections: [],
      viewSettings: { ...DEFAULT_VIEW_SETTINGS, layers: { ...DEFAULT_VIEW_SETTINGS.layers, spaces: false } },
      validationFocus: {
        issueId: 'diag-zone-focus', levelId: target.levelId,
        sourceSelection: { type: 'zone', id: target.id }, sourceLabel: target.name,
      },
    });

    expect(markup).toContain('data-role="validation-focus-overlay"');
    expect(markup).toContain('data-validation-focus-issue="diag-zone-focus"');
    expect(markup).toContain(`data-validation-focus-target="${target.id}"`);
    expect(markup.match(/validation-focus-ring/g)).toHaveLength(2);
  });

  it('renders a stable vertical-connection envelope independently of wall and annotation layers', () => {
    const model = verticalLodTestModel();
    const target = model.verticalConnections[0];
    const markup = renderEditor(true, {
      activeLevelId: 'level_upper',
      levels: model.levels,
      verticalConnections: model.verticalConnections,
      selection: null,
      selections: [],
      viewSettings: {
        ...DEFAULT_VIEW_SETTINGS,
        layers: { ...DEFAULT_VIEW_SETTINGS.layers, walls: false, annotations: false },
      },
      validationFocus: {
        issueId: 'diag-vertical-focus', levelId: 'level_upper',
        sourceSelection: { type: 'vertical-connection', id: target.id }, sourceLabel: target.name,
      },
    });

    expect(markup).toContain('data-validation-focus-type="vertical-connection"');
    expect(markup).toContain(`data-validation-focus-target="${target.id}"`);
    expect(markup).toContain('data-validation-focus-issue="diag-vertical-focus"');
  });

  it('fails closed without a stale geometry halo after the focused target disappears', () => {
    const markup = renderEditor(false, {
      zones: [], selection: null, selections: [],
      validationFocus: {
        issueId: 'diag-missing', levelId: 'level_ground',
        sourceSelection: { type: 'zone', id: 'deleted-zone' }, sourceLabel: '削除済み',
      },
    });
    expect(markup).toContain('data-role="validation-focus-overlay"');
    expect(markup).not.toContain('data-validation-focus-target="deleted-zone"');
  });
});


describe('explicit plan overlap disclosure',()=>{
  const parent={...createFixture('counter',4,4),id:'rft-underneath',levelId:'level_ground',width:1.2,depth:.476,rotation:0};
  const child={...createFixture('custom',4,4),id:'qt-above',levelId:'level_ground',x:parent.x+.42,y:parent.y+.08,width:.359,depth:.28,height:.419,placementMode:'surface' as const,supportFixtureId:parent.id};
  it('is a closed accessible disclosure in both editing and viewing without changing SVG paint order',()=>{
    for(const readOnly of [false,true]){
      const html=renderEditor(readOnly,{fixtures:[parent,child],selection:{type:'fixture',id:child.id}});
      const button=html.match(/<button[^>]*aria-label="選択什器に重なる什器を選択"[^>]*>/)?.[0]??'';
      expect(button).toContain('aria-expanded="false"');
      const panelId=button.match(/aria-controls="([^"]+)"/)?.[1];
      expect(panelId).toBeTruthy();
      expect(html).toContain(`id="${panelId}" class="fixture-overlap-panel"`);
      expect(html).toMatch(/role="region" aria-label="選択中の重なり什器" tabindex="-1" hidden=""/);
      expect(html).not.toContain('data-overlap-candidate-id');
      expect(html.indexOf('id="floorplan-editor-fixture-rft-underneath"')).toBeLessThan(html.indexOf('id="floorplan-editor-fixture-qt-above"'));
    }
  });
  it('omits disclosure for no selection, multiple selection or hidden fixture layer',()=>{
    const fixtures=[parent,child];
    const a={type:'fixture' as const,id:child.id},b={type:'fixture' as const,id:parent.id};
    expect(renderEditor(false,{fixtures,selection:null})).not.toContain('選択什器に重なる什器を選択');
    expect(renderEditor(false,{fixtures,selection:a,selections:[a,b]})).not.toContain('選択什器に重なる什器を選択');
    expect(renderEditor(false,{fixtures,selection:a,viewSettings:{...DEFAULT_VIEW_SETTINGS,layers:{...DEFAULT_VIEW_SETTINGS.layers,fixtures:false}}})).not.toContain('選択什器に重なる什器を選択');
  });
});

describe('support-aware fixture paint order',()=>{
  it('paints reparented surface fixtures after their later-created support without changing entities',()=>{
    const parent={...createFixture('counter',4,4),id:'later-counter',width:1.8,depth:.6,rotation:0};
    const child={...createFixture('custom',4,4),id:'earlier-pos',x:3.85,y:3.875,width:.3,depth:.25,height:.3,placementMode:'surface' as const,supportFixtureId:parent.id};
    const ordinary={...createFixture('chair',6,6),id:'ordinary-chair'};
    const fixtures=[child,parent,ordinary];
    const before=JSON.stringify(fixtures);
    expect(orderedPlanFixtures(fixtures).map(item=>item.id)).toEqual([parent.id,ordinary.id,child.id]);
    const markup=renderEditor(false,{fixtures,selection:{type:'fixture',id:child.id}});
    const parentRect=markup.indexOf('id="floorplan-editor-fixture-later-counter"');
    const childRect=markup.indexOf('id="floorplan-editor-fixture-earlier-pos"');
    expect(parentRect).toBeGreaterThan(-1);
    expect(childRect).toBeGreaterThan(parentRect);
    expect(markup.slice(childRect,markup.indexOf('/>',childRect))).toContain('aria-pressed="true"');
    expect(markup.slice(parentRect,markup.indexOf('/>',parentRect))).toContain('aria-pressed="false"');
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('keeps ordinary fixture order and does not promote invalid support links',()=>{
    const parent={...createFixture('counter',4,4),id:'counter'};
    const invalid={...createFixture('custom',9,9),id:'unsupported',placementMode:'surface' as const,supportFixtureId:parent.id};
    const ordinary={...createFixture('chair',6,6),id:'chair'};
    const list=[invalid,ordinary,parent];
    expect(orderedPlanFixtures(list)).toEqual(list);
    const markup=renderEditor(false,{fixtures:list,selection:{type:'fixture',id:ordinary.id}});
    const start=markup.indexOf('id="floorplan-editor-fixture-chair"');
    expect(markup.slice(start,markup.indexOf('/>',start))).toContain('aria-pressed="true"');
  });
});


describe('MEG-066 illustrative plan symbol',()=>{
  const griddle:Fixture={...createFixture('stove',2,3),id:'meg-reference',x:2,y:3,width:.6,depth:.63,height:.4,rotation:30,assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop' as Fixture['shapeKey'],placementMode:'surface'};
  function elements(markup:string,role:string){
    return [...markup.matchAll(new RegExp('<[^>]+data-role="'+role+'"[^>]*>', 'g'))].map(match=>Object.fromEntries([...match[0].matchAll(/([a-zA-Z][a-zA-Z0-9-]*)="([^"]+)"/g)].map(attribute=>[attribute[1],Number(attribute[2])])));
  }
  it('draws the exact normalized plate, rear and side guards, opening and front controls without a generic stove burner symbol',()=>{
    const before=JSON.stringify(griddle),markup=renderEditor(false,{fixtures:[griddle],initialScale:150,selection:{type:'fixture',id:griddle.id}});
    const plate=elements(markup,'fixture-meg-plate'),guard=elements(markup,'fixture-meg-guard'),opening=elements(markup,'fixture-meg-grease-opening'),control=elements(markup,'fixture-meg-control');
    expect(plate).toHaveLength(1);expect(guard).toHaveLength(3);expect(opening).toHaveLength(1);expect(control).toHaveLength(2);
    expect(plate[0].x).toBeCloseTo(2.025,10);expect(plate[0].y).toBeCloseTo(3.135,10);expect(plate[0].width).toBeCloseTo(.55,10);expect(plate[0].height).toBeCloseTo(.47,10);
    expect(guard[0].y1).toBeCloseTo(3.6075,10);expect(guard[0].y2).toBeCloseTo(3.6075,10);
    expect(guard.slice(1).map(g=>g.x1)).toEqual([expect.closeTo(2.0275,10),expect.closeTo(2.5725,10)]);
    expect(guard[1].y1).toBeCloseTo(3.135,10);expect(guard[1].y2).toBeCloseTo(3.605,10);
    expect(opening[0].x).toBeCloseTo(2.25,10);expect(opening[0].y).toBeCloseTo(3.061,10);expect(opening[0].width).toBeCloseTo(.1,10);expect(opening[0].height).toBeCloseTo(.068,10);
    expect(control.map(c=>c.cx)).toEqual([expect.closeTo(2.129,10),expect.closeTo(2.471,10)]);expect(control[0].cy).toBeCloseTo(3.016,10);expect(control[0].ry).toBeCloseTo(.009,10);
    expect(markup).toContain('rotate(30 2.3 3.315)');
    expect(JSON.stringify(griddle)).toBe(before);
  });
  it('scales reference symbols to the edited envelope, while retaining the local front orientation and hiding detail below 12 px',()=>{
    const resized={...griddle,width:1.2,depth:1.26,rotation:0};
    const markup=renderEditor(false,{fixtures:[resized],initialScale:150});
    const plate=elements(markup,'fixture-meg-plate')[0], controls=elements(markup,'fixture-meg-control');
    expect(plate.width).toBeCloseTo(1.1,10);expect(plate.height).toBeCloseTo(.94,10);
    expect(controls[0].cy).toBeCloseTo(3.032,10);expect(controls[0].rx).toBeCloseTo(.028,10);
    const tiny={...griddle,width:.05,depth:.05};
    expect(renderEditor(false,{fixtures:[tiny],initialScale:150})).not.toContain('data-role="fixture-meg-plate"');
  });
});


it('presents an authored 37.125 degree heading in accessible and selection text without changing SVG pose',()=>{
  const authored={...fixture,id:'precise-heading',rotation:37.125,x:2.1235,y:3.4567};
  const markup=renderEditor(false,{fixtures:[authored],initialScale:150,selection:{type:'fixture',id:authored.id}});
  expect(markup).toContain('回転37.125度');expect(markup).toContain('37.125°');expect(markup).toContain('rotate(37.125 ');
});

it('renders lateral showcase reference front/back in the same local geometry as A3 and omits glass thickness at normal scale',()=>{
 const s:Fixture={...createFixture('shelf',2,3),id:'lateral-ref',name:'61-830-39-2',shapeKey:'lateral-glass-showcase-closed',assetPresetId:'storeexpress-lateral-showcase-90-180',x:2,y:3,width:.954,depth:.419,height:1.8,rotation:30};
 const before=JSON.stringify(s),markup=renderEditor(false,{fixtures:[s],initialScale:150});
 const els=(role:string,text=markup)=>[...text.matchAll(new RegExp(`<[^>]+data-role="${role}"[^>]*>`,'g'))].map(m=>m[0]);const at=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 const doors=els('fixture-lateral-front-door'),back=els('fixture-lateral-black-back');expect(doors).toHaveLength(2);expect(back).toHaveLength(1);expect(els('fixture-lateral-side-glass')).toHaveLength(2);
 expect(at(doors[0]!,'y1')).toBeCloseTo(3.0125,10);expect(at(doors[1]!,'y1')).toBeCloseTo(3.0225,10);expect(at(back[0]!,'y1')).toBeCloseTo(3.3965,10);expect(at(doors[0]!,'x2')-at(doors[0]!,'x1')).toBeCloseTo(.462,10);expect(els('fixture-lateral-shelf-reference')).toHaveLength(0);
 const detail=renderEditor(false,{fixtures:[s],initialScale:400});expect(els('fixture-lateral-shelf-reference',detail)).toHaveLength(1);const shelf=els('fixture-lateral-shelf-reference',detail)[0]!;expect(at(shelf,'width')).toBeCloseTo(.898,10);expect(at(shelf,'height')).toBeCloseTo(.348,10);
 expect(renderEditor(false,{fixtures:[{...s,shapeKey:undefined,assetPresetId:undefined}],initialScale:150})).not.toContain('fixture-lateral-front-door');expect(JSON.stringify(s)).toBe(before);
});

it('uses the shared nocria pod/grille front basis without changing legacy wall aircon marks',()=>{
 const f:Fixture={...createFixture('aircon',2,3),id:'nocria-ref',name:'AS-X404R2-W',shapeKey:'aircon-wall-dual-side-pods' as Fixture['shapeKey'],assetPresetId:'fujitsu-as-x404r2',width:.798,depth:.396,height:.293,x:2,y:3,rotation:30,placementMode:'wall'};const markup=renderEditor(false,{fixtures:[f],initialScale:150});const role=(name:string)=>[...markup.matchAll(new RegExp(`<[^>]+data-role="${name}"[^>]*>`,'g'))].map(m=>m[0]);const val=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]);const pods=role('fixture-nocria-pod-seam'),grille=role('fixture-nocria-upper-grille')[0]!,front=role('fixture-nocria-front-fascia')[0]!;
 expect(pods).toHaveLength(2);expect(val(pods[1]!,'x1')-val(pods[0]!,'x1')).toBeCloseTo(.7,10);expect(val(grille,'width')).toBeCloseTo(.590,10);expect(val(grille,'height')).toBeCloseTo(.241,10);expect(val(front,'y1')).toBeCloseTo(3.028,10);expect(renderEditor(false,{fixtures:[{...f,shapeKey:'aircon-wall'}],initialScale:150})).not.toContain('fixture-nocria-pod-seam');
});

it('uses exact standalone POS preset and shared proportional tower plan marks, not old generic POS',()=>{
 const f:Fixture={...createFixture('register',2,3),id:'checkout-exact',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],width:1.7,depth:.45,height:1.38,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const tower=markup.match(/<rect[^>]*data-role="fixture-checkout-tower"[^>]*>/)?.[0]!;
 const front=markup.match(/<line[^>]*data-role="fixture-checkout-monitor-front"[^>]*>/)?.[0]!;
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(tower).toContain('data-reference-counter-top-mm="630"');expect(tower).toContain('data-reference-tower-height-mm="750"');
 expect(tower).toContain('data-reference-local="proportional-static-schematic"');expect(val(tower,'width')).toBeCloseTo(.48,10);expect(val(tower,'height')).toBeCloseTo(.17,10);
 expect(val(tower,'x')).toBeCloseTo(2.61,10);expect(val(front,'y1')).toBeCloseTo(3.14,10);expect(val(front,'x2')-val(front,'x1')).toBeCloseTo(.48,10);
 for(const old of [{...f,assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout' as Fixture['shapeKey']},{...f,assetPresetId:'teraoka-webspeeza-sl'},{...f,shapeKey:'pos-self-checkout' as Fixture['shapeKey']}])
  expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-checkout-tower');
});

it('draws MSHC body and forward ramp reference separately in the exact shared local plan basis',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'mshc-ramp',assetPresetId:'maruzen-mshc30se-ramp-reference',shapeKey:'cart-in-disinfection-cabinet-ramp-reference',width:1.35,depth:1.3,height:2,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const body=markup.match(/<rect[^>]*data-role="fixture-mshc-body"[^>]*>/)?.[0]!,ramp=markup.match(/<rect[^>]*data-role="fixture-mshc-ramp-reference"[^>]*>/)?.[0]!,front=markup.match(/<line[^>]*data-role="fixture-mshc-body-front"[^>]*>/)?.[0]!;
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(val(body,'y')).toBeCloseTo(3.3,10);expect(val(body,'height')).toBeCloseTo(1,10);expect(val(ramp,'y')).toBeCloseTo(3,10);expect(val(ramp,'height')).toBeCloseTo(.3,10);expect(val(front,'y1')).toBeCloseTo(3.3,10);
 expect(ramp).toContain('data-reference-kind="installation-example-not-standard"');expect(ramp).toContain('data-reference-rise-status="estimated"');expect(ramp).toContain('data-reference-local="proportional-static-schematic"');expect(body).toContain('data-reference-depth-mm="1000"');
 for(const old of [{...f,assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid' as const,depth:1},{...f,assetPresetId:'maruzen-mshc-30se'},{...f,shapeKey:'cabinet-solid' as const}])
  expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-mshc-ramp-reference');
});

it('draws XFX exact ID/shape cover approximation in local centered plan coordinates, not generic fixtures',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'xfx',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface',width:1.25,depth:.23,height:.05,x:2,y:3,rotation:30,placementMode:'ceiling'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const cover=markup.match(/<rect[^>]*data-role="fixture-xfx-cover-reference"[^>]*>/)?.[0]!;
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(val(cover,'x')).toBeCloseTo(2.02,10);expect(val(cover,'y')).toBeCloseTo(3.077,10);expect(val(cover,'width')).toBeCloseTo(1.21,10);expect(val(cover,'height')).toBeCloseTo(.076,10);
 expect(cover).toContain('independent-static-approximation');
 for(const old of [{...f,assetPresetId:undefined},{...f,shapeKey:'aircon-cassette-panel' as const}])
  expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-xfx-cover-reference');
});

it('QT300 base and inactive display projection share local coordinates, legacy generic has no dedicated marks',()=>{
 const f:Fixture={...createFixture('register',2,3),id:'qt',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',width:.359,depth:.28,height:.419,x:2,y:3,rotation:30,placementMode:'surface'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const base=markup.match(/<rect[^>]*data-role="fixture-qt300-base"[^>]*>/)?.[0]!,screen=markup.match(/<rect[^>]*data-role="fixture-qt300-screen-reference"[^>]*>/)?.[0]!;
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(val(base,'x')).toBeCloseTo(2.047,10);expect(val(base,'y')).toBeCloseTo(3.009,10);expect(val(base,'width')).toBeCloseTo(.265,10);expect(val(base,'height')).toBeCloseTo(.271,10);
 expect(val(screen,'x')).toBeCloseTo(2,10);expect(val(screen,'y')).toBeCloseTo(3,10);expect(val(screen,'width')).toBeCloseTo(.359,10);expect(val(screen,'height')).toBeCloseTo(.118,10);expect(screen).toContain('independent-static-approximation');
 for(const old of [{...f,assetPresetId:'toshibatec-qt300'},{...f,shapeKey:'pos-compact' as const}])expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-qt300-base');
});

it('RFT exact closed plan separates 450mm deck and 26mm non-support handle band, old MNCJ remains generic',()=>{
 const f:Fixture={...createFixture('freezer',2,3),id:'rft',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed',width:1.2,depth:.476,height:.8,x:2,y:3,rotation:30,placementMode:'floor',manufacturer:'ホシザキ',model:'RFT-120MTCJ'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const deck=markup.match(/<rect[^>]*data-role="fixture-rft-deck"[^>]*>/)?.[0]!,strip=markup.match(/<rect[^>]*data-role="fixture-rft-handle-exclusion-reference"[^>]*>/)?.[0]!;
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(val(deck,'y')).toBeCloseTo(3.026,10);expect(val(deck,'height')).toBeCloseTo(.45,10);expect(val(strip,'y')).toBeCloseTo(3,10);expect(val(strip,'height')).toBeCloseTo(.026,10);expect(markup.match(/data-role="fixture-rft-handle-reference"/g)).toHaveLength(2);
 for(const old of [{...f,assetPresetId:'hoshizaki-rft120mncj'},{...f,shapeKey:'fridge-counter' as const}])expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-rft-deck');
});

it('SAR open four-glass showcase exact plan marks distinguish inner tray and caster reference, no implied support/legacy marks',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'sar',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass',width:1.17,depth:.87,height:.83,x:2,y:3,rotation:30,placementMode:'floor',manufacturer:'パナソニック',model:'SAR-ES120FU'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 const inner=markup.match(/<rect[^>]*data-role="fixture-sar-inner-tray"[^>]*>/)?.[0]!,glass=[...markup.matchAll(/<line[^>]*data-role="fixture-sar-glass-reference"[^>]*>/g)].map(m=>m[0]),casters=[...markup.matchAll(/<ellipse[^>]*data-role="fixture-sar-caster-center-reference"[^>]*>/g)].map(m=>m[0]);
 const val=(tag:string,key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(val(inner,'x')).toBeCloseTo(2.04,10);expect(val(inner,'y')).toBeCloseTo(3.0865,10);expect(val(inner,'width')).toBeCloseTo(1.09,10);expect(val(inner,'height')).toBeCloseTo(.697,10);expect(inner).toContain('nominal-inner-tray-not-support');
 expect(glass).toHaveLength(4);expect(casters).toHaveLength(4);
 expect(Math.max(...casters.map(c=>val(c,'cx')))-Math.min(...casters.map(c=>val(c,'cx')))).toBeCloseTo(.892,10);expect(Math.max(...casters.map(c=>val(c,'cy')))-Math.min(...casters.map(c=>val(c,'cy')))).toBeCloseTo(.506,10);
 for(const old of [{...f,assetPresetId:'panasonic-sar-es120fu'},{...f,shapeKey:'showcase-island' as const}])expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-sar-inner-tray');
});

it('MGTX nominal F plan backguard and visual ring refs are distinct from legacy E',()=>{
 const base={...createFixture('stove',4,4),id:'mgtx',width:1.2,depth:.6,height:1,assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as const};
 const markup=renderEditor(false,{fixtures:[base],selection:{type:'fixture',id:base.id}});
 expect(markup.match(/data-role="fixture-mgtx-backguard"/g)).toHaveLength(1);
 expect(markup.match(/data-role="fixture-mgtx-visual-ring-large"/g)).toHaveLength(2);
 expect(markup.match(/data-role="fixture-mgtx-visual-ring-small"/g)).toHaveLength(2);
 expect(markup).toContain('実前面突出未確認');
 const legacy={...base,assetPresetId:'maruzen-mgtx-126e',shapeKey:'stove-range' as const,height:.8};
 expect(renderEditor(false,{fixtures:[legacy]})).not.toContain('fixture-mgtx-backguard');
});

 it('QT30H exact fixed18 screen approximation uses local mm; old generic has no dedicated mark',()=>{
 const f:Fixture={...createFixture('register',2,3),id:'qt30h',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18',width:.295,depth:.265,height:.142,x:2,y:3,rotation:30,placementMode:'surface'};
 const tag=renderEditor(false,{fixtures:[f],initialScale:150}).match(/<rect[^>]*data-role="fixture-qt30h-screen-reference"[^>]*>/)?.[0]!;
 const val=(key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);
 expect(tag).toContain('data-reference-tilt-deg="18"');expect(tag).toContain('independent-static-approximation');
 expect(val('x')).toBeCloseTo(2.024564,8);expect(val('y')).toBeCloseTo(3.047810687084554,8);expect(val('width')).toBeCloseTo(.245872,8);expect(val('height')).toBeCloseTo(.17537862583089148,8);
 for(const old of [{...f,assetPresetId:'toshibatec-qt30h-12'},{...f,shapeKey:'pos-flat' as const}])expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-qt30h-screen-reference');
 });

it('BILLY new explicit same-ID shelf has one authored rear board reference, not a wall anchor',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'billy',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference',width:.8,depth:.28,height:2.02,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150}),tag=markup.match(/<line[^>]*data-role="fixture-billy-back-reference"[^>]*>/)?.[0]!;
 const val=(key:string)=>Number(tag.match(new RegExp(` ${key}="([^"]+)"`))?.[1]);expect(val('x1')).toBeCloseTo(2.02,9);expect(val('x2')).toBeCloseTo(2.78,9);expect(val('y1')).toBeCloseTo(3.272,9);expect(val('y2')).toBeCloseTo(3.272,9);expect(tag).toContain('independent-rear-board-not-anchor');
 for(const old of [{...f,shapeKey:'shelf-open' as const},{...f,shapeKey:undefined}])expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-billy-back-reference');
});

it('MEHX new closed reference plan body plus handle strip only, legacy remains generic',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'mehx',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',width:1.2,depth:.632,height:.8,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-mehx-nominal-body-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-mehx-closed-handle-band-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-mehx-closed-handle-reference"/g)).toHaveLength(2);expect(markup).toContain('not-support-plane');
 const old={...f,assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid' as const,depth:.6};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-mehx-nominal-body-reference');
});

it('DAIKIN closed native plan symbol has only independent fascia/grille, old generic stays generic',()=>{
 const f:Fixture={...createFixture('aircon',2,3),id:'daikin',assetPresetId:'daikin-f40ztep-w-indoor-closed',shapeKey:'aircon-wall-closed-rounded',width:.770,depth:.233,height:.285,x:2,y:3,rotation:30,placementMode:'wall'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-daikin-closed-fascia-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-daikin-top-grille-reference"/g)).toHaveLength(1);
 const old={...f,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-daikin-top-grille-reference');
});

it('SS-U1 new portrait terminal symbol shows base and projected screen distinct, old generic stays generic',()=>{
 const f:Fixture={...createFixture('register',2,3),id:'ssu1',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',width:.237,depth:.2,height:.6575,x:2,y:3,rotation:30,placementMode:'surface'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-ssu1-base-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ssu1-screen-reference"/g)).toHaveLength(1);expect(markup).toContain('data-reference-tilt-deg="20"');
 const old={...f,assetPresetId:'toshibatec-willpos-one-ssu1',shapeKey:'pos-compact' as const,height:.658};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-ssu1-screen-reference');
});

it('BSM backguard plan marks separate bowl/board/drain center, old R and RN generic unchanged',()=>{
 const f:Fixture={...createFixture('sink',2,3),id:'bsm',assetPresetId:'maruzen-bsm1-126r-bg950',shapeKey:'sink-drainboard-right-backguard',width:1.2,depth:.6,height:.95,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});for(const role of ['backguard','bowl','drainboard'])expect(markup.match(new RegExp('data-role="fixture-bsm126r-'+role+'-reference"','g'))).toHaveLength(1);expect(markup.match(/data-role="fixture-bsm126r-drain-center-reference"/g)).toHaveLength(2);
 for(const id of ['maruzen-bsm1-126r','maruzen-bsm1-126rn']){const old={...f,assetPresetId:id,shapeKey:'sink-single' as const,height:.8};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-bsm126r-bowl-reference');}
});

it('FRBC façade projection marks are new scoped, not roof seam or door swing, old E generic unchanged',()=>{
 const f:Fixture={...createFixture('freezer',2,3),id:'frbc',assetPresetId:'fujimak-frbc121eb-closed',shapeKey:'blast-chiller-handleless-split-closed',width:.84,depth:.88,height:1.95,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-frbc-front-cap-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-frbc-facade-divider-projection-reference"/g)).toHaveLength(1);expect(markup).toContain('independent-static-facade-projection');
 const old={...f,assetPresetId:'fujimak-frbc121e',shapeKey:'fridge-vertical' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-frbc-front-cap-reference');
});

it('FOS two upper shelves share projection one outline with count2, base and uprights separate, old generic untouched',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'fos',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',shapeKey:'gondola-single-two-shelves',width:.9,depth:.47,height:1.5,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-fos-base-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-fos-upper-shelves-reference"/g)).toHaveLength(1);expect(markup).toContain('data-reference-count="2"');expect(markup.match(/data-role="fixture-fos-upright-reference"/g)).toHaveLength(2);expect(markup.match(/data-role="fixture-fos-back-reference"/g)).toHaveLength(1);
 const old={...f,assetPresetId:'rakutana-fos-900-470-1500',shapeKey:'shelf-gondola' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-fos-base-reference');
});

it('VEDBO rounded reference shape on table-only symbol, no implicit chairs or old label migration',()=>{
 const f:Fixture={...createFixture('table4',2,3),id:'vedbo',assetPresetId:'ikea-vedbo-10417456-white',shapeKey:'dining-table-rounded-splayed',width:1.6,depth:.95,height:.75,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-vedbo-rounded-top-reference"/g)).toHaveLength(1);expect(markup).toContain('independent-static-approximation');
 const old={...f,assetPresetId:'ikea-vedbo-table',shapeKey:'table-light' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-vedbo-rounded-top-reference');
});

it('TRE new plan symbol shows approximate three bowls, backguard and schematic drain crosses, old generic untouched',()=>{
 const f:Fixture={...createFixture('sink',2,3),id:'tre',assetPresetId:'tanico-tre3s120-bg1000',shapeKey:'sink-triple-backguard-open',width:1.2,depth:.6,height:1,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-tre3s-backguard-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-tre3s-bowl-reference"/g)).toHaveLength(3);expect(markup.match(/data-role="fixture-tre3s-drain-center-reference"/g)).toHaveLength(6);expect(markup).toContain('schematic-center-only');
 const old={...f,assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi' as const,height:.85};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-tre3s-bowl-reference');
});

it('BW new plan symbol separates BG and flat reference, old generic unchanged',()=>{
 const f:Fixture={...createFixture('counter',2,3),id:'bw',assetPresetId:'maruzen-bw126-bg950',shapeKey:'worktable-backguard-shelf-open',width:1.2,depth:.6,height:.95,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-bw126-backguard-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-bw126-flat-deck-reference"/g)).toHaveLength(1);expect(markup).toContain('independent-geometry-not-support');
 const old={...f,assetPresetId:'maruzen-bw126',shapeKey:'worktable-open' as const,height:.8};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-bw126-flat-deck-reference');
});

it('FT90 closed plan distinguishes body and handle strip from support, old generic unchanged',()=>{
 const f:Fixture={...createFixture('freezer',2,3),id:'ft',assetPresetId:'hoshizaki-ft90snj-handle626',shapeKey:'coldtable-single-left-unit-closed',width:.9,depth:.626,height:.8,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-ft90-body-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ft90-handle-exclusion-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ft90-handle-reference"/g)).toHaveLength(1);expect(markup).toContain('not-support-plane');
 const old={...f,assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter' as const,depth:.6};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-ft90-handle-reference');
});

describe('Selected dimension local viewport safety',()=>{
 const viewport={left:0,top:102,right:848,bottom:820};
 const fixture={left:505,top:126,right:534,bottom:174};
 const r=(left:number,top:number,width:number,height=14)=>({left,top,right:left+width,bottom:top+height});
 const moved=(original:ReturnType<typeof r>,result:ReturnType<typeof resolveSelectedFixtureLabelAnchor2D>)=>r(original.left+result.dx,original.top+result.dy,original.right-original.left,original.bottom-original.top);
 it('keeps every legal preferred anchor exactly, including the public 12px boundary',()=>{
  for(const label of [r(471,114,96),r(12,300,200),r(640,790,196)]){
   expect(resolveSelectedFixtureLabelAnchor2D(label,fixture,viewport)).toEqual({mode:'preferred',dx:0,dy:0});
  }
 });
 it('recovers the actual 9.56px AS25 top gutter and the 1440 zoom cut-off by moving locally below the fixture',()=>{
  for(const [label,f] of [[r(471,111.56,96),fixture],[r(471,40.11,96),{left:505,top:60,right:540,bottom:113}]]as const){
   const result=resolveSelectedFixtureLabelAnchor2D(label,f,viewport);const position=moved(label,result);
   expect(result.mode).toBe('bottom');expect(position.top).toBeGreaterThanOrEqual(Math.max(viewport.top+16,f.bottom+8));
   expect(position.left).toBeGreaterThanOrEqual(16);expect(position.right).toBeLessThanOrEqual(viewport.right-16);
  }
 });
 it('keeps the whole long MGTX label within a mobile viewport, using a horizontal shift only when needed',()=>{
  const use={left:0,top:220,right:320,bottom:650},f={left:255,top:265,right:300,bottom:312},label=r(160,243,235);
  const result=resolveSelectedFixtureLabelAnchor2D(label,f,use);expect(result.mode).toBe('top');
  expect(moved(label,result)).toEqual(r(69,243,235));
 });
 it('keeps a relocated AS25 measurement 8px away from existing zone cards, while preserving a safe original anchor',()=>{
  const card=r(353,175,142,63),f={left:505,top:126,right:534,bottom:174},label=r(471,111.56,96);
  const result=resolveSelectedFixtureLabelAnchor2D(label,f,viewport,[card]);
  expect(result.mode).toBe('bottom');
  const position=moved(label,result);expect(position.left).toBe(504);expect(position.left-card.right).toBe(9);
  const safe=r(471,114,96);
  expect(resolveSelectedFixtureLabelAnchor2D(safe,f,viewport,[card])).toEqual({mode:'preferred',dx:0,dy:0});
 });
 it('does not move the long MGTX warning across adjacent fixtures if its zone card blocks the bottom',()=>{
  const f={left:375,top:126,right:445,bottom:186},label=r(297,106,226);
  const blockers=[r(353,185,142,63),r(280,128,80,52),r(455,128,60,52)];
  expect(resolveSelectedFixtureLabelAnchor2D(label,f,viewport,blockers)).toEqual({mode:'hidden',dx:0,dy:0});
 });
 it('uses a side anchor only if top and bottom cannot fit',()=>{
  const use={left:0,top:100,right:320,bottom:260},f={left:155,top:112,right:180,bottom:244},label=r(118,90,96);
  const result=resolveSelectedFixtureLabelAnchor2D(label,f,use);expect(result.mode).toBe('left');
  expect(moved(label,result).right).toBe(147);
 });
 it('hides instead of displaying clipped or disconnected text when no local safe anchor exists',()=>{
  const use={left:0,top:220,right:320,bottom:260};
  for(const [label,f] of [[r(12,209,300),{left:25,top:220,right:300,bottom:260}],[r(100,12,96),{left:125,top:30,right:180,bottom:100}],[r(NaN,200,96),fixture]]as const){
   expect(resolveSelectedFixtureLabelAnchor2D(label,f,use)).toEqual({mode:'hidden',dx:0,dy:0});
  }
 });
});

describe('Selected fixture exact dimension labels',()=>{
 it('uses explicit mm and the existing 0.1mm precision without changing heading rounding',()=>{
  expect(formatSelectedFixtureDimensions({width:1.2005,depth:.6,rotation:37.125})).toBe('1200.5 × 600 mm · 37.125°');
  expect(formatSelectedFixtureDimensions({width:1.2,depth:.6,rotation:0})).toBe('1200 × 600 mm · 0°');
  expect(formatFixtureDimensionMm(NaN)).toBe('—');
  expect(formatFixtureDimensionMm(0)).toBe('—');
  expect(formatFixtureDimensionMm(-1)).toBe('—');
 });
 it('paints only selected dimension text above storefront, single-ring and complex outlines, preserving exact anchor and fit extent',()=>{
  const f:Fixture={...createFixture('stove',3,.16),id:'qa-near-shell-label',width:1.2005,depth:.6,rotation:37.125};
  const selection={type:'fixture' as const,id:f.id};
  const scale=100;
  const b=fixtureBounds(f);
  const entrance:Zone={...zones[0],id:'qa-foreground-entrance',kind:'entrance',x:2,y:project.depth-1.2,width:2,depth:1.2};
  const footprint=normalizedFootprint([{outer:rectanglePoints(0,0,project.frontage,project.depth),holes:[rectanglePoints(2,2,1,1)]}]);
  const cases=[{project,zones:[entrance],expected:'data-role="storefront-shell-outline"'},
    {project:{...project,footprint:normalizedFootprint([{outer:rectanglePoints(0,0,project.frontage,project.depth)}])},zones:[],expected:'class="shell-outline"'},
    {project:{...project,footprint},zones:[],expected:'data-role="v4-footprint-outline"'}];
  for(const mode of [false,true])for(const c of cases){
   const markup=renderEditor(mode,{project:c.project,zones:c.zones,fixtures:[f],selection,initialScale:scale});
   const label=markup.match(/<text data-role="selected-fixture-dimension-label"[^>]*>[^<]*<\/text>/g)??[];
   expect(label).toHaveLength(1);
   expect(markup.indexOf(c.expected)).toBeGreaterThanOrEqual(0);
   expect(markup.indexOf(label[0]!)).toBeGreaterThan(markup.indexOf(c.expected));
   expect(markup.indexOf('stroke="#ffd34e"')).toBeGreaterThanOrEqual(0);
   expect(markup.indexOf('stroke="#ffd34e"')).toBeLessThan(markup.indexOf(c.expected));
   expect(label[0]).toContain('data-fit-extent="true" pointer-events="none"');
   expect(label[0]).toContain(`x="${b.x+b.width/2}" y="${b.y-8/scale}"`);
   expect(label[0]).toContain('font-size="0.1"');
   expect(label[0]).toContain('stroke-width:0.03');
   expect(label[0]).toContain('1200.5 × 600 mm · 37.125°');
  }
  for(const opts of [{selection:null},{selection:{type:'fixture' as const,id:'missing'}},{selection,viewSettings:{...DEFAULT_VIEW_SETTINGS,layers:{...DEFAULT_VIEW_SETTINGS.layers,fixtures:false}}}]){
   expect(renderEditor(false,{fixtures:[f],...opts})).not.toContain('data-role="selected-fixture-dimension-label"');
  }
 });
 it('shows the same precise accessible dimensions in edit and viewing modes, preserving MGTX scope',()=>{
  const f:Fixture={...createFixture('stove',3,3),id:'qa-mgtx-label',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal',width:1.2005,depth:.6,height:1,rotation:37.125};
  const selection={type:'fixture' as const,id:f.id};
  for(const mode of [false,true]){
   const markup=renderEditor(mode,{fixtures:[f],selection});
   expect(markup).toContain('data-role="selected-fixture-dimension-label"');
   expect(markup).toContain('1200.5 × 600 mm · 37.125°');
   expect(markup).toContain('公称参考・突出未確認');
   expect(markup).toContain('幅1200.5mm、奥行600mm、回転37.125度');
   expect(markup).toContain('実前面突出未確認');
  }
 });
});

it('H80 plan marks rear panel schematic only, not anchoring or rail, old generic unchanged',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'h80',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers',width:.8,depth:.405,height:2.08,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-h80-rear-panel-reference"/g)).toHaveLength(1);expect(markup).toContain('independent-projection-not-anchor');
 const old={...f,assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-h80-rear-panel-reference');
});

describe('Overlap candidate row identification',()=>{
  const a={id:'qa-old',name:'同じ表示名',width:.237,depth:.2,height:.658,model:'legacy'};
  const b={...a,id:'qa-new',height:.6575,model:'SS-U1'};
  it('keeps sub-millimeter height and width distinct, with explicit unknown height',()=>{
    expect(formatOverlapFixtureDimensions(a)).toBe('W237 × D200 × H658 mm');
    expect(formatOverlapFixtureDimensions(b)).toBe('W237 × D200 × H657.5 mm');
    expect(formatOverlapFixtureDimensions({...b,width:1.2005,height:undefined})).toBe('W1200.5 × D200 × H— mm');
    expect(formatOverlapFixtureDimensions({...b,height:NaN})).toBe('W237 × D200 × H— mm');
    expect(overlapFixtureAriaLabel(b)).toBe('重なり候補を選択: 同じ表示名（qa-new）、幅237mm、奥行200mm、高さ657.5mm、型番SS-U1');
    expect(overlapFixtureAriaLabel({...b,height:undefined})).toContain('高さ未確認');
  });
  it('includes a model only if present and not already in the visible name',()=>{
    expect(overlapFixtureModelLabel(b)).toBe('SS-U1');
    expect(overlapFixtureModelLabel({...b,model:'  '})).toBeNull();
    expect(overlapFixtureModelLabel({...b,name:'SS-U1 terminal'})).toBeNull();
    expect(overlapFixtureModelLabel({...b,model:undefined})).toBeNull();
    expect(overlapFixtureAriaLabel({...b,name:'SS-U1 terminal'})).not.toContain('型番SS-U1');
  });
});


describe('explicit selected fixture focus',()=>{
  it('centers the actual rotated bounds in the safe area and reserves a fixed label line',()=>{
    const result=focusFixtureBounds2D({x:8,y:9,width:1.4,depth:.8},{left:16,top:100,right:304,bottom:500},184)!;
    expect(result.fits).toBe(true);
    expect(result.view.scale).toBeCloseTo(288/1.4*.8);
    expect(result.view.x+8.7*result.view.scale).toBeCloseTo(160);
    expect(result.view.y+9.4*result.view.scale).toBeCloseTo(311);
  });
  it('respects both zoom clamps without inventing tiny fixture dimensions or claiming huge bounds fit',()=>{
    const rect={left:16,top:80,right:304,bottom:500};
    const tiny=focusFixtureBounds2D({x:.02,y:.02,width:.005,depth:.003},rect)!;
    expect(tiny.view.scale).toBe(400);
    expect(tiny.fits).toBe(true);
    expect(tiny.view.scale*.005).toBe(2);
    const huge=focusFixtureBounds2D({x:-50,y:-50,width:1000,depth:1000},rect)!;
    expect(huge.view.scale).toBe(2);
    expect(huge.fits).toBe(false);
    expect(focusFixtureBounds2D({x:0,y:0,width:1,depth:1},rect,300)?.fits).toBe(false);
  });
  it('rejects invalid and narrow inputs rather than writing an invalid camera',()=>{
    const rect={left:16,top:80,right:304,bottom:500};
    expect(focusFixtureBounds2D({x:NaN,y:0,width:1,depth:1},rect)).toBeNull();
    expect(focusFixtureBounds2D({x:0,y:0,width:0,depth:1},rect)).toBeNull();
    expect(focusFixtureBounds2D({x:0,y:0,width:1,depth:1},{...rect,right:40})).toBeNull();
    expect(focusFixtureBounds2D({x:0,y:0,width:1,depth:1},{...rect,bottom:120})).toBeNull();
  });
  it('exposes only a secondary focus action for a valid single visible selection, including read-only',()=>{
    const chosen={...fixture,id:'focus-fixture',levelId:'level_ground'};
    const selected={type:'fixture' as const,id:chosen.id};
    const opts={fixtures:[chosen],selection:selected,activeLevelId:chosen.levelId};
    expect(renderEditor(false,opts)).toContain('aria-label="選択什器を拡大"');
    expect(renderEditor(false,opts)).toContain('aria-keyshortcuts="B O H Enter Escape Backspace + - 0 N P F"');
    expect(renderEditor(true,opts)).toContain('aria-label="選択什器を拡大"');
    expect(renderEditor(false,{...opts,selection:null})).not.toContain('aria-label="選択什器を拡大"');
    expect(renderEditor(false,{...opts,fixtures:[chosen,{...chosen,id:'second'}],selections:[selected,{type:'fixture',id:'second'}]})).not.toContain('aria-label="選択什器を拡大"');
    expect(renderEditor(false,{...opts,viewSettings:{...DEFAULT_VIEW_SETTINGS,layers:{...DEFAULT_VIEW_SETTINGS.layers,fixtures:false}}})).not.toContain('aria-label="選択什器を拡大"');
  });
});

it('6H exact standalone plan top deck and four posts, old W940 generic unchanged',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'sixh',assetPresetId:'okamura-6h75lg-za75-single1240',shapeKey:'rack-five-level-open-medium',width:1.24,depth:.45,height:2.1,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-6h-top-deck-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-6h-post-reference"/g)).toHaveLength(4);expect(markup).toContain('independent-geometry-not-support');
 const old={...f,assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open' as const,width:.94};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-6h-post-reference');
});

it('EPD closed glass plan staged geometry and static off light, old generic unchanged',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'epd',assetPresetId:'chiyoda-epd0945c-m-closed',shapeKey:'frameless-glass-counter-closed',width:.9,depth:.45,height:.9,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-epd-stage-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-epd-glass-reference"/g)).toHaveLength(5);expect(markup.match(/data-role="fixture-epd-off-light-bar-reference"/g)).toHaveLength(1);expect(markup).toContain('independent-geometry-not-support');expect(markup).toContain('static-off');
 const old={...f,assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass' as const};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-epd-glass-reference');
});

it('BYFP room-visible projection intake and four outlets, not hidden AC or legacy generic',()=>{
 const f:Fixture={...createFixture('aircon',2,3),id:'byfp',assetPresetId:'daikin-byfp56d-visible8',shapeKey:'ceiling-cassette-compact-panel-visible',width:.62,depth:.62,height:.008,x:2,y:3,rotation:30,placementMode:'ceiling'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-byfp-intake-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-byfp-outlet-reference"/g)).toHaveLength(4);expect(markup).toContain('independent-visible-projection');
 const old={...f,assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette' as const,width:.71,depth:.78,height:.256};expect(renderEditor(false,{fixtures:[old],initialScale:150})).not.toContain('fixture-byfp-outlet-reference');
});

it('ZAP standalone base-only projection omits upper shelves and old/edited generic',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'zap',assetPresetId:'zap-a25706-single-mesh-925515',shapeKey:'gondola-single-mesh-base',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',width:.925,depth:.515,height:1.2,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-zap-stage-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-zap-price-rail-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-zap-post-reference"/g)).toHaveLength(2);expect(markup.match(/data-role="fixture-zap-mesh-reference"/g)).toHaveLength(1);expect(markup).not.toContain('fixture-zap-upper');
 for(const g of [{...f,width:.9},{...f,assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola' as const}])expect(renderEditor(false,{fixtures:[g],initialScale:150})).not.toContain('fixture-zap-stage-reference');
});

it('AGV exact 474.5 closed envelope exposes three schematic glass projections and one non-optical rear only',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'agv',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',width:.423,depth:.4745,height:1.378,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup.match(/data-role="fixture-agv-body-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-agv-handle-exclusion-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-agv-handle-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-agv-glass-reference"/g)).toHaveLength(3);expect(markup.match(/data-role="fixture-agv-opaque-rear-reference"/g)).toHaveLength(1);
 for(const g of [{...f,depth:.475},{...f,assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass' as const}])expect(renderEditor(false,{fixtures:[g],initialScale:150})).not.toContain('fixture-agv-body-reference');
});

it('SSC fixed-reference plan marks require exact full grounded envelope, no marks on edited/unsupported',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'ssc',assetPresetId:'maruzen-ssc05msd-fixed740625715',shapeKey:'combi-oven-static-glass-closed',manufacturer:'マルゼン',model:'SSC-05MSD',width:.74,depth:.625,height:.715,x:2,y:3,rotation:30,placementMode:'surface',supportFixtureId:'desk'};
 const desk:Fixture={...createFixture('counter',1,2),id:'desk',levelId:f.levelId,x:1.5,y:2.5,width:1.8,depth:1.8,height:.8,rotation:0,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[desk,f],initialScale:150});expect(markup.match(/data-role="fixture-ssc-body-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ssc-handle-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ssc-valve-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-ssc-top-cap-reference"/g)).toHaveLength(2);
 for(const g of [{...f,depth:.6255},{...f,supportFixtureId:undefined},{...f,assetPresetId:'hoshizaki-mic3a-min403',shapeKey:'combi-oven-closed' as const}])expect(renderEditor(false,{fixtures:[desk,g],initialScale:150})).not.toContain('fixture-ssc-body-reference');
});

it('Cimbali fixed shown handle plan marks require exact whole grounded envelope',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'cimbali',assetPresetId:'cimbali-m26dt2cptts-handle600',shapeKey:'espresso-two-group-static',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',width:.604,depth:.6,height:.558,x:2,y:3,rotation:30,placementMode:'surface',supportFixtureId:'desk'};
 const desk:Fixture={...createFixture('counter',1,2),id:'desk',levelId:f.levelId,x:1.5,y:2.5,width:1.8,depth:1.8,height:.8,rotation:0,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[desk,f],initialScale:150});expect(markup.match(/data-role="fixture-cimbali-body-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-cimbali-handle-reference"/g)).toHaveLength(2);expect(markup.match(/data-role="fixture-cimbali-cup-table-reference"/g)).toHaveLength(1);expect(markup.match(/data-role="fixture-cimbali-cup-rail-reference"/g)).toHaveLength(2);
 for(const g of [{...f,depth:.6005},{...f,supportFixtureId:undefined},{...f,assetPresetId:'hoshizaki-mic3a-min403',shapeKey:'combi-oven-closed' as const}])expect(renderEditor(false,{fixtures:[desk,g],initialScale:150})).not.toContain('fixture-cimbali-body-reference');
});

it('KALLAX upright plan shows only footprint, not hidden eight-bay or anchor detail',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'kallax',assetPresetId:'ikea-kallax-20351884-white-upright',shapeKey:'shelf-cube-eight-open-upright',manufacturer:'IKEA',model:'KALLAX 203.518.84',width:.765,depth:.39,height:1.465,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});expect(markup).not.toContain('fixture-billy-back-reference');expect(markup).not.toContain('fixture-fos-base-reference');expect(markup).not.toContain('fixture-kallax-bay-reference');expect(markup).not.toContain('fixture-kallax-anchor-reference');
});

it('wire wagon plan shows one schematic lowest shelf, not wire pitch or support; exact family only',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'wagon',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',width:.6,depth:.45,height:.86,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 expect(markup.match(/data-role="fixture-wirewagon-shelf-reference"/g)).toHaveLength(1);
 expect(markup.match(/data-role="fixture-wirewagon-schematic-wire"/g)).toHaveLength(10);
 expect(markup).toContain('schematic-lowest-shelf-projection-not-wire-spacing');
 for(const g of [{...f,depth:.4505},{...f,placementMode:'surface' as const},{...f,assetPresetId:undefined},{...f,manufacturer:'other'},{...f,shapeKey:'shelf-open' as const}])expect(renderEditor(false,{fixtures:[g],initialScale:150})).not.toContain('fixture-wirewagon-shelf-reference');
});

it('JCMC exact closed lid and two static rear hinge projections; no hidden interior or supports',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'jcmc',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',manufacturer:'JCM',model:'JCMC-310',width:1.104,depth:.743,height:.852,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 expect(markup.match(/data-role="fixture-jcmc-lid-reference"/g)).toHaveLength(1);
 expect(markup.match(/data-role="fixture-jcmc-hinge-reference"/g)).toHaveLength(2);
 expect(markup).toContain('opaque-closed-not-support');expect(markup).toContain('static-approximate');
 for(const g of [{...f,depth:.7435},{...f,placementMode:'surface' as const},{...f,assetPresetId:undefined},{...f,manufacturer:'other'},{...f,shapeKey:'fridge-counter' as const}])expect(renderEditor(false,{fixtures:[g],initialScale:150})).not.toContain('fixture-jcmc-lid-reference');
});

it('net basket stand shows one co-spatial three-basket schematic, seven wires and four stationary feet only when exact',()=>{
 const f:Fixture={...createFixture('shelf',2,3),id:'basket-stand',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',width:.32,depth:.345,height:.9,x:2,y:3,rotation:30,placementMode:'floor'};
 const markup=renderEditor(false,{fixtures:[f],initialScale:150});
 expect(markup.match(/data-role="fixture-netbasket-projection-reference"/g)).toHaveLength(1);
 expect(markup.match(/data-role="fixture-netbasket-schematic-wire"/g)).toHaveLength(7);
 expect(markup.match(/data-role="fixture-netbasket-foot-reference"/g)).toHaveLength(4);
 expect(markup).toContain('data-basket-count="3"');expect(markup).toContain('schematic-overlapping-three-baskets');
 for(const g of [{...f,depth:.3455},{...f,placementMode:'surface' as const},{...f,assetPresetId:undefined},{...f,model:'other'},{...f,shapeKey:'shelf-open' as const}])expect(renderEditor(false,{fixtures:[g],initialScale:150})).not.toContain('fixture-netbasket-projection-reference');
});

it('uses the same precise zone label, annotation metadata and accessible dimension at design and overview scales',()=>{
  const kitchen:Zone={...zones[0]!,id:'precise-kitchen-zone',name:'厨房',kind:'kitchen',x:0.5,y:0.5,width:7.6,depth:2.75,polygon:undefined};
  for(const readOnly of [false,true])for(const initialScale of [58,15]){
    const before=JSON.stringify(kitchen);
    const markup=renderEditor(readOnly,{zones:[kitchen],fixtures:[],obstacles:[],initialScale});
    expect(markup).toContain('7.6×2.75m');
    expect(markup).toMatch(/aria-label="ゾーン 厨房、[^"]*7\.6×2\.75m[^"]*"/);
    const metadata=markup.match(/<metadata data-role="zone-annotation-index">([\s\S]*?)<\/metadata>/)?.[1];
    expect(metadata).toContain('7.6×2.75m');expect(metadata).not.toContain('7.6×2.8');
    expect(markup).not.toContain('7.6×2.8');
    if(initialScale===58)expect(markup).toContain('data-source-detail="20.9㎡ 7.6×2.75m"');
    expect(JSON.stringify(kitchen)).toBe(before);
  }
  const precise={...kitchen,width:7.6001,depth:2.7501};
  const exact=renderEditor(false,{zones:[precise],fixtures:[],obstacles:[],initialScale:58});
  expect(exact).toContain('data-source-detail="20.9㎡ 7.6001×2.7501m"');
});

it('recovers actual bakery checkout card to compact kind without moving a previously legal kitchen label',()=>{
 const reg:Zone={...zones[0]!,id:'z2',name:'レジ z2',kind:'checkout',x:0,y:5.1,width:3.9,depth:1,polygon:undefined};
 const kitchen:Zone={...zones[0]!,id:'z1',name:'厨房 z1',kind:'kitchen',x:0,y:0,width:8,depth:5.1,polygon:undefined};
 const shop={...project,frontage:8,depth:12};
 const a={...createFixture('counter',1,5),id:'counter-1',x:.35,y:5.2,width:1.2,depth:.6,rotation:0};
 const b={...a,id:'counter-2',x:1.65};
 const opts={project:shop,fixtures:[a,b],obstacles:[],initialScale:50,selection:null};
 const before=JSON.stringify([reg,kitchen,a,b]);
 const baseline=renderEditor(false,{...opts,zones:[kitchen]});
 const rendered=renderEditor(false,{...opts,zones:[kitchen,reg]});
 const tag=(m:string,id:string)=>m.match(new RegExp('<g[^>]*data-zone-label="'+id+'"[^>]*>'))?.[0]??'';
 expect(tag(rendered,'z1')).toBe(tag(baseline,'z1'));
 const t=tag(rendered,'z2');
 expect(t).toContain('data-label-mode="compact-kind"');expect(t).toContain('data-collision-search="edge"');
 expect(t).toMatch(/data-screen-font-px="[^"]+" data-label-mode="compact-kind" data-collision-search="edge"/);
 expect(t).toContain('data-source-detail="3.9㎡ 3.9×1m"');expect(t).toContain('data-source-label="レジ z2"');
 const x=Number(t.match(/data-label-x="([^"]+)"/)?.[1]),w=Number(t.match(/data-label-width="([^"]+)"/)?.[1]);
 expect(x).toBeGreaterThanOrEqual(3.01);expect(x+w).toBeLessThanOrEqual(3.9);
 expect(rendered).toMatch(/aria-label="ゾーン レジ z2、3\.9㎡、3\.9×1m"/);
 expect(JSON.stringify([reg,kitchen,a,b])).toBe(before);
});
it('suppresses an impossible overlapping label without deleting exact metadata or accessible zone name',()=>{
 const z:Zone={...zones[0]!,id:'blocked-zone',name:'厨房',kind:'kitchen',x:1,y:1,width:2,depth:1,polygon:undefined};
 const covered={...createFixture('counter',2,2),id:'cover',x:1,y:1,width:2,depth:1,rotation:0};
 const m=renderEditor(false,{zones:[z],fixtures:[covered],obstacles:[],initialScale:58});
 expect(m).not.toContain('data-zone-label="blocked-zone"');expect(m).toContain('data-collision-suppressed-zone-label-count="1"');
 expect(m).toContain('collision-no-clear-marker');expect(m).toMatch(/aria-label="ゾーン 厨房、2\.0㎡、2×1m"/);
});

it('keeps a shallow unobstructed overview entrance marker despite legacy zone-edge protrusion',()=>{
 const entrance:Zone={...zones[0]!,id:'shallow-entry',name:'出入口 z4',kind:'entrance',x:3.4,y:11,width:2.2,depth:1,polygon:undefined};
 const m=renderEditor(false,{project:{...project,frontage:8,depth:12},zones:[entrance],fixtures:[],obstacles:[],initialScale:22,selection:null});
 const tag=m.match(/<g[^>]*data-zone-label="shallow-entry"[^>]*>/)?.[0]??'';
 expect(tag).toContain('data-source-label="出入口 z4"');expect(tag).toContain('data-screen-font-px=');expect(tag).not.toContain('data-label-mode=');expect(tag).not.toContain('data-collision-search=');
 expect(m).toContain('>入口</text>');
});

it('BS096 exact plan marks one vs two distinct bowls and drain crosses; mismatch never generic bowl',()=>{
 const a:Fixture={...createFixture('sink',2,3),id:'bs1',assetPresetId:'maruzen-bs1096-bg950',shapeKey:'sink-single-bg950-reference',manufacturer:'マルゼン',model:'BS1-096',width:.9,depth:.6,height:.95,rotation:0,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'bs2',assetPresetId:'maruzen-bs2096-bg950',shapeKey:'sink-double-bg950-reference',model:'BS2-096',rotation:180};
 for(const [f,n] of [[a,1],[b,2]] as const){
  const markup=renderEditor(false,{fixtures:[f],initialScale:150});
  expect(markup.match(/data-role="fixture-bs096-backguard-reference"/g)).toHaveLength(1);
  expect(markup.match(/data-role="fixture-bs096-bowl-reference"/g)).toHaveLength(n);
  expect(markup.match(/data-role="fixture-bs096-drain-center-reference"/g)).toHaveLength(n*2);
  expect(renderEditor(false,{fixtures:[{...f,model:'WRONG'}],initialScale:150})).not.toContain('fixture-bs096-bowl-reference');
 }
});

it('SAR350 exact 2D marks show two side panes, one rear, one shared projection; invalid does not display generic refrigerator',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'sar350',assetPresetId:'panasonic-sar350tvc-open-three-shelf-glass-sides',shapeKey:SAR350TVC_SHAPE,manufacturer:'パナソニック',model:'SAR-350TVC',width:.89,depth:.6,height:1.5,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const m=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});
  expect(m.match(/data-role="fixture-sar350-side-glass-reference"/g)).toHaveLength(2);expect(m.match(/data-role="fixture-sar350-rear-band-reference"/g)).toHaveLength(1);expect(m.match(/data-role="fixture-sar350-shelf-projection-reference"/g)).toHaveLength(1);expect(m).toContain('data-reference-shelf-count="3"');
 }
 const bad=renderEditor(false,{fixtures:[{...f,model:'SAR-ES120FU'}],initialScale:150});expect(bad).not.toContain('fixture-sar350-side-glass-reference');
});

it('KZ board exact 2D stage marks two/one, distinct solid panel only; invalid excludes dedicated marks',()=>{
 const a:Fixture={...createFixture('shelf',2,3),id:'board-double',assetPresetId:'storeexpress-61-535-29-1-black-board-double',shapeKey:'gondola-double-board-empty-static',manufacturer:'ストア・エキスプレス',model:'61-535-29-1',width:1.226,depth:.876,height:1.2,rotation:90,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'board-single',assetPresetId:'storeexpress-61-26-5-1-white-board-single',shapeKey:'gondola-single-board-empty-static',model:'61-26-5-1',width:.926,depth:.478};
 for(const [f,n]of [[a,2],[b,1]]as const)for(const rotation of [0,90,37.125]){
  const m=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});expect(m.match(/data-role="fixture-kz-board-stage-reference"/g)).toHaveLength(n);expect(m.match(/data-role="fixture-kz-board-solid-panel-reference"/g)).toHaveLength(1);expect(m.match(/data-role="fixture-kz-board-post-reference"/g)).toHaveLength(2);
  expect(renderEditor(false,{fixtures:[{...f,model:'WRONG'}],initialScale:150})).not.toContain('fixture-kz-board-stage-reference');
 }
});


it('KZ board only exact black glyph receives light contrast, white and invalid do not',()=>{
 const a:Fixture={...createFixture('shelf',2,3),id:'board-black-contrast',assetPresetId:'storeexpress-61-535-29-1-black-board-double',shapeKey:'gondola-double-board-empty-static',manufacturer:'ストア・エキスプレス',model:'61-535-29-1',width:1.226,depth:.876,height:1.2,rotation:90,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'board-white-control',assetPresetId:'storeexpress-61-26-5-1-white-board-single',shapeKey:'gondola-single-board-empty-static',model:'61-26-5-1',width:.926,depth:.478};
 const m=renderEditor(false,{fixtures:[a],initialScale:150});expect(m).toContain('stroke="#e4e9df"');expect(m.match(/data-role="fixture-kz-board-stage-reference"/g)).toHaveLength(2);
 expect(renderEditor(false,{fixtures:[b],initialScale:150})).not.toContain('stroke="#e4e9df"');
 expect(renderEditor(false,{fixtures:[{...a,model:'WRONG'}],initialScale:150})).not.toContain('stroke="#e4e9df"');
});

it('TRE WT90/150NB exact markers show top only, not occluded lower panels',()=>{
 const a:Fixture={...createFixture('counter',2,3),id:'tre90',assetPresetId:'tanico-tre-wt90nb',shapeKey:'worktable-no-backguard-removable-slat-reference',manufacturer:'タニコー',model:'TRE-WT-90NB',width:.9,depth:.6,height:.85,rotation:0,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'tre150',assetPresetId:'tanico-tre-wt150nb',model:'TRE-WT-150NB',width:1.5};
 for(const f of [a,b])for(const rotation of [0,180,37.125]){
  const m=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});expect(m.match(/data-role="fixture-tre-nb-top-reference"/g)).toHaveLength(1);expect(m).not.toContain('fixture-tre-nb-hidden-panel');
  expect(renderEditor(false,{fixtures:[{...f,model:'TRE-WT-180NB'}],initialScale:150})).not.toContain('fixture-tre-nb-top-reference');
 }
});

it('HR120BT exact plan shows nominal body and fixed 33 mm grip strip, no open door',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'hr120bt',assetPresetId:'hoshizaki-hr120bt-handle683',shapeKey:'fridge-four-door-single-refrigerator-closed',manufacturer:'ホシザキ',model:'HR-120BT',width:1.2,depth:.683,height:1.91,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const m=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});expect(m.match(/data-role="fixture-hr120bt-nominal-body-reference"/g)).toHaveLength(1);expect(m.match(/data-role="fixture-hr120bt-handle-strip-reference"/g)).toHaveLength(1);expect(m).not.toContain('fixture-hr120bt-open-door');
  expect(renderEditor(false,{fixtures:[{...f,model:'HRF-120BT3'}],initialScale:150})).not.toContain('fixture-hr120bt-nominal-body-reference');
 }
});

it('MRYCL06 six approximate CLOSED cover marks only for exact static reference',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'mrycl06',assetPresetId:'maruzen-mrycl06-fixed-lift1190',shapeKey:'noodle-boiler-auto-lift-closed-shutter-reference',manufacturer:'マルゼン',model:'MRY-CL06',width:.6,depth:.7,height:1.19,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const s=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});expect(s.match(/data-role="fixture-mrycl06-closed-shutter-reference"/g)).toHaveLength(6);
  expect(renderEditor(false,{fixtures:[{...f,height:.8}],initialScale:150})).not.toContain('fixture-mrycl06-closed-shutter-reference');
  expect(s).not.toContain('fixture-mrycl06-open-shutter');
 }
});

it('MBK4 exact plan shows concealed divider only; no visible rail or support',()=>{
 const f:Fixture={...createFixture('custom',2,3),id:'mbk4',assetPresetId:'maruzen-mbk4-stand770645850',shapeKey:'stand-seven-rail-open-bay-reference',manufacturer:'マルゼン',model:'MBK-4',width:.77,depth:.645,height:.85,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const s=renderEditor(false,{fixtures:[{...f,rotation}],initialScale:150});expect(s.match(/data-role="fixture-mbk4-hidden-divider-reference"/g)).toHaveLength(1);
  expect(renderEditor(false,{fixtures:[{...f,height:1.41}],initialScale:150})).not.toContain('fixture-mbk4-hidden-divider-reference');
  expect(s).toContain('data-reference-kind="occluded-under-top"');expect(s).not.toContain('fixture-mbk4-visible-rail');
 }
});

it('MRS-060 Editor2D front strip and closed door follow upper local notch, rear projection opposite, all rotations',()=>{
 const f:Fixture={...createFixture('fridge',2,3),id:'mrs060-axis',assetPresetId:'galilei-mrs060fwsr2-15-closed-rear7435-reference',shapeKey:'freezer-single-glass-door-six-shelf-closed-reference',manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',sourceUrl:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',width:.602,depth:.7435,height:1.5,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,90,180,37.125]){
  const q={...f,rotation},markup=renderEditor(false,{fixtures:[q],initialScale:150});
  const attr=(role:string,key:string)=>{const node=markup.match(new RegExp('<(?:rect|line)[^>]*data-role="'+role+'"[^>]*>'))?.[0];expect(node).toBeTruthy();return Number(node!.match(new RegExp('(?:^| )'+key+'="([^"]+)"'))?.[1]);};
  const front='fixture-mrs060-front-strip-reference',body='fixture-mrs060-nominal-body-reference',rear='fixture-mrs060-rear-strip-reference',door='fixture-mrs060-door-reference';
  expect(attr(front,'y')).toBeCloseTo(q.y,8);expect(attr(front,'height')).toBeCloseTo(.0935,8);expect(attr(body,'y')).toBeCloseTo(q.y+.0935,8);expect(attr(body,'height')).toBeCloseTo(.6,8);expect(attr(rear,'y')).toBeCloseTo(q.y+.6935,8);expect(attr(rear,'height')).toBeCloseTo(.05,8);expect(attr(door,'y1')).toBeCloseTo(q.y+.046,8);
  const cx=q.x+q.width/2,cy=q.y+q.depth/2;expect(markup).toContain('transform="rotate('+rotation+' '+cx+' '+cy+')"');
  const notch=markup.match(/<line[^>]*stroke="#ffffff"[^>]*stroke-opacity="0.75"[^>]*>/g)?.find(x=>x.includes('y1="'+(q.y+.06)+'"'));expect(notch).toBeTruthy();
  const rect=markup.match(/<rect[^>]*data-editor-entity="fixture"[^>]*>/)?.[0];expect(rect).toContain('width="0.602"');expect(rect).toContain('height="0.7435"');expect(markup).not.toContain('fixture-mrs060-shelf-reference');
 }
});
