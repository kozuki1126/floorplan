/** Exact East34 reference-only comparison, not a placement producer. 1481 V3 legacy only.
 * No geometry mutation, history, budget, stock, native registry, fit or export authority. */
import type {FloorplanDocument} from '../types';
import {planningGeometryKey,planningReferenceStatus,sanitizePlanningReference} from './planningReservationReference';
import {archiveReferenceSameScope,archiveReferenceLeaseCurrent,type ArchiveReadScope,type ArchiveScopeReader,type ArchiveReferenceLease} from './archiveGeneratedReferenceSourceV1';
const PIN=Object.freeze({projectId:'fictional-cafe-morning-light-east-court-v1',sourceVersion:'manifest-v1-fnv32-8602cdf4-9344',sourceLevel:'level_ground',geometry:'5fb23a7663e5c613b1601cda7a6556400d07a904ee87c2f33bd02408c16e57c0',reference:'408baec40be79817e53b613c384b1dcf3d2496629b5c2424d893874ad477d1e7',links:'062c7ddf9feb2e3b99c36bf10cc10809ece92813fab7cfabba92d5c291fe1b50'});
const SOURCE=Object.freeze([900,493,1000] as const);
const RESERVATION=Object.freeze([300,4500,1000,650] as const);
const OLD=Object.freeze([300,3850,1000,650] as const);
type Present=Pick<FloorplanDocument,'project'|'levels'|'verticalConnections'|'zones'|'fixtures'|'obstacles'|'walls'|'openings'|'ceilings'|'fixtureTypes'|'assets'>;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const normalize=(v:unknown):unknown=>Array.isArray(v)?v.map(normalize):record(v)?Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>[k,normalize(v[k])])):v;
const canonical=(v:unknown)=>JSON.stringify(normalize(v));
const exact=(a:unknown,b:unknown)=>canonical(a)===canonical(b);
const byId=<T extends {id:string}>(rows:readonly T[])=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const digest=async(value:string)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
type Captured=Readonly<{scope:ArchiveReadScope;lease:ArchiveReferenceLease;geometry:string;reference:string;links:string}>;
const currentScope=(scope:ArchiveReadScope,read:ArchiveScopeReader,lease:ArchiveReferenceLease)=>{
 try{const s=read();return !!s&&scope.enabled&&archiveReferenceSameScope(scope,s)&&archiveReferenceLeaseCurrent(lease,read)&&record(scope.owner)&&scope.owner.present===scope.present;}catch{return false;}
};
function capture(scope:ArchiveReadScope,read:ArchiveScopeReader,lease:ArchiveReferenceLease):Captured|null{
 try{
  if(!currentScope(scope,read,lease)||scope.levelId!==PIN.sourceLevel)return null;
  const r=lease.receipt;if(r.reservation!=='BL031'||r.sku!=='TSR-B090XB'||r.archiveReferenceId!=='sdrs-tsr-b090xb-v001-closed'||r.function!=='rear-access-refrigerated-display'||r.proofStatus!=='exact-archive/raw/3LOD-byte-identity-confirmed'||!exact(r.sourceWdhMm,SOURCE)||!exact(r.modelWdhMm,SOURCE)||r.visual!=='HOLD'||r.modelState!=='closed-static')return null;
  if([r.nativeAdmission,r.placement,r.renderAdmission,r.registration,r.requirementFulfillment,r.budgetContribution,r.installation,r.operation,r.serviceClearanceAdmission,r.modelDownloadEnabled].some(v=>v!==false)||r.nativeAssetPresetId!==null||r.actualPlacement!==null||r.actualInstalledEnvelope!==null)return null;
  const p=scope.present as Present,raw=p.project?.planningReference,ref=sanitizePlanningReference(raw);
  if(p.project?.id!==PIN.projectId||!ref||!exact(raw,ref)||ref.origin.sampleId!=='fictional-cafe-morning-light'||ref.origin.sourceVersion!==PIN.sourceVersion||ref.origin.sourceLevelId!==PIN.sourceLevel||planningReferenceStatus(p)!=='edited-layout')return null;
  const gap=ref.gaps.filter(g=>g.key==='pastry');if(gap.length!==1||gap[0]?.state!=='unplaced-reference'||!exact(gap[0].rectMm,RESERVATION)||!exact(gap[0].backlogIds,['BL-031']))return null;
  const types=new Map(p.fixtureTypes.map(t=>[t.id,t])),assets=new Set(p.assets.map(a=>a.id));
  for(const f of p.fixtures){
   const typeId=f.fixtureTypeId;if(typeof typeId!=='string'||typeId.length===0)return null;
   const t=types.get(typeId);if(!t||typeof t.assetModelId!=='string'||t.assetModelId.length===0||!assets.has(t.assetModelId)||(f.model??t.model)==='TSR-B090XB')return null;
  }
  const geometry=planningGeometryKey(p),reference=canonical(raw),links=canonical({fixtures:byId(p.fixtures).map(f=>[f.id,f.fixtureTypeId,f.model??null,f.assetPresetId??null]),types:byId(p.fixtureTypes).map(t=>[t.id,t.model??null,t.assetModelId??null]),assets:byId(p.assets).map(a=>a.id)});
  return {scope:Object.freeze({...scope}),lease,geometry,reference,links};
 }catch{return null;}
}
const sameCapture=(a:Captured,b:Captured)=>archiveReferenceSameScope(a.scope,b.scope)&&a.lease===b.lease&&a.geometry===b.geometry&&a.reference===b.reference&&a.links===b.links;
export type BL031PlanComparison=Readonly<{kind:'nominal-reservation-comparison-only';sourceStatus:'edited-layout';reservationMm:readonly [number,number,number,number];historicalReservationMm:readonly [number,number,number,number];nominalWdhMm:readonly [number,number,number];centeredNominalRectMm:readonly [number,number,number,number];residualTotalMm:readonly [number,number];rearDirectWallFaceDistanceMm:number;rotation90DepthExcessMm:number;actualPlacement:null;installation:null;clearance:null;staffRoute:null;airflow:null;quote:null;physicalFit:null;fulfillment:false;budgetContribution:false;nativeAdmission:false;visual:'HOLD'}>;
const issued=new WeakMap<BL031PlanComparison,Captured>();
export function canRequestBL031PlanComparison(scope:ArchiveReadScope,read:ArchiveScopeReader,lease:ArchiveReferenceLease):boolean{return capture(scope,read,lease)!==null;}
/** Confirmation is a comparator read only, not fit/placement approval. SHA-256 matches source
 * geometry, exact nested reference and identity link set previously independently audited. */
