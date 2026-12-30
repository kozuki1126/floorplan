import type {UtilityReferenceScopeV1,UtilityReferenceLayerV1} from './utilityReferencePointLayerV1';
import {deriveUtilityReferenceLayerV1} from './utilityReferencePointLayerV1';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';

export const BS2_UTILITY_REFERENCE_V2=Object.freeze({
 presetId:'maruzen-bs2-126n',model:'BS2-126N',manufacturer:'マルゼン',revision:'0.1.1',
 sourceUrl:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf',
 drawing:'07276 / 2018.8',receiptSha256:'ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35',
 nearSha:'53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',
 bytes:173480,widthMm:1200,depthMm:600,heightMm:800
});
const S=BS2_UTILITY_REFERENCE_V2;
const POINTS=[{id:'D1',label:'排水1',xMm:310},{id:'D2',label:'排水2',xMm:890}] as const;
const officialYmm=355,proxyYmm=325;
export type SinkUtilityPointV2=Readonly<{
 id:'D1'|'D2';kind:'drain';label:string;officialX:number;officialY:number;cgProxyX:number;cgProxyY:number;
 localOfficialXmm:number;localOfficialYmm:355;localProxyXmm:number;localProxyYmm:325;
 proxyMinusOfficialLocalYmm:-30;sourceZ:null;proxyConnectorHeightUnknown:true;
 connectionId:null;connectionStatus:'UNVERIFIED';doNotAutoConnect:true;
}>;
export type SinkUtilityReferenceV2=
 |{status:'sink-not-assessed';fixtureId:string;reason:'identity-or-placement'}
 |{status:'sink-reference-only';fixtureId:string;levelId:string;scopeKey:string;points:readonly SinkUtilityPointV2[];sourceUrl:string;drawing:string;waterInlet:null;proxyReferenceOnly:true};
export type UtilityReferenceLayerV2=UtilityReferenceLayerV1|SinkUtilityReferenceV2;
const exact=(value:number|undefined,mm:number)=>typeof value==='number'&&Number.isFinite(value)&&value===mm/1000;
const finite=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=1e6;
const token=S.presetId+'-'+S.revision+'-near-'+S.nearSha.slice(0,12),key='builtin:'+token;
function trig(r:number):readonly [number,number]{
 if(r===0)return [1,0];if(r===90)return [0,1];if(r===180)return [-1,0];if(r===270)return [0,-1];
 const a=r*Math.PI/180;return [Math.cos(a),Math.sin(a)];
}
/** Add only BS2; every existing JWE or non-BS2 V1 response is returned directly, not reconstructed. */
export function deriveUtilityReferenceLayerV2(scope:UtilityReferenceScopeV1):UtilityReferenceLayerV2{
 const base=deriveUtilityReferenceLayerV1(scope);
 if(base.status!=='not-applicable')return base;
 const {document:d,activeLevelId,selection,replacementEpoch}=scope;
 if(selection?.type!=='fixture')return base;
 const matches=d.fixtures.filter(f=>f.id===selection.id);
 if(!matches.some(f=>f.assetPresetId===S.presetId))return base;
 const hold=():SinkUtilityReferenceV2=>({status:'sink-not-assessed',fixtureId:selection.id,reason:'identity-or-placement'});
 if(matches.length!==1||d.app!=='floorplan'||d.version!==4||typeof d.project.id!=='string'||!d.project.id||d.levels.filter(l=>l.id===activeLevelId).length!==1)return hold();
 const f=matches[0]!,dims=(q:{width:number;depth:number;height?:number})=>exact(q.width,S.widthMm)&&exact(q.depth,S.depthMm)&&exact(q.height,S.heightMm);
 if(f.kind!=='custom'||f.manufacturer!==S.manufacturer||f.model!==S.model||f.sourceUrl!==S.sourceUrl||f.shapeKey!=='sink-double-no-backguard'||f.levelId!==activeLevelId||f.placementMode!=='floor'||f.phase!=='new'||!dims(f)||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||d.fixtures.some(q=>q.supportFixtureId===f.id)||!finite(f.x)||!finite(f.y)||!Number.isFinite(f.rotation)||f.rotation<0||f.rotation>=360||!f.fixtureTypeId)return hold();
 const tt=d.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(tt.length!==1)return hold();
 const t=tt[0]!;if(t.manufacturer!==S.manufacturer||t.model!==S.model||!dims(t)||t.assetModelId!=='builtin-'+token)return hold();
 const aa=d.assets.filter(a=>a.id===t.assetModelId);if(aa.length!==1||d.assets.filter(a=>a.storageKey===key).length!==1)return hold();
 const a=aa[0]!;if(a.storageKey!==key||a.mimeType!=='model/gltf-binary'||a.byteLength!==S.bytes)return hold();
 const m=verifiedNativeManifestForPreset(S.presetId,'near',S.revision);
 if(!m||m.sha256!==S.nearSha||m.byteLength!==S.bytes||m.placementMode!=='floor'||m.dimensionsMm.width!==S.widthMm||m.dimensionsMm.depth!==S.depthMm||m.dimensionsMm.height!==S.heightMm)return hold();
 const cx=f.x+f.width/2,cy=f.y+f.depth/2,[c,s]=trig(f.rotation);
 const xy=(xMm:number,yMm:number)=>{const dx=xMm/1000-f.width/2,dy=yMm/1000-f.depth/2;return {x:cx+c*dx-s*dy,y:cy+s*dx+c*dy}};
 const points:SinkUtilityPointV2[]=POINTS.map(p=>{const o=xy(p.xMm,officialYmm),g=xy(p.xMm,proxyYmm);const item:SinkUtilityPointV2={
  id:p.id,kind:'drain',label:p.label,officialX:o.x,officialY:o.y,cgProxyX:g.x,cgProxyY:g.y,
  localOfficialXmm:p.xMm,localOfficialYmm:355,localProxyXmm:p.xMm,localProxyYmm:325,
  proxyMinusOfficialLocalYmm:-30,sourceZ:null,proxyConnectorHeightUnknown:true,connectionId:null,connectionStatus:'UNVERIFIED',doNotAutoConnect:true
 };return Object.freeze(item)});
 if(points.some(p=>![p.officialX,p.officialY,p.cgProxyX,p.cgProxyY].every(finite)))return hold();
 return {status:'sink-reference-only',fixtureId:f.id,levelId:f.levelId,scopeKey:JSON.stringify([d.project.id,replacementEpoch,activeLevelId,f.id,S.receiptSha256]),points,sourceUrl:S.sourceUrl,drawing:S.drawing,waterInlet:null,proxyReferenceOnly:true};
}
export function sinkReferenceVisibleV2(result:UtilityReferenceLayerV2,requestedScopeKey:string|null):result is Extract<SinkUtilityReferenceV2,{status:'sink-reference-only'}>{
 return result.status==='sink-reference-only'&&result.scopeKey===requestedScopeKey;
}
