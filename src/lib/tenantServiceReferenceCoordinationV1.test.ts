import {describe,it,expect} from 'vitest';
import type {Level,Opening,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {captureGvfrMountReference,GVFR200_REFERENCE,type GvfrMountReferenceV1} from './gvfrMountReferenceV1';
import {inspectTenantServiceReferenceLinkV1,inspectTenantServiceReferenceLinksV1,prepareTenantServiceReferenceLinkV1,sanitizeTenantServiceReferenceLinkV1,type TenantAirReturnHandoffReferenceV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'},unknown:TenantEvidenceV1={state:'unknown'};
const level:Level={id:'level-2',name:'2F',elevation:4.2505,height:3.2,locked:false};
const other:Level={id:'level-1',name:'1F',elevation:0,height:3,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const opening:Opening={id:'open-a',name:'既存開口',hostWallId:wall.id,kind:'window',offset:1,width:.8,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false};
const context=():TenantContextV1=>{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
 utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:1,y:0,flM:.1},capacity:null,evidence:source},{id:'exhaust',name:'排気参考',kind:'exhaust',location:{x:4,y:0,flM:2.5},capacity:null,evidence:source}]};
};
const scene=(p:Partial<TenantServiceReferenceSceneV1>={}):TenantServiceReferenceSceneV1=>({projectId:'project-a',activeLevelId:level.id,context:context(),levels:[level,other],walls:[wall],openings:[opening],ceilings:[],airReturnHandoffs:undefined,ventilationMountReferences:undefined,...p});
const utility=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-water',projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:source,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:wall.id,owner:'tenant',evidence:source}});
const returnRef:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'air-return-reference',tenantId:'tenant-a',levelId:level.id,kind:'general-air-return',location:{x:4,y:0,flM:2.5001},owner:'shared',evidence:source};
const air=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-air',projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:source,fingerprint:null,source:{kind:'air-return-handoff',handoffId:returnRef.id},target:{kind:'gvfr-mount-reference',mountId:'mount-a',owner:'tenant',evidence:source}});
function mount():GvfrMountReferenceV1{
 const s=scene();const r=captureGvfrMountReference({schemaVersion:1,coordinateUnit:'mm',id:'mount-a',projectId:s.projectId,levelId:s.activeLevelId,product:{...GVFR200_REFERENCE},
 target:{mode:'wall-reference',hostId:wall.id,side:1,stationMm:4000,bottomFlMm:2400},hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'reference',label:'参考のみ'}},
 {projectId:s.projectId,activeLevelId:s.activeLevelId,readOnly:false,levels:s.levels,walls:s.walls,openings:s.openings,ceilings:s.ceilings});
 if(!r.ok)throw Error(r.issue);return r.reference;
}
const prepared=(link:TenantServiceReferenceLinkV1,s=scene())=>{const r=prepareTenantServiceReferenceLinkV1(link,s);if(!r.ok)throw Error(r.issue);return r;};
describe('P3a explicit landlord service reference coordination, no design mutation',()=>{
 it('absent/empty stays no rows; exact source and target, uncaptured confirmation, no automatic matching',()=>{
  const s=scene(),d=utility(),before=JSON.stringify([d,s]);
  expect(inspectTenantServiceReferenceLinksV1(undefined,s)).toEqual({ok:true,rows:[]});
  expect(inspectTenantServiceReferenceLinksV1([],s)).toEqual({ok:true,rows:[]});
  expect(inspectTenantServiceReferenceLinkV1(d,s)).toMatchObject({state:'needs-confirmation',issues:['uncaptured'],identityMatch:false});
  const r=prepared(d,s);expect(r.readout).toMatchObject({state:'reference-only',identityMatch:true,sourceOwner:'landlord',targetOwner:'tenant',sourceKind:'water',sourceId:'water',targetId:opening.id,approval:'not-assessed',connection:'not-designed',capacity:'not-assessed'});
  expect(JSON.stringify([d,s])).toBe(before);expect(inspectTenantServiceReferenceLinkV1(JSON.parse(JSON.stringify(r.link)),s)).toEqual(r.readout);
  expect(prepareTenantServiceReferenceLinkV1(r.link,s)).toEqual({ok:false,issue:'fingerprint-mismatch'});
 });
 it('unknown location, owner, source/target/link evidence are independent from stable record; null capacity never causes false zero or approval',()=>{
  const c=context();c.utilityHandoffs[0].location=null;c.utilityHandoffs[0].evidence=unknown;c.evidence=unknown;
  const d=utility();if(d.source.kind!=='utility-handoff')throw Error('bad test');d.source.owner='unknown';d.target.owner='unknown';d.target.evidence=unknown;d.evidence=unknown;
  const r=prepared(d,scene({context:c}));expect(r.readout).toMatchObject({state:'unknown',identityMatch:true,issues:['context-evidence-unknown','handoff-evidence-unknown','handoff-location-unknown','source-owner-unknown','target-owner-unknown','target-evidence-unknown','link-evidence-unknown'],capacity:'not-assessed'});
  const c2=context();c2.utilityHandoffs[0].capacity={value:0,unit:'L/min'};
  const normal=prepared(utility());expect(inspectTenantServiceReferenceLinkV1(normal.link,scene({context:c2}))).toEqual(normal.readout);
 });
 it('endpoint IDs exact; 0.1 mm source move, edited owner/evidence, wall movement, stale opening and host mismatches never recapture',()=>{
  const r=prepared(utility()),c=context();c.utilityHandoffs[0].location!.x+=.0001;
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({context:c}))).toMatchObject({state:'stale',issues:['fingerprint-mismatch'],identityMatch:false});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({walls:[{...wall,end:{x:8.0001,y:0}}]}))).toMatchObject({state:'stale',issues:['fingerprint-mismatch']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({openings:[{...opening,offset:1.0001}]}))).toMatchObject({state:'stale',issues:['fingerprint-mismatch']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({openings:[{...opening,hostWallId:'other-wall'}]}))).toMatchObject({state:'stale',issues:['target-host-mismatch']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({openings:[]}))).toMatchObject({state:'stale',issues:['target-missing']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({openings:[opening,opening]}))).toMatchObject({state:'stale',issues:['target-ambiguous']});
  expect(inspectTenantServiceReferenceLinkV1({...r.link,evidence:unknown},scene())).toMatchObject({state:'stale',identityMatch:false});
  const moved=context();moved.utilityHandoffs[0].kind='drain';expect(inspectTenantServiceReferenceLinkV1(r.link,scene({context:moved}))).toMatchObject({state:'stale',issues:['source-kind-mismatch']});
 });
 it('standalone/foreign level not applicable, missing project/tenant/level explicit stale; no name or nearest replacement',()=>{
  const r=prepared(utility());
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({context:undefined}))).toMatchObject({state:'not-applicable',issues:['standalone']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({activeLevelId:other.id}))).toMatchObject({state:'not-applicable',issues:['different-level']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({projectId:'different-project'}))).toMatchObject({state:'stale',issues:['foreign-project']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({context:{...context(),id:'other-tenant'}}))).toMatchObject({state:'stale',issues:['foreign-tenant']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,scene({walls:[{...wall,id:'wall-b'}]}))).toMatchObject({state:'stale',issues:['target-missing']});
 });
 it('explicit wall reference valid without using an opening or creating one; invalid structural type and approval keys rejected',()=>{
  const d=utility();if(d.source.kind!=='utility-handoff')throw Error('bad test');
  const w:TenantServiceReferenceLinkV1={...d,source:d.source,target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:source}};
  expect(prepared(w,scene({openings:[]})).readout).toMatchObject({state:'reference-only',targetId:wall.id,connection:'not-designed'});
  expect(sanitizeTenantServiceReferenceLinkV1({...d,approved:true})).toBeNull();
  expect(sanitizeTenantServiceReferenceLinkV1({...d,target:{kind:'gvfr-mount-reference',mountId:'mount-a',owner:'tenant',evidence:source}})).toBeNull();
  expect(sanitizeTenantServiceReferenceLinkV1({...air(),target:d.target})).toBeNull();
 });
 it('general-return source is independent, no exhaust alias, exact existing GVFR reference inspected, no native admission',()=>{
  const m=mount(),s=scene({airReturnHandoffs:[returnRef],ventilationMountReferences:[m]}),before=JSON.stringify(s);
  const r=prepared(air(),s);
  expect(r.readout).toMatchObject({state:'reference-only',sourceId:returnRef.id,sourceKind:'general-air-return',targetId:m.id,sourceOwner:'shared',approval:'not-assessed',connection:'not-designed',capacity:'not-assessed'});
  expect(JSON.stringify(s)).toBe(before);
  expect(prepareTenantServiceReferenceLinkV1(air(),scene({airReturnHandoffs:[],ventilationMountReferences:[m]}))).toMatchObject({ok:false,issue:'source-missing'});
  expect(prepareTenantServiceReferenceLinkV1({...air(),source:{kind:'air-return-handoff',handoffId:'exhaust'}},s)).toMatchObject({ok:false,issue:'source-missing'});
  const drift={...returnRef,location:{...returnRef.location!,flM:2.5002}};
  expect(inspectTenantServiceReferenceLinkV1(r.link,{...s,airReturnHandoffs:[drift]})).toMatchObject({state:'stale',issues:['fingerprint-mismatch']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,{...s,walls:[{...wall,end:{x:8.0001,y:0}}]})).toMatchObject({state:'stale',issues:['mount-hold']});
  expect(inspectTenantServiceReferenceLinkV1(r.link,{...s,ventilationMountReferences:[]})).toMatchObject({state:'stale',issues:['target-missing']});
 });
 it('source and target evidence unknown remain explicit; duplicate records, duplicate exact pairs, foreign source and corrupt fingerprint cannot pass',()=>{
  const m=mount(),s=scene({airReturnHandoffs:[{...returnRef,evidence:unknown}],ventilationMountReferences:[{...m,evidence:unknown}]}),r=prepared(air(),s);
  expect(r.readout).toMatchObject({state:'unknown',issues:['handoff-evidence-unknown','target-evidence-unknown']});
  expect(inspectTenantServiceReferenceLinksV1([r.link,r.link],s)).toEqual({ok:false,issue:'duplicate-link'});
  expect(inspectTenantServiceReferenceLinksV1([r.link,{...r.link,id:'other-link'}],s)).toEqual({ok:false,issue:'duplicate-link'});
  expect(inspectTenantServiceReferenceLinkV1({...r.link,fingerprint:'tamper'},s)).toMatchObject({state:'stale',identityMatch:false});
  expect(prepareTenantServiceReferenceLinkV1(air(),{...s,airReturnHandoffs:[returnRef,returnRef]})).toMatchObject({ok:false,issue:'source-ambiguous'});
  expect(prepareTenantServiceReferenceLinkV1(air(),{...s,airReturnHandoffs:[{...returnRef,levelId:other.id}]})).toMatchObject({ok:false,issue:'foreign-level'});
 });
});
