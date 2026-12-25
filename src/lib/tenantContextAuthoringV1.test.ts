import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {beginTenantContextAuthoring,prepareTenantContextAuthoringSave,parseTenantContextCoordinateMm,type TenantContextAuthoringState} from './tenantContextAuthoringV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';

const unknown={state:'unknown'} as const;
const level:Level={id:'level2',name:'2F',height:3.2,elevation:4.25,locked:false};
const c=():TenantContextV1=>{const vertices=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}].map((v,i)=>({...v,id:'v'+i}));return {
 schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:unknown,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'unknown',owner:i===0?'tenant':'unknown',evidence:unknown})),
 primaryFrontEdgeId:'e0',commonAreas:[{id:'common',name:'通路',polygon:[{x:0,y:-4},{x:8,y:-4},{x:8,y:0},{x:0,y:0}],evidence:unknown}],
 fixedReferences:[],heightLimits:[],utilityHandoffs:[]
};};
const s=(p:Partial<TenantContextAuthoringState>={}):TenantContextAuthoringState=>({projectId:'project',context:c(),levels:[level],activeLevelId:level.id,layouts:undefined,readOnly:false,...p});
const edit=(st:TenantContextAuthoringState)=>{const r=beginTenantContextAuthoring(st,{kind:'edit',contextId:'tenant'});if(!r.ok)throw Error(r.issue);return r.session;};
const layout=():TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout',tenantId:'tenant',levelId:level.id,edgeId:'e0',heightMm:3000,evidence:unknown,elements:[{id:'glass',kind:'panel',panelKind:'glass',rect:{startStationMm:0,endStationMm:1000,bottomFlMm:0,topFlMm:2500},evidence:unknown}]});
describe('P1a explicit tenant context authoring pure contract',()=>{
 it('signed raw mm input does not coerce, round or assign defaults',()=>{
  for(const x of ['', ' ', '1e3','1.01','+1','1000000.1','NaN','Infinity'])expect(parseTenantContextCoordinateMm(x)).toBeNull();
  expect(parseTenantContextCoordinateMm('-1000.1')).toBe(-1.0001);
  expect(parseTenantContextCoordinateMm('0')).toBe(0);
  expect(parseTenantContextCoordinateMm('-0')).toBe(0);
  expect(parseTenantContextCoordinateMm('1000000')).toBe(1000);
 });
 it('new context explicitly chosen no generated rectangle/owner/evidence, cancel=immutable and detached result',()=>{
  const st=s({context:undefined}),before=JSON.stringify(st);const r=beginTenantContextAuthoring(st,{kind:'create',contextId:'tenant'});
  if(!r.ok)throw Error(r.issue);expect(r.session.draft).toBeNull();
  const draft=c();const saved=prepareTenantContextAuthoringSave(st,r.session,draft);
  expect(saved).toEqual({ok:true,context:draft,impact:{retiredIds:[],heldLayoutIds:[]}});
  expect(JSON.stringify(st)).toBe(before);if(!saved.ok)throw Error(saved.issue);saved.context.vertices[0].x=10;
  expect(draft.vertices[0].x).toBe(0);
  expect(prepareTenantContextAuthoringSave(st,r.session,{...draft,evidence:undefined})).toMatchObject({ok:false,issue:'invalid-draft'});
  expect(prepareTenantContextAuthoringSave(st,r.session,{...draft,primaryFrontEdgeId:undefined})).toMatchObject({ok:false,issue:'invalid-draft'});
 });
 it('rejects read-only, locked, duplicate/mismatched level, no implicit context/foreign identity',()=>{
  for(const st of [s({readOnly:true}),s({levels:[{...level,locked:true}]}),s({levels:[level,{...level}]}),s({activeLevelId:'foreign'}),s({context:undefined})])expect(beginTenantContextAuthoring(st,{kind:'edit',contextId:'tenant'}).ok).toBe(false);
  expect(beginTenantContextAuthoring(s(),{kind:'create',contextId:'other'})).toMatchObject({ok:false,issue:'context-exists'});
  expect(beginTenantContextAuthoring(s(),{kind:'edit',contextId:'other'})).toMatchObject({ok:false,issue:'missing-context'});
 });
 it('keeps old context detached and retains fixed/height/utility records exactly',()=>{
  const original=c();original.fixedReferences=[{id:'column',name:'柱',kind:'column',owner:'landlord',polygon:[{x:1,y:1},{x:2,y:1},{x:2,y:2},{x:1,y:2}],bottomFlM:0,topFlM:3,evidence:unknown}];
  const st=s({context:original}),before=JSON.stringify(st),ss=edit(st);
  if(!ss.draft)throw Error('draft');ss.draft.facilityName='施設修正';
  const r=prepareTenantContextAuthoringSave(st,ss,ss.draft);expect(r.ok).toBe(true);expect(JSON.stringify(st)).toBe(before);
  expect(prepareTenantContextAuthoringSave(st,ss,{...ss.draft,fixedReferences:[]})).toMatchObject({ok:false,issue:'fixed-reference-changed'});
  expect(prepareTenantContextAuthoringSave(st,ss,original)).toMatchObject({ok:false,issue:'unchanged'});
 });
 it('blocks invalid topology, non-0.1mm coordinate, positive area common overlap, duplicate and absent owner',()=>{
  const st=s(),ss=edit(st);const variants=[];
  const intersect=c();intersect.vertices[1].x=-1;variants.push(intersect);
  const fractional=c();fractional.vertices[2].y=12.00001;variants.push(fractional);
  const overlap=c();overlap.commonAreas[0].polygon[2].y=.0001;overlap.commonAreas[0].polygon[3].y=.0001;variants.push(overlap);
  const dup=c();dup.edges[1].id=dup.edges[0].id;variants.push(dup);
  const own=c();(own.edges[0] as unknown as Record<string,unknown>).owner=undefined;variants.push(own);
  for(const v of variants)expect(prepareTenantContextAuthoringSave(st,ss,v)).toMatchObject({ok:false,issue:'invalid-draft'});
  const touched=c();touched.unitName='隣接';expect(prepareTenantContextAuthoringSave(st,ss,touched).ok).toBe(true);
 });
 it('preserves each stable vertex and edge id; rejects renaming an unchanged pair, reversing direction, role recycling',()=>{
  const st=s(),ss=edit(st);const renamed=c();renamed.edges[1].id='new';expect(prepareTenantContextAuthoringSave(st,ss,renamed)).toMatchObject({ok:false,issue:'edge-identity-changed'});
  const vert=c();vert.vertices[0].id='replacement';vert.edges[0].startVertexId='replacement';vert.edges[3].endVertexId='replacement';expect(prepareTenantContextAuthoringSave(st,ss,vert)).toMatchObject({ok:false,issue:'vertex-identity-changed'});
  const reversed=c();reversed.vertices.reverse();reversed.edges=reversed.vertices.map((v,i)=>({id:'new'+i,startVertexId:v.id,endVertexId:reversed.vertices[(i+1)%4].id,role:'unknown',owner:'unknown',evidence:unknown}));reversed.primaryFrontEdgeId=null;
  expect(prepareTenantContextAuthoringSave(st,ss,reversed)).toMatchObject({ok:false,issue:'edge-identity-changed'});
  const reuse=c();reuse.vertices[0].id='common';reuse.edges[0].startVertexId='common';reuse.edges[3].endVertexId='common';reuse.commonAreas=[];
  expect(prepareTenantContextAuthoringSave(st,ss,reuse)).toMatchObject({ok:false,issue:'id-conflict'});
 });
 it('new split IDs explicit; retirement and dependent layout HOLD require acknowledgment, preserve raw layout unchanged',()=>{
  const st=s({layouts:[layout()]}),ss=edit(st),draft=c();
  draft.vertices.splice(1,0,{id:'v-new',x:4,y:0});
  draft.edges.splice(0,1,{id:'e-new-1',startVertexId:'v0',endVertexId:'v-new',role:'mall-front',owner:'unknown',evidence:unknown},{id:'e-new-2',startVertexId:'v-new',endVertexId:'v1',role:'mall-front',owner:'unknown',evidence:unknown});
  draft.primaryFrontEdgeId=null;
  const pending=prepareTenantContextAuthoringSave(st,ss,draft);
  expect(pending).toEqual({ok:false,issue:'impact-confirmation-required',impact:{retiredIds:['e0'],heldLayoutIds:['layout']}});
  expect(prepareTenantContextAuthoringSave(st,ss,draft,{retiredIds:['e0'],heldLayoutIds:[]})).toMatchObject({ok:false,issue:'impact-confirmation-required'});
  const r=prepareTenantContextAuthoringSave(st,ss,draft,{retiredIds:['e0'],heldLayoutIds:['layout']});
  if(!r.ok)throw Error(r.issue);expect(r.context).toEqual(draft);
  expect(inspectTenantFrontageLayoutsV1(st.layouts,r.context,st.levels)).toMatchObject({ok:true,layouts:[layout()],rows:[{state:'hold',layout:layout()}]});
 });
 it('moving a currently valid referenced frame or reviving an old HOLD cannot silently rebind; explicit owner loss yields reviewed HOLD',()=>{
  const st=s({layouts:[layout()]}),ss=edit(st);
  const longer=c();longer.vertices[1].x=9;longer.vertices[2].x=9;
  expect(prepareTenantContextAuthoringSave(st,ss,longer)).toMatchObject({ok:false,issue:'layout-rebind-required'});
  const owned=c();owned.edges[0].owner='landlord';
  expect(prepareTenantContextAuthoringSave(st,ss,owned)).toEqual({ok:false,issue:'impact-confirmation-required',impact:{retiredIds:[],heldLayoutIds:['layout']}});
  const before=s({context:owned,layouts:[layout()]});expect(prepareTenantContextAuthoringSave(before,edit(before),c())).toMatchObject({ok:false,issue:'layout-rebind-required'});
 });
 it('stale state project/level/collection/context changes never commit; old orphan IDs never auto rebind on new context',()=>{
  const st=s(),ss=edit(st),draft=c();draft.unitName='変更';
  for(const st2 of [s({projectId:'different'}),s({levels:[{...level,height:3.1}]}),s({layouts:[]}),s({context:{...c(),facilityName:'other'}})])expect(prepareTenantContextAuthoringSave(st2,ss,draft)).toMatchObject({ok:false,issue:'stale'});
  expect(beginTenantContextAuthoring(s({context:undefined,layouts:[layout()]}),{kind:'create',contextId:'tenant'})).toMatchObject({ok:false,issue:'id-conflict'});
  const orphan=s({context:undefined,layouts:[layout()]});const r=beginTenantContextAuthoring(orphan,{kind:'create',contextId:'new-tenant'});
  if(!r.ok)throw Error(r.issue);expect(prepareTenantContextAuthoringSave(orphan,r.session,{...c(),id:'new-tenant'})).toMatchObject({ok:false,issue:'id-conflict'});
 });
 it('native v4 round-trip changes only project tenant context metadata; geometry, fixtures, normal facade remain equal',()=>{
  const initial=makeDocument({...createDefaultProject('retail'),ceilingHeight:3.2},[],[],[],{levels:[level]});
  const base=parseDocument(JSON.stringify(initial))!;const st=s({projectId:base.project.id,context:undefined});const begin=beginTenantContextAuthoring(st,{kind:'create',contextId:'tenant'});if(!begin.ok)throw Error(begin.issue);
  const r=prepareTenantContextAuthoringSave(st,begin.session,c());if(!r.ok)throw Error(r.issue);
  const doc=parseDocument(JSON.stringify({...base,project:{...base.project,tenantContext:r.context}}))!;
  expect(doc.project.tenantContext).toEqual(c());expect(planningGeometryKey(doc)).toBe(planningGeometryKey(base));expect(doc.fixtures).toEqual(base.fixtures);expect(doc.project.facade).toEqual(base.project.facade);
  expect(base.project.tenantContext).toBeUndefined();
 });
});
