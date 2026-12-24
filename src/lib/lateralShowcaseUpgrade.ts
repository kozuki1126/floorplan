import type {AssetModel, Fixture, FixtureTypeDefinition, Underlay} from '../types';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {findAssetPreset} from '../data/fixtureAssets';
import {assignModelAssetToFixture} from './assetLibrary';
import {fixturePlacementMode} from './fixturePlacement';

export const LATERAL_SHOWCASE_PRESET='storeexpress-lateral-showcase-90-180';
const OLD_MODEL='ラテラルショーケース黒 W90×H180cm';
const OLD_SHAPE='shelf-glass';
const NEW_SHAPE='lateral-glass-showcase-closed';
export type ShowcaseUpgradeState={fixtures:Fixture[];fixtureTypes:FixtureTypeDefinition[];underlays:Underlay[];assets:AssetModel[]};
export type ShowcaseUpgradeStatus={status:'eligible'|'registered'|'blocked';detail:string};

function native() {
  const manifest=builtinManifestForPreset(LATERAL_SHOWCASE_PRESET);
  const asset=builtinAssetForPreset(LATERAL_SHOWCASE_PRESET);
  return manifest&&asset&&manifest.presetId===LATERAL_SHOWCASE_PRESET&&manifest.lod==='near'&&manifest.placementMode==='floor'
    &&manifest.dimensionsMm.width===954&&manifest.dimensionsMm.depth===419&&manifest.dimensionsMm.height===1800
    &&asset.mimeType==='model/gltf-binary'&&asset.byteLength===manifest.byteLength ? asset : null;
}
const sameAsset=(a:AssetModel,b:AssetModel)=>a.id===b.id&&a.storageKey===b.storageKey&&a.mimeType===b.mimeType&&a.byteLength===b.byteLength;
const blocked=(detail:string):ShowcaseUpgradeStatus=>({status:'blocked',detail});
function exactFixture(f:Fixture){
  const catalog=findAssetPreset(LATERAL_SHOWCASE_PRESET);
  return f.assetPresetId===LATERAL_SHOWCASE_PRESET&&f.kind==='shelf'&&f.manufacturer==='ストア・エキスプレス'
    &&(f.model===OLD_MODEL||Boolean(catalog?.model&&f.model===catalog.model))
    &&[[f.width,.954],[f.depth,.419],[f.height,1.8]].every(([value,expected])=>typeof value==='number'&&typeof expected==='number'&&Number.isFinite(value)&&Math.abs(value-expected)<1e-9)
    &&[f.x,f.y,f.rotation].every(Number.isFinite)&&fixturePlacementMode(f)==='floor'
    &&!f.supportFixtureId&&!f.hostWallId&&f.phase!=='demolish';
}
/** Only a selected exact legacy preset can opt in. Old documents are never silently migrated;
 * a registered model status denotes matching metadata, not proof of a currently loaded GLB. */
export function inspectLateralShowcaseUpgrade(state:ShowcaseUpgradeState,id:string,levelId:string):ShowcaseUpgradeStatus|null {
  const f=state.fixtures.find(f=>f.id===id&&f.levelId===levelId);
  if(!f||f.assetPresetId!==LATERAL_SHOWCASE_PRESET)return null;
  if(state.fixtures.filter(item=>item.id===id).length!==1||!exactFixture(f))return blocked('型番・原寸954×419×1800mm・床置き・支持関係を確認してください。');
  const asset=native();if(!asset)return blocked('対応する内蔵実寸モデルを確認できません。');
  if(state.assets.some(item=>(item.id===asset.id||item.storageKey===asset.storageKey)&&!sameAsset(item,asset)))return blocked('内蔵アセットの登録情報が競合しています。');
  const types=f.fixtureTypeId?state.fixtureTypes.filter(t=>t.id===f.fixtureTypeId):[];
  if((f.fixtureTypeId&&types.length!==1)||(!f.fixtureTypeId&&state.fixtureTypes.some(t=>t.id===`type_${f.id}`)))return blocked('什器型の参照情報が一致しません。');
  const registered=types[0]?.assetModelId;
  if(String(f.shapeKey)===NEW_SHAPE&&registered===asset.id&&state.assets.some(item=>sameAsset(item,asset)))return {status:'registered',detail:'専用形状と内蔵実寸GLBの登録情報が一致しています。'};
  if(String(f.shapeKey)!==OLD_SHAPE)return blocked('旧汎用形状からのみ明示的に切り替えられます。');
  if(f.locked||state.fixtures.some(item=>item.supportFixtureId===id))return blocked('ロック中または他機器の支持先として登録されているため、切り替えられません。');
  if(registered&&registered!==asset.id)return blocked('別の3Dモデルを割り当て済みです。上書きしません。');
  return {status:'eligible',detail:'旧汎用形状を対応する専用形状と内蔵実寸GLBへ切り替えられます。'};
}
export function planLateralShowcaseUpgrade<T extends ShowcaseUpgradeState>(state:T,id:string,levelId:string):T|null {
  if(inspectLateralShowcaseUpgrade(state,id,levelId)?.status!=='eligible')return null;
  const asset=native();if(!asset)return null;
  const assigned=assignModelAssetToFixture(state,id,asset.id,levelId);
  if(!assigned)return null;
  const assets=state.assets.some(a=>sameAsset(a,asset))?state.assets:[...state.assets,asset];
  return {...state,assets,fixtureTypes:assigned.fixtureTypes,fixtures:assigned.fixtures.map(f=>f.id===id&&f.levelId===levelId?{...f,shapeKey:NEW_SHAPE as Fixture['shapeKey']}:f)};
}
