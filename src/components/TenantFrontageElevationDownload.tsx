import {TenantFrontageNativePdfDownload} from './TenantFrontageNativePdfDownload';
import {TenantFrontageDxfDownload} from './TenantFrontageDxfDownload';
import {useId,useMemo,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {downloadTenantElevationSvg,prepareTenantElevationDownload,TENANT_CONCEPT_SVG_LABEL,type TenantElevationDownloadInput,type TenantElevationDownloadResult} from '../lib/tenantFrontageElevationDownload';
import './TenantFrontageElevationDownload.css';

function holdMessage(r:Extract<TenantElevationDownloadResult,{ok:false}>):string{
 switch(r.issue){
  case 'invalid-selection':return '正面辺を明示選択してください。';
  case 'invalid-context':return '施設参照が未確認です。';
  case 'active-level-hold':return '施設参照と現在階が一致しません。';
  case 'invalid-collection':return '保存済み正面案の集合が不正です。';
  case 'selected-layout-hold':return r.reason==='owner-unconfirmed'?'所有区分未確認のため保存できません。':r.reason==='landlord-reference-only'?'貸主所有辺は施設参照のみです。':'選択辺の保存済み正面案を確認してください。';
  case 'unknown-height':return '全高が未確認のためA3概念図を保存できません。';
  case 'scale-hold':return 'A3 1:20・1:50の物理尺度に収まりません。';
  case 'sheet-content-hold':return 'A3 1枚に寸法・構成・出典の識別を保てないため保留です。';
  default:return '正面案の参照形状が不整合です。';
 }
}
export function TenantFrontageElevationDownload(props:TenantElevationDownloadInput){
 const id=useId();
 const live=useRef(props);live.current=props;
 const prepared=useMemo(()=>prepareTenantElevationDownload(props),[props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]);
 const [feedback,setFeedback]=useState<{prepared:TenantElevationDownloadResult;text:string}|null>(null);
 const save=()=>{
  try{
   const r=downloadTenantElevationSvg(live.current,downloadBlob);
   setFeedback({prepared,text:r.ok?'SVGの保存を開始しました。':holdMessage(r)});
  }catch{setFeedback({prepared,text:'SVGの保存を開始できませんでした。もう一度お試しください。'});}
 };
 return <section className="tenant-frontage-svg-download" data-role="tenant-frontage-svg-download" data-output-state={prepared.ok?'ready':'hold'} aria-label="独立A3テナント概念SVG">
  <h4>独立A3正面展開SVG</h4>
  <p className="tenant-frontage-svg-warning" id={id}>{TENANT_CONCEPT_SVG_LABEL}。通常の平面図・PDF・DXF・数量/費用書類とは別です。</p>
  {prepared.ok?<p>辺 {prepared.edgeId} ／ 1:{prepared.scale} ／ 実際のサイズで印刷{prepared.omittedUnknownCount>0?' ／ 未確認'+prepared.omittedUnknownCount+'件は図示なし・一覧に記載':''}</p>:<p role="status">{holdMessage(prepared)}（出力なし）</p>}
  <button type="button" aria-describedby={id} disabled={!prepared.ok} onClick={save}>A3概念SVGを保存</button>
  {feedback?.prepared===prepared&&<p role="status">{feedback.text}</p>}
  <TenantFrontageNativePdfDownload {...props} sourcePrepared={prepared}/>
  <TenantFrontageDxfDownload {...props}/>
 </section>;
}
