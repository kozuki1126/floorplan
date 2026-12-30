import type {UtilityReferenceScopeV1} from './utilityReferencePointLayerV1';
import type {UtilityReferenceLayerV2} from './utilityReferencePointLayerV2';
import {deriveUtilityReferenceLayerV2} from './utilityReferencePointLayerV2';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';

export const BSHD_UTILITY_REFERENCE_V3=Object.freeze({
 presetId:'maruzen-bshd064h',model:'BSHD-064H',manufacturer:'マルゼン',revision:'0.1.2',
 sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2',
 drawingUrl:'https://www.epoch88.com/wp-content/item_spec/BSHD-064H.pdf#page=1',
 officialPageUrl:'https://www.maruzen-kitchen.co.jp/product/cleaning-all/automatic-hand-wash/item-bshd_010/',
 drawing:'09299 / 2020.7',receiptSha256:'5bf949ba6f925edc7ed958d6b15e706c1cd789dac6f59d49ac80663e2553b6b0',
 nearSha:'f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',
 bytes:69696,widthMm:600,depthMm:450,heightMm:1250
});
const S=BSHD_UTILITY_REFERENCE_V3;
export type HandwashDrainReferenceV3=Readonly<{
 id:'D';kind:'drain';label:'排水';officialX:number;officialY:number;cgProxyX:number;cgProxyY:number;
 localOfficialXmm:300;localOfficialYmm:245;localProxyXmm:300;localProxyYmm:215;
 proxyMinusOfficialLocalYmm:-30;sourceZ:null;connectionId:null;connectionStatus:'UNVERIFIED';doNotAutoConnect:true;
}>;
export type HandwashReferenceV3=
 |{status:'handwash-not-assessed';fixtureId:string;reason:'identity-or-placement'}
 |{status:'handwash-reference-only';fixtureId:string;levelId:string;scopeKey:string;point:HandwashDrainReferenceV3;
  supplyDatum:Readonly<{localLateralXmm:300;planYmm:null;sourceFLmm:970;actualSupplyKind:null;connectionId:null;drawnPlanPoint:false;sourceNominalSiteCatalog:'15A';sourceDrawingThread:'G1/2'}>;
  drainNominal:Readonly<{officialSiteTable:'25A';catalogAndDrawing:'50A';actualSelected:null;status:'CONFLICT_UNCONFIRMED'}>;
  sourceUrl:string;drawingUrl:string;officialPageUrl:string;drawing:string};
