import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 BS1096_BG_PRESET_ID,BS2096_BG_PRESET_ID,BS1096_BG_SHAPE,BS2096_BG_SHAPE,isBs096BgPresetId,isBs096BgReference,bs096BgIdentity,bs096BgNominal,bs096BgExplicitFloor,
 checkoutSmalltopNominal,mgf18kNominal,as25cNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const variants=[
 [BS1096_BG_PRESET_ID,BS1096_BG_SHAPE,'BS1-096','820×460×250mm',BS2096_BG_PRESET_ID,BS2096_BG_SHAPE,'BS2-096'],
 [BS2096_BG_PRESET_ID,BS2096_BG_SHAPE,'BS2-096','395×460×250mm×2',BS1096_BG_PRESET_ID,BS1096_BG_SHAPE,'BS1-096']
] as const;
describe.each(variants)('BS096 BG variant %s', (id,shape,model,bowl,otherId,otherShape,otherModel)=>{
 it('registers exact W900 D600 H950, source deck800/BG150, separate bowl and drain facts',()=>{
  const f=make(id),p=findAssetPreset(id)!;
  expect(p).toMatchObject({manufacturer:'マルゼン',model,kind:'sink',category:'kitchen',widthMm:900,depthMm:600,heightMm:950});
  expect(p.sourceNote).toContain('900×600×800mm');expect(p.sourceNote).toContain('固定BG150×60mm');expect(p.sourceNote).toContain(bowl);
  expect(resolveAssetRenderProfile(p.id)).toMatchObject({shapeKey:shape,placementMode:'floor'});
  expect(isBs096BgPresetId(id)).toBe(true);expect(bs096BgIdentity(f)).toBe(true);expect(bs096BgNominal(f)).toBe(true);expect(bs096BgExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:.95,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:id,shapeKey:shape,placementMode:'floor',height:.95,rotation:37.125});
  expect(bs096BgNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects each 1 micrometre dimension edit, deck height, cross-variant tokens and identity edits',()=>{
  const f=make(id);
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:.800},{height:1.0},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'maruzen-bs2-126n'},{assetPresetId:otherId},{shapeKey:undefined},{shapeKey:'sink-single'},{shapeKey:otherShape},
   {assetPresetId:otherId,shapeKey:otherShape},{assetPresetId:otherId,model:otherModel},{shapeKey:otherShape,model:otherModel},
   {manufacturer:'Maruzen'},{manufacturer:'マルゼン '},{model:model+' '},{model:otherModel},{kind:'counter'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isBs096BgReference(g)).toBe(true);expect(bs096BgNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  expect(bs096BgNominal(make(otherId))).toBe(true);
  const authored={...f,height:.8};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(.8);
 });
 it('retains no-support and no-host protections after malformed placement/refs',()=>{
  const f=make(id),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(fixtureSupportPlane(f)).toBeNull();expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(bs096BgNominal(g)).toBe(false);expect(bs096BgExplicitFloor(g)).toBe(false);
   expect(fixtureSupportPlane(g)).toBeNull();expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g,host],3.5)).toBe(0);
   expect(canPreciselyNudgeFixture(g,[g,host])).toBe(false);expect(isFloorFixtureAlignmentReference(host,g)).toBe(false);
   expect(isValidFixtureSupport([g,host],g,host)).toBe(false);
   expect(findFreeFixturePlacement(g,{x:3,y:2},context).found).toBe(false);
   expect(directCeilingReferenceHostElevation(g,3.5,[])).toBeNull();
  }
  const attached={...f,placementMode:'surface' as const,supportFixtureId:'parent'};
  expect(isSurfacePlaceable(attached)).toBe(false);
  expect(applyFixturePatch([host,f],f.id,{placementMode:'surface',supportFixtureId:'parent'}).find(x=>x.id===f.id)?.supportFixtureId).toBeUndefined();
  const wall=createWall(project,{x:0,y:0},{x:10,y:0},'level_ground');
  expect(hasValidWallFixtureHost({...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1},[wall],3.5)).toBe(false);
 });
});
it('preserves existing sink, BW, checkout, MGF and AS25C variants without aliasing',()=>{
 for(const id of ['maruzen-bs2-126n','maruzen-bsm1-126r-bg950','maruzen-bsm1-126rn','maruzen-bw096-bg950','maruzen-bw156-bg950','tanico-tre3s120-bg1000']){
  const f=make(id);expect(isBs096BgReference(f)).toBe(false);expect(bs096BgNominal(f)).toBe(false);
 }
 expect(make('maruzen-bs2-126n')).toMatchObject({width:1.2,depth:.6,height:.8,shapeKey:'sink-double-no-backguard'});
 expect(make('maruzen-bsm1-126r-bg950')).toMatchObject({width:1.2,depth:.6,height:.95,shapeKey:'sink-drainboard-right-backguard'});
 expect(checkoutSmalltopNominal(make('storeexpress-61-830-18-1-white-smalltop-open-h1100'))).toBe(true);
 expect(mgf18kNominal(make('maruzen-mgf18k-bg-chimney1015'))).toBe(true);
 expect(as25cNominal(make('aicohsha-as25c-closed'))).toBe(true);
 const mef=make('maruzen-mef5tae');expect(isBs096BgReference(mef)).toBe(false);expect(isSurfacePlaceable(mef)).toBe(true);
});
