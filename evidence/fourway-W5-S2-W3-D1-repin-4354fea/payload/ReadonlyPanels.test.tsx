import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createCeiling, createOpening, createWall, DEFAULT_MATERIALS } from '../data/architecture';
import { ASSET_CATEGORY_ORDER, FIXTURE_ASSET_PRESETS } from '../data/fixtureAssets';
import { createFixture, FIXTURE_PALETTE } from '../data/fixtures';
import { createObstacle, OBSTACLE_PALETTE } from '../data/obstacles';
import { createDefaultProject, generateZones, STORE_TEMPLATES, zoneKindLabel } from '../data/templates';
import type { Selection } from '../types';
import { Inspector } from './Inspector';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const project = createDefaultProject('restaurant');
const zones = generateZones(project);
const fixture = createFixture('table4', 3, 4);
const obstacle = createObstacle('column', 5, 6);
const wall = createWall(project, { x: 1, y: 2 }, { x: 7, y: 2 });
const opening = createOpening(wall, 'door');
const ceiling = createCeiling(project);

interface InspectorDataOverrides {
  zones?: Array<typeof zones[number]>;
  fixtures?: Array<typeof fixture>;
  obstacles?: Array<typeof obstacle>;
  walls?: Array<typeof wall>;
  openings?: Array<typeof opening>;
  ceilings?: Array<typeof ceiling>;
}

function inspectorMarkup(readOnly: boolean, selection: Selection, selectedCount = selection ? 1 : 0, overrides: InspectorDataOverrides = {}) {
  const noop = vi.fn();
  return renderToStaticMarkup(
    <Inspector
      readOnly={readOnly}
      zones={overrides.zones ?? zones}
      fixtures={overrides.fixtures ?? [fixture]}
      obstacles={overrides.obstacles ?? [obstacle]}
      walls={overrides.walls ?? [wall]}
      openings={overrides.openings ?? [opening]}
      ceilings={overrides.ceilings ?? [ceiling]}
      materials={DEFAULT_MATERIALS}
      selection={selection}
      selectedCount={selectedCount}
      onBulkAlign={noop}
      onBulkLock={noop}
      onBulkDelete={noop}
      onUpdateZone={noop}
      onUpdateFixture={noop}
      onUpdateObstacle={noop}
      onUpdateWall={noop}
      onUpdateOpening={noop}
      onUpdateCeiling={noop}
      onAddFixture={noop}
      onAddAssetPreset={noop}
      onAddObstacle={noop}
      onAddWall={noop}
      onAddOpening={noop}
      onAddCeiling={noop}
      onDuplicate={noop}
      onDelete={noop}
    />,
  );
}

