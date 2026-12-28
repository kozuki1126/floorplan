import type {FloorplanDocument,Fixture} from '../types';
import {kzBoardDrawingReference,KZ_BOARD_DRAWINGS} from './kzBoardDrawingReference';
import {KZ_OPTIONAL_SHELF_SOURCE_V1 as S} from './kzOptionalShelfPlanningV1';
import {kzBoardNominal,fixtureSupportPlane} from './fixturePlacement';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';

const H=KZ_BOARD_DRAWINGS[0];
export const KZ_BOARD_ONE_LINK_SOURCE_V1=Object.freeze({
 body:{role:'starter-body',sku:'61-535-29-1',mm:[1226,876,1200] as const,priceExTaxYen:23880,sourceUrl:H.source,nearSha256:H.sha},
 link:{role:'dependent-link-intent-not-fixture',sku:'61-535-41-1',mm:[1200,876,1200] as const,priceExTaxYen:18170,sourceUrl:'https://www.store-express.com/shop/g/g61-535-41-1/',registered:false,requiresStarter:true,actualJointGeometry:null},
 shelf:{sku:S.shelfSku,mm:S.shelfPlateMm,slitCentreSpanMm:S.slitCentreSpanMm,priceExTaxYen:S.sourcePriceExTaxYen,sourceUrl:S.shelfSourceUrl,nearSha256:S.shelfNearSha256},
 nonmatchingShelf:{sku:'61-27-11-6',slitCentreSpanMm:888,scope:'not-this-W120-intent'},
 sourcePriceDate:'2026-12-28',sourcePriceBasis:'seller-listed-tax-exclusive-reference-not-quote',family:'KZ double board black W120 H1200',sourceLinkGuideline:5,actualMountDatum:null,actualLoad:null
} as const);
type Bay='body'|'link';
type Face='front'|'rear';
type KitIntent={bay:Bay;face:Face;count:number;topFlMm:null;angleDeg:0};
export type KzBoardOneLinkRequestV1={
 schema:'kz-board-one-link-intent-v1';source:{projectId:string;canonicalSha256:string;rawNativeSha256:string};parentFixtureId:string;levelId:string;linkIntentId:string;linkSku:'61-535-41-1';linkSide:'left'|'right';shelfSku:'61-27-12-6';shelves:KitIntent[];state:'planning-reference-only';
};
type Lease={capturedEpoch:number;currentEpoch:()=>number;liveDocument:()=>FloorplanDocument};
type Bytes={rawNative:Uint8Array;hostNear:Uint8Array;shelfNear:Uint8Array|null};
const denied=Object.freeze({physicalConnection:'HOLD_UNVERIFIED_INTERFACE',physicalMount:'HOLD_UNVERIFIED_INTERFACE',actualConnectedEnvelopeMm:null,actualConnectionPose:null,actualMountFlMm:null,actualLoad:null,actualClearanceMm:null,fixtureCreated:false,registered:false,nativeAdmission:false,rendererAdmission:false,supportAdmission:false,fulfillsDemand:false,quantityCommitted:0,budgetEffectYen:0} as const);
const fail=(issue:'invalid-request'|'invalid-parent'|'stale-source'|'asset-mismatch'|'source-unconfirmed')=>({...denied,ok:false as const,issue});
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const sha=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,ks:string[])=>Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
export function parseKzBoardOneLinkIntentV1(text:string):KzBoardOneLinkRequestV1|null{
 if(typeof text!=='string'||text.length>8192)return null;
 try{
  const v:unknown=JSON.parse(text);
  if(!obj(v)||!keys(v,['schema','source','parentFixtureId','levelId','linkIntentId','linkSku','linkSide','shelfSku','shelves','state'])||v.schema!=='kz-board-one-link-intent-v1'||v.state!=='planning-reference-only'||v.linkSku!=='61-535-41-1'||v.shelfSku!=='61-27-12-6'||(v.linkSide!=='left'&&v.linkSide!=='right')||!id(v.parentFixtureId)||!id(v.levelId)||!id(v.linkIntentId)||v.parentFixtureId===v.linkIntentId)return null;
  if(!obj(v.source)||!keys(v.source,['projectId','canonicalSha256','rawNativeSha256'])||!id(v.source.projectId)||!sha(v.source.canonicalSha256)||!sha(v.source.rawNativeSha256)||!Array.isArray(v.shelves)||v.shelves.length>4)return null;
  const seen=new Set<string>();
  for(const x of v.shelves){if(!obj(x)||!keys(x,['bay','face','count','topFlMm','angleDeg'])||(x.bay!=='body'&&x.bay!=='link')||(x.face!=='front'&&x.face!=='rear')||typeof x.count!=='number'||!Number.isInteger(x.count)||x.count<1||x.count>6||x.topFlMm!==null||x.angleDeg!==0)return null;const k=x.bay+':'+x.face;if(seen.has(k))return null;seen.add(k);}
  return v as unknown as KzBoardOneLinkRequestV1;
 }catch{return null;}
}
function parent(d:FloorplanDocument,r:KzBoardOneLinkRequestV1):Fixture|null{
 const fs=d.fixtures.filter(f=>f.id===r.parentFixtureId),ls=d.levels.filter(l=>l.id===r.levelId);
 if(fs.length!==1||ls.length!==1||d.fixtures.some(f=>f.id===r.linkIntentId||f.supportFixtureId===r.parentFixtureId)||!Number.isFinite(ls[0]!.height)||ls[0]!.height<1.2)return null;
 const f=fs[0]!;
 if(f.assetPresetId!==H.id||f.model!==H.model||f.manufacturer!=='ストア・エキスプレス'||f.sourceUrl!==H.source||f.levelId!==r.levelId||!kzBoardNominal(f)||fixtureSupportPlane(f)!==null||![0,90,180,270].includes(f.rotation))return null;
 const t=d.fixtureTypes.filter(t=>t.id===f.fixtureTypeId),token=H.id+'-'+H.revision+'-near-'+H.sha.slice(0,12),key='builtin:'+token;
 if(t.length!==1||t[0]!.model!==H.model||t[0]!.manufacturer!==f.manufacturer||t[0]!.width!==1.226||t[0]!.depth!==.876||t[0]!.height!==1.2||t[0]!.assetModelId!=='builtin-'+token||d.assets.filter(a=>a.id==='builtin-'+token&&a.storageKey===key&&a.byteLength===H.bytes&&a.mimeType==='model/gltf-binary').length!==1||d.assets.filter(a=>a.storageKey===key).length!==1)return null;
 const ref=kzBoardDrawingReference(f,d.fixtureTypes,d.levels.map(l=>l.id),d.assets);
 return ref?.valid&&ref.details?.id===H.id?f:null;
}
const copy=(b:Uint8Array,n:number,exact:boolean)=>b instanceof Uint8Array&&b.length>0&&(exact?b.length===n:b.length<=n)?new Uint8Array(b):null;
async function hash(b:Uint8Array<ArrayBuffer>){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');}
/** Read-only exact source; generation is monotonic across parent deletion AND undo.
 * Never use supportFixtureId, a connector fixture or physical joint pose. */
export async function inspectKzBoardOneLinkIntentV1(text:string,bytes:Bytes,lease:Lease){
 const r=parseKzBoardOneLinkIntentV1(text);if(!r)return fail('invalid-request');
 try{
  const epoch=lease.capturedEpoch;
  if(!Number.isSafeInteger(epoch)||epoch<0||lease.currentEpoch()!==epoch)return fail('stale-source');
  const raw=copy(bytes.rawNative,2*1024*1024,false),host=copy(bytes.hostNear,H.bytes,true),shelf=bytes.shelfNear?copy(bytes.shelfNear,S.shelfNearBytes,true):null;
  if(!raw||!host||(r.shelves.length>0&&!shelf)||(bytes.shelfNear&&!shelf))return fail('asset-mismatch');
  const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) as FloorplanDocument,canonical=walkthroughSourceCanonicalV1(d);
  const current=()=>lease.currentEpoch()===epoch&&walkthroughSourceCanonicalV1(lease.liveDocument())===canonical;
  if(canonical===null||!captureCanonicalDocument(d)||d.project.id!==r.source.projectId||!current())return fail('stale-source');
  if(!parent(d,r)||!parent(lease.liveDocument(),r))return fail('invalid-parent');
  const [rawSha,canSha,hostSha,shelfSha]=await Promise.all([hash(raw),recoverySha(canonical),hash(host),shelf?hash(shelf):Promise.resolve(null)]);
  if(!current()||rawSha!==r.source.rawNativeSha256||canSha!==r.source.canonicalSha256)return fail('stale-source');
  if(hostSha!==H.sha||(shelf&&shelfSha!==S.shelfNearSha256))return fail('asset-mismatch');
  const selectedKitCount=r.shelves.reduce((n,x)=>n+x.count,0);
  const roles=r.shelves.flatMap(x=>Array.from({length:x.count},(_,i)=>({bay:x.bay,face:x.face,kitOrdinal:i+1,parentIntentId:x.bay==='body'?r.parentFixtureId:r.linkIntentId,componentIds:['plate','bracket_left','bracket_right'].map(role=>r.linkIntentId+':'+x.bay+':'+x.face+':'+(i+1)+':'+role),topFlMm:null})));
  return {...denied,ok:true as const,state:'catalog-one-link-intent-only' as const,arithmetic:{source:KZ_BOARD_ONE_LINK_SOURCE_V1,parentFixtureId:r.parentFixtureId,linkIntentId:r.linkIntentId,linkSide:r.linkSide,nominalBodyPlusLinkMm:[2426,876,1200] as const,nominalTwoBodiesMm:[2452,876,1200] as const,nominalWidthDeltaMm:-26,bodyLinkSourcePriceExTaxYen:42050,twoBodiesSourcePriceExTaxYen:47760,nominalSourcePriceDeltaExTaxYen:-5710,selectedKitCount,requestedPlateCount:selectedKitCount,requestedBracketCount:selectedKitCount*2,grossPlateAreaMm2:selectedKitCount*1199*405,optionalShelfSourcePriceExTaxYen:selectedKitCount*2880,roles}};
 }catch{return fail('source-unconfirmed');}
}
