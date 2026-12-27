import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createInitialDocument} from '../lib/storage';
import type {TenantContextV1,TenantEvidenceV1} from '../types';
import {tenantFixedReferenceScopeKey,type TenantFixedReferenceState} from '../lib/tenantFixedReferenceAuthoringV1';
import {TenantFixedReferenceAuthoring} from './TenantFixedReferenceAuthoring';
import {TenantContextPanel} from './TenantContextReference';
function fixture(){
 const d=createInitialDocument(),level={id:'floor-a',name:'2F',height:2.8,elevation:4.2,locked:false};d.levels=[level];
 const e:TenantEvidenceV1={state:'reference',label:'合成資料',documentRef:'QA-H'};
 const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:e,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:i===2?'tenant':'unknown',evidence:e})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 d.project={...d.project,id:'project-a',tenantContext:context,tenantFrontageLayouts:[]};
 const state:TenantFixedReferenceState={source:d,activeLevelId:level.id,readOnly:false};return {d,state};
}
describe('compact fixed-reference authoring within existing native disclosure',()=>{
 it('closed native disclosure never mounts action/form or allocates a draft, existing metadata intact',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'fixed-new');
  const props={context:d.project.tenantContext!,levels:d.levels,activeLevelId:state.activeLevelId,selectedEdgeId:null,onToggle:()=>{},onSelectEdge:()=>{}};
  const slot=<TenantFixedReferenceAuthoring state={state} onSave={save} idFactory={idFactory}/>;
  const closed=renderToStaticMarkup(<TenantContextPanel {...props} visible fixedReferenceAuthoring={slot}/>);
  expect(closed).toContain('data-role="tenant-fixed-reference-disclosure"');expect(closed).toContain('貸主固定参照（0）');expect(closed).not.toContain('data-role="tenant-fixed-authoring"');expect(closed).not.toContain('新規固定参照');
  const off=renderToStaticMarkup(<TenantContextPanel {...props} visible={false} fixedReferenceAuthoring={slot}/>);
  expect(off).not.toContain('tenant-fixed-reference-disclosure');
  expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('opened child action has no implicit draft/owner or callback; no duplicate disclosure',()=>{
  const {d,state}=fixture(),before=JSON.stringify(d),save=vi.fn(),idFactory=vi.fn(()=> 'fixed-new');
  const html=renderToStaticMarkup(<TenantFixedReferenceAuthoring state={state} onSave={save} idFactory={idFactory}/>);
  expect(html).toContain('新規固定参照');expect(html).not.toContain('data-role="tenant-fixed-form"');expect(html).not.toContain('<details');expect(idFactory).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
 });
 it('standalone/wrong/duplicate level absent, locked/view-only/unverified disabled',()=>{
  const {d,state}=fixture(),save=vi.fn();
  expect(renderToStaticMarkup(<TenantFixedReferenceAuthoring state={{...state,activeLevelId:'other'}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantFixedReferenceAuthoring state={{...state,source:{...d,project:{...d.project,tenantContext:undefined}}}}/>)).toBe('');
  expect(renderToStaticMarkup(<TenantFixedReferenceAuthoring state={{...state,source:{...d,levels:[...d.levels,...d.levels]}}}/>)).toBe('');
  for(const [x,label]of [[{...state,readOnly:true},'閲覧中は記録不可'],[{...state,source:{...d,levels:d.levels.map(l=>({...l,locked:true}))}},'階がロック中'],[{...state,source:{...d,project:{...d.project,tenantContext:{...d.project.tenantContext!,evidence:{state:'unknown' as const}}}}},'区画の出典を確認']]as const){
   const html=renderToStaticMarkup(<TenantFixedReferenceAuthoring state={x} onSave={save}/>);expect(html).toContain('disabled=""');expect(html).toContain(label);expect(html).not.toContain('tenant-fixed-form');
  }
 });
 it('source identity scope changes on mode, lock, floor, datum, fixture and project metadata',()=>{
  const {d,state}=fixture(),k=tenantFixedReferenceScopeKey(state);
  for(const changed of [{...state,readOnly:true},{...state,activeLevelId:'other'},{...state,source:{...d,project:{...d.project,notes:'new'}}},{...state,source:{...d,levels:d.levels.map(l=>({...l,elevation:4.3}))}},{...state,source:{...d,levels:d.levels.map(l=>({...l,locked:true}))}},{...state,source:{...d,fixtures:d.fixtures.map(f=>({...f,height:2.4001}))}}])expect(tenantFixedReferenceScopeKey(changed)).not.toBe(k);
 });
 it('scope-safe success receipt is invalidated on panel/focus/inert transitions, not the automatic tenant reference OFF',()=>{
  const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  expect(app).toContain("fixedReferencePanelAvailable=rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!tenantConceptActive");
  expect(app).toContain('stillPresent&&fixedReferencePanelAvailableRef.current');
  expect(app).toContain('!fixedReferencePanelAvailableRef.current||!live.tenantVisible');
  const reset=app.match(/useEffect\(\(\)=>\{setFixedReferenceNotice\(null\);\},\[([^\]]+)\]\)/)?.[1];
  expect(reset).toContain('rightPanelOpen,focusMode,activeDrawer,tenantConceptActive');expect(reset).not.toContain('tenantVisible');
  expect(app).toContain('fixedReferencePanelAvailable && tenantContext && fixedReferenceNotice?.history===history');
 });
 it('explicit owner, two local FL fields or both blank, scoped 44px controls; no stale open on disclosure close',()=>{
  const source=readFileSync(new URL('./TenantFixedReferenceAuthoring.tsx',import.meta.url),'utf8');
  expect(source).toContain("kind:'',owner:''");expect(source).toContain("extentMode:'',bottomFlMm:'',topFlMm:''");expect(source).toContain("k==='extentMode'?{bottomFlMm:'',topFlMm:''}");
  expect(source).toContain('固定参照下端階FL mm');expect(source).toContain('固定参照上端階FL mm');expect(source).toContain('貸主（資料確認）');expect(source).toContain('実障害物・施工承認ではありません');
  const parent=readFileSync(new URL('./TenantContextReference.tsx',import.meta.url),'utf8');expect(parent).toContain('onToggle={e=>setOpen(e.currentTarget.open)}');expect(parent).toContain('{open&&authoring}');
  const css=readFileSync(new URL('./TenantFixedReferenceAuthoring.css',import.meta.url),'utf8');expect(css).toContain('.tenant-fixed-authoring :is(input,select){min-height:44px;');expect(css).toContain('.tenant-fixed-extra>summary{min-height:44px;');expect(css).not.toMatch(/^button\.secondary/m);
 });
});
