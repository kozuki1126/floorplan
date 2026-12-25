import {SAR350TVC_SHAPE} from './fixturePlacement';
import { describe, expect, it } from 'vitest';
import { generateZones } from '../data/templates';
import type { Ceiling, Fixture, FloorplanDocument, Level, Opening, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import { fixtureBounds, orientedSegmentRect, polygonBounds, polygonDistance, polygonIntersectionArea } from './geometry';
import { normalizeFacadeSpecification } from './facadeSettings';
import { makeDocument } from './storage';
import {planWallFixturePlacement} from './fixturePlacement';
import { buildPlanSvg, resolvePlanDrawingScale } from './planSvg';
import { grayscalePlanPreview } from './planGrayPreview';
import { parseSvg } from './svgCanvasRenderer';
import { splitOverallDimensionsForPdf } from './planPdfVectorDimensions';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { resolveVerticalPlanGeometryMm } from './verticalPlanGeometry2D';

const LEVEL_ID = 'level_ground';
const EXTERIOR_TEST_ROW_GAP_PX = 22;

const project: StoreProject = {
  id: 'project',
  name: '旗艦店 <計画>',
  storeType: 'retail',
  frontage: 10,
  depth: 8,
  ceilingHeight: 3.2,
  floorElevation: 0,
  floorFinish: 'oak',
  expectedCustomers: 500,
  staffCount: 8,
  budgetYen: 10_000_000,
  aisleWidth: 1.2,
  notes: '',
};

const zone: Zone = {
  id: 'zone',
  name: '売場',
  kind: 'sales',
  levelId: LEVEL_ID,
  x: 0,
  y: 0,
  width: 5,
  depth: 4,
  color: '" onload="alert(1)',
  locked: false,
  required: true,
  notes: '',
};

const fixture: Fixture = {
  id: 'fixture',
  name: '回転什器',
  kind: 'shelf',
  levelId: LEVEL_ID,
  x: 1,
  y: 2,
  width: 2,
  depth: 1,
  height: 1.4,
  rotation: 37,
  color: '#123456',
  phase: 'demolish',
  locked: false,
};

function floorplan(overrides: Partial<FloorplanDocument> = {}): FloorplanDocument {
  return { ...makeDocument(project, [zone], [fixture], []), ...overrides };
}


// Internal drawing contract, not a JIS conformity assertion.
function auditOverallPrintDimensions(svg: string, expected: { frontage: number; depth: number }): string[] {
  const issues: string[] = [];
  const attr = (tag: string, key: string) => tag.match(new RegExp(`(?:^|\\s)${key}="([^"]*)"`))?.[1];
  const numeric = (tag: string, key: string): number => {
    const value = attr(tag, key);
    return value && value.trim() !== '' ? Number(value) : NaN;
  };
  const oneRole = (element: 'text' | 'line', role: string) => {
    const tags = Array.from(svg.matchAll(new RegExp(`<${element}\\b[^>]*>`, 'g')), (m) => m[0])
      .filter((t) => attr(t, "data-role") === role);
    if (tags.length !== 1) issues.push(role + ': cardinality');
    return tags.length === 1 ? tags[0] : undefined;
  };
  const root = svg.match(/<svg\b[^>]*>/)?.[0] ?? '';
  if (attr(root, 'width') !== '420mm' || attr(root, 'height') !== '297mm' || attr(root, 'viewBox') !== '0 0 1400 990') return ['sheet geometry'];
  const denominator = numeric(root, 'data-scale-denominator');
  if (attr(root, 'data-scale-mode') !== 'jis' || !Number.isFinite(denominator) || denominator <= 0 || attr(root, 'data-scale-label') !== `1:${denominator}`) return ['scaled profile'];
  const mmPerSvg = 420 / 1400;
  for (const axis of ['frontage', 'depth'] as const) {
    const role = `${axis}-dimension`;
    const tt = oneRole('text', role);
    const line = oneRole('line', role + '-line');
    if (tt) {
      if (attr(tt, 'data-dimension-unit') !== 'mm' || numeric(tt, 'data-dimension-value-mm') !== expected[axis]) issues.push(role+': dimension metadata');
      const start = svg.indexOf(tt) + tt.length, end = svg.indexOf('</text>', start);
      const label = axis === 'frontage' ? '外形幅' : '外形奥行';
      if (end < 0 || svg.slice(start, end) !== `${label} ${expected[axis]}`) issues.push(role + ': visible dimension');
      const size = numeric(tt, 'font-size') * mmPerSvg;
      if (!Number.isFinite(size) || size < 4 - 1e-9) issues.push(role + ': declared font size');
    }
    if (line) {
      const dx = numeric(line, 'x2') - numeric(line, 'x1'), dy = numeric(line, 'y2') - numeric(line, 'y1');
      const span = Math.hypot(dx,dy)*mmPerSvg;
      if (!Number.isFinite(span) || Math.abs(span - expected[axis] / denominator) > .1) issues.push(role + ': printed span');
      if (Math.abs(axis === 'frontage' ? dy : dx) > 1e-6) issues.push(role + ': orientation');
    }
  }
  return issues;
}

describe('A3 overall-dimension print contract', () => {
  const expected = { frontage: 10_000, depth: 8_000 };
  it('checks physical scale, explicit font size, and visible mm values', () => {
    expect(auditOverallPrintDimensions(buildPlanSvg(floorplan()), expected)).toEqual([]);
  });
  it('detects undersized lettering and misleading labels', () => {
    const svg = buildPlanSvg(floorplan());
    const small = svg.replace(/(<text data-role="frontage-dimension"[^>]*?font-size=")[^"]+/, (_all, prefix: string) => prefix + '9.5');
    expect(small).not.toBe(svg);
    expect(auditOverallPrintDimensions(small, expected)).toContain('frontage-dimension: declared font size');
    expect(auditOverallPrintDimensions(svg.replace('外形幅 10000</text>', '外形幅 9999</text>'), expected)).toContain('frontage-dimension: visible dimension');
  });
  it('detects broken scale and line span', () => {
    const svg = buildPlanSvg(floorplan());
    const shortened = svg.replace(/(<line data-role="frontage-dimension-line"[^>]*?x2=")([^"]+)/, (_all, prefix: string, x2: string) => prefix + (Number(x2)-10));
    expect(shortened).not.toBe(svg);
    expect(auditOverallPrintDimensions(shortened, expected)).toContain('frontage-dimension: printed span');
    expect(auditOverallPrintDimensions(buildPlanSvg(floorplan(), {drawingScaleMode:'fit'}), expected)).toContain('scaled profile');
  });
});

interface SvgRectMeta { x: number; y: number; width: number; depth: number }

function overlapArea(a: SvgRectMeta, b: SvgRectMeta): number {
  return Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
    * Math.max(0, Math.min(a.y + a.depth, b.y + b.depth) - Math.max(a.y, b.y));
}

function rectDistance(a: SvgRectMeta, b: SvgRectMeta): number {
  const dx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), 0);
  const dy = Math.max(b.y - (a.y + a.depth), a.y - (b.y + b.depth), 0);
  return Math.hypot(dx, dy);
}

function decodeSvgEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function normalizeScheduleText(value: string): string {
  return decodeSvgEntities(value).replace(/\s+/gu, ' ').trim();
}

