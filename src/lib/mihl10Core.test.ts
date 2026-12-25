import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import type {Fixture,Level} from '../types';
import {MIHL10_PRESET_ID,MIHL10_SHAPE,mihl10Identity,mihl10Nominal,mihl10ExplicitFloor,isMihl10Reference,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,measureFixtureAuthoredEnvelope,directCeilingReferenceHostElevation} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const p=findAssetPreset(MIHL10_PRESET_ID)!;
const fixture=():Fixture=>({...createFixtureFromPreset(p,3,2),phase:'new',rotation:37.125});
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const levels:Level[]=[{id:'level_ground',name:'1F',elevation:0,height:3.5,locked:false}];
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('MIHL-10 estimated planning reference (not installed envelope)',()=>{
 it('separates catalog body, source total height, estimated front projection and authored geometry',()=>{
  const f=fixture();expect(p).toMatchObject({model:'MIHL-10',manufacturer:'マルゼン',widthMm:600,depthMm:765,heightMm:1325,dimensionReference:{manufacturerBodyMm:[600,750,450],manufacturerTotalHeightMm:1325,modeledEnvelopeMm:[600,765,1325],depthProjectionEstimateMm:15,scope:'estimated-front-projection-reference'}});
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:MIHL10_SHAPE,placementMode:'floor'});expect(mihl10Identity(f)).toBe(true);expect(mihl10Nominal(f)).toBe(true);
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.325,reference:'floor',withinStorey:true});expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  expect(fixtureSpecificationAudit(f)).toMatchObject({dimensionStatus:'match',sourceDimensionReference:{editedVsManufacturerBodyMm:[0,15,875],editedVsManufacturerTotalHeightMm:0}});
  for(const [d,ref,nom] of [[.75,-15,0],[.77,5,20]]){
   const g={...f,depth:d};expect(mihl10Nominal(g)).toBe(false);
   const a=fixtureSpecificationAudit(g);expect(a.dimensionStatus).toBe('changed');expect(a.dimensions[1].deltaMm).toBe(ref);expect(a.sourceDimensionReference?.editedVsManufacturerBodyMm[1]).toBe(nom);
  }
  expect(mihl10Nominal(parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!.fixtures[0])).toBe(true);
 });
 it('blocks source, shape, dimension, mount, placement and support mismatch without alias',()=>{
  const f=fixture();const parent={...createFixture('counter',3,2),id:'parent',width:2,depth:2,height:.8};
  const child={...createFixture('custom',3,2),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  const edits:Partial<Fixture>[]=[{width:.6001},{depth:.75},{depth:.7651},{height:1.3251},{height:.45},{height:undefined},{x:NaN},{rotation:Infinity},{levelId:''},{assetPresetId:undefined},{assetPresetId:'maruzen-mih02c-raised135-static'},{shapeKey:undefined},{shapeKey:'induction-single-raised-rear-static'},{manufacturer:'Maruzen'},{model:'MIHL-10S'},{model:'MIHL-10K'},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{kind:'stove'},{adjustment:{kind:'custom-dimension',reason:'edited'}},{placementMode:undefined},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{hostWallId:'w'},{hostWallSide:1},{wallMountBaseElevation:0},{supportFixtureId:'parent'},{phase:'demolish'}];
  for(const e of edits){const g={...f,...e};expect(isMihl10Reference(g)).toBe(true);expect(mihl10Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isSurfacePlaceable(g)).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5)).toBeNull();expect(isValidFixtureSupport([g,parent],g,parent)).toBe(false);expect(isValidFixtureSupport([g,child],child,g)).toBe(false);}
  expect(mihl10ExplicitFloor(f)).toBe(true);
  expect(fixtureSpecificationAudit(parent)).not.toHaveProperty('sourceDimensionReference');
 });
});
