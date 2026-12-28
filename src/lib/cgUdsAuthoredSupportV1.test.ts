import { describe, expect, it } from 'vitest';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';
import { cgUdsAuthoredSupportMetadata } from './cgUdsAuthoredSupportV1';
const host={...createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,1.65,3.65),id:'host',levelId:'ground',x:1.65,y:3.65,rotation:180};
const scale={...createFixtureFromPreset(findAssetPreset('yamato-uds211w10-min168')!,2.426,3.815),id:'scale',levelId:'ground',x:2.426,y:3.815,rotation:180,supportFixtureId:'host'};
const data={selectableId:'scale',levelId:'ground',importedAssetVerifiedPresetId:'yamato-uds211w10-min168',importedAssetVerifiedLod:'near',importedAssetVerifiedSha256:'7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924',importedAssetUniformScaleMicrounits:1000000,importedAssetPlacementBaseElevationMm:850};
describe('CG only authored UDS geometric support metadata',()=>{
 it('preserves exact authored support id without mutating source or claiming load',()=>{const before=JSON.stringify([scale,host,data]);expect(cgUdsAuthoredSupportMetadata(scale,[scale,host],data)).toEqual({importedAssetSurfaceSupportId:'host',importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportScope:'authored-geometric-link-only',importedAssetSupportLoadStatus:'unverified'});expect(JSON.stringify([scale,host,data])).toBe(before);});
 it('rejects missing, wrong-level, unsupported reference, overhang and duplicate host',()=>{
 const bad={...host,assetPresetId:'tanico-tre-wt150nb',width:1.5};
 for(const [child,fixtures]of [[{...scale,supportFixtureId:undefined},[scale,host]],[scale,[scale,{...host,levelId:'other'}]],[scale,[scale,bad]],[{...scale,x:1.64},[scale,host]],[scale,[scale,host,host]]] as const)expect(()=>cgUdsAuthoredSupportMetadata(child,[...fixtures],data)).toThrow('秤載置参照');
 });
 it('rejects raw SHA, LOD, fit, FL and owner mismatch; non-target returns null',()=>{
 for(const d of [{...data,importedAssetVerifiedSha256:'0'},{...data,importedAssetVerifiedLod:'far'},{...data,importedAssetUniformScaleMicrounits:999999},{...data,importedAssetPlacementBaseElevationMm:849},{...data,selectableId:'other'}])expect(()=>cgUdsAuthoredSupportMetadata(scale,[scale,host],d)).toThrow('秤載置参照');
 expect(cgUdsAuthoredSupportMetadata(host,[host],data)).toBeNull();
 });
});
