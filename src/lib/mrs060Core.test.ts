import {describe,expect,it} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import type {Fixture,Level} from '../types';
import {MRS060_PRESET_ID,MRS060_SHAPE,mrs060Identity,mrs060Nominal,mrs060ExplicitFloor,isMrs060Reference,fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable,measureFixtureAuthoredEnvelope,directCeilingReferenceHostElevation} from './fixturePlacement';
import {findFreeFixturePlacement} from './fixtureAutoPlacement';
const p=findAssetPreset(MRS060_PRESET_ID)!;
const fixture=():Fixture=>({...createFixtureFromPreset(p,3,2),phase:'new',rotation:37.125});
const project={...createDefaultProject('retail'),frontage:10,depth:8,shellPolygon:undefined};
const levels:Level[]=[{id:'level_ground',name:'1F',elevation:0,height:3.5,locked:false}];
const context={project,levelId:'level_ground',levels,fixtures:[],walls:[],obstacles:[],verticalConnections:[]};
describe('MRS-060FWSR2-15 closed drawn reference (not installed envelope)',()=>{
 it('separates catalog case and closed drawn envelope; exact .5 mm depth preserved',()=>{
  const f=fixture();expect(p).toMatchObject({model:'MRS-060FWSR2-15',manufacturer:'フクシマガリレイ株式会社',kind:'fridge',category:'refrigeration',widthMm:602,depthMm:743.5,heightMm:1500});expect(p.sourceNote).toContain('公称600(正面602)×650×1500mm');expect(p.sourceNote).toContain('三重玻璃は資料値、実モデル単一透過面');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:MRS060_SHAPE,placementMode:'floor'});expect(mrs060Identity(f)).toBe(true);expect(mrs060Nominal(f)).toBe(true);
  const before=JSON.stringify(f);expect(measureFixtureAuthoredEnvelope(f,[f],3.5)?.fl).toEqual({bottom:0,top:1.5,reference:'floor',withinStorey:true});expect(findFreeFixturePlacement(f,{x:3,y:2},context).found).toBe(true);
  expect(JSON.stringify(f)).toBe(before);
  for(const d of [.65,.7434,.7436,1.262])expect(mrs060Nominal({...f,depth:d})).toBe(false);
  expect(mrs060Nominal(parseDocument(JSON.stringify(makeDocument(project,[],[f],[])))!.fixtures[0])).toBe(true);
 });
 it('blocks source, shape, dimension, mount, placement and support mismatch without alias',()=>{
  const f=fixture();const parent={...createFixture('counter',3,2),id:'parent',width:2,depth:2,height:.8};
  const child={...createFixture('custom',3,2),id:'child',placementMode:'surface' as const,supportFixtureId:f.id};
  const edits:Partial<Fixture>[]=[{width:.6021},{width:.6},{depth:.65},{depth:.7436},{depth:1.262},{height:1.5001},{height:1.510},{height:1.9},{height:undefined},{x:NaN},{rotation:Infinity},{levelId:''},{assetPresetId:undefined},{assetPresetId:'hoshizaki-hr75bt3'},{shapeKey:undefined},{shapeKey:'fridge-four-door-single-refrigerator-closed'},{manufacturer:'Galilei'},{model:'MRS-060FWSR2'},{model:'MRS-060GWSR2'},{model:'MRS-060FWSR1-15'},{sourceUrl:undefined},{sourceUrl:'https://example.com'},{kind:'stove'},{adjustment:{kind:'custom-dimension',reason:'edited'}},{placementMode:undefined},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:'surface'},{hostWallId:'w'},{hostWallSide:1},{wallMountBaseElevation:0},{supportFixtureId:'parent'},{phase:'demolish'}];
  for(const e of edits){const g={...f,...e};expect(isMrs060Reference(g)).toBe(true);expect(mrs060Nominal(g)).toBe(false);expect(fixtureSupportPlane(g)).toBeNull();expect(isSurfacePlaceable(g)).toBe(false);expect(directCeilingReferenceHostElevation(g,3.5)).toBeNull();expect(isValidFixtureSupport([g,parent],g,parent)).toBe(false);expect(isValidFixtureSupport([g,child],child,g)).toBe(false);}
  expect(mrs060ExplicitFloor(f)).toBe(true);
 });
});
