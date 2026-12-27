import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createInitialDocument} from '../lib/storage';
import type {TenantContextV1,TenantEvidenceV1} from '../types';
import {tenantHeightLimitScopeKey,type TenantHeightLimitState} from '../lib/tenantHeightLimitAuthoringV1';
import {TenantHeightLimitAuthoring} from './TenantHeightLimitAuthoring';
function fixture(){
 const d=createInitialDocument(),level={id:'floor-a',name:'2F',height:2.8,elevation:4.2,locked:false};d.levels=[level];
 const e:TenantEvidenceV1={state:'reference',label:'合成資料',documentRef:'QA-H'};
 const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:e,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:i===2?'tenant':'unknown',evidence:e})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 const state:TenantHeightLimitState={source:d,activeLevelId:level.id,readOnly:false};return {d,state};
}
describe('compact partial-height source authoring disclosure',()=>{
 it('one closed current tenant action, no default draft/ID or callback',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'height-new');
  const html=renderToStaticMarkup(<TenantHeightLimitAuthoring state={state} onSave={save} idFactory={idFactory}/>);
  expect(html).toContain('data-role="tenant-height-limit-disclosure"');expect(html).toContain('部分高さ条件を記録');
  expect(html).not.toContain('data-role="tenant-height-limit-form"');expect(html).not.toContain('参考として記録');expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('no standalone, other level, malformed or duplicate level placeholder',()=>{
  const {d,state}=fixture();
  expect(renderToStaticMarkup(<TenantHeightLimitAuthoring state={{...state,activeLevelId:'other'}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantHeightLimitAuthoring state={{...state,source:{...d,project:{...d.project,tenantContext:undefined}}}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantHeightLimitAuthoring state={{...state,source:{...d,levels:[...d.levels,...d.levels]}}}/>)).toBe('');
 });
 it('old draft scope changes on active floor, mode, datum, fixture envelope or source metadata',()=>{
  const {d,state}=fixture(),k=tenantHeightLimitScopeKey(state);
  for(const changed of [{...state,readOnly:true},{...state,activeLevelId:'other'},{...state,source:{...d,project:{...d.project,notes:'new'}}},{...state,source:{...d,levels:d.levels.map(l=>({...l,elevation:4.3}))}},{...state,source:{...d,fixtures:d.fixtures.map(f=>({...f,height:2.4001}))}}])expect(tenantHeightLimitScopeKey(changed)).not.toBe(k);
 });
 it('source contract uses explicit local FL state, unknown blank, no generated ceiling, and scoped 44px controls',()=>{
  const source=readFileSync(new URL('./TenantHeightLimitAuthoring.tsx',import.meta.url),'utf8');
  expect(source).toContain('limitMode:\'\',maxFlMm:\'\'');expect(source).toContain('<option value="">明示選択</option>');expect(source).toContain('<option value="unknown">未確認</option>');
  expect(source).toContain("k==='limitMode'?{maxFlMm:''}");expect(source).toContain('高さ上限階FL mm');expect(source).toContain('上限未確認（無制限ではない）');expect(source).toContain('責任区分・施工 未確認／天井・梁は生成しません');
  const css=readFileSync(new URL('./TenantHeightLimitAuthoring.css',import.meta.url),'utf8');
  expect(css).toContain('.panel-disclosure.tenant-height-limit-disclosure>summary,.tenant-height-limit-extra>summary{min-height:44px;');
  expect(css).toContain('.tenant-height-limit-content :is(input,select){min-height:44px;');expect(css).toContain('.tenant-height-limit-content button.tenant-height-limit-action{min-height:44px;');expect(css).not.toMatch(/^button\.secondary/m);
 });
});
