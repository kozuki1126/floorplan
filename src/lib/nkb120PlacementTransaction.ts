import type {FloorplanDocument,Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {nkb120Nominal} from './fixturePlacement';
import {NKB120_DRAWING} from './nkb120DrawingReference';
import {recheckNkb120PlacementTrial,type Nkb120PlacementTrial,type NkbTrialRequest} from './nkb120PlacementTrial';
type TrialPatch=Pick<FloorplanDocument,'fixtures'|'fixtureTypes'|'assets'>;
export type NkbTrialCommitResult={ok:true;fixtureId:string;patch:TrialPatch}|{ok:false;issue:'stale'|'invalid-id'|'model-conflict'};
/** History has no timestamp. Use the exact issued timestamp only with the same history object. */
export function nkbTrialAuthoringDocument(state:Omit<FloorplanDocument,'app'|'version'|'updatedAt'>,issuedUpdatedAt:string):FloorplanDocument{
 return {...state,app:'floorplan',version:4,updatedAt:issuedUpdatedAt};
}
/** Non-mutating; caller supplies a new ID only after explicit confirmation and CAS. */
export function prepareNkbTrialCommit(doc:FloorplanDocument,request:NkbTrialRequest,preview:Nkb120PlacementTrial,fixtureId:string):NkbTrialCommitResult{
 const fresh=recheckNkb120PlacementTrial(doc,request,preview);
 if(fresh.state!=='preview-only')return {ok:false,issue:'stale'};
 if(!/^fix_[A-Za-z0-9_-]{1,128}$/.test(fixtureId)||doc.fixtures.some(f=>f.id===fixtureId)||doc.fixtureTypes.some(t=>t.id==='type_'+fixtureId))return {ok:false,issue:'invalid-id'};
 const c=fresh.candidate,p=findAssetPreset(c.presetId),profile=resolveAssetRenderProfile(c.presetId);
 const builtin=builtinAssetForPreset(c.presetId,'near',NKB120_DRAWING.revision);
 if(!p||!profile||!builtin||builtin.mimeType!=='model/gltf-binary'||builtin.byteLength!==63396)return {ok:false,issue:'model-conflict'};
 const f:Fixture={id:fixtureId,name:p.label,kind:p.kind,levelId:c.levelId,assetPresetId:p.id,manufacturer:p.manufacturer,model:p.model,sourceUrl:p.sourceUrl,shapeKey:profile.shapeKey,placementMode:'floor',x:c.unrotatedOriginMm[0]/1000,y:c.unrotatedOriginMm[1]/1000,width:p.widthMm/1000,depth:p.depthMm/1000,height:p.heightMm/1000,rotation:c.rotationDeg,color:p.color,locked:false,phase:'new'};
 if(!nkb120Nominal(f))return {ok:false,issue:'model-conflict'};
 const matches=doc.assets.filter(a=>a.id===builtin.id||a.storageKey===builtin.storageKey);
 if(matches.length>1||matches.some(a=>a.id!==builtin.id||a.storageKey!==builtin.storageKey||a.byteLength!==builtin.byteLength||a.mimeType!==builtin.mimeType))return {ok:false,issue:'model-conflict'};
 const assets:AssetModel[]=matches.length?doc.assets:[...doc.assets,builtin];
 const type:FixtureTypeDefinition={...fixtureTypeFromFixture(f),assetModelId:builtin.id};
 return {ok:true,fixtureId,patch:{fixtures:[...doc.fixtures,{...f,fixtureTypeId:type.id}],fixtureTypes:[...doc.fixtureTypes,type],assets}};
}
