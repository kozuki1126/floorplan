import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave,type TenantContextAuthoringState} from '../lib/tenantContextAuthoringV1';
import {TenantContextAuthoring,makeTenantContextUiDraft,parseTenantContextUiDraft,activeTenantEdgeDrafts,reconcileTenantVertexDrafts} from './TenantContextAuthoring';

const source={state:'reference',label:'資料例',documentRef:'A-1',recordedOn:'2026-12-25'} as const;
const unknown={state:'unknown'} as const;
const level:Level={id:'level2',name:'2F',height:3.2,elevation:4.25,locked:false};
const context=():TenantContextV1=>{const vertices=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}].map((v,i)=>({...v,id:'v'+i}));return {
 schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===0?'mall-front':'unknown',owner:i===0?'tenant':'unknown',evidence:source})),primaryFrontEdgeId:'e0',
 commonAreas:[{id:'common',name:'通路',polygon:[{x:0,y:-4},{x:8,y:-4},{x:8,y:0},{x:0,y:0}],evidence:unknown}],
 fixedReferences:[{id:'column',name:'貸主柱',kind:'column',owner:'landlord',polygon:[{x:1,y:1},{x:2,y:1},{x:2,y:2},{x:1,y:2}],bottomFlM:0,topFlM:3,evidence:source}],
 heightLimits:[],utilityHandoffs:[]
};};
const state=(p:Partial<TenantContextAuthoringState>={}):TenantContextAuthoringState=>({projectId:'project',context:context(),levels:[level],activeLevelId:level.id,layouts:undefined,readOnly:false,...p});
const start=(s:TenantContextAuthoringState)=>{const r=beginTenantContextAuthoring(s,{kind:s.context?'edit':'create',contextId:'tenant'});if(!r.ok)throw Error(r.issue);return r.session;};
const idMaker=()=>{let n=0;return ()=> 'new-edge-'+(++n);};
const emptyEvidence={state:'unknown',label:'',documentRef:'',recordedOn:''} as const;
describe('P1a tenant context authoring dialog draft contract',()=>{
 it('standalone entry is explicit and no dialog/control appears before selection; locked/viewing disabled',()=>{
  const save=async()=>({ok:true as const});
  const html=renderToStaticMarkup(<TenantContextAuthoring state={state({context:undefined})} onSave={save}/>);
  expect(html).toContain('施設内区画を追加');expect(html).toContain('独立店舗の設計は維持');expect(html).not.toContain('<dialog');
  const edit=renderToStaticMarkup(<TenantContextAuthoring state={state()} onSave={save}/>);expect(edit).toContain('施設内区画を編集');expect(edit).not.toContain('<dialog');
  for(const st of [state({readOnly:true}),state({levels:[{...level,locked:true}]}),state({activeLevelId:'other'})])
   expect(renderToStaticMarkup(<TenantContextAuthoring state={st} onSave={save}/>)).toContain('disabled=""');
 });
 it('new draft entirely blank: no geometry, inferred owner, source or primary edge',()=>{
  const session=start(state({context:undefined}));const d=makeTenantContextUiDraft(session);
  expect(d).toMatchObject({facilityName:'',unitName:'',vertices:[],edgePool:[],commonAreas:[],evidence:{state:''}});
  expect(d.primary).toBeUndefined();expect(parseTenantContextUiDraft(session,d)).toBeNull();
 });
 it('explicit new three vertex IDs create unassigned edge roles/ownership/evidence, save requires every selection',()=>{
  const st=state({context:undefined}),session=start(st),d=makeTenantContextUiDraft(session);
  const input=reconcileTenantVertexDrafts(d,[{id:'a',xMm:'0',yMm:'0'},{id:'b',xMm:'8000.1',yMm:'0'},{id:'c',xMm:'0',yMm:'12000'}],idMaker());
  expect(activeTenantEdgeDrafts(input)).toHaveLength(3);
  expect(activeTenantEdgeDrafts(input)[0]).toMatchObject({role:'',owner:'',evidence:{state:''}});expect(parseTenantContextUiDraft(session,input)).toBeNull();
  const filled={...input,facilityName:'施設',unitName:'区画',primary:null,evidence:emptyEvidence,edgePool:input.edgePool.map(e=>({...e,role:'unknown' as const,owner:'unknown' as const,evidence:emptyEvidence}))};
  const parsed=parseTenantContextUiDraft(session,filled);expect(parsed?.vertices[1].x).toBe(8.0001);
  if(!parsed)throw Error('parse');expect(prepareTenantContextAuthoringSave(st,session,parsed).ok).toBe(true);
  expect(parseTenantContextUiDraft(session,{...filled,primary:undefined})).toBeNull();
  expect(parseTenantContextUiDraft(session,{...filled,vertices:filled.vertices.map((v,i)=>i===1?{...v,xMm:'8000.01'}:v)})).toBeNull();
  expect(parseTenantContextUiDraft(session,{...filled,vertices:filled.vertices.map((v,i)=>i===1?{...v,xMm:''}:v)})).toBeNull();
 });
 it('existing context exact roundtrip, signed coords, fixed refs preserved, new draft detached',()=>{
  const st=state(),before=JSON.stringify(st);const session=start(st),ui=makeTenantContextUiDraft(session);
  expect(ui.commonAreas[0].points[0].yMm).toBe('-4000');expect(parseTenantContextUiDraft(session,ui)).toEqual(st.context);
  ui.vertices[0].xMm='-0.1';const d=parseTenantContextUiDraft(session,ui);expect(d?.vertices[0].x).toBe(-.0001);
  expect(d?.fixedReferences).toEqual(st.context?.fixedReferences);expect(JSON.stringify(st)).toBe(before);
 });
 it('explicit topology change retains old unrelated edges, no auto ownership; temporary insert/remove restores exact original IDs',()=>{
  const session=start(state()),ui=makeTenantContextUiDraft(session),makeId=idMaker();
  const inserted=[...ui.vertices.slice(0,1),{id:'new-v',xMm:'4000',yMm:'0'},...ui.vertices.slice(1)];
  const split=reconcileTenantVertexDrafts(ui,inserted,makeId);
  expect(activeTenantEdgeDrafts(split).map(e=>e.id)).toEqual(['new-edge-1','new-edge-2','e1','e2','e3']);expect(split.primary).toBeUndefined();
  expect(split.evidence.state).toBe('');expect(activeTenantEdgeDrafts(split)[0].owner).toBe('');
  const restored=reconcileTenantVertexDrafts(split,ui.vertices,makeId);
  expect(activeTenantEdgeDrafts(restored).map(e=>e.id)).toEqual(['e0','e1','e2','e3']);
  expect(activeTenantEdgeDrafts(restored)[0].evidence).toEqual(ui.edgePool[0].evidence);
  expect(restored.primary).toBeUndefined(); // No automatic restoration of primary selection.
 });
 it('impact acknowledgement must use exact retired/held IDs, context-only save and retained original layout',()=>{
  const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'form',tenantId:'tenant',levelId:level.id,edgeId:'e0',heightMm:3000,evidence:source,elements:[]};
  const st=state({layouts:[layout]}),before=JSON.stringify(st),session=start(st),ui=makeTenantContextUiDraft(session);
  const inserted=[ui.vertices[0],{id:'new-v',xMm:'4000',yMm:'0'},...ui.vertices.slice(1)];
  const split=reconcileTenantVertexDrafts(ui,inserted,idMaker());
  const filled={...split,primary:null,evidence:emptyEvidence,edgePool:split.edgePool.map(e=>e.role?e:{...e,role:'unknown' as const,owner:'unknown' as const,evidence:emptyEvidence})};
  const parsed=parseTenantContextUiDraft(session,filled);if(!parsed)throw Error('parse');
  const result=prepareTenantContextAuthoringSave(st,session,parsed);
  expect(result).toEqual({ok:false,issue:'impact-confirmation-required',impact:{retiredIds:['e0'],heldLayoutIds:['form']}});
  expect(prepareTenantContextAuthoringSave(st,session,parsed,{retiredIds:['e0'],heldLayoutIds:[]})).toMatchObject({ok:false,issue:'impact-confirmation-required'});
  expect(prepareTenantContextAuthoringSave(st,session,parsed,{retiredIds:['e0'],heldLayoutIds:['form']})).toMatchObject({ok:true,context:parsed});
  expect(JSON.stringify(st)).toBe(before);
 });
});
