import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {buildPlanSvg} from './planSvg';
import {parseDocument} from './storage';
import {buildAtelierDrawingReferenceChainV1} from './atelierDrawingReferenceChainV1';

const PROJECT='fiction-atelier-facility-reference-v1',LEVEL='level_ground',REVISION='2026-12-27T09:40:00.000Z';
const PINS=[
 ['e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42','3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15'],
 ['b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a','9544cdbfabd8c8acb53b452b2de9501005c65b5ffef72b9f47ac11b48680936b'],
] as const;
type Capture=NonNullable<ReturnType<typeof captureCanonicalDocument>>;
const same=(a:Capture|null,b:Capture|null)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
export type AtelierReferenceSourceOriginV1='initial-restoration'|'confirmed-import'|'confirmed-snapshot-restore';
export type AtelierReferenceNativeSourceV1=Readonly<{native:FloorplanDocument;capture:Capture;designText:string;origin:AtelierReferenceSourceOriginV1;epoch:number;rawInput:string|null;revision:string}>;
/** Unlike the neutral walkthrough link, this comparison excludes ONLY the
 * volatile editor serialization timestamp. It retains view settings and every
 * other canonical field. It never rewrites the authentic source revision. */
export function atelierReferenceDesignWithoutUpdatedAtV1(capture:Capture):string|null{
 try{const value=JSON.parse(capture.canonicalText);if(typeof value.updatedAt!=='string')return null;delete value.updatedAt;return JSON.stringify(value);}catch{return null}
}
/** Call only at an actual initial native restoration, approved import, or
 * approved snapshot restoration. No synthetic sample lookup/timestamp rewrite.
 * An imported raw string must independently parse to the supplied native doc. */
export function captureAtelierReferenceNativeSourceV1(doc:FloorplanDocument,origin:AtelierReferenceSourceOriginV1,epoch:number,rawInput?:string):AtelierReferenceNativeSourceV1|null{
 try{
  if(!['initial-restoration','confirmed-import','confirmed-snapshot-restore'].includes(origin)||!Number.isSafeInteger(epoch)||epoch<0||doc?.app!=='floorplan'||doc.version!==4||doc.project.id!==PROJECT||doc.updatedAt!==REVISION||doc.levels.length!==1||doc.levels[0]!.id!==LEVEL)return null;
  if(origin==='confirmed-import'&&(typeof rawInput!=='string'||rawInput.length>2*1024*1024||rawInput.length===0))return null;
  if(origin!=='confirmed-import'&&rawInput!==undefined)return null;
  const capture=captureCanonicalDocument(doc);if(!capture)return null;
  if(rawInput!==undefined){const parsed=parseDocument(rawInput);if(!parsed||!same(capture,captureCanonicalDocument(parsed)))return null;}
  const native=structuredClone(doc),cloned=captureCanonicalDocument(native);
  if(!same(capture,cloned))return null;
  const designText=atelierReferenceDesignWithoutUpdatedAtV1(capture);if(!designText)return null;
  return Object.freeze({native,capture,designText,origin,epoch,rawInput:rawInput??null,revision:doc.updatedAt});
 }catch{return null}
}
export type AtelierReferenceScopeV1=Readonly<{
 source:AtelierReferenceNativeSourceV1|null;liveDocument:FloorplanDocument;
 owner:object;presentOwner:object;replacementEpoch:number;levelId:string;
 levelGeneration:number;modeGeneration:number;interactionMode:'editing'|'viewing';
 viewMode:string;scopeAllowed:boolean;startAllowed:boolean;
}>;
const hold=(issue:string)=>({ok:false as const,issue});
function sourceCurrent(scope:AtelierReferenceScopeV1){
 const source=scope.source;
 if(!source||source.epoch!==scope.replacementEpoch||scope.levelId!==LEVEL||scope.viewMode!=='plan'||!scope.scopeAllowed||!same(source.capture,captureCanonicalDocument(source.native)))return false;
 const live=captureCanonicalDocument(scope.liveDocument);
 return !!live&&atelierReferenceDesignWithoutUpdatedAtV1(live)===source.designText;
}
/** No full action work until source and current design match. The ordinary
 * SVG is independently re-derived from authentic revision and exact-pinned.
 * No UI may report ready based merely on matching project name/ID. */
