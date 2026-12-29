import {useEffect,useId,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import type {AppDialogCopy} from './AppDialog';
import {captureCanonicalDocument} from '../lib/a3RecoveryCanonicalSource';
import {downloadBlob} from '../lib/exporters';
import {GENERIC_OPENING_PRIVATE_LABEL,genericOpeningPrivateScope,prepareGenericOpeningPrivateSvg} from '../lib/genericOpeningDetailPrivateActionV1';

type Props={
 document:FloorplanDocument;activeLevelId:string;busy:string|null;filenameStem:string;
 run:(label:string,task:()=>Promise<string|void>)=>()=>Promise<void>;
 canStart:()=>boolean;scopeAllowed:boolean;launchAllowed:boolean;requestConsent:(options:AppDialogCopy)=>Promise<boolean>;
 captureOwner:()=>()=>boolean;
};
const hold='照合できません。保存なし。現在の設計正本を確認してください。';
export function GenericOpeningDetailPrivateDownload(props:Props){
 const warningId=useId(),[notice,setNotice]=useState(''),[consenting,setConsenting]=useState(false);
 const consentRef=useRef(false),mounted=useRef(true);
 const live=useRef({doc:props.document,level:props.activeLevelId,scope:props.scopeAllowed,filename:props.filenameStem,epoch:0,props});
 if(live.current.doc!==props.document||live.current.level!==props.activeLevelId||live.current.scope!==props.scopeAllowed||live.current.filename!==props.filenameStem)live.current={doc:props.document,level:props.activeLevelId,scope:props.scopeAllowed,filename:props.filenameStem,epoch:live.current.epoch+1,props};
 else live.current={...live.current,props};
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;live.current={...live.current,epoch:live.current.epoch+1};};},[]);
 if(!genericOpeningPrivateScope(props.document,props.activeLevelId))return null;
 const click=async()=>{
  const selected=live.current,{doc,level,epoch}=selected,initial=captureCanonicalDocument(doc),ownerCurrent=selected.props.captureOwner();
  if(consentRef.current||!selected.props.launchAllowed||!selected.scope||!initial||!ownerCurrent()||!selected.props.canStart()||selected.props.busy!==null)return;
  const current=()=>{
   const n=live.current,cap=captureCanonicalDocument(doc);
   return mounted.current&&ownerCurrent()&&n.epoch===epoch&&n.doc===doc&&n.level===level&&n.scope&&!!cap&&cap.canonicalText===initial.canonicalText&&cap.ownShapeText===initial.ownShapeText;
  };
  consentRef.current=true;setConsenting(true);setNotice('');
  try{
   const yes=await selected.props.requestConsent({title:'建具位置参照図を保存しますか？',message:'現在階の登録建具を照合して、単独の参考SVGを保存します。主図の生成・規格適合・施工・申請の認証はありません。',confirmLabel:'保存',cancelLabel:'キャンセル',tone:'warning'});
   if(!yes){if(mounted.current)setNotice('保存をキャンセルしました。');return;}
   if(!current()||!live.current.props.canStart()){if(mounted.current)setNotice(hold);return;}
   let began=false;
   await selected.props.run(GENERIC_OPENING_PRIVATE_LABEL,async()=>{
    began=true;
    if(!current())throw Error(hold);
    const r=await prepareGenericOpeningPrivateSvg(doc,level,current);
    if(!r.ok||!current())throw Error(hold);
    downloadBlob(r.blob,selected.filename+'_opening-detail-reference.svg');
    return '建具位置参照図（単独参考SVG）を保存しました。';
   })();
   if(!began&&mounted.current)setNotice(hold);
  }catch{if(mounted.current)setNotice(hold);}
  finally{consentRef.current=false;if(mounted.current)setConsenting(false);}
 };
 return <div data-role="generic-opening-detail-private-download" style={{marginTop:8}}>
  <button type="button" className="secondary wide" style={{minHeight:44}} aria-describedby={warningId} aria-haspopup="dialog" aria-busy={consenting||props.busy===GENERIC_OPENING_PRIVATE_LABEL} disabled={!props.scopeAllowed||!props.launchAllowed||consenting||props.busy!==null} onClick={()=>void click()}>{props.busy===GENERIC_OPENING_PRIVATE_LABEL?'照合中…':GENERIC_OPENING_PRIVATE_LABEL}</button>
  <small id={warningId}>現在階・登録{props.document.openings.length}件／単独参考・施工・申請不可</small>
  {!!notice&&<p role="status" aria-atomic="true" className="hint">{notice}</p>}
 </div>;
}