function auditScheduleTextWidth(text: string, fontSize = 12.5): number {
  return Array.from(text).reduce((width, glyph) => {
    if (glyph === ' ' || glyph === '\t') return width + fontSize * 0.34;
    if (glyph === '\u3000') return width + fontSize;
    if (/^[A-Z0-9]$/.test(glyph)) return width + fontSize * 0.64;
    if (/^[a-z]$/.test(glyph)) return width + fontSize * 0.56;
    if (/^[.,:;!?'"`|/\\()\[\]{}+\-=]$/.test(glyph)) return width + fontSize * 0.38;
    if (/^[\u0020-\u007e]$/.test(glyph)) return width + fontSize * 0.68;
    return width + fontSize;
  }, 0);
}

function segmentIntersectsRect(start: { x: number; y: number }, end: { x: number; y: number }, rect: SvgRectMeta): boolean {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let lower = 0;
  let upper = 1;
  for (const [direction, distance] of [
    [-dx, start.x - rect.x],
    [dx, rect.x + rect.width - start.x],
    [-dy, start.y - rect.y],
    [dy, rect.y + rect.depth - start.y],
  ] as Array<[number, number]>) {
    if (Math.abs(direction) < 1e-9) {
      if (distance < 0) return false;
      continue;
    }
    const ratio = distance / direction;
    if (direction < 0) lower = Math.max(lower, ratio);
    else upper = Math.min(upper, ratio);
    if (lower > upper) return false;
  }
  return lower <= upper;
}

describe('plan SVG export', () => {
  it('preserves true rotated fixture footprints and print metadata', () => {
    const document = floorplan();
    const svg = buildPlanSvg(document);
    expect(svg).toContain('width="420mm" height="297mm"');
    expect(svg).toContain('data-sheet-size="A3-landscape"');
    expect(svg).toContain('data-drafting-profile="jis-aligned"');
    expect(svg).toContain('data-drawing-profile="a3-jis-plan"');
    expect(svg).toContain('data-project-id="project"');
    expect(svg).toContain(`data-level-id="${LEVEL_ID}"`);
    expect(svg).toContain('data-drawing-number="FP-01"');
    expect(svg).toContain('data-schema-version="4"');
    expect(svg).toContain(`data-document-revision="${document.updatedAt}"`);
    expect(svg).toContain(`data-drawing-identity="floorplan:project:level:${LEVEL_ID}:profile:a3-jis-plan"`);
    expect(svg).toContain('data-scale-mode="jis"');
    expect(svg).toContain('data-scale-denominator="50"');
    expect(svg).toContain('data-scale-label="1:50"');
    expect(svg).toContain('data-dimension-unit="mm"');
    expect(svg).toContain('JIS A 0150:1999');
    expect(svg).toContain('JIS B 0001:2019 (mechanical drafting scope only)');
    expect(svg).toContain('conformityClaim&quot;:&quot;not-certified');
    expect(svg).toContain('projectId&quot;:&quot;project');
    expect(svg).toContain(`levelId&quot;:&quot;${LEVEL_ID}`);
    expect(svg).toContain('drawingNumber&quot;:&quot;FP-01');
    expect(svg).toContain('schemaVersion&quot;:4');
    expect(svg).toContain(`revision&quot;:&quot;${document.updatedAt}`);
    expect(svg).toContain('<title>旗艦店 &lt;計画&gt; 2D平面図</title>');
    expect(svg).toContain('clip-path="url(#plan-shell-clip)"');
    expect(svg).toMatch(/<polygon points="[^"]+" fill="#123456"[^>]+stroke-dasharray="7 4"/);
    expect(svg).not.toMatch(/<rect[^>]+fill="#123456"/);
    expect(svg).toContain('transform="rotate(37 ');
    expect(svg).toContain('data-role="scale-bar"');
    expect(svg).toContain('縮尺バー');
    expect(svg).toContain('>5m</text>');
    expect(svg.indexOf('fill="#123456"')).toBeLessThan(svg.indexOf('data-zone-label="1"'));
    expect(svg).toContain('data-role="frontage-dimension" data-dimension-unit="mm" data-dimension-value-mm="10000"');
    expect(svg).toContain('data-role="depth-dimension" data-dimension-unit="mm" data-dimension-value-mm="8000"');
    expect(svg).toContain('data-role="drawing-scale">尺度 1:50</tspan>');
    expect(svg).toContain('data-role="drawing-unit">単位 mm</tspan>');
    const textSizes = [...svg.matchAll(/font-size="([\d.]+)"/g)].map((match) => Number(match[1]));
    expect(Math.min(...textSizes)).toBeGreaterThanOrEqual(14);
  });

  it('selects the largest fitting 1-2-5 standard scale and separates NTS report mode', () => {
    const scale50 = resolvePlanDrawingScale(10, 8, 1_260, 706);
    const scale100 = resolvePlanDrawingScale(20, 15, 1_260, 706);
    const scale200 = resolvePlanDrawingScale(60, 40, 1_260, 706);
    const fit = resolvePlanDrawingScale(10, 8, 1_260, 706, 'fit');

    expect(scale50).toMatchObject({ denominator: 50, label: '1:50', physicalMillimetersPerMeter: 20 });
    expect(scale100).toMatchObject({ denominator: 100, label: '1:100', physicalMillimetersPerMeter: 10 });
    expect(scale200).toMatchObject({ denominator: 200, label: '1:200', physicalMillimetersPerMeter: 5 });
    expect(scale50.svgUnitsPerMeter / (1_400 / 420)).toBeCloseTo(20, 8);
    expect(fit).toMatchObject({ mode: 'fit', denominator: null, label: 'NTS', physicalMillimetersPerMeter: null });
    const fitSvg = buildPlanSvg(floorplan(), { drawingScaleMode: 'fit' });
    expect(fitSvg).toContain('data-scale-denominator="NTS"');
    expect(fitSvg).toContain('data-drawing-profile="a3-fit-reference"');
  });

  it('fails closed with a visible diagnostic for a malformed authoritative bow-tie footprint', () => {
    const malformedProject: StoreProject = {
      ...project,
      shellPolygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'invalid-svg-set',
          regions: [{
            id: 'invalid-svg-region',
            outer: { id: 'invalid-svg-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const svg = buildPlanSvg(floorplan({ project: malformedProject, zones: [], fixtures: [] }));
    expect(svg).toContain('data-footprint-failure-mode="fail-closed"');
    expect(svg).toContain('data-footprint-issue-codes="self-intersection"');
    expect(svg).toContain('data-role="footprint-fail-closed-diagnostic"');
    expect(svg).toContain('外形データが不正なため描画を停止しました');
    expect(svg).not.toContain('data-role="footprint-floor"');
    expect(svg).not.toContain('data-role="footprint-shell-outline"');
    expect(svg).not.toContain('data-role="facade-design-plan"');
  });

  it('emits the normalized facade material and signage schedule with XML-safe metadata', () => {
    const facadeProject: StoreProject = {
      ...project,
      facade: normalizeFacadeSpecification({
        materialPreset: 'brushed-metal',
        glassType: 'bronze',
        signText: 'ATELIER & CO',
        signIllumination: 'projected',
        signLetterHeight: 0.3334,
      }),
    };
    const svg = buildPlanSvg(floorplan({ project: facadeProject, zones: [], fixtures: [] }));

    expect(svg).toContain('data-facade-material-preset="brushed-metal"');
    expect(svg).toContain('data-facade-glass-type="bronze"');
    expect(svg).toMatch(/data-facade-material-schedule-id="facade-material-schedule-[a-z0-9]+"/);
    expect(svg).toContain('facade-pbr-v1:brushed-metal:glass:bronze');
    expect(svg).toContain('data-facade-sign-text="ATELIER &amp; CO"');
    expect(svg).toContain('data-facade-sign-illumination="projected"');
    expect(svg).toContain('<metadata data-role="facade-material-signage-schedule">MATERIAL brushed-metal · GLASS bronze · SIGN ATELIER &amp; CO · projected · H333mm</metadata>');
    expect(svg).toContain('<text data-role="facade-material-signage-schedule"');
    expect(svg).not.toContain('ATELIER & CO');
  });

  it('exports multiple regions, courtyard and storefront gap from one authoritative v4 boundary set', () => {
    const complexProject: StoreProject = {
      ...project,
      frontage: 18,
      depth: 10,
      shellPolygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'set-base',
          regions: [
            {
              id: 'region-main',
              outer: { id: 'outer-main', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] },
              holes: [{ id: 'ring-courtyard', points: [{ x: 3, y: 2 }, { x: 3, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 2 }] }],
            },
            {
              id: 'region-annex',
              outer: { id: 'outer-annex', points: [{ x: 12, y: 1 }, { x: 17, y: 1 }, { x: 17, y: 4 }, { x: 12, y: 4 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [],
      },
    };
    const entrance = { ...zone, id: 'entrance', kind: 'entrance' as const, x: 1, y: 6, width: 3, depth: 2 };
    const svg = buildPlanSvg(floorplan({ project: complexProject, zones: [entrance], fixtures: [] }));
    const footprintPath = svg.match(/data-role="footprint-floor" d="([^"]+)"/)?.[1] ?? '';

    expect(svg).toContain('fill-rule="evenodd" clip-rule="evenodd"');
    expect(footprintPath.match(/\bM\b/g)).toHaveLength(3);
    expect(svg).toContain('data-role="storefront-shell-outline"');
    expect(svg).toContain('data-role="derived-storefront-opening"');
    expect(svg).toContain('data-facade-footprint-set-id="set-base"');
    expect(svg).toContain('data-facade-boundary-count="12"');
    expect(svg).toContain('data-facade-courtyard-boundary-count="4"');
    expect(svg.match(/data-role="facade-envelope-edge"/g)).toHaveLength(12);
    expect(svg.match(/data-role="facade-envelope-edge"[^>]+data-footprint-ring-role="courtyard"/g)).toHaveLength(4);
    expect(svg).toContain('data-role="footprint-void-annotations"');
    expect(svg).toContain('data-role="footprint-void" data-void-mark="H01"');
    expect(svg).toContain('VOID H01　中庭・吹抜');
    expect(svg).toContain('3.00×3.00m · 9.0㎡');
    expect(svg).toContain('正味 86.0㎡');
    expect(svg).toContain('data-role="facade-entrance-canopy-footprint"');
    expect(svg).toContain('data-facade-canopy-kind="entrance"');
    expect(svg).toContain('data-projection-mm="900"');
    expect(svg).not.toContain('data-role="facade-awning-footprint"');
  });

  it('fails closed for a fatal low-rise stair without geometry or a construction schedule row', () => {
    const lower = floorplan().levels[0];
    const upper: Level = { id: 'one-upper', name: 'Upper', elevation: 0.5, height: 3, locked: false };
    const connection: VerticalConnection = {
      id: 'one-flight-svg', name: 'One flight', kind: 'stair', fromLevelId: lower.id, toLevelId: upper.id,
      from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2, depth: 2,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.168,
        riserCount: 3, landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const svg = buildPlanSvg(floorplan({
      levels: [lower, upper], verticalConnections: [connection], zones: [], fixtures: [],
    }));

    expect(svg).toContain('data-vertical-diagnostic-count="1"');
    expect(svg).toContain('data-role="vertical-circulation-diagnostic"');
    expect(svg).toContain('data-vertical-connection-id="one-flight-svg" data-vertical-kind="stair"');
    expect(svg).toContain('階段 計画無効');
    expect(svg).not.toContain('data-role="stair-envelope"');
    expect(svg).not.toContain('data-role="stair-flight"');
    expect(svg).not.toContain('data-layout="straight"');
    expect(svg).not.toContain('data-vertical-schedule-row="ST01"');
  });

  it('exports an express-EV intermediate floor as a shaft opening without a fictitious stop', () => {
    const levels: Level[] = [
      { id: 'express-low', name: '1F', elevation: 0, height: 3, locked: false },
      { id: 'express-pass', name: '2F通過', elevation: 3, height: 3, locked: false },
      { id: 'express-high', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const express: VerticalConnection = {
      id: 'express-svg', name: '直通EV', kind: 'elevator',
      fromLevelId: 'express-low', toLevelId: 'express-high',
      from: { x: 6, y: 4 }, to: { x: 6, y: 4 }, width: 2.2, depth: 2.4,
      servedLevelIds: ['express-low', 'express-high'],
      elevatorSpecification: {
        shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    };
    const svg = buildPlanSvg(floorplan({
      levels, verticalConnections: [express], zones: [], fixtures: [],
    }), { levelId: 'express-pass' });

    expect(svg).toContain('data-elevator-stop-kind="pass-through"');
    expect(svg).toContain('data-traversed-level-id="express-pass"');
    expect(svg).toContain('data-role="elevator-pass-through-shaft"');
    expect(svg.match(/data-role="elevator-pass-through-opening"/g)).toHaveLength(2);
    expect(svg).toContain('SHAFT · 通過階');
    expect(svg).not.toContain('data-role="elevator-car"');
    expect(svg).not.toContain('data-role="elevator-door-clear-opening"');
    expect(svg).not.toContain('data-role="elevator-front-clearance"');
  });

  it('shows the lower-floor reference, level setback deltas, and up/down vertical-connection symbols', () => {
    const secondLevel: Level = { id: 'level_second', name: '2階', elevation: 4.1, height: 3.4, locked: false };
    const multiLevelProject: StoreProject = {
      ...project,
      frontage: 12,
      depth: 9,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'base-set',
          regions: [{
            id: 'base-region',
            outer: { id: 'base-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 9 }, { x: 0, y: 9 }] },
            holes: [],
          }, {
            id: 'base-annex',
            outer: { id: 'base-annex-outer', points: [{ x: 10.5, y: 1 }, { x: 12, y: 1 }, { x: 12, y: 4 }, { x: 10.5, y: 4 }] },
            holes: [],
          }],
        },
        levelOverrides: [{
          id: 'upper-override',
          levelId: secondLevel.id,
          footprint: {
            id: 'upper-set',
            regions: [{
              id: 'upper-region',
              sourceRegionId: 'base-region',
              outer: { id: 'upper-outer', points: [{ x: 1, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 7 }, { x: 1, y: 7 }] },
              holes: [],
            }],
          },
        }],
      },
    };
    const verticalConnections: VerticalConnection[] = [
      {
        id: 'stair-main', name: '主階段', kind: 'stair', fromLevelId: LEVEL_ID, toLevelId: secondLevel.id,
        from: { x: 4, y: 4 }, to: { x: 4, y: 4 }, width: 2.3, depth: 4.2,
        stairSpecification: {
          clearWidth: 1.1, treadDepth: 0.26, riserHeight: 0.171,
          riserCount: 24, landingDepth: 1.2, guardHeight: 1.1,
        },
        direction: 'both', accessible: false, locked: false,
      },
      {
        id: 'elevator-main', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: LEVEL_ID, toLevelId: secondLevel.id,
        from: { x: 6, y: 4 }, to: { x: 6, y: 4 }, width: 2.05, depth: 2.05,
        elevatorSpecification: {
          shaftWidth: 2.05, shaftDepth: 2.05, carClearWidth: 1.4, carClearDepth: 1.35,
          doorClearWidth: 0.9, frontClearDepth: 1.5,
        },
        direction: 'both', accessible: true, locked: false,
      },
    ];
    const levels = [...floorplan().levels, secondLevel];
    const groundSvg = buildPlanSvg(floorplan({ project: multiLevelProject, levels, verticalConnections, zones: [], fixtures: [] }));
    const upperSvg = buildPlanSvg(floorplan({ project: multiLevelProject, levels, verticalConnections, zones: [], fixtures: [] }), { levelId: secondLevel.id });
    const reorderedGroundSvg = buildPlanSvg(floorplan({
      project: multiLevelProject,
      levels: [secondLevel, ...floorplan().levels],
      verticalConnections,
      zones: [],
      fixtures: [],
    }), { levelId: LEVEL_ID });
    const stableGroundIdentity = groundSvg.match(/data-drawing-identity="([^"]+)"/)?.[1];
    const reorderedGroundIdentity = reorderedGroundSvg.match(/data-drawing-identity="([^"]+)"/)?.[1];

    expect(stableGroundIdentity).toBe(`floorplan:${multiLevelProject.id}:level:${LEVEL_ID}:profile:a3-jis-plan`);
    expect(reorderedGroundIdentity).toBe(stableGroundIdentity);
    expect(groundSvg).toContain('data-drawing-number="FP-01"');
    expect(reorderedGroundSvg).toContain('data-drawing-number="FP-02"');

    expect(groundSvg).not.toContain('data-role="footprint-base-reference"');
    expect(groundSvg).toContain('data-vertical-kind="stair" data-travel="up"');
    expect(groundSvg).toContain('data-vertical-kind="elevator" data-travel="up"');
    expect(groundSvg).toContain('data-role="vertical-outer-dimension"');
    for (const svg of [groundSvg, upperSvg, reorderedGroundSvg]) {
      expect(svg).not.toContain('<text data-role="vertical-outer-dimension"');
      const cards = [...svg.matchAll(/<text data-role="vertical-annotation-detail"[^>]+font-size="([^"]+)"[^>]*><tspan data-role="vertical-outer-dimension" data-dimension-placement="external-callout">(W\d+×D\d+)<\/tspan><\/text>/g)];
      expect(cards).toHaveLength(2);
      cards.forEach(card => {
        const declared = Number(card[1]);
        expect(declared).toBe(12.5);
        expect(auditScheduleTextWidth(card[2], declared)).toBeLessThanOrEqual(152 - 14);
        const dimensions = card[2].match(/^W(\d+)×D(\d+)$/)!;
        expect(svg).toContain(`外形 ${dimensions[1]}×${dimensions[2]}`);
      });
      expect(svg.match(/data-role="vertical-outer-dimension"/g)).toHaveLength(2);
      expect(svg).toContain('data-role="stair-direction-arrow"');
      expect(svg).not.toContain('<text data-role="stair-direction-label"');
      const direction = svg.match(/<tspan data-role="stair-direction-label" data-direction-placement="external-callout" data-travel="(up|down|both)">([^<]+)<\/tspan>/g);
      expect(direction).toHaveLength(1);
      expect(direction?.[0]).toMatch(/ST01 (UP|DN|UP\/DN)/);
      const expectedTravel = svg === upperSvg ? 'down' : 'up';
      expect(direction?.[0]).toContain(`data-travel="${expectedTravel}"`);
      expect(direction?.[0]).toContain(expectedTravel === 'down' ? 'ST01 DN' : 'ST01 UP');
      expect(svg.match(/data-role="stair-direction-label"/g)).toHaveLength(1);
      expect(svg).toContain('data-role="stair-direction-arrowhead"');
      expect(svg).toContain('data-role="elevator-door-clear-opening"');
    }
    expect(groundSvg).toContain('data-role="stair-guard"');
    expect([...groundSvg.matchAll(/data-role="stair-tread"/g)]).toHaveLength(22);
    expect([...groundSvg.matchAll(/data-role="stair-flight"/g)]).toHaveLength(2);
    expect(groundSvg).toContain('data-layout="u-return"');
    expect(groundSvg).toContain('data-flight-lane="0" data-flight-direction="forward" data-tread-count="11" data-tread-mm="260"');
    expect(groundSvg).toContain('data-flight-lane="1" data-flight-direction="return" data-tread-count="11" data-tread-mm="260"');
    expect(groundSvg).toContain('data-role="stair-intermediate-landing"');
    expect(groundSvg).toContain('data-role="stair-direction-arrow" data-travel="up" data-fold="u-return"');
    expect(groundSvg).toContain('data-role="vertical-annotation-background"');
    expect(groundSvg).toContain('data-role="vertical-annotation-leader"');
    expect(groundSvg).toContain('data-role="elevator-door-clear-opening"');
    expect(groundSvg).toContain('data-role="elevator-front-clearance"');
    expect(groundSvg).toContain('id="facade-design-plan"');
    expect(groundSvg).toContain('data-role="facade-primary-edge"');
    expect(groundSvg).toContain('data-role="facade-awning-footprint"');
    expect(groundSvg).toContain('data-facade-storey-role="base"');
    expect(groundSvg).not.toContain('id="vertical-connection-specifications"');
    expect(groundSvg).toContain('id="vertical-connection-schedule"');
    expect(groundSvg).toContain('data-vertical-schedule-row="ST01" data-specification-status="registered"');
    expect(groundSvg).toContain('外形 2300×4200');
    expect(groundSvg).toContain('有効W1100 T260/R171 24段');
    expect(groundSvg).toContain('踊場D1200 ガードH1100');
    expect(groundSvg).toContain('data-vertical-schedule-row="EV02" data-specification-status="registered"');
    expect(groundSvg).toContain('外形 2050×2050');
    expect(groundSvg).toContain('シャフト2050×2050 かご1400×1350');
    expect(groundSvg).toContain('出入口W900 前面D1500');
    const wrappedScheduleRows = [...groundSvg.matchAll(/<text data-vertical-schedule-row="([^"]+)"([^>]*)>([\s\S]*?)<\/text>/g)]
      .map((match) => {
        const attributes = match[2];
        const body = match[3];
        const attribute = (name: string) => attributes.match(new RegExp(`${name}="([^"]+)"`))?.[1] ?? '';
        const lines = [...body.matchAll(/<tspan data-role="vertical-schedule-line"[^>]*data-line-text="([^"]*)"[^>]*data-estimated-width="([^"]+)"[^>]*x="([^"]+)"[^>]*y="([^"]+)"/g)]
          .map((line) => ({
            text: decodeSvgEntities(line[1]),
            exportedWidth: Number(line[2]),
            x: Number(line[3]),
            y: Number(line[4]),
          }));
        return {
          mark: match[1],
          source: attribute('data-source-text'),
          lineCount: Number(attribute('data-line-count')),
          wrapWidth: Number(attribute('data-wrap-width')),
          safeRight: Number(attribute('data-safe-right')),
          rowY: Number(attribute('y')),
          rowBottom: Number(attribute('data-row-bottom')),
          displayed: body.replace(/<[^>]+>/g, ''),
          lines,
        };
      });
    expect(wrappedScheduleRows.map((row) => row.mark)).toEqual(['ST01', 'EV02']);
    wrappedScheduleRows.forEach((row) => {
      expect(row.lineCount).toBeGreaterThan(1);
      expect(row.lines).toHaveLength(row.lineCount);
      expect(normalizeScheduleText(row.displayed)).toBe(normalizeScheduleText(row.source));
      row.lines.forEach((line, lineIndex) => {
        const measuredWidth = auditScheduleTextWidth(line.text);
        expect(line.exportedWidth).toBeCloseTo(measuredWidth, 2);
        expect(measuredWidth).toBeLessThanOrEqual(row.wrapWidth);
        expect(line.x + measuredWidth).toBeLessThanOrEqual(row.safeRight);
        if (lineIndex > 0) expect(line.y - row.lines[lineIndex - 1].y).toBe(15);
      });
    });
    expect(wrappedScheduleRows[1].rowY - wrappedScheduleRows[0].rowBottom).toBeGreaterThanOrEqual(10);
    const ceilingScheduleHeaderY = Number(groundSvg.match(/<g id="ceiling-schedule">\s*<text[^>]+ y="([^"]+)"/)?.[1]);
    expect(wrappedScheduleRows.at(-1)?.rowBottom ?? Number.POSITIVE_INFINITY).toBeLessThan(ceilingScheduleHeaderY);
    expect(upperSvg).toContain('data-role="footprint-base-reference"');
    expect(upperSvg).toContain('data-role="footprint-setback-delta"');
    expect(upperSvg).toContain('data-role="footprint-setback-dimensions"');
    expect(upperSvg).toContain('data-setback-side="left"');
    expect(upperSvg).toContain('data-setback-side="right"');
    expect(upperSvg).toContain('1階外形');
    expect(upperSvg).toContain('data-setback-region="base-region"');
    expect(upperSvg).toContain('data-dimension-value-mm="1000"');
    expect(upperSvg).toContain('>1000</text>');
    expect(upperSvg).toContain('data-role="footprint-retired-regions"');
    expect(upperSvg).toContain('id="plan-retired-footprint-hatch"');
    expect(upperSvg).toContain('下階屋根');
    expect(upperSvg).toContain('data-source-region-id="base-annex"');
    expect(upperSvg).toContain('上階なし');
    expect(upperSvg).toContain('対応 1棟 / 上階なし 1棟 / 上階新設 0棟');
    expect(upperSvg).toContain('data-vertical-kind="stair" data-travel="down"');
    expect(upperSvg).toContain('data-vertical-kind="elevator" data-travel="down"');
    expect(upperSvg).toContain('data-facade-storey-role="top"');
    expect(upperSvg).toContain('data-facade-sign-enabled="false"');
    expect(upperSvg).toContain('MATERIAL warm-stone · GLASS clear-low-e · SIGN NONE');
    expect(upperSvg).not.toContain('data-role="facade-awning-footprint"');
    expect(upperSvg).not.toContain('data-role="facade-entrance-canopy-footprint"');
  });

  it('prints intermediate-floor and reverse-direction symbols from the same rotated vertical plan geometry', () => {
    const levels: Level[] = [
      { id: 'level-ground', name: '1F', elevation: 0, height: 3.6, locked: false },
      { id: 'level-middle', name: '2F', elevation: 3.6, height: 3.4, locked: false },
      { id: 'level-top', name: '3F', elevation: 7, height: 3.2, locked: false },
    ];
    const stair: VerticalConnection = {
      id: 'stair-mid', name: 'Three-floor stair', kind: 'stair',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 3, y: 4 }, to: { x: 6, y: 4 }, width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18, riserCount: 40, landingDepth: 1.2, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const elevator: VerticalConnection = {
      id: 'ev-mid', name: 'Three-floor EV', kind: 'elevator',
      fromLevelId: 'level-ground', toLevelId: 'level-top',
      from: { x: 7, y: 4 }, to: { x: 7.02, y: 4 }, width: 2.2, depth: 2.4,
      elevatorSpecification: { shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4, carClearDepth: 1.3, doorClearWidth: 1, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const document = floorplan({ levels, verticalConnections: [stair, elevator], zones: [], fixtures: [] });
    const stairGeometry = resolveVerticalPlanGeometryMm(stair, deriveVerticalConnectionDesign(stair, levels), 'level-middle', levels);
    const elevatorGeometry = resolveVerticalPlanGeometryMm(elevator, deriveVerticalConnectionDesign(elevator, levels), 'level-middle', levels);
    const middleSvg = buildPlanSvg(document, { levelId: 'level-middle' });

    expect(stairGeometry?.kind).toBe('stair');
    expect(elevatorGeometry?.kind).toBe('elevator');
    expect(middleSvg).toContain('data-vertical-kind="stair" data-travel="both"');
    expect(middleSvg).toContain('data-served-level-id="level-middle"');
    expect(middleSvg).toContain('data-layout="u-return" data-rotation-mdeg="-90000"');
    expect(middleSvg).toContain(`data-geometry-id="${stairGeometry?.envelope.id}"`);
    expect(middleSvg).toContain('data-role="stair-direction-arrowhead" data-travel="up"');
    expect(middleSvg).toContain('data-role="stair-direction-arrowhead" data-travel="down"');
    expect(middleSvg).toContain('ST01 UP/DN · 1F / 3F');
    expect(middleSvg).not.toContain('<text data-role="stair-direction-label"');
    expect(middleSvg).toContain('<tspan data-role="stair-direction-label" data-direction-placement="external-callout" data-travel="both">ST01 UP/DN · 1F / 3F</tspan>');
    expect(middleSvg).toContain(`data-geometry-id="${elevatorGeometry?.kind === 'elevator' && elevatorGeometry.stopKind === 'served' ? elevatorGeometry.lobby.id : ''}"`);
    expect(middleSvg).toContain('data-role="elevator-front-clearance"');
    expect(middleSvg).toContain('EV02 UP/DN · 1F / 3F');
    if (stairGeometry?.kind !== 'stair') throw new Error('expected stair projection');
    const svgPolygon = (geometryId: string) => {
      const encodedId = geometryId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const points = middleSvg.match(new RegExp(`data-geometry-id="${encodedId}"[^>]*points="([^"]+)"`))?.[1];
      if (!points) throw new Error(`missing SVG polygon ${geometryId}`);
      return points.split(' ').map((token) => {
        const [x, y] = token.split(',').map(Number);
        return { x, y };
      });
    };
    const landingPolygon = svgPolygon(stairGeometry.intermediateLanding!.id);
    stairGeometry.flights.forEach((flight) => {
      const flightPolygon = svgPolygon(flight.id);
      expect(polygonIntersectionArea(landingPolygon, flightPolygon), `${flight.id}:svg-overlap`).toBeCloseTo(0, 8);
      expect(polygonDistance(landingPolygon, flightPolygon), `${flight.id}:svg-contact`).toBeCloseTo(0, 6);
    });

    const reverse: VerticalConnection = { ...stair, id: 'stair-reverse', fromLevelId: 'level-top', toLevelId: 'level-ground', direction: 'from-to' };
    const reverseSvg = buildPlanSvg(floorplan({ levels, verticalConnections: [reverse], zones: [], fixtures: [] }), { levelId: 'level-middle' });
    expect(reverseSvg).toContain('data-vertical-kind="stair" data-travel="down"');
    expect(reverseSvg).toContain('ST01 DN · 1F');
    expect(reverseSvg).not.toContain('<text data-role="stair-direction-label"');
    expect(reverseSvg).toContain('<tspan data-role="stair-direction-label" data-direction-placement="external-callout" data-travel="down">ST01 DN · 1F</tspan>');
    expect(reverseSvg).toContain('data-role="stair-direction-arrowhead" data-travel="down"');
    expect(reverseSvg).not.toContain('data-role="stair-direction-arrowhead" data-travel="up"');
  });

  it('checks and draws a clear 1500 mm wheelchair turning circle with restroom fixtures', () => {
    const accessibleZone: Zone = {
      ...zone,
      id: 'accessible-restroom',
      name: 'バリアフリートイレ',
      kind: 'restroom',
      x: 1,
      y: 1,
      width: 3,
      depth: 2.4,
      color: '#bfd6d1',
    };
    const toilet: Fixture = {
      ...fixture,
      id: 'accessible-toilet',
      name: 'バリアフリー便器・手摺付',
      kind: 'toilet',
      x: 3.15,
      y: 1.15,
      width: 0.65,
      depth: 1.05,
      rotation: 0,
      color: '#dce5e3',
    };
    const basin: Fixture = {
      ...fixture,
      id: 'accessible-basin',
      name: '車椅子対応手洗器',
      kind: 'washbasin',
      x: 1.15,
      y: 1.15,
      width: 0.55,
      depth: 0.45,
      rotation: 0,
      color: '#dce5e3',
    };
    const svg = buildPlanSvg(floorplan({ zones: [accessibleZone], fixtures: [toilet, basin] }));

    expect(svg).toContain('data-role="accessible-turning-clearance"');
    expect(svg).toContain('data-clearance-diameter="1.5"');
    expect(svg).toContain('data-clearance-status="clear"');
    expect(svg).toContain('φ1500 回転空間');
    expect(svg).toContain('data-role="accessible-transfer-space"');
    expect(svg).toContain('移乗 800×1200');
    expect(svg).toContain('data-role="washbasin-knee-clearance"');
    expect(svg).toContain('data-clearance-depth="0.450"');
    expect(svg).toContain('data-clearance-status="height-unverified"');
    expect(svg).toContain('下部 D450 / H要確認');
    expect(svg).toContain('floorplan · schema v4');
  });

  it('moves a checkout label outside a fixture-packed zone and connects an opaque callout leader', () => {
    const checkoutZone: Zone = {
      ...zone,
      id: 'checkout_zone',
      name: 'レジ',
      kind: 'checkout',
      x: 7.2,
      y: 6.25,
      width: 2,
      depth: 1.4,
      color: '#8fa9d8',
    };
    const register: Fixture = {
      ...fixture,
      id: 'register',
      name: 'POSカウンター',
      kind: 'register',
      x: 7.35,
      y: 6.4,
      width: 1.7,
      depth: 1.05,
      rotation: 0,
      phase: 'new',
    };
    const svg = buildPlanSvg(floorplan({ zones: [checkoutZone], fixtures: [register] }));
    const label = svg.match(/data-zone-label="1" data-label-mode="([^"]+)" data-label-x="([^"]+)" data-label-y="([^"]+)" data-label-width="([^"]+)" data-label-depth="([^"]+)"/);
    expect(label?.[1]).toBe('callout');
    const labelRect = { x: Number(label?.[2]), y: Number(label?.[3]), width: Number(label?.[4]), depth: Number(label?.[5]) };
    const overlapWidth = Math.max(0, Math.min(labelRect.x + labelRect.width, register.x + register.width) - Math.max(labelRect.x, register.x));
    const overlapDepth = Math.max(0, Math.min(labelRect.y + labelRect.depth, register.y + register.depth) - Math.max(labelRect.y, register.y));
    expect(overlapWidth * overlapDepth).toBe(0);
    expect(svg).toContain('data-role="zone-label-knockout"');
    expect(svg).toContain('data-role="zone-leader" data-zone-leader="1"');
    expect(svg).toContain('data-role="zone-leader-knockout"');
  });

  it('rejects injected color attributes from imported documents', () => {
    const svg = buildPlanSvg(floorplan({ fixtures: [] }));
    expect(svg).not.toContain('onload=');
    expect(svg).toContain('fill="#8a918c"');
  });

  it('reserves separate frontage and street lanes in a portrait sheet composition', () => {
    const svg = buildPlanSvg(floorplan({ project: { ...project, frontage: 9, depth: 14 } }));
    const frontageY = Number(svg.match(/data-role="frontage-dimension"[^>]+y="([^"]+)"/)?.[1]);
    const streetY = Number(svg.match(/data-role="street-label"[^>]+y="([^"]+)"/)?.[1]);
    expect(svg).toContain('data-layout="portrait-with-schedule"');
    expect(svg).toContain('id="zone-schedule"');
    expect(streetY - frontageY).toBeGreaterThanOrEqual(20);
  });

  it('keeps bottom-facade rows clear of the overall dimension, street note and title block at a standard scale', () => {
    const svg = buildPlanSvg(floorplan());
    const baseline = (role: string) => Number(svg.match(new RegExp(`data-role="${role}"[^>]+y="([^"]+)"`))?.[1]);
    const frontageY = baseline('frontage-dimension');
    const facadeY = baseline('facade-design-label');
    const materialY = baseline('facade-material-signage-schedule');
    const streetY = baseline('street-label');
    const titleTop = Number(svg.match(/data-role="title-block"[^>]+y="([^"]+)"/)?.[1]);
    const dimensionLineY = Number(svg.match(/data-role="frontage-dimension-line"[^>]+y1="([^"]+)"/)?.[1]);
    const bayAxisOutsideY = [...svg.matchAll(/data-role="facade-bay-axis"[^>]+y1="([^"]+)"[^>]+y2="([^"]+)"/g)]
      .map((match) => Math.max(Number(match[1]), Number(match[2])));

    expect(svg).toContain('data-role="facade-design-label" data-annotation-rail="bottom-exterior"');
    expect(facadeY - frontageY).toBeGreaterThanOrEqual(EXTERIOR_TEST_ROW_GAP_PX);
    expect(materialY - facadeY).toBeGreaterThanOrEqual(EXTERIOR_TEST_ROW_GAP_PX);
    expect(streetY - materialY).toBeGreaterThanOrEqual(EXTERIOR_TEST_ROW_GAP_PX);
    expect(streetY + 7).toBeLessThan(titleTop);
    expect(bayAxisOutsideY.length).toBeGreaterThan(0);
    bayAxisOutsideY.forEach((axisY) => expect(dimensionLineY - axisY).toBeGreaterThanOrEqual(8 - 1e-6));
  });

  it('masks projected canopy only behind the frontage measurement without moving the dimension',()=>{
    const deep={...project,facade:normalizeFacadeSpecification({awningProjection:2.5})};
    const svg=buildPlanSvg(floorplan({project:deep,zones:[],fixtures:[]}));
    const pick=(role:string,key:string)=>Number(svg.match(new RegExp(`data-role="${role}"[^>]*\\s${key}="([^"]+)"`))?.[1]);
    expect(svg).toContain('data-role="frontage-dimension-knockout" data-render-purpose="annotation-only"');
    expect(pick('frontage-dimension-knockout','y')-pick('frontage-dimension-line','y1')).toBeCloseTo(1,6);
    expect(pick('frontage-dimension','y')-pick('frontage-dimension-knockout','y')).toBeCloseTo(18,6);
    expect(svg.indexOf('data-role="frontage-dimension-knockout"')).toBeLessThan(svg.indexOf('data-role="frontage-dimension"'));
    expect(pick('frontage-dimension-knockout','x')+pick('frontage-dimension-knockout','width')/2).toBeCloseTo(pick('frontage-dimension','x'),6);
    const den=Number(svg.match(/data-scale-denominator="([^"]+)"/)?.[1]);
    expect((pick('frontage-dimension-line','x2')-pick('frontage-dimension-line','x1'))*420/1400).toBeCloseTo(10000/den,6);
    const shallow=buildPlanSvg(floorplan({project:{...project,facade:normalizeFacadeSpecification({awningProjection:0})},zones:[],fixtures:[]}));
    expect(shallow).not.toContain('data-role="frontage-dimension-knockout"');
  });

  it('prints ceilings, real wall phases, and hosted door/window/passage symbols', () => {
    const walls: Wall[] = [
      { id: 'wall_new', name: '新設壁', levelId: LEVEL_ID, start: { x: 1, y: 1 }, end: { x: 9, y: 1 }, thickness: 0.18, height: 3, baseOffset: 0, phase: 'new', locked: false },
      { id: 'wall_existing', name: '既存壁', levelId: LEVEL_ID, start: { x: 1, y: 3 }, end: { x: 9, y: 3 }, thickness: 0.12, height: 3, baseOffset: 0, phase: 'existing', locked: false },
      { id: 'wall_demolish', name: '撤去壁', levelId: LEVEL_ID, start: { x: 1, y: 5 }, end: { x: 9, y: 6 }, thickness: 0.1, height: 3, baseOffset: 0, phase: 'demolish', locked: false },
    ];
    const opening = (id: string, kind: Opening['kind'], offset: number, operation: Opening['operation']): Opening => ({
      id,
      name: id,
      kind,
      hostWallId: 'wall_new',
      offset,
      width: kind === 'window' ? 1.4 : 0.9,
      height: kind === 'window' ? 1.2 : 2.1,
      sillHeight: kind === 'window' ? 0.9 : 0,
      handing: 'left',
      operation,
      locked: false,
    });
    const ceilings: Ceiling[] = [{
      id: 'ceiling_poly', name: '折上天井', levelId: LEVEL_ID, x: 2, y: 2, width: 4, depth: 3,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 3.2, y: 3 }, { x: 0, y: 2.6 }],
      elevation: 3.1, thickness: 0.06, locked: false,
    }];
    const svg = buildPlanSvg(floorplan({
      walls,
      openings: [opening('door', 'door', 2, 'swing-in'), opening('window', 'window', 4, 'fixed'), opening('passage', 'passage', 6, 'none')],
      ceilings,
    }));

    expect(svg).toContain('id="ceilings"');
    expect(svg).toContain('data-ceiling-id="ceiling_poly"');
    expect(svg).toMatch(/data-wall-id="wall_new"[^>]+data-phase="new"/);
    expect(svg).toMatch(/data-wall-id="wall_existing"[^>]+data-phase="existing"/);
    expect(svg).toMatch(/data-wall-id="wall_new"[^>]+fill="#dfe6e1"[^>]+stroke-width="1.65"/);
    expect(svg).toMatch(/data-wall-id="wall_demolish"[^>]+fill="#f5ddda"[^>]+stroke-dasharray="14 8"/);
    expect(svg.match(/data-role="wall-centerline"/g)?.length).toBeGreaterThan(walls.length);
    expect(svg).toContain('data-opening-kind="door"');
    expect(svg).toContain('<title>D01 · door・扉 · 0.90m</title>');
    expect(svg).not.toContain('data-role="opening-knockout"');
    expect(svg).toContain('data-role="opening-gap"');
    expect(svg).toContain('data-role="door-swing"');
    expect(svg).toContain('data-opening-kind="window"');
    expect(svg).toContain('data-opening-kind="passage"');
    expect(svg).toContain('data-role="passage-label"');
    const passageGroup = svg.match(/<g data-opening-id="passage"[\s\S]*?<\/g>/)?.[0] ?? '';
    const passageGap = passageGroup.match(/data-role="opening-gap" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
    const passageLabel = passageGroup.match(/data-role="passage-label"[^>]+data-tag-clearance="([^"]+)"[^>]+x="([^"]+)" y="([^"]+)"/);
    const passageCenter = {
      x: (Number(passageGap?.[1]) + Number(passageGap?.[3])) / 2,
      y: (Number(passageGap?.[2]) + Number(passageGap?.[4])) / 2,
    };
    expect(Number(passageLabel?.[1])).toBeGreaterThanOrEqual(8);
    expect(Math.hypot(Number(passageLabel?.[2]) - passageCenter.x, Number(passageLabel?.[3]) - passageCenter.y)).toBeGreaterThanOrEqual(16);
    const passageBoxMatch = passageGroup.match(/data-role="passage-label"[^>]+data-label-x="([^"]+)" data-label-y="([^"]+)" data-label-width="([^"]+)" data-label-height="([^"]+)"/);
    const passageBox = {
      x: Number(passageBoxMatch?.[1]),
      y: Number(passageBoxMatch?.[2]),
      width: Number(passageBoxMatch?.[3]),
      depth: Number(passageBoxMatch?.[4]),
    };
    const openingTagBoxes = [...svg.matchAll(/data-role="opening-tag" data-opening-tag="([^"]+)"[^>]+data-tag-screen-x="([^"]+)" data-tag-screen-y="([^"]+)" data-tag-screen-width="([^"]+)" data-tag-screen-height="([^"]+)"/g)]
      .map((match) => ({ mark: match[1], x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    expect(openingTagBoxes).toHaveLength(3);
    const tagClearances = openingTagBoxes.map((tagBox) => rectDistance(passageBox, tagBox));
    tagClearances.forEach((clearance) => expect(clearance).toBeGreaterThanOrEqual(7.99));
    expect(Number(passageLabel?.[1])).toBeCloseTo(Math.min(...tagClearances), 1);
    expect(svg).toContain('data-ceiling-annotation="ceiling_poly"');
    expect(svg).toContain('data-role="ceiling-reference-overlay"');
    const ceilingHatch = svg.match(/id="plan-ceiling-hatch"[\s\S]*?stroke-opacity="([^"]+)" stroke-width="([^"]+)"/);
    expect(Number(ceilingHatch?.[1])).toBeGreaterThanOrEqual(0.35);
    expect(Number(ceilingHatch?.[2])).toBeGreaterThanOrEqual(1.3);
    expect(svg).toContain('data-opening-tag="D01"');
    expect(svg).toContain('D01 W900 @2000');
    expect(svg).toContain('data-opening-tag="W01"');
    expect(svg).toContain('W01 W1400 @4000');
    expect(svg).toContain('data-opening-tag="P01"');
    expect(svg).toContain('id="opening-schedule"');
    expect(svg).toContain('data-opening-schedule-row="D01"');
    expect(svg).toContain('data-opening-schedule-row="W01"');
    expect(svg).toContain('data-opening-schedule-row="P01"');
    expect(svg).toContain('id="ceiling-schedule"');
    expect(svg).toContain('data-ceiling-schedule-row="C01"');
    expect(svg).not.toContain('NaN');
  });

  it('uses the shared construction geometry for single, double, sliding, and window symbols', () => {
    const wall: Wall = {
      id: 'opening_wall',
      name: '建具確認壁',
      levelId: LEVEL_ID,
      start: { x: 1, y: 2.5 },
      end: { x: 9, y: 2.5 },
      thickness: 0.18,
      height: 3,
      baseOffset: 0,
      phase: 'new',
      locked: false,
    };
    const opening = (
      id: string,
      offset: number,
      width: number,
      overrides: Partial<Opening>,
    ): Opening => ({
      id,
      name: id,
      kind: 'door',
      hostWallId: wall.id,
      offset,
      width,
      height: 2.1,
      sillHeight: 0,
      handing: 'left',
      operation: 'swing-in',
      locked: false,
      ...overrides,
    });
    const openings: Opening[] = [
      opening('single-door', 1, 0.8, { handing: 'left', opensToward: 'positive-normal', leafCount: 1 }),
      opening('double-door', 2.5, 1.6, { handing: 'right', opensToward: 'negative-normal', leafCount: 2 }),
      opening('sliding-door', 4.5, 1.6, { operation: 'sliding', handing: 'right', leafCount: 2 }),
      opening('window-fixed', 6.5, 1.2, { kind: 'window', operation: 'fixed', height: 1.2, sillHeight: 0.9 }),
    ];
    const svg = buildPlanSvg(floorplan({ walls: [wall], openings, fixtures: [] }));
    const openingGroup = (id: string) => svg.match(new RegExp(`<g data-opening-id="${id}"[\\s\\S]*?<\\/g>`))?.[0] ?? '';
    const singleGroup = openingGroup('single-door');
    const doubleGroup = openingGroup('double-door');
    const slidingGroup = openingGroup('sliding-door');
    const windowGroup = openingGroup('window-fixed');

    expect(singleGroup).toContain('data-opening-variant="single"');
    expect(singleGroup.match(/data-role="door-leaf"/g)).toHaveLength(1);
    expect(singleGroup.match(/data-role="door-swing"/g)).toHaveLength(1);

    expect(doubleGroup).toContain('data-opening-variant="double"');
    expect(doubleGroup).toContain('data-handing="right"');
    expect(doubleGroup).toContain('data-opens-toward="negative-normal"');
    expect(doubleGroup).toContain('data-leaf-count="2"');
    expect(doubleGroup.match(/data-role="door-leaf"/g)).toHaveLength(2);
    expect(doubleGroup.match(/data-role="door-swing"/g)).toHaveLength(2);
    expect(doubleGroup.match(/data-role="door-hinge"/g)).toHaveLength(2);
    const doubleGapY = Number(doubleGroup.match(/data-role="opening-gap"[^>]+y1="(-?[\d.]+)"/)?.[1]);
    const doubleArcEndYs = [...doubleGroup.matchAll(/data-role="door-swing"[^>]+d="M -?[\d.]+ -?[\d.]+ A -?[\d.]+ -?[\d.]+ 0 0 [01] -?[\d.]+ (-?[\d.]+)"/g)]
      .map((match) => Number(match[1]));
    expect(doubleArcEndYs).toHaveLength(2);
    doubleArcEndYs.forEach((endY) => expect(endY).toBeLessThan(doubleGapY));

    expect(slidingGroup).toContain('data-opening-variant="sliding"');
    expect(slidingGroup).toContain('data-leaf-count="2"');
    expect(slidingGroup.match(/data-role="sliding-track"/g)).toHaveLength(2);
    expect(slidingGroup.match(/data-role="sliding-panel"/g)).toHaveLength(2);
    expect(slidingGroup.match(/data-role="sliding-motion"/g)).toHaveLength(6);

    expect(windowGroup).toContain('data-opening-variant="window"');
    expect(windowGroup.match(/data-role="window-glazing"/g)).toHaveLength(3);
    expect(svg).toContain('両開き N- R');
    expect(svg).toContain('引違い');
    expect(svg).not.toContain('NaN');
  });

  it('cuts derived entrance and receiving gaps and prints their shared sliding geometry and schedule marks', () => {
    const entrance: Zone = {
      ...zone,
      id: 'svg-front-entrance',
      name: '正面入口',
      kind: 'entrance',
      x: 2,
      y: project.depth - 1.2,
      width: 2,
      depth: 1.2,
    };
    const receiving: Zone = {
      ...zone,
      id: 'svg-receiving',
      name: '搬入口',
      kind: 'receiving',
      x: 6,
      y: 0,
      width: 2,
      depth: 1.2,
    };
    const document = floorplan({ zones: [entrance, receiving], fixtures: [], walls: [], openings: [], ceilings: [] });
    const svg = buildPlanSvg(document);

    expect(svg).toContain('data-role="storefront-shell-outline"');
    expect(svg.match(/data-role="storefront-shell-solid"/g)).toHaveLength(4);
    expect(svg).toContain('data-role="storefront-opening-gap" data-exterior-opening-mark="E01"');
    expect(svg).toContain('data-role="service-opening-gap" data-exterior-opening-mark="R01"');
    expect(svg).not.toMatch(/<polygon points="[^"]+" fill="none" stroke="#2d3936" stroke-width="3"/);
    expect(svg).toContain('data-role="derived-storefront-opening"');
    expect(svg).toContain('data-role="derived-service-opening"');
    expect(svg).toContain('data-role="facade-entrance-canopy-footprint"');
    expect(svg).not.toContain('data-role="facade-awning-footprint"');
    expect(svg.match(/data-role="storefront-opening-frame"/g)).toHaveLength(2);
    expect(svg.match(/data-role="storefront-sliding-track"/g)).toHaveLength(2);
    expect(svg.match(/data-role="storefront-sliding-panel"/g)).toHaveLength(2);
    expect(svg.match(/data-role="storefront-sliding-motion"/g)).toHaveLength(6);
    expect(svg.match(/data-role="service-opening-frame"/g)).toHaveLength(2);
    expect(svg.match(/data-role="service-sliding-track"/g)).toHaveLength(2);
    expect(svg.match(/data-role="service-sliding-panel"/g)).toHaveLength(2);
    expect(svg.match(/data-role="service-sliding-motion"/g)).toHaveLength(6);
    expect(svg).toContain('data-opening-schedule-row="E01"');
    expect(svg).toContain('自動引戸');
    expect(svg).toContain('data-opening-schedule-row="R01"');
    expect(svg).toContain('搬入口サービス引戸');

    const hiddenDocument: FloorplanDocument = {
      ...document,
      viewSettings: {
        ...document.viewSettings,
        layers: { ...document.viewSettings.layers, openings: false },
      },
    };
    const hiddenSvg = buildPlanSvg(hiddenDocument, { respectLayerVisibility: true });
    expect(hiddenSvg).not.toContain('data-role="derived-storefront-opening"');
    expect(hiddenSvg).not.toContain('data-role="derived-service-opening"');
    expect(hiddenSvg).toContain('data-role="storefront-opening-gap"');
    expect(hiddenSvg).toContain('data-role="service-opening-gap"');
    expect(hiddenSvg.match(/data-role="storefront-shell-solid"/g)).toHaveLength(4);
  });

  it('routes the staff-room leader from a visible anchor around every opaque callout and preserves its exact name', () => {
    const restaurantProject: StoreProject = {
      ...project,
      name: 'AOYAMA FLAGSHIP RESTAURANT',
      storeType: 'restaurant',
      frontage: 9,
      depth: 14,
    };
    const evidenceZones = generateZones(restaurantProject, LEVEL_ID).slice(0, 4);
    const evidenceFixture = (
      id: string,
      kind: Fixture['kind'],
      x: number,
      y: number,
      width: number,
      depth: number,
    ): Fixture => ({
      ...fixture,
      id,
      name: id,
      kind,
      x,
      y,
      width,
      depth,
      rotation: 0,
      phase: 'new',
    });
    const evidenceFixtures = [
      evidenceFixture('sink', 'sink', 0.25, 0.15, 1.2, 0.65),
      evidenceFixture('prep_1', 'counter', 1.55, 0.15, 1.8, 0.6),
      evidenceFixture('stove', 'stove', 3.4, 0.15, 1.2, 0.65),
      evidenceFixture('prep_2', 'counter', 0.25, 3.75, 1.8, 0.6),
      evidenceFixture('prep_3', 'counter', 2.15, 3.75, 1.8, 0.6),
      evidenceFixture('stock_1', 'shelf', 4.5, 0.1, 1.8, 0.6),
      evidenceFixture('stock_2', 'shelf', 4.5, 2.1, 1.8, 0.6),
      evidenceFixture('service', 'counter', 1.2, 5.15, 1.8, 0.6),
    ];
    const evidenceWalls: Wall[] = [
      { id: 'wall_service', name: 'サービス境界壁', levelId: LEVEL_ID, start: { x: 0.7, y: 4.1 }, end: { x: 8.3, y: 4.1 }, thickness: 0.18, height: 3.2, baseOffset: 0, phase: 'new', locked: false },
      { id: 'wall_existing', name: '既存間仕切', levelId: LEVEL_ID, start: { x: 5.9, y: 4.1 }, end: { x: 5.9, y: 12.8 }, thickness: 0.14, height: 3.2, baseOffset: 0, phase: 'existing', locked: false },
    ];
    const evidenceOpenings: Opening[] = [
      { id: 'door_main', name: '親子扉', kind: 'door', hostWallId: 'wall_service', offset: 1.7, width: 1.2, height: 2.1, sillHeight: 0, handing: 'left', operation: 'swing-in', locked: false },
      { id: 'window_pass', name: 'サービス窓', kind: 'window', hostWallId: 'wall_service', offset: 4.1, width: 1.8, height: 1.1, sillHeight: 1, handing: 'left', operation: 'fixed', locked: false },
      { id: 'passage', name: '通路開口', kind: 'passage', hostWallId: 'wall_service', offset: 6.5, width: 1.15, height: 2.4, sillHeight: 0, handing: 'left', operation: 'none', locked: false },
      { id: 'door_stock', name: '倉庫扉', kind: 'door', hostWallId: 'wall_existing', offset: 2.3, width: 0.9, height: 2.1, sillHeight: 0, handing: 'right', operation: 'swing-out', locked: false },
    ];
    const evidenceCeiling: Ceiling = {
      id: 'ceiling_feature', name: '折上げ天井', levelId: LEVEL_ID, x: 0.8, y: 5, width: 4.5, depth: 5.8,
      polygon: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.1, y: 5.2 }, { x: 1.2, y: 5.8 }, { x: 0, y: 4.4 }],
      elevation: 3.25, thickness: 0.06, locked: false,
    };
    const svg = buildPlanSvg(makeDocument(restaurantProject, evidenceZones, evidenceFixtures, [], {
      walls: evidenceWalls,
      openings: evidenceOpenings,
      ceilings: [evidenceCeiling],
    }));

    expect(svg).toContain('>4. スタッフルーム</text>');
    const leaderTag = svg.match(/<path data-role="zone-leader" data-zone-leader="4"[^>]+>/)?.[0] ?? '';
    const leader = leaderTag.match(/d="([^"]+)"/)?.[1] ?? '';
    const routePoints = [...leader.matchAll(/[ML]\s+(-?[\d.]+)\s+(-?[\d.]+)/g)].map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
    expect(routePoints.length).toBeGreaterThanOrEqual(2);
    const routeLength = routePoints.slice(1).reduce(
      (sum, point, index) => sum + Math.hypot(point.x - routePoints[index].x, point.y - routePoints[index].y),
      0,
    );
    const zoneCards = [...svg.matchAll(/data-zone-label="([^"]+)"[^>]+data-label-screen-x="([^"]+)" data-label-screen-y="([^"]+)" data-label-screen-width="([^"]+)" data-label-screen-height="([^"]+)"/g)]
      .filter((match) => match[1] !== '4')
      .map((match) => ({ name: `zone-${match[1]}`, x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    const openingTags = [...svg.matchAll(/data-role="opening-tag" data-opening-tag="([^"]+)"[^>]+data-tag-screen-x="([^"]+)" data-tag-screen-y="([^"]+)" data-tag-screen-width="([^"]+)" data-tag-screen-height="([^"]+)"/g)]
      .map((match) => ({ name: match[1], x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    const passageLabels = [...svg.matchAll(/data-role="passage-label" data-passage-tag="([^"]+)"[^>]+data-label-x="([^"]+)" data-label-y="([^"]+)" data-label-width="([^"]+)" data-label-height="([^"]+)"/g)]
      .map((match) => ({ name: `${match[1]}-OPEN`, x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    const ceilingCallouts = [...svg.matchAll(/data-role="ceiling-callout" data-ceiling-annotation="([^"]+)"[^>]+data-callout-screen-x="([^"]+)" data-callout-screen-y="([^"]+)" data-callout-screen-width="([^"]+)" data-callout-screen-height="([^"]+)"/g)]
      .map((match) => ({ name: match[1], x: Number(match[2]), y: Number(match[3]), width: Number(match[4]), depth: Number(match[5]) }));
    const opaqueCallouts = [...zoneCards, ...openingTags, ...passageLabels, ...ceilingCallouts];
    expect(openingTags.some((tag) => tag.name === 'W01')).toBe(true);
    expect(opaqueCallouts.length).toBeGreaterThan(4);
    routePoints.slice(1).forEach((point, index) => {
      opaqueCallouts.forEach((callout) => {
        expect(segmentIntersectsRect(routePoints[index], point, callout), callout.name).toBe(false);
      });
    });
    const numberAttribute = (name: string) => Number(leaderTag.match(new RegExp(`${name}="([^"]+)"`))?.[1]);
    expect(leaderTag).toContain('data-route-clear="true"');
    expect(routeLength).toBeLessThan(80);
    expect(numberAttribute('data-route-length')).toBeCloseTo(routeLength, 1);
    // 標準尺度では斜線が通路札をかすめる場合、1折れの直交leaderを優先する。
    expect(numberAttribute('data-route-bends')).toBeLessThanOrEqual(1);
    expect(numberAttribute('data-route-clearance')).toBeGreaterThanOrEqual(8);
    const staffZone = evidenceZones[3];
    const anchorWorld = { x: numberAttribute('data-anchor-world-x'), y: numberAttribute('data-anchor-world-y') };
    expect(anchorWorld.x).toBeGreaterThan(staffZone.x + 0.05);
    expect(anchorWorld.x).toBeLessThan(staffZone.x + staffZone.width - 0.05);
    expect(anchorWorld.y).toBeGreaterThan(staffZone.y + 0.05);
    expect(anchorWorld.y).toBeLessThan(staffZone.y + staffZone.depth - 0.05);

    const anchorScreen = { x: numberAttribute('data-anchor-screen-x'), y: numberAttribute('data-anchor-screen-y') };
    const anchorDot = { x: anchorScreen.x - 3.2, y: anchorScreen.y - 3.2, width: 6.4, depth: 6.4 };
    opaqueCallouts.forEach((callout) => {
      expect(overlapArea(anchorDot, callout), callout.name).toBe(0);
    });
    const endScreen = { x: numberAttribute('data-end-screen-x'), y: numberAttribute('data-end-screen-y') };
    expect(routePoints[0].x).toBeCloseTo(anchorScreen.x, 1);
    expect(routePoints[0].y).toBeCloseTo(anchorScreen.y, 1);
    expect(routePoints.at(-1)?.x).toBeCloseTo(endScreen.x, 1);
    expect(routePoints.at(-1)?.y).toBeCloseTo(endScreen.y, 1);

    const zone4 = svg.match(/data-zone-label="4"[^>]+data-label-screen-x="([^"]+)" data-label-screen-y="([^"]+)" data-label-screen-width="([^"]+)" data-label-screen-height="([^"]+)"/);
    const pill = { x: Number(zone4?.[1]), y: Number(zone4?.[2]), width: Number(zone4?.[3]), depth: Number(zone4?.[4]) };
    const zone4Tag = svg.match(/<g data-zone-label="4"[^>]+>/)?.[0] ?? '';
    const zoneAttribute = (name: string) => Number(zone4Tag.match(new RegExp(`${name}="([^"]+)"`))?.[1]);
    const scale = pill.width / zoneAttribute('data-label-width');
    const originX = pill.x - zoneAttribute('data-label-x') * scale;
    const originY = pill.y - zoneAttribute('data-label-y') * scale;
    const geometryBlockers = [
      ...evidenceFixtures.map((candidate) => ({ name: candidate.id, rect: fixtureBounds(candidate) })),
      ...evidenceWalls.map((candidate) => ({
        name: candidate.id,
        rect: polygonBounds(orientedSegmentRect(candidate.start, candidate.end, Math.max(0.04, candidate.thickness))),
      })),
    ].map(({ name, rect }) => ({
      name,
      x: originX + rect.x * scale,
      y: originY + rect.y * scale,
      width: rect.width * scale,
      depth: rect.depth * scale,
    }));
    routePoints.slice(1).forEach((point, index) => {
      geometryBlockers.forEach((blocker) => {
        expect(segmentIntersectsRect(routePoints[index], point, blocker), blocker.name).toBe(false);
      });
    });
    geometryBlockers.forEach((blocker) => {
      expect(overlapArea(anchorDot, blocker), blocker.name).toBe(0);
    });
    const radius = numberAttribute('data-label-radius');
    const center = { x: pill.x + pill.width / 2, y: pill.y + pill.depth / 2 };
    const core = {
      x: Math.min(center.x + pill.width / 2 - radius, Math.max(center.x - pill.width / 2 + radius, endScreen.x)),
      y: Math.min(center.y + pill.depth / 2 - radius, Math.max(center.y - pill.depth / 2 + radius, endScreen.y)),
    };
    expect(Math.hypot(endScreen.x - core.x, endScreen.y - core.y)).toBeCloseTo(radius, 1);
  });

  it('wraps a long opening schedule name without moving the plan geometry or losing dimensions', () => {
    const wall: Wall = { id: 'schedule-wall', name: '壁', levelId: LEVEL_ID, start: { x: 0.5, y: 4 }, end: { x: 9.5, y: 4 }, thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false };
    const opening: Opening = { id: 'schedule-window', name: '登録窓', kind: 'window', hostWallId: wall.id, offset: 2.2, width: 1.2, height: 1.05, sillHeight: 0.8, handing: 'left', operation: 'fixed', locked: false };
    const longName = '客席側自然採光用断熱複層ガラス固定窓東面一階';
    const svg = buildPlanSvg(floorplan({ walls: [wall], openings: [{ ...opening, name: longName }] }));
    const baseline = buildPlanSvg(floorplan({ walls: [wall], openings: [opening] }));
    const row = svg.match(/<text data-opening-schedule-row="W01"[^>]+>[\s\S]*?<\/text>/)?.[0] ?? '';
    expect(row).toContain(longName);
    expect(row).toContain('1200×1050 @2200 / SL800 FIX');
    expect(Number(row.match(/data-line-count="(\d+)"/)?.[1])).toBeGreaterThan(1);
    const right = Number(row.match(/data-safe-right="([^"]+)"/)?.[1]);
    for (const line of row.matchAll(/data-estimated-width="([^"]+)" x="([^"]+)"/g)) expect(Number(line[1]) + Number(line[2])).toBeLessThanOrEqual(right + 0.01);
    const bottom = Number(row.match(/data-row-bottom="([^"]+)"/)?.[1]);
    const nextHeader = Number(svg.match(/<g id="vertical-connection-schedule"[^>]*>\s*<text[^>]+ y="([^"]+)"/)?.[1]);
    expect(bottom).toBeLessThan(nextHeader - 14);
    expect(svg.match(/data-scale-denominator="[^"]+"/)?.[0]).toBe(baseline.match(/data-scale-denominator="[^"]+"/)?.[0]);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(baseline.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
  });

  it('wraps an overflowing zone name using only spare row height and keeps later rows and architecture below', () => {
    const name = '客席側段差解消通路確保兼車椅子回転待機区画兼案内表示設置予定区域';
    const wall: Wall = { id: 'wrap-zone-wall', name: '壁', levelId: LEVEL_ID, start: { x: 0.5, y: 4 }, end: { x: 9.5, y: 4 }, thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false };
    const opening: Opening = { id: 'wrap-zone-opening', name: '窓', kind: 'window', hostWallId: wall.id, offset: 2.2, width: 1.2, height: 1.05, sillHeight: 0.8, handing: 'left', operation: 'fixed', locked: false };
    const second = { ...zone, id: 'next-zone', name: '入口', x: 6, width: 2, depth: 3 };
    const svg = buildPlanSvg(floorplan({ zones: [{ ...zone, name }, second], walls: [wall], openings: [opening] }));
    const short = buildPlanSvg(floorplan({ zones: [zone, second], walls: [wall], openings: [opening] }));
    const row = svg.match(/<g data-schedule-zone="1"[\s\S]*?<\/g>/)?.[0] ?? '';
    expect(row).toContain('data-area-layout="wrapped-name"');
    expect(row).toContain(name);
    expect([...row.matchAll(/data-role="zone-schedule-name-line"[^>]*>([^<]+)<\/tspan>/g)].map(m=>m[1]).join('')).toBe(`1. ${name}`);
    const extra = Number(row.match(/data-extra-height="([^"]+)"/)?.[1]);
    expect(extra).toBe(17);
    const nextY = (text: string) => Number(text.match(/<g data-schedule-zone="2"[\s\S]*?<text data-role="zone-schedule-name"[^>]* y="([^"]+)"/)?.[1]);
    const detailY = (text: string) => Number(text.match(/data-detail-top="([^"]+)"/)?.[1]);
    expect(nextY(svg)-nextY(short)).toBe(extra);
    expect(detailY(svg)-detailY(short)).toBe(extra);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(short.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
  });

  it('moves area to the second line when a moderately long Japanese zone name needs the first', () => {
    const name = '客席側段差解消通路確保兼車椅子回転待機区画';
    const wall: Wall = { id: 'zone-schedule-wall', name: '壁', levelId: LEVEL_ID, start: { x: 0.5, y: 4 }, end: { x: 9.5, y: 4 }, thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false };
    const opening: Opening = { id: 'zone-schedule-opening', name: '窓', kind: 'window', hostWallId: wall.id, offset: 2.2, width: 1.2, height: 1.05, sillHeight: 0.8, handing: 'left', operation: 'fixed', locked: false };
    const svg = buildPlanSvg(floorplan({ zones: [{ ...zone, name }], walls: [wall], openings: [opening] }));
    const short = buildPlanSvg(floorplan({ walls: [wall], openings: [opening] }));
    const row = svg.match(/<g data-schedule-zone="1"[\s\S]*?<\/g>/)?.[0] ?? '';
    expect(row).toContain('data-area-layout="dimension-line"');
    expect(row).toContain(name);
    const nameY = Number(row.match(/data-role="zone-schedule-name"[^>]* y="([^"]+)"/)?.[1]);
    const areaY = Number(row.match(/data-role="zone-schedule-area"[^>]* y="([^"]+)"/)?.[1]);
    const dimensionsY = Number(row.match(/data-role="zone-schedule-dimensions"[^>]* y="([^"]+)"/)?.[1]);
    expect(areaY).toBe(nameY + 16);
    expect(dimensionsY).toBe(areaY);
    expect(short).toContain('data-area-layout="name-line"');
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(short.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
  });

  it('uses a bounded numbered ceiling reference when the full Japanese name cannot fit the knockout', () => {
    const name = '客席側空調吹出口点検口対応不燃化粧石膏ボード連続天井仕上げ';
    const ceiling: Ceiling = { id: 'long-ceiling-callout', name, levelId: LEVEL_ID, x: 0.7, y: 0.7, width: 3.6, depth: 2.4, elevation: 2.65, thickness: 0.08, locked: false };
    const svg = buildPlanSvg(floorplan({ ceilings: [ceiling] }));
    const group = svg.match(/<g data-role="ceiling-callout" data-ceiling-annotation="long-ceiling-callout"[\s\S]*?<\/g>/)?.[0] ?? '';
    expect(group).toContain('data-ceiling-label-mode="reference-level"');
    expect(group).toContain(name);
    expect(group).toMatch(/<text[^>]*>C01 天井 · FL\+2.65m<\/text>/);
    const row = svg.match(/<text data-ceiling-schedule-row="C01"[^>]*>/)?.[0] ?? '';
    expect(row).toContain(name);
    expect(row).toContain('FL+2.65m t=80mm');
    const short = buildPlanSvg(floorplan({ ceilings: [{ ...ceiling, name: '客席' }] }));
    expect(short).toMatch(/data-ceiling-annotation="long-ceiling-callout"[^>]*data-ceiling-label-mode="full"/);
    expect(svg.match(/<polygon data-ceiling-id="long-ceiling-callout"[^>]+>/)?.[0]).toBe(short.match(/<polygon data-ceiling-id="long-ceiling-callout"[^>]+>/)?.[0]);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(short.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
  });

  it('reserves full-width Japanese text inside the zone knockout without changing the zone or fixture drawing geometry', () => {
    const name = '客席側段差解消通路確保区画';
    const svg = buildPlanSvg(floorplan({ zones: [{ ...zone, name }] }));
    const baseline = buildPlanSvg(floorplan());
    const group = svg.match(/<g data-zone-label="1"[\s\S]*?<\/g>/)?.[0] ?? '';
    const width = Number(group.match(/data-label-screen-width="([^"]+)"/)?.[1]);
    const text = group.match(/<text[^>]*font-size="([^"]+)"[^>]*>1\. 客席側段差解消通路確保区画<\/text>/);
    expect(text).toBeTruthy();
    expect(width).toBeGreaterThanOrEqual(name.length * Number(text?.[1]) + 18);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(baseline.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
    expect(svg.match(/data-scale-denominator="[^"]+"/)?.[0]).toBe(baseline.match(/data-scale-denominator="[^"]+"/)?.[0]);
  });

  it('keeps the long project title inside its left cell without changing the drawing contract or scale', () => {
    const longName = '新規旗艦店舗千代田区本店客席厨房改装計画兼空調設備更新計画第一期基本設計図面確認資料総合設計案';
    const svg = buildPlanSvg(floorplan({ project: { ...project, name: longName } }));
    const short = buildPlanSvg(floorplan());
    const title = svg.match(/<text data-role="title-project-name"[^>]+>[\s\S]*?<\/text>/)?.[0] ?? '';
    expect(title).toContain(longName);
    expect(title).toContain('data-truncated="false"');
    expect(Number(title.match(/data-line-count="(\d+)"/)?.[1])).toBeGreaterThan(1);
    const right = Number(title.match(/data-safe-right="([^"]+)"/)?.[1]);
    for (const line of title.matchAll(/x="([^"]+)" y="[^"]+" data-estimated-width="([^"]+)"/g)) expect(Number(line[1]) + Number(line[2])).toBeLessThanOrEqual(right+0.01);
    const titleLines = [...title.matchAll(/data-role="title-project-name-line"[^>]*>([^<]*)<\/tspan>/g)].map(m=>m[1]);
    expect(titleLines.join('')).toBe(longName);
    expect(titleLines).toHaveLength(2);
    expect(Math.abs(titleLines[0].length-titleLines[1].length)).toBeLessThanOrEqual(5);
    expect(titleLines[0]).toMatch(/空調設備$/);
    expect(titleLines[1]).toMatch(/^更新計画/);
    expect(short).toContain('font-size="24" font-weight="bold" fill="#1e262b">旗艦店 &lt;計画&gt;</text>');
    expect(svg.match(/<text data-role="title-block-drawing-contract"[\s\S]*?<\/text>/)?.[0]).toBe(short.match(/<text data-role="title-block-drawing-contract"[\s\S]*?<\/text>/)?.[0]);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(short.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
    const huge = buildPlanSvg(floorplan({ project: { ...project, name: '長大店舗名'.repeat(60) } }));
    expect(huge).toMatch(/data-role="title-project-name"[^>]*data-line-count="3"[^>]*data-truncated="true"/);
  });

  it('wraps long ceiling schedule names and retains FL, thickness, and full vertical heading at the same scale', () => {
    const ceiling: Ceiling = { id: 'schedule-ceiling', name: '客席側空調吹出口点検口対応不燃化粧石膏ボード連続天井仕上げ', levelId: LEVEL_ID, x: 0.7, y: 0.7, width: 3.6, depth: 2.4, elevation: 2.65, thickness: 0.08, locked: false };
    const svg = buildPlanSvg(floorplan({ ceilings: [ceiling] }));
    const short = buildPlanSvg(floorplan({ ceilings: [{ ...ceiling, name: '客席天井' }] }));
    expect(svg).toContain('垂直動線表 MARK/種別・名称/外形W×D/施工仕様');
    const row = svg.match(/<text data-ceiling-schedule-row="C01"[^>]+>[\s\S]*?<\/text>/)?.[0] ?? '';
    expect(row).toContain(ceiling.name);
    expect(row).toContain('FL+2.65m t=80mm');
    expect(Number(row.match(/data-line-count="(\d+)"/)?.[1])).toBeGreaterThan(1);
    const right = Number(row.match(/data-safe-right="([^"]+)"/)?.[1]);
    for (const line of row.matchAll(/data-estimated-width="([^"]+)" x="([^"]+)"/g)) expect(Number(line[1]) + Number(line[2])).toBeLessThanOrEqual(right + 0.01);
    const bottom = Number(row.match(/data-row-bottom="([^"]+)"/)?.[1]);
    const detailBottom = Number(svg.match(/data-detail-bottom="([^"]+)"/)?.[1]);
    expect(bottom).toBeLessThan(detailBottom - 5);
    expect(svg.match(/data-scale-denominator="[^"]+"/)?.[0]).toBe(short.match(/data-scale-denominator="[^"]+"/)?.[0]);
    expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(short.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
  });

  it('keeps dense tags and labels collision-free and fits 12 openings plus 8 ceilings in the schedule', () => {
    const stressWall: Wall = {
      id: 'stress_wall', name: '建具集中壁', levelId: LEVEL_ID, start: { x: 0.5, y: 4 }, end: { x: 9.5, y: 4 },
      thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false,
    };
    const openings: Opening[] = Array.from({ length: 12 }, (_, index) => ({
      id: `dense_door_${index + 1}`,
      name: `建具${index + 1}`,
      kind: 'door',
      hostWallId: stressWall.id,
      offset: 0.65 + index * 0.7,
      width: 0.42,
      height: 2.1,
      sillHeight: 0,
      handing: 'left',
      operation: 'none',
      locked: false,
    }));
    const ceilings: Ceiling[] = Array.from({ length: 8 }, (_, index) => ({
      id: `ceiling_${index + 1}`,
      name: `天井${index + 1}`,
      levelId: LEVEL_ID,
      x: 0.5 + index * 1.1,
      y: 0.4,
      width: 0.85,
      depth: 0.85,
      elevation: 2.8 + index * 0.05,
      thickness: 0.05,
      locked: false,
    }));
    const packedZones: Zone[] = Array.from({ length: 3 }, (_, index) => ({
      ...zone,
      id: `packed_zone_${index + 1}`,
      name: `レジ${index + 1}`,
      kind: 'checkout',
      x: 0.8 + index * 3,
      y: 6.25,
      width: 2.2,
      depth: 1.35,
      color: '#8fa9d8',
    }));
    const denseFixtures: Fixture[] = [
      { ...fixture, id: 'dense_above', name: '壁上什器', kind: 'counter', x: 0.55, y: 2.55, width: 8.9, depth: 1.1, rotation: 0, phase: 'new' },
      { ...fixture, id: 'dense_below', name: '壁下什器', kind: 'counter', x: 0.55, y: 4.35, width: 8.9, depth: 1.1, rotation: 0, phase: 'new' },
      ...packedZones.map((packedZone, index): Fixture => ({
        ...fixture,
        id: `packed_register_${index + 1}`,
        name: `POS${index + 1}`,
        kind: 'register',
        x: packedZone.x + 0.18,
        y: packedZone.y + 0.15,
        width: packedZone.width - 0.36,
        depth: packedZone.depth - 0.3,
        rotation: 0,
        phase: 'new',
      })),
    ];
    const svg = buildPlanSvg(floorplan({ zones: packedZones, fixtures: denseFixtures, walls: [stressWall], openings, ceilings }));

    const tagRects = [...svg.matchAll(/data-role="opening-tag" data-opening-tag="([^"]+)" data-tag-mode="([^"]+)" data-tag-x="([^"]+)" data-tag-y="([^"]+)" data-tag-width="([^"]+)" data-tag-depth="([^"]+)"/g)]
      .map((match) => ({ mark: match[1], mode: match[2], x: Number(match[3]), y: Number(match[4]), width: Number(match[5]), depth: Number(match[6]) }));
    const labelRects = [...svg.matchAll(/data-zone-label="(\d+)" data-label-mode="([^"]+)" data-label-x="([^"]+)" data-label-y="([^"]+)" data-label-width="([^"]+)" data-label-depth="([^"]+)"/g)]
      .map((match) => ({ mark: match[1], mode: match[2], x: Number(match[3]), y: Number(match[4]), width: Number(match[5]), depth: Number(match[6]) }));
    expect(tagRects).toHaveLength(openings.length);
    expect(labelRects).toHaveLength(packedZones.length);
    [...tagRects, ...labelRects].forEach((rect, index, all) => {
      all.slice(index + 1).forEach((other) => expect(overlapArea(rect, other)).toBe(0));
      // Export metadata is rounded to 0.1 mm; tolerate only that serialization envelope.
      denseFixtures.forEach((denseFixture) => expect(overlapArea(rect, denseFixture)).toBeLessThan(0.0001));
    });

    expect(svg.match(/data-opening-schedule-row="D\d{2}"/g)).toHaveLength(12);
    expect(svg.match(/data-ceiling-schedule-row="C\d{2}"/g)).toHaveLength(8);
    const detail = svg.match(/id="architectural-schedules" data-detail-top="([^"]+)" data-detail-bottom="([^"]+)"[^>]+>/);
    const detailTop = Number(detail?.[1]);
    const detailBottom = Number(detail?.[2]);
    const scheduleBaselines = [
      ...svg.matchAll(/data-opening-schedule-row="[^"]+"[^>]+ y="([^"]+)"/g),
      ...svg.matchAll(/data-ceiling-schedule-row="[^"]+"[^>]+ y="([^"]+)"/g),
    ].map((match) => Number(match[1]));
    expect(scheduleBaselines).toHaveLength(20);
    scheduleBaselines.forEach((baseline) => {
      expect(baseline).toBeGreaterThan(detailTop);
      expect(baseline + 4).toBeLessThanOrEqual(detailBottom);
    });
  });

  it('keeps all three architectural schedule sections at least 12 px above the detail border', () => {
    const scheduleWall: Wall = {
      id: 'schedule_wall', name: '建具表壁', levelId: LEVEL_ID,
      start: { x: 0.5, y: 4 }, end: { x: 9.5, y: 4 },
      thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false,
    };
    const openings: Opening[] = Array.from({ length: 12 }, (_, index) => ({
      id: `schedule_door_${index + 1}`,
      name: `建具${index + 1}`,
      kind: 'door',
      hostWallId: scheduleWall.id,
      offset: 0.65 + index * 0.7,
      width: 0.42,
      height: 2.1,
      sillHeight: 0,
      handing: 'left',
      operation: 'none',
      locked: false,
    }));
    const ceilings: Ceiling[] = Array.from({ length: 8 }, (_, index) => ({
      id: `schedule_ceiling_${index + 1}`,
      name: `天井${index + 1}`,
      levelId: LEVEL_ID,
      x: 0.5 + index * 1.1,
      y: 0.4,
      width: 0.85,
      depth: 0.85,
      elevation: 2.8 + index * 0.05,
      thickness: 0.05,
      locked: false,
    }));
    const upperLevel: Level = { id: 'schedule_upper', name: '2階', elevation: 4.1, height: 3.4, locked: false };
    const verticalConnections: VerticalConnection[] = [
      {
        id: 'schedule_stair', name: '主階段', kind: 'stair', fromLevelId: LEVEL_ID, toLevelId: upperLevel.id,
        from: { x: 1.2, y: 1.2 }, to: { x: 1.2, y: 1.2 }, width: 2.3, depth: 4.2,
        stairSpecification: {
          clearWidth: 1.1, treadDepth: 0.26, riserHeight: 0.171,
          riserCount: 24, landingDepth: 1.2, guardHeight: 1.1,
        },
        direction: 'both', accessible: false, locked: false,
      },
      {
        id: 'schedule_elevator', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: LEVEL_ID, toLevelId: upperLevel.id,
        from: { x: 8.8, y: 1.2 }, to: { x: 8.8, y: 1.2 }, width: 2.05, depth: 2.05,
        elevatorSpecification: {
          shaftWidth: 2.05, shaftDepth: 2.05, carClearWidth: 1.4, carClearDepth: 1.35,
          doorClearWidth: 0.9, frontClearDepth: 1.5,
        },
        direction: 'both', accessible: true, locked: false,
      },
    ];
    const svg = buildPlanSvg(floorplan({
      levels: [...floorplan().levels, upperLevel],
      verticalConnections,
      zones: [],
      fixtures: [],
      walls: [scheduleWall],
      openings,
      ceilings,
    }));

    expect(svg).toContain('id="opening-schedule"');
    expect(svg).toContain('id="vertical-connection-schedule"');
    expect(svg).toContain('id="ceiling-schedule"');
    const detail = svg.match(/id="architectural-schedules" data-detail-top="([^"]+)" data-detail-bottom="([^"]+)"[^>]+data-vertical-columns="([^"]+)"/);
    const detailTop = Number(detail?.[1]);
    const detailBottom = Number(detail?.[2]);
    expect(Number(detail?.[3])).toBeGreaterThanOrEqual(1);
    const scheduleBaselines = [
      ...svg.matchAll(/data-opening-schedule-row="[^"]+"[^>]+ y="([^"]+)"/g),
      ...svg.matchAll(/data-vertical-schedule-row="[^"]+"[^>]+ y="([^"]+)"/g),
      ...svg.matchAll(/data-ceiling-schedule-row="[^"]+"[^>]+ y="([^"]+)"/g),
    ].map((match) => Number(match[1]));
    expect(scheduleBaselines).toHaveLength(22);
    scheduleBaselines.forEach((baseline) => {
      expect(baseline).toBeGreaterThan(detailTop);
      expect(baseline + 12).toBeLessThanOrEqual(detailBottom);
    });
  });

  it('splits a long portrait zone schedule into continuation columns without omission', () => {
    const zones = Array.from({ length: 34 }, (_, index): Zone => ({
      ...zone,
      id: `zone_${index + 1}`,
      name: `ゾーン${index + 1}`,
      color: index % 2 === 0 ? '#d5e8de' : '#eadfca',
    }));
    const svg = buildPlanSvg(floorplan({ project: { ...project, frontage: 9, depth: 14 }, zones, fixtures: [] }));
    expect(svg).toContain('data-schedule-columns="3"');
    expect(svg.match(/data-schedule-zone="/g)).toHaveLength(zones.length);
    expect(svg).not.toContain('ほか ');
  }, 10_000);

  it('exports only the requested level and embeds a visible resolved underlay', () => {
    const secondLevel = { id: 'level_second', name: '2階', elevation: 3.5, height: 3.2, locked: false };
    const groundWall: Wall = { id: 'ground_wall', name: '1階壁', levelId: LEVEL_ID, start: { x: 0, y: 2 }, end: { x: 4, y: 2 }, thickness: 0.12, height: 3, baseOffset: 0, phase: 'new', locked: false };
    const secondWall: Wall = { ...groundWall, id: 'second_wall', name: '2階壁', levelId: secondLevel.id, start: { x: 0, y: 4 }, end: { x: 4, y: 4 } };
    const doc = floorplan({
      levels: [...floorplan().levels, secondLevel],
      walls: [groundWall, secondWall],
      assets: [{ id: 'asset_underlay', name: '下図.png', mimeType: 'image/png', storageKey: 'blob_key', byteLength: 8, updatedAt: '2026-01-01T00:00:00.000Z' }],
      underlays: [{ id: 'underlay', name: '下図', levelId: secondLevel.id, assetModelId: 'asset_underlay', x: 0, y: 0, scale: 1, rotation: 15, opacity: 0.4, visible: true, locked: true }],
    });
    const groundSvg = buildPlanSvg(doc);
    const secondSvg = buildPlanSvg(doc, { levelId: secondLevel.id, underlayDataUrls: { asset_underlay: 'data:image/png;base64,iVBORw0KGgo=' } });

    expect(groundSvg).toContain('data-wall-id="ground_wall"');
    expect(groundSvg).not.toContain('data-wall-id="second_wall"');
    expect(groundSvg).not.toContain('data-underlay-id="underlay"');
    expect(secondSvg).toContain('data-wall-id="second_wall"');
    expect(secondSvg).not.toContain('data-wall-id="ground_wall"');
    expect(secondSvg).toContain('data-underlay-id="underlay"');
  });
});

describe('derived grayscale drawing preview', () => {
  it('preserves the original geometry, dimension and phase dash bytes', () => {
    const walls: Wall[] = [
      { id: 'gray-new', name: '新設壁', levelId: LEVEL_ID, start: { x: 1, y: 1 }, end: { x: 9, y: 1 }, thickness: 0.18, height: 3, baseOffset: 0, phase: 'new', locked: false },
      { id: 'gray-existing', name: '既存壁', levelId: LEVEL_ID, start: { x: 1, y: 3 }, end: { x: 9, y: 3 }, thickness: 0.12, height: 3, baseOffset: 0, phase: 'existing', locked: false },
      { id: 'gray-demolish', name: '撤去壁', levelId: LEVEL_ID, start: { x: 1, y: 5 }, end: { x: 9, y: 6 }, thickness: 0.1, height: 3, baseOffset: 0, phase: 'demolish', locked: false },
    ];
    const source = buildPlanSvg(floorplan({ walls }));
    const preview = grayscalePlanPreview(source);
    expect(preview).toContain('data-derived-preview="vector-grayscale"');
    expect(preview).toContain('正本ではありません');
    expect(preview).toContain('灰色用途記号試作（正本・施工・申請不可）');
    expect(preview).not.toContain('fill="#123456"');
    for (const m of preview.matchAll(/\s(?:fill|stroke)="#([a-f0-9]{6})(?:[a-f0-9]{2})?"/gi)) {
      expect(m[1].slice(0,2)).toBe(m[1].slice(2,4));
      expect(m[1].slice(0,2)).toBe(m[1].slice(4,6));
    }
    const canonical = (value: string) => value.replace(' data-derived-preview="vector-grayscale"', '')
      .replace('ベクター要素のグレースケール試作。下図は原色、正本ではありません。用途識別パターンは独自記号です。', '')
      .replace('灰色用途記号試作（正本・施工・申請不可）', '初期検討用図面（施工・申請用途不可）')
      .replace(/(\s(?:fill|stroke|stop-color)=")#[a-f0-9]{3,8}"/gi, '$1PAINT"');
    expect(canonical(preview)).toBe(canonical(source));
    expect(preview).toMatch(/data-wall-id="gray-existing"[^>]+stroke-dasharray="10 5 2 5"/);
    expect(preview).toMatch(/data-wall-id="gray-demolish"[^>]+stroke-dasharray="14 8"/);
    expect(preview).toContain('data-role="frontage-dimension" data-dimension-unit="mm" data-dimension-value-mm="10000"');
    expect(grayscalePlanPreview(source)).toBe(preview);
    expect(() => grayscalePlanPreview(preview)).toThrow();
  });
  it('preserves alpha, paint servers, text and original embedded underlay bytes', () => {
    const source = '<svg data-sheet-size="A3-landscape"><desc>plan</desc><rect fill="#F00a" stroke="none"/><rect fill="url(#hatch)" stroke="#0040ff80"/><image href="data:image/png;base64,AAAB"/><text fill="#123">#abcdef</text></svg>';
    const preview = grayscalePlanPreview(source);
    expect(preview).toContain('fill="#363636aa"');
    expect(preview).toContain('stroke="#40404080"');
    expect(preview).toContain('fill="url(#hatch)"');
    expect(preview).toContain('<image href="data:image/png;base64,AAAB"/>');
    expect(preview).toContain('>#abcdef</text>');
    expect(() => grayscalePlanPreview('<svg/>')).toThrow();
  });
});

describe('dedicated top margin scale-bar', () => {
  it('does not crowd intermediate metre numbers at a compressed print scale', () => {
    const svg=buildPlanSvg(floorplan({ project: { ...project, frontage: 120, depth: 160 } }));
    expect(Number(svg.match(/data-scale-denominator="([^"]+)"/)?.[1])).toBeGreaterThanOrEqual(200);
    expect(svg).toContain('data-role="scale-bar-start-label"');
    expect(svg).toContain('data-role="scale-bar-end-label"');
    expect(svg).not.toContain('data-role="scale-bar-intermediate-label"');
  });
  it.each([[10, 8], [12, 16]] as const)('keeps callouts clear at %sm × %sm without changing its physical length', (frontage, depth) => {
    const svg = buildPlanSvg(floorplan({ project: { ...project, frontage, depth } }));
    expect(svg).toContain('data-role="facade-design-label" data-annotation-rail="bottom-exterior"');
    expect(svg).toContain('data-role="scale-bar" data-annotation-rail="top-sheet-margin"');
    const roleNumber = (role: string, attr: string): number => Number(svg.match(new RegExp(`data-role="${role}"[^>]*\\s${attr}="([^"]+)"`))?.[1]);
    const startLabelY = roleNumber('scale-bar-start-label', 'y');
    const endLabelY = roleNumber('scale-bar-end-label', 'y');
    const titleY = roleNumber('scale-bar-title', 'y');
    const footprintTop = roleNumber('depth-dimension-line', 'y1');
    expect(titleY - 14).toBeGreaterThanOrEqual(0);
    expect(startLabelY).toBe(endLabelY);
    expect(endLabelY + 7).toBeLessThan(70);
    expect(footprintTop - (endLabelY + 7)).toBeGreaterThanOrEqual(4);
    const labelTopY = Array.from(svg.matchAll(/data-role="zone-label-knockout"[^>]+\sy="([^"]+)"/g), m=>Number(m[1]));
    expect(labelTopY.length).toBeGreaterThan(0);
    labelTopY.forEach(y => expect(y - endLabelY - 7).toBeGreaterThanOrEqual(4));
    const segmentWidths = Array.from(svg.matchAll(/data-role="scale-bar-segment"[^>]+\swidth="([^"]+)"/g), m=>Number(m[1]));
    const denominator = Number(svg.match(/data-scale-denominator="([^"]+)"/)?.[1]);
    expect(segmentWidths).toHaveLength(5);
    expect(segmentWidths.reduce((sum,x)=>sum+x,0) * 420/1400).toBeCloseTo(5000/denominator,6);
    const marks=[...svg.matchAll(/data-role="scale-bar-intermediate-label" data-meter-mark="(\d+)" x="([^"]+)" y="([^"]+)"[^>]*>(\d+)<\/text>/g)];
    expect(marks.map(m=>m[1])).toEqual(['1','2','3','4']);
    marks.forEach((m,i)=>{
      expect(m[4]).toBe(m[1]);
      expect(Number(m[2])-roleNumber('scale-bar-start-label','x')).toBeCloseTo((i+1)*1000/denominator/(420/1400),6);
      expect(Number(m[3])).toBe(startLabelY);
    });
  });
});

describe('preview-only zoning pattern identity', () => {
  it('uses the same distinct zoning symbols on plan, schedule and legend even when colors coincide', () => {
    const kinds = ['kitchen','storage','staff','restroom','dining','entrance'] as const;
    const zones: Zone[] = kinds.map((kind,i)=>({...zone,id:'hatch-'+kind,name:kind,kind,color:'#999999',x:1+(i%3)*2.5,y:1+Math.floor(i/3)*3,width:2,depth:2}));
    const doc=floorplan({project:{...project,frontage:9,depth:14},zones,fixtures:[]});
    const source=buildPlanSvg(doc), preview=grayscalePlanPreview(source);
    expect(source).not.toContain('id="plan-gray-zone-');
    for(const kind of kinds){
      const key='plan-gray-zone-'+kind;
      expect(source.match(new RegExp(`data-print-zone-kind="${kind}"[^>]+fill="#999999"`,'g'))).toHaveLength(3);
      expect(preview.match(new RegExp(`id="${key}"`,'g'))).toHaveLength(1);
      expect(preview.match(new RegExp(`data-print-zone-kind="${kind}"[^>]+fill="url\\(#${key}\\)"`,'g'))).toHaveLength(3);
    }
    const stripDerived=(svg:string)=>svg.replace(/<pattern id="plan-gray-zone-[a-z]+"[^>]*>[\s\S]*?<\/pattern>/g,'').replace(/(\sfill=")url\(#plan-gray-zone-[a-z]+\)"/g,'$1#999999"');
    const semanticTags=/<(?:rect|polygon) data-print-zone-kind="[^"]+"[^>]*>/g;
    const stripPaint=(tags:string[])=>tags.map(t=>t.replace(/(\s(?:fill|stroke)=")#[\da-f]+"/gi,'$1PAINT"'));
    expect(stripPaint(stripDerived(preview).match(semanticTags)??[])).toEqual(stripPaint(source.match(semanticTags)??[]));
    expect(preview.match(/<metadata[\s\S]*?<\/metadata>/)?.[0]).toBe(source.match(/<metadata[\s\S]*?<\/metadata>/)?.[0]);
    expect(grayscalePlanPreview(source)).toBe(preview);
  });
});

describe('rectangular overall dimension witness and line hierarchy',()=>{
  it('distinguishes dimension witnesses and ticks from facade bay marks without changing scale',()=>{
    const svg=buildPlanSvg(floorplan());
    const lines=(role:string)=>Array.from(svg.matchAll(new RegExp(`<line data-role="${role}"[^>]*>`,'g')),m=>m[0]);
    const n=(tag:string,attr:string)=>Number(tag.match(new RegExp(`\\s${attr}="([^"]+)"`))?.[1]);
    const frontage=lines('frontage-dimension-line')[0],depthLine=lines('depth-dimension-line')[0];
    const dimY=n(frontage,'y1'),dimX=n(depthLine,'x1'),left=n(frontage,'x1'),right=n(frontage,'x2'),top=n(depthLine,'y1'),bottom=n(depthLine,'y2');
    const denominator=Number(svg.match(/data-scale-denominator="([^"]+)"/)?.[1]);
    expect((right-left)*420/1400).toBeCloseTo(10000/denominator,6);
    expect((bottom-top)*420/1400).toBeCloseTo(8000/denominator,6);
    const fw=lines('frontage-dimension-witness'),dw=lines('depth-dimension-witness');
    expect(fw).toHaveLength(2);expect(dw).toHaveLength(2);
    fw.forEach((tag,i)=>{expect(n(tag,'x1')).toBeCloseTo([left,right][i],6);expect(n(tag,'x2')).toBeCloseTo(n(tag,'x1'),6);expect(n(tag,'y1')).toBeCloseTo(bottom+4,6);expect(n(tag,'y2')).toBeCloseTo(dimY+6,6);expect(n(tag,'stroke-width')).toBe(.8);});
    dw.forEach((tag,i)=>{expect(n(tag,'y1')).toBeCloseTo([top,bottom][i],6);expect(n(tag,'y2')).toBeCloseTo(n(tag,'y1'),6);expect(n(tag,'x1')).toBeCloseTo(left-4,6);expect(n(tag,'x2')).toBeCloseTo(dimX-6,6);});
    for(const axis of ['frontage','depth']){
      const ticks=lines(axis+'-dimension-tick');expect(ticks).toHaveLength(2);
      for(const tag of ticks){expect(n(tag,'x2')-n(tag,'x1')).toBeCloseTo(8,6);expect(n(tag,'y2')-n(tag,'y1')).toBeCloseTo(-8,6);expect(n(tag,'stroke-width')).toBe(1.4);}
    }
    expect(lines('facade-bay-axis').length).toBeGreaterThan(0);
    lines('facade-bay-axis').forEach(tag=>{expect(tag).toContain('stroke-dasharray="2 2"');expect(dimY-Math.max(n(tag,'y1'),n(tag,'y2'))).toBeGreaterThanOrEqual(8-1e-6);});
  });
});

it('does not assume rectangular witness origins for an L-shaped shell',()=>{
  const svg=buildPlanSvg(floorplan({project:{...project,shellPolygon:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:10,y:4},{x:10,y:8},{x:0,y:8}]}}));
  expect(svg).not.toContain('data-role="frontage-dimension-witness"');
  expect(svg).not.toContain('data-role="depth-dimension-witness"');
});

it('prints an actual table-only footprint and standalone rotated chair without implied seats',()=>{
  const exact: Fixture={...fixture,id:'exact-table',name:'SANDSBERG',kind:'table4',assetPresetId:'ikea-sandsberg-09420394-black',x:1,y:1,width:1.1,depth:0.67,rotation:0,phase:'new'};
  const chair: Fixture={...fixture,id:'standalone-chair',name:'椅子',kind:'chair',x:4,y:3,width:0.39,depth:0.47,height:0.77,rotation:37,phase:'new'};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[exact,chair]}));
  expect(svg).toContain('data-role="fixture-table-only-top" data-fixture-id="exact-table"');
  expect(svg).not.toContain('data-role="fixture-bundled-seat"');
  expect(svg).toContain('data-role="fixture-chair-seat" data-fixture-id="standalone-chair"');
  expect(svg).toContain('data-role="fixture-chair-back"');
  const scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
  for(const f of [exact,chair]){
    const points=svg.match(new RegExp(`<polygon points="([^"]+)"[^>]*data-fixture-id="${f.id}"`))?.[1];
    expect(points).toBeTruthy();
    const vertices=points!.split(' ').map(p=>p.split(',').map(Number));
    expect(vertices).toHaveLength(4);
    const distance=(a:number[],b:number[])=>Math.hypot(a[0]!-b[0]!,a[1]!-b[1]!)/scale;
    const edges=[distance(vertices[0]!,vertices[1]!),distance(vertices[1]!,vertices[2]!)].sort((a,b)=>a-b);
    const expected=[f.width,f.depth].sort((a,b)=>a-b);
    edges.forEach((value,i)=>expect(value).toBeCloseTo(expected[i]!,5));
  }
  const generic={...exact,id:'generic-table',assetPresetId:undefined,name:'一般4人テーブル'};
  const legacy=buildPlanSvg(floorplan({zones:[],fixtures:[generic]}));
  expect(legacy.match(/data-role="fixture-bundled-seat"/g)).toHaveLength(4);
  expect(legacy).not.toContain('data-role="fixture-table-only-top"');
});

it('enlarges usage swatches within their existing lanes without shifting the labels or extending long-label overlaps',()=>{
  const kinds=['kitchen','storage','service','restroom','entrance'] as const;
  const zones:Zone[]=kinds.map((kind,i)=>({...zone,id:`swatch-${kind}`,name:kind,kind,x:1+(i%3)*2.5,y:1+Math.floor(i/3)*3,width:2,depth:2}));
  const source=buildPlanSvg(floorplan({project:{...project,frontage:9,depth:14},zones,fixtures:[]}));
  const preview=grayscalePlanPreview(source);
  const n=(tag:string,name:string)=>Number(tag.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1]);
  for(const svg of [source,preview]){
    const rows=[...svg.matchAll(/(<rect data-print-zone-kind="[^"]+" data-print-zone-swatch="schedule"[^>]*\/>)[\s\n]*(<text[^>]*>)/g)];
    expect(rows).toHaveLength(kinds.length);
    for(const m of rows){
      const sample=m[1]!,label=m[2]!;
      expect(n(sample,'width')).toBe(22);expect(n(sample,'height')).toBe(20);
      expect(n(label,'x')-n(sample,'x')-n(sample,'width')).toBe(4);
    }
    const footer=[...svg.matchAll(/(<rect data-print-zone-kind="[^"]+" data-print-zone-swatch="footer"[^>]*\/>)[\s\n]*(<text[^>]*>)/g)];
    expect(footer).toHaveLength(kinds.length);
    footer.forEach((m,i)=>{
      const sample=m[1]!,label=m[2]!,size=n(sample,'width');
      expect(size).toBe(18);expect(n(sample,'height')).toBe(18);
      expect(n(label,'x')-n(sample,'x')-size).toBeCloseTo(5,6);
      const text=['厨房','バックヤード','サービスカウンター','トイレ','出入口'][i]!;
      const end=n(label,'x')+auditScheduleTextWidth(text,14);
      expect(end).toBeLessThanOrEqual(1320);
      if(i+1<footer.length)expect(n(footer[i+1]![1]!,'x')-end).toBeGreaterThanOrEqual(7.9);
    });
  }
  expect(preview).toMatch(/data-print-zone-kind="kitchen" data-print-zone-swatch="schedule"[^>]+fill="url\(#plan-gray-zone-kitchen\)"/);
  expect(preview).toMatch(/data-print-zone-kind="restroom" data-print-zone-swatch="footer"[^>]+fill="url\(#plan-gray-zone-restroom\)"/);
});

it('uses spare wide-sheet margin for registered fixture specs and surface support without changing scale',()=>{
  const table:Fixture={...fixture,id:'qa-table',name:'SANDSBERG',kind:'table4',assetPresetId:'ikea-sandsberg-09420394-black',manufacturer:'IKEA',model:'SANDSBERG',width:1.1,depth:.67,height:.75,x:2,y:4,rotation:0,phase:'new'};
  const chair:Fixture={...fixture,id:'qa-chair',name:'独立椅子',kind:'chair',width:.48,depth:.52,height:.85,x:3.2,y:4,rotation:0,phase:'new'};
  const pos:Fixture={...fixture,id:'qa-pos',name:'POS',kind:'register',width:.3,depth:.2,height:.25,x:2.3,y:4.2,rotation:0,placementMode:'surface',supportFixtureId:table.id,phase:'new'};
  const source=buildPlanSvg(floorplan({fixtures:[table,chair,pos]}));
  expect(source).toContain('data-scale-denominator="50"');
  expect(source).toContain('data-role="registered-fixture-schedule" data-visible-count="3" data-total-count="3"');
  expect(source).toContain('IKEA SANDSBERG');
  expect(source).toContain('W1100 × D670 × H750');
  expect(source).toContain('W480 × D520 × H850');
  expect(source).toContain('載置: SANDSBERG');
  const panelX=Number(source.match(/data-role="registered-fixture-schedule-background"[^>]*?\sx="([^"]+)"/)?.[1]);
  const right=Number(source.match(/data-role="frontage-dimension-line"[^>]+x2="([^"]+)"/)?.[1]);
  expect(panelX-right).toBeGreaterThanOrEqual(18-1e-6);
  const narrow=buildPlanSvg(floorplan({project:{...project,frontage:18,depth:8},fixtures:[table,chair,pos]}));
  expect(narrow).not.toContain('data-role="registered-fixture-schedule"');
});

it('groups same SKU and dimensions even with different fixture type IDs, but separates each support and phase',()=>{
  const table:Fixture={...fixture,id:'group-table',name:'台A',kind:'table4',assetPresetId:'ikea-sandsberg-09420394-black',manufacturer:'IKEA',model:'SANDSBERG',width:1.1,depth:.67,height:.75,x:2,y:4,rotation:0,phase:'new'};
  const chair:Fixture={...fixture,id:'group-chair',name:'独立椅子',kind:'chair',width:.48,depth:.52,height:.85,x:3.2,y:4,rotation:0,phase:'new'};
  const pos:Fixture={...fixture,id:'group-pos',name:'POS',kind:'register',assetPresetId:'teraoka-web3800p-g3-customer104',manufacturer:'寺岡精工',model:'Web3800P G3',fixtureTypeId:'unique-1',width:.36,depth:.368,height:.332,x:2.2,y:4.05,rotation:0,placementMode:'surface',supportFixtureId:table.id,phase:'new'};
  const twin={...pos,id:'group-pos-2',fixtureTypeId:'unique-2',x:2.6};
  const existing:Fixture={...pos,id:'group-pos-old',phase:'existing'};
  const otherSupport:Fixture={...table,id:'other-support',assetPresetId:undefined,kind:'counter',name:'別支持台',x:5,y:5};
  const otherPos={...pos,id:'group-pos-other',supportFixtureId:otherSupport.id,x:5.1,y:5.1};
  const grouped=buildPlanSvg(floorplan({fixtures:[table,chair,{...chair,id:'group-chair-2',x:4.3},pos,twin,existing,otherSupport,otherPos]}));
  expect(grouped).toContain('data-role="registered-fixture-schedule" data-visible-count="7" data-total-count="7" data-visible-group-count="5" data-total-group-count="5"');
  expect(grouped).toContain('登録寸法 7/7点・5組（mm）');
  expect(grouped.match(/data-quantity="2"/g)).toHaveLength(2);
  expect(grouped).toContain('載置: 別支持台');
  expect(grouped).toContain('data-phase="existing"');
});

it('draws wall equipment as a reference projection and never invents an invalid mount height',()=>{
  const ac:Fixture={...fixture,id:'wall-ac',name:'壁付AC',kind:'aircon',placementMode:'wall',hostWallId:'missing-wall',hostWallSide:1,width:.799,depth:.385,height:.295,x:2,y:1,rotation:0,phase:'new'};
  const svg=buildPlanSvg(floorplan({fixtures:[ac],walls:[]}));
  expect(svg).toMatch(/<polygon points="[^"]+"[^>]*fill-opacity="0.18"[^>]*stroke-dasharray="5 3"[^>]*data-fixture-id="wall-ac"[^>]*data-wall-host-id="missing-wall"[^>]*data-wall-host-status="needs-review"/);
  expect(svg).not.toContain('data-reference-fl-base-mm');
});

it('draws the fixed MSD receiver as a square physical plan symbol',()=>{
  const msd:Fixture={...fixture,id:'msd-test',kind:'custom',phase:'new',name:'MSD-L5151',manufacturer:'マルゼン',model:'MSD-L5151',assetPresetId:'maruzen-msdl5151',shapeKey:'open-lift-dish-dispenser',placementMode:'floor',width:.53,depth:.64,height:.90,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[msd]}));
  const rect=svg.match(/<rect data-role="fixture-dish-dispenser-receiver"[^>]+>/)?.[0];
  expect(rect).toBeDefined();
  const attr=(name:string)=>Number(rect?.match(new RegExp(' '+name+'="([^"]+)"'))?.[1]);
  expect(attr('width')).toBeGreaterThan(0);
  expect(attr('width')).toBeCloseTo(attr('height'),6);
  expect(svg).not.toContain('fixture-knife-board-cabinet');
});

it('draws the deployed X-J bag opening in its nominal plan proportions',()=>{
  const xj:Fixture={...fixture,id:'xj-test',kind:'custom',phase:'new',name:'CA387-000X-MB',assetPresetId:'yamazaki-ca387000xmb',shapeKey:'x-frame-dust-cart-open',placementMode:'floor',width:.71,depth:.66,height:.95,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[xj]}));
  const rect=svg.match(/<rect data-role="fixture-xj-open-bag"[^>]+>/)?.[0];
  expect(rect).toBeDefined();
  const attr=(name:string)=>Number(rect?.match(new RegExp(' '+name+'="([^"]+)"'))?.[1]);
  expect(attr('width')/attr('height')).toBeCloseTo(460/530,6);
});

it('draws exactly 24 authored octagonal P-24 holder openings',()=>{
  const p:Fixture={...fixture,id:'p24-test',kind:'custom',phase:'new',name:'YA-97L-ID-BL',assetPresetId:'yamazaki-ya97lidbl',shapeKey:'umbrella-stand-octo-open',placementMode:'floor',width:.972,depth:.208,height:.54,rotation:180};
  const small=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(small).not.toContain('fixture-p24-octo-slot'); // Preserve minimum symbol size at normal sheet scale.
  const svg=buildPlanSvg(floorplan({project:{...project,frontage:4,depth:3},zones:[],fixtures:[p]}),{drawingScaleMode:'fit'});
  const slots=Array.from(svg.matchAll(/<polygon data-role="fixture-p24-octo-slot" points="([^"]+)"/g));
  expect(slots).toHaveLength(24);
  expect(slots.every(m=>m[1].trim().split(' ').length===8)).toBe(true);
});

it('draws the guide pole circular base without a deployed belt',()=>{
  const p:Fixture={...fixture,id:'yg-test',kind:'custom',phase:'new',name:'YG-41L-PC',assetPresetId:'yamazaki-yg41lpc',shapeKey:'guide-pole-belt-stowed',placementMode:'floor',width:.406,depth:.406,height:.972,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  const base=svg.match(/<ellipse data-role="fixture-guide-pole-base"[^>]+>/)?.[0];
  expect(base).toBeDefined();
  const val=(k:string)=>Number(base?.match(new RegExp(' '+k+'="([^"]+)"'))?.[1]);
  expect(val('rx')).toBeGreaterThan(0);expect(val('rx')).toBeCloseTo(val('ry'),6);
});

it('draws a blank sign C octagonal base and physical upper cover aspect',()=>{
  const p:Fixture={...fixture,id:'yo-test',kind:'custom',phase:'new',name:'YO-52L-PC',assetPresetId:'yamazaki-yo52lpc',shapeKey:'sign-brilliant-c-blank',placementMode:'floor',width:.460,depth:.300,height:.680,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  const base=svg.match(/<polygon data-role="fixture-sign-c-base" points="([^"]+)"/)?.[1];
  expect(base?.trim().split(' ')).toHaveLength(8);
  const top=svg.match(/<rect data-role="fixture-sign-c-top"[^>]+>/)?.[0];
  expect(top).toBeDefined();
  const val=(k:string)=>Number(top?.match(new RegExp(' '+k+'="([^"]+)"'))?.[1]);
  expect(val('width')/val('height')).toBeCloseTo(450/55,6);
});

it('draws two side rails of the empty bakery rack, not a filled tray symbol',()=>{
  const p:Fixture={...fixture,id:'mbrc-test',kind:'custom',phase:'new',name:'MBRC-620',assetPresetId:'maruzen-mbrc620',shapeKey:'bakery-rack-cart-empty',placementMode:'floor',width:.495,depth:.620,height:1.705,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  const rails=Array.from(svg.matchAll(/<rect data-role="fixture-mbrc-side-rail"[^>]+>/g));
  expect(rails).toHaveLength(2);
  const val=(r:string,k:string)=>Number(r.match(new RegExp(' '+k+'="([^"]+)"'))?.[1]);
  expect(val(rails[0][0],'width')/val(rails[0][0],'height')).toBeCloseTo(38/600,6);
});

it('draws the fixed YB support foot plate and seat separately',()=>{
  const p:Fixture={...fixture,id:'yb-test',kind:'custom',phase:'new',name:'YB-173L-LE',assetPresetId:'yamazaki-yb173lle-min600',shapeKey:'stand-support-chair-min600',placementMode:'floor',width:.430,depth:.375,height:.600,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  const plate=svg.match(/<rect data-role="fixture-yb-standing-plate"[^>]+>/)?.[0],seat=svg.match(/<rect data-role="fixture-yb-seat"[^>]+>/)?.[0];
  expect(plate).toBeDefined();expect(seat).toBeDefined();
  const val=(r:string|undefined,k:string)=>Number(r?.match(new RegExp(' '+k+'="([^"]+)"'))?.[1]);
  expect(val(plate,'width')/val(plate,'height')).toBeCloseTo(430/375,6);
  expect(val(seat,'width')/val(seat,'height')).toBeCloseTo(375/180,6);
});

it('draws the three independent bench seats with nominal authored gaps',()=>{
  const p:Fixture={...fixture,id:'bench-test',kind:'custom',phase:'new',name:'YB-168L-WN',assetPresetId:'yamazaki-yb168lwn',shapeKey:'three-seat-plywood-bench',placementMode:'floor',width:1.480,depth:.395,height:.430,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  const seats=Array.from(svg.matchAll(/<rect data-role="fixture-yb168-seat"[^>]+>/g));
  expect(seats).toHaveLength(3);
  const val=(r:string,k:string)=>Number(r.match(new RegExp(' '+k+'="([^"]+)"'))?.[1]);
  expect(val(seats[0][0],'width')/val(seats[0][0],'height')).toBeCloseTo(480/395,6);
  expect((val(seats[1][0],'x')-val(seats[0][0],'x'))/val(seats[0][0],'width')).toBeCloseTo(500/480,6);
});

it('draws open shopping-cart frame and separate handle without basket fill',()=>{
  const p:Fixture={...fixture,id:'cart-test',kind:'custom',phase:'new',name:'PVN901E-C100',assetPresetId:'yamato-pvn901ec100',shapeKey:'shopping-cart-two-tier-empty',placementMode:'floor',width:.521,depth:.571,height:.951,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<rect data-role="fixture-pvn901-upper-frame"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<line data-role="fixture-pvn901-handle"[^>]+>/g)).toHaveLength(1);
});

it('draws empty SL20 rim and two independent folded handles',()=>{
  const p:Fixture={...fixture,id:'basket-test',kind:'custom',phase:'new',name:'SL-20',assetPresetId:'yamato-sl20-red-darkgray-folded',shapeKey:'shopping-basket-perforated-folded',placementMode:'surface',width:.510,depth:.360,height:.240,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<rect data-role="fixture-sl20-open-rim"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<path data-role="fixture-sl20-folded-handle"[^>]+>/g)).toHaveLength(2);
});

it('draws the open garment rack bar, H-base ends and four feet without a shelf',()=>{
  const p:Fixture={...fixture,id:'rack-test',kind:'custom',phase:'new',name:'61-818-91-2',assetPresetId:'storeexpress-61-818-91-2-black-min1160',shapeKey:'garment-rack-h-base-min1160',placementMode:'floor',width:1.25,depth:.470,height:1.160,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<line data-role="fixture-garment-rack-bar"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<line data-role="fixture-garment-rack-h-base"[^>]+>/g)).toHaveLength(2);
  expect(svg.match(/<ellipse data-role="fixture-garment-rack-foot"[^>]+>/g)).toHaveLength(4);
});

it('draws fitting room three open walls and stage without a curtain',()=>{
  const p:Fixture={...fixture,id:'fitting-test',kind:'custom',phase:'new',name:'61-427-34-1',assetPresetId:'storeexpress-61-427-34-1-white-curtainless',shapeKey:'fitting-room-curtainless-open-top',placementMode:'floor',width:.870,depth:.900,height:2.100,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<path data-role="fixture-fitting-room-open-walls"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<rect data-role="fixture-fitting-room-stage"[^>]+>/g)).toHaveLength(1);
});

it('draws shoe-fitting stool center cushion and two distinct end mirrors',()=>{
  const p:Fixture={...fixture,id:'shoe-test',kind:'custom',phase:'new',name:'61-139-7-1',assetPresetId:'storeexpress-61-139-7-1-shoe-mirror-stool',shapeKey:'shoe-mirror-stool-dual-ended',placementMode:'floor',width:.760,depth:.355,height:.400,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<rect data-role="fixture-shoe-stool-seat"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<rect data-role="fixture-shoe-stool-end-mirror"[^>]+>/g)).toHaveLength(2);
});

it('draws the A-frame signage front and rear independently with front screen mark',()=>{
  const p:Fixture={...fixture,id:'signage-test',kind:'custom',phase:'new',name:'CM-691',assetPresetId:'first-comabo-cm691-yellow-open',shapeKey:'signage-digital-a-frame-open',placementMode:'floor',width:.330,depth:.380,height:.887,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<rect data-role="fixture-signage-front-panel"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<rect data-role="fixture-signage-rear-panel"[^>]+>/g)).toHaveLength(1);
  expect(svg.match(/<line data-role="fixture-signage-screen-front"[^>]+>/g)).toHaveLength(1);
});

it('draws two separate sink bowl symbols and two drain marks',()=>{
  const p:Fixture={...fixture,id:'bs2-test',kind:'custom',phase:'new',name:'BS2-126N',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',placementMode:'floor',width:1.2,depth:.6,height:.8,rotation:180};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[p]}));
  expect(svg.match(/<rect data-role="fixture-twin-sink-bowl"[^>]+>/g)).toHaveLength(2);
  expect(svg.match(/<ellipse data-role="fixture-twin-sink-drain"[^>]+>/g)).toHaveLength(2);
});

it('projects the exact ceiling panel with the native full-cover gate, no false FL and an unchanged generic control',()=>{
  const panel:Fixture={...fixture,id:'panel-plan',name:'PLP-P160EWF',kind:'aircon',placementMode:'ceiling',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',shapeKey:'aircon-cassette-panel',x:1,y:1,width:.95,depth:.95,height:.04,rotation:30,phase:'new'};
  const generic:Fixture={...panel,id:'generic-plan',assetPresetId:undefined,name:'一般天井機器',x:4};
  const ceiling:Ceiling={id:'panel-ceiling',levelId:LEVEL_ID,name:'天井',x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
  const d=floorplan({fixtures:[panel,generic],ceilings:[ceiling]});
  const valid=buildPlanSvg(d),invalid=buildPlanSvg({...d,ceilings:[{...ceiling,width:1.5}]});
  const tag=(svg:string,id:string)=>svg.match(new RegExp(`<polygon[^>]+data-fixture-id="${id}"[^>]*>`))?.[0]??'';
  const a=tag(valid,panel.id),b=tag(invalid,panel.id);
  expect(a).toContain('data-ceiling-host-status="valid" data-reference-fl-base-mm="2360"');
  expect(a).toContain('stroke-dasharray="5 3"');
  expect(b).toContain('data-ceiling-host-status="needs-review"');expect(b).not.toContain('data-reference-fl-base-mm');
  expect(b).toContain('stroke-dasharray="2 2"');expect(invalid).toContain('data-role="ceiling-panel-review-sign"');
  expect(valid).not.toContain('data-role="ceiling-panel-review-sign"');
  expect(tag(valid,generic.id)).toEqual(tag(invalid,generic.id));expect(tag(valid,generic.id)).not.toContain('data-ceiling-host-status');
  for(const key of ['points','data-registered-width-mm','data-registered-depth-mm','data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm']){
    const attr=(t:string)=>t.match(new RegExp(` ${key}="([^"]*)"`))?.[1];expect(attr(a)).toEqual(attr(b));
  }
  expect(valid.match(/data-scale-denominator="[^"]+"/)?.[0]).toEqual(invalid.match(/data-scale-denominator="[^"]+"/)?.[0]);
  expect(valid).toContain('天井パネル:破線・!要確認');expect(invalid).toContain('天井パネル:破線・!要確認');
  const preview=grayscalePlanPreview(invalid);expect(preview).toContain('stroke-dasharray="2 2"');expect(preview).toContain('data-role="ceiling-panel-review-sign"');
  expect(buildPlanSvg(d)).toEqual(valid);
  // Short mark legend must keep the native title-block frame eligible.
  for(const svg of [valid,invalid])expect(splitOverallDimensionsForPdf(parseSvg(svg),true)?.vectorRects.some(r=>r.widthMm===378&&r.heightMm===36.6)).toBe(true);
});

it('draws the MEG reference plate, guards, grease opening and schematic controls inside the rotated envelope',()=>{
  const griddle:Fixture={...fixture,id:'meg-plan',name:'MEG-066',kind:'custom',fixtureTypeId:undefined,assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',placementMode:'surface',width:.6,depth:.63,height:.4,x:1,y:2,rotation:30,phase:'new'};
  const svg=buildPlanSvg(floorplan({zones:[],fixtures:[griddle]}));
  const el=(role:string)=>[...svg.matchAll(new RegExp(`<[^>]+data-role="${role}"[^>]*>`, 'g'))].map(m=>m[0]);
  const at=(tag:string,name:string)=>Number(tag.match(new RegExp(` ${name}="([^"]+)"`))?.[1]);
  const scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
  const plate=el('fixture-meg-plate')[0]!;expect(plate).toBeTruthy();
  expect(at(plate,'width')/scale*1000).toBeCloseTo(550,4);expect(at(plate,'height')/scale*1000).toBeCloseTo(470,4);
  const x=at(plate,'x'),y=at(plate,'y');
  const cx=x+at(plate,'width')/2,cy=y+180/1000*scale;
  const guard=el('fixture-meg-guard');expect(guard).toHaveLength(3);
  expect((at(guard[0]!,'y1')-cy)/scale*1000).toBeCloseTo(292.5,4);
  const grease=el('fixture-meg-grease-opening')[0]!;expect(at(grease,'width')/scale*1000).toBeCloseTo(100,4);expect(at(grease,'height')/scale*1000).toBeCloseTo(68,4);
  const controls=el('fixture-meg-control');expect(controls).toHaveLength(2);
  expect(controls.map(tag=>(at(tag,'cx')-cx)/scale*1000)).toEqual([expect.closeTo(-171,4),expect.closeTo(171,4)]);
  expect(controls.every(tag=>at(tag,'cy')-at(tag,'ry')>=cy-.315*scale-1e-6)).toBe(true);
  expect(svg).toMatch(/<polygon[^>]+data-fixture-id="meg-plan"[^>]+data-registered-width-mm="600" data-registered-depth-mm="630"/);
});

it('shares the editor grounded support paint order without changing authored geometry, phase or schedule indices',()=>{
 const support:Fixture={...fixture,id:'late-table',name:'台',kind:'counter',x:1,y:1,width:1.5,depth:1.2,height:.85,rotation:0,phase:'new'};
 const child:Fixture={...fixture,id:'early-device',name:'卓上機器',kind:'custom',x:1.3,y:1.3,width:.6,depth:.5,height:.4,rotation:30,phase:'new',placementMode:'surface',supportFixtureId:support.id};
 const failed:Fixture={...child,id:'invalid-device',x:7,y:4};
 const old:Fixture={...fixture,id:'retired-floor',phase:'demolish',x:6,y:5};
 const list=[child,failed,old,support];const d=floorplan({fixtures:list,zones:[]});const before=JSON.stringify(d);
 const svg=buildPlanSvg(d);const polygon=(id:string)=>svg.match(new RegExp(`<polygon[^>]+data-fixture-id="${id}"[^>]*>`))?.[0]??'';
 const order=[...svg.matchAll(/<polygon[^>]+data-fixture-id="([^"]+)"[^>]*>/g)].map(m=>m[1]);expect(order).toEqual(['invalid-device','retired-floor','late-table','early-device']);
 expect(polygon('retired-floor')).toContain('stroke="#bd4f49" stroke-dasharray="7 4"');
 expect(polygon('early-device')).toContain('data-surface-support-status="grounded"');expect(polygon('invalid-device')).toContain('data-surface-support-status="invalid"');
 expect(JSON.stringify(d)).toBe(before);
 const canonical=buildPlanSvg({...d,fixtures:[failed,old,support,child]});
 for(const f of list)expect(canonical.match(new RegExp(`<polygon[^>]+data-fixture-id="${f.id}"[^>]*>`))?.[0]).toBe(polygon(f.id));
});

it('draws lateral showcase closed front glass and black back inside the unchanged 954×419 envelope, without changing generic shelves',()=>{
 const s:Fixture={...fixture,id:'showcase',name:'61-830-39-2',kind:'shelf',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',width:.954,depth:.419,height:1.8,x:2,y:2,rotation:30,phase:'new',color:'#24282b'};
 const svg=buildPlanSvg(floorplan({fixtures:[s],zones:[]}));const role=(name:string)=>[...svg.matchAll(new RegExp(`<[^>]+data-role="${name}"[^>]*>`,'g'))].map(m=>m[0]);const at=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]);
 const scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);const doors=role('fixture-lateral-front-door'),back=role('fixture-lateral-black-back'),sides=role('fixture-lateral-side-glass');expect(doors).toHaveLength(2);expect(sides).toHaveLength(2);expect(back).toHaveLength(1);
 expect((at(back[0]!,'y1')-at(doors[0]!,'y1'))*1000/scale).toBeCloseTo(384,4);expect((at(doors[1]!,'y1')-at(doors[0]!,'y1'))*1000/scale).toBeCloseTo(10,4);
 expect((at(doors[0]!,'x2')-at(doors[0]!,'x1'))*1000/scale).toBeCloseTo(462,4);expect(role('fixture-lateral-shelf-reference')).toHaveLength(0);
 expect(svg).toMatch(/data-fixture-id="showcase"[^>]*data-registered-width-mm="954" data-registered-depth-mm="419"/);
 const generic=buildPlanSvg(floorplan({fixtures:[{...s,shapeKey:undefined,assetPresetId:undefined}],zones:[]}));expect(generic).not.toContain('fixture-lateral-front-door');expect(generic).not.toContain('fixture-lateral-black-back');
});

it('uses the dedicated nocria static pod/grille reference inside the 798×396 wall projection and keeps legacy aircon marks',()=>{
 const f:Fixture={...fixture,id:'nocria',name:'AS-X404R2-W',kind:'aircon',shapeKey:'aircon-wall-dual-side-pods' as Fixture['shapeKey'],assetPresetId:'fujitsu-as-x404r2',placementMode:'wall',width:.798,depth:.396,height:.293,x:1,y:1,rotation:30,phase:'new'};
 const svg=buildPlanSvg(floorplan({fixtures:[f],zones:[]}));const role=(name:string)=>[...svg.matchAll(new RegExp(`<[^>]+data-role="${name}"[^>]*>`,'g'))].map(m=>m[0]);const val=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]);const scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const pods=role('fixture-nocria-pod-seam'),grille=role('fixture-nocria-upper-grille')[0]!,front=role('fixture-nocria-front-fascia')[0]!;expect(pods).toHaveLength(2);expect((val(pods[1]!,'x1')-val(pods[0]!,'x1'))*1000/scale).toBeCloseTo(700,4);expect(val(grille,'width')*1000/scale).toBeCloseTo(590,4);expect(val(grille,'height')*1000/scale).toBeCloseTo(241,4);expect((val(front,'y1')-val(pods[0]!,'y1'))*1000/scale).toBeCloseTo(28,4);expect(svg).toMatch(/data-fixture-id="nocria"[^>]+data-registered-width-mm="798" data-registered-depth-mm="396"/);
 expect(buildPlanSvg(floorplan({fixtures:[{...f,shapeKey:'aircon-wall'}],zones:[]}))).not.toContain('fixture-nocria-pod-seam');
});

it('renders exact checkout lane tower separate from canonical counter and preserves ambiguous legacy POS marks',()=>{
 const f:Fixture={...fixture,id:'checkout',name:'WebSpeezaSL-S',kind:'register',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],assetPresetId:'teraoka-webspeeza-sl-s',placementMode:'floor',width:1.7,depth:.45,height:1.38,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(name:string)=>svg.match(new RegExp(`<[^>]+data-role="${name}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const tower=get('fixture-checkout-tower'),front=get('fixture-checkout-monitor-front');
 expect(n(tower,'width')*1000/scale).toBeCloseTo(480,5);expect(n(tower,'height')*1000/scale).toBeCloseTo(170,5);expect(n(front,'y1')).toBe(n(tower,'y'));expect(n(front,'x1')).toBe(n(tower,'x'));expect(n(front,'x2')-n(front,'x1')).toBeCloseTo(n(tower,'width'),8);
 expect(tower).toContain('data-reference-counter-top-mm="630"');expect(tower).toContain('data-reference-tower-height-mm="750"');expect(tower).toContain('stroke-dasharray="3 2"');
 expect(svg).toMatch(/data-fixture-id="checkout"[^>]+data-registered-width-mm="1700" data-registered-depth-mm="450"/);
 expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout'}],zones:[]}));expect(old).not.toContain('fixture-checkout-tower');expect(old).not.toContain('fixture-checkout-monitor-front');
});

it('uses a separate full MSHC drawing-example ramp reference without upgrading old D1000 cabinets or changing occupied footprint',()=>{
 const f:Fixture={...fixture,id:'mshc-ramp',name:'MSHC-30SE',kind:'custom',shapeKey:'cart-in-disinfection-cabinet-ramp-reference' as Fixture['shapeKey'],assetPresetId:'maruzen-mshc30se-ramp-reference',placementMode:'floor',width:1.35,depth:1.3,height:2,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(name:string)=>svg.match(new RegExp(`<[^>]+data-role="${name}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const body=get('fixture-mshc-body'),ramp=get('fixture-mshc-ramp-reference'),front=get('fixture-mshc-body-front');
 expect(n(body,'width')*1000/scale).toBeCloseTo(1350,4);expect(n(body,'height')*1000/scale).toBeCloseTo(1000,4);expect(n(ramp,'height')*1000/scale).toBeCloseTo(300,4);
 expect(n(ramp,'y')+n(ramp,'height')).toBeCloseTo(n(body,'y'),8);expect(n(front,'y1')).toBe(n(body,'y'));expect(n(front,'x2')-n(front,'x1')).toBeCloseTo(n(body,'width'),8);
 expect(ramp).toContain('data-reference-kind="installation-example-not-standard"');expect(ramp).toContain('data-reference-rise-status="estimated"');expect(ramp).toContain('stroke-dasharray="3 2"');
 expect(svg).toMatch(/data-fixture-id="mshc-ramp"[^>]+data-registered-width-mm="1350" data-registered-depth-mm="1300"/);
 expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid',depth:1}],zones:[]}));expect(old).not.toContain('fixture-mshc-ramp-reference');expect(old).not.toContain('fixture-mshc-body');
 const spoof=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'maruzen-mshc-30se'}],zones:[]}));expect(spoof).not.toContain('fixture-mshc-ramp-reference');
});

it('draws XFX direct ceiling review from the same host gate, no false FL for spoof/wrong mode, keeps legacy panel exact',()=>{
 const light:Fixture={...fixture,id:'xfx-plan',name:'XFX450DEN LE9',kind:'custom',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',placementMode:'ceiling',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface' as Fixture['shapeKey'],x:1,y:1,width:1.25,depth:.23,height:.05,rotation:30,phase:'new'};
 const panel:Fixture={...fixture,id:'panel-control',name:'PLP-P160EWF',kind:'aircon',placementMode:'ceiling',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',shapeKey:'aircon-cassette-panel',x:4,y:1,width:.95,depth:.95,height:.04,rotation:30,phase:'new'};
 const ceiling:Ceiling={id:'light-ceiling',levelId:LEVEL_ID,name:'天井',x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false},panelHost={...ceiling,id:'panel-host',x:3};
 const d=floorplan({fixtures:[light,panel],ceilings:[ceiling,panelHost]});const before=JSON.stringify(d);
 const svg=buildPlanSvg(d),invalid=buildPlanSvg({...d,ceilings:[{...ceiling,width:1.5},panelHost]});
 const tag=(s:string,id:string)=>s.match(new RegExp(`<polygon[^>]+data-fixture-id="${id}"[^>]*>`))?.[0]??'';
 const cover=svg.match(/<rect[^>]+data-role="fixture-xfx-cover-reference"[^>]*>/)?.[0]??'',n=(s:string,k:string)=>Number(s.match(new RegExp(` ${k}="([^"]+)"`))?.[1]);const scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 expect(n(cover,'width')*1000/scale).toBeCloseTo(1210,4);expect(n(cover,'height')*1000/scale).toBeCloseTo(76,4);expect(cover).toContain('independent-static-approximation');
 expect(tag(svg,light.id)).toContain('data-projection-purpose="ceiling-light" data-ceiling-host-status="valid" data-reference-fl-base-mm="2350"');
 expect(tag(invalid,light.id)).toContain('data-ceiling-host-status="needs-review"');expect(tag(invalid,light.id)).not.toContain('data-reference-fl-base-mm');expect(invalid).toContain('data-role="ceiling-light-review-sign"');
 expect(tag(svg,panel.id)).toContain('data-projection-purpose="ceiling-panel" data-ceiling-host-status="valid" data-reference-fl-base-mm="2360"');expect(tag(svg,panel.id)).toEqual(tag(invalid,panel.id));
 for(const f of [{...light,assetPresetId:undefined},{...light,placementMode:'floor' as const},{...light,width:1.3},{...light,manufacturer:'unknown'}]){
  const raw={...d,fixtures:[f,panel]},s=buildPlanSvg(raw);expect(tag(s,f.id)).toContain('data-ceiling-host-status="needs-review"');expect(tag(s,f.id)).not.toContain('data-reference-fl-base-mm');
 }
 const dupe=buildPlanSvg({...d,ceilings:[ceiling,panelHost,{...ceiling,id:'repeat'}]});expect(tag(dupe,light.id)).toContain('needs-review');
 expect(svg).toContain('天井投影:破線・!要確認');expect(invalid).toContain('天井投影:破線・!要確認');expect(grayscalePlanPreview(invalid)).toContain('data-role="ceiling-light-review-sign"');
 expect(JSON.stringify(d)).toBe(before);expect(buildPlanSvg(d)).toBe(svg);
 for(const s of [svg,invalid])expect(splitOverallDimensionsForPdf(parseSvg(s),true)?.vectorRects.some(r=>r.widthMm===378&&r.heightMm===36.6)).toBe(true);
});

it('draws QT300 static base and approximate screen only for the new exact ID/shape',()=>{
 const f:Fixture={...fixture,id:'qt300',name:'QT-300',kind:'register',shapeKey:'pos-compact-15-integrated-printer' as Fixture['shapeKey'],assetPresetId:'toshibatec-qt300-15-white-max419',placementMode:'surface',width:.359,depth:.28,height:.419,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(role:string)=>svg.match(new RegExp(`<[^>]+data-role="${role}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const base=get('fixture-qt300-base'),screen=get('fixture-qt300-screen-reference');
 expect(n(base,'width')*1000/scale).toBeCloseTo(265,5);expect(n(base,'height')*1000/scale).toBeCloseTo(271,5);
 expect(n(screen,'width')*1000/scale).toBeCloseTo(359,5);expect(n(screen,'height')*1000/scale).toBeCloseTo(118,5);expect(n(base,'y')-n(screen,'y')).toBeCloseTo(9*scale/1000,5);
 expect(screen).toContain('data-reference-kind="independent-static-approximation"');expect(JSON.stringify(d)).toBe(before);
 for(const old of [{...f,assetPresetId:'toshibatec-qt300'},{...f,shapeKey:'pos-register' as Fixture['shapeKey']}])expect(buildPlanSvg(floorplan({fixtures:[old],zones:[]}))).not.toContain('fixture-qt300-base');
});

it('draws RFT closed full 476mm and separate 450mm support deck reference without changing legacy freezer symbols',()=>{
 const f:Fixture={...fixture,id:'rft',name:'RFT-120MTCJ',kind:'freezer',shapeKey:'cold-freezer-worktable-closed' as Fixture['shapeKey'],assetPresetId:'hoshizaki-rft120mtcj-handle476',placementMode:'floor',width:1.2,depth:.476,height:.8,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(role:string)=>svg.match(new RegExp(`<[^>]+data-role="${role}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const deck=get('fixture-rft-deck'),strip=get('fixture-rft-handle-exclusion-reference');
 expect(n(deck,'height')*1000/scale).toBeCloseTo(450,5);expect(n(strip,'height')*1000/scale).toBeCloseTo(26,5);expect(n(deck,'y')-n(strip,'y')).toBeCloseTo(n(strip,'height'),8);
 expect(deck).toContain('data-reference-rear-offset-mm="13"');expect(svg.match(/data-role="fixture-rft-handle-reference"/g)).toHaveLength(2);
 expect(JSON.stringify(d)).toBe(before);
 for(const old of [{...f,assetPresetId:'hoshizaki-rft120mncj'},{...f,shapeKey:'cold-worktable-closed' as Fixture['shapeKey']}])expect(buildPlanSvg(floorplan({fixtures:[old],zones:[]}))).not.toContain('fixture-rft-deck');
});

it('SAR open-glass plan shows separate nominal inner tray, four glass centerlines and caster centers, not old generic',()=>{
 const f:Fixture={...fixture,id:'sar',name:'SAR-ES120FU',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',shapeKey:'showcase-island-open-glass' as Fixture['shapeKey'],assetPresetId:'panasonic-sar-es120fu-open-glass',placementMode:'floor',width:1.17,depth:.87,height:.83,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(role:string)=>svg.match(new RegExp(`<[^>]+data-role="${role}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const inner=get('fixture-sar-inner-tray');expect(n(inner,'width')*1000/scale).toBeCloseTo(1090,4);expect(n(inner,'height')*1000/scale).toBeCloseTo(697,4);
 expect(inner).toContain('nominal-inner-tray-not-support');expect(svg.match(/data-role="fixture-sar-glass-reference"/g)).toHaveLength(4);expect(svg.match(/data-role="fixture-sar-caster-center-reference"/g)).toHaveLength(4);
 expect(svg).toContain('data-sar-open-top-reference="valid" data-sar-top-support="none"');expect(svg).toContain('data-sar-tray-floor-local-reference-mm="484"');expect(JSON.stringify(d)).toBe(before);
 for(const old of [{...f,assetPresetId:'panasonic-sar-es120fu'},{...f,shapeKey:'showcase-island' as Fixture['shapeKey']}])expect(buildPlanSvg(floorplan({fixtures:[old],zones:[]}))).not.toContain('fixture-sar-inner-tray');
 const resized=buildPlanSvg(floorplan({fixtures:[{...f,depth:.9}],zones:[]}));expect(resized).toContain('data-sar-open-top-reference="needs-review"');expect(resized).not.toContain('data-sar-tray-floor-local-reference-mm');
});

it('MGTX nominal plan keeps rear guard, asymmetric rotated-native visual rings and explicit unknown actual projection',()=>{
 const f:Fixture={...fixture,id:'mgtx',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],assetPresetId:'maruzen-mgtx126f-backguard1000',placementMode:'floor',width:1.2,depth:.6,height:1,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg.match(/data-role="fixture-mgtx-visual-ring-large"/g)).toHaveLength(2);expect(svg.match(/data-role="fixture-mgtx-visual-ring-small"/g)).toHaveLength(2);
 expect(svg).toContain('data-reference-depth-mm="20" data-reference-kind="nominal-fixed-backguard"');expect(svg).toContain('data-actual-front-projection-status="unverified"');expect(svg).toContain('data-mgtx-work-height-mm="800"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'maruzen-mgtx126e',shapeKey:'stove-range'}],zones:[]}));expect(old).not.toContain('fixture-mgtx-backguard');expect(old).not.toContain('data-actual-front-projection-status');
});

it('QT30H fixed18 plan shows independent aperture projection only for exact new identity; old generic unchanged',()=>{
 const f:Fixture={...fixture,id:'qt30h',name:'QT-30H',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',shapeKey:'pos-flat-12-fixed18' as Fixture['shapeKey'],assetPresetId:'toshibatec-qt30h-12-black-18deg',placementMode:'surface',width:.295,depth:.265,height:.142,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 const get=(role:string)=>svg.match(new RegExp(`<[^>]+data-role="${role}"[^>]*>`))?.[0]??'',n=(t:string,k:string)=>Number(t.match(new RegExp(` ${k}="([^"]+)"`))?.[1]),scale=Number(svg.match(/data-scale-svg-units-per-meter="([^"]+)"/)?.[1]);
 const screen=get('fixture-qt30h-screen-reference');expect(n(screen,'width')*1000/scale).toBeCloseTo(245.872,4);expect(n(screen,'height')*1000/scale).toBeCloseTo(175.37862583,4);
 expect(screen).toContain('data-reference-tilt-deg="18"');expect(svg).toContain('data-qt30h-reference-status="valid" data-qt30h-fixed-tilt-deg="18"');expect(JSON.stringify(d)).toBe(before);
 for(const old of [{...f,assetPresetId:'toshibatec-qt30h-12'},{...f,shapeKey:'pos-flat' as Fixture['shapeKey']}])expect(buildPlanSvg(floorplan({fixtures:[old],zones:[]}))).not.toContain('fixture-qt30h-screen-reference');
});

it('BILLY mandatory anchoring warning is visible even for same-ID legacy and exact rear mark only for new shape',()=>{
 const f:Fixture={...fixture,id:'billy',name:'BILLY',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',shapeKey:'bookcase-six-bay-anchoring-reference' as Fixture['shapeKey'],assetPresetId:'ikea-billy-80-202',placementMode:'floor',width:.8,depth:.28,height:2.02,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-role="fixture-billy-back-reference" data-reference-kind="independent-rear-board-not-anchor"');expect(svg).toContain('data-billy-wall-anchoring-required="true" data-billy-anchoring-status="unverified"');expect(svg).toContain('data-role="title-billy-anchoring-warning"');expect(svg).toContain('BILLY: 壁固定必須・未確認');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,model:'BILLY 80×28×202',shapeKey:'shelf-open'}],zones:[]}));expect(old).not.toContain('fixture-billy-back-reference');expect(old).toContain('BILLY: 壁固定必須・未確認');
 const unrelated=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'other',shapeKey:'shelf-open'}],zones:[]}));expect(unrelated).not.toContain('title-billy-anchoring-warning');
});

it('MEHX plan marks separate closed handle band from body; never support',()=>{
 const f:Fixture={...fixture,id:'mehx',name:'MEHX-T126',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',shapeKey:'hot-storage-glass-double-closed',assetPresetId:'maruzen-mehx-t126-closed632',placementMode:'floor',width:1.2,depth:.632,height:.8,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-role="fixture-mehx-nominal-body-reference"');expect(svg).toContain('data-role="fixture-mehx-closed-handle-band-reference" data-reference-kind="not-support-plane"');expect(svg).toContain('data-mehx-reference-status="valid" data-mehx-nominal-body-d-mm="600" data-mehx-closed-reference-d-mm="632" data-mehx-closed-handle-mm="32" data-mehx-top-support="none"');
 expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid',depth:.6}],zones:[]}));expect(old).not.toContain('fixture-mehx-');expect(old).not.toContain('data-mehx-reference-status');
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,depth:.6}],zones:[]}));expect(edited).toContain('data-mehx-reference-status="needs-review"');expect(edited).not.toContain('data-mehx-closed-reference-d-mm="632"');
});

it('Daikin static closed wall marks and explicit installed/open source-only metadata; old generic unchanged',()=>{
 const f:Fixture={...fixture,id:'daikin',name:'F40ZTEP-W',kind:'aircon',manufacturer:'ダイキン工業',model:'F40ZTEP-W',shapeKey:'aircon-wall-closed-rounded',assetPresetId:'daikin-f40ztep-w-indoor-closed',placementMode:'wall',width:.77,depth:.233,height:.285,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-daikin-closed-reference-status="valid" data-daikin-closed-body-d-mm="233" data-daikin-installed-reference-d-mm="235" data-daikin-open-reference-d-mm="414" data-daikin-actual-fixing-status="unverified"');
 expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'}],zones:[]}));expect(old).not.toContain('fixture-daikin-');expect(old).not.toContain('data-daikin-closed-reference-status');
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,depth:.235}],zones:[]}));expect(edited).toContain('data-daikin-closed-reference-status="needs-review"');expect(edited).not.toContain('data-daikin-closed-body-d-mm="233"');
});

it('SS-U1 plan retains fractional registered H and no narrower support assumption',()=>{
 const f:Fixture={...fixture,id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',shapeKey:'pos-portrait-156-fixed20',assetPresetId:'toshibatec-ssu1-156-20deg',placementMode:'surface',width:.237,depth:.2,height:.6575,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-ssu1-reference-status="valid" data-registered-height-mm="657.5" data-ssu1-fixed-tilt-deg="20" data-ssu1-base-w-mm="150" data-ssu1-base-d-mm="200"');expect(svg).not.toContain('data-reference-fl-top-mm');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'toshibatec-willpos-one-ssu1',model:'WILLPOS-One SS-U1',shapeKey:'pos-compact',height:.658}],zones:[]}));expect(old).not.toContain('data-ssu1-reference-status');expect(old).not.toContain('data-registered-height-mm');
});

it('BSM1-126R plan distinct backguard/bowl/board, correct top orientation and old variants unchanged',()=>{
 const f:Fixture={...fixture,id:'bsm',name:'BSM1-126R',kind:'sink',manufacturer:'マルゼン',model:'BSM1-126R',shapeKey:'sink-drainboard-right-backguard',assetPresetId:'maruzen-bsm1-126r-bg950',placementMode:'floor',width:1.2,depth:.6,height:.95,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-bsm126r-reference-status="valid" data-bsm126r-worktop-h-mm="800" data-bsm126r-backguard-h-mm="150" data-bsm126r-backguard-d-mm="60" data-bsm126r-full-reference-h-mm="950" data-bsm126r-top-support="none"');expect(svg).toContain('fixture-bsm126r-bowl-reference');expect(svg).toContain('fixture-bsm126r-drainboard-reference');expect(JSON.stringify(d)).toBe(before);
 for(const old of [{...f,assetPresetId:'maruzen-bsm1-126r',shapeKey:'sink-single' as const,height:.8},{...f,assetPresetId:'maruzen-bsm1-126rn',model:'BSM1-126RN',shapeKey:'sink-single' as const,height:.8}]){
  const s=buildPlanSvg(floorplan({fixtures:[old],zones:[]}));expect(s).not.toContain('fixture-bsm126r-');expect(s).not.toContain('data-bsm126r-reference-status');
 }
});

it('FRBC121EB plan static front cap and schematic facade divider, no upper support/old migration',()=>{
 const f:Fixture={...fixture,id:'frbc',name:'FRBC121EB',kind:'freezer',manufacturer:'フジマック',model:'FRBC121EB',shapeKey:'blast-chiller-handleless-split-closed',assetPresetId:'fujimak-frbc121eb-closed',placementMode:'floor',width:.84,depth:.88,height:1.95,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-frbc-reference-status="valid" data-frbc-top-support="none" data-frbc-stage-count-source="12" data-frbc-internal-trays-modeled="no" data-frbc-opening-modeled="no"');expect(svg).toContain('fixture-frbc-front-cap-reference');expect(svg).toContain('fixture-frbc-facade-divider-projection-reference" data-reference-kind="approximate-front-facade-not-roof-seam-or-swing"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'fujimak-frbc121e',model:'FRBC121E',shapeKey:'fridge-vertical'}],zones:[]}));expect(old).not.toContain('fixture-frbc-');expect(old).not.toContain('data-frbc-reference-status');
});

it('FOS single-sided base and two coincident upper projections, no support and no migration',()=>{
 const f:Fixture={...fixture,id:'fos',name:'FOS',kind:'shelf',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',shapeKey:'gondola-single-two-shelves',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',placementMode:'floor',width:.9,depth:.47,height:1.5,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-fos-reference-status="valid" data-fos-single-side="yes" data-fos-upper-shelf-count="2" data-fos-base-w-mm="880" data-fos-base-d-mm="410" data-fos-upper-w-mm="875" data-fos-upper-d-mm="360" data-fos-shelf-height-status="illustrative" data-fos-top-support="none"');expect(svg).toContain('fixture-fos-upper-shelves-reference" data-shelf-count="2"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'rakutana-fos-900-470-1500',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',shapeKey:'shelf-gondola'}],zones:[]}));expect(old).not.toContain('fixture-fos-');expect(old).not.toContain('data-fos-reference-status');
});

it('VEDBO exact table-only rounded projected outline, zero seat marks and no generic migration',()=>{
 const f:Fixture={...fixture,id:'vedbo',name:'VEDBO',kind:'table4',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',shapeKey:'dining-table-rounded-splayed',assetPresetId:'ikea-vedbo-10417456-white',placementMode:'floor',width:1.6,depth:.95,height:.75,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-vedbo-reference-status="valid" data-vedbo-table-only="yes" data-vedbo-explicit-seats="0" data-vedbo-top-support="none"');expect(svg).toContain('fixture-vedbo-rounded-top-reference');expect(svg).not.toContain('fixture-bundled-seat');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'ikea-vedbo-table',model:'VEDBO 160×95×75',shapeKey:'table-light'}],zones:[]}));expect(old).not.toContain('fixture-vedbo-');expect(old).not.toContain('data-vedbo-reference-status');
});

