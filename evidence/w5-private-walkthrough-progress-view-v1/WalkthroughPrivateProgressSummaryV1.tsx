import type {WalkthroughSidecarRecord} from '../lib/walkthroughSidecarSessionV1';
/**
 * Presentation-only proposal. Not mounted and no offline receipt parser here.
 * A future private adapter must independently verify the exact queue artifact
 * and rebind it to the CURRENT successful ZIP lease; JSON fields alone are not trust.
 */
export type PrivateWalkthroughPackageWitnessV1=Readonly<{
 ownerEpoch:number;acceptedRecord:WalkthroughSidecarRecord;
 projectId:string;sourceSha256:string;archiveSha256:string;sceneSha256:string;sidecarSha256:string;
}>;
export type VerifiedPrivateWalkthroughQueueViewV1=Readonly<{
 /** Referential binding to the current, ephemeral successful package witness.
  * This object is minted by the future verified adapter, never exported/imported as authority. */
 witness:PrivateWalkthroughPackageWitnessV1;
 queueSha256:string;jobFingerprintSha256:string;referenceBindingSha256:string;
 projectId:string;sourceSha256:string;archiveSha256:string;sceneSha256:string;sidecarSha256:string;
 declaredSlots:number;pendingUnrendered:number;stagedOriginalPreviewOnly:number;
 acceptedFrames:null;renderedFrames:null;stationaryHoldImageReuseCredit:0;
 frameDispatchAllowed:false;videoAdmission:false;cancelled:boolean;
}>;
type Props=Readonly<{
 /** Use the already-existing PRIVATE_W5_ENABLED_V4, not a new feature flag. */
 enabled:boolean;ownerEpoch:number;record:WalkthroughSidecarRecord|null;
 witness?:PrivateWalkthroughPackageWitnessV1|null;
 verifiedQueue?:VerifiedPrivateWalkthroughQueueViewV1|null;
}>;
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const int=(x:unknown,lo:number,hi:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=lo&&x<=hi;
/** Plan-only count, no renderer progress credit. Exact duration grid validated by existing sidecar. */
export function privateWalkthroughPlannedFramesV1(record:WalkthroughSidecarRecord|null):number|null{
 if(!record||record.sourceState!=='current'||record.rendererAdmission!==false)return null;
 const fps=record.plan.frameRate;
 if(!int(fps,1,60))return null;
 let count=0,ticks=0;
 for(const shot of record.plan.shots){
  const ms=Math.round(shot.durationSeconds*1000);
  if(!int(ms,1,600000)||Math.abs(shot.durationSeconds*1000-ms)>1e-6||ms*fps%1000!==0)return null;
  ticks+=ms;count+=ms*fps/1000;
 }
 return ticks===Math.round(record.durationSeconds*1000)&&int(count,1,36000)?count:null;
}
export function privateWalkthroughStatusReadoutV1(p:Props){
 const planned=privateWalkthroughPlannedFramesV1(p.record);
 if(!p.enabled||planned===null||!p.record)return null;
 const w=p.witness,q=p.verifiedQueue;
 // The same committed record/owner and exact ZIP witness must still be live.
 // No matching by project/title alone and no stale plan count reuse.
 const source=p.record.plan.source;
 const current=!!w&&w.acceptedRecord===p.record&&w.ownerEpoch===p.ownerEpoch&&int(w.ownerEpoch,0,Number.MAX_SAFE_INTEGER)
  &&w.projectId===source.projectId&&w.sourceSha256===source.sha256
  &&hash(w.archiveSha256)&&hash(w.sceneSha256)&&hash(w.sidecarSha256);
 const matched=current&&!!q&&q.witness===w&&q.projectId===w!.projectId&&q.sourceSha256===w!.sourceSha256
  &&q.archiveSha256===w!.archiveSha256&&q.sceneSha256===w!.sceneSha256&&q.sidecarSha256===w!.sidecarSha256
  &&hash(q.queueSha256)&&hash(q.jobFingerprintSha256)&&hash(q.referenceBindingSha256)
  &&q.declaredSlots===planned&&int(q.pendingUnrendered,0,planned)&&int(q.stagedOriginalPreviewOnly,0,planned)
  &&q.pendingUnrendered+q.stagedOriginalPreviewOnly===planned
  &&q.acceptedFrames===null&&q.renderedFrames===null&&q.stationaryHoldImageReuseCredit===0
  &&q.frameDispatchAllowed===false&&q.videoAdmission===false&&typeof q.cancelled==='boolean';
 return {planned,pending:matched?q!.pendingUnrendered:null,originalPreview:matched?q!.stagedOriginalPreviewOnly:null,
  kind:matched?(q!.cancelled?'cancelled-reference':'matched-reference'):'unverified-progress'} as const;
}
/** No interactive control or progressbar: these are diagnostic counts, not
 * rendered/accepted/video percentages. Candidate only, not currently mounted. */
export function WalkthroughPrivateProgressSummaryV1(p:Props){
 const v=privateWalkthroughStatusReadoutV1(p);if(!v)return null;
 return <section data-role="private-w5-reference-progress-v1" aria-label="動画制作状況（参考資料）" data-status={v.kind}>
  <dl style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6,margin:0}}>
   <div><dt>予定</dt><dd style={{margin:0,fontVariantNumeric:'tabular-nums'}}>{v.planned}</dd></div>
   <div><dt>未生成</dt><dd style={{margin:0,fontVariantNumeric:'tabular-nums'}}>{v.pending??'—'}</dd></div>
   <div><dt>元画像プレビュー</dt><dd style={{margin:0,fontVariantNumeric:'tabular-nums'}}>{v.originalPreview??'—'}</dd></div>
  </dl>
  <p className="hint" role="status">{v.kind==='unverified-progress'?'進捗未照合。':v.kind==='cancelled-reference'?'中止記録・元画像参照のみ。':'照合済み参考資料・元画像は最終動画に未採用。'}動画生成・レンダリング実行は未対応。</p>
 </section>;
}
