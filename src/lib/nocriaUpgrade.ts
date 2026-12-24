import type {AssetModel, Ceiling, Fixture, Level, Opening, Wall} from '../types';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {assignModelAssetToFixture} from './assetLibrary';
import {fixturePlacementMode,hasValidWallFixtureHost} from './fixturePlacement';
import type {ShowcaseUpgradeState,ShowcaseUpgradeStatus} from './lateralShowcaseUpgrade';

export const NOCRIA_PRESET='fujitsu-as-x404r2';
const OLD_SHAPE='aircon-wall', NEW_SHAPE='aircon-wall-dual-side-pods';
export type NocriaUpgradeState=ShowcaseUpgradeState&{levels:Level[];walls:Wall[];ceilings:Ceiling[];openings:Opening[]};
function native() {
  const manifest=builtinManifestForPreset(NOCRIA_PRESET);
  const asset=builtinAssetForPreset(NOCRIA_PRESET);
  return manifest&&asset&&manifest.presetId===NOCRIA_PRESET&&manifest.lod==='near'&&manifest.placementMode==='wall'
    &&manifest.dimensionsMm.width===798&&manifest.dimensionsMm.depth===396&&manifest.dimensionsMm.height===293
    &&asset.mimeType==='model/gltf-binary'&&asset.byteLength===manifest.byteLength?asset:null;
}
const sameAsset=(a:AssetModel,b:AssetModel)=>a.id===b.id&&a.storageKey===b.storageKey&&a.mimeType===b.mimeType&&a.byteLength===b.byteLength;
const blocked=(detail:string):ShowcaseUpgradeStatus=>({status:'blocked',detail});
function exactFixture(f:Fixture) {
  return f.assetPresetId===NOCRIA_PRESET&&f.kind==='aircon'&&f.manufacturer==='富士通ゼネラル'
    &&(f.model==='AS-X404R2W'||f.model==='AS-X404R2-W')
    &&[[f.width,.798],[f.depth,.396],[f.height,.293]].every(([value,expected])=>typeof value==='number'&&typeof expected==='number'&&Number.isFinite(value)&&Math.abs(value-expected)<1e-9)
    &&[f.x,f.y,f.rotation].every(Number.isFinite)&&fixturePlacementMode(f)==='wall'&&!f.supportFixtureId&&f.phase!=='demolish';
}
/** Explicit opt-in only, never alters the authored wall pose or claims installation compliance. */
export function inspectNocriaUpgrade(state:NocriaUpgradeState,id:string,levelId:string):ShowcaseUpgradeStatus|null {
  const f=state.fixtures.find(item=>item.id===id&&item.levelId===levelId);
  if(!f||f.assetPresetId!==NOCRIA_PRESET)return null;
  if(state.fixtures.filter(item=>item.id===id).length!==1||!exactFixture(f))return blocked('型番・本体原寸798×396×293mm・壁付きを確認してください。');
  const levels=state.levels.filter(level=>level.id===levelId);
  const walls=state.walls.filter(wall=>wall.id===f.hostWallId);
  if(levels.length!==1||walls.length!==1||!hasValidWallFixtureHost(f,walls,levels[0].height,state.ceilings.filter(c=>c.levelId===levelId),state.openings))
    return blocked('壁支持面・同階・方向・FL・開口との幾何条件を確認してください。位置は自動補正しません。');
  const asset=native();if(!asset)return blocked('対応する内蔵実寸モデルを確認できません。');
  const matches=state.assets.filter(item=>item.id===asset.id||item.storageKey===asset.storageKey);
  if(matches.length>1||matches.some(item=>!sameAsset(item,asset)))return blocked('内蔵アセットの登録情報が競合しています。');
  const types=f.fixtureTypeId?state.fixtureTypes.filter(t=>t.id===f.fixtureTypeId):[];
  if((f.fixtureTypeId&&types.length!==1)||(!f.fixtureTypeId&&state.fixtureTypes.some(t=>t.id===`type_${f.id}`)))return blocked('什器型の参照情報が一致しません。');
  const registered=types[0]?.assetModelId;
  if(f.shapeKey===NEW_SHAPE&&registered===asset.id&&matches.length===1)return {status:'registered',detail:'専用形状と内蔵実寸GLBの登録情報が一致しています。'};
  if(f.shapeKey!==OLD_SHAPE)return blocked('旧汎用室内機形状からのみ明示的に切り替えられます。');
  if(f.locked||levels[0].locked||state.fixtures.some(item=>item.supportFixtureId===id))return blocked('ロック中または他機器の支持先として登録されているため、切り替えられません。');
  if(registered&&registered!==asset.id)return blocked('別の3Dモデルを割り当て済みです。上書きしません。');
  if(registered&&matches.length!==1)return blocked('既存の3Dモデル登録参照を確認できません。');
  return {status:'eligible',detail:'旧汎用室内機を専用形状と内蔵実寸GLBへ切り替えられます。'};
}
export function planNocriaUpgrade<T extends NocriaUpgradeState>(state:T,id:string,levelId:string):T|null {
  if(inspectNocriaUpgrade(state,id,levelId)?.status!=='eligible')return null;
  const asset=native();if(!asset)return null;
  const assigned=assignModelAssetToFixture(state,id,asset.id,levelId);
  if(!assigned)return null;
  const assets=state.assets.some(a=>sameAsset(a,asset))?state.assets:[...state.assets,asset];
  return {...state,assets,fixtureTypes:assigned.fixtureTypes,fixtures:assigned.fixtures.map(f=>f.id===id&&f.levelId===levelId?{...f,shapeKey:NEW_SHAPE}:f)};
}
