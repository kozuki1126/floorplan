import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import type {TenantElevationDownloadInput,TenantElevationDownloadResult} from '../lib/tenantFrontageElevationDownload';
import {prepareTenantNativePdfAction,inspectPreparedTenantNativePdf,performTenantNativePdfAction} from '../lib/tenantFrontageNativePdfAction';
import {loadHostedTenantPdfFontPack,loadSelectedTenantPdfFontPack} from '../lib/tenantFrontagePdfFontPack';
import './TenantFrontageNativePdfDownload.css';

const changed=(a:TenantElevationDownloadInput,b:TenantElevationDownloadInput)=>a.context!==b.context||a.levels!==b.levels||a.activeLevelId!==b.activeLevelId||a.selectedEdgeId!==b.selectedEdgeId||a.layouts!==b.layouts;
function failure(issue:string,reason:string):string{
 if(issue==='selection-changed')return '選択・保存済み正面案が変更されたためPDF保存を中止しました。';
 if(issue==='font-hold'){
  if(reason==='font-integrity-hold')return '専用フォントパックの一致を確認できません。正しいパックを選択してください。';
  if(reason==='font-crypto-hold')return 'フォントの安全な照合ができない環境です。SVG保存をご利用ください。';
  return 'PDF用フォントパックを取得できません。オフライン用パックを選択するか、SVG保存をご利用ください。';
 }
 if(issue==='preflight-hold')return '選択辺または文字条件がPDF試作の対象外です。';
 if(issue==='save-hold')return 'PDF保存を開始できませんでした。';
 return 'ネイティブPDFの検証条件外です。SVG保存をご利用ください。';
}
export function TenantFrontageNativePdfDownload(props:TenantElevationDownloadInput&{sourcePrepared?:TenantElevationDownloadResult}){
 const id=useId();
 const [file,setFile]=useState<File|null>(null);
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState<{epoch:number;text:string;kind:'success'|'hold'}|null>(null);
 const mounted=useRef(true),locked=useRef(false),abort=useRef<AbortController|null>(null);
 const live=useRef({props,epoch:0});
 if(changed(live.current.props,props))live.current={props,epoch:live.current.epoch+1};
 const epoch=live.current.epoch;
 const prepared=useMemo(()=>props.sourcePrepared?inspectPreparedTenantNativePdf(props.sourcePrepared):prepareTenantNativePdfAction(props),[props.sourcePrepared,props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]);
 const offline=typeof window!=='undefined'&&window.location.protocol==='file:';
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;abort.current?.abort();};},[]);
 useEffect(()=>()=>abort.current?.abort(),[props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]);
 const save=async()=>{
  if(locked.current||!prepared.ok||offline&&!file)return;
  locked.current=true;setBusy(true);setFeedback(null);
  const requestEpoch=live.current.epoch,selectedFile=file,controller=new AbortController();abort.current=controller;
  const timer=selectedFile?null:window.setTimeout(()=>controller.abort(),12000);
  try{
   const result=await performTenantNativePdfAction({
    getLive:()=>mounted.current&&live.current.epoch===requestEpoch?live.current.props:null,
    loadFonts:version=>selectedFile?loadSelectedTenantPdfFontPack(selectedFile):loadHostedTenantPdfFontPack(window.location.href,document.baseURI,controller.signal,undefined,version),
    // Singlefile may inline this small engine code; the font payload itself is
    // never imported and is fetched/read only within the explicit action.
    loadEngine:async()=>(await import('../lib/tenantFrontageElevationPdf')).buildTenantFrontageNativePdf,
    save:downloadBlob,
   });
   if(mounted.current&&live.current.epoch===requestEpoch)setFeedback({epoch:requestEpoch,text:result.ok?'ネイティブPDFの保存を開始しました。':failure(result.issue,result.reason),kind:result.ok?'success':'hold'});
  }finally{
   if(timer!==null)window.clearTimeout(timer);
   if(abort.current===controller)abort.current=null;
   locked.current=false;if(mounted.current)setBusy(false);
  }
 };
 return <div className="tenant-native-pdf-download" data-role="tenant-native-pdf-download" data-state={prepared.ok?'coverage-ready':'hold'}>
  <p id={id}><strong>A3概念PDF（ネイティブ文字・試作）</strong><br/>対応文字のみ・施工承認未確認。通常PDFとは別。</p>
  {!prepared.ok&&<p role="status" className="tenant-native-pdf-hold-message">{prepared.issue==='font-glyph-hold'?'PDF未対応文字：'+prepared.missing?.slice(0,8).join('、')+(prepared.missing&&prepared.missing.length>8?' ほか':'')+'。SVGは対応範囲内で引き続き保存できます。':'選択辺のA3概念案を確認してください（PDF出力なし）。'}</p>}
  {prepared.ok&&offline&&!file&&<p role="status" className="tenant-native-pdf-hold-message">単体HTMLのオフライン利用では、PDF用フォントパックを選択してください。SVG・通常機能には不要です。</p>}
  <button type="button" disabled={!prepared.ok||busy||offline&&!file} aria-describedby={id} aria-busy={busy} onClick={()=>void save()}>{busy?'PDF生成中…':'A3概念PDFを保存（試作）'}</button>
  <details open={offline&&!file?true:undefined}>
   <summary aria-label="PDFフォントパック（オフライン用・任意）">フォント（オフライン）</summary>
   <p>PDF専用フォントは保存時だけ読み込みます。同じライセンス済み専用パックのみ利用できます。通常アプリの起動には不要です。</p>
   <label className="tenant-native-pdf-pack-picker"><span aria-hidden="true">フォントパックを選択</span><input type="file" aria-label="PDF専用フォントパックを選択" data-role="tenant-pdf-font-pack-input" accept=".floorplan-pdf-fontpack.json,application/json" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);setFeedback(null);}}/></label>
   {file&&<p className="tenant-native-pdf-pack-filename">選択中：{file.name}<button type="button" disabled={busy} onClick={()=>{setFile(null);setFeedback(null);}}>選択解除</button></p>}
  </details>
  {feedback?.epoch===epoch&&<p role="status" className={feedback.kind==='hold'?'tenant-native-pdf-hold-message':undefined}>{feedback.text}</p>}
 </div>;
}
