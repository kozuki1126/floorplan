/** Pure opt-in dimension-reference sidecar V1. Not a FloorplanDocument, fixture,
 * normal catalog entry, model admission, price record, or export extension.
 * No mutation, browser/storage access, normal registry, or renderer import.
 * All measurements are static modeled envelope references only; real occupancy and
 * installation/safety/loads/clearance remain unverified.
 */
import type { FloorplanDocument, Point } from '../types';
import { fixturePolygon, zonePolygon, polygonInsideProjectFootprint, polygonIntersectionArea, resolveProjectFootprintRegions2D } from './geometry';
import { normalizeProjectFootprintV4 } from './projectFootprintV4';

export const DIMENSION_REFERENCE_SCOPE='dimension-reference-only' as const;
type Mm3=readonly [number,number,number];
type RectMm=readonly [number,number,number,number];
type BoundsMm=readonly [number,number,number,number,number,number];
export type ReferenceCandidateKey='bw186n'|'to500-sa1208'|'hr120b3'|'mrs180fwtr2'|'rsc-d150kh'|'sar-v660k'|'usf120at3';
interface ReferenceCandidateCore {
 readonly candidateKey:ReferenceCandidateKey; readonly maker:string; readonly model:string; readonly sku:string;
 readonly sourceUrl:string; readonly nominalMm:Mm3;
 readonly realOccupiedMm:null; readonly operatingClearanceMm:null; readonly nearSha256:string; readonly nearByteLength:number;
 readonly rawArchiveBlob:string; readonly visual:'HOLD'; readonly adoption:'not-registered'; readonly uncertainty:string;
 /** Optional exact source body dimensions and document evidence, not operating clearance. */
 readonly sourceBodyWdMm?:readonly [number,number]; readonly sourceFamilyPhotoUrl?:string; readonly visualHoldArchive?:string;
 readonly sourceDrawingUrl?:string; readonly sourceCanopyDepthMm?:number;
 /** Manufacturer open drawing dimensions, not an operating clearance or model pose. */
 readonly sourceOpenDrawingDepthMm?:number; readonly sourceOpenDrawingAngleDeg?:number; readonly sourceOpenLateralReferenceMm?:number;
 /** Exact authored local model envelope datum, not an imported or normal-placement anchor. */
 readonly sourceClosedCenterOffsetMm?:readonly [number,number]; readonly sourceOpenDrawingWidthMm?:number;
 readonly sourceAdjustHeightMinMm?:number; readonly sourceAdjustHeightMaxMm?:number;
}
type ReferenceCandidate=ReferenceCandidateCore & (
 {readonly modelPoseStatus?:'assumed-closed';readonly modelClosedBoundsMm:BoundsMm;readonly modelOpenReferenceBoundsMm?:never} |
 {readonly modelPoseStatus:'open-front-empty';readonly modelOpenReferenceBoundsMm:BoundsMm;readonly modelClosedBoundsMm?:never}) & (
 {readonly referencePriceExTaxYen:number;readonly priceObservedJst:string;readonly priceSourceUrl:string} |
 {readonly referencePriceExTaxYen:null;readonly priceObservedJst:null;readonly priceSourceUrl:null});
