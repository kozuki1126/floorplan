import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 SAR350TVC_PRESET_ID,SAR350TVC_SHAPE,isSar350tvcReference,sar350tvcIdentity,sar350tvcNominal,sar350tvcExplicitFloor,
 bs096BgNominal,checkoutSmalltopNominal,mgf18kNominal,as25cNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string=SAR350TVC_PRESET_ID):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('SAR-350TVC static open three-shelf side-glass floor-only reference',()=>{
 it('retains fridge kind and publishes exact W890 D600 H1500 with shelf/side removal limits',()=>{
  const f=make(),p=findAssetPreset(SAR350TVC_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'パナソニック',model:'SAR-350TVC',kind:'fridge',category:'refrigeration',widthMm:890,depthMm:600,heightMm:1500});
  expect(p.sourceNote).toContain('棚3段');expect(p.sourceNote).toContain('側板脱着・連結・可動棚');expect(p.sourceNote).toContain('冷却・温度');
  expect(resolveAssetRenderProfile(p.id)).toMatchObject({shapeKey:SAR350TVC_SHAPE,placementMode:'floor'});
  expect(sar350tvcIdentity(f)).toBe(true);expect(sar350tvcNominal(f)).toBe(true);expect(sar350tvcExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.5,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:SAR350TVC_PRESET_ID,shapeKey:SAR350TVC_SHAPE,placementMode:'floor',height:1.5,rotation:37.125});
  expect(sar350tvcNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects all six 1 micrometre axis edits, similar SKU/shape and alternate identity',()=>{
  const f=make();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:1.38},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'panasonic-sar-es120fu-open-glass'},{shapeKey:undefined},{shapeKey:'showcase-island-open-glass'},{shapeKey:'showcase-glass'},
   {manufacturer:'Panasonic'},{manufacturer:'パナソニック '},{model:'SAR-350TVC '},{model:'SAR-ES120FU'},{kind:'custom'},{kind:'counter'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isSar350tvcReference(g)).toBe(true);expect(sar350tvcNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:1.6};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(1.6);
 });
 it('retains no-support/floor-only protections even after hostile host/placement edits',()=>{
  const f=make(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(fixtureSupportPlane(f)).toBeNull();expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(sar350tvcNominal(g)).toBe(false);expect(sar350tvcExplicitFloor(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();
   expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();expect(fixturePlacementBaseElevation(g,[g,host],3.5)).toBe(0);
   expect(canPreciselyNudgeFixture(g,[g,host])).toBe(false);expect(isFloorFixtureAlignmentReference(host,g)).toBe(false);expect(isValidFixtureSupport([g,host],g,host)).toBe(false);
   expect(findFreeFixturePlacement(g,{x:3,y:2},context).found).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5,[])).toBeNull();
  }
  expect(isSurfacePlaceable({...f,placementMode:'surface',supportFixtureId:'parent'})).toBe(false);
  expect(applyFixturePatch([host,f],f.id,{placementMode:'surface',supportFixtureId:'parent'}).find(x=>x.id===f.id)?.supportFixtureId).toBeUndefined();
  const wall=createWall(project,{x:0,y:0},{x:10,y:0},'level_ground');
  expect(hasValidWallFixtureHost({...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1},[wall],3.5)).toBe(false);
 });
 it('preserves old open island and generic refrigeration, earlier dedicated models and ordinary surface behavior',()=>{
  const dedicated=make('panasonic-sar-es120fu-open-glass'),old=make('panasonic-sar-es120fu'),generic=make('showcase-750-550');
  expect(dedicated).toMatchObject({kind:'fridge',width:1.17,depth:.87,height:.83,shapeKey:'showcase-island-open-glass'});
  expect(old).toMatchObject({kind:'fridge',width:1.17,depth:.87,height:.83,shapeKey:'showcase-island'});
  for(const other of [dedicated,old,generic,make('hoshizaki-rts90std-front459'),make('hoshizaki-hrf120bt3-handle683')]){
   expect(isSar350tvcReference(other)).toBe(false);expect(sar350tvcNominal(other)).toBe(false);
  }
  expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
  expect(bs096BgNominal(make('maruzen-bs2096-bg950'))).toBe(true);
  expect(checkoutSmalltopNominal(make('storeexpress-61-830-18-1-white-smalltop-open-h1100'))).toBe(true);
  expect(mgf18kNominal(make('maruzen-mgf18k-bg-chimney1015'))).toBe(true);
  expect(as25cNominal(make('aicohsha-as25c-closed'))).toBe(true);
  expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
 });
});
