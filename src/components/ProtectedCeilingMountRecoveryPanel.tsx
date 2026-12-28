import type { ProtectedCeilingMountRecord } from '../lib/ceilingMountIngressProtection';

/** Download the exact stored string; do not parse/reformat or modify localStorage. */
export function downloadProtectedCeilingMountRecord(record:ProtectedCeilingMountRecord):void{
 const blob=new Blob([record.raw],{type:'application/json'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');
 a.href=url;a.download=record.kind==='autosave'?'floorplan-protected-autosave.json':'floorplan-protected-snapshots.json';
 a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
/** Startup recovery intentionally offers no clear/replace/continue editing action. */
export function ProtectedCeilingMountRecoveryPanel({records}:{records:readonly ProtectedCeilingMountRecord[]}){
 return <main aria-labelledby="protected-ceiling-mount-title" style={{maxWidth:560,margin:'48px auto',padding:24}}>
  <h1 id="protected-ceiling-mount-title">保存データを保護しました</h1>
  <p role="status">このバージョンは吊下げ配置情報に対応していません。元のデータは変更せず、編集と自動保存を停止しています。</p>
  <p>元のJSONを保存し、対応するバージョンで開いてください。</p>
  <ul>{records.map(record=><li key={record.kind+':'+record.key} style={{marginBlock:12}}>
    <button type="button" style={{minHeight:44}} onClick={()=>downloadProtectedCeilingMountRecord(record)}>
      {record.kind==='autosave'?'自動保存の原本をダウンロード':'復元ポイント一覧の原本をダウンロード'}
    </button>
  </li>)}</ul>
 </main>;
}
