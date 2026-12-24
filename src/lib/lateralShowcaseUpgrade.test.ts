import {describe,it,expect} from 'vitest';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectLateralShowcaseUpgrade,planLateralShowcaseUpgrade,LATERAL_SHOWCASE_PRESET,type ShowcaseUpgradeState} from './lateralShowcaseUpgrade';
import type {Fixture} from '../types';
const legacy:Fixture={...createFixture('shelf',2,2),id:'legacy-lateral',name:'店舗特注名',manufacturer:'ストア・エキスプレス',model:'ラテラルショーケース黒 W90×H180cm',assetPresetId:LATERAL_SHOWCASE_PRESET,shapeKey:'shelf-glass',placementMode:'floor',width:.954,depth:.419,height:1.8,x:1.2235,y:2.3456,rotation:37.125,unitCostYen:123456,fixtureTypeId:'shared-old'};
const type={...fixtureTypeFromFixture(legacy),id:'shared-old',name:'既存型名',unitCostYen:123456};
const sibling={...legacy,id:'legacy-sibling',x:3.1};
function state(fixtures:Fixture[]=[legacy,sibling]):ShowcaseUpgradeState {return {fixtures,fixtureTypes:[type],underlays:[],assets:[]}}
describe('explicit legacy lateral showcase upgrade',()=>{
 it('upgrades only selected old exact preset, preserving original pose, name, cost and shared type peer',()=>{
  const s=state(),before=JSON.stringify(s),asset=builtinAssetForPreset(LATERAL_SHOWCASE_PRESET)!;
  expect(asset).not.toBeNull();expect(inspectLateralShowcaseUpgrade(s,legacy.id,legacy.levelId)?.status).toBe('eligible');
  const next=planLateralShowcaseUpgrade(s,legacy.id,legacy.levelId)!;
  expect(next.assets).toEqual([asset]);expect(next.fixtures[0]).toEqual({...legacy,shapeKey:'lateral-glass-showcase-closed',fixtureTypeId:expect.any(String)});
  expect(next.fixtures[0].fixtureTypeId).not.toBe(type.id);expect(next.fixtures[1]).toBe(sibling);expect(next.fixtureTypes[0]).toBe(type);
  expect(next.fixtureTypes[1]).toEqual({...type,id:next.fixtures[0].fixtureTypeId,assetModelId:asset.id});
  expect(inspectLateralShowcaseUpgrade(next,legacy.id,legacy.levelId)?.status).toBe('registered');expect(planLateralShowcaseUpgrade(next,legacy.id,legacy.levelId)).toBeNull();
  expect(JSON.stringify(s)).toBe(before);
 });
 it('accepts exact SKU identity and untyped legacy item, preserves existing native asset and no duplicate registration',()=>{
  const f={...legacy,model:'61-830-39-2',fixtureTypeId:undefined},asset=builtinAssetForPreset(LATERAL_SHOWCASE_PRESET)!;
  const s:ShowcaseUpgradeState={...state([f]),fixtureTypes:[],assets:[asset]};
  const next=planLateralShowcaseUpgrade(s,f.id,f.levelId)!;expect(next.assets).toBe(s.assets);expect(next.fixtures[0]).toMatchObject({model:f.model,shapeKey:'lateral-glass-showcase-closed',rotation:37.125,unitCostYen:f.unitCostYen});
  expect(next.fixtureTypes[0].assetModelId).toBe(asset.id);
 });
 it('refuses unrelated, altered dimensions/model, wall/surface, lock, unsupported shape, demolished, malformed or duplicate identities',()=>{
  const cases:Fixture[]=[{...legacy,assetPresetId:'other'},{...legacy,model:'unrelated'}, {...legacy,manufacturer:'other'}, {...legacy,width:.955}, {...legacy,depth:.4185},{...legacy,height:undefined},{...legacy,placementMode:'surface'},{...legacy,placementMode:'wall'},{...legacy,locked:true},{...legacy,shapeKey:'shelf-open'},{...legacy,phase:'demolish'},{...legacy,x:NaN},{...legacy,hostWallId:'wall'},{...legacy,supportFixtureId:'table'}];
  for(const f of cases){const s=state([f]);expect(planLateralShowcaseUpgrade(s,f.id,f.levelId)).toBeNull();}
  expect(planLateralShowcaseUpgrade(state([legacy,{...legacy,levelId:'different'}]),legacy.id,legacy.levelId)).toBeNull();
  expect(planLateralShowcaseUpgrade(state([legacy,{...sibling,supportFixtureId:legacy.id}]),legacy.id,legacy.levelId)).toBeNull();
  expect(planLateralShowcaseUpgrade(state(),legacy.id,'other')).toBeNull();
 });
 it('never overwrites a different assigned model, conflicting embedded identity, dangling or colliding type IDs',()=>{
   const asset=builtinAssetForPreset(LATERAL_SHOWCASE_PRESET)!;
   for(const s of [
    {...state(),fixtureTypes:[{...type,assetModelId:'custom-import'}]},
    {...state(),assets:[{...asset,byteLength:asset.byteLength+1}]},
    {...state(),assets:[{...asset,id:'conflict-id'}]},
    {...state(),fixtureTypes:[]},
    {...state([{...legacy,fixtureTypeId:undefined}]),fixtureTypes:[{...type,id:'type_'+legacy.id}]},
   ])expect(planLateralShowcaseUpgrade(s,legacy.id,legacy.levelId)).toBeNull();
 });
});
