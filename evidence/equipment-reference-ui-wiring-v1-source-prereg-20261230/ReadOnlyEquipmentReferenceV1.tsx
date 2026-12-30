import {useMemo,useState} from 'react';
import type {FloorplanDocument,Selection,EntitySelection} from '../types';
import {deriveUtilityReferenceLayerV3} from '../lib/utilityReferencePointLayerV3';
import {directionalApplianceAdvisoryV4} from '../lib/directionalApplianceAdvisoryV4';
import {UtilityReferenceDisclosureV3,UtilityReferencePlanLayerV3} from './UtilityReferenceLayerV3';
import {DirectionalApplianceAdvisoryDisclosureV4} from './DirectionalApplianceAdvisoryDisclosureV4';

export type EquipmentReferenceScopeV1=Readonly<{
 document:FloorplanDocument;selection:Selection;selections:readonly EntitySelection[];
 levelId:string;replacementEpoch:number;levelGeneration:number;modeGeneration:number;modeToken:string;
 eligible:boolean;markerEligible:boolean;
}>;
export function admittedEquipmentReferenceV1(s:EquipmentReferenceScopeV1){
 if(!s.eligible||s.document.project.tenantContext!==undefined||s.selection?.type!=='fixture'||s.selections.length!==1||
 s.selections[0]?.type!=='fixture'||s.selections[0].id!==s.selection.id||
 ![s.replacementEpoch,s.levelGeneration,s.modeGeneration].every(n=>Number.isSafeInteger(n)&&n>=0)||
 s.document.levels.filter(l=>l.id===s.levelId).length!==1)return null;
 const f=s.document.fixtures.filter(f=>f.id===s.selection!.id);
 if(f.length!==1||f[0]!.levelId!==s.levelId)return null;
 return {id:f[0]!.id,locked:!!f[0]!.locked};
}
export function useReadOnlyEquipmentReferenceV1(s:EquipmentReferenceScopeV1){
 const admitted=admittedEquipmentReferenceV1(s);
 const id=admitted?.id??null;
 // The owner is ephemeral and changes on every observed document, selection,
 // lock, modal, level, view or marker availability transition. No persistence.
 const owner=useMemo(()=>({id}),[id,s.document,s.levelId,s.replacementEpoch,s.levelGeneration,s.modeGeneration,s.modeToken,s.eligible,s.markerEligible,admitted?.locked]);
 const [request,setRequest]=useState<{owner:typeof owner;key:string|null}>(()=>({owner,key:null}));
 // React's guarded render-time reset avoids a stale A->B->A marker; no effects
 // write design state. Any conservative owner replacement closes the marker.
 if(request.owner!==owner)setRequest({owner,key:null});
 const currentKey=request.owner===owner?request.key:null;
 const results=useMemo(()=>{
   if(!id)return null;
   const d=s.document;
   const utility=deriveUtilityReferenceLayerV3({document:d,activeLevelId:s.levelId,selection:{type:'fixture',id},selections:[{type:'fixture',id}],sceneEligible:true,replacementEpoch:s.replacementEpoch});
   const direction=directionalApplianceAdvisoryV4({project:d.project,levelId:s.levelId,levels:d.levels,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections},id);
   return {utility,direction};
 },[owner,id,s.document,s.levelId,s.replacementEpoch]);
 if(!results)return {};
 const {utility,direction}=results;
 const utilityApplicable=utility.status!=='hidden'&&utility.status!=='not-applicable';
 const directionApplicable=direction.status!=='not-applicable';
 if(!utilityApplicable&&!directionApplicable)return {};
 const requestedScopeKey=s.markerEligible?currentKey:null;
 const update=(key:string|null)=>{
   if(!s.markerEligible)return;
   const actual='scopeKey' in utility?utility.scopeKey:null;
   if(key!==null&&key!==actual)return;
   setRequest(previous=>previous.owner===owner?{owner,key}:previous);
 };
 return {
  inspector:<section data-role="equipment-reference-pilot-v1" className="panel-block" aria-label="設備設計参考">
    {directionApplicable&&<DirectionalApplianceAdvisoryDisclosureV4 result={direction}/>}
    {utilityApplicable&&<fieldset disabled={!s.markerEligible} style={{border:0,padding:0,margin:0,minWidth:0}}>
      {!s.markerEligible&&<small className="hint">平面参考点は通常の平面表示時のみ表示できます。出典・座標は以下で確認できます。</small>}
      <UtilityReferenceDisclosureV3 result={utility} requestedScopeKey={requestedScopeKey} onRequestScopeKey={update}/>
    </fieldset>}
  </section>,
  plan:s.markerEligible&&utilityApplicable?(scale:number)=><UtilityReferencePlanLayerV3 result={utility} requestedScopeKey={requestedScopeKey} scale={scale}/>:undefined
 };
}
