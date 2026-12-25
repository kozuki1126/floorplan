import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createWall} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {
 MBK4_PRESET_ID,MBK4_SHAPE,isMbk4Reference,mbk4Identity,mbk4Nominal,mbk4ExplicitFloor,
 mrycl06Nominal,hr120btNominal,mgf18kNominal,treWtNbNominal,kzBoardNominal,sar350tvcNominal,bs096BgNominal,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,fixturePlacementBaseElevation,
 measureFixtureAuthoredEnvelope,canPreciselyNudgeFixture,hasValidWallFixtureHost,directCeilingReferenceHostElevation,
 fixturePlacementMode,isFloorFixtureAlignmentReference,applyFixturePatch
} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const make=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),phase:'new',rotation:37.125});
const levels:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false}];
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
const makeMbk=()=>make(MBK4_PRESET_ID);
describe('MBK-4 empty dedicated oven stand reference',()=>{
 it('registers standalone stand850, not assembled 1410 or 1460',()=>{
  const f=makeMbk(),p=findAssetPreset(MBK4_PRESET_ID)!;
  expect(p).toMatchObject({manufacturer:'マルゼン',model:'MBK-4',kind:'custom',category:'kitchen',widthMm:770,depthMm:645,heightMm:850});
  for(const s of ['02710','770×645×850','右開口253','左7段ピッチ88','組合せ名目H1410','1460','差50mm未解決','上面支持','未認証'])expect(p.sourceNote).toContain(s);
  expect(resolveAssetRenderProfile(MBK4_PRESET_ID)).toMatchObject({shapeKey:MBK4_SHAPE,placementMode:'floor'});
  expect(mbk4Identity(f)).toBe(true);expect(mbk4Nominal(f)).toBe(true);expect(mbk4ExplicitFloor(f)).toBe(true);
  expect(fixturePlacementMode(f)).toBe('floor');expect(fixtureSupportPlane(f)).toBeNull();
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:.85,reference:'floor',withinStorey:true});
  expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);expect(JSON.stringify(f)).toBe(before);
  const parsed=parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!;
  expect(parsed.fixtures[0]).toMatchObject({assetPresetId:MBK4_PRESET_ID,shapeKey:MBK4_SHAPE,placementMode:'floor',width:.77,depth:.645,height:.85,rotation:37.125});
  expect(mbk4Nominal(parsed.fixtures[0])).toBe(true);
 });
 it('rejects assembly height, dimension edits, and adjustment and all identity mismatches',()=>{
  const f=makeMbk();
  const edits:Partial<Fixture>[]=[
   {width:f.width+1e-6},{width:f.width-1e-6},{depth:f.depth+1e-6},{depth:f.depth-1e-6},{height:f.height!+1e-6},{height:f.height!-1e-6},
   {height:1.41},{height:1.46},{width:.9},{depth:.8},{height:undefined},{height:Infinity},{x:NaN},{rotation:Infinity},{levelId:''},
   {assetPresetId:undefined},{assetPresetId:'maruzen-mbco4e-fixed805740'},{assetPresetId:'maruzen-mbkh4e-handle680-closed'},
   {shapeKey:undefined},{shapeKey:'proofer-ten-rail-closed-reference'},{shapeKey:'worktable-open'},
   {manufacturer:'Maruzen'},{manufacturer:'マルゼン '},{model:'MBK-4 '},{model:'MBK-S4'},{model:'MBKH-4E'},{model:'MBCO-4E'},{kind:'stove'},
   {adjustment:{kind:'custom-dimension',reason:'edited'}},
  ];
  for(const edit of edits){const g={...f,...edit};expect(isMbk4Reference(g)).toBe(true);expect(mbk4Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();}
  const authored={...f,height:1.25};expect(measureFixtureAuthoredEnvelope(authored,[authored],3.5)?.fl?.top).toBe(1.25);
 });
 it('disallows implicit support, wall and ceiling hosts and malformed floor placement',()=>{
  const f=makeMbk(),host={...createFixture('counter',3,2),width:2,depth:2,height:.8,id:'parent'};
  const child={...make('maruzen-mef5tae'),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,child],child,f)).toBe(false);
  const oven:Fixture={...createFixture('custom',3,2),id:'oven-candidate',manufacturer:'マルゼン',model:'MBCO-4E',width:.77,depth:.645,height:.61,placementMode:'surface',supportFixtureId:f.id};
  expect(isValidFixtureSupport([f,oven],oven,f)).toBe(false);
  expect(applyFixturePatch([f,oven],oven.id,{supportFixtureId:f.id,placementMode:'surface'}).find(x=>x.id===oven.id)?.supportFixtureId).toBeUndefined();

  const invalid:Partial<Fixture>[]=[
   {placementMode:undefined},{placementMode:'surface'},{placementMode:'ceiling'},{placementMode:'wall'},
   {supportFixtureId:'parent'},{supportFixtureId:''},{hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0},{phase:'demolish'},
  ];
  for(const edit of invalid){
   const g={...f,...edit};expect(mbk4Nominal(g)).toBe(false);expect(mbk4ExplicitFloor(g)).toBe(false);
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
it('preserves other existing references and never treats an MBK-S4 / oven as the stand',()=>{
 const mgf=make('maruzen-mgf18k-bg-chimney1015');
 for(const f of[mgf,make('hoshizaki-hr120bt-handle683'),createFixture('custom',3,2)]) {
  expect(isMbk4Reference(f)).toBe(false);expect(mbk4Nominal(f)).toBe(false);
 }
 expect(mbk4Nominal({...makeMbk(),model:'MBKH-4E'})).toBe(false);
 expect(mbk4Nominal({...makeMbk(),model:'MBK-S4'})).toBe(false);
 expect(mgf18kNominal(mgf)).toBe(true);
 expect(mrycl06Nominal(make('maruzen-mrycl06-fixed-lift1190'))).toBe(true);
 expect(hr120btNominal(make('hoshizaki-hr120bt-handle683'))).toBe(true);
 expect(treWtNbNominal(make('tanico-tre-wt90nb'))).toBe(true);
 expect(treWtNbNominal(make('tanico-tre-wt150nb'))).toBe(true);
 expect(kzBoardNominal(make('storeexpress-61-535-29-1-black-board-double'))).toBe(true);
 expect(sar350tvcNominal(make('panasonic-sar350tvc-open-three-shelf-glass-sides'))).toBe(true);
 expect(bs096BgNominal(make('maruzen-bs1096-bg950'))).toBe(true);
 expect(isSurfacePlaceable(make('maruzen-mef5tae'))).toBe(true);
});
