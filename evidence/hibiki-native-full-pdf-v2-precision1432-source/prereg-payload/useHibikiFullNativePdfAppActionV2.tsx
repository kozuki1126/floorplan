import {useEffect,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from '../lib/hibikiContinuationReferenceSessionV2';
import {HIBIKI_FULL_NATIVE_PDF_PRIVATE_ENABLED_V2,createHibikiFullNativePdfActionControllerV2,type HibikiLinkedPrimaryRuntimeV4} from '../lib/hibikiFullNativePdfSessionV2';
import {loadA3NativeVectorFontV1} from '../lib/a3NativeVectorFontLoaderV1';
export type HibikiFullNativePdfActionV2={show:boolean;ready:boolean;checking:boolean;request:()=>Promise<HibikiContinuationReferenceRequestOutcomeV2>;invalidate:()=>void};
export function useHibikiFullNativePdfAppActionV2(scope:HibikiContinuationReferenceScopeV2,stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean,confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>,runtime:HibikiLinkedPrimaryRuntimeV4):HibikiFullNativePdfActionV2{
 const latest=useRef({scope,stillLive,confirm});latest.current={scope,stillLive,confirm};
 const controller=useRef<ReturnType<typeof createHibikiFullNativePdfActionControllerV2>|null>(null);
 if(controller.current===null)controller.current=createHibikiFullNativePdfActionControllerV2({enabled:HIBIKI_FULL_NATIVE_PDF_PRIVATE_ENABLED_V2,readScope:()=>latest.current.scope,stillLive:s=>latest.current.stillLive(s),confirm:copy=>latest.current.confirm(copy),save:downloadBlob,runtime,loadFont:signal=>loadA3NativeVectorFontV1(window.location.href,new URL(import.meta.env.BASE_URL,window.location.href).href,signal)});
 const [checked,setChecked]=useState<{scope:HibikiContinuationReferenceScopeV2;ready:boolean}|null>(null);
 useEffect(()=>{
  let alive=true;
  if(!HIBIKI_FULL_NATIVE_PDF_PRIVATE_ENABLED_V2||!scope.scopeAllowed||!scope.source){setChecked(null);return()=>{alive=false;};}
  setChecked(null);void inspectHibikiContinuationReferenceEligibilityV2(scope).then(result=>{
   if(alive&&sameHibikiContinuationReferenceOwnershipV2(scope,latest.current.scope)&&latest.current.stillLive(scope))setChecked({scope,ready:result.ok});
  });return()=>{alive=false;};
 },[scope.source,scope.liveDocument,scope.owner,scope.presentOwner,scope.replacementEpoch,scope.levelId,scope.levelGeneration,scope.modeGeneration,scope.interactionMode,scope.viewMode,scope.scopeAllowed]);
 useEffect(()=>()=>controller.current?.invalidate(),[]);
 const show=HIBIKI_FULL_NATIVE_PDF_PRIVATE_ENABLED_V2&&scope.scopeAllowed&&scope.liveDocument.project.id==='fictional-mini-super-hibiki-20261227'&&scope.levelId==='level_ground'&&scope.viewMode==='plan';
 const actualChecked=checked!==null&&sameHibikiContinuationReferenceOwnershipV2(checked.scope,scope);
 const ready=show&&scope.startAllowed&&actualChecked&&checked?.ready===true&&stillLive(scope);
 return {show,ready,checking:show&&!!scope.source&&!actualChecked,request:()=>controller.current!.request(),invalidate:()=>controller.current?.invalidate()};
}
export const HIBIKI_FULL_NATIVE_PDF_ACTION_LABEL_V2='本図・続き表PDF3枚 ZIP（参考）';
export function HibikiFullNativePdfExportControlV2({action,busy,disabled=false,onClick}:{action:HibikiFullNativePdfActionV2|undefined;busy:boolean;disabled?:boolean;onClick:()=>Promise<void>}){
 const opener=useRef<HTMLButtonElement>(null);if(!action?.show)return null;
 const hint=action.checking?'原本照合中':action.ready?'本図1:100・続き表NTS・施工未認証':'元のひびき市場資料を確認／再読込';
 return <div data-role="hibiki-full-native-pdf-v2-private-reference-action" className="panel-disclosure-content">
  <button ref={opener} type="button" className="secondary wide" style={{minHeight:44}} disabled={disabled||busy||!action.ready} aria-busy={busy} aria-describedby="hibiki-full-native-pdf-v2-private-reference-hint" onKeyDown={e=>{if(e.key===' '||e.code==='Space'||e.key==='Enter')e.stopPropagation();}} onClick={()=>{void onClick().finally(()=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const node=opener.current;if(node?.isConnected&&!node.disabled&&(document.activeElement===document.body||document.activeElement===node))node.focus({preventScroll:true});});});}}>{busy?'書き出し中…':HIBIKI_FULL_NATIVE_PDF_ACTION_LABEL_V2}</button>
  <small id="hibiki-full-native-pdf-v2-private-reference-hint">{hint}</small>
 </div>;
}
