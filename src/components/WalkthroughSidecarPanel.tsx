import {useRef,useState} from 'react';
import {canUseWalkthroughSidecarScope,reconcileWalkthroughSidecarSession,type SidecarOwner,type WalkthroughSidecarIssue,type WalkthroughSidecarRecord,type WalkthroughSidecarScope,type WalkthroughSidecarSession} from '../lib/walkthroughSidecarSessionV1';
import {WalkthroughShotInspector} from './WalkthroughShotInspector';
import type {WalkthroughExistingShotApplyResultV1,WalkthroughExistingShotEditV1} from '../lib/walkthroughShotInspectorV1';
import './WalkthroughSidecarPanel.css';

type Props={
 scope:WalkthroughSidecarScope;owner:SidecarOwner;session:WalkthroughSidecarSession;
 /** Parent owns pending generation/epoch, no file/source mutation here. */
 pending:boolean;notice?:WalkthroughSidecarIssue|'saved'|'cleared'|'applied';
 onLoad:(file:File)=>void;onSave:()=>void;onClear:()=>void;onApplyEdit?:(expected:WalkthroughSidecarRecord,action:WalkthroughExistingShotEditV1)=>Promise<WalkthroughExistingShotApplyResultV1>;
};
const status=(record:WalkthroughSidecarRecord|null)=>!record?'未読込':record.sourceState==='current'?'原本一致・描画未検証':record.sourceState==='stale'?(record.sourceIssue==='source-fingerprint-changed'?'原本変更・再照合要':'参照不一致・要確認'):'原本照合保留';
const feedback:Record<WalkthroughSidecarIssue|'saved'|'cleared'|'applied',string>={
 'stale-session':'操作範囲が変わりました。','file-size':'512 KiB以内の計画JSONを選択。','read-failed':'読込できませんでした。','invalid-json':'UTF-8のJSONを確認。','invalid-plan':'動画計画の形式・数値を確認。','foreign-project':'別プロジェクトの計画です。','source-unconfirmed':'原本を照合できませんでした。','save-failed':'別JSONを保存できませんでした。',saved:'別計画JSONの保存を開始。',cleared:'計画を閉じました。',applied:'別計画へ適用済み。'
};
const domain={exterior:'外観',interior:'内観','common-corridor-reference':'共用通路参考'} as const;
const cut=(transition:WalkthroughSidecarRecord['plan']['shots'][number]['transition'])=>transition.kind==='start'?'開始':transition.reason==='closed-door-reference'?'カット・閉扉参照':transition.reason==='level-change'?'カット・別階':'カット';
const sec=(ms:number)=>String(ms/1000);
/** Sidecar-only editorial surface. Parent controls session owner, import,
 * edit lease and download. No play button, renderer lease or app history. */
export function WalkthroughSidecarPanel(props:Props){
 if(!canUseWalkthroughSidecarScope(props.scope))return null;
 return <WalkthroughSidecarSurface {...props}/>;
}
function WalkthroughSidecarSurface(props:Props){
 const {owner,pending,notice,onLoad,onSave,onClear,onApplyEdit}=props;
 const picker=useRef<HTMLInputElement>(null),summaryRefs=useRef<Record<string,HTMLElement|null>>({});
 const [selection,setSelection]=useState<{record:WalkthroughSidecarRecord;shotId:string}|null>(null);
 const [draftOwner,setDraftOwner]=useState<WalkthroughSidecarRecord|null>(null);
 const session=reconcileWalkthroughSidecarSession(props.session,owner),record=session.record;
 const validSameOwner=session===props.session;
 const blocked=pending||!validSameOwner;
 const selected=selection?.record===record?selection.shotId:null;
 const editing=!!record&&draftOwner===record;
 const resetExpansion=()=>{setSelection(null);setDraftOwner(null);};
 return <section className="panel-block walkthrough-sidecar-panel" data-role="walkthrough-sidecar-panel" data-source-state={pending?'checking':record?.sourceState??'empty'} data-renderer-admission="false" aria-label="動画計画（別資料）">
  <details className="walkthrough-sidecar-disclosure" onToggle={e=>{if(e.target===e.currentTarget&&!e.currentTarget.open)resetExpansion();}}>
   <summary><strong>動画計画（参考）</strong><span className="walkthrough-sidecar-status" role="status">{pending?'照合中':status(record)}</span></summary>
   <div className="walkthrough-sidecar-body">
    <p className="hint">別JSON・設計変更なし。再生／描画・衝突検証は未実装。</p>
    <div className="walkthrough-sidecar-actions">
     <input hidden ref={picker} type="file" accept=".json,application/json" aria-label="動画計画JSONを読み込む" disabled={blocked||editing} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file&&!blocked&&!editing)onLoad(file);}}/>
     <button type="button" className="secondary" disabled={blocked||editing} onClick={()=>picker.current?.click()}>計画を読込</button>
     <button type="button" className="secondary" disabled={blocked||editing||!record} onClick={onSave}>別JSON保存</button>
     <button type="button" className="secondary" disabled={blocked||editing||!record} onClick={onClear}>閉じる</button>
    </div>
    {editing&&<p className="hint" role="status">適用または取消後に保存。</p>}
    {validSameOwner&&notice&&<p role="status" className="hint">{feedback[notice]}</p>}
    {record&&<div className="walkthrough-sidecar-record" data-role="walkthrough-sidecar-record">
     <strong className="walkthrough-sidecar-title">{record.plan.title}</strong>
     <p>{record.durationSeconds}秒 · {record.plan.frameRate}fps · {record.plan.aspect.width}:{record.plan.aspect.height} · {record.plan.shots.length}ショット</p>
     <ol className="walkthrough-sidecar-timeline" aria-label="ショット順序">{record.plan.shots.map((shot,i)=>{
      const start=record.plan.shots.slice(0,i).reduce((sum,s)=>sum+Math.round(s.durationSeconds*1000),0),end=start+Math.round(shot.durationSeconds*1000);
      return <li key={shot.id} data-shot-id={shot.id}>
       <div className="walkthrough-shot-heading"><span>{sec(start)}–{sec(end)}秒</span><span>{cut(shot.transition)}</span></div>
       <strong>{shot.title}{shot.title!==domain[shot.domain]&&' ／ '+domain[shot.domain]}</strong>
       <details open={selected===shot.id}>
        <summary ref={el=>{summaryRefs.current[shot.id]=el;}} aria-disabled={blocked||editing} onClick={e=>{e.preventDefault();if(blocked||editing)return;setSelection(selected===shot.id?null:{record,shotId:shot.id});}}>レンズ・目線・経路</summary>
        <p>階 {shot.levelId} · FL {shot.eyeHeightMm}mm · {shot.lens.focalLengthMm}mmレンズ · {shot.position.keys.length}位置点</p>
        {shot.transition.kind==='hard-cut'&&shot.transition.reason==='closed-door-reference'&&<p className="hint">扉参照 {shot.transition.openingId}（開閉状態未確認）</p>}
        {selected===shot.id&&onApplyEdit&&<WalkthroughShotInspector record={record} shot={shot} blocked={blocked} onApply={onApplyEdit}
         onDraftChange={active=>setDraftOwner(previous=>active?record:previous===record?null:previous)}
         onFinish={()=>{const anchor=summaryRefs.current[shot.id];if(anchor?.isConnected)anchor.focus();}}/>}
       </details>
      </li>;
     })}</ol>
    </div>}
   </div>
  </details>
 </section>;
}
