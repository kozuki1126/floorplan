import {describe,it,expect} from 'vitest';
import {historyReducer,historyStateFromDocument} from '../App';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {makeDocument,parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {beginTenantFrontageAuthoring,prepareTenantFrontageAuthoringSave,parseAuthoringMm,type FrontageAuthoringState} from './tenantFrontageAuthoring';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
const unknown={state:'unknown'} as const;
const level:Level={id:'floor2',name:'2F',height:3.2,elevation:4.25,locked:false};
const context=():TenantContextV1=>{
 const vertices=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}].map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'参考',unitName:'区画',evidence:unknown,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===1||i===2?'mall-front':'unknown',owner:'tenant',evidence:unknown})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const state=(patch:Partial<FrontageAuthoringState>={}):FrontageAuthoringState=>({projectId:'project',context:context(),levels:[level],activeLevelId:level.id,selectedEdgeId:'e2',layouts:undefined,readOnly:false,...patch});
const session=(s:FrontageAuthoringState,id='layout-new')=>{const r=beginTenantFrontageAuthoring(s,id);if(!r.ok)throw Error(r.issue);return r.session;};
const rect=(startStationMm:number,endStationMm:number,bottomFlMm=0,topFlMm=2300)=>({startStationMm,endStationMm,bottomFlMm,topFlMm});
const populated=(s:ReturnType<typeof session>):TenantFrontageLayoutV1=>({...s.layout,heightMm:3000,elements:[
 {id:'glass',kind:'panel',panelKind:'glass',rect:rect(0,1000.1,0,3000),evidence:unknown},
 {id:'entry',kind:'entrance',rect:rect(1000.1,3000.2),evidence:unknown},
 {id:'sign',kind:'sign',rect:rect(1000.1,3000.2,2500.5,2900.5),evidence:unknown},
 {id:'shutter',kind:'security-shutter',pose:'closed-reference',entranceId:'entry',rect:rect(1000.1,3000.2),evidence:unknown}
]});
describe('M2.3 explicit frontage draft authoring',()=>{
 it('creates only one explicit selected edge and source-unknown concept; cancel is no mutation; integer-mm FL plus 0.1mm stations',()=>{
  const s=state(),before=JSON.stringify(s),ss=session(s);
  expect(ss.layout).toMatchObject({edgeId:'e2',levelId:'floor2',heightMm:null,evidence:unknown,elements:[]});
  expect(ss.frame.levelElevationM).toBe(4.25);
  expect(JSON.stringify(s)).toBe(before);
  const draft=populated(ss),r=prepareTenantFrontageAuthoringSave(s,ss,draft);
  expect(r).toEqual({ok:true,layouts:[draft]});expect(JSON.stringify(s)).toBe(before);
 });
 it('preserves other conceptual and HOLD layouts byte-exact; edits only existing element identity; unchanged no-op',()=>{
  const base=state(),other=session({...base,selectedEdgeId:'e1'},'other').layout;
  const hold={...other,tenantId:'foreign'};
  const s=state({layouts:[hold]});const ss=session(s);
  const r=prepareTenantFrontageAuthoringSave(s,ss,populated(ss));if(!r.ok)throw Error(r.issue);
  expect(r.layouts[0]).toEqual(hold);
  expect(inspectTenantFrontageLayoutsV1(r.layouts,s.context,s.levels)).toMatchObject({ok:true,rows:[{state:'hold'},{state:'concept-valid'}]});
  const editedState=state({layouts:r.layouts}),edit=session(editedState,'ignored');
  expect(edit.isNew).toBe(false);
  expect(beginTenantFrontageAuthoring({...editedState,selectedEdgeId:'e1'},'unused')).toMatchObject({ok:false,issue:'stored-hold'});
  expect(prepareTenantFrontageAuthoringSave(editedState,edit,edit.layout)).toMatchObject({ok:false,issue:'unchanged'});
  const changed={...edit.layout,elements:edit.layout.elements.filter(e=>e.kind!=='sign')};
  expect(prepareTenantFrontageAuthoringSave(editedState,edit,changed)).toEqual({ok:true,layouts:[hold,changed]});
 });
 it('never falls back from null/invalid/foreign/owner unknown or locked/read-only',()=>{
  for(const p of [{selectedEdgeId:null},{selectedEdgeId:'e0'},{selectedEdgeId:'deleted'},{activeLevelId:'else'},{readOnly:true},{levels:[{...level,locked:true}]}]){
   expect(beginTenantFrontageAuthoring(state(p),'new').ok).toBe(false);
  }
  for(const owner of ['unknown','landlord'] as const){
   const c=context();c.edges[2].owner=owner;
   expect(beginTenantFrontageAuthoring(state({context:c}),'new')).toMatchObject({ok:false,issue:'frame-hold'});
  }
 });
 it('stale project, selected edge, changed context/level/collection never commit; draft identity cannot be rebound',()=>{
  const s=state(),ss=session(s),draft=populated(ss);
  const c=context();c.edges[2].owner='shared';
  for(const patch of [{projectId:'other'},{selectedEdgeId:'e1'},{context:c},{levels:[{...level,height:3.1}]},{layouts:[]}]){
   expect(prepareTenantFrontageAuthoringSave({...s,...patch},ss,draft)).toMatchObject({ok:false,issue:'stale'});
  }
  expect(prepareTenantFrontageAuthoringSave(s,ss,{...draft,edgeId:'e1'})).toMatchObject({ok:false,issue:'identity-changed'});
 });
 it('rejects unbounded or over-height, overlap, dependent shutter orphan/mismatch, contradictory source identities',()=>{
  const s=state(),ss=session(s),draft=populated(ss);
  const variants:TenantFrontageLayoutV1[]=[{...draft,heightMm:3300},{...draft,elements:draft.elements.filter(e=>e.kind!=='entrance')},
   {...draft,elements:draft.elements.map(e=>e.kind==='entrance'?{...e,rect:rect(1000.1,3000.3)}:e)},
   {...draft,elements:[...draft.elements,{id:'duplicate',kind:'panel',panelKind:'glass',rect:rect(0,500),evidence:unknown}]},
   {...draft,elements:[...draft.elements,{id:'v2',kind:'unknown',rect:null,evidence:unknown}]},
   {...draft,elements:[...draft.elements,{id:'outside',kind:'unknown',rect:rect(8000,8000.1),evidence:unknown}]}];
  for(const v of variants)expect(prepareTenantFrontageAuthoringSave(s,ss,v)).toMatchObject({ok:false,issue:'invalid-draft'});
 });
 it('two key-less authored saves are independently undoable/redoable; normal fixture and footprint remain byte exact; invalid draft makes no commit',()=>{
  const hr=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,3,2);
  const c=context();
  const project={...createDefaultProject('retail'),ceilingHeight:3.2,tenantContext:c};
  const baseDoc=makeDocument(project,[],[{...hr,levelId:level.id,phase:'new'}],[],{levels:[level]});
  const initial=historyStateFromDocument(baseDoc);
  const history={past:[],future:[],present:initial,lastKey:null,lastTime:0};
  const read=(p:typeof initial):FrontageAuthoringState=>({projectId:p.project.id,context:p.project.tenantContext,levels:p.levels,activeLevelId:level.id,selectedEdgeId:'e2',layouts:p.project.tenantFrontageLayouts,readOnly:false});
  const ss=session(read(initial));const draft=populated(ss);
  const invalid=prepareTenantFrontageAuthoringSave(read(initial),ss,{...draft,heightMm:200});
  expect(invalid.ok).toBe(false);
  const unchanged=invalid.ok?historyReducer(history,{type:'commit',next:{...initial,project:{...initial.project,tenantFrontageLayouts:invalid.layouts}}}):history;
  expect(unchanged).toBe(history);
  const first=prepareTenantFrontageAuthoringSave(read(initial),ss,draft);if(!first.ok)throw Error(first.issue);
  const h1=historyReducer(history,{type:'commit',next:{...initial,project:{...initial.project,tenantFrontageLayouts:first.layouts}}});
  expect(h1.past).toHaveLength(1);
  const edit=session(read(h1.present)),changed={...edit.layout,elements:edit.layout.elements.filter(e=>e.kind!=='sign')};
  const second=prepareTenantFrontageAuthoringSave(read(h1.present),edit,changed);if(!second.ok)throw Error(second.issue);
  const h2=historyReducer(h1,{type:'commit',next:{...h1.present,project:{...h1.present.project,tenantFrontageLayouts:second.layouts}}});
  expect(h2.past).toHaveLength(2);
  const u1=historyReducer(h2,{type:'undo'}),u2=historyReducer(u1,{type:'undo'});
  expect(u1.present).toEqual(h1.present);expect(u2.present).toEqual(initial);
  const r1=historyReducer(u2,{type:'redo'}),r2=historyReducer(r1,{type:'redo'});
  expect(r2.present).toEqual(h2.present);
  expect(h2.present.fixtures).toEqual(initial.fixtures);expect(h2.present.project.footprint).toEqual(initial.project.footprint);expect(h2.present.project.facade).toEqual(initial.project.facade);
  const saved=makeDocument(h2.present.project,h2.present.zones,h2.present.fixtures,h2.present.obstacles,{levels:h2.present.levels});
  const roundtrip=parseDocument(JSON.stringify(saved))!;
  expect(roundtrip.project.tenantFrontageLayouts).toEqual(second.layouts);expect(planningGeometryKey(roundtrip)).toBe(planningGeometryKey(baseDoc));
 });
 it('numeric inputs preserve exact oblique endpoints; reject blank, exponent, negative and sub-grid',()=>{
  for(const raw of ['', ' ', '1e3','-0.1','1.05','Infinity','NaN','0.001'])expect(parseAuthoringMm(raw)).toBeNull();
  expect(parseAuthoringMm('0')).toBe(0);expect(parseAuthoringMm('1000.1')).toBe(1000.1);
  const e=Math.hypot(8,1)*1000;
  expect(parseAuthoringMm(String(e),e)).toBe(e);expect(parseAuthoringMm(String(e))).toBeNull();
 });
});
