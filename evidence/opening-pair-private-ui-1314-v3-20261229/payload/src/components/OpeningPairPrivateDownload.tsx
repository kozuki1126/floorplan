import {useEffect,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import type {AppDialogCopy} from './AppDialog';
import {captureCanonicalDocument} from '../lib/a3RecoveryCanonicalSource';
import {downloadBlob} from '../lib/exporters';
import {OPENING_PAIR_PRIVATE_LABEL,openingPairPrivateScope,prepareOpeningPairPrivateZipV2,confirmOpeningPairPrivateRequest} from '../lib/openingPairPrivateZipV2';

type Props={document:FloorplanDocument;activeLevelId:string;busy:string|null;run:(label:string,task:()=>Promise<string|void>)=>()=>Promise<void>;canStart:()=>boolean;filenameStem:string;requestConsent:(options:AppDialogCopy)=>Promise<boolean>};
const WARNING_ID='opening-pair-private-warning';
const holdText=(issue:string)=>issue.includes('stale')||issue.includes('source-changed')?'設計内容が変更されました。再度選択してください。':'出力条件を確認できません（主図・建具位置図とも保存なし）。';
/** Only injected in the exact developer-only build. No ordinary runtime import. */
export function OpeningPairPrivateDownload(props:Props){
 const [notice,setNotice]=useState('');
 const [consentPending,setConsentPending]=useState(false);
 const consentRef=useRef(false);
 const live=useRef({doc:props.document,level:props.activeLevelId,epoch:0,props});
 const mounted=useRef(true);
 if(live.current.doc!==props.document||live.current.level!==props.activeLevelId)live.current={doc:props.document,level:props.activeLevelId,epoch:live.current.epoch+1,props};
 else live.current={...live.current,props};
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;live.current={...live.current,epoch:live.current.epoch+1};};},[]);
 if(!openingPairPrivateScope(props.document,props.activeLevelId))return null;
 const click=async()=>{
  const selected=live.current,{doc,level,epoch}=selected,initial=captureCanonicalDocument(doc);
  if(consentRef.current||!initial||!selected.props.canStart()||selected.props.busy!==null||!openingPairPrivateScope(doc,level))return;
  const current=()=>{
   const now=live.current,source=captureCanonicalDocument(doc);
   return mounted.current&&now.epoch===epoch&&now.doc===doc&&now.level===level&&source!==null&&source.canonicalText===initial.canonicalText&&source.ownShapeText===initial.ownShapeText;
  };
  setNotice('');
  // Confirm the explicit optional format, not physical/standard approval.
  consentRef.current=true;setConsentPending(true);
  let decision:Awaited<ReturnType<typeof confirmOpeningPairPrivateRequest>>;
  try{
   decision=await confirmOpeningPairPrivateRequest(doc,level,current,message=>selected.props.requestConsent({title:'建具位置図付きZIPを保存しますか？',message,confirmLabel:'保存',cancelLabel:'キャンセル',tone:'warning'}));
  }finally{
   consentRef.current=false;if(mounted.current)setConsentPending(false);
  }
  if(decision!=='confirmed'){
   if(mounted.current)setNotice(decision==='cancelled'?'保存をキャンセルしました。':holdText('stale-source'));return;
  }
  if(!current()||!live.current.props.canStart()){if(mounted.current)setNotice(holdText('stale-source'));return;}
  await selected.props.run(OPENING_PAIR_PRIVATE_LABEL,async()=>{
   if(!current())throw Error(holdText('stale-source'));
   const r=await prepareOpeningPairPrivateZipV2(doc,level,current);
   if(!r.ok)throw Error(holdText(r.issue));
   if(!current())throw Error(holdText('stale-source'));
   downloadBlob(r.blob,selected.props.filenameStem+'_opening-pair-reference.zip');
   return '主図・建具位置図（SVG 2枚）と照合台帳を保存しました（参考）。';
  })();
 };
 return <div data-role="opening-pair-private-download" style={{marginTop:8}}>
  <button type="button" className="secondary wide" style={{minHeight:44}} aria-describedby={WARNING_ID} aria-haspopup="dialog" aria-busy={consentPending||props.busy===OPENING_PAIR_PRIVATE_LABEL} disabled={consentPending||props.busy!==null} onClick={click}>{props.busy===OPENING_PAIR_PRIVATE_LABEL?'照合中…':OPENING_PAIR_PRIVATE_LABEL}</button>
  <small id={WARNING_ID}>SVG 2枚・建具5件を照合／施工・申請不可</small>
  {!!notice&&<p role="status" aria-atomic="true" className="hint">{notice}</p>}
 </div>;
}
