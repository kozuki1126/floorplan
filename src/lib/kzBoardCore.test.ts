import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 KZ_BOARD_DOUBLE_PRESET_ID,KZ_BOARD_SINGLE_PRESET_ID,KZ_BOARD_DOUBLE_SHAPE,KZ_BOARD_SINGLE_SHAPE,isKzBoardPresetId,isKzBoardReference,kzBoardIdentity,kzBoardNominal,kzBoardExplicitFloor,
 sar350tvcNominal,bs096BgNominal,checkoutSmalltopNominal,mgf18kNominal,as25cNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const variants=[
 [KZ_BOARD_DOUBLE_PRESET_ID,KZ_BOARD_DOUBLE_SHAPE,'61-535-29-1',1226,876,'D400×2',KZ_BOARD_SINGLE_PRESET_ID,KZ_BOARD_SINGLE_SHAPE,'61-26-5-1',926,478],
 [KZ_BOARD_SINGLE_PRESET_ID,KZ_BOARD_SINGLE_SHAPE,'61-26-5-1',926,478,'D400×1',KZ_BOARD_DOUBLE_PRESET_ID,KZ_BOARD_DOUBLE_SHAPE,'61-535-29-1',1226,876]
] as const;
for(const [id,shape,model,w,d,stage,otherId,otherShape,otherModel,otherW,otherD] of variants)describe('KZ board standalone '+id,()=>{
 it('registers exact standalone envelope with board and stage count, without adding upper shelves',()=>{
  const f=make(id),p=findAssetPreset(id)!;
  expect(p).toMatchObject({manufacturer:'ストア・エキスプレス',model,kind:'shelf',category:'display',widthMm:w,depthMm:d,heightMm:1200});
  expect(p.sourceNote).toContain('無孔樹脂ボード');expect(p.sourceNote).toContain(stage);expect(p.sourceNote).toContain('メーカー250kg資料値のみ');
  expect(p.sourceNote).toContain('追加棚・連結・キャスター・載置支持対象外');
  expect(resolveAssetRenderProfile(id)).toMatchObject({shapeKey:shape,placementMode:'floor'});
  expect(isKzBoardPresetId(id)).toBe(true);expect(kzBoardIdentity(f)).toBe(true);expect(kzBoardNominal(f)).toBe(true);expect(kzBoardExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.2,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:id,shapeKey:shape,placementMode:'floor',width:w/1000,depth:d/1000,height:1.2,rotation:37.125});
  expect(kzBoardNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects each 1 micrometre dimension edit, connected width, other board variant, and net replacement',()=>{
  const f=make(id);
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {width:w/1000-.026},{width:otherW/1000,depth:otherD/1000},{height:1.65},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'storeexpress-61-651-3-1-black-net-double'},{assetPresetId:otherId},{shapeKey:undefined},{shapeKey:'gondola-double-net-empty-static'},{shapeKey:otherShape},
   {assetPresetId:otherId,shapeKey:otherShape},{assetPresetId:otherId,model:otherModel},{shapeKey:otherShape,model:otherModel},
   {assetPresetId:otherId,shapeKey:otherShape,model:otherModel},
   {manufacturer:'Store Express'},{manufacturer:'ストア・エキスプレス '},{model:model+' '},{model:otherModel},{kind:'counter'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isKzBoardReference(g)).toBe(true);expect(kzBoardNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  expect(kzBoardNominal(make(otherId))).toBe(true);
  const authored={...f,height:1.35};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(1.35);
 });
 it('retains floor-only and no host/support protections after malformed metadata',()=>{
  const f=make(id),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(kzBoardNominal(g)).toBe(false);expect(kzBoardExplicitFloor(g)).toBe(false);
   expect(fixtureSupportPlane(g)).toBeNull();expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g,host],3.5)).toBe(0);
   expect(canPreciselyNudgeFixture(g,[g,host])).toBe(false);expect(isFloorFixtureAlignmentReference(host,g)).toBe(false);
   expect(isValidFixtureSupport([g,host],g,host)).toBe(false);
   expect(findFreeFixturePlacement(g,{x:3,y:2},context).found).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5,[])).toBeNull();
  }
  expect(isSurfacePlaceable({...f,placementMode:'surface',supportFixtureId:'parent'})).toBe(false);
  expect(applyFixturePatch([host,f],f.id,{placementMode:'surface',supportFixtureId:'parent'}).find(x=>x.id===f.id)?.supportFixtureId).toBeUndefined();
  const wall=createWall(project,{x:0,y:0},{x:10,y:0},'level_ground');
  expect(hasValidWallFixtureHost({...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1},[wall],3.5)).toBe(false);
 });
});
it('preserves existing net and other shelf variants and recent strict products',()=>{
 const n1=make('storeexpress-61-651-3-1-black-net-double'),n2=make('storeexpress-61-651-3-4-black-net-double');
 expect(n1).toMatchObject({width:.926,depth:.876,height:1.2,shapeKey:'gondola-double-net-empty-static'});
 expect(n2).toMatchObject({width:.926,depth:.876,height:1.65,shapeKey:'gondola-double-net-empty-static'});
 for(const f of[n1,n2,make('zap-a25706-single-mesh-925515'),make('rakudana-fos-900-470-1500-single-2shelf')]){
  expect(isKzBoardReference(f)).toBe(false);expect(kzBoardNominal(f)).toBe(false);
 }
 expect(sar350tvcNominal(make('panasonic-sar350tvc-open-three-shelf-glass-sides'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs2096-bg950'))).toBe(true);
 expect(checkoutSmalltopNominal(make('storeexpress-61-830-18-1-white-smalltop-open-h1100'))).toBe(true);
 expect(mgf18kNominal(make('maruzen-mgf18k-bg-chimney1015'))).toBe(true);
 expect(as25cNominal(make('aicohsha-as25c-closed'))).toBe(true);
 expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
});
