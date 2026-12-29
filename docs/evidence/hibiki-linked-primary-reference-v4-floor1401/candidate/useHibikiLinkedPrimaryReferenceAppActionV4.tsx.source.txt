import {useEffect,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from '../lib/hibikiContinuationReferenceSessionV2';
import {HIBIKI_LINKED_PRIMARY_PRIVATE_ENABLED_V4,createHibikiLinkedPrimaryReferenceActionControllerV4,type HibikiLinkedPrimaryRuntimeV4} from '../lib/hibikiLinkedPrimaryReferenceSessionV4';
export type HibikiLinkedPrimaryReferenceActionV4={show:boolean;ready:boolean;checking:boolean;request:()=>Promise<HibikiContinuationReferenceRequestOutcomeV2>;invalidate:()=>void};
export function useHibikiLinkedPrimaryReferenceAppActionV4(scope:HibikiContinuationReferenceScopeV2,stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean,confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>,runtime:HibikiLinkedPrimaryRuntimeV4):HibikiLinkedPrimaryReferenceActionV4{
 const latest=useRef({scope,stillLive,confirm});latest.current={scope,stillLive,confirm};
 const controller=useRef<ReturnType<typeof createHibikiLinkedPrimaryReferenceActionControllerV4>|null>(null);
 if(controller.current===null)controller.current=createHibikiLinkedPrimaryReferenceActionControllerV4({enabled:HIBIKI_LINKED_PRIMARY_PRIVATE_ENABLED_V4,readScope:()=>latest.current.scope,stillLive:s=>latest.current.stillLive(s),confirm:copy=>latest.current.confirm(copy),save:downloadBlob,runtime});
 const [checked,setChecked]=useState<{scope:HibikiContinuationReferenceScopeV2;ready:boolean}|null>(null);
 useEffect(()=>{
  let alive=true;
  if(!HIBIKI_LINKED_PRIMARY_PRIVATE_ENABLED_V4||!scope.scopeAllowed||!scope.source){setChecked(null);return()=>{alive=false;};}
  setChecked(null);void inspectHibikiContinuationReferenceEligibilityV2(scope).then(result=>{
   if(alive&&sameHibikiContinuationReferenceOwnershipV2(scope,latest.current.scope)&&latest.current.stillLive(scope))setChecked({scope,ready:result.ok});
  });return()=>{alive=false;};
 },[scope.source,scope.liveDocument,scope.owner,scope.presentOwner,scope.replacementEpoch,scope.levelId,scope.levelGeneration,scope.modeGeneration,scope.interactionMode,scope.viewMode,scope.scopeAllowed]);
 useEffect(()=>()=>controller.current?.invalidate(),[]);
 const show=HIBIKI_LINKED_PRIMARY_PRIVATE_ENABLED_V4&&scope.scopeAllowed&&scope.liveDocument.project.id==='fictional-mini-super-hibiki-20261227'&&scope.levelId==='level_ground'&&scope.viewMode==='plan';
 const actualChecked=checked!==null&&sameHibikiContinuationReferenceOwnershipV2(checked.scope,scope);
 const ready=show&&scope.startAllowed&&actualChecked&&checked?.ready===true&&stillLive(scope);
 return {show,ready,checking:show&&!!scope.source&&!actualChecked,request:()=>controller.current!.request(),invalidate:()=>controller.current?.invalidate()};
}
export const HIBIKI_LINKED_PRIMARY_ACTION_LABEL_V4='平面図＋続き表ZIP（参考・改訂4）';
export function HibikiLinkedPrimaryReferenceExportControlV4({action,busy,disabled=false,onClick}:{action:HibikiLinkedPrimaryReferenceActionV4|undefined;busy:boolean;disabled?:boolean;onClick:()=>Promise<void>}){
 const opener=useRef<HTMLButtonElement>(null);if(!action?.show)return null;
 const hint=action.checking?'原本照合中':action.ready?'本図1枚＋続き表2枚・表記改訂・施工／申請未認証':'元のひびき市場資料を確認／再読込';
 return <div data-role="hibiki-linked-primary-v4-private-reference-action" className="panel-disclosure-content">
  <button ref={opener} type="button" className="secondary wide" style={{minHeight:44}} disabled={disabled||busy||!action.ready} aria-busy={busy} aria-describedby="hibiki-linked-primary-v4-private-reference-hint" onKeyDown={e=>{if(e.key===' '||e.code==='Space'||e.key==='Enter')e.stopPropagation();}} onClick={()=>{void onClick().finally(()=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const node=opener.current;if(node?.isConnected&&!node.disabled&&(document.activeElement===document.body||document.activeElement===node))node.focus({preventScroll:true});});});}}>{busy?'書き出し中…':HIBIKI_LINKED_PRIMARY_ACTION_LABEL_V4}</button>
  <small id="hibiki-linked-primary-v4-private-reference-hint">{hint}</small>
 </div>;
}