it('TRE triple sink app plan three approximate bowls and backguard, no support, old unchanged',()=>{
 const f:Fixture={...fixture,id:'tre',name:'TRE-3S-120',kind:'sink',manufacturer:'タニコー',model:'TRE-3S-120',shapeKey:'sink-triple-backguard-open',assetPresetId:'tanico-tre3s120-bg1000',placementMode:'floor',width:1.2,depth:.6,height:1,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-tre3s-reference-status="valid" data-tre3s-worktop-h-mm="850" data-tre3s-backguard-h-mm="150" data-tre3s-backguard-d-mm="60" data-tre3s-full-reference-h-mm="1000" data-tre3s-bowl-depth-mm="280" data-tre3s-bowl-plan="approximate" data-tre3s-top-support="none"');expect(svg.match(/data-role="fixture-tre3s-bowl-reference"/g)).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi',height:.85}],zones:[]}));expect(old).not.toContain('fixture-tre3s-');expect(old).not.toContain('data-tre3s-reference-status');
});

it('BW-126 plan distinguishes backguard and independent flat deck without support',()=>{
 const f:Fixture={...fixture,id:'bw',name:'BW-126',kind:'counter',manufacturer:'マルゼン',model:'BW-126',shapeKey:'worktable-backguard-shelf-open',assetPresetId:'maruzen-bw126-bg950',placementMode:'floor',width:1.2,depth:.6,height:.95,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-bw126-reference-status="valid" data-bw126-worktop-h-mm="800" data-bw126-backguard-h-mm="150" data-bw126-backguard-d-mm="60" data-bw126-full-reference-h-mm="950" data-bw126-nominal-deck-d-mm="540" data-bw126-model-flat-d-mm="530" data-bw126-top-support="unverified"');expect(svg).toContain('data-role="fixture-bw126-flat-deck-reference" data-reference-kind="independent-geometry-not-support"');expect(svg).toContain('data-role="fixture-bw126-backguard-reference"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'maruzen-bw126',shapeKey:'worktable-open',height:.8}],zones:[]}));expect(old).not.toContain('fixture-bw126-');expect(old).not.toContain('data-bw126-reference-status');
});

