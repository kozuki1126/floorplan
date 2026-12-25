import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 TRE_WT90NB_PRESET_ID,TRE_WT150NB_PRESET_ID,TRE_WT_NB_SHAPE,isTreWtNbPresetId,isTreWtNbReference,treWtNbIdentity,treWtNbNominal,treWtNbExplicitFloor,
 kzBoardNominal,sar350tvcNominal,bs096BgNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const variants=[
 [TRE_WT90NB_PRESET_ID,'TRE-WT-90NB',900,'350mm×2枚',TRE_WT150NB_PRESET_ID,'TRE-WT-150NB',1500],
 [TRE_WT150NB_PRESET_ID,'TRE-WT-150NB',1500,'250mm×1+350mm×3枚',TRE_WT90NB_PRESET_ID,'TRE-WT-90NB',900]
] as const;
describe.each(variants)('TRE WT NB standalone %s',(id,model,w,slats,otherId,otherModel,otherW)=>{
 it('registers exact standalone size and discrete shelf count, with source versus estimated geometry',()=>{
  const f=make(id),p=findAssetPreset(id)!;
  expect(p).toMatchObject({manufacturer:'タニコー',model,kind:'counter',category:'kitchen',widthMm:w,depthMm:600,heightMm:850});
  expect(p.sourceNote).toContain(slats);expect(p.sourceNote).toContain('横桟下FL150');expect(p.sourceNote).toContain('棚上FL175');expect(p.sourceNote).toContain('推定');expect(p.sourceNote).toContain('個別承認図未確認');
  expect(resolveAssetRenderProfile(id)).toMatchObject({shapeKey:TRE_WT_NB_SHAPE,placementMode:'floor'});
  expect(isTreWtNbPresetId(id)).toBe(true);expect(treWtNbIdentity(f)).toBe(true);expect(treWtNbNominal(f)).toBe(true);expect(treWtNbExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:.85,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:id,shapeKey:TRE_WT_NB_SHAPE,placementMode:'floor',width:w/1000,depth:.6,height:.85,rotation:37.125});
  expect(treWtNbNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects each 1 micrometre dimension edit, sibling and old variant misuse',()=>{
  const f=make(id);
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {width:otherW/1000},{width:1.8},{height:1},{height:.8},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'tanico-tre-wt180nb'},{assetPresetId:otherId},{shapeKey:undefined},{shapeKey:'worktable-open'},
   {assetPresetId:otherId,model:otherModel},{manufacturer:'Tanico'},{manufacturer:'タニコー '},{model:model+' '},{model:otherModel},{kind:'shelf'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isTreWtNbReference(g)).toBe(true);expect(treWtNbNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  expect(treWtNbNominal(make(otherId))).toBe(true);
  const authored={...f,height:.9};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(.9);
 });
 it('retains floor-only and no support even though counter is normally supportable',()=>{
  const f=make(id),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(treWtNbNominal(g)).toBe(false);expect(treWtNbExplicitFloor(g)).toBe(false);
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
it('preserves existing TRE180NB, BG, BW and other recent strict products',()=>{
 const old=make('tanico-tre-wt180nb');
 expect(old).toMatchObject({width:1.8,depth:.6,height:.85,shapeKey:'worktable-open',model:'TRE-WT-180NB'});
 for(const f of[old,make('tanico-tre-wt180'),make('tanico-tre-wt120'),make('maruzen-bw126'),make('maruzen-bw126-bg950')]){
  expect(isTreWtNbReference(f)).toBe(false);expect(treWtNbNominal(f)).toBe(false);
 }
 expect(kzBoardNominal(make('storeexpress-61-535-29-1-black-board-double'))).toBe(true);
 expect(kzBoardNominal(make('storeexpress-61-26-5-1-white-board-single'))).toBe(true);
 expect(sar350tvcNominal(make('panasonic-sar350tvc-open-three-shelf-glass-sides'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs2096-bg950'))).toBe(true);
 expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
});