export type UtilityReferenceLayerV3=UtilityReferenceLayerV2|HandwashReferenceV3;
const exact=(v:number|undefined,mm:number)=>typeof v==='number'&&Number.isFinite(v)&&v===mm/1000;
const finite=(x:number)=>Number.isFinite(x)&&Math.abs(x)<=1e6;
const token=S.presetId+'-'+S.revision+'-near-'+S.nearSha.slice(0,12),key='builtin:'+token;
function trig(r:number):readonly [number,number]{
 if(r===0)return [1,0];if(r===90)return [0,1];if(r===180)return [-1,0];if(r===270)return [0,-1];
 const a=r*Math.PI/180;return [Math.cos(a),Math.sin(a)];
}
/** New dedicated handwash branch only. All V1/V2 returns are delegated unchanged. */
export function deriveUtilityReferenceLayerV3(scope:UtilityReferenceScopeV1):UtilityReferenceLayerV3{
 const base=deriveUtilityReferenceLayerV2(scope);if(base.status!=='not-applicable')return base;
 const {document:d,activeLevelId,selection,replacementEpoch}=scope;
 if(selection?.type!=='fixture')return base;
 const matches=d.fixtures.filter(f=>f.id===selection.id);
 if(!matches.some(f=>f.assetPresetId===S.presetId))return base;
 const hold=():HandwashReferenceV3=>({status:'handwash-not-assessed',fixtureId:selection.id,reason:'identity-or-placement'});
 if(matches.length!==1||d.app!=='floorplan'||d.version!==4||typeof d.project.id!=='string'||!d.project.id||d.levels.filter(l=>l.id===activeLevelId).length!==1)return hold();
 const f=matches[0]!,dims=(q:{width:number;depth:number;height?:number})=>exact(q.width,S.widthMm)&&exact(q.depth,S.depthMm)&&exact(q.height,S.heightMm);
 if(f.kind!=='custom'||f.manufacturer!==S.manufacturer||f.model!==S.model||f.sourceUrl!==S.sourceUrl||f.shapeKey!=='handwash-dispenser-stand'||f.levelId!==activeLevelId||f.placementMode!=='floor'||f.phase!=='new'||!dims(f)||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||d.fixtures.some(q=>q.supportFixtureId===f.id)||!finite(f.x)||!finite(f.y)||!Number.isFinite(f.rotation)||f.rotation<0||f.rotation>=360||!f.fixtureTypeId)return hold();
 const tt=d.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(tt.length!==1)return hold();
 const t=tt[0]!;if(t.manufacturer!==S.manufacturer||t.model!==S.model||!dims(t)||t.assetModelId!=='builtin-'+token)return hold();
 const aa=d.assets.filter(a=>a.id===t.assetModelId);if(aa.length!==1||d.assets.filter(a=>a.storageKey===key).length!==1)return hold();
 const a=aa[0]!;if(a.storageKey!==key||a.mimeType!=='model/gltf-binary'||a.byteLength!==S.bytes)return hold();
 const m=verifiedNativeManifestForPreset(S.presetId,'near',S.revision);
 if(!m||m.sha256!==S.nearSha||m.byteLength!==S.bytes||m.placementMode!=='floor'||m.dimensionsMm.width!==S.widthMm||m.dimensionsMm.depth!==S.depthMm||m.dimensionsMm.height!==S.heightMm)return hold();
 const cx=f.x+f.width/2,cy=f.y+f.depth/2,[c,s]=trig(f.rotation);
 const xy=(xMm:number,yMm:number)=>{const dx=xMm/1000-f.width/2,dy=yMm/1000-f.depth/2;return {x:cx+c*dx-s*dy,y:cy+s*dx+c*dy}};
 const o=xy(300,245),g=xy(300,215);
 if(![o.x,o.y,g.x,g.y].every(finite))return hold();
 const point:HandwashDrainReferenceV3=Object.freeze({id:'D',kind:'drain',label:'排水',officialX:o.x,officialY:o.y,cgProxyX:g.x,cgProxyY:g.y,
  localOfficialXmm:300,localOfficialYmm:245,localProxyXmm:300,localProxyYmm:215,proxyMinusOfficialLocalYmm:-30,sourceZ:null,connectionId:null,connectionStatus:'UNVERIFIED',doNotAutoConnect:true});
 return {status:'handwash-reference-only',fixtureId:f.id,levelId:f.levelId,scopeKey:JSON.stringify([d.project.id,replacementEpoch,activeLevelId,f.id,S.receiptSha256]),point,
  supplyDatum:{localLateralXmm:300,planYmm:null,sourceFLmm:970,actualSupplyKind:null,connectionId:null,drawnPlanPoint:false,sourceNominalSiteCatalog:'15A',sourceDrawingThread:'G1/2'},
  drainNominal:{officialSiteTable:'25A',catalogAndDrawing:'50A',actualSelected:null,status:'CONFLICT_UNCONFIRMED'},
  sourceUrl:S.sourceUrl,drawingUrl:S.drawingUrl,officialPageUrl:S.officialPageUrl,drawing:S.drawing};
}
export function handwashReferenceVisibleV3(result:UtilityReferenceLayerV3,requestedScopeKey:string|null):result is Extract<HandwashReferenceV3,{status:'handwash-reference-only'}>{
 return result.status==='handwash-reference-only'&&result.scopeKey===requestedScopeKey;
}