export async function inspectAtelierReferenceEligibilityV1(scope:AtelierReferenceScopeV1){
 try{
  if(!sourceCurrent(scope)||!scope.source)return hold('source-unconfirmed');
  const source=scope.source;
  const liveBefore=captureCanonicalDocument(scope.liveDocument);
  const canonical=walkthroughSourceCanonicalV1(source.native);if(!canonical)return hold('source-canonical-unconfirmed');
  const c=await recoverySha(canonical),known=PINS.find(p=>p[0]===c);if(!known)return hold('source-canonical-not-pinned');
  const ordinary=buildPlanSvg(structuredClone(source.native),{levelId:LEVEL});
  const o=await recoverySha(ordinary);if(o!==known[1])return hold('source-ordinary-not-pinned');
  const rawSHA=source.rawInput===null?null:await recoverySha(source.rawInput);
  if(!sourceCurrent(scope)||!same(liveBefore,captureCanonicalDocument(scope.liveDocument)))return hold('stale-source');
  return {ok:true as const,sourceCanonicalSHA256:c,sourceOrdinarySHA256:o,expectedFinalSHA256:known[2],revision:source.revision,inputRawSHA256:rawSHA,origin:source.origin};
 }catch{return hold('eligibility-hold')}
}
export function sameAtelierReferenceOwnershipV1(a:AtelierReferenceScopeV1,b:AtelierReferenceScopeV1):boolean{
 return a.source===b.source&&a.liveDocument===b.liveDocument&&a.owner===b.owner&&a.presentOwner===b.presentOwner&&a.replacementEpoch===b.replacementEpoch&&a.levelId===b.levelId&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.interactionMode===b.interactionMode&&a.viewMode===b.viewMode&&b.scopeAllowed;
}
export type AtelierReferenceConsentV1={title:string;message:string;impact:string;recovery:string;tone:'warning';confirmLabel:string};
export type AtelierReferenceRequestOutcomeV1={state:'saved'|'cancelled'|'hold'|'busy';message:string};
type Prepare=typeof buildAtelierDrawingReferenceChainV1;
export function createAtelierReferenceActionControllerV1(deps:{enabled:boolean;readScope:()=>AtelierReferenceScopeV1;stillLive:(scope:AtelierReferenceScopeV1)=>boolean;confirm:(copy:AtelierReferenceConsentV1)=>Promise<boolean>;save:(blob:Blob,filename:string)=>void;prepare?:Prepare}){
 let pending:{cancelled:boolean}|null=null;
 const outcome=(state:AtelierReferenceRequestOutcomeV1['state'],message:string):AtelierReferenceRequestOutcomeV1=>({state,message});
 const request=async():Promise<AtelierReferenceRequestOutcomeV1>=>{
  if(!deps.enabled)return outcome('hold','参考SVGは利用できません');
  if(pending)return outcome('busy','参考SVGを処理中です');
  const expected=deps.readScope(),source=expected.source;
  if(!source||!expected.startAllowed||!expected.scopeAllowed||!deps.stillLive(expected)||!sourceCurrent(expected))return outcome('hold','元の設計を確認できません');
  const capturedLive=captureCanonicalDocument(expected.liveDocument);
  if(!capturedLive)return outcome('hold','現在の設計を確認できません');
  const token={cancelled:false};pending=token;
  const active=()=>pending===token&&!token.cancelled&&sameAtelierReferenceOwnershipV1(expected,deps.readScope())&&deps.stillLive(expected)&&sourceCurrent(expected)&&same(capturedLive,captureCanonicalDocument(expected.liveDocument));
  try{
   const eligible=await inspectAtelierReferenceEligibilityV1(expected);
   if(!eligible.ok||!active())return outcome('hold','元の設計と現在の設計が一致しません');
   if(!deps.readScope().startAllowed)return outcome('hold','他の操作を完了してから再実行してください');
   const accepted=await deps.confirm({title:'日本語参考SVGを書き出しますか？',message:'原本の設計と現在の設計の一致を確認しました。',impact:'現在階の参考SVGのみ保存します（原本更新時刻：'+eligible.revision+'）。',recovery:'通常の書き出し・設計は変更しません。規格適合・施工・申請は未認証です。',tone:'warning',confirmLabel:'参考SVGを書き出す'});
   if(!accepted)return outcome('cancelled','参考SVGをキャンセルしました');
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const prepared=await(deps.prepare??buildAtelierDrawingReferenceChainV1)(source.native,expected.levelId,true);
   if(!active()||!prepared.ok||prepared.sourceCanonicalSHA256!==eligible.sourceCanonicalSHA256||prepared.sourceOrdinarySHA256!==eligible.sourceOrdinarySHA256||prepared.outputSHA256!==eligible.expectedFinalSHA256||prepared.filename!=='ATELIER-FP-01-private-japanese-reference.svg'||prepared.mimeType!=='image/svg+xml'||prepared.publicExport||prepared.physicalAdmission||prepared.jisCertification)return outcome('hold','参考SVGの照合に失敗しました。保存していません');
   if(await recoverySha(prepared.svg)!==eligible.expectedFinalSHA256||!active())return outcome('hold','設計または画面が変わりました。保存していません');
   const blob=new Blob([prepared.svg],{type:prepared.mimeType});
   if(!active())return outcome('hold','設計または画面が変わりました。保存していません');
   deps.save(blob,prepared.filename);
   return outcome('saved','日本語参考SVGを書き出しました（規格・施工未認証）');
  }catch{return outcome('hold','参考SVGを書き出せませんでした')}
  finally{if(pending===token)pending=null}
 };
 return {request,invalidate:()=>{if(pending)pending.cancelled=true;},isPending:()=>pending!==null};
}
