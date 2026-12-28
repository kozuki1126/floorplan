import type { Fixture } from '../types';
import { fixturePlacementMode, measureSurfaceFixtureSupport } from './fixturePlacement';

/** CG-only metadata for a validated, source-authored UDS reference link.
 * Do not infer a host from overlap; do not claim physical/load certification.
 * All non-target presets are deliberately untouched. */
export function cgUdsAuthoredSupportMetadata(fixture:Fixture,fixtures:Fixture[],rootData:Record<string,unknown>){
  if(fixture.assetPresetId!=='yamato-uds211w10-min168'||rootData.importedAssetVerifiedPresetId!=='yamato-uds211w10-min168')return null;
  if(rootData.selectableId!==fixture.id||rootData.levelId!==fixture.levelId||rootData.importedAssetVerifiedLod!=='near'
    ||rootData.importedAssetVerifiedSha256!=='7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924'
    ||rootData.importedAssetUniformScaleMicrounits!==1000000||fixturePlacementMode(fixture)!=='surface'||fixture.phase==='demolish'
    ||!fixture.supportFixtureId||fixtures.filter(x=>x.id===fixture.id).length!==1||fixtures.filter(x=>x.id===fixture.supportFixtureId).length!==1)throw Error('CG用GLBの秤載置参照が一致しません');
  const m=measureSurfaceFixtureSupport(fixture,fixtures);
  if(!m||m.status!=='grounded'||m.supportId!==fixture.supportFixtureId||m.bottomElevation===null||!Number.isFinite(m.bottomElevation)
    ||m.containment==='overhang'||m.containment===null||m.margins===null||m.margins.minimum< -1e-9
    ||rootData.importedAssetPlacementBaseElevationMm!==Math.round(m.bottomElevation*1000))throw Error('CG用GLBの秤載置参照が一致しません');
  return {importedAssetSurfaceSupportId:m.supportId,importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportScope:'authored-geometric-link-only',importedAssetSupportLoadStatus:'unverified'} as const;
}
