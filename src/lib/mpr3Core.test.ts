import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {MPR3_PRESET_ID,MPR3_SHAPE,mpr3Identity,mpr3Nominal,mpr3ExplicitFloor,isMpr3Reference,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,measureFixtureAuthoredEnvelope,directCeilingReferenceHostElevation} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const p=findAssetPreset(MPR3_PRESET_ID)!;
const fixture=():Fixture=>({...createFixtureFromPreset(p,3,2),phase:'new',rotation:37.125});
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const levels:Level[]=[{id:'level_ground',name:'1F',elevation:0,height:3.5,locked:false}];
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('MPR-3 closed drawn reference (not installed envelope)',()=>{
 it('separates catalog case and closed drawn envelope; exact .5 mm depth preserved',()=>{
  const f=fixture();expect(p).toMatchObject({model:'MPR-3',manufacturer:'株式会社マキテック',kind:'custom',category:'furniture',widthMm:857,depthMm:656,heightMm:1700});expect(p.sourceNote).toContain('呼称850×650×1700');expect(p.sourceNote).toContain('販売店別記859×654.5');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:MPR3_SHAPE,placementMode:'floor'});expect(mpr3Identity(f)).toBe(true);expect(mpr3Nominal(f)).toBe(true);
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.7,reference:'floor',withinStorey:true});expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  for(const d of [.65,.6559,.6561,.6545])expect(mpr3Nominal({...f,depth:d})).toBe(false);
  expect(mpr3Nominal(parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!.fixtures[0])).toBe(true);
 });
 it('blocks source, shape, dimension, mount, placement and support mismatch without alias',()=>{
  const f=fixture();const parent={...createFixture('counter',3,2),id:'parent',width:2,depth:2,height:.8};
  const child={...createFixture('custom',3,2),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  const edits:Partial<Fixture>[]=[{width:.8571},{width:.85},{depth:.65},{depth:.6561},{depth:.6545},{height:1.7001},{height:1.710},{height:1.9},{height:undefined},{x:NaN},{rotation:Infinity},{levelId:''},{assetPresetId:undefined},{assetPresetId:'hoshizaki-hr75bt3'},{shapeKey:undefined},{shapeKey:'fridge-four-door-single-refrigerator-closed'},{manufacturer:'Makitech'},{model:'MPR-3C'},{model:'MPR-1'},{model:'MPR-5'},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{kind:'stove'},{adjustment:{kind:'custom-dimension',reason:'edited'}},{placementMode:undefined},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{hostWallId:'w'},{hostWallSide:1},{wallMountBaseElevation:0},{supportFixtureId:'parent'},{phase:'demolish'}];
  for(const e of edits){const g={...f,...e};expect(isMpr3Reference(g)).toBe(true);expect(mpr3Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isSurfacePlaceable(g)).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5)).toBeNull();expect(isValidFixtureSupport([g,parent],g,parent)).toBe(false);expect(isValidFixtureSupport([g,child],child,g)).toBe(false);}
  expect(mpr3ExplicitFloor(f)).toBe(true);
 });
});
