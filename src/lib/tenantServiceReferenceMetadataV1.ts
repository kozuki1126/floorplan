import type {TenantEvidenceV1,TenantReferenceOwnerV1} from '../types';
import {
 sanitizeTenantServiceReferenceLinkV1,
 type TenantServiceReferenceLinkV1,type TenantAirReturnHandoffReferenceV1,
} from './tenantServiceReferenceCoordinationV1';

/**
 * P3d native-v4 OPTIONAL reference metadata contract, pure parser candidate.
 * This is not yet wired into StoreProject or parseDocument. Parse intrinsic
 * shapes atomically; never inspect current hosts or rebind/drop stale records.
 * An opaque fingerprint is only a snapshot comparison, not authentication.
 */
export interface TenantServiceReferenceMetadataV1 {
 tenantServiceReferenceLinksV1?:TenantServiceReferenceLinkV1[];
 tenantAirReturnHandoffReferencesV1?:TenantAirReturnHandoffReferenceV1[];
}
type Field=keyof TenantServiceReferenceMetadataV1;
export type TenantServiceReferenceStorageIssue=
 'invalid-project'|'invalid-collection'|'invalid-row'|'duplicate-id'|'duplicate-pair'|'complexity-limit';
export type TenantServiceReferenceStorageResult=
 |{ok:true;metadata:TenantServiceReferenceMetadataV1}
 |{ok:false;issue:TenantServiceReferenceStorageIssue;field?:Field;index?:number};
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Obj,k:string[])=>Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const metric=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=2000&&Math.abs(v*10000-Math.round(v*10000))<=1e-6;
const owner=(v:unknown):v is TenantReferenceOwnerV1=>v==='unknown'||v==='landlord'||v==='tenant'||v==='shared';
function date(v:unknown){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function evidence(v:unknown):v is TenantEvidenceV1{
 if(!obj(v))return false;
 if(v.state==='unknown')return keys(v,['state']);
 return v.state==='reference'&&Object.keys(v).every(k=>['state','label','documentRef','recordedOn'].includes(k))&&text(v.label)
  &&(!Object.hasOwn(v,'documentRef')||text(v.documentRef))&&(!Object.hasOwn(v,'recordedOn')||date(v.recordedOn));
}
/** Separate general-return source, never alias for legacy UtilityKind exhaust.
 * Exact signed XY / relative FL metres, 0.1mm grid; null stays unknown.
 * No capacity or approval field. No implicit project/tenant/level association.
 */
export function sanitizeTenantAirReturnHandoffReferenceV1(raw:unknown):TenantAirReturnHandoffReferenceV1|null{
 if(!obj(raw)||!keys(raw,['schemaVersion','id','tenantId','levelId','kind','location','owner','evidence'])||
  raw.schemaVersion!==1||!id(raw.id)||!id(raw.tenantId)||!id(raw.levelId)||[raw.tenantId,raw.levelId].includes(raw.id)||
  raw.kind!=='general-air-return'||!owner(raw.owner)||!evidence(raw.evidence))return null;
 const p=raw.location;
 if(p!==null&&(!obj(p)||!keys(p,['x','y','flM'])||!metric(p.x)||!metric(p.y)||!metric(p.flM)))return null;
 return JSON.parse(JSON.stringify(raw)) as TenantAirReturnHandoffReferenceV1;
}
const fail=(issue:TenantServiceReferenceStorageIssue,field?:Field,index?:number):TenantServiceReferenceStorageResult=>({ok:false,issue,...(field===undefined?{}:{field}),...(index===undefined?{}:{index})});
const targetId=(l:TenantServiceReferenceLinkV1)=>l.target.kind==='wall-location-reference'?l.target.wallId:l.target.kind==='opening-location-reference'?l.target.openingId:l.target.mountId;
/** Read only these two optional own JSON properties from a project object.
 * Unknown unrelated legacy fields are intentionally outside this parser.
 * Absent means absent (not []); explicit null/undefined/nonarray is invalid.
 * On any structural failure return no partial metadata. Semantic mismatch,
 * unknown sources/owners, missing level/host, stale fingerprint are *not*
 * structural failures and are retained verbatim for existing P3a inspect.
 */
export function parseTenantServiceReferenceMetadataV1(project:unknown):TenantServiceReferenceStorageResult{
 if(!obj(project))return fail('invalid-project');
 const metadata:TenantServiceReferenceMetadataV1={},ids=new Set<string>(),pairs=new Set<string>();
 const returnsField='tenantAirReturnHandoffReferencesV1',linksField='tenantServiceReferenceLinksV1';
 if(Object.hasOwn(project,returnsField)){
  const raw=project[returnsField];if(!Array.isArray(raw))return fail('invalid-collection',returnsField);
  if(raw.length>64)return fail('complexity-limit',returnsField);
  const refs:TenantAirReturnHandoffReferenceV1[]=[];
  for(let i=0;i<raw.length;i++){
   const row=sanitizeTenantAirReturnHandoffReferenceV1(raw[i]);
   if(!row)return fail('invalid-row',returnsField,i);
   if(ids.has(row.id))return fail('duplicate-id',returnsField,i);
   ids.add(row.id);refs.push(row);
  }
  metadata[returnsField]=refs;
 }
 if(Object.hasOwn(project,linksField)){
  const raw=project[linksField];if(!Array.isArray(raw))return fail('invalid-collection',linksField);
  if(raw.length>128)return fail('complexity-limit',linksField);
  const refs:TenantServiceReferenceLinkV1[]=[];let fingerprintLength=0;
  for(let i=0;i<raw.length;i++){
   const row=sanitizeTenantServiceReferenceLinkV1(raw[i]);
   if(!row)return fail('invalid-row',linksField,i);
   if(ids.has(row.id))return fail('duplicate-id',linksField,i);
   // Exact same source/target identity cannot be duplicated under another link
   // ID or by altering a declared owner/evidence/host. No flow allocation.
   const pair=JSON.stringify([row.projectId,row.tenantId,row.levelId,row.source.kind,row.source.handoffId,row.target.kind,targetId(row)]);
   if(pairs.has(pair))return fail('duplicate-pair',linksField,i);
   fingerprintLength+=row.fingerprint?.length??0;
   if(fingerprintLength>1_000_000)return fail('complexity-limit',linksField,i);
   ids.add(row.id);pairs.add(pair);refs.push(row);
  }
  metadata[linksField]=refs;
 }
 return {ok:true,metadata};
}
/** Serialize the isolated metadata fragment only through the same structural
 * gate. Caller must explicitly integrate into native-v4 storage later; this
 * does not mutate, delete or reconstruct any project fields or refs. */
export function serializeTenantServiceReferenceMetadataV1(raw:unknown):{ok:true;json:string}|Exclude<TenantServiceReferenceStorageResult,{ok:true}>{
 const r=parseTenantServiceReferenceMetadataV1(raw);if(!r.ok)return r;
 return {ok:true,json:JSON.stringify(r.metadata)};
}
