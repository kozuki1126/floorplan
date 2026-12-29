import {useEffect,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1} from '../lib/atelierDrawingReferenceChainV1';
import {createAtelierReferenceActionControllerV1,inspectAtelierReferenceEligibilityV1,sameAtelierReferenceOwnershipV1,type AtelierReferenceScopeV1,type AtelierReferenceConsentV1,type AtelierReferenceRequestOutcomeV1} from '../lib/atelierDrawingReferenceSessionV1';

export type AtelierDrawingReferenceActionV1={show:boolean;ready:boolean;checking:boolean;request:()=>Promise<AtelierReferenceRequestOutcomeV1>;invalidate:()=>void};
/** Private App hook only. Parent App stillLive guard covers replacement/mode/
 * level generations and current history even when React has not committed. */
export function useAtelierDrawingReferenceAppActionV1(scope:AtelierReferenceScopeV1,stillLive:(scope:AtelierReferenceScopeV1)=>boolean,confirm:(copy:AtelierReferenceConsentV1)=>Promise<boolean>):AtelierDrawingReferenceActionV1{
 const latest=useRef({scope,stillLive,confirm});latest.current={scope,stillLive,confirm};
 const controller=useRef<ReturnType<typeof createAtelierReferenceActionControllerV1>|null>(null);
 if(controller.current===null)controller.current=createAtelierReferenceActionControllerV1({
  enabled:ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1,readScope:()=>latest.current.scope,stillLive:s=>latest.current.stillLive(s),
  confirm:copy=>latest.current.confirm(copy),save:downloadBlob
 });
 const [checked,setChecked]=useState<{scope:AtelierReferenceScopeV1;ready:boolean}|null>(null);
 useEffect(()=>{
  let alive=true;
  if(!ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1||!scope.scopeAllowed||!scope.source){setChecked(null);return()=>{alive=false;};}
  setChecked(null);
  void inspectAtelierReferenceEligibilityV1(scope).then(result=>{
   if(alive&&sameAtelierReferenceOwnershipV1(scope,latest.current.scope)&&latest.current.stillLive(scope))setChecked({scope,ready:result.ok});
  });
  return()=>{alive=false;};
 },[scope.source,scope.liveDocument,scope.owner,scope.presentOwner,scope.replacementEpoch,scope.levelId,scope.levelGeneration,scope.modeGeneration,scope.interactionMode,scope.viewMode,scope.scopeAllowed]);
 useEffect(()=>()=>controller.current?.invalidate(),[]);
 const show=ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1&&scope.scopeAllowed&&scope.liveDocument.project.id==='fiction-atelier-facility-reference-v1'&&scope.levelId==='level_ground'&&scope.viewMode==='plan';
 const actualChecked=checked!==null&&sameAtelierReferenceOwnershipV1(checked.scope,scope);
 const ready=show&&scope.startAllowed&&actualChecked&&checked?.ready===true&&stillLive(scope);
 return {show,ready,checking:show&&!!scope.source&&!actualChecked,request:()=>controller.current!.request(),invalidate:()=>controller.current?.invalidate()};
}
export const ATELIER_REFERENCE_ACTION_LABEL_V1='日本語参考SVG（試験）';
/** Compact private-only row, never presented as a standard drawing format. */
export function AtelierReferenceExportControlV1({action,busy,disabled=false,onClick}:{action:AtelierDrawingReferenceActionV1|undefined;busy:boolean;disabled?:boolean;onClick:()=>Promise<void>}){
 const opener=useRef<HTMLButtonElement>(null);
 if(!action?.show)return null;
 const hint=action.checking?'原本照合中':action.ready?'A3参考・規格／施工／申請未認証':'元のATELIER資料を確認／再読込';
 return <div data-role="atelier-private-reference-action" className="panel-disclosure-content">
  <button ref={opener} type="button" className="secondary wide" style={{minHeight:44}} disabled={disabled||busy||!action.ready} aria-busy={busy} aria-describedby="atelier-private-reference-hint" onKeyDown={e=>{if(e.key===' '||e.code==='Space'||e.key==='Enter')e.stopPropagation();}} onClick={()=>{
   void onClick().finally(()=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const node=opener.current;if(node?.isConnected&&!node.disabled&&(document.activeElement===document.body||document.activeElement===node))node.focus({preventScroll:true});});});
  }}>{busy?'書き出し中…':ATELIER_REFERENCE_ACTION_LABEL_V1}</button>
  <small id="atelier-private-reference-hint">{hint}</small>
 </div>;
}
