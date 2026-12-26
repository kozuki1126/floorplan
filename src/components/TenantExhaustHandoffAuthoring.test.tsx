import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createInitialDocument} from '../lib/storage';
import type {TenantContextV1,TenantEvidenceV1} from '../types';
import {tenantExhaustHandoffScopeKey,type TenantExhaustHandoffState} from '../lib/tenantExhaustHandoffAuthoringV1';
import {TenantExhaustHandoffAuthoring} from './TenantExhaustHandoffAuthoring';
function fixture(){
 const d=createInitialDocument(),level={id:'floor-a',name:'参考階',height:2.8,elevation:1.2345,locked:false};d.levels=[level];
 const e:TenantEvidenceV1={state:'reference',label:'合成資料',documentRef:'QA-E'};
 const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:e,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:i===2?'tenant':'unknown',evidence:e})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 const state:TenantExhaustHandoffState={source:d,activeLevelId:level.id,readOnly:false};return {d,state};
}
describe('compact exhaust handoff source authoring disclosure (no app writes in component)',()=>{
 it('one collapsed current tenant action, no default input, ID generation or callback',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'new-exhaust');
  const html=renderToStaticMarkup(<TenantExhaustHandoffAuthoring state={state} onSave={save} idFactory={idFactory}/>);
  expect(html).toContain('data-role="tenant-exhaust-handoff-disclosure"');expect(html).toContain('排気引渡し点を記録');
  expect(html).not.toContain('data-role="tenant-exhaust-handoff-form"');expect(html).not.toContain('参考として記録');expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('no standalone, different level or invalid source context disclosure',()=>{
  const {d,state}=fixture();expect(renderToStaticMarkup(<TenantExhaustHandoffAuthoring state={{...state,activeLevelId:'other'}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantExhaustHandoffAuthoring state={{...state,source:{...d,project:{...d.project,tenantContext:undefined}}}}/>)).toBe('');
 });
 it('scope key changes on active floor, mode, source geometry or source metadata fields',()=>{
  const {d,state}=fixture(),k=tenantExhaustHandoffScopeKey(state);
  for(const changed of [{...state,readOnly:true},{...state,activeLevelId:'other'},{...state,source:{...d,project:{...d.project,tenantContext:{...d.project.tenantContext!,unitName:'new'}}}},{...state,source:{...d,levels:d.levels.map(l=>({...l,locked:true}))}}])expect(tenantExhaustHandoffScopeKey(changed)).not.toBe(k);
 });
 it('2F source datum change invalidates draft scope; collapsed SSR still makes no implicit input or callback; local FL label is explicit',()=>{
  const {d,state}=fixture(),twoF={...state,source:{...d,levels:d.levels.map(l=>({...l,name:'2F',elevation:4.2}))}},moved={...twoF,source:{...twoF.source,levels:twoF.source.levels.map(l=>({...l,elevation:4.3}))}};
  expect(tenantExhaustHandoffScopeKey(moved)).not.toBe(tenantExhaustHandoffScopeKey(twoF));
  const save=vi.fn(),html=renderToStaticMarkup(<TenantExhaustHandoffAuthoring state={twoF} onSave={save}/>);
  expect(html).not.toContain('data-role="tenant-exhaust-handoff-form"');expect(save).not.toHaveBeenCalled();
  // The closed SSR intentionally never mounts a form. Check exact local label and the dynamic preview source contract here; actual roles/text/44px are browser gates.
  const source=readFileSync(new URL('./TenantExhaustHandoffAuthoring.tsx',import.meta.url),'utf8');
  expect(source).toContain("['X (mm)','Y (mm)','階FL (mm)']");expect(source).toContain('排気引渡し階FL mm');
  expect(source).toContain("{level?.name??'現在階'}基準 階FL {draft.flMm} mm");expect(source).toContain('階FL0＝建物基準 {check.levelDatumMm} mm');
 });
 it('new controls override shared secondary 34px only inside dedicated scope; no global button override',()=>{
  const css=readFileSync(new URL('./TenantExhaustHandoffAuthoring.css',import.meta.url),'utf8');
  expect(css).toContain('.tenant-exhaust-handoff-content button.tenant-exhaust-handoff-action{min-height:44px;');
  expect(css).toContain('.panel-disclosure.tenant-exhaust-handoff-disclosure>summary,.tenant-exhaust-handoff-extra>summary{min-height:44px;');
  expect(css).toContain('.tenant-exhaust-handoff-content input{min-height:44px;');expect(css).not.toMatch(/^button\.secondary/m);
 });
});
