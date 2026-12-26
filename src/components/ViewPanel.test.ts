import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialDocument } from '../lib/storage';
import type { AssetModel } from '../types';
import { completeAssetImport, formatAssetSize, ViewPanel } from './ViewPanel';

interface NodeFileSystem {
  readFileSync(path: URL, encoding: 'utf8'): string;
}

const nodeProcess = (globalThis as typeof globalThis & {
  process: { getBuiltinModule(name: 'fs'): NodeFileSystem };
}).process;
const styles = nodeProcess.getBuiltinModule('fs').readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

describe('ViewPanel asset import feedback', () => {
  it('returns an assertive error message when IndexedDB/import rejects', async () => {
    const file = { name: 'broken.glb' } as File;
    const importAsset = vi.fn().mockRejectedValue(new Error('IndexedDB operation failed'));

    await expect(completeAssetImport(file, 'model', importAsset)).resolves.toEqual({
      state: 'error',
      message: 'GLBモデルの読み込みに失敗: IndexedDB operation failed',
    });
    expect(importAsset).toHaveBeenCalledWith(file, 'model');
  });

  it('reports the imported filename after a successful underlay import', async () => {
    const file = { name: 'survey.png' } as File;
    const importAsset = vi.fn().mockResolvedValue(undefined);

    await expect(completeAssetImport(file, 'underlay', importAsset)).resolves.toEqual({
      state: 'success',
      message: '画像下図「survey.png」を読み込みました',
    });
  });

  it('formats stored GLB sizes for compact library metadata', () => {
    expect(formatAssetSize(512)).toBe('512 B');
    expect(formatAssetSize(1536)).toBe('1.5 KB');
    expect(formatAssetSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });

  it('renders real file controls with the shared secondary-button and touch-target contract', () => {
    const doc = createInitialDocument();
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: doc.levels,
      verticalConnections: doc.verticalConnections,
      activeLevelId: doc.levels[0].id,
      onActiveLevel: vi.fn(),
      assets: [],
      underlays: [],
      settings: doc.viewSettings,
      onUpdate: vi.fn(),
      onTemplate: vi.fn(),
      onImportAsset: vi.fn(),
      modelImportDisabled: true,
      assetUsage: {},
      onAssignModelAsset: vi.fn(),
      onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(),
      onDeleteUnderlay: vi.fn(),
      onAddLevel: vi.fn(),
      onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(),
      onUpdateVerticalConnection: vi.fn(),
      onDeleteVerticalConnection: vi.fn(),
    }));

    expect(markup.match(/<label class="secondary file-button"/g)).toHaveLength(2);
    expect(markup).toMatch(/<button[^>]*class="secondary active"[^>]*aria-pressed="true"[^>]*>作業<\/button>/);
    expect(markup).toMatch(/<button[^>]*aria-pressed="false"[^>]*>プレゼン<\/button>/);
    expect(markup).toMatch(/<label class="secondary file-button"[^>]*>[^<]*<svg[\s\S]*?画像下図<input[^>]*type="file"[^>]*accept="image\/png,image\/jpeg,image\/svg\+xml"/);
    expect(markup).toMatch(/<label class="secondary file-button"[^>]*aria-disabled="true"[^>]*>[^<]*<svg[\s\S]*?GLBモデル<input[^>]*disabled=""[^>]*type="file"/);
    expect(styles).toMatch(/button\.primary,\s*button\.secondary,\s*\.file-button\.secondary\s*\{[\s\S]*?padding:\s*8px 10px;[\s\S]*?min-height:\s*34px;/);
    expect(styles).toMatch(/button\.secondary,\s*\.file-button\.secondary\s*\{[\s\S]*?border:\s*1px solid var\(--border-strong\);/);
    expect(styles).toMatch(/@media \(pointer: coarse\)[\s\S]*?\.file-button,[\s\S]*?\.tab,[\s\S]*?min-height:\s*44px;[\s\S]*?\.workspace-divider::before\s*\{[\s\S]*?height:\s*44px;/);
  });

  it('contains long level tab labels without shortening the accessible identity or FL', () => {
    const doc = createInitialDocument();
    const name = '長い階名・' + 'LongLevelNameWithoutSpaces'.repeat(4);
    const levels = [doc.levels[0], { ...doc.levels[0], id: 'qa_upper', name, elevation: 3.2345, height: 3.5001 }];
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project, levels, verticalConnections: doc.verticalConnections,
      activeLevelId: 'qa_upper', onActiveLevel: vi.fn(), assets: [], underlays: [],
      settings: doc.viewSettings, onUpdate: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(),
      modelImportDisabled: true, assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));
    const tabs = markup.match(/<button[^>]*role="tab"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toContain('aria-selected="false"');
    expect(tabs[0]).toContain('tabindex="-1"');
    expect(tabs[1]).toContain('aria-label="' + name + ' · FL 3.23m"');
    expect(tabs[1]).toContain('title="' + name + ' · FL 3.23m"');
    expect(tabs[1]).toContain('aria-selected="true"');
    expect(tabs[1]).toContain('tabindex="0"');
    expect(tabs[1]).toContain('aria-controls="active-level-panel"');
    expect(tabs[1]).toContain('<span class="level-edit-tab-name">' + name + '</span>');
    expect(tabs[1]).toContain('<span class="level-edit-tab-fl">FL 3.23m</span>');
    expect(styles).toMatch(/\.view-panel \.level-edit-tablist > button\[role="tab"\]\s*\{[\s\S]*?min-height:\s*44px;[\s\S]*?overflow:\s*hidden;/);
    expect(styles).toMatch(/\.view-panel \.level-edit-tab-name\s*\{[\s\S]*?text-overflow:\s*ellipsis;/);
  });

  it('summarizes resolved facade materials, glass and signage fit', () => {
    const doc = createInitialDocument();
    doc.project.facade = {
      ...doc.project.facade!,
      materialPreset: 'porcelain',
      glassType: 'neutral',
      signText: 'ATELIER',
      signIllumination: 'backlit',
      signLetterHeight: 0.38,
    };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: doc.levels,
      verticalConnections: doc.verticalConnections,
      activeLevelId: doc.levels[0].id,
      onActiveLevel: vi.fn(),
      assets: [], underlays: [], settings: doc.viewSettings,
      onUpdate: vi.fn(), onUpdateProject: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(),
      modelImportDisabled: false, assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));

    expect(markup).toContain('data-role="facade-material-summary"');
    expect(markup).toContain('<strong>磁器質パネル</strong>外装材');
    expect(markup).toContain('<strong>ニュートラル</strong>ガラス');
    expect(markup).toContain('<strong>ATELIER</strong>サイン');
    expect(markup).toContain('<strong>内照式</strong>照明');
    expect(markup).toContain('data-role="facade-signage-fit"');
    expect(markup).toContain('文字高 380mm');
  });

  it('keeps the eight full facade values/order, status semantics and long untruncated sign in the local compact tiles', () => {
    const doc = createInitialDocument();
    const longSign='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789日本商業施設店舗設計'; // 46 characters, below source limit.
    doc.project.facade={...doc.project.facade!,materialPreset:'porcelain',glassType:'neutral',signText:longSign,signIllumination:'backlit'};
    const before=JSON.stringify(doc),update=vi.fn();
    const markup=renderToStaticMarkup(createElement(ViewPanel,{
      project:doc.project,levels:doc.levels,verticalConnections:doc.verticalConnections,activeLevelId:doc.levels[0].id,
      onActiveLevel:vi.fn(),assets:[],underlays:[],settings:doc.viewSettings,
      onUpdate:vi.fn(),onUpdateProject:update,onTemplate:vi.fn(),onImportAsset:vi.fn(),modelImportDisabled:false,assetUsage:{},
      onAssignModelAsset:vi.fn(),onDeleteModelAsset:vi.fn(),onUpdateUnderlay:vi.fn(),onDeleteUnderlay:vi.fn(),
      onAddLevel:vi.fn(),onUpdateLevel:vi.fn(),onAddVerticalConnection:vi.fn(),onUpdateVerticalConnection:vi.fn(),onDeleteVerticalConnection:vi.fn(),
      readOnly:true,
    }));
    const groups=[...markup.matchAll(/<div class="facade-design-kpis" role="status"[^>]*>([\s\S]*?)<\/div>/g)].map(m=>m[1]);
    expect(groups).toHaveLength(2);
    const tiles=groups.flatMap(g=>[...g.matchAll(/<span><strong>([^<]*)<\/strong>([^<]*)<\/span>/g)].map(m=>[m[1],m[2]]));
    expect(tiles).toHaveLength(8);
    expect(tiles.map(x=>x[1])).toEqual(['ベイ','方立','目標ガラス','庇の出','外装材','ガラス','サイン','照明']);
    expect(tiles.slice(4)).toEqual([['磁器質パネル','外装材'],['ニュートラル','ガラス'],[longSign,'サイン'],['内照式','照明']]);
    expect(markup).toContain('data-role="facade-signage-fit"');
    expect(markup).toMatch(/主ファサード<\/span><select[^>]*disabled=""/);
    expect(update).not.toHaveBeenCalled();expect(JSON.stringify(doc)).toBe(before);
    const compact=nodeProcess.getBuiltinModule('fs').readFileSync(new URL('./ViewPanelFacadeKpiCompact.css',import.meta.url),'utf8');
    expect(compact).toContain('.view-panel > [data-role="facade-elevation-summary"] > .facade-design-kpis');
    expect(compact).toContain('flex-wrap: wrap');expect(compact).toContain('overflow-wrap: anywhere');expect(compact).toContain('min-width: 0');
    expect(compact).not.toContain('font-size');expect(compact).not.toContain('overflow: hidden');expect(compact).not.toContain('text-overflow');expect(compact).not.toContain('display: none');const selectRule = '.view-panel > [data-role="facade-elevation-summary"] > label.field > select {\n  min-height: 44px;\n}';
    expect(compact).toContain(selectRule);
    expect(compact.replace(selectRule, '').replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('select');
    expect(compact.match(/min-height:\s*44px/g)).toHaveLength(1);
  });

  it('discloses only the single-floor empty vertical explanatory reference, retaining all source text and unchanged project data', () => {
    const doc = createInitialDocument(), ground=doc.levels[0];
    const before=JSON.stringify(doc),update=vi.fn(),add=vi.fn(),remove=vi.fn();
    const render=(levels: typeof doc.levels, verticalConnections: typeof doc.verticalConnections, readOnly=false)=>renderToStaticMarkup(createElement(ViewPanel,{
      project:doc.project,levels,verticalConnections,activeLevelId:ground.id,
      onActiveLevel:vi.fn(),assets:[],underlays:[],settings:doc.viewSettings,onUpdate:vi.fn(),onUpdateProject:update,
      onTemplate:vi.fn(),onImportAsset:vi.fn(),modelImportDisabled:false,assetUsage:{},onAssignModelAsset:vi.fn(),onDeleteModelAsset:vi.fn(),
      onUpdateUnderlay:vi.fn(),onDeleteUnderlay:vi.fn(),onAddLevel:vi.fn(),onUpdateLevel:vi.fn(),
      onAddVerticalConnection:add,onUpdateVerticalConnection:update,onDeleteVerticalConnection:remove,readOnly,
    }));
    const section=(markup:string)=>markup.match(/<section[^>]*aria-label="階間接続"[^>]*>([\s\S]*?)<\/section>/)?.[1]??'';
    for(const readOnly of [false,true]){
      const block=section(render([ground],[],readOnly));
      expect(block).toContain('<details data-role="single-floor-vertical-reference"><summary>単一階・階間接続なし</summary>');
      expect(block).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
      expect(block.match(/<p class="hint">/g)).toHaveLength(2);
      expect(block).toContain("階を追加すると、避難・バリアフリー動線を結ぶ階段またはEVを登録できます。");
      expect(block).toContain("全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。");
      expect(block).not.toContain('階段を追加');
      expect(block).not.toContain('EVを追加');
    }
    const upper={...ground,id:'qa_upper',name:'QA 2階',elevation:3.5,locked:false};
    const near={...upper,elevation:0.1};
    const multi=section(render([ground,upper],[]));
    expect(multi).not.toContain('single-floor-vertical-reference');
    expect(multi).toContain('階段を追加');expect(multi).toContain('EVを追加');
    expect(multi).toContain('現在階に接続する階段・EVはありません。全館検証では階間動線未接続として扱われます。');
    const nearBlock=section(render([ground,near],[]));
    expect(nearBlock).not.toContain('single-floor-vertical-reference');
    expect(nearBlock).toContain('同一・近接FLは階間接続として登録できません。');
    const connected: typeof doc.verticalConnections=[{id:'stair-qa',name:'QA階段',kind:'stair',fromLevelId:ground.id,toLevelId:upper.id,from:{x:2,y:2},to:{x:2,y:2},direction:'both',accessible:false,locked:false}];
    for(const end of [upper,{...upper,locked:true}]){
      const block=section(render([ground,end],connected));
      expect(block).not.toContain('single-floor-vertical-reference');
      expect(block).toContain('階段施工仕様');expect(block).toContain('車椅子動線にはEVを登録してください');
      expect(block).toContain("全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。");
    }
    expect(update).not.toHaveBeenCalled();expect(add).not.toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();expect(JSON.stringify(doc)).toBe(before);
    const css=nodeProcess.getBuiltinModule('fs').readFileSync(new URL('./ViewPanelSingleFloorVertical.css',import.meta.url),'utf8');
    expect(css).toContain('.view-panel > [aria-label="階間接続"] > details[data-role="single-floor-vertical-reference"] > summary');
    expect(css).toContain('min-height: 44px;');
    expect(css).not.toContain('font-size');expect(css).not.toContain('display: none');expect(css).not.toContain('overflow: hidden');
  });

  it('shows reusable GLBs and prevents deletion while any recovery reference remains', () => {
    const doc = createInitialDocument();
    const model: AssetModel = {
      id: 'asset-model',
      name: 'hero-counter.glb',
      mimeType: 'model/gltf-binary',
      storageKey: 'blob-model',
      byteLength: 2.5 * 1024 * 1024,
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: doc.levels,
      verticalConnections: doc.verticalConnections,
      activeLevelId: doc.levels[0].id,
      onActiveLevel: vi.fn(),
      assets: [model],
      underlays: [],
      settings: doc.viewSettings,
      onUpdate: vi.fn(),
      onTemplate: vi.fn(),
      onImportAsset: vi.fn(),
      modelImportDisabled: false,
      selectedFixtureName: 'ヒーローカウンター',
      selectedFixtureAssetId: model.id,
      assetUsage: { [model.id]: { currentReferences: 1, recoveryReferences: 2 } },
      onAssignModelAsset: vi.fn(),
      onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(),
      onDeleteUnderlay: vi.fn(),
      onAddLevel: vi.fn(),
      onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(),
      onUpdateVerticalConnection: vi.fn(),
      onDeleteVerticalConnection: vi.fn(),
    }));

    expect(markup).toContain('保存済みGLB（1）');
    expect(markup).toContain('hero-counter.glb');
    expect(markup).toContain('現在参照 1 · 履歴/保存参照 2');
    expect(markup).toContain('2.5 MB');
    expect(markup).toContain('data-role="model-asset-unavailable-disclosure"');
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*(?:<svg[\s\S]*?<\/svg>)?割当済み<\/button>/);
    expect(markup).toMatch(/<button[^>]*class="text-danger"[^>]*disabled=""[^>]*title="現在の配置、Undo\/Redo履歴、またはスナップショットで参照中です"/);
  });

  it('renders editable vertical-connection semantics and disables both-endpoint edits when either level is locked', () => {
    const doc = createInitialDocument();
    const ground = doc.levels[0];
    const upper = { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: true };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: [ground, upper],
      verticalConnections: [{
        id: 'ev', name: '中央EV', kind: 'elevator', fromLevelId: ground.id, toLevelId: upper.id,
        from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: true, locked: false,
      }],
      activeLevelId: ground.id,
      onActiveLevel: vi.fn(),
      assets: [], underlays: [], settings: doc.viewSettings,
      onUpdate: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(), modelImportDisabled: false,
      assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));

    expect(markup).toContain('階段・EV');
    expect(markup).toContain('中央EV');
    expect(markup).toContain('双方向');
    expect(markup).toContain('バリアフリー経路');
    expect(markup).toContain('接続先の階がロック中');
    expect(markup).toMatch(/<input disabled="" value="中央EV"/);
  });

  it('filters same and near-identical FLs out of vertical add targets', () => {
    const doc = createInitialDocument();
    const ground = { ...doc.levels[0], id: 'ground', name: '1階', elevation: 0 };
    const near = { id: 'near', name: '近接FL', elevation: 0.1, height: 3.5, locked: false };
    const upper = { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: false };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: [ground, near, upper],
      verticalConnections: [],
      activeLevelId: ground.id,
      onActiveLevel: vi.fn(),
      assets: [], underlays: [], settings: doc.viewSettings,
      onUpdate: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(), modelImportDisabled: false,
      assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));
    const options = markup.match(/<span>現在階から接続<\/span><select>([\s\S]*?)<\/select>/)?.[1] ?? '';

    expect(options).toContain('value="upper"');
    expect(options).not.toContain('value="near"');
  });

  it('renders individual stair and elevator construction specification controls', () => {
    const doc = createInitialDocument();
    const ground = { ...doc.levels[0], id: 'ground', name: '1階', elevation: 0 };
    const upper = { id: 'upper', name: '2階', elevation: 4.1, height: 3.5, locked: false };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: [ground, upper],
      verticalConnections: [
        {
          id: 'stair', name: '主階段', kind: 'stair', fromLevelId: ground.id, toLevelId: upper.id,
          from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, width: 2.3, depth: 4.2,
          stairSpecification: {
            clearWidth: 1.15, treadDepth: 0.26, riserHeight: 0.171,
            riserCount: 24, landingDepth: 1.15, guardHeight: 1.1,
          },
          direction: 'both', accessible: false, locked: false,
        },
        {
          id: 'ev', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: ground.id, toLevelId: upper.id,
          from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 2.05, depth: 2.05,
          elevatorSpecification: {
            shaftWidth: 2.05, shaftDepth: 2.05, carClearWidth: 1.4, carClearDepth: 1.35,
            doorClearWidth: 0.9, frontClearDepth: 1.5,
          },
          direction: 'both', accessible: true, locked: false,
        },
      ],
      activeLevelId: ground.id,
      onActiveLevel: vi.fn(),
      assets: [], underlays: [], settings: doc.viewSettings,
      onUpdate: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(), modelImportDisabled: false,
      assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));

    expect(markup).toContain('配置外形幅 W');
    expect(markup).toContain('配置外形奥行 D');
    expect(markup).toContain('階段施工仕様');
    expect(markup).toContain('aria-label="階段施工方式"');
    expect(markup).toContain('<option value="steel-stringer" selected="">鉄骨側桁</option>');
    expect(markup).toContain('<option value="rc-waist-slab">RC腰掛けスラブ</option>');
    expect(markup).toContain('有効幅');
    expect(markup).toContain('踏面');
    expect(markup).toContain('蹴上');
    expect(markup).toContain('段数');
    expect(markup).toContain('踊場有効奥行');
    expect(markup).toContain('ガード高さ');
    expect(markup).toContain('EV施工仕様');
    expect(markup).toContain('シャフト幅 W');
    expect(markup).toContain('シャフト奥行 D');
    expect(markup).toContain('かご内法幅 W');
    expect(markup).toContain('かご内法奥行 D');
    expect(markup).toContain('有効出入口幅');
    expect(markup).toContain('有効出入口高さ');
    expect(markup).toContain('かご内法高さ');
    expect(markup).toContain('前面クリア奥行');
    expect(markup).toContain('ピット深さ');
    expect(markup).toContain('オーバーラン高さ');
    expect(markup).toContain('敷居見込み');
    expect(markup).toContain('敷居隙間');
    expect(markup).toContain('aria-label="EV停止階"');
    expect(markup).toContain('停止階（端点は必須）');
    expect(markup).toMatch(/<span>段数<\/span>[\s\S]*?value="24"/);
    expect(markup).toMatch(/<span>有効出入口幅<\/span>[\s\S]*?value="0.9"/);
  });

  it('disables and explains accessibility on stairs even when unsafe input says true', () => {
    const doc = createInitialDocument();
    const ground = { ...doc.levels[0], id: 'ground', name: '1階', elevation: 0 };
    const upper = { id: 'upper', name: '2階', elevation: 3.5, height: 3.5, locked: false };
    const markup = renderToStaticMarkup(createElement(ViewPanel, {
      project: doc.project,
      levels: [ground, upper],
      verticalConnections: [{
        id: 'unsafe-stair', name: '中央階段', kind: 'stair', fromLevelId: ground.id, toLevelId: upper.id,
        from: { x: 2, y: 2 }, to: { x: 2, y: 2 }, direction: 'both', accessible: true, locked: false,
      }],
      activeLevelId: ground.id,
      onActiveLevel: vi.fn(),
      assets: [], underlays: [], settings: doc.viewSettings,
      onUpdate: vi.fn(), onTemplate: vi.fn(), onImportAsset: vi.fn(), modelImportDisabled: false,
      assetUsage: {}, onAssignModelAsset: vi.fn(), onDeleteModelAsset: vi.fn(),
      onUpdateUnderlay: vi.fn(), onDeleteUnderlay: vi.fn(), onAddLevel: vi.fn(), onUpdateLevel: vi.fn(),
      onAddVerticalConnection: vi.fn(), onUpdateVerticalConnection: vi.fn(), onDeleteVerticalConnection: vi.fn(),
    }));
    const accessibilityControl = markup.match(/<label class="check" title="階段[^"]+">([\s\S]*?)<\/label>/)?.[1] ?? '';

    expect(accessibilityControl).toContain('disabled=""');
    expect(accessibilityControl).not.toContain('checked=""');
    expect(markup).toContain('車椅子動線にはEVを登録してください');
  });
});
