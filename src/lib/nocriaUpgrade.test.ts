import {describe,it,expect} from 'vitest';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectNocriaUpgrade,planNocriaUpgrade,NOCRIA_PRESET,type NocriaUpgradeState} from './nocriaUpgrade';
import type {Fixture,Level,Wall,Opening} from '../types';
const level:Level={id:'level_ground',name:'1階',height:2.8,elevation:0,locked:false};
const wall:Wall={id:'wall',name:'壁',levelId:level.id,start:{x:0,y:0},end:{x:6,y:0},thickness:.24,height:2.8,baseOffset:0,phase:'existing',locked:false};
const old:Fixture={...createFixture('aircon',1,1),id:'old-ac',levelId:level.id,name:'旧室内機 特注名',manufacturer:'富士通ゼネラル',model:'AS-X404R2-W',assetPresetId:NOCRIA_PRESET,shapeKey:'aircon-wall',placementMode:'wall',width:.798,depth:.396,height:.293,x:1.101,y:.12,rotation:180,wallMountBaseElevation:1.9,hostWallId:wall.id,hostWallSide:1,unitCostYen:123456,fixtureTypeId:'shared-old'};
const type={...fixtureTypeFromFixture(old),id:'shared-old',name:'旧型台帳',unitCostYen:123456};
const sibling={...old,id:'peer-ac',x:3.101};
const window:Opening={id:'overlap',name:'窓',kind:'window',hostWallId:wall.id,offset:1.5,width:.8,height:.6,sillHeight:1.7,handing:'left',operation:'fixed',locked:false};
function state(fixtures:Fixture[]=[old,sibling]):NocriaUpgradeState {return {fixtures,fixtureTypes:[type],assets:[],underlays:[],walls:[wall],levels:[level],ceilings:[],openings:[]}}
describe('explicit old Nocria X upgrade',()=>{
 it('changes only selected shape and model, preserving host, FL, pose and cost; clones shared type',()=>{
  const s=state(),before=JSON.stringify(s),asset=builtinAssetForPreset(NOCRIA_PRESET)!;
  expect(asset).not.toBeNull();expect(inspectNocriaUpgrade(s,old.id,old.levelId)?.status).toBe('eligible');
  const next=planNocriaUpgrade(s,old.id,old.levelId)!;
  expect(next.assets).toEqual([asset]);expect(next.fixtures[0]).toEqual({...old,shapeKey:'aircon-wall-dual-side-pods',fixtureTypeId:expect.any(String)});
  expect(next.fixtures[0].fixtureTypeId).not.toBe(type.id);expect(next.fixtures[1]).toBe(sibling);expect(next.fixtureTypes[0]).toBe(type);
  expect(next.fixtureTypes[1]).toEqual({...type,id:next.fixtures[0].fixtureTypeId,assetModelId:asset.id});
  expect(inspectNocriaUpgrade(next,old.id,old.levelId)?.status).toBe('registered');expect(planNocriaUpgrade(next,old.id,old.levelId)).toBeNull();expect(JSON.stringify(s)).toBe(before);
 });
 it('accepts modern alias, keeps existing exact asset and uses original pose in opposite-side geometry',()=>{
  const f:Fixture={...old,model:'AS-X404R2W',fixtureTypeId:undefined,hostWallSide:-1,rotation:0,y:-.516},asset=builtinAssetForPreset(NOCRIA_PRESET)!;
  const s:NocriaUpgradeState={...state([f]),fixtureTypes:[],assets:[asset]};const next=planNocriaUpgrade(s,f.id,f.levelId)!;
  expect(next.assets).toBe(s.assets);expect(next.fixtures[0]).toEqual({...f,shapeKey:'aircon-wall-dual-side-pods',fixtureTypeId:expect.any(String)});expect(next.fixtureTypes[0].assetModelId).toBe(asset.id);
 });
 it.each([
  {...old,depth:.401},{...old,width:.799},{...old,height:undefined},{...old,locked:true},{...old,phase:'demolish' as const},
  {...old,y:.125},{...old,rotation:0},{...old,hostWallId:undefined},{...old,hostWallSide:undefined},{...old,wallMountBaseElevation:2.7},
  {...old,placementMode:'floor' as const},{...old,supportFixtureId:'table'},{...old,model:'other'},{...old,manufacturer:'other'},
  {...old,assetPresetId:'other'},{...old,shapeKey:'aircon-wall-dual-side-pods' as const}
 ])('rejects altered, malformed or unsupported fixture %#',(f)=>expect(planNocriaUpgrade(state([f]),f.id,f.levelId)).toBeNull());
 it('rejects missing or duplicate level/host, locked level, retired/cross-level host and intersecting opening',()=>{
  for(const s of [
   {...state(),levels:[]},{...state(),levels:[level,level]},{...state(),levels:[{...level,locked:true}]},
   {...state(),walls:[]},{...state(),walls:[wall,wall]},{...state(),walls:[{...wall,phase:'demolish' as const}]},
   {...state(),walls:[{...wall,levelId:'other'}]},{...state(),openings:[window]},
   state([old,{...sibling,id:old.id}]),state([old,{...sibling,supportFixtureId:old.id}])
  ])expect(planNocriaUpgrade(s,old.id,old.levelId)).toBeNull();
  expect(planNocriaUpgrade({...state(),openings:[{...window,sillHeight:0,height:1}]},old.id,old.levelId)).not.toBeNull();
 });
 it('rejects conflicting, duplicate, malformed and dangling asset/type registrations',()=>{
  const asset=builtinAssetForPreset(NOCRIA_PRESET)!;
  for(const s of [
   {...state(),fixtureTypes:[{...type,assetModelId:'external'}]}, {...state(),assets:[{...asset,byteLength:asset.byteLength+1}]},
   {...state(),assets:[asset,asset]}, {...state(),assets:[{...asset,id:'other'}]}, {...state(),fixtureTypes:[]},
   {...state(),fixtureTypes:[{...type,assetModelId:asset.id}]}, {...state(),fixtureTypes:[type,type]}
  ])expect(planNocriaUpgrade(s,old.id,old.levelId)).toBeNull();
 });
});
