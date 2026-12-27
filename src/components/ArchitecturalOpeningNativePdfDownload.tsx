import {useEffect,useId,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {openingInputReady,performOpeningNativeAction,type OpeningInput} from '../lib/architecturalOpeningNativeAction';
import {performOpeningMarkNativeAction} from '../lib/architecturalOpeningMarkNativeAction';
import {loadHostedOpeningFont,loadSelectedOpeningFont} from '../lib/architecturalOpeningFontLoader';
import './ArchitecturalOpeningNativePdfDownload.css';
type Props=OpeningInput&{busy:string|null;run:(label:string,task:()=>Promise<string|void>)=>()=>Promise<void>};
const LABEL='建具表（検索可能PDF・試作）';
const MARK_LABEL='開口符号＋建具表（検索可能PDF・試作）';
const markReason=(s:string)=>/rotated|overlap|wrapped|dense|column/.test(s)?'回転・重なり・折返しは未対応です。':/mark.*(lane|raster|paint|isolation|invisible)/.test(s)?'開口符号の描画検証条件外です。':reason(s);
const changed=(a:OpeningInput,b:OpeningInput)=>a.document!==b.document||a.activeLevelId!==b.activeLevelId||a.filenameStem!==b.filenameStem;
const reason=(s:string)=>s.includes('selection-changed')?'対象変更のため保存中止。':s.includes('font')||s.includes('pack')?'専用フォントを確認できません。':s.includes('glyph')?'未対応の文字があります。':s.includes('wrapped')||s.includes('dense')||s.includes('column')?'折返し・密集した建具表は未対応です。':s.includes('clamped')?'登録と描画の開口寸法が異なります。':s.includes('timeout')?'書き出し時間制限に達しました。':s.includes('worker')?'別処理でのPDF出力ができません。':'全建具表の検証条件外です。';
function Action({input,busy,run}:{input:OpeningInput;busy:string|null;run:Props['run']}){
 const id=useId(),[file,setFile]=useState<File|null>(null),[feedback,setFeedback]=useState<{epoch:number;text:string}|null>(null);
 const [markFeedback,setMarkFeedback]=useState<{epoch:number;text:string}|null>(null),fileRef=useRef<File|null>(file);
 fileRef.current=file;
 const mounted=useRef(true),lock=useRef(false),abort=useRef<AbortController|null>(null),live=useRef({input,epoch:0});
 if(changed(live.current.input,input))live.current={input,epoch:live.current.epoch+1};
 const epoch=live.current.epoch,offline=typeof window!=='undefined'&&window.location.protocol==='file:',ready=openingInputReady(input);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;abort.current?.abort();};},[]);
 useEffect(()=>()=>abort.current?.abort(),[input.document,input.activeLevelId,input.filenameStem]);
 const onSave=async()=>{
  if(lock.current||busy!==null||!ready||offline&&!file)return;
  lock.current=true;setFeedback(null);const expected=input,requestEpoch=epoch,selected=file,ctl=new AbortController();abort.current=ctl;
  let fontTimer:ReturnType<typeof setTimeout>|null=null;
  try{
   await run(LABEL,async()=>{
    const result=await performOpeningNativeAction({expected,signal:ctl.signal,getLive:()=>mounted.current&&live.current.epoch===requestEpoch?live.current.input:null,
     loadFont:async()=>{
      fontTimer=selected?null:setTimeout(()=>ctl.abort(),12000);
      try{return selected?await loadSelectedOpeningFont(selected,ctl.signal):await loadHostedOpeningFont(window.location.href,document.baseURI,ctl.signal);}
      finally{if(fontTimer!==null){clearTimeout(fontTimer);fontTimer=null;}}
     },
     makeWorker:async()=>(await import('../lib/architecturalOpeningWorkerFactory')).createOpeningWorker(),save:downloadBlob});
    if(!result.ok){const msg=reason(result.reason);if(mounted.current&&live.current.epoch===requestEpoch)setFeedback({epoch:requestEpoch,text:msg});throw Error(msg+' 通常PDFは利用できます。');}
    if(mounted.current&&live.current.epoch===requestEpoch)setFeedback({epoch:requestEpoch,text:`${result.rows}行・1:${result.scale}・保存済み`});
    return `${LABEL}を保存しました（規格・施工未認証）`;
   })();
  }finally{if(fontTimer!==null)clearTimeout(fontTimer);if(abort.current===ctl)abort.current=null;lock.current=false;}
 };
 // Separate explicit action, shared lock and selected companion pack; no AOP2 fallback.
 const onSaveMark=async()=>{
  if(lock.current||busy!==null||!ready||offline&&!file)return;
  lock.current=true;setMarkFeedback(null);const expected=input,requestEpoch=epoch,selected=file,ctl=new AbortController();abort.current=ctl;
  let fontTimer:ReturnType<typeof setTimeout>|null=null;
  const sameSelection=()=>mounted.current&&live.current.epoch===requestEpoch&&fileRef.current===selected;
  try{
   await run(MARK_LABEL,async()=>{
    const result=await performOpeningMarkNativeAction({expected,signal:ctl.signal,getLive:()=>sameSelection()?live.current.input:null,
     loadFont:async()=>{
      fontTimer=selected?null:setTimeout(()=>ctl.abort(),12000);
      try{return selected?await loadSelectedOpeningFont(selected,ctl.signal):await loadHostedOpeningFont(window.location.href,document.baseURI,ctl.signal);}
      finally{if(fontTimer!==null){clearTimeout(fontTimer);fontTimer=null;}}
     },
     makeWorker:async()=>(await import('../lib/architecturalOpeningMarkWorkerFactory')).createOpeningMarkWorker(),save:downloadBlob});
    if(!result.ok){const msg=markReason(result.reason);if(sameSelection())setMarkFeedback({epoch:requestEpoch,text:msg});throw Error(msg+' 建具表PDF／通常PDFは利用できます。');}
    if(sameSelection())setMarkFeedback({epoch:requestEpoch,text:`${result.marks}符号・${result.rows}行・1:${result.scale}・保存済み`});
    return `${MARK_LABEL}を保存しました（規格・施工未認証）`;
   })();
  }finally{if(fontTimer!==null)clearTimeout(fontTimer);if(abort.current===ctl)abort.current=null;lock.current=false;}
 };
 return <><div className="architectural-opening-content" data-role="architectural-opening-action">
  <div className="architectural-opening-status" role="status">{feedback?.epoch===epoch?feedback.text:ready?'現在階・全行・検証後に保存':'現在階を選択してください。'}</div>
  <div className="architectural-opening-status">1:50／1:100・単一列の建具表のみ。規格／施工未認証。</div>
  {offline&&<label className="architectural-opening-file" htmlFor={id}><span>専用フォントパック（ローカル）</span><input id={id} type="file" accept=".json,application/json" disabled={busy!==null} onChange={e=>{const selected=e.target.files?.[0]??null;fileRef.current=selected;setMarkFeedback(null);setFile(selected);}}/></label>}
  {offline&&file&&<span className="architectural-opening-status">{file.name}</span>}
  <button type="button" className="architectural-opening-save" disabled={!ready||busy!==null||offline&&!file} aria-busy={busy===LABEL} onClick={()=>void onSave()}>{busy===LABEL?'検証・書き出し中…':'検索可能PDFを保存（試作）'}</button>
 </div><div className="architectural-opening-content" data-role="architectural-opening-mark-action">
  <div className="architectural-opening-status" role="status">{markFeedback?.epoch===epoch?markFeedback.text:ready?'現在階・開口符号＋建具表':'現在階を選択してください。'}</div>
  <button type="button" className="architectural-opening-save" disabled={!ready||busy!==null||offline&&!file} aria-busy={busy===MARK_LABEL} onClick={()=>void onSaveMark()}>{busy===MARK_LABEL?'検証・書き出し中…':'開口符号＋建具表PDFを保存（試作）'}</button>
 </div></>;
}
export function ArchitecturalOpeningNativePdfDownload({busy,run,...input}:Props){
 const [open,setOpen]=useState(false);
 return <details className="panel-disclosure architectural-opening-disclosure" data-role="architectural-opening-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}>{LABEL}</summary>
  {open&&<Action input={input} busy={busy} run={run}/>}
 </details>;
}