it('FT-90SNJ plan closed handle strip and projected right door pull, no upper support',()=>{
 const f:Fixture={...fixture,id:'ft',name:'FT-90SNJ',kind:'freezer',manufacturer:'ホシザキ',model:'FT-90SNJ',shapeKey:'coldtable-single-left-unit-closed',assetPresetId:'hoshizaki-ft90snj-handle626',placementMode:'floor',width:.9,depth:.626,height:.8,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-ft90-reference-status="valid" data-ft90-body-d-mm="600" data-ft90-handle-projection-mm="26" data-ft90-closed-d-mm="626" data-ft90-open-d-reference-mm="1143" data-ft90-open-clearance="unverified" data-ft90-top-support="unverified"');expect(svg).toContain('data-role="fixture-ft90-handle-exclusion-reference" data-reference-kind="not-support-plane"');expect(svg).toContain('data-role="fixture-ft90-handle-reference"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter',model:'Jタイプ 900×600',depth:.6}],zones:[]}));expect(old).not.toContain('fixture-ft90-');expect(old).not.toContain('data-ft90-reference-status');
});

it('METOD H80-5 rear panel projection is not rail and mandatory wall warning survives hidden layer',()=>{
 const f:Fixture={...fixture,id:'h80',name:'METOD H80-5',kind:'shelf',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',shapeKey:'cabinet-open-three-drawers',assetPresetId:'ikea-metod-h80-5-open-drawers',placementMode:'floor',width:.8,depth:.405,height:2.08,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-h80-wall-anchoring-required="true" data-h80-anchoring-status="unverified" data-h80-rail-included="false" data-h80-rail-inclusive-depth-reference-mm="415" data-h80-reference-status="valid"');expect(svg).toContain('data-role="fixture-h80-rear-panel-reference" data-reference-kind="independent-projection-not-anchor"');expect(svg).toContain('data-role="title-h80-anchoring-warning"');expect(svg).toContain('METOD H80-5: 壁固定必須・未確認');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open',model:'H80-5相当'}],zones:[]}));expect(old).not.toContain('fixture-h80-');expect(old).not.toContain('data-h80-wall-anchoring-required');
 const hidden=buildPlanSvg({...d,viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,fixtures:false}}},{respectLayerVisibility:true});expect(hidden).not.toContain('data-fixture-id="h80"');expect(hidden).toContain('METOD H80-5: 壁固定必須・未確認');
 const billy={...f,id:'billy',assetPresetId:'ikea-billy-80-202',shapeKey:'shelf-open' as const,model:'BILLY 80×28×202',x:3};
 const both=buildPlanSvg(floorplan({fixtures:[f,billy],zones:[]}));expect(both).toContain('data-role="title-billy-anchoring-warning" data-h80-wall-anchoring-required="true"');expect(both).toContain('METOD H80-5: 壁固定必須・未確認');expect(both).toMatch(/(?:BILLY: 壁固定必須・未確認|BILLY \/ METOD H80-5: 壁固定必須・未確認)/);
});

