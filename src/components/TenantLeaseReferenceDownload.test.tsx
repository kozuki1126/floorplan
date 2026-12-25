import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1} from '../types';
import type {TenantConstraintAuditScene} from '../lib/tenantConstraintAuditV1';
import {buildTenantLeaseReferenceSvg} from '../lib/tenantLeaseReferenceSvg';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {TenantLeaseReferenceDownload,downloadTenantLeaseReferenceSvg,prepareTenantLeaseReferenceDownload} from './TenantLeaseReferenceDownload';
import {TenantContextPanel} from './TenantContextReference';
const unknown={state:'unknown'}as const;
const level:Level={id:'ground',name:'施設内・参考階',height:3.2,elevation:1.2345,locked:false};
const vertices=[{id:'v-a',x:0,y:0},{id:'v-b',x:8,y:0},{id:'v-c',x:8,y:12},{id:'v-d',x:0,y:12}];
const context:TenantContextV1={id:'tenant-qa',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence:unknown,vertices,edges:vertices.map((v,i)=>({id:'e-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'unknown',evidence:unknown})),primaryFrontEdgeId:'e-2',commonAreas:[{id:'c-1',name:'共用参考',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:unknown}],fixedReferences:[],heightLimits:[],utilityHandoffs:[{id:'unknown-gas',name:'ガス未確認',kind:'gas',capacity:null,location:null,evidence:unknown}]};
const scene:TenantConstraintAuditScene={context,levels:[level],activeLevelId:level.id,fixtures:[]};
const ui=(s:TenantConstraintAuditScene)=>renderToStaticMarkup(<TenantLeaseReferenceDownload scene={s}/>);
describe('separate tenant lease cooperation reference SVG action',()=>{
 it('readable ready and explicit scope/unknown, no auto-download, only when context panel opens',()=>{
  const before=JSON.stringify(scene),html=ui(scene);for(const word of ['data-output-state="ready"','data-audit-state="reference-only"','貸区画・共用部協議図（A3）','施工申請不可','協議図 A3参考SVGを保存','通常平面図・正面展開・数量/費用書類とは別','図上の区画 96','共用 32','設備引込位置未確認 1件','aria-describedby='])expect(html).toContain(word);expect(html).not.toContain('disabled=""');expect(JSON.stringify(scene)).toBe(before);
  const props={context,levels:scene.levels,activeLevelId:scene.activeLevelId,selectedEdgeId:null,onToggle:()=>{},onSelectEdge:()=>{},referenceScene:{fixtures:scene.fixtures}};
  const visible=renderToStaticMarkup(<TenantContextPanel {...props} visible/>);expect(visible).toContain('data-role="tenant-lease-reference-download"');expect(visible.indexOf('data-role="tenant-lease-reference-download"')).toBeLessThan(visible.indexOf('賃貸境界の元座標'));
  expect(renderToStaticMarkup(<TenantContextPanel {...props} visible={false}/>)).not.toContain('data-role="tenant-lease-reference-download"');
 });
 it('one explicit click uses exact pure SVG bytes, distinct filename, no mutation',async()=>{
  const before=JSON.stringify(scene),save=vi.fn<(blob:Blob,name:string)=>void>(),r=downloadTenantLeaseReferenceSvg(scene,save),canonical=buildTenantLeaseReferenceSvg(scene);expect(r.ok&&canonical.ok).toBe(true);if(!r.ok||!canonical.ok)throw Error('not-ready');expect(save).toHaveBeenCalledTimes(1);const [blob,name]=save.mock.calls[0]!;expect(blob.type).toBe('image/svg+xml;charset=utf-8');expect(name).toBe('tenant-lease_tenant-qa_ground_A3_1-100_参考・施工申請不可.svg');expect(await blob.text()).toBe(canonical.svg);expect(r.svg).toBe(canonical.svg);expect(JSON.stringify(scene)).toBe(before);
 });
 it('HOLD prevents all downloads with live source mismatch, invalid level/context, oversized text and unfit plot',()=>{
  const stale=prepareTenantLeaseReferenceDownload(scene);expect(stale.ok).toBe(true);const save=vi.fn();const cases:Partial<TenantConstraintAuditScene>[]=[{context:undefined},{activeLevelId:'other'},{levels:[level,level]},{context:{...context,vertices:[vertices[0],vertices[2],vertices[1],vertices[3]]}},{context:{...context,facilityName:'長'.repeat(180)}},{context:{...context,commonAreas:[{...context.commonAreas[0],polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:500},{x:0,y:500}]}]}}];
  for(const delta of cases){const live={...scene,...delta};expect(downloadTenantLeaseReferenceSvg(live,save).ok).toBe(false);expect(ui(live)).toContain('data-output-state="hold"');expect(ui(live)).toContain('disabled=""');expect(ui(live)).toContain('出力なし');}expect(save).not.toHaveBeenCalled();
 });
 it('audit complexity HOLD is visible and never promoted to no-conflict; reference-only geometry retains exact HOLD metadata',async()=>{
  const f=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,0,0,level.id);const s={...scene,fixtures:Array.from({length:4097},()=>f)};const save=vi.fn<(blob:Blob,name:string)=>void>(),r=downloadTenantLeaseReferenceSvg(s,save);expect(r).toMatchObject({ok:true,auditState:'hold'});const html=ui(s);expect(html).toContain('data-audit-state="hold"');expect(html).toContain('什器参考レビュー計算保留（未検査）');expect(html).toContain('図上干渉なしとはみなしません');expect(await save.mock.calls[0]![0].text()).toContain('什器参考レビュー計算保留');
 });
});

describe('action-first reference SVG card hierarchy',()=>{
 it('keeps scope and omitted utility warnings before the save action, with diagram area and reference-only explanation retained below',()=>{
  const html=ui(scene),cta=html.indexOf('協議図 A3参考SVGを保存');
  expect(cta).toBeGreaterThan(0);
  for(const word of ['参考・施工申請不可','貸主承認・法令・契約面積・有効通路幅は未確認','通常平面図・正面展開・数量/費用書類とは別','実際のサイズで印刷','設備引込位置未確認 1件：図示せず一覧に記載。']){expect(html.indexOf(word)).toBeGreaterThan(0);expect(html.indexOf(word)).toBeLessThan(cta);}
  for(const word of ['図上の区画 96','共用 32','契約・内法・売場面積とは別です。','什器は図示せず参考レビュー件数のみ記載します。'])expect(html.indexOf(word)).toBeGreaterThan(cta);
 });
 it('keeps audit HOLD and output HOLD reason before the actions, without changing admission',()=>{
  const f=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,0,0,level.id);
  const audit=ui({...scene,fixtures:Array.from({length:4097},()=>f)});
  expect(audit.indexOf('什器参考レビュー計算保留（未検査）')).toBeGreaterThan(0);
  expect(audit.indexOf('図上干渉なしとはみなしません')).toBeLessThan(audit.indexOf('協議図 A3参考SVGを保存'));
  expect(audit).toContain('data-output-state="ready"');
  const hold=ui({...scene,activeLevelId:'other'});
  expect(hold).toContain('data-output-state="hold"');expect(hold).toContain('disabled=""');
  expect(hold.indexOf('出力なし')).toBeGreaterThan(0);expect(hold.indexOf('出力なし')).toBeLessThan(hold.indexOf('協議図 A3参考SVGを保存'));
 });
});
