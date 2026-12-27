import {useState,type ReactNode} from 'react';
import {walkthroughLensFovV1,type WalkthroughShotV1} from '../lib/walkthroughPlanV1';
import type {WalkthroughSidecarRecord} from '../lib/walkthroughSidecarSessionV1';
import {buildWalkthroughExistingShotEditV1,prepareExistingShotEditV1,walkthroughInspectorKeysV1,walkthroughInspectorRawV1,type WalkthroughExistingShotApplyResultV1,type WalkthroughExistingShotEditV1,type WalkthroughShotInspectorTrackV1} from '../lib/walkthroughShotInspectorV1';

type Props={record:WalkthroughSidecarRecord;shot:WalkthroughShotV1;blocked:boolean;onDraftChange:(active:boolean)=>void;
 onApply:(expected:WalkthroughSidecarRecord,action:WalkthroughExistingShotEditV1)=>Promise<WalkthroughExistingShotApplyResultV1>;onFinish:()=>void};
const labels={basics:'基本',position:'位置',target:'注視点',yaw:'ヨー',pitch:'ピッチ'} as const;
const fields:Record<string,string>={title:'タイトル',eyeHeightMm:'目線 FL (mm)',focalLengthMm:'焦点距離 (mm)',sensorWidthMm:'センサー幅 (mm)',nearClipMm:'近クリップ (mm)',xMm:'X (mm)',yMm:'Y (mm)',flMm:'注視 FL (mm)',degrees:'角度 (°)'};
const messages={invalid:'値または小数桁を確認。',source:'原本との照合に失敗。変更なし。',stale:'操作範囲が変わりました。'} as const;
export function WalkthroughShotInspector({record,shot,blocked,onDraftChange,onApply,onFinish}:Props){
 const [track,setTrack]=useState<WalkthroughShotInspectorTrackV1>('basics'),[time,setTime]=useState(0);
 const [draft,setDraft]=useState<Record<string,string>|null>(null),[issue,setIssue]=useState<keyof typeof messages|null>(null),[submitting,setSubmitting]=useState(false);
 const locked=blocked||submitting,editing=draft!==null;
 const keys=walkthroughInspectorKeysV1(shot,track),values=walkthroughInspectorRawV1(shot,track,time);
 const choices:WalkthroughShotInspectorTrackV1[]=shot.aim.kind==='target'?['basics','position','target']:['basics','position','yaw','pitch'];
 const fov=walkthroughLensFovV1(shot,record.plan.aspect);
 const cancel=()=>{setDraft(null);setIssue(null);onDraftChange(false);onFinish();};
 const apply=async()=>{
  if(locked||!draft)return;
  const action=buildWalkthroughExistingShotEditV1(shot,track,time,draft);
  if(!action){setIssue('invalid');return;}
  const prepared=prepareExistingShotEditV1(record,action);
  if(prepared.kind==='invalid'){setIssue('invalid');return;}
  if(prepared.kind==='unchanged'){cancel();return;}
  setSubmitting(true);setIssue(null);
  const result=await onApply(record,action);
  if(result==='applied'||result==='unchanged'){cancel();}
  else setIssue(result);
  setSubmitting(false);
 };
 const field=(name:string):ReactNode=><label className="field" key={name}><span>{fields[name]}</span>{draft?<input aria-label={fields[name]} type="text" inputMode={name==='title'?undefined:'decimal'} value={draft[name]} disabled={locked} onChange={e=>{const value=e.currentTarget.value;setDraft(d=>d?{...d,[name]:value}:d);setIssue(null);}}/>:<output>{values?.[name]}</output>}</label>;
 return <div className="walkthrough-shot-inspector" data-role="walkthrough-shot-inspector" data-track={track}>
  <label className="field"><span>項目</span><select aria-label="項目" value={track} disabled={locked||editing} onChange={e=>{setTrack(e.currentTarget.value as WalkthroughShotInspectorTrackV1);setTime(0);setIssue(null);}}>{choices.map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></label>
  {track!=='basics'&&<label className="field"><span>キーフレーム（ショット内秒）</span><select aria-label="キーフレーム（ショット内秒）" value={String(time)} disabled={locked||editing} onChange={e=>{setTime(Number(e.currentTarget.value));setIssue(null);}}>{keys.map((k,i)=><option key={k.timeSeconds} value={String(k.timeSeconds)}>{i+1}/{keys.length} · {k.timeSeconds.toFixed(3)} s</option>)}</select></label>}
  {track!=='basics'&&<p className="hint">{track==='yaw'?'0°＝−Y、正＝＋X':track==='pitch'?'正＝上向き':'X右／Y下・FLは階基準'} · 時刻固定</p>}
  {values&&<div className="walkthrough-inspector-fields">{Object.keys(values).filter(k=>k!=='sensorWidthMm'&&k!=='nearClipMm').map(field)}
   {track==='basics'&&<details><summary>レンズ詳細</summary>{field('sensorWidthMm')}{field('nearClipMm')}{fov&&<p className="hint">参考計算 H {fov.horizontalDeg.toFixed(1)}° / V {fov.verticalDeg.toFixed(1)}°（適用済み値）</p>}</details>}
  </div>}
  {issue&&<p role="alert" className="hint">{messages[issue]}</p>}
  {editing?<div className="walkthrough-inspector-actions"><button type="button" className="secondary" disabled={locked} onClick={()=>void apply()}>適用</button><button type="button" className="secondary" disabled={locked} onClick={cancel}>取消</button></div>:<button type="button" className="secondary" disabled={locked||!values} onClick={()=>{if(values){setDraft({...values});setIssue(null);onDraftChange(true);}}}>編集</button>}
 </div>;
}