it('6H75LG standalone 1240 plan with posts/top deck, catalogue 1200 and legacy 940 distinct',()=>{
 const f:Fixture={...fixture,id:'6h',name:'6H75LG ZA75',kind:'shelf',manufacturer:'オカムラ',model:'6H75LG ZA75',shapeKey:'rack-five-level-open-medium',assetPresetId:'okamura-6h75lg-za75-single1240',placementMode:'floor',width:1.24,depth:.45,height:2.1,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-6h-reference-status="valid" data-6h-standalone-w-mm="1240" data-6h-catalogue-nominal-w-mm="1200" data-6h-linked-w-reference-mm="1200" data-6h-shelf-count="5" data-6h-shelf-positions="approximate" data-6h-top-support="unverified"');expect(svg).toContain('data-role="fixture-6h-top-deck-reference" data-reference-kind="independent-geometry-not-support"');expect(svg.match(/data-role="fixture-6h-post-reference"/g)).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open',width:.94}],zones:[]}));expect(old).not.toContain('fixture-6h-');expect(old).not.toContain('data-6h-reference-status');
});

it('EPD0945C-M closed glass projection and static OFF bar are visual references, legacy untouched',()=>{
 const f:Fixture={...fixture,id:'epd',name:'EPD0945C-M',kind:'shelf',manufacturer:'チヨダディステム',model:'EPD0945C-M',shapeKey:'frameless-glass-counter-closed',assetPresetId:'chiyoda-epd0945c-m-closed',placementMode:'floor',width:.9,depth:.45,height:.9,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-epd-reference-status="valid" data-epd-display-inner-h-mm="272" data-epd-display-inner-w-d="unverified" data-epd-closed-reference="static" data-epd-light-state="off-reference" data-epd-top-support="unverified"');expect(svg).toContain('data-role="fixture-epd-stage-reference" data-reference-kind="independent-geometry-not-support"');expect(svg.match(/data-role="fixture-epd-glass-reference"/g)).toHaveLength(5);expect(svg).toContain('data-role="fixture-epd-off-light-bar-reference" data-reference-kind="static-off"');expect(JSON.stringify(d)).toBe(before);
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass',model:'エスプランドル W900 D450'}],zones:[]}));expect(old).not.toContain('fixture-epd-');expect(old).not.toContain('data-epd-reference-status');
});

it('BYFP56D visible-only room-facing ceiling panel uses precise eight-mm FL and no fake host',()=>{
 const f:Fixture={...fixture,id:'byfp',name:'BYFP56D',kind:'aircon',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',shapeKey:'ceiling-cassette-compact-panel-visible',assetPresetId:'daikin-byfp56d-visible8',placementMode:'ceiling',width:.62,depth:.62,height:.008,x:1,y:1,rotation:30,phase:'new'};
 const c:Ceiling={id:'panel-host',name:'天井',levelId:f.levelId,x:0,y:0,width:3,depth:3,elevation:2.4005,thickness:.08,locked:false};
 const d=floorplan({fixtures:[f],ceilings:[c],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-role="fixture-byfp-intake-reference" data-reference-kind="independent-visible-projection"');expect(svg.match(/data-role="fixture-byfp-outlet-reference"/g)).toHaveLength(4);expect(svg).toContain('data-byfp-visible-only="true" data-byfp-visible-lip-mm="8" data-byfp-hidden-assembly-modeled="false" data-byfp-reference-fl-top-mm="2400.5"');expect(svg).toContain('data-ceiling-host-status="valid" data-reference-fl-base-mm="2392.5"');expect(JSON.stringify(d)).toBe(before);
 for(const bad of [{...d,ceilings:[{...c,width:1.3}]},{...d,fixtures:[{...f,height:.046}]},{...d,fixtures:[{...f,placementMode:'floor' as const}]}]){
  const t=buildPlanSvg(bad);expect(t).toContain('data-ceiling-host-status="needs-review"');expect(t).not.toContain('data-byfp-reference-fl-top-mm');expect(t).not.toContain('data-reference-fl-base-mm');
 }
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette',manufacturer:'ダイキン',model:'大規模店舗用マルチフロー P40-P71相当',width:.71,depth:.78,height:.256}],ceilings:[c],zones:[]}));expect(old).not.toContain('fixture-byfp-');expect(old).not.toContain('data-byfp-visible-only');
});

it('ZAP A25706 standalone base-only plan, no optional shelf positions and no old migration',()=>{
 const f:Fixture={...fixture,id:'zap',name:'A25706',kind:'shelf',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',shapeKey:'gondola-single-mesh-base',assetPresetId:'zap-a25706-single-mesh-925515',placementMode:'floor',width:.925,depth:.515,height:1.2,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-zap-a25706-reference-status="valid" data-zap-a25706-standalone-w-mm="925" data-zap-a25706-standalone-d-mm="515" data-zap-a25706-catalogue-w-mm="900" data-zap-a25706-catalogue-d-mm="450" data-zap-a25706-base-fl-mm="110" data-zap-a25706-upper-shelves="excluded" data-zap-a25706-top-support="unverified"');expect(svg).toContain('data-role="fixture-zap-stage-reference" data-reference-kind="independent-geometry-not-support"');expect(svg.match(/data-role="fixture-zap-post-reference"/g)).toHaveLength(2);expect(svg).toContain('data-role="fixture-zap-mesh-reference" data-reference-kind="independent-projection"');expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,width:.9,depth:.45},{...f,manufacturer:'other'},{...f,model:'other'},{...f,phase:'demolish' as const},{...f,placementMode:'wall' as const},{...f,placementMode:'surface' as const,supportFixtureId:'missing'},{...f,hostWallId:'missing'}]){
  const bad=buildPlanSvg(floorplan({fixtures:[control],zones:[]}));expect(bad).not.toContain('fixture-zap-stage-reference');expect(bad).not.toContain('fixture-zap-post-reference');expect(bad).not.toContain('fixture-zap-mesh-reference');expect(bad).toContain('data-zap-a25706-reference-status="needs-review"');
 }
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45}],zones:[]}));expect(old).not.toContain('fixture-zap-stage-reference');expect(old).not.toContain('data-zap-a25706-reference-status');
});

