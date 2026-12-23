import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const workspace = process.cwd();
const outputDirectory = path.join(workspace, 'evidence', 'round8');
const groundLevelId = 'level_ground';
const upperLevelId = 'level_upper';

const server = await createServer({
  root: workspace,
  appType: 'custom',
  server: { middlewareMode: true },
  logLevel: 'silent',
});

try {
  const [{ buildPlanSvg }, { makeDocument }, { generateZoneArchitecture }] = await Promise.all([
    server.ssrLoadModule('/src/lib/planSvg.ts'),
    server.ssrLoadModule('/src/lib/storage.ts'),
    server.ssrLoadModule('/src/data/zoneArchitecture.ts'),
  ]);

  const levels = [
    { id: groundLevelId, name: '1階・メインフロア', elevation: 0, height: 3.8, locked: false },
    { id: upperLevelId, name: '2階・セットバック', elevation: 4.1, height: 3.4, locked: false },
  ];
  const project = {
    id: 'project_round8_complex',
    name: 'HARBOR COURTYARD RETAIL — COMPLEX SHELL STUDY',
    storeType: 'retail',
    frontage: 18,
    depth: 12,
    ceilingHeight: 3.8,
    floorElevation: 0,
    floorFinish: 'terrazzo',
    expectedCustomers: 860,
    staffCount: 18,
    budgetYen: 180_000_000,
    aisleWidth: 1.5,
    notes: 'Round 8 deterministic multi-region / courtyard / level-override evidence',
    footprint: {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: {
        id: 'fp-set-ground',
        regions: [
          {
            id: 'fp-main',
            outer: {
              id: 'fp-main-outer',
              points: [
                { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 5 }, { x: 10, y: 5 },
                { x: 10, y: 12 }, { x: 3, y: 12 }, { x: 3, y: 10 }, { x: 0, y: 10 },
              ],
            },
            holes: [{
              id: 'fp-courtyard',
              points: [{ x: 4, y: 3 }, { x: 4, y: 7 }, { x: 7, y: 7 }, { x: 7, y: 3 }],
            }],
          },
          {
            id: 'fp-annex',
            outer: {
              id: 'fp-annex-outer',
              points: [{ x: 14, y: 2 }, { x: 18, y: 2 }, { x: 18, y: 7 }, { x: 17, y: 7 }, { x: 17, y: 9 }, { x: 14, y: 9 }],
            },
            holes: [],
          },
        ],
      },
      levelOverrides: [{
        id: 'fp-override-upper',
        levelId: upperLevelId,
        footprint: {
          id: 'fp-set-upper',
          regions: [{
            id: 'fp-upper-main',
            sourceRegionId: 'fp-main',
            outer: {
              id: 'fp-upper-outer',
              points: [
                { x: 1, y: 1 }, { x: 11, y: 1 }, { x: 11, y: 4 }, { x: 9, y: 4 },
                { x: 9, y: 9 }, { x: 4, y: 9 }, { x: 4, y: 10 }, { x: 1, y: 10 },
              ],
            },
            holes: [],
          }],
        },
      }],
    },
  };

  const zone = (id, levelId, name, kind, x, y, width, depth, color) => ({
    id, levelId, name, kind, x, y, width, depth, color, locked: false, required: false, notes: '',
  });
  const zones = [
    zone('z_sales_wing', groundLevelId, 'ギャラリー売場', 'sales', 0.25, 0.3, 3.45, 9.35, '#d9c2a7'),
    zone('z_feature', groundLevelId, '企画展示', 'display', 3.3, 0.3, 3.55, 2.35, '#e9d79d'),
    zone('z_office', groundLevelId, '運営事務室', 'office', 7.15, 0.3, 4.55, 2.35, '#b9c7c2'),
    zone('z_stock', groundLevelId, 'ストック', 'storage', 7.2, 3.15, 4.45, 1.55, '#9eaaa5'),
    zone('z_restroom', groundLevelId, 'バリアフリートイレ', 'restroom', 7.05, 4.85, 2.8, 2.15, '#bfd6d1'),
    zone('z_sales_south', groundLevelId, 'メイン売場', 'sales', 3.25, 7.25, 3.65, 2.85, '#dfb997'),
    zone('z_core_ground', groundLevelId, '階段・EVコア', 'circulation', 7.1, 7.25, 2.6, 2.85, '#c5d4d9'),
    zone('z_entrance', groundLevelId, '主出入口', 'entrance', 6.45, 10.35, 2.85, 1.35, '#b7d5cd'),
    zone('z_staff_annex', groundLevelId, 'スタッフ棟', 'staff', 14.2, 2.2, 1.55, 6.55, '#b8c3c0'),
    zone('z_receiving_annex', groundLevelId, '荷受・検品', 'receiving', 16.2, 2.2, 1.55, 4.55, '#aab7b3'),
    zone('z_upper_lounge', upperLevelId, 'VIPラウンジ', 'sales', 1.25, 1.25, 5.35, 2.45, '#dbc4aa'),
    zone('z_upper_studio', upperLevelId, 'イベントスタジオ', 'display', 1.25, 4.1, 2.45, 5.55, '#e5d39d'),
    zone('z_upper_office', upperLevelId, 'マネジメント', 'office', 6.9, 1.25, 3.75, 2.45, '#b6c5c0'),
    zone('z_core_upper', upperLevelId, '階段・EVコア', 'circulation', 6.35, 4.2, 2.4, 2.7, '#c5d4d9'),
    zone('z_upper_storage', upperLevelId, '備品庫', 'storage', 4.2, 7.2, 4.45, 1.55, '#a5b0ac'),
  ];

  const fixture = (id, levelId, name, kind, x, y, width, depth, color, rotation = 0, height = 1) => ({
    id, levelId, name, kind, x, y, width, depth, height, rotation, color, phase: 'new', locked: false,
  });
  const fixtures = [
    fixture('f_wall_display_1', groundLevelId, '壁面什器A', 'shelf', 0.45, 0.55, 0.6, 2.1, '#7f8f88', 0, 2.2),
    fixture('f_wall_display_2', groundLevelId, '壁面什器B', 'shelf', 0.45, 3.2, 0.6, 2.1, '#7f8f88', 0, 2.2),
    fixture('f_island_1', groundLevelId, '島什器A', 'rack', 1.55, 1.25, 1.2, 2.2, '#a98662'),
    fixture('f_island_2', groundLevelId, '島什器B', 'rack', 1.55, 5.4, 1.2, 2.2, '#a98662'),
    fixture('f_feature_table', groundLevelId, '企画展示台', 'display-table', 4.15, 0.85, 1.8, 1.1, '#c3925e'),
    fixture('f_sales_table_1', groundLevelId, 'ディスプレイ台A', 'display-table', 4.15, 8.05, 1.45, 0.9, '#c08c5b'),
    fixture('f_sales_table_2', groundLevelId, 'ディスプレイ台B', 'display-table', 5.25, 8.05, 1.45, 0.9, '#c08c5b'),
    fixture('f_register', groundLevelId, 'POSカウンター', 'register', 5.1, 9.25, 1.55, 0.65, '#567b91', 0, 1.05),
    fixture('f_stock_shelf', groundLevelId, '移動棚', 'shelf', 8.0, 3.55, 2.6, 0.55, '#7b8985', 0, 2),
    fixture('f_accessible_toilet', groundLevelId, 'バリアフリー便器・手摺付', 'toilet', 9.05, 5.0, 0.65, 1.05, '#dce5e3', 0, 0.78),
    fixture('f_accessible_basin', groundLevelId, '車椅子対応手洗器', 'washbasin', 7.15, 5.0, 0.55, 0.45, '#dce5e3', 0, 0.82),
    fixture('f_annex_table', groundLevelId, '検品台', 'counter', 16.35, 3.1, 1.1, 0.7, '#8b765d'),
    fixture('f_upper_sofa_1', upperLevelId, 'ラウンジソファA', 'sofa', 2.0, 2.0, 1.6, 0.75, '#9f6f61'),
    fixture('f_upper_sofa_2', upperLevelId, 'ラウンジソファB', 'sofa', 4.5, 2.0, 1.6, 0.75, '#9f6f61'),
    fixture('f_upper_table', upperLevelId, 'イベントテーブル', 'display-table', 1.8, 5.4, 1.4, 1.4, '#b58b5f'),
    fixture('f_upper_storage', upperLevelId, '備品棚', 'shelf', 5.0, 7.65, 2.5, 0.55, '#7d8a86', 0, 1.9),
  ];

  const authoredWalls = [
    { id: 'w_office', name: '事務室間仕切', levelId: groundLevelId, start: { x: 7.05, y: 2.8 }, end: { x: 11.75, y: 2.8 }, thickness: 0.16, height: 3.4, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_stock', name: 'ストック間仕切', levelId: groundLevelId, start: { x: 7.05, y: 3.0 }, end: { x: 7.05, y: 4.85 }, thickness: 0.16, height: 3.4, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_restroom', name: 'トイレ間仕切', levelId: groundLevelId, start: { x: 7.05, y: 7.05 }, end: { x: 9.85, y: 7.05 }, thickness: 0.16, height: 3.4, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_entrance', name: '風除区画', levelId: groundLevelId, start: { x: 6.1, y: 10.25 }, end: { x: 9.65, y: 10.25 }, thickness: 0.14, height: 3.1, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_annex', name: '別棟間仕切', levelId: groundLevelId, start: { x: 16.0, y: 2.15 }, end: { x: 16.0, y: 6.9 }, thickness: 0.16, height: 3.2, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_upper_office', name: '上階事務室間仕切', levelId: upperLevelId, start: { x: 6.75, y: 1.1 }, end: { x: 6.75, y: 3.9 }, thickness: 0.15, height: 3.1, baseOffset: 0, phase: 'new', locked: false },
    { id: 'w_upper_storage', name: '上階備品庫間仕切', levelId: upperLevelId, start: { x: 4.05, y: 7.05 }, end: { x: 8.8, y: 7.05 }, thickness: 0.15, height: 3.1, baseOffset: 0, phase: 'new', locked: false },
  ];
  const authoredOpenings = [
    { id: 'o_office', name: '事務室扉', kind: 'door', hostWallId: 'w_office', offset: 1.2, width: 0.9, height: 2.1, sillHeight: 0, handing: 'left', operation: 'swing-in', opensToward: 'negative-normal', leafCount: 1, locked: false },
    { id: 'o_stock', name: 'ストック引戸', kind: 'door', hostWallId: 'w_stock', offset: 0.95, width: 0.9, height: 2.1, sillHeight: 0, handing: 'right', operation: 'sliding', opensToward: 'positive-normal', leafCount: 1, locked: false },
    { id: 'o_restroom', name: '多目的トイレ扉', kind: 'door', hostWallId: 'w_restroom', offset: 1.35, width: 1.0, height: 2.1, sillHeight: 0, handing: 'right', operation: 'sliding', opensToward: 'negative-normal', leafCount: 1, locked: false },
    { id: 'o_entrance', name: '風除通路', kind: 'passage', hostWallId: 'w_entrance', offset: 1.8, width: 1.6, height: 2.5, sillHeight: 0, handing: 'left', operation: 'none', locked: false },
    { id: 'o_annex', name: '別棟引戸', kind: 'door', hostWallId: 'w_annex', offset: 2.55, width: 1.1, height: 2.2, sillHeight: 0, handing: 'left', operation: 'sliding', opensToward: 'positive-normal', leafCount: 1, locked: false },
    { id: 'o_upper_office', name: '上階事務室扉', kind: 'door', hostWallId: 'w_upper_office', offset: 1.45, width: 0.9, height: 2.1, sillHeight: 0, handing: 'right', operation: 'swing-in', opensToward: 'negative-normal', leafCount: 1, locked: false },
    { id: 'o_upper_storage', name: '上階備品庫扉', kind: 'door', hostWallId: 'w_upper_storage', offset: 2.4, width: 0.9, height: 2.1, sillHeight: 0, handing: 'left', operation: 'swing-in', opensToward: 'positive-normal', leafCount: 1, locked: false },
  ];
  const ceilings = [
    { id: 'c_feature', name: '企画展示ライン照明天井', levelId: groundLevelId, x: 3.25, y: 0.25, width: 3.7, depth: 2.5, elevation: 3.45, thickness: 0.06, locked: false },
    { id: 'c_upper', name: 'ラウンジ折上げ天井', levelId: upperLevelId, x: 1.2, y: 1.2, width: 5.5, depth: 2.6, elevation: 3.1, thickness: 0.06, locked: false },
  ];

  const generatedArchitecture = generateZoneArchitecture(project, zones);
  const walls = [
    ...generatedArchitecture.walls,
    ...authoredWalls.filter((wall) => wall.id === 'w_entrance'),
  ];
  const openings = [
    ...generatedArchitecture.openings,
    ...authoredOpenings.filter((opening) => opening.id === 'o_entrance'),
  ];
  const verticalConnections = [
    {
      id: 'vc_escape_stair', name: '主階段', kind: 'stair',
      fromLevelId: groundLevelId, toLevelId: upperLevelId,
      from: { x: 8.4, y: 9.3 }, to: { x: 7.55, y: 6.45 },
      width: 2.3, depth: 4.2,
      stairSpecification: {
        clearWidth: 1.1,
        treadDepth: 0.26,
        riserHeight: 0.171,
        riserCount: 24,
        landingDepth: 1.1,
        guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    },
    {
      id: 'vc_accessible_ev', name: 'バリアフリーEV', kind: 'elevator',
      fromLevelId: groundLevelId, toLevelId: upperLevelId,
      from: { x: 4.3, y: 10.8 }, to: { x: 5.15, y: 5.35 },
      width: 2.05, depth: 2.05,
      elevatorSpecification: {
        shaftWidth: 2.05,
        shaftDepth: 2.05,
        carClearWidth: 1.4,
        carClearDepth: 1.35,
        doorClearWidth: 0.9,
        frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    },
  ];

  const document = makeDocument(project, zones, fixtures, [], { levels, verticalConnections, walls, openings, ceilings });
  await mkdir(outputDirectory, { recursive: true });
  const outputs = [
    ['round8-complex-ground.svg', buildPlanSvg(document, { levelId: groundLevelId })],
    ['round8-complex-upper.svg', buildPlanSvg(document, { levelId: upperLevelId })],
  ];
  for (const [filename, svg] of outputs) {
    const outputPath = path.join(outputDirectory, filename);
    await writeFile(outputPath, svg, 'utf8');
    process.stdout.write(`${outputPath}\n`);
  }
} finally {
  await server.close();
}
