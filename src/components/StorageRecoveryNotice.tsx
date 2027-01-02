import {useState} from 'react';
import type {FloorplanDocument} from '../types';
import {downloadBlob,jsonBlob} from '../lib/exporters';
type Hold=Readonly<{autosave:boolean;snapshots:boolean}>;
export function StorageRecoveryNotice({recovery,conflict,document,inert=false}:{recovery:Hold;conflict:Hold;document:FloorplanDocument;inert?:boolean}){
 const [error,setError]=useState(false);
 if(!recovery.autosave&&!recovery.snapshots&&!conflict.autosave&&!conflict.snapshots)return null;
 const associations=(recovery.autosave||conflict.autosave?'図面':'')+(recovery.snapshots||conflict.snapshots?(recovery.autosave||conflict.autosave?'・履歴':'履歴'):'');
 const download=()=>{
  try{downloadBlob(jsonBlob(document),'floorplan-visible-recovery-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');setError(false);}
  catch{setError(true);}
 };
 return <section aria-label="保存保留" inert={inert} style={{flexShrink:0,padding:'8px 12px',display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,borderTop:'1px solid var(--border)',background:'var(--bg-panel)',color:'var(--text)',fontSize:12}}>
  <div role="alert" style={{flex:'1 1 220px',minWidth:0,lineHeight:1.5}}>
   <strong style={{color:'var(--danger)'}}>{associations}の上書きを停止中</strong>
   {recovery.autosave&&<div>保存原本を復元できません。表示中の図面は復元結果ではありません。</div>}
   {recovery.snapshots&&<div>履歴の保存原本を復元できません。</div>}
   {(conflict.autosave||conflict.snapshots)&&<div>別の画面で保存内容が変わりました。表示中の図面を退避し、他のタブを閉じてから再読み込みしてください。</div>}
   <div>JSONにはGLB・画像下図の原本が含まれません。原本ファイルは別に保管してください。</div>
  </div>
  <button type="button" className="secondary" style={{minHeight:44,flexShrink:0,maxWidth:'100%'}} onClick={download} disabled={inert}>表示中の図面JSONを書き出す</button>
  {error&&<div role="alert">JSONを書き出せませんでした。再読み込みせずに出力を再試行してください。</div>}
 </section>;
}
