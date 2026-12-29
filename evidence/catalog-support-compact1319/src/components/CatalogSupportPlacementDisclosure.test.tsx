import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {CatalogSupportPlacementDisclosure,CATALOG_SUPPORT_WARNING,CATALOG_SUPPORT_COMPACT_WARNING} from './CatalogSupportPlacementDisclosure';
const options=[{id:'support-a',label:'作業台の天板（X3000 / Y4000mm / port-a）'},{id:'support-b',label:'作業台の天板（X3000 / Y4000mm / port-b）'}];
const base={options,explicitId:'',automaticName:'支持台未選択',automaticSummary:'支持台未選択',readOnly:false};
const render=(changes:Partial<typeof base>={})=>{
 const change=vi.fn(),ui=renderToStaticMarkup(<CatalogSupportPlacementDisclosure {...base} {...changes} onChange={change}/>);
 expect(change).not.toHaveBeenCalled();return ui;
};
const summary=(s:string)=>s.match(/<summary[^>]*>[\s\S]*?<\/summary>/)?.[0]??'';
const select=(s:string)=>s.match(/<select[^>]*aria-label="卓上設置先"[^>]*>[\s\S]*?<\/select>/)?.[0]??'';
const visible=(s:string)=>s.replace(/<[^>]+>/g,'');
describe('compact catalog tabletop placement context',()=>{
 it('default closed keeps support identity and essential warning visible, original full help accessible and no clipping',()=>{
  const ui=render(),head=summary(ui),rawSelect=select(ui);
  expect(ui).toMatch(/^<details class="panel-disclosure" data-role="catalog-support-placement-disclosure">/);
  expect(head).toContain('style="min-height:44px"');expect(head).toContain('自動（支持台未選択）');expect(visible(head)).toContain(CATALOG_SUPPORT_COMPACT_WARNING);
  expect(head).toContain(CATALOG_SUPPORT_WARNING);expect(head).toContain('white-space:normal;overflow:visible;text-overflow:clip');
  expect(ui).toContain('<div class="panel-disclosure-content">');
  expect(rawSelect).toContain('style="min-height:44px;min-width:0"');expect(rawSelect).toContain('aria-describedby="asset-catalog-support-scope"');
  expect(rawSelect).toContain('<option value="" selected="">自動（支持台未選択）</option>');
  expect(rawSelect).toContain('value="support-a"');expect(rawSelect).toContain('value="support-b"');
  expect(ui).toContain('id="asset-catalog-support-scope">'+CATALOG_SUPPORT_WARNING);
  // Compare closed default visible text with documented prior always-visible heading, selected option and help.
  const oldVisible='卓上設置先'+'自動（支持台未選択）'+CATALOG_SUPPORT_WARNING;
  expect([...visible(head)].length).toBeLessThan([...oldVisible].length);
 });
 it('retains exact selected support disambiguation, auto/explicit identity and original disabled option behavior',()=>{
  const auto=render({automaticName:'作業台',automaticSummary:options[1]!.label});
  expect(visible(summary(auto))).toContain('自動（'+options[1]!.label+'）');
  expect(select(auto)).toContain('<option value="" selected="">自動（作業台）</option>');
  const explicit=render({explicitId:'support-b',readOnly:true,automaticName:'作業台',automaticSummary:options[0]!.label});
  expect(visible(summary(explicit))).toContain('指定（'+options[1]!.label+'）');
  expect(summary(explicit)).not.toContain('disabled');expect(select(explicit)).toContain('disabled=""');
  expect(select(explicit)).toContain('<option value="support-b" selected="">'+options[1]!.label+'</option>');
  expect(select(explicit)).toContain('<option value="support-a">'+options[0]!.label+'</option>');
  const invalid=render({explicitId:'missing'});expect(visible(summary(invalid))).toContain('指定（支持台未確認）');
 });
 it('both catalog inspectors keep one shared presentation, exact selected-ID wiring and unchanged existing add callback shape',()=>{
  for(const name of ['Inspector.tsx','InspectorFloorPointPilot.tsx']){
   const raw=readFileSync(new URL('./'+name,import.meta.url),'utf8');
   expect(raw.match(/<CatalogSupportPlacementDisclosure\b/g)).toHaveLength(1);
   const block=raw.match(/<CatalogSupportPlacementDisclosure[\s\S]*?\/>/)?.[0]??'';
   expect(block).toContain('options={catalogSupports.map(support=>({id:support.id,label:supportOptionLabel(support,catalogSupports)}))}');
   expect(block).toContain("explicitId={explicitCatalogSupport?.id??''}");
   expect(block).toContain("automaticName={selectedCatalogSupport?.name??'支持台未選択'}");
   expect(block).toContain("automaticSummary={selectedCatalogSupport?supportOptionLabel(selectedCatalogSupport,catalogSupports):'支持台未選択'}");
   expect(block).toContain('readOnly={readOnly}');expect(block).toContain('onChange={setCatalogSupportId}');
   expect(raw).toContain('onAddAssetPreset(preset.id, explicitCatalogSupport?.id)');
   expect(raw).not.toContain('id="asset-catalog-support-scope"');
  }
 });
});
