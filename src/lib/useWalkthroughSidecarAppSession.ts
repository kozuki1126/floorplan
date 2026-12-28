import {useCallback,useLayoutEffect,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import {downloadBlob} from './exporters';
import {acceptWalkthroughSidecarRecord,canUseWalkthroughSidecarScope,clearWalkthroughSidecarRecord,emptyWalkthroughSidecarSession,prepareWalkthroughSidecarDownload,prepareWalkthroughSidecarImport,reconcileWalkthroughSidecarSession,refreshWalkthroughSidecarRecord,type SidecarOwner,type WalkthroughSidecarIssue,type WalkthroughSidecarRecord,type WalkthroughSidecarScope,type WalkthroughSidecarSession} from './walkthroughSidecarSessionV1';

import {prepareExistingShotEditV1,canAcceptExistingShotEditV1,type WalkthroughExistingShotEditV1,type WalkthroughExistingShotApplyResultV1} from './walkthroughShotInspectorV1';

type Notice=WalkthroughSidecarIssue|'saved'|'cleared'|'applied';
type State={session:WalkthroughSidecarSession;checked:FloorplanDocument|null;pending:boolean;notice?:Notice};
export type WalkthroughAppLease={owner:SidecarOwner;document:FloorplanDocument;eligible:boolean;generation:number};
export function walkthroughAppLeaseIsCurrent(issued:WalkthroughAppLease,current:WalkthroughAppLease|null,replacementEpoch:number):boolean{
 return !!current&&issued===current&&current.eligible&&current.owner.replacementEpoch===replacementEpoch;
}
/** A sidecar edit also owns exact accepted record and checked native snapshot. */
export function walkthroughAppEditLeaseIsCurrent(issued:WalkthroughAppLease,current:WalkthroughAppLease|null,replacementEpoch:number,checked:FloorplanDocument|null,expected:WalkthroughSidecarRecord,accepted:WalkthroughSidecarRecord|null):boolean{
 return walkthroughAppLeaseIsCurrent(issued,current,replacementEpoch)&&checked===issued.document&&expected===accepted;
}
const initial=(owner:SidecarOwner):State=>({session:emptyWalkthroughSidecarSession(owner),checked:null,pending:false});
/** Read-only reference boundary for the separate export scope. No view lease or mutations. */
export function readWalkthroughAcceptedExportReferenceV4(current:Pick<State,'session'|'checked'|'pending'>,expected:FloorplanDocument,epoch:number,liveEpoch:number){
 const record=current.session.record;
 if(liveEpoch!==epoch||current.session.owner.projectId!==expected.project.id||current.session.owner.replacementEpoch!==epoch||current.pending||current.checked!==expected||!record||record.sourceState!=='current')return null;
 return {record,checkedDocument:expected};
}
/** App-lifetime in-memory reference only. Committed layout effect owns
 * generation; replacement epoch is synchronously invalidated before dispatch. */
export function useWalkthroughSidecarAppSession(document:FloorplanDocument,replacementEpoch:number,replacementRef:{readonly current:number},scope:WalkthroughSidecarScope){
 const owner={projectId:document.project.id,replacementEpoch};
 const eligible=canUseWalkthroughSidecarScope(scope);
 const [state,setState]=useState<State>(()=>initial(owner));
 const stateRef=useRef(state),live=useRef<WalkthroughAppLease|null>(null),generation=useRef(0);
 const publish=useCallback((next:State)=>{stateRef.current=next;setState(next);},[]);
 const stillCurrent=useCallback((issued:WalkthroughAppLease)=>walkthroughAppLeaseIsCurrent(issued,live.current,replacementRef.current),[replacementRef]);
 const adopt=useCallback((issued:WalkthroughAppLease,patch:State)=>{
  if(stillCurrent(issued))publish(patch);
 },[stillCurrent,publish]);
 useLayoutEffect(()=>{
  const issued:WalkthroughAppLease={owner:{projectId:document.project.id,replacementEpoch},document,eligible,generation:++generation.current};
  live.current=issued;
  const previous=stateRef.current,session=reconcileWalkthroughSidecarSession(previous.session,issued.owner);
  if(session!==previous.session)publish(initial(issued.owner));
  const current=stateRef.current;
  if(!eligible){if(current.pending||current.notice)publish({...current,pending:false,notice:undefined});}
  else if(current.session.record){
   // Even same document on return to a committed scope is checked again.
   const record=current.session.record;
   publish({...current,pending:true,notice:undefined});
   void refreshWalkthroughSidecarRecord(record.plan,document,()=>stillCurrent(issued)).then(result=>{
    if(!stillCurrent(issued))return;
    const latest=stateRef.current;
    const next=result.ok?result.record:{...record,sourceState:'source-unconfirmed' as const,sourceIssue:undefined};
    adopt(issued,{session:acceptWalkthroughSidecarRecord(latest.session,issued.owner,next,()=>stillCurrent(issued)),checked:document,pending:false,notice:result.ok?undefined:result.issue});
   });
  }
  return ()=>{if(live.current===issued)live.current=null;};
 },[document,replacementEpoch,eligible,stillCurrent,publish,adopt]);
 const onLoad=useCallback((file:File)=>{
  const issued=live.current,current=stateRef.current;
  if(!issued||!stillCurrent(issued)||current.pending)return;
  publish({...current,pending:true,notice:undefined});
  void prepareWalkthroughSidecarImport(file,issued.document,()=>stillCurrent(issued)).then(result=>{
   if(!stillCurrent(issued))return;
   const latest=stateRef.current;
   if(!result.ok){adopt(issued,{...latest,pending:false,notice:result.issue});return;}
   adopt(issued,{session:acceptWalkthroughSidecarRecord(latest.session,issued.owner,result.record,()=>stillCurrent(issued)),checked:issued.document,pending:false});
  });
 },[adopt,publish,stillCurrent]);
 const onApplyEdit=useCallback(async(expected:WalkthroughSidecarRecord,action:WalkthroughExistingShotEditV1):Promise<WalkthroughExistingShotApplyResultV1>=>{
  const issued=live.current,current=stateRef.current;
  if(!issued||current.pending||!walkthroughAppEditLeaseIsCurrent(issued,live.current,replacementRef.current,current.checked,expected,current.session.record))return 'stale';
  const editCurrent=()=>walkthroughAppEditLeaseIsCurrent(issued,live.current,replacementRef.current,stateRef.current.checked,expected,stateRef.current.session.record);
  const edited=prepareExistingShotEditV1(expected,action);
  if(edited.kind!=='changed')return edited.kind;
  publish({...current,pending:true,notice:undefined});
  const result=await refreshWalkthroughSidecarRecord(edited.plan,issued.document,editCurrent);
  if(!editCurrent())return 'stale';
  const latest=stateRef.current;
  if(!latest.pending)return 'stale';
  if(!result.ok||!canAcceptExistingShotEditV1(expected,result.record)){
   adopt(issued,{...latest,pending:false});
   return 'source';
  }
  adopt(issued,{session:acceptWalkthroughSidecarRecord(latest.session,issued.owner,result.record,editCurrent),checked:issued.document,pending:false,notice:'applied'});
  return 'applied';
 },[adopt,publish,replacementRef]);
 const onSave=useCallback(()=>{
  const issued=live.current,current=stateRef.current;
  if(!issued||!stillCurrent(issued)||current.pending||current.checked!==issued.document||!current.session.record)return;
  const result=prepareWalkthroughSidecarDownload(current.session.record.plan,issued.owner,()=>stillCurrent(issued));
  if(!result.ok){adopt(issued,{...current,notice:result.issue});return;}
  if(!stillCurrent(issued))return;
  try{downloadBlob(new Blob([result.file.json],{type:result.file.mediaType}),result.file.filename);}
  catch{adopt(issued,{...current,notice:'save-failed'});return;}
  adopt(issued,{...current,notice:'saved'});
 },[adopt,stillCurrent]);
 const onClear=useCallback(()=>{
  const issued=live.current,current=stateRef.current;
  if(!issued||!stillCurrent(issued)||current.pending||current.checked!==issued.document||!current.session.record)return;
  adopt(issued,{session:clearWalkthroughSidecarRecord(current.session,issued.owner,()=>stillCurrent(issued)),checked:null,pending:false,notice:'cleared'});
 },[adopt,stillCurrent]);
 /** Read-only export reference, deliberately separate from the view editing lease.
  * Source hash is rederived by the production package after this exact reference check. */
 const readAcceptedExportReference=useCallback((expected:FloorplanDocument,epoch:number)=>{
  return readWalkthroughAcceptedExportReferenceV4(stateRef.current,expected,epoch,replacementRef.current);
 },[replacementRef]);
 const session=reconcileWalkthroughSidecarSession(state.session,owner);
 const sameOwner=session===state.session;
 return {scope,owner,session,pending:sameOwner&&(state.pending||!!session.record&&state.checked!==document),notice:sameOwner?state.notice:undefined,onLoad,onSave,onClear,onApplyEdit,readAcceptedExportReference};
}
