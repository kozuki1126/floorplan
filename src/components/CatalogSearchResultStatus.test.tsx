import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {CatalogSearchResultStatus,CatalogSearchEmptyState} from './CatalogSearchResultStatus';
const markup=(resultCount:number,activeFilters:boolean,readOnly=false,totalCount=157,onReset=vi.fn())=>renderToStaticMarkup(<CatalogSearchResultStatus resultCount={resultCount} totalCount={totalCount} activeFilters={activeFilters} readOnly={readOnly} onReset={onReset}/>);
describe('catalog result status and stable recovery',()=>{
 it('unfiltered view retains exact live count, compact keyboard hint and no unusable reset',()=>{
  const html=markup(157,false);expect(html).toContain('id="asset-result-count" class="asset-result-count" role="status" aria-live="polite" aria-atomic="true"');
  expect(html).toContain('157 / 157件');expect(html).toContain('aria-label="下矢印キーで結果へ移動"');expect(html).toContain('>↓</kbd>');
  expect(html).not.toContain('↓で結果へ');expect(html).not.toContain('全解除');
 });
 it('filtered results have exactly one 44px reset and preserve current count and accessible filter scope',()=>{
  const reset=vi.fn(),html=markup(12,true,false,157,reset);expect(html).toContain('12 / 157件');
  expect(html.match(/<button[^>]*>/g)).toHaveLength(1);expect(html).toContain('style="min-height:44px;min-width:44px"');
  expect(html).toContain('aria-label="検索・カテゴリ・3Dモデル絞り込みを解除"');expect(html).toContain('aria-controls="asset-preset-results"');expect(html).toContain('>全解除</button>');
  expect(reset).not.toHaveBeenCalled();
 });
 it('empty filtered results keep recovery at the exact same status row and hide impossible arrow hint',()=>{
  const html=markup(0,true),empty=renderToStaticMarkup(<CatalogSearchEmptyState/>);expect(html).toContain('0 / 157件');
  const button=(s:string)=>s.match(/<button[^>]*>[\s\S]*?<\/button>/)?.[0];
  expect(button(html)).toBe(button(markup(12,true)));expect(html).not.toContain('下矢印キーで結果へ移動');
  expect(empty).toContain('一致するプリセットがありません');expect(empty).not.toContain('<button');expect((html+empty).match(/全解除/g)).toHaveLength(1);
  expect(markup(0,false)).not.toContain('全解除');
 });
 it('read-only may recover catalog filtering but does not advertise result selection or mutate design',()=>{
  const reset=vi.fn();for(const n of [0,2]){
   const html=markup(n,true,true,3,reset);expect(html).toContain(n+' / 3件');expect(html).toContain('閲覧専用');expect(html).not.toContain('下矢印キーで結果へ移動');
   expect(html).toContain('全解除');expect(html).not.toContain('disabled');
  }
  expect(reset).not.toHaveBeenCalled();
 });
 it('both production catalog variants use shared status/empty controls with unchanged search reset and placement callbacks',()=>{
  for(const file of ['Inspector.tsx','InspectorFloorPointPilot.tsx']){
   const s=readFileSync(new URL('./'+file,import.meta.url),'utf8');
   expect(s.match(/<CatalogSearchResultStatus\b/g)).toHaveLength(1);
   expect(s.match(/<CatalogSearchEmptyState\s*\/>/g)).toHaveLength(1);
   expect(s).toContain('activeFilters={Boolean(assetQuery||assetCategory!==\'all\'||assetModelFilter!==\'all\')}');
   expect(s).toContain('onReset={resetCatalogFilters}');
   expect(s).toContain("const resetCatalogFilters=()=>{setAssetQuery('');setAssetCategory('all');setAssetModelFilter('all');assetSearchRef.current?.focus();};");
   expect(s).toContain('aria-label="プリセット検索をクリア"');expect(s).toContain('aria-label="3Dモデル種別"');
   expect(s).toContain('onAddAssetPreset(preset.id, explicitCatalogSupport?.id)');
   expect(s).toContain('内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。');
   expect(s).not.toContain('filteredPresets.length>0&&(assetQuery');expect(s).not.toContain('>絞り込みを解除</button>');
  }
  const privateSource=readFileSync(new URL('./InspectorFloorPointPilot.tsx',import.meta.url),'utf8');
  expect(privateSource).toContain('totalCount={floorPointMode?Object.keys(FLOOR_POINT_PILOT_PRESETS).length:FIXTURE_ASSET_PRESETS.length}');
  expect(privateSource).toContain('floorPointPilot.onBegin(preset.id)');
 });
});