function selectedPanel(markup: string) {
  const start = markup.indexOf('<fieldset class="panel-block selected-properties"');
  const end = markup.indexOf('<section class="panel-block asset-library-block"', start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return markup.slice(start, end);
}

describe('read-only panel controls', () => {
  it('renders a modal drawer with an internal close action and makes the header inert', () => {
    const sidebar = renderToStaticMarkup(
      <Sidebar
        modal
        readOnly={false}
        project={project}
        zones={zones}
        selection={null}
        onClose={vi.fn()}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    const header = renderToStaticMarkup(
      <Header
        inert
        projectName="Test"
        canUndo={false}
        canRedo={false}
        interactionMode="editing"
        viewMode="plan"
        leftPanelOpen
        rightPanelOpen={false}
        focusMode={false}
        snapshots={[]}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onInteractionMode={vi.fn()}
        onViewMode={vi.fn()}
        onToggleLeftPanel={vi.fn()}
        onToggleRightPanel={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onSaveSnapshot={vi.fn()}
        onRestoreSnapshot={vi.fn()}
        onDeleteSnapshot={vi.fn()}
      />,
    );

    expect(sidebar).toContain('role="dialog" aria-modal="true"');
    expect(sidebar).toContain('aria-label="条件パネルを閉じる"');
    expect(header).toContain('<header class="app-header" inert=""');
    expect(header).toContain('role="group" aria-label="操作モード。左右矢印キーで切り替え"');
    expect(header).toContain('title="編集モード：設計を編集できます。実描画品質は3D画面で確認してください"');
    expect(header).toContain('title="閲覧モード：設計データを編集から保護します。実描画品質は3D画面で確認してください"');
    expect(header).toContain('<span>編集</span><small>設計・編集</small>');
    expect(header).toContain('<span>閲覧</span><small>編集保護</small>');
    expect(header).toContain('class="interaction-mode-status editing" role="status" aria-live="polite"');
    expect(header).toContain('<strong>編集可能</strong><small>品質は3Dで確認</small>');
    expect(header).toMatch(/data-group-value="editing"[^>]*tabindex="0"/);
    expect(header).toMatch(/data-group-value="viewing"[^>]*tabindex="-1"/);
  });

  it('disables project mutations but preserves zone selection in Sidebar', () => {
    const markup = renderToStaticMarkup(
      <Sidebar
        readOnly
        project={project}
        zones={zones}
        selection={{ type: 'zone', id: zones[0].id }}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain('この階はロック中です。閲覧と選択のみ行えます。');
    expect(markup).toMatch(/<fieldset[^>]*class="panel-block"[^>]*disabled=""/);
    expect(markup).toMatch(/<button[^>]*class="icon-tool"[^>]*disabled=""/);
    const selectedZoneButton = markup.match(/<button[^>]*class="zone-item active"[^>]*>/)?.[0];
    expect(selectedZoneButton).toBeDefined();
    expect(selectedZoneButton).not.toContain('disabled');
    expect(selectedZoneButton).toContain('aria-current="true"');
    expect(selectedZoneButton).toContain(`data-zone-id="${zones[0].id}"`);
    expect(markup.match(/aria-current="true"/g)).toHaveLength(1);
  });

  it('identifies exactly the current zone by stable ID without marking a focused or non-zone item', () => {
    const sameName = [zones[0], { ...zones[1], name: zones[0].name }];
    const markupFor = (selection: Selection) => renderToStaticMarkup(
      <Sidebar readOnly={false} project={project} zones={sameName} selection={selection}
        onUpdateProject={vi.fn()} onGenerate={vi.fn()} onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()} onAddZone={vi.fn()} onSelect={vi.fn()} />,
    );
    const rows = (markup: string) => Array.from(markup.matchAll(/<button[^>]*class="zone-item(?: active)?"[^>]*>/g), match => match[0]);
    const chosen = rows(markupFor({ type: 'zone', id: sameName[1].id }));
    expect(chosen).toHaveLength(2);
    expect(chosen[0]).toContain(`data-zone-id="${sameName[0].id}"`);
    expect(chosen[0]).not.toContain('aria-current');
    expect(chosen[1]).toContain(`data-zone-id="${sameName[1].id}"`);
    expect(chosen[1]).toContain('aria-current="true"');
    expect(chosen[1]).toContain('zone-item active');
    for (const selection of [null, { type: 'fixture', id: fixture.id }, { type: 'zone', id: 'stale-zone-id' }] as Selection[]) {
      expect(rows(markupFor(selection)).every(row => !row.includes('aria-current'))).toBe(true);
    }
  });

  it('locks only all-building structure fields when another level is locked', () => {
    const markup = renderToStaticMarkup(
      <Sidebar
        readOnly={false}
        sharedStructureReadOnly
        lockedLevelNames={['2階', '屋上']}
        project={project}
        zones={zones}
        selection={null}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    const field = (key: string) => markup.match(new RegExp(`<(?:input|select|button)[^>]*data-project-field="${key}"[^>]*>`))?.[0];

    expect(markup).toContain('全館共通、ロック階あり');
    expect(markup).toContain('ロック中の階（2階、屋上）');
    expect(field('frontage')).toContain('disabled=""');
    expect(field('depth')).toContain('disabled=""');
    expect(field('ceilingHeight')).toContain('disabled=""');
    expect(field('floorFinish')).toContain('disabled=""');
    expect(markup.match(/data-project-field="shellPolygon"[^>]*disabled=""/g)).toHaveLength(7);
    expect(field('name')).not.toContain('disabled');
    expect(field('floorElevation')).not.toContain('disabled');
    expect(field('budgetYen')).not.toContain('disabled');
  });

  it('keeps primary project identity visible while collapsing dense building and operation settings', () => {
    const markup = renderToStaticMarkup(
      <Sidebar
        readOnly={false}
        project={project}
        zones={zones}
        selection={null}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain('<span>プラン名</span>');
    const compact=Array.from(markup.matchAll(/<details class="panel-disclosure project-summary-compact"[^>]*>/g), m=>m[0]);
    expect(compact).toHaveLength(3);
    expect(compact.every(x=>!x.includes(' open=""'))).toBe(true);
    expect(compact.map(x=>x.match(/data-role="([^"]+)"/)?.[1])).toEqual(['project-building-summary','facade-design-panel','project-operations-summary']);
    expect(markup).toContain('<span class="project-summary-long project-summary-ax">建物・図面設定</span><span class="project-summary-short" aria-hidden="true">建物・図面</span>');
    expect(markup).toContain(`${project.frontage} × ${project.depth} m · H ${project.ceilingHeight} m`);
    expect(markup).toContain('<span class="project-summary-long">外観・ファサード</span><span class="project-summary-short" aria-hidden="true">ファサード</span>');
    expect(markup).toContain('<span class="project-summary-long project-summary-ax">運用・予算・メモ</span><span class="project-summary-short" aria-hidden="true">運用・予算</span>');
    expect(markup).toContain(`来店 ${project.expectedCustomers}人/日 · ${project.staffCount}名`);
  });

  it('compacts generation actions only on initially populated plans, without changing their labels', () => {
    const markupFor = (inputZones: typeof zones, readOnly = false) => renderToStaticMarkup(
      <Sidebar
        readOnly={readOnly}
        project={project}
        zones={inputZones}
        selection={null}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    const populated = markupFor(zones);
    const empty = markupFor([]);
    const locked = markupFor(zones, true);
    const disclosure = (markup: string) => markup.match(/<details[^>]*data-role="project-generation-disclosure"[^>]*>/)?.[0];
    expect(zones.length).toBeGreaterThan(0);
    expect(disclosure(populated)).toBeDefined();
    expect(disclosure(populated)).not.toContain('open=""');
    expect(disclosure(empty)).toContain('open=""');
    for (const markup of [populated, empty, locked]) {
      expect(markup).toContain('aria-label="レイアウト生成・自動配置"');
      expect(markup).toContain('<span>配置・生成</span>');
      expect(markup).toContain('aria-label="レイアウト生成操作"');
      for (const label of ['初期レイアウト生成', '什器自動配置', '間仕切・建具を補完']) {
        expect(markup).toContain('<span>' + label + '</span>');
      }
    }
    expect(locked).toMatch(/<fieldset[^>]*class="panel-block"[^>]*disabled=""/);
    expect(locked).toContain('この階はロック中です。閲覧と選択のみ行えます。');
  });

  it('shows compact facade metrics, contextual template help, and only removes exact duplicate zone labels', () => {
    const kindLabel = zoneKindLabel(zones[0].kind);
    const duplicate = { ...zones[0], id: 'zone-compact-exact', name: kindLabel, locked: true, required: true };
    const named = { ...zones[0], id: 'zone-compact-name', name: kindLabel + ' z1' };
    const distinct = { ...zones[0], id: 'zone-compact-distinct', name: '独自名称' };
    const markup = renderToStaticMarkup(
      <Sidebar
        readOnly={false}
        project={{ ...project, facade: { ...project.facade!, style: 'industrial', materialPreset: 'brushed-metal', targetGlazingRatio: 0.92 } }}
        zones={[duplicate, named, distinct]}
        selection={{ type: 'zone', id: duplicate.id }}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );
    const generationStart = markup.indexOf('data-role="project-generation-disclosure"');
    const descriptionStart = markup.indexOf('data-role="store-template-description"');
    expect(descriptionStart).toBeGreaterThan(generationStart);
    expect(markup.indexOf(STORE_TEMPLATES[project.storeType].description)).toBeGreaterThan(descriptionStart);
    expect(markup).toContain('aria-label="外観・ファサード：インダストリアル · ヘアライン金属 · ガラス 92%"');
    expect(markup).toContain('title="インダストリアル · ヘアライン金属 · ガラス 92%"');
    expect(markup).toMatch(/data-role="facade-compact-summary"[^>]*>ガラス92% · 工業調 · ヘアライン金属<\/span>/);
    const rows = Array.from(markup.matchAll(/<button[^>]*class="zone-item(?: active)?"[^>]*>[\s\S]*?<\/button>/g), match => match[0]);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('class="zone-item active"');
    expect(rows[0]).toContain('badge-required');
    expect(rows[0]).not.toContain('<small>' + kindLabel + ' ・ ');
    expect(rows[1]).toContain('<small>' + kindLabel + ' ・ ');
    expect(rows[2]).toContain('<small>' + kindLabel + ' ・ ');
    for (const row of rows) expect(row).toContain('㎡');
  });

  it('exposes the complete facade material, glass and signage authoring contract', () => {
    const markup = renderToStaticMarkup(
      <Sidebar
        readOnly={false}
        project={{
          ...project,
          facade: {
            ...project.facade!,
            materialPreset: 'timber',
            glassType: 'bronze',
            signText: 'FLAGSHIP 2026',
            signIllumination: 'projected',
            signLetterHeight: 0.555,
          },
        }}
        zones={zones}
        selection={null}
        onUpdateProject={vi.fn()}
        onGenerate={vi.fn()}
        onGenerateArchitecture={vi.fn()}
        onAutoFixtures={vi.fn()}
        onAddZone={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain('<span>外装材プリセット</span>');
    expect(markup).toContain('<option value="warm-stone">ウォームストーン</option>');
    expect(markup).toContain('<option value="porcelain">磁器質パネル</option>');
    expect(markup).toContain('<option value="brushed-metal">ヘアライン金属</option>');
    expect(markup).toContain('<option value="timber" selected="">木質ルーバー</option>');
    expect(markup).toContain('<option value="clear-low-e">高透過Low-E</option>');
    expect(markup).toContain('<option value="neutral">ニュートラル</option>');
    expect(markup).toContain('<option value="bronze" selected="">ブロンズ</option>');
    expect(markup).toMatch(/<input type="text" maxLength="48"[^>]*value="FLAGSHIP 2026"/);
    expect(markup).toContain('<option value="none">照明なし</option>');
    expect(markup).toContain('<option value="backlit">内照式</option>');
    expect(markup).toContain('<option value="halo">ハロー発光</option>');
    expect(markup).toContain('<option value="projected" selected="">投光式</option>');
    expect(markup).toMatch(/<span>サイン文字高<\/span>[\s\S]*?min="0.15" max="1.2" step="0.001" value="0.555"/);
  });

  it('keeps Inspector browsing controls available while disabling every add control', () => {
    const markup = inspectorMarkup(true, null);

    const search = markup.match(/<input[^>]*type="search"[^>]*>/)?.[0];
    const categoryTab = markup.match(/<button[^>]*class="asset-tab active"[^>]*>/)?.[0];
    expect(search).toBeDefined();
    expect(search).not.toContain('disabled');
    expect(search).toContain('aria-label="実寸プリセットを検索"');
    const modelFilter=markup.match(/<select[^>]*aria-label="3Dモデル種別"[^>]*>/)?.[0];
    expect(modelFilter).toBeDefined();
    expect(modelFilter).not.toContain('disabled');
    expect(markup).toContain('内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。');
    expect(markup).toContain('data-asset-preset="teraoka-webspeeza-sl" data-asset-availability="generic"');
    expect(markup).toContain('data-asset-preset="teraoka-webspeeza-sl-s" data-asset-availability="builtin"');
    expect(categoryTab).toBeDefined();
    expect(categoryTab).not.toContain('disabled');
    expect(categoryTab).toContain('aria-pressed="true"');
    expect(markup).toContain('role="toolbar" aria-label="実寸プリセットカテゴリ絞り込み。矢印キーで移動"');
    expect(markup).toContain('class="catalog-disclosure asset-catalog"');
    expect(markup).toContain('aria-keyshortcuts="/"');
    expect(markup).toContain('aria-controls="asset-preset-results"');
    expect(markup.match(/<button[^>]*class="palette-item(?: obstacle)?"[^>]*disabled=""/g)).toHaveLength(5 + FIXTURE_PALETTE.length + OBSTACLE_PALETTE.length);
    expect(markup.match(/<button[^>]*class="asset-preset"[^>]*disabled=""/g)).toHaveLength(FIXTURE_ASSET_PRESETS.length);
    expect(markup).toMatch(/<details[^>]*data-role="inspector-operation-guide"[^>]*><summary[^>]*><span>閲覧ガイド<\/span><\/summary>/);
    const guide=markup.match(/<details[^>]*data-role="inspector-operation-guide"[^>]*>/)?.[0]??'';
    expect(guide).not.toMatch(/\bopen(?:=|\s|>)/);
    expect(markup).toContain('クリックで要素を選択し、プロパティを確認');
    expect(markup).not.toContain('Ctrl+D: 複製 / Delete: 削除');
  });

  it.each([
    ['ゾーン', { type: 'zone', id: zones[0].id } as const, 'ゾーン編集'],
    ['什器', { type: 'fixture', id: fixture.id } as const, '選択中アセット'],
    ['障害物', { type: 'obstacle', id: obstacle.id } as const, '障害物編集'],
    ['壁', { type: 'wall', id: wall.id } as const, '壁プロパティ'],
    ['開口', { type: 'opening', id: opening.id } as const, '開口プロパティ'],
    ['天井', { type: 'ceiling', id: ceiling.id } as const, '天井プロパティ'],
  ])('%sの編集・複製・削除をdisabled fieldset内へ隔離する', (_label, selection, heading) => {
    const markup = inspectorMarkup(true, selection);
    if (selection.type === 'fixture') {
      // D1 compact heading changes visible words only; keep the disabled
      // fieldset admission and exact accessible/visible heading contract.
      expect(markup).toMatch(/<fieldset[^>]*class="panel-block selected-properties"[^>]*disabled=""[^>]*><div class="block-header"><h2 data-role="selected-fixture-heading" aria-label="選択中アセット" title="選択中アセット"><span style="white-space:nowrap">選択<\/span><wbr\/><span style="white-space:nowrap">什器<\/span><\/h2>/);
      return;
    }
    const selectedPanel = markup.match(new RegExp(`<fieldset[^>]*class="panel-block selected-properties"[^>]*disabled=""[^>]*>[\\s\\S]*?<h2>${heading}</h2>`));
    expect(selectedPanel).not.toBeNull();
  });

  it('disables bulk mutation controls without removing the selection summary', () => {
    const markup = inspectorMarkup(true, { type: 'zone', id: zones[0].id }, 2);
    expect(markup).toContain('<h2>2件を選択中</h2>');
    expect(markup).toMatch(/<fieldset[^>]*class="panel-block selected-properties bulk-properties"[^>]*disabled=""/);
  });

  it.each([
    ['ゾーン', { type: 'zone', id: zones[0].id } as const, { zones: [{ ...zones[0], locked: true }, ...zones.slice(1)] }, 'ゾーンのロックを解除', 'ゾーンを複製'],
    ['什器', { type: 'fixture', id: fixture.id } as const, { fixtures: [{ ...fixture, locked: true }] }, '什器のロックを解除', '什器を複製'],
    ['障害物', { type: 'obstacle', id: obstacle.id } as const, { obstacles: [{ ...obstacle, locked: true }] }, '障害物のロックを解除', '障害物を複製'],
    ['壁', { type: 'wall', id: wall.id } as const, { walls: [{ ...wall, locked: true }] }, '壁のロックを解除', '壁を複製'],
    ['開口', { type: 'opening', id: opening.id } as const, { openings: [{ ...opening, locked: true }] }, '開口のロックを解除', '開口を複製'],
    ['天井', { type: 'ceiling', id: ceiling.id } as const, { ceilings: [{ ...ceiling, locked: true }] }, '天井のロックを解除', '天井を複製'],
  ])('%sの個別ロック中は解除だけを有効にし、編集・複製・削除を無効化する', (_label, selection, overrides, unlockLabel, duplicateLabel) => {
    const panel = selectedPanel(inspectorMarkup(false, selection, 1, overrides));
    const unlock = panel.match(new RegExp(`<button[^>]*aria-label="${unlockLabel}"[^>]*>`))?.[0];
    const duplicate = panel.match(new RegExp(`<button[^>]*aria-label="${duplicateLabel}"[^>]*>`))?.[0];
    const deleteButton = panel.match(/<button[^>]*aria-label="[^"]+を削除"[^>]*>/)?.[0];

    expect(panel).toContain('class="property-fields" disabled="" aria-disabled="true"');
    expect(panel).toContain('class="hint element-lock-hint" role="status"');
    expect(unlock).toBeDefined();
    expect(unlock).not.toContain('disabled');
    expect(duplicate).toContain('disabled=""');
    expect(deleteButton).toContain('disabled=""');
  });

  it('什器の個別ロック中は回転ツールも無効化する', () => {
    const panel = selectedPanel(inspectorMarkup(false, { type: 'fixture', id: fixture.id }, 1, { fixtures: [{ ...fixture, locked: true }] }));
    const rotate = panel.match(/<button[^>]*aria-label="什器を30度回転"[^>]*>/)?.[0];
    expect(rotate).toContain('disabled=""');
  });

  it('ホスト壁がロック中の開口は実効ロックとなり、壁から解除する案内を出す', () => {
    const panel = selectedPanel(inspectorMarkup(false, { type: 'opening', id: opening.id }, 1, {
      walls: [{ ...wall, locked: true }],
      openings: [{ ...opening, locked: false }],
    }));
    const lockToggle = panel.match(/<button[^>]*aria-label="ホスト壁を先にロック解除"[^>]*>/)?.[0];

    expect(panel).toContain('class="property-fields" disabled="" aria-disabled="true"');
    expect(panel).toContain(`ホスト壁「${wall.name}」がロック中です。壁を選択してロックを解除してください。`);
    expect(lockToggle).toContain('disabled=""');
  });

  it.each([
    ['開口', { type: 'opening', id: opening.id } as const, { openings: [{ ...opening, locked: true }] }, '開口のロックを解除'],
    ['天井', { type: 'ceiling', id: ceiling.id } as const, { ceilings: [{ ...ceiling, locked: true }] }, '天井のロックを解除'],
  ])('%sにも個別ロック解除UIがあり、階ロック中は解除できない', (_label, selection, overrides, unlockLabel) => {
    const panel = selectedPanel(inspectorMarkup(true, selection, 1, overrides));
    const unlock = panel.match(new RegExp(`<button[^>]*aria-label="${unlockLabel}"[^>]*>`))?.[0];
    expect(unlock).toContain('disabled=""');
  });

  it('DOM順と視覚順を選択プロパティからアセットライブラリの順に統一する', () => {
    const markup = inspectorMarkup(false, { type: 'zone', id: zones[0].id });
    expect(markup.indexOf('<h2>ゾーン編集</h2>')).toBeLessThan(markup.indexOf('<h2 id="add-library-heading">追加ライブラリ</h2>'));
    expect(markup).not.toMatch(/tabindex="[1-9][0-9]*"/i);
  });

  it('追加カタログを初期折り畳みにし、カテゴリと全プリセットを各1タブ停止へ集約する', () => {
    const markup = inspectorMarkup(false, null);
    const catalogStart = markup.indexOf('<section class="panel-block asset-library-block"');
    const catalog = markup.slice(catalogStart);

    expect(catalog.match(/<details class="catalog-disclosure(?: asset-catalog)?">/g)).toHaveLength(4);
    expect(catalog).not.toMatch(/<details class="catalog-disclosure(?: asset-catalog)?" open=""/);
    expect(catalog.match(/class="asset-tab active"[^>]*tabindex="0"/g)).toHaveLength(1);
    expect(catalog.match(/class="asset-tab"[^>]*tabindex="-1"/g)).toHaveLength(ASSET_CATEGORY_ORDER.length);
    expect(catalog.match(/class="asset-preset"[^>]*tabindex="0"/g)).toHaveLength(1);
    expect(catalog.match(/class="asset-preset"[^>]*tabindex="-1"/g)).toHaveLength(FIXTURE_ASSET_PRESETS.length - 1);
    expect(catalog).toContain('class="asset-preset-name">4方向天井カセット室内機 63形</span>');
  });
});
