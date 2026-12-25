import {describe,it,expect} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {inspectTenantServiceReferenceLinksV1,prepareTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,type TenantAirReturnHandoffReferenceV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {parseTenantServiceReferenceMetadataV1,sanitizeTenantAirReturnHandoffReferenceV1,serializeTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';

const ref:TenantEvidenceV1={state:'reference',label:'合成資料',recordedOn:'2026-12-25',documentRef:'QA-001'};
const unknown:TenantEvidenceV1={state:'unknown'};
const air:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'air-ref',tenantId:'tenant',levelId:'level2',kind:'general-air-return',location:{x:-.0001,y:8.0001,flM:2.5001},owner:'shared',evidence:ref};
const utility=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-u',projectId:'project',tenantId:'tenant',levelId:'level2',evidence:ref,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'wall-location-reference',wallId:'wall',owner:'tenant',evidence:ref}});
const general=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-air',projectId:'project',tenantId:'tenant',levelId:'level2',evidence:unknown,fingerprint:'opaque-original-snapshot',source:{kind:'air-return-handoff',handoffId:air.id},target:{kind:'gvfr-mount-reference',mountId:'mount',owner:'unknown',evidence:unknown}});
const level:Level={id:'level2',name:'2F',height:3.2,elevation:4.25,locked:false};
const wall:Wall={id:'wall',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
function context():TenantContextV1{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'区画',evidence:ref,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:ref})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[{id:'water',name:'給水参考',kind:'water',location:{x:2,y:0,flM:.1},capacity:null,evidence:ref}]};
}
const scene=(p:Partial<TenantServiceReferenceSceneV1>={}):TenantServiceReferenceSceneV1=>({projectId:'project',activeLevelId:level.id,context:context(),levels:[level],walls:[wall],openings:[],ceilings:[],airReturnHandoffs:undefined,ventilationMountReferences:undefined,...p});
const read=(p:unknown)=>{const r=parseTenantServiceReferenceMetadataV1(p);if(!r.ok)throw Error(r.issue);return r.metadata;};
describe('P3d pure optional metadata parser / serializer (not wired into native-v4)',()=>{
 it('legacy native-v4 fixture remains absence, [] independent, no generated references or unrelated edits',()=>{
  const old={id:'project',name:'旧v4区画',frontage:8,depth:12,tenantContext:context(),unknownLegacy:{preserve:true}};
  const before=JSON.stringify(old),r=read(old);expect(r).toEqual({});expect(Object.hasOwn(r,'tenantServiceReferenceLinksV1')).toBe(false);expect(Object.hasOwn(r,'tenantAirReturnHandoffReferencesV1')).toBe(false);
  expect(serializeTenantServiceReferenceMetadataV1(old)).toEqual({ok:true,json:'{}'});expect(JSON.stringify(old)).toBe(before);
  expect(read({...old,tenantServiceReferenceLinksV1:[]})).toEqual({tenantServiceReferenceLinksV1:[]});
  expect(read({...old,tenantAirReturnHandoffReferencesV1:[]})).toEqual({tenantAirReturnHandoffReferencesV1:[]});
  expect(read({...old,tenantServiceReferenceLinksV1:[],tenantAirReturnHandoffReferencesV1:[]})).toEqual({tenantAirReturnHandoffReferencesV1:[],tenantServiceReferenceLinksV1:[]});
 });
 it('exact signed 0.1mm coordinate, owner/evidence/IDs/opaque fingerprint and ordering survive isolated JSON round trip',()=>{
  const raw={tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[utility(),general()]};
  const before=JSON.stringify(raw),m=read(raw);expect(m).toEqual(raw);expect(m.tenantAirReturnHandoffReferencesV1![0].location).toEqual({x:-.0001,y:8.0001,flM:2.5001});
  expect(m.tenantServiceReferenceLinksV1![1].fingerprint).toBe('opaque-original-snapshot');expect(m.tenantServiceReferenceLinksV1![0].fingerprint).toBeNull();
  expect(JSON.stringify(m)).toBe(before);expect(JSON.stringify(raw)).toBe(before);
  m.tenantAirReturnHandoffReferencesV1![0].location!.x=5;expect(air.location!.x).toBe(-.0001);
  const j=serializeTenantServiceReferenceMetadataV1(raw);if(!j.ok)throw Error(j.issue);expect(j.json).toBe(before);expect(read(JSON.parse(j.json))).toEqual(raw);
 });
 it('unknown/stale/uncaptured and missing/foreign endpoint remain data, not structural drop; later P3a reports current semantic state',()=>{
  const captured=prepareTenantServiceReferenceLinkV1(utility(),scene());if(!captured.ok)throw Error(captured.issue);
  const c=context();c.utilityHandoffs[0].location=null;
  const d=utility();if(d.source.kind!=='utility-handoff')throw Error('bad test');d.source.owner='unknown';d.id='link-unknown';d.target={kind:'opening-location-reference',openingId:'o',hostWallId:'wall',owner:'tenant',evidence:ref};
  const open={id:'o',name:'既存開口',kind:'window',hostWallId:'wall',offset:2,width:1,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false} as const;
  const unknownScene=scene({context:c,openings:[open]});const unknownCaptured=prepareTenantServiceReferenceLinkV1(d,unknownScene);if(!unknownCaptured.ok)throw Error(unknownCaptured.issue);
  const stale={...captured.link,id:'stale-link',fingerprint:'old-captured'};
  const raw={tenantServiceReferenceLinksV1:[stale,unknownCaptured.link,general()]};const m=read(raw);expect(m).toEqual(raw);
  const audit=inspectTenantServiceReferenceLinksV1(m.tenantServiceReferenceLinksV1,unknownScene);if(!audit.ok)throw Error(audit.issue);
  expect(audit.rows.map(r=>r.state)).toEqual(['stale','unknown','stale']);
  // No active source validation during parsing. Foreign project/tenant/level
  // is preserved for a future semantic audit rather than lost at file open.
  const foreign={...utility(),projectId:'old-project',tenantId:'retired-tenant',levelId:'gone-level'};
  expect(read({tenantServiceReferenceLinksV1:[foreign]}).tenantServiceReferenceLinksV1).toEqual([foreign]);
  expect(JSON.stringify(m)).toBe(JSON.stringify(raw));
 });
 it('malformed project or optional property rejects atomically; no null/undefined/default, no partial metadata',()=>{
  expect(parseTenantServiceReferenceMetadataV1(null)).toEqual({ok:false,issue:'invalid-project'});
  for(const x of [null,undefined,'',{},1]){
   const r=parseTenantServiceReferenceMetadataV1({tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:x});
   expect(r).toEqual({ok:false,issue:'invalid-collection',field:'tenantServiceReferenceLinksV1'});expect('metadata' in r).toBe(false);
  }
  const r=parseTenantServiceReferenceMetadataV1({tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[utility(),{...general(),approved:true}]});
  expect(r).toEqual({ok:false,issue:'invalid-row',field:'tenantServiceReferenceLinksV1',index:1});expect('metadata' in r).toBe(false);
 });
 it('invalid precision, air source not exhaust, invalid owner/evidence/date, unexpected capacity/approval and mismatched link type rejected',()=>{
  for(const draft of [{...air,location:{x:.00001,y:0,flM:0}},{...air,location:{x:0,y:0,flM:Infinity}},{...air,kind:'exhaust'},{...air,capacity:0},{...air,owner:'approved'},{...air,evidence:{state:'reference',label:'QA',recordedOn:'2026-02-30'}},{...air,id:'tenant'}, {...air,location:null,evidence:{state:'unknown',label:'bad'}}])expect(sanitizeTenantAirReturnHandoffReferenceV1(draft)).toBeNull();
  expect(sanitizeTenantAirReturnHandoffReferenceV1({...air,location:null,owner:'unknown',evidence:unknown})).toMatchObject({location:null,owner:'unknown',evidence:unknown});
  const bad={...utility(),target:general().target};
  expect(parseTenantServiceReferenceMetadataV1({tenantServiceReferenceLinksV1:[bad]})).toMatchObject({ok:false,issue:'invalid-row',index:0});
 });
 it('duplicate IDs across collections and within collection, duplicate same pair not bypassed by different owner/evidence, no alias',()=>{
  expect(parseTenantServiceReferenceMetadataV1({tenantAirReturnHandoffReferencesV1:[air,{...air}]})).toEqual({ok:false,issue:'duplicate-id',field:'tenantAirReturnHandoffReferencesV1',index:1});
  expect(parseTenantServiceReferenceMetadataV1({tenantAirReturnHandoffReferencesV1:[air],tenantServiceReferenceLinksV1:[{...utility(),id:air.id}]})).toEqual({ok:false,issue:'duplicate-id',field:'tenantServiceReferenceLinksV1',index:0});
  expect(parseTenantServiceReferenceMetadataV1({tenantServiceReferenceLinksV1:[utility(),utility()]})).toEqual({ok:false,issue:'duplicate-id',field:'tenantServiceReferenceLinksV1',index:1});
  const dup={...utility(),id:'second',evidence:unknown,target:{...utility().target,owner:'shared'}};
  expect(parseTenantServiceReferenceMetadataV1({tenantServiceReferenceLinksV1:[utility(),dup]})).toEqual({ok:false,issue:'duplicate-pair',field:'tenantServiceReferenceLinksV1',index:1});
  expect(read({tenantServiceReferenceLinksV1:[utility(),general()]}).tenantServiceReferenceLinksV1).toHaveLength(2);
 });
 it('strict collection limits and aggregate fingerprint budget fail whole collection, no silent trimming',()=>{
  expect(parseTenantServiceReferenceMetadataV1({tenantAirReturnHandoffReferencesV1:Array.from({length:65},(_,i)=>({...air,id:'a'+i}))})).toEqual({ok:false,issue:'complexity-limit',field:'tenantAirReturnHandoffReferencesV1'});
  expect(parseTenantServiceReferenceMetadataV1({tenantServiceReferenceLinksV1:Array.from({length:129},(_,i)=>({...utility(),id:'l'+i}))})).toEqual({ok:false,issue:'complexity-limit',field:'tenantServiceReferenceLinksV1'});
  const big=Array.from({length:9},(_,i)=>({...utility(),id:'l'+i,fingerprint:'x'.repeat(125000),source:{kind:'utility-handoff',handoffId:'h'+i,utilityKind:'water',owner:'tenant'}}));
  expect(parseTenantServiceReferenceMetadataV1({tenantServiceReferenceLinksV1:big})).toEqual({ok:false,issue:'complexity-limit',field:'tenantServiceReferenceLinksV1',index:8});
 });
});
