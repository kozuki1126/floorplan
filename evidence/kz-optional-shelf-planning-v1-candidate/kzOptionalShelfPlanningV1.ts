import type {FloorplanDocument,Fixture} from '../types';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {kzBoardDrawingReference,KZ_BOARD_DRAWINGS} from './kzBoardDrawingReference';
import {KZ_BOARD_DOUBLE_PRESET_ID,kzBoardNominal,fixtureSupportPlane} from './fixturePlacement';

/** Catalog planning only: two exact registered W120 black bodies framing an
 * explicitly selected aisle station. Never author a fixture/support/CG mesh. */
const H=KZ_BOARD_DRAWINGS[0];
export const KZ_OPTIONAL_SHELF_SOURCE_V1=Object.freeze({
 hostPresetId:KZ_BOARD_DOUBLE_PRESET_ID,hostSku:'61-535-29-1',hostNearSha256:H.sha,hostNearBytes:H.bytes,
 hostEnvelopeMm:Object.freeze([1226,876,1200] as const),hostSourceUrl:H.source,
 shelfSku:'61-27-12-6',shelfSourceUrl:'https://www.store-express.com/shop/g/g61-27-12-6/',
 shelfNearSha256:'2bf1bac7f24815ab4c803f972a12662655f6c372b8433f4dc501354ba691f774',shelfNearBytes:7792,
 sourceDossierGit:'ca2e28d313d9bfcf151dd38af23fa5703e85ede1',
 shelfPlateMm:Object.freeze([1199,405,27] as const),shelfCombinedModelEnvelopeMm:Object.freeze([1199,416.5,105] as const),
 slitCentreSpanMm:1188,postFaceModelMm:40,hostStageOuterModelMm:438,
 bracketRearPadBeyondPlateMm:11.5,bracketThicknessModelMm:2.6,bracketPadHeightModelMm:79,
 sourcePriceExTaxYen:2880,priceObservedDate:'2026-12-28',
 catalogCompatibleOnly:true,hostSlitIsSurfaceMark:true,actualMountDatum:null,actualClawProfile:null
} as const);
type Face='front'|'rear';
type Pose={xMm:number;yMm:number;rotationDeg:0|90|180|270;widthMm:1226;depthMm:876;heightMm:1200};
type Host={fixtureId:string;levelId:string;pose:Pose;front:{count:number;topFlMm:null};rear:{count:number;topFlMm:null}};
export type KzOptionalShelfPlanningRequestV1={
 app:'floorplan-kz-optional-shelf-planning-reference';version:1;
 source:{projectId:string;documentVersion:4;profile:'native-v4-scene-no-view-time-sha256-v1';canonicalSha256:string;rawNativeSha256:string};
 shelfSku:'61-27-12-6';hosts:[Host,Host];route:{axis:'x'|'y';stationMm:number;planningTargetWidthMm:number};
 state:'planning-reference-only'
};
export type KzOptionalShelfBytesV1={rawNative:Uint8Array;hostNear:Uint8Array;shelfNear:Uint8Array};
type Issue='invalid-request'|'missing-evidence'|'stale-source'|'invalid-host'|'asset-mismatch'|'invalid-route';
const noAdmission=Object.freeze({mount:'HOLD_UNVERIFIED_INTERFACE',hostPhysicalCompatibility:'unknown',topFlMm:null,actualInstallEnvelopeMm:null,actualRouteClearanceMm:null,actualShelfCount:null,actualStockCount:null,actualLoad:null,actualAttachment:null,fixtureCreated:false as const,nativeAdmission:false as const,supportAdmission:false as const,physicalAdmission:false as const,rendererAdmission:false as const,videoAdmission:false as const,packageAdmission:false as const,fulfillsDemand:false as const,contributesToBudget:false as const,quantityCommitted:0 as const,budgetEffectYen:0 as const} as const);
type Side={fixtureId:string;facing:Face;selectedFacingCount:number;frontCount:number;rearCount:number;conditionalDepthMm:number;conditionalStationOverhangMm:number;conditionalWorstOverhangMm:number;stationInPlateProjection:boolean};
type Arithmetic={source:typeof KZ_OPTIONAL_SHELF_SOURCE_V1;sides:readonly [Side,Side];selectedKitCount:number;requestedPlateCount:number;requestedBracketCount:number;grossPlateAreaMm2:number;catalogReferenceSumExTaxYen:number;nominalBareWidthMm:number;conditionalWorstWidthMm:number;conditionalStationWidthMm:number;planningTargetWidthMm:number;conditionalWorstResidualMm:number;conditionalStationResidualMm:number;stationMm:number;axis:'x'|'y';modelBracketInterference:{scope:'analytic-solid-post-proxy-not-real-product-fit';illustrativeTopFlMm:600;volumeMm3PerBracket:number;volumeMm3PerPair:number;actualMountDatum:null}};
export type KzOptionalShelfPlanningResultV1=typeof noAdmission & ({ok:false;issue:Issue}|{ok:true;state:'catalog-arithmetic-mount-hold-only';arithmetic:Arithmetic});
const fail=(issue:Issue):KzOptionalShelfPlanningResultV1=>({...noAdmission,ok:false,issue});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,a:readonly string[])=>Object.keys(v).length===a.length&&a.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const sha=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const grid=(v:unknown,min=-1000000,max=1000000):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(v*10-Math.round(v*10))<=1e-7;
const face=(v:unknown)=>obj(v)&&keys(v,['count','topFlMm'])&&typeof v.count==='number'&&Number.isInteger(v.count)&&v.count>=0&&v.count<=12&&v.topFlMm===null; // 12 is input budget only, NEVER installed capacity.
export function parseKzOptionalShelfPlanningRequestV1(text:string):KzOptionalShelfPlanningRequestV1|null{
 if(typeof text!=='string'||text.length>16384)return null;
 try{
  const v:unknown=JSON.parse(text);if(!obj(v)||!keys(v,['app','version','source','shelfSku','hosts','route','state'])||v.app!=='floorplan-kz-optional-shelf-planning-reference'||v.version!==1||v.shelfSku!=='61-27-12-6'||v.state!=='planning-reference-only')return null;
  const s=v.source;if(!obj(s)||!keys(s,['projectId','documentVersion','profile','canonicalSha256','rawNativeSha256'])||!id(s.projectId)||s.documentVersion!==4||s.profile!=='native-v4-scene-no-view-time-sha256-v1'||!sha(s.canonicalSha256)||!sha(s.rawNativeSha256))return null;
  if(!Array.isArray(v.hosts)||v.hosts.length!==2)return null;
  for(const h of v.hosts){
   if(!obj(h)||!keys(h,['fixtureId','levelId','pose','front','rear'])||!id(h.fixtureId)||!id(h.levelId)||!face(h.front)||!face(h.rear))return null;
   const p=h.pose;if(!obj(p)||!keys(p,['xMm','yMm','rotationDeg','widthMm','depthMm','heightMm'])||!grid(p.xMm)||!grid(p.yMm)||![0,90,180,270].includes(p.rotationDeg as number)||p.widthMm!==1226||p.depthMm!==876||p.heightMm!==1200)return null;
  }
  const r=v as unknown as KzOptionalShelfPlanningRequestV1;if(r.hosts[0].fixtureId===r.hosts[1].fixtureId||r.hosts[0].levelId!==r.hosts[1].levelId||r.hosts.every(h=>h.front.count+h.rear.count===0))return null;
  if(!obj(v.route)||!keys(v.route,['axis','stationMm','planningTargetWidthMm'])||(v.route.axis!=='x'&&v.route.axis!=='y')||!grid(v.route.stationMm)||!grid(v.route.planningTargetWidthMm,1,100000))return null;
  return r;
 }catch{return null;}
}
const copy=(v:Uint8Array,size:number,exact:boolean)=>v instanceof Uint8Array&&v.byteLength>0&&(exact?v.byteLength===size:v.byteLength<=size)?new Uint8Array(v):null;
async function hash(b:Uint8Array<ArrayBuffer>){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');}
function hostMatches(d:FloorplanDocument,h:Host):boolean{
 const fs=d.fixtures.filter(f=>f.id===h.fixtureId),ls=d.levels.filter(l=>l.id===h.levelId);if(fs.length!==1||ls.length!==1)return false;
 const f:Fixture=fs[0]!,p=h.pose,lev=ls[0]!;
 if(f.assetPresetId!==H.id||f.model!==H.model||f.manufacturer!=='ストア・エキスプレス'||f.sourceUrl!==H.source||f.levelId!==h.levelId||f.x!==p.xMm/1000||f.y!==p.yMm/1000||f.rotation!==p.rotationDeg||!kzBoardNominal(f)||fixtureSupportPlane(f)!==null||d.fixtures.some(c=>c.supportFixtureId===f.id)||!Number.isFinite(lev.height)||lev.height<1.2)return false;
 const type=d.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(type.length!==1||type[0]!.width!==1.226||type[0]!.depth!==.876||type[0]!.height!==1.2||type[0]!.manufacturer!=='ストア・エキスプレス'||type[0]!.model!==H.model)return false;
 const token=H.id+'-'+H.revision+'-near-'+H.sha.slice(0,12),key='builtin:'+token;
 if(type[0]!.assetModelId!=='builtin-'+token||d.assets.filter(a=>a.id==='builtin-'+token&&a.storageKey===key&&a.byteLength===H.bytes&&a.mimeType==='model/gltf-binary').length!==1)return false;
 const board=kzBoardDrawingReference(f,d.fixtureTypes,d.levels.map(l=>l.id),d.assets);
 return board?.valid===true&&board.details?.id===H.id;
}
function axisGeometry(r:KzOptionalShelfPlanningRequestV1):Arithmetic|null{
 const axis=r.route.axis;
 // Use integer 0.1mm ticks to avoid subtractive floating drift. Cardinal
 // rotations only; no diagonal, arbitrary rotation or fit inference.
 const ticks=(v:number)=>Math.round(v*10),mm=(v:number)=>v/10;
 const poses=r.hosts.map(h=>{
  const p=h.pose,alongY=p.rotationDeg===90||p.rotationDeg===270,normalAxis=alongY?'x':'y';
  if(normalAxis!==axis)return null;
  const cx=ticks(p.xMm)+6130,cy=ticks(p.yMm)+4380;
  const frontPositive=p.rotationDeg===90||p.rotationDeg===180;
  return {h,normal:axis==='x'?cx:cy,long:axis==='x'?cy:cx,frontPositive};
 });
 if(!poses[0]||!poses[1])return null;
 const [a,b]=[poses[0],poses[1]].sort((x,y)=>x.normal-y.normal);
 const bare=b!.normal-a!.normal-8760,st=ticks(r.route.stationMm);
 if(bare<=0||Math.abs(st-a!.long)>6130||Math.abs(st-b!.long)>6130)return null;
 const overhang=KZ_OPTIONAL_SHELF_SOURCE_V1.postFaceModelMm+KZ_OPTIONAL_SHELF_SOURCE_V1.shelfPlateMm[1]-KZ_OPTIONAL_SHELF_SOURCE_V1.hostStageOuterModelMm;
 const side=(p:NonNullable<typeof poses[number]>,towardsPositive:boolean):Side=>{
  const facing:Face=p.frontPositive===towardsPositive?'front':'rear',selectedFacingCount=p.h[facing].count,inPlate=Math.abs(st-p.long)<=5995;
  return {fixtureId:p.h.fixtureId,facing,selectedFacingCount,frontCount:p.h.front.count,rearCount:p.h.rear.count,stationInPlateProjection:inPlate,conditionalDepthMm:876+overhang*(Number(p.h.front.count>0)+Number(p.h.rear.count>0)),conditionalStationOverhangMm:selectedFacingCount>0&&inPlate?overhang:0,conditionalWorstOverhangMm:selectedFacingCount>0?overhang:0};
 };
 const aa=side(a!,true),bb=side(b!,false),count=r.hosts.reduce((n,h)=>n+h.front.count+h.rear.count,0);
 const nominal=mm(bare),worst=mm(bare-ticks(aa.conditionalWorstOverhangMm+bb.conditionalWorstOverhangMm)),station=mm(bare-ticks(aa.conditionalStationOverhangMm+bb.conditionalStationOverhangMm));
 return {source:KZ_OPTIONAL_SHELF_SOURCE_V1,sides:[aa,bb],selectedKitCount:count,requestedPlateCount:count,requestedBracketCount:count*2,grossPlateAreaMm2:count*1199*405,catalogReferenceSumExTaxYen:count*KZ_OPTIONAL_SHELF_SOURCE_V1.sourcePriceExTaxYen,nominalBareWidthMm:nominal,conditionalWorstWidthMm:worst,conditionalStationWidthMm:station,planningTargetWidthMm:r.route.planningTargetWidthMm,conditionalWorstResidualMm:mm(ticks(worst)-ticks(r.route.planningTargetWidthMm)),conditionalStationResidualMm:mm(ticks(station)-ticks(r.route.planningTargetWidthMm)),stationMm:r.route.stationMm,axis,
 modelBracketInterference:{scope:'analytic-solid-post-proxy-not-real-product-fit',illustrativeTopFlMm:600,volumeMm3PerBracket:2362.1,volumeMm3PerPair:4724.2,actualMountDatum:null}};
}
/** The positive status means arithmetic receipt only. Even source-compatible
 * references return explicit mount HOLD. No geometry or costs are committed. */
export async function inspectKzOptionalShelfPlanningV1(text:string,live:FloorplanDocument,bytes:KzOptionalShelfBytesV1):Promise<KzOptionalShelfPlanningResultV1>{
 const r=parseKzOptionalShelfPlanningRequestV1(text);if(!r)return fail('invalid-request');
 try{
  const raw=copy(bytes.rawNative,2*1024*1024,false),hn=copy(bytes.hostNear,H.bytes,true),sn=copy(bytes.shelfNear,KZ_OPTIONAL_SHELF_SOURCE_V1.shelfNearBytes,true);
  if(!raw||!hn||!sn)return fail('missing-evidence');
  const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) as FloorplanDocument,canonical=walkthroughSourceCanonicalV1(d);
  if(canonical===null||!captureCanonicalDocument(d)||!captureCanonicalDocument(live)||d.project.id!==r.source.projectId||live.project.id!==r.source.projectId||walkthroughSourceCanonicalV1(live)!==canonical)return fail('stale-source');
  if(!r.hosts.every(h=>hostMatches(d,h)))return fail('invalid-host');
  const [rawSha,canSha,hostSha,shelfSha]=await Promise.all([hash(raw),recoverySha(canonical),hash(hn),hash(sn)]);
  if(rawSha!==r.source.rawNativeSha256||canSha!==r.source.canonicalSha256||walkthroughSourceCanonicalV1(live)!==canonical)return fail('stale-source');
  if(hostSha!==H.sha||shelfSha!==KZ_OPTIONAL_SHELF_SOURCE_V1.shelfNearSha256)return fail('asset-mismatch');
  const ar=axisGeometry(r);if(!ar)return fail('invalid-route');
  return {...noAdmission,ok:true,state:'catalog-arithmetic-mount-hold-only',arithmetic:ar};
 }catch{return fail('missing-evidence');}
}
