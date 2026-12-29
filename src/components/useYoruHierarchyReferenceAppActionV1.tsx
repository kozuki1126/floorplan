import {useEffect,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {YORU_HIERARCHY_REFERENCE_ENABLED_V1} from '../lib/yoruHierarchyReferenceZipV1';
import {createYoruHierarchyReferenceActionControllerV1,inspectYoruHierarchyReferenceEligibilityV1,sameYoruHierarchyReferenceOwnershipV1,type YoruHierarchyReferenceScopeV1,type YoruHierarchyReferenceConsentV1,type YoruHierarchyReferenceRequestOutcomeV1} from '../lib/yoruHierarchyReferenceSessionV1';

export type YoruHierarchyReferenceActionV1={show:boolean;ready:boolean;checking:boolean;request:()=>Promise<YoruHierarchyReferenceRequestOutcomeV1>;invalidate:()=>void};
/** Private App hook only. Parent App stillLive guard covers replacement/mode/
 * level generations and current history even when React has not committed. */
export function useYoruHierarchyReferenceAppActionV1(scope:YoruHierarchyReferenceScopeV1,stillLive:(scope:YoruHierarchyReferenceScopeV1)=>boolean,confirm:(copy:YoruHierarchyReferenceConsentV1)=>Promise<boolean>):YoruHierarchyReferenceActionV1{
 const latest=useRef({scope,stillLive,confirm});latest.current={scope,stillLive,confirm};
 const controller=useRef<ReturnType<typeof createYoruHierarchyReferenceActionControllerV1>|null>(null);
 if(controller.current===null)controller.current=createYoruHierarchyReferenceActionControllerV1({
  enabled:YORU_HIERARCHY_REFERENCE_ENABLED_V1,readScope:()=>latest.current.scope,stillLive:s=>latest.current.stillLive(s),
  confirm:copy=>latest.current.confirm(copy),save:downloadBlob
 });
 const [checked,setChecked]=useState<{scope:YoruHierarchyReferenceScopeV1;ready:boolean}|null>(null);
 useEffect(()=>{
  let alive=true;
  if(!YORU_HIERARCHY_REFERENCE_ENABLED_V1||!scope.scopeAllowed||!scope.source){setChecked(null);return()=>{alive=false;};}
  setChecked(null);
  void inspectYoruHierarchyReferenceEligibilityV1(scope).then(result=>{
   if(alive&&sameYoruHierarchyReferenceOwnershipV1(scope,latest.current.scope)&&latest.current.stillLive(scope))setChecked({scope,ready:result.ok});
  });
  return()=>{alive=false;};
 },[scope.source,scope.liveDocument,scope.owner,scope.presentOwner,scope.replacementEpoch,scope.levelId,scope.levelGeneration,scope.modeGeneration,scope.interactionMode,scope.viewMode,scope.scopeAllowed]);
 useEffect(()=>()=>controller.current?.invalidate(),[]);
 const show=YORU_HIERARCHY_REFERENCE_ENABLED_V1&&scope.scopeAllowed&&scope.liveDocument.project.id==='business-sample-fictional-ramen-yoru'&&scope.levelId==='level_ground'&&scope.viewMode==='plan';
 const actualChecked=checked!==null&&sameYoruHierarchyReferenceOwnershipV1(checked.scope,scope);
 const ready=show&&scope.startAllowed&&actualChecked&&checked?.ready===true&&stillLive(scope);
 return {show,ready,checking:show&&!!scope.source&&!actualChecked,request:()=>controller.current!.request(),invalidate:()=>controller.current?.invalidate()};
}
export const YORU_HIERARCHY_REFERENCE_ACTION_LABEL_V1='整理参考図ZIP（試験）';
/** Compact private-only row, never presented as a standard drawing format. */
export function YoruHierarchyReferenceExportControlV1({action,busy,disabled=false,onClick}:{action:YoruHierarchyReferenceActionV1|undefined;busy:boolean;disabled?:boolean;onClick:()=>Promise<void>}){
 const opener=useRef<HTMLButtonElement>(null);
 if(!action?.show)return null;
 const hint=action.checking?'原本照合中':action.ready?'A3参考・規格／施工／申請未認証':'元のYORU資料を確認／再読込';
 return <div data-role="yoru-hierarchy-private-reference-action" className="panel-disclosure-content">
  <button ref={opener} type="button" className="secondary wide" style={{minHeight:44}} disabled={disabled||busy||!action.ready} aria-busy={busy} aria-describedby="yoru-hierarchy-private-reference-hint" onKeyDown={e=>{if(e.key===' '||e.code==='Space'||e.key==='Enter')e.stopPropagation();}} onClick={()=>{
   void onClick().finally(()=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const node=opener.current;if(node?.isConnected&&!node.disabled&&(document.activeElement===document.body||document.activeElement===node))node.focus({preventScroll:true});});});
  }}>{busy?'書き出し中…':YORU_HIERARCHY_REFERENCE_ACTION_LABEL_V1}</button>
  <small id="yoru-hierarchy-private-reference-hint">{hint}</small>
 </div>;
}
