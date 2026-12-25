/** Pure controller state for opt-in reference workspace. No normal document mutation. */
import type {FloorplanDocument,Fixture} from '../types';
import {dimensionReferenceCandidates,createDimensionReferenceSidecar,parseDimensionReferenceSidecar,measureDimensionReferenceSidecar,type ReferenceEntry,type DimensionReferenceSidecar,type ReferenceMeasurement,type ReferenceCandidateKey,type ReferenceResult} from './dimensionReferenceSidecar';
export interface WorkspaceVersion {readonly sidecar:DimensionReferenceSidecar;readonly measured:readonly ReferenceMeasurement[];}
export type WorkspaceHistory=readonly WorkspaceVersion[];
export interface ReferenceDraft {
 readonly candidateKey:ReferenceCandidateKey|'';readonly levelId:string;
 readonly xMm:string;readonly yMm:string;readonly rotationDeg:string;
 readonly comparisonId:string;readonly frameEnabled:boolean;readonly frameX:string;readonly frameY:string;readonly frameW:string;readonly frameD:string;
}
const byKey=()=>dimensionReferenceCandidates();
export const blankReferenceDraft=(levelId:string):ReferenceDraft=>({candidateKey:'',levelId,xMm:'0',yMm:'0',rotationDeg:'0',comparisonId:'',frameEnabled:false,frameX:'0',frameY:'0',frameW:'',frameD:''});
export function draftFromEntry(entry:ReferenceEntry):ReferenceDraft{
 return {candidateKey:entry.candidateKey,levelId:entry.levelId,xMm:String(entry.xMm),yMm:String(entry.yMm),rotationDeg:String(entry.rotationDeg),comparisonId:entry.comparisonFixtureId??'',frameEnabled:!!entry.frameMm,frameX:String(entry.frameMm?.[0]??0),frameY:String(entry.frameMm?.[1]??0),frameW:String(entry.frameMm?.[2]??''),frameD:String(entry.frameMm?.[3]??'')};
}
const parseDecimal=(s:string):number|undefined=>/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s.trim())&&Number.isFinite(Number(s))?Number(s):undefined;
export const nextReferenceId=(entries:readonly ReferenceEntry[])=>{let i=1;while(entries.some(e=>e.id==='ref:r'+i))i++;return 'ref:r'+i;};
export function entryFromDraft(draft:ReferenceDraft,id:string):ReferenceResult<ReferenceEntry>{
 const c=byKey().find(x=>x.candidateKey===draft.candidateKey);
 if(!c)return {ok:false,reason:'unknown-candidate'};
 const xMm=parseDecimal(draft.xMm),yMm=parseDecimal(draft.yMm),rotationDeg=parseDecimal(draft.rotationDeg);
 if(xMm===undefined||yMm===undefined||rotationDeg===undefined)return {ok:false,reason:'invalid-pose'};
 let frameMm:ReferenceEntry['frameMm'];
 if(draft.frameEnabled){const x=parseDecimal(draft.frameX),y=parseDecimal(draft.frameY),w=parseDecimal(draft.frameW),d=parseDecimal(draft.frameD);if(x===undefined||y===undefined||w===undefined||d===undefined)return {ok:false,reason:'invalid-frame'};frameMm=[x,y,w,d];}
 return {ok:true,value:{id,candidateKey:c.candidateKey,nearSha256:c.nearSha256,levelId:draft.levelId,xMm,yMm,rotationDeg,...(draft.comparisonId?{comparisonFixtureId:draft.comparisonId}:{}),...(frameMm?{frameMm}:{})}};
}
export function eligibleComparisonFixtures(doc:Readonly<FloorplanDocument>,levelId:string):readonly Fixture[]{
 return doc.fixtures.filter(f=>f.levelId===levelId&&f.phase!=='demolish'&&f.placementMode==='floor'&&f.height!==undefined&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined&&!doc.fixtures.some(x=>x.supportFixtureId===f.id));
}
/** Only explicit input proposal. Does not add a reference record, move original, or seed anything. */
export function draftAtComparison(draft:ReferenceDraft,doc:Readonly<FloorplanDocument>):ReferenceDraft{
 const f=eligibleComparisonFixtures(doc,draft.levelId).find(x=>x.id===draft.comparisonId);
 return f?{...draft,xMm:String(f.x*1000),yMm:String(f.y*1000),rotationDeg:String(((f.rotation%360)+360)%360)}:draft;
}
export function pilotDraft(doc:Readonly<FloorplanDocument>,candidateKey:ReferenceCandidateKey):ReferenceDraft|null{
 const levelId='level_ground';if(!doc.levels.some(l=>l.id===levelId))return null;
 if(candidateKey==='bw186n'&&doc.project.id==='business-sample-bakery'){
  const f=eligibleComparisonFixtures(doc,levelId).find(x=>x.id==='fixture-bakery-prep'&&x.model==='TRE-WT-180NB'&&x.width===1.8&&x.depth===.6&&x.height===.85);
  if(!f)return null;return draftAtComparison({...blankReferenceDraft(levelId),candidateKey,comparisonId:f.id},doc);
 }
 if(candidateKey==='to500-sa1208'&&doc.project.id==='business-sample-bakery-tre-nb-width-trial'){
  return {...blankReferenceDraft(levelId),candidateKey,xMm:'2800',yMm:'3000',frameEnabled:true,frameX:'2750',frameY:'2975',frameW:'520',frameD:'650'};
 }
 return null;
}
async function measuredVersion(result:ReferenceResult<DimensionReferenceSidecar>,raw:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<WorkspaceVersion>>{
 if(!result.ok)return result;
 const measured=await measureDimensionReferenceSidecar(result.value,raw,doc);return measured.ok?{ok:true,value:{sidecar:result.value,measured:measured.value}}:measured;
}
export async function referenceVersionForEntries(raw:string,doc:Readonly<FloorplanDocument>,entries:unknown):Promise<ReferenceResult<WorkspaceVersion>>{
 return measuredVersion(await createDimensionReferenceSidecar(raw,doc,entries),raw,doc);
}
export async function referenceVersionFromFile(rawSidecar:string,raw:string,doc:Readonly<FloorplanDocument>):Promise<ReferenceResult<WorkspaceVersion>>{
 return measuredVersion(await parseDimensionReferenceSidecar(rawSidecar,raw,doc),raw,doc);
}
export function pushReferenceVersion(history:WorkspaceHistory,next:WorkspaceVersion):WorkspaceHistory{
 if(history.length&&JSON.stringify(history[history.length-1].sidecar)===JSON.stringify(next.sidecar))return history;
 return Object.freeze([...history,next].slice(-21));
}
export const undoReferenceVersion=(history:WorkspaceHistory):WorkspaceHistory=>history.length>1?Object.freeze(history.slice(0,-1)):history;
export function referenceDocumentMatches(raw:string,doc:Readonly<FloorplanDocument>):boolean{try{return JSON.stringify(JSON.parse(raw))===JSON.stringify(doc);}catch{return false;}}
export function referenceFailureLabel(reason:string):string{
 const labels:Readonly<Record<string,string>>={'invalid-base':'基準図面を確認できません。閉じて最新の図面から開き直してください。','base-mismatch':'参照試験の基準図面が一致しません。通常図面・候補とも変更していません。','invalid-sidecar':'寸法参考試験の形式外です。','unknown-candidate':'候補を選択してください。','source-mismatch':'候補の原本識別が一致しません。','invalid-identity':'参照IDが無効または重複しています。','invalid-level':'同じ図面の有効階を選択してください。','invalid-pose':'X・Yと回転を有限の数値で入力し、回転は0以上360未満にしてください。','invalid-comparison':'比較元の同階・床置条件または支持関係を確認してください。','invalid-frame':'参考枠の位置と正の幅・奥行を入力してください。','invalid-footprint':'対象階の外形を確認できません。'};
 return labels[reason]??'参照条件を確認してください。';
}