it('AGV-G390X closed 474.5 visual projection exact, old 475 and edited 474.6 distinct',()=>{
 const f:Fixture={...fixture,id:'agv',name:'AGV-G390X',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',shapeKey:'showcase-three-glass-mirror-closed',assetPresetId:'sdrs-agvg390x-handle4745',placementMode:'floor',width:.423,depth:.4745,height:1.378,x:1,y:1,rotation:30,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-registered-depth-mm="474.5"');expect(svg).toContain('data-agv-reference-status="valid" data-agv-body-d-mm="460" data-agv-closed-d-mm="474.5" data-agv-handle-projection-mm="14.5" data-agv-glass-sides="3" data-agv-top-support="unverified"');expect(svg.match(/data-role="fixture-agv-glass-reference"/g)).toHaveLength(3);expect(svg).toContain('data-role="fixture-agv-opaque-rear-reference" data-reference-kind="independent-projection-not-optical"');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,depth:.4746}],zones:[]}));expect(edited).toContain('data-registered-depth-mm="474.6"');expect(edited).not.toContain('fixture-agv-body-reference');expect(edited).toContain('data-agv-reference-status="needs-review"');
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass',manufacturer:'サンデン',model:'AGV-90X-E',depth:.475}],zones:[]}));expect(old).toContain('data-registered-depth-mm="475"');expect(old).not.toContain('fixture-agv-body-reference');expect(old).not.toContain('data-agv-reference-status');
});