export async function issueBL031PlanComparison(scope:ArchiveReadScope,read:ArchiveScopeReader,lease:ArchiveReferenceLease):Promise<BL031PlanComparison|null>{
 const before=capture(scope,read,lease);if(!before)return null;
 try{
  const [g,r,l]=await Promise.all([digest(before.geometry),digest(before.reference),digest(before.links)]);
  if(g!==PIN.geometry||r!==PIN.reference||l!==PIN.links)return null;
  const after=capture(scope,read,lease);if(!after||!sameCapture(before,after))return null;
  const result:BL031PlanComparison=Object.freeze({kind:'nominal-reservation-comparison-only',sourceStatus:'edited-layout',reservationMm:RESERVATION,historicalReservationMm:OLD,nominalWdhMm:SOURCE,centeredNominalRectMm:Object.freeze([350,4578.5,900,493]as const),residualTotalMm:Object.freeze([100,157]as const),rearDirectWallFaceDistanceMm:1283.5,rotation90DepthExcessMm:250,actualPlacement:null,installation:null,clearance:null,staffRoute:null,airflow:null,quote:null,physicalFit:null,fulfillment:false,budgetContribution:false,nativeAdmission:false,visual:'HOLD'});
  issued.set(result,before);return result;
 }catch{return null;}
}
export function isBL031PlanComparisonCurrent(value:BL031PlanComparison,scope:ArchiveReadScope,read:ArchiveScopeReader,lease:ArchiveReferenceLease):boolean{
 const prev=issued.get(value),now=capture(scope,read,lease);return !!prev&&!!now&&sameCapture(prev,now);
}
