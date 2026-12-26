import type { Fixture, FixtureTypeDefinition, AssetModel } from '../types';
import type { VerifiedNativeAsset } from './verifiedImportRegistry';
import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
type Mm=readonly [number,number,number];type FloorTrial=typeof SAR_ES90_TRIAL;
type F=Pick<Fixture,'assetPresetId'|'shapeKey'|'manufacturer'|'model'|'sourceUrl'|'kind'|'placementMode'|'phase'|'supportFixtureId'|'hostWallId'|'hostWallSide'|'wallMountBaseElevation'|'adjustment'|'levelId'|'width'|'depth'|'height'|'x'|'y'|'rotation'|'fixtureTypeId'|'id'>;
const exact=(w:number,d:number,h:number|undefined,mm:Mm)=>w===mm[0]/1000&&d===mm[1]/1000&&h===mm[2]/1000;
export const referencesSarEs90Trial=(c:FloorTrial,f:Pick<F,'assetPresetId'|'shapeKey'>)=>f.assetPresetId===c.presetId||f.shapeKey===c.shapeKey;
export function nominalSarEs90Trial(c:FloorTrial,f:F,ownedLevels:readonly string[]): boolean {
 return f.assetPresetId===c.presetId&&f.shapeKey===c.shapeKey&&f.manufacturer===c.maker&&f.model===c.model&&f.sourceUrl===c.sourceUrl&&f.kind===c.kind&&f.placementMode==='floor'&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined&&f.adjustment===undefined&&!!f.levelId&&ownedLevels.includes(f.levelId)&&exact(f.width,f.depth,f.height,c.closedModelMm)&&[f.x,f.y,f.rotation].every(Number.isFinite);
}
export const rejectSarEs90TrialSupport=(c:FloorTrial,a:Pick<F,'assetPresetId'|'shapeKey'>,b:Pick<F,'assetPresetId'|'shapeKey'>)=>referencesSarEs90Trial(c,a)||referencesSarEs90Trial(c,b);
export function exactSarEs90TrialAdmission(c:FloorTrial,f:F,t:FixtureTypeDefinition,a:AssetModel,v:VerifiedNativeAsset|undefined,ownedLevels:readonly string[],fixtures:readonly F[]): boolean {
 const n=c.lods.near,token=c.presetId+'-'+c.revision+'-near-'+n.sha256.slice(0,12);
 return typeof f.id==='string'&&f.id.trim().length>0&&fixtures.filter(o=>o.id===f.id).length===1&&nominalSarEs90Trial(c,f,ownedLevels)&&!fixtures.some(o=>o.supportFixtureId===f.id)&&f.fixtureTypeId===t.id&&t.manufacturer===c.maker&&t.model===c.model&&exact(t.width,t.depth,t.height,c.closedModelMm)&&t.assetModelId===a.id&&a.id==='builtin-'+token&&a.storageKey==='builtin:'+token&&a.byteLength===n.bytes&&a.mimeType==='model/gltf-binary'&&!!v&&v.presetId===c.presetId&&v.revision===c.revision&&v.lod==='near'&&v.sha256===n.sha256&&v.byteLength===n.bytes&&v.placementMode==='floor'&&v.dimensionsMm.width===c.closedModelMm[0]&&v.dimensionsMm.depth===c.closedModelMm[1]&&v.dimensionsMm.height===c.closedModelMm[2];
}

export const sarEs90TrialPriceNominal=(f:Fixture)=>nominalSarEs90Trial(SAR_ES90_TRIAL,f,[f.levelId]);