it('SSC-05MSD fixed reference exact and whole footprint grounded only, edited geometry may retain FL',()=>{
 const f:Fixture={...fixture,id:'ssc',name:'SSC-05MSD',kind:'custom',manufacturer:'マルゼン',model:'SSC-05MSD',shapeKey:'combi-oven-static-glass-closed',assetPresetId:'maruzen-ssc05msd-fixed740625715',placementMode:'surface',supportFixtureId:'host',width:.74,depth:.625,height:.715,x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...fixture,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7,rotation:0,placementMode:'floor',phase:'new'};
 const d=floorplan({fixtures:[h,f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-role="fixture-ssc-body-reference" data-reference-kind="independent-fixed-reference"');expect(svg.match(/data-role="fixture-ssc-top-cap-reference"/g)).toHaveLength(2);expect(svg).toContain('data-ssc-reference-status="valid" data-ssc-fixed-reference-mm="740 625 715" data-ssc-body-mm="680 560 685" data-ssc-actual-occupied-status="unverified" data-ssc-reference-fl-top-mm="1515.5"');expect(svg).toContain('data-reference-fl-base-mm="800.5"');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[h,{...f,width:.739}],zones:[]}));expect(edited).not.toContain('fixture-ssc-body-reference');expect(edited).toContain('data-ssc-reference-status="needs-review"');expect(edited).toContain('data-reference-fl-base-mm="800.5"');
 for(const bad of [[{...h,x:1,width:.7},f],[h,{...f,supportFixtureId:undefined}],[h,{...f,placementMode:'floor' as const}],[h,{...h},f]]){
  const t=buildPlanSvg(floorplan({fixtures:bad,zones:[]}));expect(t).not.toContain('fixture-ssc-body-reference');expect(t).toContain('data-ssc-reference-status="needs-review"');expect(t).not.toContain('data-ssc-reference-fl-top-mm');expect(t).not.toContain('data-reference-fl-base-mm');
 }
});

it('M26-DT/2CPT(TS) fixed reference exact and whole footprint grounded only, edited geometry may retain FL',()=>{
 const f:Fixture={...fixture,id:'cimbali',name:'M26-DT/2CPT(TS)',kind:'custom',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',shapeKey:'espresso-two-group-static',assetPresetId:'cimbali-m26dt2cptts-handle600',placementMode:'surface',supportFixtureId:'host',width:.604,depth:.6,height:.558,x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...fixture,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7,rotation:0,placementMode:'floor',phase:'new'};
 const d=floorplan({fixtures:[h,f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-role="fixture-cimbali-body-reference" data-reference-kind="independent-fixed-reference"');expect(svg.match(/data-role="fixture-cimbali-handle-reference"/g)).toHaveLength(2);expect(svg).toContain('data-cimbali-reference-status="valid" data-cimbali-fixed-reference-mm="604 600 558" data-cimbali-nominal-mm="604 547 558" data-cimbali-actual-occupied-status="unverified" data-cimbali-reference-fl-top-mm="1358.5"');expect(svg).toContain('data-reference-fl-base-mm="800.5"');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[h,{...f,width:.603}],zones:[]}));expect(edited).not.toContain('fixture-cimbali-body-reference');expect(edited).toContain('data-cimbali-reference-status="needs-review"');expect(edited).toContain('data-reference-fl-base-mm="800.5"');
 for(const bad of [[{...h,x:1,width:.58},f],[h,{...f,supportFixtureId:undefined}],[h,{...f,placementMode:'floor' as const}],[h,{...h},f]]){
  const t=buildPlanSvg(floorplan({fixtures:bad,zones:[]}));expect(t).not.toContain('fixture-cimbali-body-reference');expect(t).toContain('data-cimbali-reference-status="needs-review"');expect(t).not.toContain('data-cimbali-reference-fl-top-mm');expect(t).not.toContain('data-reference-fl-base-mm');
 }
});

it('KALLAX upright solid top and mandatory fixing even hidden and edited',()=>{
 const f:Fixture={...fixture,id:'kallax',name:'KALLAX',kind:'shelf',manufacturer:'IKEA',model:'KALLAX 203.518.84',shapeKey:'shelf-cube-eight-open-upright',assetPresetId:'ikea-kallax-20351884-white-upright',placementMode:'floor',width:.765,depth:.390,height:1.465,x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-kallax-wall-anchoring-required="true" data-kallax-anchoring-status="unverified" data-kallax-reference-status="valid"');expect(svg).not.toContain('fixture-kallax-');expect(svg).toContain('data-role="title-kallax-anchoring-warning"');expect(svg).toContain('KALLAX: 壁固定必須・未確認');expect(JSON.stringify(d)).toBe(before);
 const hidden=buildPlanSvg({...d,viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,fixtures:false}}},{respectLayerVisibility:true});expect(hidden).not.toContain('data-fixture-id="kallax"');expect(hidden).toContain('KALLAX: 壁固定必須・未確認');
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,height:1.46}],zones:[]}));expect(edited).toContain('data-kallax-reference-status="needs-review"');expect(edited).toContain('KALLAX: 壁固定必須・未確認');
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],zones:[]}));expect(old).not.toContain('data-kallax-wall-anchoring-required');
 const billy={...f,id:'billy',assetPresetId:'ikea-billy-80-202',shapeKey:'shelf-open' as const,model:'BILLY 80×28×202',x:3};
 const h80={...f,id:'h80',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers' as const,model:'METOD H80-5 open storage combination',x:4};
 const all=buildPlanSvg(floorplan({fixtures:[f,billy,h80],zones:[]}));expect(all).toContain('data-kallax-wall-anchoring-required="true"');expect(all).toContain('data-h80-wall-anchoring-required="true"');expect(all).toContain('KALLAX: 壁固定必須・未確認');
});

