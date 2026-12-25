/** Explicit window on the live document. Never mounts/persists a normal fixture. */
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import {jsonBlob} from '../lib/exporters';
import {referenceDocumentMatches} from '../lib/dimensionReferenceWorkspaceState';
import {DimensionReferenceWorkspace} from './DimensionReferenceWorkspace';
import './DimensionReferenceAppDialog.css';
export interface DimensionReferenceAppSession {
 readonly document:FloorplanDocument;
 readonly levelId:string;
 readonly opener:HTMLButtonElement;
}
export interface DimensionReferenceBase {readonly raw:string;readonly document:FloorplanDocument;}
/** Source is exactly the ordinary JSON export bytes, not a stale seed or autosave. */
export async function captureDimensionReferenceBase(document:FloorplanDocument):Promise<DimensionReferenceBase>{
 const raw=await jsonBlob(document).text();
 const parsed=JSON.parse(raw) as FloorplanDocument;
 if(!referenceDocumentMatches(raw,parsed))throw Error('invalid canonical document');
 return {raw,document:parsed};
}
export function dimensionReferenceSessionCurrent(session:DimensionReferenceAppSession,currentDocument:FloorplanDocument,currentLevelId:string):boolean{
 return session.document===currentDocument&&session.levelId===currentLevelId;
}
export function DimensionReferenceAppDialog({session,currentDocument,currentLevelId,onClose}:{session:DimensionReferenceAppSession;currentDocument:FloorplanDocument;currentLevelId:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null),requestCloseRef=useRef<(()=>void)|null>(null);
 const [base,setBase]=useState<DimensionReferenceBase|null>(null),[error,setError]=useState(false);
 const current=dimensionReferenceSessionCurrent(session,currentDocument,currentLevelId);
 useLayoutEffect(()=>{
  const node=dialog.current;
  if(!node)return;
  if(!node.open)node.showModal();
  heading.current?.focus({preventScroll:true});
  return()=>{
   if(node.open)node.close();
   requestAnimationFrame(()=>{
    if(document.querySelector('dialog.dimension-reference-app-dialog[open]'))return;
    if(session.opener.isConnected&&!session.opener.disabled&&session.opener.getClientRects().length>0)session.opener.focus({preventScroll:true});
    else if(!document.querySelector('dialog[open]'))document.querySelector<HTMLElement>('.workspace')?.focus({preventScroll:true});
   });
  };
 },[session]);
 useEffect(()=>{
  let active=true;
  captureDimensionReferenceBase(session.document).then(value=>{if(active)setBase(value);},()=>{if(active)setError(true);});
  return()=>{active=false;};
 },[session]);
 function closeRequest(){if(requestCloseRef.current)requestCloseRef.current();else onClose();}
 return <dialog ref={dialog} className="dimension-reference-app-dialog" aria-labelledby="dimension-reference-dialog-title" onCancel={event=>{event.preventDefault();closeRequest();}} onKeyDown={event=>event.stopPropagation()}>
  <div className="dimension-reference-app-context">
   <h2 ref={heading} id="dimension-reference-dialog-title" tabIndex={-1}>寸法参考候補（別作業）</h2>
   <p>元図面のJSONと完全一致する参照だけ読込可能。同じ元図面の作業セッション内で復元してください。通常の図面・積算とは別です。</p>
  </div>
  {base?<DimensionReferenceWorkspace document={base.document} rawDocument={current?base.raw:''} initialLevelId={session.levelId} onClose={onClose} requestCloseRef={requestCloseRef}/>:<div className="dimension-reference-app-pending"><p role={error?'alert':'status'}>{error?'元図面のJSONを取得できませんでした。元図面は変更していません。':'元図面の正準JSONを取得中…'}</p><button type="button" className="secondary" onClick={onClose}>閉じる</button></div>}
 </dialog>;
}
