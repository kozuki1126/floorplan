import type {FloorplanDocument, Selection, EntitySelection} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';

export const JWE_UTILITY_REFERENCE_V1=Object.freeze({
 presetId:'hoshizaki-jwe400tuc',model:'JWE-400TUC',manufacturer:'ホシザキ',revision:'0.1.2',
 sourceUrl:'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF',
 drawing:'D33654 / 2025-03-10',referenceDataSha256:'475e2cc15f5e204022cb2b6b4ff9a66e23a8a4b6e2c45fd5273d07d4e1cebb38',
 nearSha:'0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6',
 bytes:106360,widthMm:600,depthMm:600,heightMm:800
});
const S=JWE_UTILITY_REFERENCE_V1;
const POINTS=[
 {id:'A',kind:'water',subtype:'hot-water-inlet',label:'A 給湯',xMm:135,yMm:131},
 {id:'B',kind:'drain',subtype:'drain-outlet',label:'B 排水',xMm:457,yMm:131},
] as const;
export type UtilityReferencePointV1=Readonly<{
 id:'A'|'B';kind:'water'|'drain';subtype:'hot-water-inlet'|'drain-outlet';label:string;
 x:number;y:number;localXmm:number;localYmm:number;z:null;connectionId:null;
 connectionStatus:'UNVERIFIED';doNotAutoConnect:true;
}>;
export type UtilityReferenceLayerV1=
 |{status:'hidden'|'not-applicable'}
 |{status:'not-assessed';reason:'identity-or-placement';fixtureId:string}
 |{status:'reference-only';fixtureId:string;levelId:string;scopeKey:string;points:readonly UtilityReferencePointV1[];sourceUrl:string;drawing:string};
export type UtilityReferenceScopeV1=Readonly<{
 document:FloorplanDocument;activeLevelId:string;selection:Selection;selections:readonly EntitySelection[];
 /** App transient UI gate; false during topology/gesture/dialog, tenant mode, hidden fixture layer or non-plan views. */
 sceneEligible:boolean;
 /** App document replacement epoch; not persisted or part of export. */
 replacementEpoch:number;
}>;
const exact=(value:number|undefined,mm:number)=>typeof value==='number'&&Number.isFinite(value)&&value===mm/1000;
const finite=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=1e6;
const token=S.presetId+'-'+S.revision+'-near-'+S.nearSha.slice(0,12);
const storageKey='builtin:'+token;
function trig(r:number):readonly [number,number]{
 if(r===0)return [1,0];if(r===90)return [0,1];if(r===180)return [-1,0];if(r===270)return [0,-1];
 const a=r*Math.PI/180;return [Math.cos(a),Math.sin(a)];
}
/** No fixture, catalog, routing or history writes; unknown never implies utility-free. */
export function deriveUtilityReferenceLayerV1(scope:UtilityReferenceScopeV1):UtilityReferenceLayerV1{
 const {document:d,activeLevelId,selection,selections,sceneEligible,replacementEpoch}=scope;
 if(!sceneEligible||!Number.isSafeInteger(replacementEpoch)||replacementEpoch<0||selection?.type!=='fixture'||selections.length!==1||selections[0]?.type!=='fixture'||selections[0].id!==selection.id)return {status:'hidden'};
 const matches=d.fixtures.filter(f=>f.id===selection.id);
 const known=matches.some(f=>f.assetPresetId===S.presetId);
 if(!known)return {status:'not-applicable'};
 const hold=():UtilityReferenceLayerV1=>({status:'not-assessed',reason:'identity-or-placement',fixtureId:selection.id});
 if(matches.length!==1||d.app!=='floorplan'||d.version!==4||typeof d.project.id!=='string'||!d.project.id||d.levels.filter(l=>l.id===activeLevelId).length!==1)return hold();
 const f=matches[0]!;
 const dims=(q:{width:number;depth:number;height?:number})=>exact(q.width,S.widthMm)&&exact(q.depth,S.depthMm)&&exact(q.height,S.heightMm);
 if(f.kind!=='custom'||f.manufacturer!==S.manufacturer||f.model!==S.model||f.sourceUrl!==S.sourceUrl||f.shapeKey!=='dishwasher-undercounter'||f.levelId!==activeLevelId||f.placementMode!=='floor'||f.phase!=='new'||!dims(f)||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||d.fixtures.some(q=>q.supportFixtureId===f.id)||!finite(f.x)||!finite(f.y)||!Number.isFinite(f.rotation)||f.rotation<0||f.rotation>=360||!f.fixtureTypeId)return hold();
 const tt=d.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(tt.length!==1)return hold();
 const t=tt[0]!;if(t.manufacturer!==S.manufacturer||t.model!==S.model||!dims(t)||t.assetModelId!=='builtin-'+token)return hold();
 const aa=d.assets.filter(a=>a.id===t.assetModelId);if(aa.length!==1||d.assets.filter(a=>a.storageKey===storageKey).length!==1)return hold();
 const a=aa[0]!;if(a.storageKey!==storageKey||a.mimeType!=='model/gltf-binary'||a.byteLength!==S.bytes)return hold();
 const manifest=verifiedNativeManifestForPreset(S.presetId,'near',S.revision);
 if(!manifest||manifest.sha256!==S.nearSha||manifest.byteLength!==S.bytes||manifest.placementMode!=='floor'||manifest.dimensionsMm.width!==S.widthMm||manifest.dimensionsMm.depth!==S.depthMm||manifest.dimensionsMm.height!==S.heightMm)return hold();
 const cx=f.x+f.width/2,cy=f.y+f.depth/2,[c,s]=trig(f.rotation);
 const points:UtilityReferencePointV1[]=POINTS.map(p=>{
  const dx=p.xMm/1000-f.width/2,dy=p.yMm/1000-f.depth/2;
  return Object.freeze({id:p.id,kind:p.kind,subtype:p.subtype,label:p.label,x:cx+c*dx-s*dy,y:cy+s*dx+c*dy,localXmm:p.xMm,localYmm:p.yMm,z:null,connectionId:null,connectionStatus:'UNVERIFIED',doNotAutoConnect:true});
 });
 if(points.some(p=>!finite(p.x)||!finite(p.y)))return hold();
 return {status:'reference-only',fixtureId:f.id,levelId:f.levelId,scopeKey:JSON.stringify([d.project.id,replacementEpoch,activeLevelId,f.id,S.referenceDataSha256]),points,sourceUrl:S.sourceUrl,drawing:S.drawing};
}
export function utilityReferenceVisibleV1(result:UtilityReferenceLayerV1,requestedScopeKey:string|null):result is Extract<UtilityReferenceLayerV1,{status:'reference-only'}>{
 return result.status==='reference-only'&&result.scopeKey===requestedScopeKey;
}
