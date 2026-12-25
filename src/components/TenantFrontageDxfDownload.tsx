import {useId,useMemo,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import type {TenantElevationDownloadInput} from '../lib/tenantFrontageElevationDownload';
import {downloadTenantElevationDxf,prepareTenantElevationDxfDownload,type TenantElevationDxfResult} from '../lib/tenantFrontageElevationDxf';
function holdMessage(r:Extract<TenantElevationDxfResult,{ok:false}>):string{
 switch(r.issue){
  case 'invalid-selection':return '正面辺を明示選択してください。';
  case 'invalid-context':return '施設参照が未確認です。';
  case 'active-level-hold':return '施設参照と現在階が一致しません。';
  case 'invalid-collection':return '保存済み正面案の集合が不正です。';
  case 'selected-layout-hold':return '選択辺の保存済み正面案・所有区分を確認してください。';
  case 'unknown-height':return '全高未確認のためDXFを保存できません。';
  default:return '参照形状または識別情報が不整合です。';
 }
}
export function TenantFrontageDxfDownload(props:TenantElevationDownloadInput){
 const id=useId(),live=useRef(props);live.current=props;
 const prepared=useMemo(()=>prepareTenantElevationDxfDownload(props),[props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]);
 const [feedback,setFeedback]=useState<{prepared:TenantElevationDxfResult;text:string}|null>(null);
 const save=()=>{try{const r=downloadTenantElevationDxf(live.current,downloadBlob);setFeedback({prepared,text:r.ok?'独立DXFの保存を開始しました。':holdMessage(r)});}catch{setFeedback({prepared,text:'DXFの保存を開始できませんでした。'});}};
 return <section className="tenant-frontage-svg-download" data-role="tenant-frontage-dxf-download" data-output-state={prepared.ok?'ready':'hold'} aria-label="独立テナント概念立面DXF">
  <h4>独立正面展開DXF（R12）</h4>
  <p className="tenant-frontage-svg-warning" id={id}>概念・施工承認未確認。モデル空間 1単位＝1m（1:1）、共用側視点・FL基準。通常の平面DXFとは別です。表示文字はASCII、和文出典はUTF-8 XDATAに保存します。</p>
  {prepared.ok?<p>辺 {prepared.edgeId} ／ 未確認 {prepared.omittedUnknownCount}件は形状なし・記録のみ</p>:<p role="status">{holdMessage(prepared)}（出力なし）</p>}
  <button type="button" aria-describedby={id} disabled={!prepared.ok} onClick={save}>概念立面DXFを保存</button>
  {feedback?.prepared===prepared&&<p role="status">{feedback.text}</p>}
 </section>;
}
