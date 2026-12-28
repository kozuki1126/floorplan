/** Pure controller state for opt-in reference workspace. No normal document mutation. */
import type {FloorplanDocument,Fixture} from '../types';
import {planningReferenceStatus} from './planningReservationReference';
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
 if(candidateKey==='hr120b3'&&doc.project.id==='business-sample-ramen-hr120bt-cold-access-trial'){
  // Exact saved/current 17th business-sample lineage, not arbitrary matching model names.
  // Old raw actual price proof and current source differ only in additional hood reference note.
  const pr=doc.project.planningReference;
  if(!pr||pr.origin.sampleId!=='ramen-hr120bt-cold-access-trial'||pr.origin.sourceLevelId!==levelId||
    !['manifest-v1-fnv32-f3273e46-7758','manifest-v1-fnv32-c1fb556d-7864'].includes(pr.origin.sourceVersion)||
    pr.gaps.length!==5||doc.fixtures.length!==22||doc.zones.length!==5||planningReferenceStatus(doc)!=='original-layout'||
    !pr.planningMemos?.some(m=>m.key==='hr120bt-cold-access-trial'&&m.state==='layout-trial-not-fulfillment'&&m.detail.includes('拡張仮枠X200/Y2050 W1400×D750内')))return null;
  const f=eligibleComparisonFixtures(doc,levelId).find(x=>x.id==='fixture-ramen-hr120bt-cold-access-trial-fridge'&&x.manufacturer==='ホシザキ'&&x.model==='HR-120BT'&&x.assetPresetId==='hoshizaki-hr120bt-handle683'&&x.width===1.2&&x.depth===.683&&x.height===1.91&&x.x===.25&&x.y===2.1&&x.rotation===0);
  if(!f)return null;
  return draftAtComparison({...blankReferenceDraft(levelId),candidateKey,comparisonId:f.id,frameEnabled:true,frameX:'200',frameY:'2050',frameW:'1400',frameD:'750'},doc);
 }
 if(candidateKey==='usf120at3'){
  // Same exact original BL040 source/level/frame admission as the prior MRS pilot.
  // Only a draft: X/Y are the closed reference's unrotated rectangle top-left,
  // not the asymmetrically located authored model origin or a normal fixture.
  const old=pilotDraft(doc,'mrs180fwtr2');if(!old)return null;
  const cx=Number(old.frameX)+Number(old.frameW)/2,cy=Number(old.frameY)+Number(old.frameD)/2;
  return {...old,candidateKey,xMm:String(cx-600),yMm:String(cy-367.5)};
 }
 if(candidateKey==='mrs180fwtr2'){
  // Explicit draft only, no new fixture/quantity or silent replacement. Derived from
  // eight exact imported original-layout sources; edited or any variant mismatch is generic manual only.
  const pr=doc.project.planningReference, sample=pr?.origin.sampleId;
  const origins:Readonly<Record<string,readonly [string,number,number,number,'cvs'|'mini']>>={
   'convenience':['manifest-v1-fnv32-216d5a91-8477',30,5,5,'cvs'],
   'convenience-open-chilled-trial':['manifest-v1-fnv32-541cc0b7-11275',39,4,5,'cvs'],
   'convenience-board-gondola-trial':['manifest-v1-fnv32-865d7740-10883',33,4,5,'cvs'],
   'convenience-mrs060-closed-freezer-trial':['manifest-v1-fnv32-4ddd69f1-11961',34,4,5,'cvs'],
   'mini-super':['manifest-v1-fnv32-fd562651-16065',60,9,8,'mini'],
   'mini-super-mpr3-receiving-trial':['manifest-v1-fnv32-dc4acaab-17037',61,9,8,'mini'],
   'mini-super-rcs612n-bagging-trial':['manifest-v1-fnv32-20d2fe7c-18169',63,9,8,'mini'],
   'mini-super-sar-es90fu-island-trial':['manifest-v1-fnv32-990182d5-19351',65,9,8,'mini'],
  };
  const o=sample&&Object.prototype.hasOwnProperty.call(origins,sample)?origins[sample]:undefined;
  if(!pr||!sample||!o||doc.project.id!=='business-sample-'+sample||pr.origin.sourceLevelId!==levelId||
    pr.origin.sourceKind!=='builtin-business-sample'||pr.origin.sourceVersion!==o[0]||doc.fixtures.length!==o[1]||
    pr.gaps.length!==o[2]||doc.zones.length!==o[3]||planningReferenceStatus(doc)!=='original-layout')return null;
  const isCvs=o[4]==='cvs', mm=isCvs?[10900,2550,850,3400]:[13800,4050,3800,1000];
  const fp=isCvs?[12000,10000]:[18000,20000];
  if(pr.origin.originalFootprintMm.some((n,i)=>n!==fp[i]))return null;
  const matches=pr.gaps.filter(g=>g.key===(isCvs?'freezer':'frozen'));
  if(matches.length!==1)return null;const g=matches[0];
  if(g.state!=='unplaced-reference'||g.backlogIds.length!==1||g.backlogIds[0]!=='BL-040'||!g.rectMm||g.rectMm.some((n,i)=>n!==mm[i]))return null;
  // Center a single closed schematic in separate copy of source reference frame.
  // Rotation uses existing sidecar's unrotated top-left origin; not normal placement.
  return {...blankReferenceDraft(levelId),candidateKey,xMm:String(mm[0]+mm[2]/2-900),yMm:String(mm[1]+mm[3]/2-371.75),rotationDeg:isCvs?'90':'0',frameEnabled:true,frameX:String(mm[0]),frameY:String(mm[1]),frameW:String(mm[2]),frameD:String(mm[3])};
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
