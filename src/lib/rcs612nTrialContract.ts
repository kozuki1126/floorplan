/** Candidate ONLY. Narrow reusable gate for static, floor-supported, untextured, opaque static assets. No app import, native/Fast registration, or production flag. 
 * Caller MUST pass existing authenticateVerifiedNativeAsset result from actual bytes (never document claims), and only from an isolated explicit trial allowlist. */
import type { Fixture, FixtureTypeDefinition, AssetModel } from '../types';
import type { VerifiedNativeAsset } from './verifiedImportRegistry';
type Mm=readonly [number,number,number];type Lod='near'|'mid'|'far';
type Role={readonly name:string;readonly role:string;readonly tri:number;readonly rgb:readonly number[];readonly metal:number;readonly rough:number};
type Raw={readonly sha256:string;readonly bytes:number;readonly roles:readonly Role[];readonly triangles:number;readonly draws:number};
export interface FloorTrial {
 readonly key:string;readonly presetId:string;readonly shapeKey:string;readonly maker:string;readonly model:string;readonly sku:string;readonly kind:string;readonly nominalMm:Mm;readonly closedModelMm:Mm;readonly realOccupiedMm:Mm|null;readonly sourceUrl:string;readonly priceSource:string|null;readonly referencePriceExTaxYen:number|null;readonly rawReceiptSha256:string;readonly retailerPriceTaxInc?:{readonly url:string;readonly standard:number;readonly offer:number;readonly scope:string};readonly priceObservedJst:string;readonly sourceArchive:string;readonly layoutExample:string;readonly layoutStatus:string;readonly revision:string;readonly placement:'floor';readonly admissionScope:'isolated-near-only';readonly appearanceStatus:'illustrative-unverified';readonly installationStatus:'unverified';readonly evidenceStatus:'candidate-visual-HOLD-not-adopted';readonly lods:Readonly<Record<Lod,Raw>>;
}
type F=Pick<Fixture,'assetPresetId'|'shapeKey'|'manufacturer'|'model'|'sourceUrl'|'kind'|'placementMode'|'phase'|'supportFixtureId'|'hostWallId'|'hostWallSide'|'wallMountBaseElevation'|'adjustment'|'levelId'|'width'|'depth'|'height'|'x'|'y'|'rotation'|'fixtureTypeId'|'id'>;
const exact=(w:number,d:number,h:number|undefined,mm:Mm)=>w===mm[0]/1000&&d===mm[1]/1000&&h===mm[2]/1000;
export const referencesTrial=(c:FloorTrial,f:Pick<F,'assetPresetId'|'shapeKey'>)=>f.assetPresetId===c.presetId||f.shapeKey===c.shapeKey;
export function nominalTrial(c:FloorTrial,f:F,ownedLevels:readonly string[]): boolean {
 return f.assetPresetId===c.presetId&&f.shapeKey===c.shapeKey&&f.manufacturer===c.maker&&f.model===c.model&&f.sourceUrl===c.sourceUrl&&f.kind===c.kind&&f.placementMode==='floor'&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined&&f.adjustment===undefined&&!!f.levelId&&ownedLevels.includes(f.levelId)&&exact(f.width,f.depth,f.height,c.closedModelMm)&&[f.x,f.y,f.rotation].every(Number.isFinite);
}
export const rejectTrialSupport=(c:FloorTrial,a:Pick<F,'assetPresetId'|'shapeKey'>,b:Pick<F,'assetPresetId'|'shapeKey'>)=>referencesTrial(c,a)||referencesTrial(c,b);
export function exactTrialAdmission(c:FloorTrial,f:F,t:FixtureTypeDefinition,a:AssetModel,v:VerifiedNativeAsset|undefined,ownedLevels:readonly string[],fixtures:readonly F[]): boolean {
 const n=c.lods.near,token=c.presetId+'-'+c.revision+'-near-'+n.sha256.slice(0,12);
 return typeof f.id==='string'&&f.id.trim().length>0&&fixtures.filter(o=>o.id===f.id).length===1&&nominalTrial(c,f,ownedLevels)&&!fixtures.some(o=>o.supportFixtureId===f.id)&&f.fixtureTypeId===t.id&&t.manufacturer===c.maker&&t.model===c.model&&exact(t.width,t.depth,t.height,c.closedModelMm)&&t.assetModelId===a.id&&a.id==='builtin-'+token&&a.storageKey==='builtin:'+token&&a.byteLength===n.bytes&&a.mimeType==='model/gltf-binary'&&!!v&&v.presetId===c.presetId&&v.revision===c.revision&&v.lod==='near'&&v.sha256===n.sha256&&v.byteLength===n.bytes&&v.placementMode==='floor'&&v.dimensionsMm.width===c.closedModelMm[0]&&v.dimensionsMm.depth===c.closedModelMm[1]&&v.dimensionsMm.height===c.closedModelMm[2];
}