function freezeCandidate(v:ReferenceCandidate):ReferenceCandidate {
 if(v.modelPoseStatus==='open-front-empty')return Object.freeze({...v,nominalMm:Object.freeze([...v.nominalMm]) as Mm3,modelOpenReferenceBoundsMm:Object.freeze([...v.modelOpenReferenceBoundsMm]) as BoundsMm});
 return Object.freeze({...v,nominalMm:Object.freeze([...v.nominalMm]) as Mm3,modelClosedBoundsMm:Object.freeze([...v.modelClosedBoundsMm]) as BoundsMm});
}
const CATALOG:Readonly<Record<ReferenceCandidateKey,ReferenceCandidate>>=Object.freeze({
 'bw186n':freezeCandidate({candidateKey:'bw186n',maker:'マルゼン',model:'BW-186N',sku:'BW-186N',sourceUrl:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-186N.pdf',nominalMm:[1800,600,800],modelClosedBoundsMm:[-900,-300,0,900,300,800],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'f8c2fb9ffb8c729d5935eb13d9dbdb7e9db9c5556b368d2abc17b47bcff6a054',nearByteLength:165220,rawArchiveBlob:'574859b2f861ca6508dc02902054716c8d6272e3',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:88000,priceObservedJst:'2026-12-26',priceSourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/cooking-table/item-ct_030/',uncertainty:'閉静止原寸参考、仕上・実荷重・支持・衛生・施工未確認。'}),
 'to500-sa1208':freezeCandidate({candidateKey:'to500-sa1208',maker:'スギコ産業株式会社',model:'TO-500',sku:'SA1208 / 000000001458',sourceUrl:'https://shop.sugico.co.jp/view/item/000000001458?category_page_id=all_items',nominalMm:[412,570,700],modelClosedBoundsMm:[-206,-285,0,206,285,700],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'bde6578e3ade014f085294b8fc447cd4b3b6fde2e1caba183f38cd56897f8781',nearByteLength:91656,rawArchiveBlob:'96ba970f53a6d48135dbe534d90d76adc72764ef',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:190000,priceObservedJst:'2026-12-26',priceSourceUrl:'https://sugico.co.jp/wp/wp-content/uploads/2025/02/HCJ2025-3.pdf#page=7',uncertainty:'閉空モデル参考。実最大・蓋開閉・旋回・容量・支持・荷重・衛生・施工未確認。'}),
 'hr120b3':freezeCandidate({candidateKey:'hr120b3',maker:'ホシザキ',model:'HR-120B3',sku:'HR-120B3',sourceUrl:'https://www.epoch88.com/wp-content/item_spec/HR-120B3.pdf',nominalMm:[1200,800,1910],modelClosedBoundsMm:[-600,-433,0,600,400,1910],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'b2f688dcf495dad59ec294c2b1170a976dc2bd3670deb1980c1e6ba090c6719c',nearByteLength:121992,rawArchiveBlob:'e68e83693de44b8d5ee356b0fef6b45f5f64f4f2',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:1463000,priceObservedJst:'2026-12-26',priceSourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-1203/',uncertainty:'メーカー図 D38981（2024.09.30、販売店掲載）公称奥行800＋固定閉取手33mm。薄型HR-120BTとは別SKU（三相／単相も別）。開扉図のW1316・D1341は資料値のみで動作未実装。実最大占有・冷却・電源適合・作業保守・荷重・衛生・施工未確認。'}),
 'mrs180fwtr2':freezeCandidate({candidateKey:'mrs180fwtr2',maker:'フクシマガリレイ株式会社',model:'MRS-180FWTR2',sku:'MRS-180FWTR2',sourceUrl:'https://www.galilei.co.jp/Files/siyozu/MRS-180FWTR2.pdf',nominalMm:[1800,650,1900],modelClosedBoundsMm:[-900,-371.75,0,900,371.75,1900],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'90bd5b655836c3067990709b69d5b315ff2a25b9acbb9f6273d808054c57143d',nearByteLength:166344,rawArchiveBlob:'2ff2b5955f86133b05d855fa7b2ca0b0e2ed5916',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:2314000,priceObservedJst:'2026-12-26',priceSourceUrl:'https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=50&tyubunrui_id=5',sourceOpenDrawingDepthMm:1262,sourceOpenDrawingAngleDeg:110,sourceOpenLateralReferenceMm:227,sourceAdjustHeightMinMm:1895,sourceAdjustHeightMaxMm:1910,uncertainty:'メーカー図2025.03.28。閉奥行743.5＝本体600＋後部50＋取手93.5。3扉・18棚板の閉静止近似。開図・調整高は資料値、動作未実装。低背MRS-060FWSR2-15とは別型番。光学・実占有・冷却・電源・支持・荷重・施工未確認。'}),
 'rsc-d150kh':freezeCandidate({candidateKey:'rsc-d150kh',maker:'三洋スーパースタンド株式会社',model:'RSC-D150KH',sku:'RSC-D150KH',sourceUrl:'https://www.sanyoss.jp/products/register/checker/checker-register/sliding-doors.html',nominalMm:[1500,450,800],modelClosedBoundsMm:[-750,-225,0,750,225,800],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'dfe036fb4d7de71b1fa54f4901d930d830d08e3e697fc96a77bbfb3e5c6b976d',nearByteLength:44720,rawArchiveBlob:'fb7078f90e8b27f42db6d87aeb65d76026de0897',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:null,priceObservedJst:null,priceSourceUrl:null,modelPoseStatus:'assumed-closed',sourceBodyWdMm:Object.freeze([1460,410] as const),sourceFamilyPhotoUrl:'https://www.sanyo-asco.co.jp/shopping/catalog/img/pdf/catalog-vol2_P213-P233-around-regi-juki.pdf#page=4',visualHoldArchive:'0e384651b8c50de19e4af8c0ce05606a2aeeb9c7',uncertainty:'公称1500×450×800、胴1460×410は資料値。系列写真は部分開、閉姿勢・戸・引手・棚・背面・仕上げは推定。実占有・開閉・支持・荷重・衛生・施工・価格未確認。'}),
 'sar-v660k':freezeCandidate({candidateKey:'sar-v660k',maker:'パナソニック',model:'SAR-V660K',sku:'SAR-V660K',sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-V660K',nominalMm:[1790,650,1650],modelOpenReferenceBoundsMm:[-895,-345,0,895,325,1650],realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'c6319f8f308f9bb9d8c1b6ff427b16ec5f8e3eb190a244e28fc1193fb4d2b615',nearByteLength:238060,rawArchiveBlob:'af5444fdc04235c3f0e80179d2e22cb436a13185',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:null,priceObservedJst:null,priceSourceUrl:null,modelPoseStatus:'open-front-empty',sourceBodyWdMm:Object.freeze([1790,650] as const),sourceDrawingUrl:'https://www.epoch88.com/wp-content/item_spec/SAR-V660K.pdf',sourceCanopyDepthMm:670,visualHoldArchive:'cd70bc8b9df3f15ef3d68760790a6f6c036ff6d2',uncertainty:'メーカー公称D650、2018.03.08図の上部D670（＋20mm）を前面開放・空・消灯の静止モデル外形に反映。上棚左右5組10枚＋下デッキ、商品表記6段とは区別、可動未実装。実最大占有・冷却・透明材光学・電源・保守・支持・荷重・施工・価格未確認。'}),
 'usf120at3':freezeCandidate({candidateKey:'usf120at3',maker:'ホシザキ株式会社',model:'USF-120AT3',sku:'USF-120AT3',sourceUrl:'https://www.hoshizaki.co.jp/p/rs/usf-120t3/',sourceDrawingUrl:'https://www.hoshizaki.co.jp/dimensions/USF-120AT3_D20135.PDF',nominalMm:[1200,700,1945],modelClosedBoundsMm:[-600,-385,0,600,350,1945],sourceClosedCenterOffsetMm:Object.freeze([0,-17.5] as const),realOccupiedMm:null,operatingClearanceMm:null,nearSha256:'19de81c854d25ee4f95e26ec0ae2dd494fae48507170d57a759c7947d645b9b7',nearByteLength:279432,rawArchiveBlob:'4d6999e8c934958373913c305ab74237eb9a6691',visualHoldArchive:'2de14f5932339541b76cbdfeb72a306983ff4895',visual:'HOLD',adoption:'not-registered',referencePriceExTaxYen:null,priceObservedJst:null,priceSourceUrl:null,sourceOpenDrawingWidthMm:1222,sourceOpenDrawingDepthMm:1246,sourceOpenLateralReferenceMm:11,sourceAdjustHeightMinMm:1945,sourceAdjustHeightMaxMm:1975,uncertainty:'メーカー図 D20135（2018.02.28）。公称D700＝本体650＋後部50、閉モデル取手＋35でD735。左右棚網8枚＋底網2、閉静止OFFモデル。ガラス厚・光学、開扉、調整高、実占有・保守・施工未確認。メーカー資料：単相と三相の2電源が必要。アイスクリームは専用冷凍庫。価格資料は本寸法参考に取り込みません。'}),
});
export function dimensionReferenceCandidates():readonly ReferenceCandidate[] {return Object.freeze(Object.values(CATALOG));}
export interface ReferenceEntry {
 readonly id:string; readonly candidateKey:ReferenceCandidateKey; readonly nearSha256:string; readonly levelId:string;
 readonly xMm:number; readonly yMm:number; readonly rotationDeg:number;
 /** A comparison ID only. Never removes/hides/replaces the normal fixture. */
 readonly comparisonFixtureId?:string;
 /** Conceptual separate frame, not a normal gap or actual clearance. */
 readonly frameMm?:RectMm;
}
export interface DimensionReferenceSidecar {
 readonly app:'floorplan-dimension-reference';
 readonly schemaVersion:1;
 readonly scope:typeof DIMENSION_REFERENCE_SCOPE;
 readonly base:{readonly projectId:string;readonly documentVersion:4;readonly rawSha256:string};
 readonly entries:readonly ReferenceEntry[];
}
type FailReason='invalid-base'|'invalid-sidecar'|'base-mismatch'|'unknown-candidate'|'source-mismatch'|'invalid-identity'|'invalid-level'|'invalid-pose'|'invalid-comparison'|'invalid-frame'|'invalid-footprint';
export interface ReferenceFailure {readonly ok:false;readonly reason:FailReason;}
export type ReferenceResult<T>={readonly ok:true;readonly value:T}|ReferenceFailure;
const fail=(reason:FailReason):ReferenceFailure=>({ok:false,reason});
const ok=<T>(value:T):ReferenceResult<T>=>({ok:true,value});
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const keys=(v:Record<string,unknown>,allowed:readonly string[],required:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k))&&required.every(k=>Object.prototype.hasOwnProperty.call(v,k));
const unique=(items:readonly string[])=>items.every(x=>typeof x==='string'&&x.trim().length>0)&&new Set(items).size===items.length;
const bounded=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=10_000_000;
const positive=(v:unknown):v is number=>bounded(v)&&v>0;
const hashPattern=/^[0-9a-f]{64}$/;
const referenceIdPattern=/^ref:[a-z0-9][a-z0-9_-]{0,63}$/;
const knownKey=(v:unknown):v is ReferenceCandidateKey=>typeof v==='string'&&Object.prototype.hasOwnProperty.call(CATALOG,v);
function validBaseGeometry(doc:Readonly<FloorplanDocument>):boolean {
 if(doc.app!=='floorplan'||doc.version!==4||typeof doc.project?.id!=='string'||!doc.project.id.trim()||!Array.isArray(doc.levels)||!Array.isArray(doc.fixtures)||!Array.isArray(doc.obstacles)||!Array.isArray(doc.zones))return false;
 if(!positive(doc.project.frontage)||!positive(doc.project.depth)||!normalizeProjectFootprintV4(doc.project).ok)return false;
 if(!unique(doc.levels.map(l=>l.id))||!unique(doc.fixtures.map(f=>f.id))||!unique(doc.obstacles.map(f=>f.id))||!unique(doc.zones.map(f=>f.id)))return false;
 const levelIds=new Set(doc.levels.map(l=>l.id));
 const validRect=(r:{x:number;y:number;width:number;depth:number;levelId:string})=>levelIds.has(r.levelId)&&[r.x,r.y].every(v=>bounded(v)&&bounded(v*1000))&&positive(r.width)&&positive(r.width*1000)&&positive(r.depth)&&positive(r.depth*1000);
 if(!doc.levels.every(l=>bounded(l.elevation)&&bounded(l.elevation*1000)&&positive(l.height)&&positive(l.height*1000)))return false;
 if(!doc.fixtures.every(f=>validRect(f)&&bounded(f.rotation)&&(f.height===undefined||positive(f.height)&&positive(f.height*1000))))return false;
 if(!doc.obstacles.every(validRect)||!doc.zones.every(z=>validRect(z)&&(!z.polygon||(z.polygon.length>=3&&z.polygon.every(p=>bounded(p.x)&&bounded(p.y)&&bounded(p.x*1000)&&bounded(p.y*1000))))))return false;
 const pr=doc.project.planningReference;
 if(pr&&(!levelIds.has(pr.origin.sourceLevelId)||!unique(pr.gaps.map(g=>g.key))||!pr.gaps.every(g=>!g.rectMm||g.rectMm.length===4&&bounded(g.rectMm[0])&&bounded(g.rectMm[1])&&positive(g.rectMm[2])&&positive(g.rectMm[3]))))return false;
 return true;
}
async function bindBase(raw:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<DimensionReferenceSidecar['base']>>{
 try{
  // Exact raw bytes bound to the caller's current normalized document, not a supplied SHA.
  // If parser/serializer representations differ, caller must produce fresh exact
  // current-document JSON; never silently rebase or normalize a stale sidecar.
  if(typeof raw!=='string'||raw.length>16_000_000||!validBaseGeometry(doc))return fail('invalid-base');
  const canonical=JSON.stringify(JSON.parse(raw));if(canonical!==JSON.stringify(doc))return fail('invalid-base');
  if(!globalThis.crypto?.subtle)return fail('invalid-base');
  const digest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
  if(canonical!==JSON.stringify(doc))return fail('invalid-base');
  return ok(Object.freeze({projectId:doc.project.id,documentVersion:4 as const,rawSha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}));
 }catch{return fail('invalid-base');}
}
function validateEntries(entries:unknown,doc:Readonly<FloorplanDocument>):ReferenceResult<readonly ReferenceEntry[]> {
 if(!Array.isArray(entries)||entries.length>20)return fail('invalid-sidecar');
 const seen=new Set<string>(),comparisons=new Set<string>(),out:ReferenceEntry[]=[];
 for(const v of entries){
  if(!record(v)||!keys(v,['id','candidateKey','nearSha256','levelId','xMm','yMm','rotationDeg','comparisonFixtureId','frameMm'],['id','candidateKey','nearSha256','levelId','xMm','yMm','rotationDeg']))return fail('invalid-sidecar');
  if(typeof v.id!=='string'||!referenceIdPattern.test(v.id)||seen.has(v.id)||doc.fixtures.some(f=>f.id===v.id))return fail('invalid-identity');
  seen.add(v.id);
  if(!knownKey(v.candidateKey))return fail('unknown-candidate');
  const c=CATALOG[v.candidateKey];
  if(v.nearSha256!==c.nearSha256)return fail('source-mismatch');
  if(typeof v.levelId!=='string'||doc.levels.filter(l=>l.id===v.levelId).length!==1)return fail('invalid-level');
  if(!bounded(v.xMm)||!bounded(v.yMm)||!bounded(v.rotationDeg)||v.rotationDeg<0||v.rotationDeg>=360)return fail('invalid-pose');
  if(!resolveProjectFootprintRegions2D(doc.project,v.levelId).ok)return fail('invalid-footprint');
  let comparisonFixtureId:string|undefined;
  if(Object.prototype.hasOwnProperty.call(v,'comparisonFixtureId')){
   if(typeof v.comparisonFixtureId!=='string'||!v.comparisonFixtureId.trim()||comparisons.has(v.comparisonFixtureId))return fail('invalid-comparison');
   const t=doc.fixtures.filter(f=>f.id===v.comparisonFixtureId);
   if(t.length!==1||t[0].levelId!==v.levelId||t[0].phase==='demolish'||t[0].placementMode!=='floor'||t[0].supportFixtureId!==undefined||t[0].hostWallId!==undefined||t[0].hostWallSide!==undefined||t[0].wallMountBaseElevation!==undefined||t[0].height===undefined||doc.fixtures.some(f=>f.supportFixtureId===v.comparisonFixtureId))return fail('invalid-comparison');
   comparisonFixtureId=v.comparisonFixtureId;comparisons.add(comparisonFixtureId);
  }
  let frameMm:RectMm|undefined;
  if(Object.prototype.hasOwnProperty.call(v,'frameMm')){
   if(!Array.isArray(v.frameMm)||v.frameMm.length!==4||!bounded(v.frameMm[0])||!bounded(v.frameMm[1])||!positive(v.frameMm[2])||!positive(v.frameMm[3]))return fail('invalid-frame');
   frameMm=Object.freeze([v.frameMm[0],v.frameMm[1],v.frameMm[2],v.frameMm[3]]);
  }
  out.push(Object.freeze({id:v.id,candidateKey:v.candidateKey,nearSha256:c.nearSha256,levelId:v.levelId,xMm:v.xMm,yMm:v.yMm,rotationDeg:v.rotationDeg,...(comparisonFixtureId!==undefined?{comparisonFixtureId}:{}),...(frameMm?{frameMm}:{})}));
 }
 return ok(Object.freeze(out));
}
export async function createDimensionReferenceSidecar(rawBase:string,doc:Readonly<FloorplanDocument>,entries:unknown):Promise<ReferenceResult<DimensionReferenceSidecar>>{
 const base=await bindBase(rawBase,doc);if(!base.ok)return base;
 try{const valid=validateEntries(entries,doc);if(!valid.ok)return valid;
 return ok(Object.freeze({app:'floorplan-dimension-reference' as const,schemaVersion:1 as const,scope:DIMENSION_REFERENCE_SCOPE,base:base.value,entries:valid.value}));}catch{return fail('invalid-sidecar');}
}
export async function parseDimensionReferenceSidecar(rawSidecar:string,rawBase:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<DimensionReferenceSidecar>>{
 try{
  if(typeof rawSidecar!=='string'||rawSidecar.length>256_000)return fail('invalid-sidecar');
  const v:unknown=JSON.parse(rawSidecar);
  if(!record(v)||!keys(v,['app','schemaVersion','scope','base','entries'],['app','schemaVersion','scope','base','entries'])||v.app!=='floorplan-dimension-reference'||v.schemaVersion!==1||v.scope!==DIMENSION_REFERENCE_SCOPE||!record(v.base)||!keys(v.base,['projectId','documentVersion','rawSha256'],['projectId','documentVersion','rawSha256'])||typeof v.base.projectId!=='string'||v.base.documentVersion!==4||typeof v.base.rawSha256!=='string'||!hashPattern.test(v.base.rawSha256))return fail('invalid-sidecar');
  const base=await bindBase(rawBase,doc);if(!base.ok)return base;
  if(base.value.projectId!==v.base.projectId||base.value.rawSha256!==v.base.rawSha256)return fail('base-mismatch');
  const valid=validateEntries(v.entries,doc);if(!valid.ok)return valid;
  return ok(Object.freeze({app:'floorplan-dimension-reference' as const,schemaVersion:1 as const,scope:DIMENSION_REFERENCE_SCOPE,base:base.value,entries:valid.value}));
 }catch{return fail('invalid-sidecar');}
}
export async function exportDimensionReferenceSidecar(sidecar:unknown,rawBase:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<string>>{
 // Separate sidecar JSON only. Never call normal project/export routines.
 try{const checked=await parseDimensionReferenceSidecar(JSON.stringify(sidecar),rawBase,doc);return checked.ok?ok(JSON.stringify(checked.value,null,2)):checked;}catch{return fail('invalid-sidecar');}
}
interface ReferenceAabbMm {readonly minX:number;readonly minY:number;readonly maxX:number;readonly maxY:number;}
interface ReferenceOverlap {
 readonly kind:'fixture'|'obstacle'|'zone'|'gap-reference'|'reference';readonly id:string;readonly aabbPositiveAreaMm2:number;
 readonly polygonPositiveAreaMm2:number;readonly relation:'comparison-original'|'other-geometry'|'descriptive-zone'|'unplaced-gap-reference'|'other-reference';
}
const areaToleranceMm2=.001; // numerical classification only, not clearance.
const boundMm=(p:Point[]):ReferenceAabbMm=>({minX:Math.min(...p.map(q=>q.x))*1000,minY:Math.min(...p.map(q=>q.y))*1000,maxX:Math.max(...p.map(q=>q.x))*1000,maxY:Math.max(...p.map(q=>q.y))*1000});
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
export const modelSize=(c:ReferenceCandidate):Mm3=>{const b=c.modelPoseStatus==='open-front-empty'?c.modelOpenReferenceBoundsMm:c.modelClosedBoundsMm;return [b[3]-b[0],b[4]-b[1],b[5]-b[2]];};
function projected(e:ReferenceEntry):Point[]{
 const [w,d]=modelSize(CATALOG[e.candidateKey]);const cx=(e.xMm+w/2)/1000,cy=(e.yMm+d/2)/1000,a=e.rotationDeg*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 return rect(-w/2000,-d/2000,w/1000,d/1000).map(p=>({x:cx+p.x*cs-p.y*sn,y:cy+p.x*sn+p.y*cs}));
}
function overlap(p:Point[],q:Point[],kind:ReferenceOverlap['kind'],id:string,relation:ReferenceOverlap['relation']):ReferenceOverlap|undefined{
 const a=boundMm(p),b=boundMm(q);const broad=Math.max(0,Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX))*Math.max(0,Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY));
 if(broad<=areaToleranceMm2)return undefined;
 const area=polygonIntersectionArea(p,q)*1_000_000;
 if(!Number.isFinite(area))throw Error('invalid polygon area');
 return {kind,id,aabbPositiveAreaMm2:broad,polygonPositiveAreaMm2:area>areaToleranceMm2?area:0,relation};
}
interface ReferenceMeasurementCore {
 readonly id:string;readonly candidate:ReferenceCandidate;readonly levelId:string;readonly flBottomMm:0;readonly flTopMm:number;
 readonly aabbMm:ReferenceAabbMm;readonly polygonMm:readonly {x:number;y:number}[];
 readonly footprint:'inside-reference'|'outside-reference';readonly overlaps:readonly ReferenceOverlap[];
 readonly frame?:{readonly sizeResidualMm:readonly [number,number];readonly sideResidualMm:readonly [number,number,number,number];readonly containsAabb:boolean;readonly scope:'conceptual-frame-not-clearance'};
 /** USF only: illustrated open-drawing envelope arithmetic on exact quarter turns, not a sweep or a placed shape. */
 readonly sourceOpenEnvelopeArithmetic?:{readonly rotatedSizeMm:readonly [number,number];readonly frameResidualMm:readonly [number,number];readonly scope:'illustrated-open-envelope-not-clearance'};
 readonly comparison?:{readonly originalFixtureId:string;readonly originalMaker:string|null;readonly originalModel:string|null;readonly originalMm:Mm3;readonly deltaMm:Mm3;readonly originalUserUnitCostYen:number|null;readonly existingManufacturerReferencePrice:null;readonly scope:'comparison-only-not-substitution'};
 readonly sourceRoutes:'not-materialized-in-project'|'unverified-extra-route-data';readonly checksExcluded:readonly string[];
 readonly candidateReferencePrice:{readonly yen:number;readonly dateJst:string;readonly sourceUrl:string;readonly scope:'manufacturer-ex-tax-reference-not-budget'}|{readonly yen:null;readonly dateJst:null;readonly sourceUrl:null;readonly scope:'unknown-not-budget'};
 readonly fulfillment:false;readonly physicalCertification:false;readonly defaultExport:false;
}
export type ReferenceMeasurement=ReferenceMeasurementCore & ({readonly modelClosedMm:Mm3;readonly modelOpenReferenceMm?:never}|{readonly modelClosedMm?:never;readonly modelOpenReferenceMm:Mm3});
export async function measureDimensionReferenceSidecar(sidecar:unknown,rawBase:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<readonly ReferenceMeasurement[]>>{
 try {
  const checked=await parseDimensionReferenceSidecar(JSON.stringify(sidecar),rawBase,doc);if(!checked.ok)return checked;
  if(JSON.stringify(JSON.parse(rawBase))!==JSON.stringify(doc))return fail('invalid-base');
  const entries=checked.value.entries;
  return ok(entries.map(e=>{
   const c=CATALOG[e.candidateKey],m=modelSize(c),p=projected(e),aabb=boundMm(p),hits:ReferenceOverlap[]=[];
   const add=(q:Point[],kind:ReferenceOverlap['kind'],id:string,relation:ReferenceOverlap['relation'])=>{const h=overlap(p,q,kind,id,relation);if(h)hits.push(h);};
   doc.fixtures.filter(f=>f.levelId===e.levelId&&f.phase!=='demolish').forEach(f=>add(fixturePolygon(f),'fixture',f.id,f.id===e.comparisonFixtureId?'comparison-original':'other-geometry'));
   doc.obstacles.filter(o=>o.levelId===e.levelId).forEach(o=>add(rect(o.x,o.y,o.width,o.depth),'obstacle',o.id,'other-geometry'));
   doc.zones.filter(z=>z.levelId===e.levelId).forEach(z=>add(zonePolygon(z),'zone',z.id,'descriptive-zone'));
   const pr=doc.project.planningReference;
   if(pr?.origin.sourceLevelId===e.levelId)pr.gaps.forEach(g=>{if(g.rectMm)add(rect(g.rectMm[0]/1000,g.rectMm[1]/1000,g.rectMm[2]/1000,g.rectMm[3]/1000),'gap-reference',g.key,'unplaced-gap-reference');});
   entries.filter(o=>o!==e&&o.levelId===e.levelId).forEach(o=>add(projected(o),'reference',o.id,'other-reference'));
   const target=e.comparisonFixtureId?doc.fixtures.find(f=>f.id===e.comparisonFixtureId):undefined;
   const comparison=target&&target.height!==undefined?{
    originalFixtureId:target.id,originalMaker:target.manufacturer??null,originalModel:target.model??null,
    originalMm:[target.width*1000,target.depth*1000,target.height*1000] as Mm3,
    deltaMm:[m[0]-target.width*1000,m[1]-target.depth*1000,m[2]-target.height*1000] as Mm3,
    originalUserUnitCostYen:typeof target.unitCostYen==='number'&&Number.isFinite(target.unitCostYen)&&target.unitCostYen>=0?target.unitCostYen:null,
    existingManufacturerReferencePrice:null,scope:'comparison-only-not-substitution' as const,
   }:undefined;
   const frame=e.frameMm?{sizeResidualMm:[e.frameMm[2]-(aabb.maxX-aabb.minX),e.frameMm[3]-(aabb.maxY-aabb.minY)] as const,sideResidualMm:[aabb.minX-e.frameMm[0],e.frameMm[0]+e.frameMm[2]-aabb.maxX,aabb.minY-e.frameMm[1],e.frameMm[1]+e.frameMm[3]-aabb.maxY] as const,containsAabb:aabb.minX>=e.frameMm[0]-.001&&aabb.maxX<=e.frameMm[0]+e.frameMm[2]+.001&&aabb.minY>=e.frameMm[1]-.001&&aabb.maxY<=e.frameMm[1]+e.frameMm[3]+.001,scope:'conceptual-frame-not-clearance' as const}:undefined;
   const usfOpenSize=c.candidateKey==='usf120at3'&&e.frameMm&&e.rotationDeg%90===0?(e.rotationDeg%180===90?[c.sourceOpenDrawingDepthMm!,c.sourceOpenDrawingWidthMm!] as const:[c.sourceOpenDrawingWidthMm!,c.sourceOpenDrawingDepthMm!] as const):undefined;
   const sourceOpenEnvelopeArithmetic=usfOpenSize&&e.frameMm?{rotatedSizeMm:usfOpenSize,frameResidualMm:[e.frameMm[2]-usfOpenSize[0],e.frameMm[3]-usfOpenSize[1]] as const,scope:'illustrated-open-envelope-not-clearance' as const}:undefined;
   // Uses validated v4 authoritative per-level footprint or explicit legacy shell;
   // invalid v4 is rejected above. Tiny numerical tolerance only.
   return {id:e.id,candidate:c,levelId:e.levelId,flBottomMm:0 as const,flTopMm:m[2],...(c.modelPoseStatus==='open-front-empty'?{modelOpenReferenceMm:m}:{modelClosedMm:m}),aabbMm:aabb,polygonMm:p.map(q=>({x:q.x*1000,y:q.y*1000})),footprint:polygonInsideProjectFootprint(p,doc.project,e.levelId,.000001)?'inside-reference':'outside-reference',overlaps:hits,...(frame?{frame}:{}),...(sourceOpenEnvelopeArithmetic?{sourceOpenEnvelopeArithmetic}:{}),...(comparison?{comparison}:{}),sourceRoutes:pr&&Object.prototype.hasOwnProperty.call(pr,'routes')?'unverified-extra-route-data':'not-materialized-in-project',checksExcluded:['walls/openings','vertical clearance/storey','fixture/service/access working envelopes','actual route/egress','support/load/operation/installation'],candidateReferencePrice:c.referencePriceExTaxYen===null?{yen:null,dateJst:null,sourceUrl:null,scope:'unknown-not-budget'}:{yen:c.referencePriceExTaxYen,dateJst:c.priceObservedJst,sourceUrl:c.priceSourceUrl,scope:'manufacturer-ex-tax-reference-not-budget'},fulfillment:false,physicalCertification:false,defaultExport:false} satisfies ReferenceMeasurement;
  }));
 }catch{return fail('invalid-base');}
}
