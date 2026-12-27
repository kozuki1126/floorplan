import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createInitialDocument} from '../lib/storage';
import type {TenantContextV1,TenantEvidenceV1} from '../types';
import {tenantUtilityReferenceScopeKey,type TenantUtilityReferenceState} from '../lib/tenantUtilityReferenceAuthoringV1';
import {TenantUtilityReferenceAuthoring} from './TenantUtilityReferenceAuthoring';
import {TenantContextPanel} from './TenantContextReference';
function fixture(){
 const d=createInitialDocument(),level={id:'floor-a',name:'2F',height:2.8,elevation:4.2,locked:false};d.levels=[level];
 const e:TenantEvidenceV1={state:'reference',label:'合成資料',documentRef:'QA-H'};
 const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:e,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:i===2?'tenant':'unknown',evidence:e})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 const state:TenantUtilityReferenceState={source:d,activeLevelId:level.id,readOnly:false};return {d,state};
}
describe('compact utility reference authoring inside existing native equipment disclosure',()=>{
 it('closed disclosure and standalone hidden slot, no default ID or write',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'utility-new');
  const props={context:d.project.tenantContext!,levels:d.levels,activeLevelId:state.activeLevelId,selectedEdgeId:null,onToggle:()=>{},onSelectEdge:()=>{}};
  const slot=<TenantUtilityReferenceAuthoring state={state} onSave={save} idFactory={idFactory}/>;
  const closed=renderToStaticMarkup(<TenantContextPanel {...props} visible utilityReferenceAuthoring={slot}/>);
  expect(closed).toContain('data-role="tenant-utility-reference-disclosure"');expect(closed).toContain('設備引渡し参考（0）');expect(closed).not.toContain('data-role="tenant-utility-reference-authoring"');expect(closed).not.toContain('新規設備参照');
  const off=renderToStaticMarkup(<TenantContextPanel {...props} visible={false} utilityReferenceAuthoring={slot}/>);expect(off).not.toContain('tenant-utility-reference-disclosure');
  expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('opened child shows one new action, not an additional settings section, no implicit values',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'utility-new');
  const html=renderToStaticMarkup(<TenantUtilityReferenceAuthoring state={state} onSave={save} idFactory={idFactory}/>);
  expect(html).toContain('新規設備参照');expect(html).not.toContain('data-role="tenant-utility-reference-form"');expect(html).not.toContain('<details');expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('standalone/wrong/duplicate level no slot, viewer/locked/unverified disabled',()=>{
  const {d,state}=fixture(),save=vi.fn();
  expect(renderToStaticMarkup(<TenantUtilityReferenceAuthoring state={{...state,activeLevelId:'other'}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantUtilityReferenceAuthoring state={{...state,source:{...d,project:{...d.project,tenantContext:undefined}}}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantUtilityReferenceAuthoring state={{...state,source:{...d,levels:[...d.levels,...d.levels]}}}/>)).toBe('');
  for(const [x,label]of [[{...state,readOnly:true},'閲覧中は記録不可'],[{...state,source:{...d,levels:d.levels.map(l=>({...l,locked:true}))}},'階がロック中'],[{...state,source:{...d,project:{...d.project,tenantContext:{...d.project.tenantContext!,evidence:{state:'unknown' as const}}}}},'区画の出典を確認']]as const){
   const html=renderToStaticMarkup(<TenantUtilityReferenceAuthoring state={x} onSave={save}/>);expect(html).toContain('disabled=""');expect(html).toContain(label);expect(html).not.toContain('tenant-utility-reference-form');
  }
 });
 it('draft identity changes on mode/lock/level/datum/project/source geometry, close removes slot',()=>{
  const {d,state}=fixture(),k=tenantUtilityReferenceScopeKey(state);
  for(const changed of [{...state,readOnly:true},{...state,activeLevelId:'other'},{...state,source:{...d,project:{...d.project,notes:'new'}}},{...state,source:{...d,levels:d.levels.map(l=>({...l,elevation:4.3}))}},{...state,source:{...d,levels:d.levels.map(l=>({...l,locked:true}))}},{...state,source:{...d,fixtures:d.fixtures.map(f=>({...f,height:2.4001}))}}])expect(tenantUtilityReferenceScopeKey(changed)).not.toBe(k);
  const parent=readFileSync(new URL('./TenantContextReference.tsx',import.meta.url),'utf8');expect(parent).toContain('data-role="tenant-utility-reference-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}');expect(parent).toContain('{open&&authoring}');
 });
 it('explicit kind and independent known/unknown states, no exhaust/return option, literal zero preserved and controls scoped44px',()=>{
  const source=readFileSync(new URL('./TenantUtilityReferenceAuthoring.tsx',import.meta.url),'utf8');
  expect(source).toContain("kind:'',locationMode:'',xMm:'',yMm:'',flMm:'',capacityMode:'',capacityValue:'',capacityUnit:''");
  expect(source).toContain("k==='kind'?{locationMode:'',xMm:'',yMm:'',flMm:'',capacityMode:'',capacityValue:'',capacityUnit:''}");
  expect(source).toContain("k==='locationMode'?{xMm:'',yMm:'',flMm:''}");expect(source).toContain("k==='capacityMode'?{capacityValue:'',capacityUnit:''}");
  expect(source).toContain('設備参照階FL mm');expect(source).toContain('位置未確認（図示なし）');expect(source).toContain('容量未確認（0・無制限ではない）');expect(source).toContain('String(check.handoff.capacity.value)');
  expect(source).toContain("{power:'電気',water:'給水',drain:'排水',gas:'ガス',refrigerant:'冷媒',data:'通信'}");expect(source).not.toContain("exhaust:'排気'");expect(source).not.toContain('general-air-return');
  const css=readFileSync(new URL('./TenantUtilityReferenceAuthoring.css',import.meta.url),'utf8');expect(css).toContain('.tenant-utility-reference-authoring :is(input,select){min-height:44px;');expect(css).toContain('.tenant-utility-reference-extra>summary{min-height:44px;');expect(css).not.toMatch(/^button\.secondary/m);
 });
 it('success receipt tied to history and actual panel; all reset transitions except automatic tenant OFF',()=>{
  const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  expect(app).toContain("utilityReferencePanelAvailable=rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!tenantConceptActive");
  expect(app).toContain('stillPresent&&utilityReferencePanelAvailableRef.current');expect(app).toContain('!utilityReferencePanelAvailableRef.current||!live.tenantVisible');
  const reset=app.match(/useEffect\(\(\)=>\{setUtilityReferenceNotice\(null\);\},\[([^\]]+)\]\)/)?.[1];expect(reset).toContain('rightPanelOpen,focusMode,activeDrawer,tenantConceptActive');expect(reset).not.toContain('tenantVisible');
  expect(app).toContain('utilityReferencePanelAvailable && tenantContext && utilityReferenceNotice?.history===history');
  expect(app).toContain('context.utilityHandoffs.some(row=>JSON.stringify(row)===pending.handoffJson)');
 });
});
