import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 MGF18K_PRESET_ID,MGF18K_SHAPE,isMgf18kReference,mgf18kIdentity,mgf18kNominal,mgf18kExplicitFloor,
 as25cNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id=MGF18K_PRESET_ID):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('MGF18K fixed static floor-only geometry',()=>{
 it('publishes exact W430 D600 H1015, separate source-only H800 and BG150',()=>{
  const f=make(),p=findAssetPreset(MGF18K_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'マルゼン',model:'MGF-18K',kind:'custom',category:'kitchen',widthMm:430,depthMm:600,heightMm:1015});
  expect(p.sourceNote).toContain('430×600×800mm');expect(p.sourceNote).toContain('背板150mm・固定煙突65mm');expect(p.sourceNote).toContain('右油切板');
  expect(resolveAssetRenderProfile(p.id)).toMatchObject({shapeKey:MGF18K_SHAPE,placementMode:'floor'});
  expect(mgf18kIdentity(f)).toBe(true);expect(mgf18kNominal(f)).toBe(true);expect(mgf18kExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.015,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:MGF18K_PRESET_ID,shapeKey:MGF18K_SHAPE,placementMode:'floor',height:1.015,rotation:37.125});
  expect(mgf18kNominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects every 1 micrometre axis edit, nominal/deck/guard substitutions and identity edits',()=>{
  const f=make();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:.800},{height:.950},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'maruzen-mef5tae'},{shapeKey:undefined},{shapeKey:'fryer-counter'},
   {manufacturer:'Maruzen'},{manufacturer:'マルゼン '},{model:'MGF-18K '},{kind:'counter'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isMgf18kReference(g)).toBe(true);expect(mgf18kNominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:.95};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(.95);
 });
 it('retains no-support/floor-only protections even after invalid host references and kind edits',()=>{
  const f=make(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(fixtureSupportPlane(f)).toBeNull();expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(mgf18kNominal(g)).toBe(false);expect(mgf18kExplicitFloor(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();
   expect(measureFixtureAuthoredEnvelope(g,[g,host],3.5)?.fl).toBeNull();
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
 it('does not substitute AS25C, old MEF5TAE or tentative MREY',()=>{
  const as=make('aicohsha-as25c-closed'),mef=make('maruzen-mef5tae');
  expect(as25cNominal(as)).toBe(true);expect(mgf18kNominal(as)).toBe(false);expect(isMgf18kReference(as)).toBe(false);
  expect(isMgf18kReference(mef)).toBe(false);expect(mef.placementMode).toBe('surface');expect(isSurfacePlaceable(mef)).toBe(true);
  expect(findAssetPreset('maruzen-mrey06-guard950-faucet1040-est')).toBeUndefined();
 });
});
