import {useEffect,useRef,useState} from 'react';
import {downloadBlob} from '../lib/exporters';
import {inspectHibikiContinuationReferenceEligibilityV2,sameHibikiContinuationReferenceOwnershipV2,type HibikiContinuationReferenceScopeV2,type HibikiContinuationReferenceConsentV2,type HibikiContinuationReferenceRequestOutcomeV2} from '../lib/hibikiContinuationReferenceSessionV2';
import {HIBIKI_NATIVE_CONTINUATION_PDF_PRIVATE_ENABLED_V1,createHibikiNativeContinuationPdfActionControllerV1,type HibikiLinkedPrimaryRuntimeV4} from '../lib/hibikiNativeContinuationPdfSessionV1';
import {loadA3NativeVectorFontV1} from '../lib/a3NativeVectorFontLoaderV1';
export type HibikiNativeContinuationPdfActionV1={show:boolean;ready:boolean;checking:boolean;request:()=>Promise<HibikiContinuationReferenceRequestOutcomeV2>;invalidate:()=>void};
export function useHibikiNativeContinuationPdfAppActionV1(scope:HibikiContinuationReferenceScopeV2,stillLive:(scope:HibikiContinuationReferenceScopeV2)=>boolean,confirm:(copy:HibikiContinuationReferenceConsentV2)=>Promise<boolean>,runtime:HibikiLinkedPrimaryRuntimeV4):HibikiNativeContinuationPdfActionV1{
 const latest=useRef({scope,stillLive,confirm});latest.current={scope,stillLive,confirm};
 const controller=useRef<ReturnType<typeof createHibikiNativeContinuationPdfActionControllerV1>|null>(null);
 if(controller.current===null)controller.current=createHibikiNativeContinuationPdfActionControllerV1({enabled:HIBIKI_NATIVE_CONTINUATION_PDF_PRIVATE_ENABLED_V1,readScope:()=>latest.current.scope,stillLive:s=>latest.current.stillLive(s),confirm:copy=>latest.current.confirm(copy),save:downloadBlob,runtime,loadFont:signal=>loadA3NativeVectorFontV1(window.location.href,new URL(import.meta.env.BASE_URL,window.location.href).href,signal)});
 const [checked,setChecked]=useState<{scope:HibikiContinuationReferenceScopeV2;ready:boolean}|null>(null);
 useEffect(()=>{
  let alive=true;
  if(!HIBIKI_NATIVE_CONTINUATION_PDF_PRIVATE_ENABLED_V1||!scope.scopeAllowed||!scope.source){setChecked(null);return()=>{alive=false;};}
  setChecked(null);void inspectHibikiContinuationReferenceEligibilityV2(scope).then(result=>{
   if(alive&&sameHibikiContinuationReferenceOwnershipV2(scope,latest.current.scope)&&latest.current.stillLive(scope))setChecked({scope,ready:result.ok});
  });return()=>{alive=false;};
 },[scope.source,scope.liveDocument,scope.owner,scope.presentOwner,scope.replacementEpoch,scope.levelId,scope.levelGeneration,scope.modeGeneration,scope.interactionMode,scope.viewMode,scope.scopeAllowed]);
 useEffect(()=>()=>controller.current?.invalidate(),[]);
 const show=HIBIKI_NATIVE_CONTINUATION_PDF_PRIVATE_ENABLED_V1&&scope.scopeAllowed&&scope.liveDocument.project.id==='fictional-mini-super-hibiki-20261227'&&scope.levelId==='level_ground'&&scope.viewMode==='plan';
 const actualChecked=checked!==null&&sameHibikiContinuationReferenceOwnershipV2(checked.scope,scope);
 const ready=show&&scope.startAllowed&&actualChecked&&checked?.ready===true&&stillLive(scope);
 return {show,ready,checking:show&&!!scope.source&&!actualChecked,request:()=>controller.current!.request(),invalidate:()=>controller.current?.invalidate()};
}
export const HIBIKI_NATIVE_CONTINUATION_PDF_ACTION_LABEL_V1='図面＋続き表PDF ZIP（参考）';
export function HibikiNativeContinuationPdfExportControlV1({action,busy,disabled=false,onClick}:{action:HibikiNativeContinuationPdfActionV1|undefined;busy:boolean;disabled?:boolean;onClick:()=>Promise<void>}){
 const opener=useRef<HTMLButtonElement>(null);if(!action?.show)return null;
 const hint=action.checking?'原本照合中':action.ready?'本図SVG・続き表PDF2枚・施工未認証':'元のひびき市場資料を確認／再読込';
 return <div data-role="hibiki-native-continuation-pdf-private-reference-action" className="panel-disclosure-content">
  <button ref={opener} type="button" className="secondary wide" style={{minHeight:44}} disabled={disabled||busy||!action.ready} aria-busy={busy} aria-describedby="hibiki-native-continuation-pdf-private-reference-hint" onKeyDown={e=>{if(e.key===' '||e.code==='Space'||e.key==='Enter')e.stopPropagation();}} onClick={()=>{void onClick().finally(()=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{const node=opener.current;if(node?.isConnected&&!node.disabled&&(document.activeElement===document.body||document.activeElement===node))node.focus({preventScroll:true});});});}}>{busy?'書き出し中…':HIBIKI_NATIVE_CONTINUATION_PDF_ACTION_LABEL_V1}</button>
  <small id="hibiki-native-continuation-pdf-private-reference-hint">{hint}</small>
 </div>;
}
