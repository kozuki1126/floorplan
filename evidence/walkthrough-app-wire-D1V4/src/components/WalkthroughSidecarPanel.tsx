import {useRef} from 'react';
import {canUseWalkthroughSidecarScope,reconcileWalkthroughSidecarSession,type SidecarOwner,type WalkthroughSidecarIssue,type WalkthroughSidecarRecord,type WalkthroughSidecarScope,type WalkthroughSidecarSession} from '../lib/walkthroughSidecarSessionV1';
import './WalkthroughSidecarPanel.css';

type Props={
 scope:WalkthroughSidecarScope;owner:SidecarOwner;session:WalkthroughSidecarSession;
 /** Parent owns pending generation/epoch, no file/source mutation here. */
 pending:boolean;notice?:WalkthroughSidecarIssue|'saved'|'cleared';
 onLoad:(file:File)=>void;onSave:()=>void;onClear:()=>void;
};
const status=(record:WalkthroughSidecarRecord|null)=>!record?'未読込':record.sourceState==='current'?'原本一致・描画未検証':record.sourceState==='stale'?(record.sourceIssue==='source-fingerprint-changed'?'原本変更・再照合要':'参照不一致・要確認'):'原本照合保留';
const feedback:Record<WalkthroughSidecarIssue|'saved'|'cleared',string>={
 'stale-session':'操作範囲が変わりました。','file-size':'512 KiB以内の計画JSONを選択。','read-failed':'読込できませんでした。','invalid-json':'UTF-8のJSONを確認。','invalid-plan':'動画計画の形式・数値を確認。','foreign-project':'別プロジェクトの計画です。','source-unconfirmed':'原本を照合できませんでした。','save-failed':'別JSONを保存できませんでした。',saved:'別計画JSONの保存を開始。',cleared:'計画を閉じました。'
};
const domain={exterior:'外観',interior:'内観','common-corridor-reference':'共用通路参考'} as const;
const cut=(transition:WalkthroughSidecarRecord['plan']['shots'][number]['transition'])=>transition.kind==='start'?'開始':transition.reason==='closed-door-reference'?'カット・閉扉参照':transition.reason==='level-change'?'カット・別階':'カット';
const sec=(ms:number)=>String(ms/1000);
/** Read-only presentational surface. Parent controls session owner, import
 * lease and download. No play button, no renderer lease and no app history. */
export function WalkthroughSidecarPanel(props:Props){
 const {scope,owner,pending,notice,onLoad,onSave,onClear}=props;
 const picker=useRef<HTMLInputElement>(null);
 if(!canUseWalkthroughSidecarScope(scope))return null;
 const session=reconcileWalkthroughSidecarSession(props.session,owner),record=session.record;
 const validSameOwner=session===props.session;
 const blocked=pending||!validSameOwner;
 return <section className="panel-block walkthrough-sidecar-panel" data-role="walkthrough-sidecar-panel" data-source-state={pending?'checking':record?.sourceState??'empty'} data-renderer-admission="false" aria-label="動画計画（別資料）">
  <details className="walkthrough-sidecar-disclosure">
   <summary><strong>動画計画（参考）</strong><span className="walkthrough-sidecar-status" role="status">{pending?'照合中':status(record)}</span></summary>
   <div className="walkthrough-sidecar-body">
    <p className="hint">別JSON・設計変更なし。再生／描画・衝突検証は未実装。</p>
    <div className="walkthrough-sidecar-actions">
     <input hidden ref={picker} type="file" accept=".json,application/json" aria-label="動画計画JSONを読み込む" disabled={blocked} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file&&!blocked)onLoad(file);}}/>
     <button type="button" className="secondary" disabled={blocked} onClick={()=>picker.current?.click()}>計画を読込</button>
     <button type="button" className="secondary" disabled={blocked||!record} onClick={onSave}>別JSON保存</button>
     <button type="button" className="secondary" disabled={blocked||!record} onClick={onClear}>閉じる</button>
    </div>
    {validSameOwner&&notice&&<p role="status" className="hint">{feedback[notice]}</p>}
    {record&&<div className="walkthrough-sidecar-record" data-role="walkthrough-sidecar-record">
     <strong className="walkthrough-sidecar-title">{record.plan.title}</strong>
     <p>{record.durationSeconds}秒 · {record.plan.frameRate}fps · {record.plan.aspect.width}:{record.plan.aspect.height} · {record.plan.shots.length}ショット</p>
     <ol className="walkthrough-sidecar-timeline" aria-label="ショット順序">{record.plan.shots.map((shot,i)=>{
      const start=record.plan.shots.slice(0,i).reduce((sum,s)=>sum+Math.round(s.durationSeconds*1000),0),end=start+Math.round(shot.durationSeconds*1000);
      return <li key={shot.id} data-shot-id={shot.id}>
       <div className="walkthrough-shot-heading"><span>{sec(start)}–{sec(end)}秒</span><span>{cut(shot.transition)}</span></div>
       <strong>{shot.title} ／ {domain[shot.domain]}</strong>
       <details><summary>レンズ・目線・経路</summary><p>階 {shot.levelId} · FL {shot.eyeHeightMm}mm · {shot.lens.focalLengthMm}mmレンズ · {shot.position.keys.length}位置点</p></details>
      </li>;
     })}</ol>
    </div>}
   </div>
  </details>
 </section>;
}
