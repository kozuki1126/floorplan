import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {prepareEquipmentTitleNativeAction,performEquipmentTitleNativeAction,type EquipmentTitleInput} from '../lib/equipmentTitleNativePdfAction';
import {loadHostedEquipmentTitleFontPack,loadSelectedEquipmentTitleFontPack} from '../lib/equipmentTitleFontLoader';
import './EquipmentTitleNativePdfDownload.css';
type Props=EquipmentTitleInput&{busy:string|null;run:(label:string,task:()=>Promise<string|void>)=>()=>Promise<void>};
const LABEL='機器図面（検索可能PDF・試作）';
const changed=(a:EquipmentTitleInput,b:EquipmentTitleInput)=>a.document!==b.document||a.activeLevelId!==b.activeLevelId||a.selection.levelId!==b.selection.levelId||a.selection.fixtureId!==b.selection.fixtureId||a.filenameStem!==b.filenameStem;
const shortReason=(issue:string,reason:string)=>issue==='selection-changed'?'対象変更のため保存を中止しました。':issue==='font-hold'?(reason.includes('digest')||reason.includes('size')||reason.includes('integrity')?'専用フォントパックが一致しません。':'専用フォントを読み込めません。'):issue==='save-hold'?'PDF保存を開始できません。':'PDF試作の検証条件外です。';
function EquipmentTitleAction({input,busy,run}:{input:EquipmentTitleInput;busy:string|null;run:Props['run']}){
 const id=useId(),[file,setFile]=useState<File|null>(null),[feedback,setFeedback]=useState<{epoch:number;text:string}|null>(null);
 const mounted=useRef(true),lock=useRef(false),abort=useRef<AbortController|null>(null),live=useRef({input,epoch:0});
 if(changed(live.current.input,input))live.current={input,epoch:live.current.epoch+1};
 const epoch=live.current.epoch;
 const prepared=useMemo(()=>prepareEquipmentTitleNativeAction(input),[input.document,input.activeLevelId,input.selection.levelId,input.selection.fixtureId,input.filenameStem]);
 const offline=typeof window!=='undefined'&&window.location.protocol==='file:';
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;abort.current?.abort();};},[]);
 useEffect(()=>()=>abort.current?.abort(),[input.document,input.activeLevelId,input.selection.levelId,input.selection.fixtureId,input.filenameStem]);
 const onSave=async()=>{
  if(lock.current||busy!==null||!prepared.ok||offline&&!file)return;
  lock.current=true;setFeedback(null);const expected=prepared,requestEpoch=epoch,selectedFile=file,ctl=new AbortController();abort.current=ctl;
  const timer=selectedFile?null:window.setTimeout(()=>ctl.abort(),12000);
  try{
   await run(LABEL,async()=>{
    const result=await performEquipmentTitleNativeAction({expected,getLive:()=>mounted.current&&live.current.epoch===requestEpoch?live.current.input:null,
     loadFonts:()=>selectedFile?loadSelectedEquipmentTitleFontPack(selectedFile):loadHostedEquipmentTitleFontPack(window.location.href,document.baseURI,ctl.signal),
     loadEngine:async()=>(await import('../lib/equipmentTitleNativePdf')).buildEquipmentTitleNativePdf,save:downloadBlob});
    if(!result.ok){const msg=shortReason(result.issue,result.reason);if(mounted.current&&live.current.epoch===requestEpoch)setFeedback({epoch:requestEpoch,text:msg});throw Error(msg+' 通常PDFは利用できます。');}
    return `${LABEL}を保存しました（規格・施工未認証）`;
   })();
  }finally{if(timer!==null)window.clearTimeout(timer);if(abort.current===ctl)abort.current=null;lock.current=false;}
 };
 const reason=!prepared.ok?(prepared.issue==='font-glyph-hold'?'未対応文字：'+prepared.missing?.slice(0,8).join('、')+((prepared.missing?.length??0)>8?' ほか':''):prepared.issue==='unverified-model'?'未検証機種・登録条件外':prepared.issue==='selection-hold'?'現在階の設備を選択':'登録情報・機器図面を確認してください。'):null;
 return <div className="equipment-title-native-content" data-role="equipment-title-native-action" data-state={prepared.ok?'ready':'hold'}>
  <p id={id} className="hint">表題・品番等11項目を選択可／他文字ラスタ・施工未認証</p>
  {!prepared.ok&&<p role="status" className="equipment-title-native-status">{reason}。通常PDFは利用できます。</p>}
  {prepared.ok&&offline&&!file&&<p role="status" className="equipment-title-native-status">オフラインでは専用フォントパックを選択してください。</p>}
  <button className="export-item equipment-title-native-save" type="button" disabled={busy!==null||!prepared.ok||(offline&&!file)} aria-describedby={id} aria-busy={busy===LABEL} onClick={()=>void onSave()}>{busy===LABEL?'PDF生成中…':'検索可能PDFを保存（試作）'}</button>
  <details open={offline&&!file?true:undefined}><summary>フォントパック（オフライン用・任意）</summary>
   <label className="equipment-title-native-file"><span>機器図PDF専用パック</span><input type="file" aria-label="機器図PDF専用フォントパック" data-role="equipment-title-font-pack-input" accept=".floorplan-equipment-title-fontpack.json,application/json" disabled={busy!==null} onChange={e=>{setFile(e.target.files?.[0]??null);setFeedback(null);}}/></label>
   {file&&<p className="hint equipment-title-native-filename">選択中：{file.name}<button className="equipment-title-native-clear" type="button" disabled={busy!==null} onClick={()=>{setFile(null);setFeedback(null);}}>選択解除</button></p>}
  </details>
  {feedback?.epoch===epoch&&<p role="status" className="equipment-title-native-status">{feedback.text}</p>}
 </div>;
}
/** Default closed: no E1 SVG split, glyph checks, font or engine load. */
export function EquipmentTitleNativePdfDownload({busy,run,...input}:Props){
 const [open,setOpen]=useState(false);
 return <details className="panel-disclosure equipment-title-native-disclosure" data-role="equipment-title-native-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{LABEL}</summary>{open&&<EquipmentTitleAction input={input} busy={busy} run={run}/>}
 </details>;
}