it('wire wagon static lowest shelf sparse schematic, no edited dedicated marks',()=>{
 const f:Fixture={...fixture,id:'wagon',name:'61-753-26-4',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',width:.6,depth:.45,height:.86,placementMode:'floor',x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-wirewagon-reference-status="valid"');expect(svg).toContain('data-wirewagon-shelf-fl-status="approximate"');expect(svg).toContain('data-reference-kind="schematic-lowest-shelf-projection-not-wire-spacing"');expect(svg.match(/data-role="fixture-wirewagon-schematic-wire"/g)).toHaveLength(10);expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,height:.859}],zones:[]}));expect(edited).toContain('data-wirewagon-reference-status="needs-review"');expect(edited).not.toContain('fixture-wirewagon-shelf-reference');
 const legacy=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],zones:[]}));expect(legacy).not.toContain('data-wirewagon-reference-status');
});

it('JCMC closed lid and static rear hinges only, separate source lower body and no edited dedicated marks',()=>{
 const f:Fixture={...fixture,id:'jcmc',name:'JCMC-310',kind:'fridge',manufacturer:'JCM',model:'JCMC-310',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',width:1.104,depth:.743,height:.852,placementMode:'floor',x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-jcmc-reference-status="valid"');expect(svg).toContain('data-jcmc-closed-mm="1104 743 852" data-jcmc-body-mm="1100 690 716"');expect(svg).toContain('data-reference-kind="opaque-closed-not-support"');expect(svg.match(/data-role="fixture-jcmc-hinge-reference"/g)).toHaveLength(2);expect(svg).not.toContain('fixture-jcmc-grip');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,height:.851}],zones:[]}));expect(edited).toContain('data-jcmc-reference-status="needs-review"');expect(edited).not.toContain('fixture-jcmc-lid-reference');
 const legacy=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:undefined,shapeKey:'fridge-vertical',model:'generic'}],zones:[]}));expect(legacy).not.toContain('data-jcmc-reference-status');
});

it('three basket stand one co-spatial sparse top projection and no edited dedicated marks',()=>{
 const f:Fixture={...fixture,id:'basketstand',name:'61-778-61-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',width:.32,depth:.345,height:.9,placementMode:'floor',x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-basketstand-reference-status="valid"');expect(svg).toContain('data-basketstand-count="3" data-basketstand-basket-mm="290 330 200"');expect(svg).toContain('data-reference-kind="schematic-overlapping-three-baskets" data-basket-count="3"');expect(svg.match(/data-role="fixture-netbasket-projection-reference"/g)).toHaveLength(1);expect(svg.match(/data-role="fixture-netbasket-schematic-wire"/g)).toHaveLength(7);expect(svg.match(/data-role="fixture-netbasket-foot-reference"/g)).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,height:.899}],zones:[]}));expect(edited).toContain('data-basketstand-reference-status="needs-review"');expect(edited).not.toContain('fixture-netbasket-projection-reference');
 const legacy=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],zones:[]}));expect(legacy).not.toContain('data-basketstand-reference-status');
});

it('BK-W62K open wall reference only valid authored host and mandatory warning even hidden',()=>{
 const f:Fixture={...fixture,id:'bkw',name:'BK-W62K',kind:'custom',manufacturer:'コンビウィズ',model:'BK-W62K',assetPresetId:'combiwith-bkw62k-open-reference',shapeKey:'baby-seat-wall-open-reference',width:.286,depth:.28,height:.676,placementMode:'wall',wallMountBaseElevation:.3005,x:3,y:2,rotation:0,phase:'new'};
 const wall:Wall={id:'bkw-wall',levelId:f.levelId,name:'Wall',start:{x:1,y:2},end:{x:8,y:2},height:2.8,thickness:.12,baseOffset:0,phase:'new',locked:false};
 const base=floorplan(),hosted=planWallFixturePlacement(f,wall,base.levels[0]!.height)!;expect(hosted).toBeDefined();
 const d=floorplan({walls:[wall],fixtures:[hosted],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-bkw62k-reference-status="valid"');expect(svg).toContain('data-bkw62k-seat-fl-source-mm="450"');expect(svg).toContain('data-reference-fl-base-mm="300.5"');expect(svg).toContain('BK-W62K: 壁固定・補強必須・未確認');expect(JSON.stringify(d)).toBe(before);
 const hidden=buildPlanSvg({...d,viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,fixtures:false}}},{respectLayerVisibility:true});expect(hidden).not.toContain('data-fixture-id="bkw"');expect(hidden).toContain('BK-W62K: 壁固定・補強必須・未確認');
 for(const invalid of [{...hosted,hostWallId:'missing'},{...hosted,wallMountBaseElevation:undefined}]){
  const t=buildPlanSvg(floorplan({walls:[wall],fixtures:[invalid],zones:[]}));expect(t).toContain('data-bkw62k-reference-status="needs-review"');expect(t).not.toContain('data-reference-fl-base-mm');expect(t).not.toContain('fixture-bkw62k-guard-reference');
 }
 // Side +1 leaves the back face on the same plane when depth is edited; geometry FL remains valid, native marks do not.
 const edited=buildPlanSvg(floorplan({walls:[wall],fixtures:[{...hosted,depth:.279}],zones:[]}));
 expect(edited).toContain('data-bkw62k-reference-status="needs-review"');expect(edited).toContain('data-reference-fl-base-mm="300.5"');expect(edited).not.toContain('fixture-bkw62k-guard-reference');
});

it('MOD-2 exact complete support and empty hopper projection, edited authored FL but no native details',()=>{
 const f:Fixture={...fixture,id:'mod2',name:'MOD-2',kind:'custom',manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',assetPresetId:'cimbali-mod2-empty-hopper',shapeKey:'coffee-grinder-empty-hopper-static',width:.215,depth:.405,height:.625,placementMode:'surface',supportFixtureId:'host',x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=floorplan({fixtures:[h,f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-mod2-reference-status="valid"');expect(svg).toContain('data-mod2-empty-hopper="yes"');expect(svg).toContain('data-mod2-reference-fl-top-mm="1425.5"');expect(svg).toContain('data-reference-fl-base-mm="800.5"');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[h,{...f,height:.624}],zones:[]}));expect(edited).toContain('data-mod2-reference-status="needs-review"');expect(edited).toContain('data-mod2-reference-fl-top-mm="1424.5"');expect(edited).not.toContain('fixture-mod2-hopper-reference');
 for(const bad of [[{...h,x:1,width:.2},f],[h,{...f,supportFixtureId:undefined}],[h,{...h},f]]){
  const t=buildPlanSvg(floorplan({fixtures:bad,zones:[]}));expect(t).toContain('data-mod2-reference-status="needs-review"');expect(t).not.toContain('data-mod2-reference-fl-top-mm');expect(t).not.toContain('data-reference-fl-base-mm');
 }
});

it('CL513 solid closed top only, no fabricated hidden/interior or swing marks',()=>{
 const f:Fixture={...fixture,id:'cl513',name:'CL513-000X-MB',kind:'custom',manufacturer:'山崎産業',model:'CL513-000X-MB',assetPresetId:'yamazaki-cl513000xmb-closed',shapeKey:'cleaning-locker-single-door-closed',width:.455,depth:.4,height:1.79,placementMode:'floor',x:1,y:1,rotation:0,phase:'new'};
 const d=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(d),svg=buildPlanSvg(d);
 expect(svg).toContain('data-cl513-reference-status="valid"');expect(svg).toContain('data-cl513-closed-door="yes" data-cl513-interior-modeled="no" data-cl513-louvers-decorative="yes"');expect(svg).not.toContain('fixture-cl513-');expect(JSON.stringify(d)).toBe(before);
 const edited=buildPlanSvg(floorplan({fixtures:[{...f,height:1.789}],zones:[]}));expect(edited).toContain('data-cl513-reference-status="needs-review"');expect(edited).not.toContain('fixture-cl513-');
 const old=buildPlanSvg(floorplan({fixtures:[{...f,assetPresetId:undefined,shapeKey:undefined,model:'generic'}],zones:[]}));expect(old).not.toContain('data-cl513-reference-status');
});

it('keeps 0.1 mm authored zone precision in plan label and schedule without rewriting the document or design scale',()=>{
  const z={...zone,name:'厨房',kind:'kitchen' as const,x:0.5,y:0.5,width:7.6,depth:2.75,polygon:undefined};
  const portrait={...project,frontage:9,depth:14};
  const d=floorplan({project:portrait,zones:[z],fixtures:[],obstacles:[]}),before=JSON.stringify(d);
  const svg=buildPlanSvg(d);
  expect(svg).toContain('7.6×2.75m');expect(svg).not.toContain('7.6×2.8m');
  expect(svg).toMatch(/<text data-role="zone-schedule-dimensions"[^>]*>[^<]*7\.6×2\.75m<\/text>/);
  expect(svg).toContain('20.9㎡');
  const precise=buildPlanSvg(floorplan({project:portrait,zones:[{...z,width:7.6001,depth:2.7501}],fixtures:[],obstacles:[]}));
  expect(precise).toContain('7.6001×2.7501m');
  expect(JSON.stringify(d)).toBe(before);
  const baseline=buildPlanSvg(floorplan({project:portrait,zones:[zone],fixtures:[],obstacles:[]}));
  expect(svg.match(/data-scale-denominator="[^"]+"/)?.[0]).toBe(baseline.match(/data-scale-denominator="[^"]+"/)?.[0]);
  expect(svg.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]).toBe(baseline.match(/<line data-role="frontage-dimension-line"[^>]+>/)?.[0]);
});

it('BS096 architectural plan renders matching exact one/two bowls and drain crosses; mismatch excludes dedicated marks',()=>{
 const a:Fixture={...fixture,id:'bs1',kind:'sink',assetPresetId:'maruzen-bs1096-bg950',shapeKey:'sink-single-bg950-reference',manufacturer:'マルゼン',model:'BS1-096',width:.9,depth:.6,height:.95,rotation:0,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'bs2',assetPresetId:'maruzen-bs2096-bg950',shapeKey:'sink-double-bg950-reference',model:'BS2-096',rotation:180};
 for(const [f,n] of [[a,1],[b,2]] as const){
  const doc=floorplan({fixtures:[f],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);
  expect(svg.match(/data-role="fixture-bs096-backguard-reference"/g)).toHaveLength(1);
  expect(svg.match(/data-role="fixture-bs096-bowl-reference"/g)).toHaveLength(n);
  expect(svg.match(/data-role="fixture-bs096-drain-center-reference"/g)).toHaveLength(n*2);
  expect(JSON.stringify(doc)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,model:'WRONG'}],zones:[]}))).not.toContain('fixture-bs096-bowl-reference');
 }
});

it('SAR350 architectural plan matches two side panes and one shared shelf projection only for exact source',()=>{
 const f:Fixture={...fixture,id:'sar350',kind:'fridge',assetPresetId:'panasonic-sar350tvc-open-three-shelf-glass-sides',shapeKey:SAR350TVC_SHAPE,manufacturer:'パナソニック',model:'SAR-350TVC',width:.89,depth:.6,height:1.5,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const doc=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);
  expect(svg.match(/data-role="fixture-sar350-side-glass-reference"/g)).toHaveLength(2);expect(svg.match(/data-role="fixture-sar350-rear-band-reference"/g)).toHaveLength(1);expect(svg.match(/data-role="fixture-sar350-shelf-projection-reference"/g)).toHaveLength(1);expect(svg).toContain('data-reference-shelf-count="3"');expect(JSON.stringify(doc)).toBe(before);
 }
 expect(buildPlanSvg(floorplan({fixtures:[{...f,model:'SAR-ES120FU'}],zones:[]}))).not.toContain('fixture-sar350-side-glass-reference');
});

it('KZ board architectural marks two/one standalone D400 stages and one solid panel, not a mesh or shelves',()=>{
 const a:Fixture={...fixture,id:'board-double',kind:'shelf',assetPresetId:'storeexpress-61-535-29-1-black-board-double',shapeKey:'gondola-double-board-empty-static',manufacturer:'ストア・エキスプレス',model:'61-535-29-1',width:1.226,depth:.876,height:1.2,rotation:90,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'board-single',assetPresetId:'storeexpress-61-26-5-1-white-board-single',shapeKey:'gondola-single-board-empty-static',model:'61-26-5-1',width:.926,depth:.478};
 for(const [f,n]of [[a,2],[b,1]]as const)for(const rotation of [0,90,37.125]){
  const doc=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);
  expect(svg.match(/data-role="fixture-kz-board-stage-reference"/g)).toHaveLength(n);expect(svg.match(/data-role="fixture-kz-board-solid-panel-reference"/g)).toHaveLength(1);expect(svg.match(/data-role="fixture-kz-board-post-reference"/g)).toHaveLength(2);expect(JSON.stringify(doc)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,model:'WRONG'}],zones:[]}))).not.toContain('fixture-kz-board-stage-reference');
 }
});


it('KZ board exact black glyph contrast only, old white/invalid unchanged',()=>{
 const a:Fixture={...fixture,id:'board-black-contrast',kind:'shelf',assetPresetId:'storeexpress-61-535-29-1-black-board-double',shapeKey:'gondola-double-board-empty-static',manufacturer:'ストア・エキスプレス',model:'61-535-29-1',width:1.226,depth:.876,height:1.2,rotation:90,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'board-white-control',assetPresetId:'storeexpress-61-26-5-1-white-board-single',shapeKey:'gondola-single-board-empty-static',model:'61-26-5-1',width:.926,depth:.478};
 const doc=floorplan({fixtures:[a],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);expect(svg).toContain('stroke="#e4e9df"');expect(svg.match(/data-role="fixture-kz-board-stage-reference"/g)).toHaveLength(2);expect(JSON.stringify(doc)).toBe(before);
 expect(buildPlanSvg(floorplan({fixtures:[b],zones:[]}))).not.toContain('stroke="#e4e9df"');
 expect(buildPlanSvg(floorplan({fixtures:[{...a,model:'WRONG'}],zones:[]}))).not.toContain('stroke="#e4e9df"');
});

it('TRE WT90/150NB exact plan shows top only; no hidden lower shelf in default layout output',()=>{
 const a:Fixture={...fixture,id:'tre90',kind:'counter',assetPresetId:'tanico-tre-wt90nb',shapeKey:'worktable-no-backguard-removable-slat-reference',manufacturer:'タニコー',model:'TRE-WT-90NB',width:.9,depth:.6,height:.85,rotation:0,phase:'new',placementMode:'floor'};
 const b:Fixture={...a,id:'tre150',assetPresetId:'tanico-tre-wt150nb',model:'TRE-WT-150NB',width:1.5};
 for(const f of [a,b])for(const rotation of [0,180,37.125]){
  const doc=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);
  expect(svg.match(/data-role="fixture-tre-nb-top-reference"/g)).toHaveLength(1);expect(svg).not.toContain('fixture-tre-nb-hidden-panel');expect(JSON.stringify(doc)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,model:'TRE-WT-180NB'}],zones:[]}))).not.toContain('fixture-tre-nb-top-reference');
 }
});

it('HR120BT architectural plan closed body and grip strip only, no opening reference shape',()=>{
 const f:Fixture={...fixture,id:'hr120bt',kind:'fridge',assetPresetId:'hoshizaki-hr120bt-handle683',shapeKey:'fridge-four-door-single-refrigerator-closed',manufacturer:'ホシザキ',model:'HR-120BT',width:1.2,depth:.683,height:1.91,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const doc=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(doc),svg=buildPlanSvg(doc);
  expect(svg.match(/data-role="fixture-hr120bt-nominal-body-reference"/g)).toHaveLength(1);expect(svg.match(/data-role="fixture-hr120bt-handle-strip-reference"/g)).toHaveLength(1);expect(svg).not.toContain('fixture-hr120bt-open-door');expect(JSON.stringify(doc)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,model:'HRF-120BT3'}],zones:[]}))).not.toContain('fixture-hr120bt-nominal-body-reference');
 }
});

it('MRYCL06 six approximate CLOSED cover marks only for exact static reference',()=>{
 const f:Fixture={...fixture,kind:'custom',id:'mrycl06',assetPresetId:'maruzen-mrycl06-fixed-lift1190',shapeKey:'noodle-boiler-auto-lift-closed-shutter-reference',manufacturer:'マルゼン',model:'MRY-CL06',width:.6,depth:.7,height:1.19,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const d=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(d),s=buildPlanSvg(d);expect(s.match(/data-role="fixture-mrycl06-closed-shutter-reference"/g)).toHaveLength(6);expect(JSON.stringify(d)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,height:.8}],zones:[]}))).not.toContain('fixture-mrycl06-closed-shutter-reference');
  expect(s).not.toContain('fixture-mrycl06-open-shutter');
 }
});

it('MBK4 exact plan shows concealed divider only; no visible rail or support',()=>{
 const f:Fixture={...fixture,kind:'custom',id:'mbk4',assetPresetId:'maruzen-mbk4-stand770645850',shapeKey:'stand-seven-rail-open-bay-reference',manufacturer:'マルゼン',model:'MBK-4',width:.77,depth:.645,height:.85,rotation:0,phase:'new',placementMode:'floor'};
 for(const rotation of [0,180,37.125]){
  const d=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(d),s=buildPlanSvg(d);expect(s.match(/data-role="fixture-mbk4-hidden-divider-reference"/g)).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
  expect(buildPlanSvg(floorplan({fixtures:[{...f,height:1.41}],zones:[]}))).not.toContain('fixture-mbk4-hidden-divider-reference');
  expect(s).toContain('data-reference-kind="occluded-under-top"');expect(s).not.toContain('fixture-mbk4-visible-rail');
 }
});

it('MRS-060 plan source glyph aligns to native front=-Y, not standalone front-down, under exact arbitrary rotations',()=>{
 const f:Fixture={...fixture,id:'mrs060-axis',kind:'fridge',assetPresetId:'galilei-mrs060fwsr2-15-closed-rear7435-reference',shapeKey:'freezer-single-glass-door-six-shelf-closed-reference',manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',sourceUrl:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',width:.602,depth:.7435,height:1.5,rotation:0,phase:'new',placementMode:'floor'};
 type N=ReturnType<typeof parseSvg>;
 const walk=(n:N,pred:(a:N)=>boolean):N[]=>[...(pred(n)?[n]:[]),...n.children.flatMap(c=>walk(c,pred))];
 for(const rotation of [0,90,180,37.125]){
  const doc=floorplan({fixtures:[{...f,rotation}],zones:[]}),before=JSON.stringify(doc),root=parseSvg(buildPlanSvg(doc));
  const group=walk(root,n=>n.name==='g'&&n.children.some(c=>c.attributes['data-role']==='fixture-mrs060-front-strip-reference'))[0]!;
  const b=group.children.find(c=>c.attributes['data-role']==='fixture-mrs060-nominal-body-reference')!,front=group.children.find(c=>c.attributes['data-role']==='fixture-mrs060-front-strip-reference')!,rear=group.children.find(c=>c.attributes['data-role']==='fixture-mrs060-rear-strip-reference')!,door=group.children.find(c=>c.attributes['data-role']==='fixture-mrs060-door-reference')!;
  const y=(n:N)=>Number(n.attributes.y),h=(n:N)=>Number(n.attributes.height),scale=Number(root.attributes['data-scale-svg-units-per-meter']);
  expect(h(front)/scale).toBeCloseTo(.0935,8);expect(h(b)/scale).toBeCloseTo(.6,8);expect(h(rear)/scale).toBeCloseTo(.05,8);
  expect(y(front)+h(front)).toBeCloseTo(y(b),8);expect(y(b)+h(b)).toBeCloseTo(y(rear),8);
  expect((Number(door.attributes.y1)-y(front))/scale).toBeCloseTo(.046,8);
  const transform=group.attributes.transform!,p=transform.match(/^rotate\(([^ ]+) ([^ ]+) ([^)]+)\)$/)!;expect(Number(p[1])).toBe(rotation);
  const cx=Number(p[2]),cy=Number(p[3]),rad=rotation*Math.PI/180,frontNormal={x:Math.sin(rad),y:-Math.cos(rad)};
  const v=(r:N)=>{const dx=Number(r.attributes.x)+Number(r.attributes.width)/2-cx,dy=y(r)+h(r)/2-cy;return {x:dx*Math.cos(rad)-dy*Math.sin(rad),y:dx*Math.sin(rad)+dy*Math.cos(rad)};};
  expect(v(front).x*frontNormal.x+v(front).y*frontNormal.y).toBeGreaterThan(0);expect(v(rear).x*frontNormal.x+v(rear).y*frontNormal.y).toBeLessThan(0);
  const poly=walk(root,n=>n.attributes['data-fixture-id']===f.id&&n.name==='polygon')[0]!;expect(poly.attributes.points).toBeTruthy();expect(JSON.stringify(doc)).toBe(before);
 }
});

describe('schedule footer print safe lane',()=>{
 it('wraps overflow without changing plan scale, font or reference content; long level name remains recorded',()=>{
  const d=floorplan({project:{...project,frontage:7,depth:11},zones:[{...zone,width:7,depth:3}],fixtures:[]});
  const svg=buildPlanSvg(d);const root=parseSvg(svg);
  const walk=(n:ReturnType<typeof parseSvg>,role:string):ReturnType<typeof parseSvg>[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>walk(c,role))];
  const footer=walk(root,'zone-schedule-scale-footer')[0]!;
  expect(footer).toBeDefined();expect(footer.attributes['data-line-count']).toBe('2');expect(footer.attributes['font-size']).toBe('14');
  expect(footer.attributes['data-source-text']).toContain('入口側を下');expect(footer.attributes['data-source-text']).toContain('全ゾーン');
  const spans=footer.children.filter(c=>c.name==='tspan');expect(spans).toHaveLength(2);expect(Number(spans[1]!.attributes.y)-Number(spans[0]!.attributes.y)).toBe(16);
  expect(root.attributes['data-scale-denominator']).toBe('100');
  expect(spans.every(t=>auditScheduleTextWidth(t.children[0]?.text??'',14)<=Number(footer.attributes['data-safe-right'])-Number(t.attributes.x))).toBe(true);
  const long={...d,levels:d.levels.map(l=>({...l,name:'とても長い検証専用階名称'.repeat(12)}))};
  const longFooter=walk(parseSvg(buildPlanSvg(long)),'zone-schedule-scale-footer')[0]!;expect(longFooter.attributes['data-source-text']).toContain(long.levels[0]!.name);expect(longFooter.children[1]?.children[0]?.text).toContain('…');
 });
});
