import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const workspace = process.cwd();
const outputPath = path.join(workspace, 'aaa-2d-export-final-r4.svg');
const levelId = 'level_ground';

const server = await createServer({
  root: workspace,
  appType: 'custom',
  server: { middlewareMode: true },
  logLevel: 'silent',
});

try {
  const [{ buildPlanSvg }, { generateZones }, { makeDocument }] = await Promise.all([
    server.ssrLoadModule('/src/lib/planSvg.ts'),
    server.ssrLoadModule('/src/data/templates.ts'),
    server.ssrLoadModule('/src/lib/storage.ts'),
  ]);

  const project = {
    id: 'project_aoyama',
    name: 'AOYAMA FLAGSHIP RESTAURANT',
    storeType: 'restaurant',
    frontage: 9,
    depth: 14,
    ceilingHeight: 3.2,
    floorElevation: 0,
    floorFinish: 'oak',
    expectedCustomers: 220,
    staffCount: 8,
    budgetYen: 32_000_000,
    aisleWidth: 1.2,
    notes: 'Round 4 deterministic 2D evidence seed',
  };
  const level = { id: levelId, name: '1階', elevation: 0, height: 3.2, locked: false };
  const zones = generateZones(project, levelId).map((zone, index) => ({ ...zone, id: `zone_${index + 1}` }));
  const fixture = (id, name, kind, x, y, width, depth, color, rotation = 0, height = 0.9) => ({
    id, name, kind, levelId, x, y, width, depth, height, rotation, color, phase: 'new', locked: false,
  });
  const fixtures = [
    fixture('sink', '二槽シンク', 'sink', 0.25, 0.15, 1.2, 0.65, '#8fa6a3', 0, 0.85),
    fixture('prep_1', '調理台A', 'counter', 1.55, 0.15, 1.8, 0.6, '#8d7355'),
    fixture('stove', 'レンジ', 'stove', 3.4, 0.15, 1.2, 0.65, '#5c5a58'),
    fixture('prep_2', '調理台B', 'counter', 0.25, 3.75, 1.8, 0.6, '#8d7355'),
    fixture('prep_3', '調理台C', 'counter', 2.15, 3.75, 1.8, 0.6, '#8d7355'),
    fixture('stock_1', '保管棚A', 'shelf', 4.5, 0.1, 1.8, 0.6, '#7d8a96', 0, 1.8),
    fixture('stock_2', '保管棚B', 'shelf', 4.5, 2.1, 1.8, 0.6, '#7d8a96', 0, 1.8),
    fixture('service', 'デシャップカウンター', 'counter', 1.2, 5.15, 1.8, 0.6, '#8d7355'),
    fixture('table_1', '客席テーブル1', 'table4', 1.65, 7.5, 1.2, 0.8, '#a97e52'),
    fixture('table_2', '客席テーブル2', 'table4', 6.15, 7.5, 1.2, 0.8, '#a97e52'),
    fixture('table_3', '客席テーブル3', 'table4', 1.65, 9.9, 1.2, 0.8, '#a97e52'),
    fixture('table_4', '客席テーブル4', 'table4', 6.15, 9.9, 1.2, 0.8, '#a97e52'),
    fixture('sofa_1', 'ソファ1', 'sofa', 0.75, 6.95, 1.6, 0.8, '#ad6a58', 90, 0.8),
    fixture('sofa_2', 'ソファ2', 'sofa', 0.75, 9.7, 1.6, 0.8, '#ad6a58', 90, 0.8),
    fixture('register', 'POSレジ', 'register', 6.9, 12.45, 1.2, 0.7, '#5f7ea8', 0, 1.05),
  ];
  const walls = [
    { id: 'wall_service', name: 'サービス境界壁', levelId, start: { x: 0.7, y: 4.1 }, end: { x: 8.3, y: 4.1 }, thickness: 0.18, height: 3.2, baseOffset: 0, phase: 'new', locked: false },
    { id: 'wall_existing', name: '既存間仕切', levelId, start: { x: 5.9, y: 4.1 }, end: { x: 5.9, y: 12.8 }, thickness: 0.14, height: 3.2, baseOffset: 0, phase: 'existing', locked: false },
    { id: 'wall_demo', name: '撤去予定壁', levelId, start: { x: 1.2, y: 9.5 }, end: { x: 4.9, y: 11.6 }, thickness: 0.12, height: 3.2, baseOffset: 0, phase: 'demolish', locked: false },
  ];
  const openings = [
    { id: 'door_main', name: '親子扉', kind: 'door', hostWallId: 'wall_service', offset: 1.7, width: 1.2, height: 2.1, sillHeight: 0, handing: 'left', operation: 'swing-in', locked: false },
    { id: 'window_pass', name: 'サービス窓', kind: 'window', hostWallId: 'wall_service', offset: 4.1, width: 1.8, height: 1.1, sillHeight: 1, handing: 'left', operation: 'fixed', locked: false },
    { id: 'passage', name: '通路開口', kind: 'passage', hostWallId: 'wall_service', offset: 6.5, width: 1.15, height: 2.4, sillHeight: 0, handing: 'left', operation: 'none', locked: false },
    { id: 'door_stock', name: '倉庫扉', kind: 'door', hostWallId: 'wall_existing', offset: 2.3, width: 0.9, height: 2.1, sillHeight: 0, handing: 'right', operation: 'swing-out', locked: false },
  ];
  const ceilings = [{
    id: 'ceiling_feature', name: '折上げ天井', levelId, x: 0.8, y: 5, width: 4.5, depth: 5.8,
    polygon: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.1, y: 5.2 }, { x: 1.2, y: 5.8 }, { x: 0, y: 4.4 }],
    elevation: 3.25, thickness: 0.06, locked: false,
  }];
  const document = makeDocument(project, zones, fixtures, [], { levels: [level], walls, openings, ceilings });
  const svg = buildPlanSvg(document, { levelId });
  await writeFile(outputPath, svg, 'utf8');
  process.stdout.write(`${outputPath}\n`);
} finally {
  await server.close();
}
