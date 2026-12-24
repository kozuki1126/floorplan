import {describe,it,expect} from 'vitest';
import type {Fixture,Level,EntitySelection,Wall,Obstacle} from '../types';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {FLOOR_FIXTURE_REFERENCE_DATUMS,planFloorFixtureReferenceAlignment} from './fixturePlacement';
import type {FixturePlacementContext} from './fixtureAutoPlacement';
import {previewFloorReferenceAlignment,referenceAlignmentWarningMessage,referenceAlignmentStillCurrent,referenceAlignmentSameWarning,type ReferenceAlignmentOwnership} from './referenceAlignmentPreview';
const project={...createDefaultProject('retail'),frontage:12,depth:12,footprint:undefined};
const level:Level={id:'level_ground',name:'1F',elevation:0,height:3,locked:false};
const source:Fixture={...createFixture('counter',2,2),id:'source',name:'source',width:1.2,depth:.6,height:.8,x:2,y:2,rotation:37.125,levelId:level.id,phase:'new',placementMode:'floor'};
const reference:Fixture={...createFixture('counter',6,6),id:'ref',name:'reference',x:6,y:6,levelId:level.id,width:1.2,depth:.6,height:.8,rotation:0,phase:'new',placementMode:'floor'};
const context=(fixtures:Fixture[]=[source,reference]):FixturePlacementContext=>({project,levelId:level.id,levels:[level],fixtures,walls:[],obstacles:[],verticalConnections:[]});
describe('one-axis deliberate alignment advisory geometry',()=>{
 it('retains exact old patch for all six rotated datums, without modifying document',()=>{
  const c=context(),before=JSON.stringify(c);
  for(const datum of FLOOR_FIXTURE_REFERENCE_DATUMS){
   const r=previewFloorReferenceAlignment(source,reference,datum,c);
   expect(r.status).toBe('clear');if(r.status==='invalid')throw Error('invalid');
   expect(r.patch).toEqual(planFloorFixtureReferenceAlignment(source,c.fixtures,reference,datum));
   expect(Object.keys(r.patch)).toEqual([datum[0]]);
  }
  expect(JSON.stringify(c)).toBe(before);
 });
 it('warns on actual final-pose other fixture overlap but retains same deliberate legacy patch',()=>{
  const blocker={...source,id:'block',name:'blocker',x:6,y:2};
  const c=context([source,reference,blocker]),r=previewFloorReferenceAlignment(source,reference,'x-center',c);
  expect(r).toMatchObject({status:'warning',reason:'fixture',blocker:'blocker',patch:{x:6}});
  if(r.status!=='warning')throw Error('no warning');
  expect(referenceAlignmentWarningMessage(r)).toContain('他の床置き什器と重なり');
  expect(referenceAlignmentSameWarning(r,previewFloorReferenceAlignment(source,reference,'x-center',c))).toBe(true);
  expect(referenceAlignmentSameWarning(r,previewFloorReferenceAlignment(source,reference,'x-center',context()))).toBe(false);
 });
 it('reports wall/obstacle/outside, no-op and invalid separately; does not use checker candidate',()=>{
  const c=context(),wall:Wall={id:'w',name:'wall',levelId:level.id,start:{x:6.5,y:1},end:{x:6.5,y:4},height:3,baseOffset:0,thickness:.1,phase:'new',locked:false};
  expect(previewFloorReferenceAlignment(source,reference,'x-center',{...c,walls:[wall]})).toMatchObject({status:'warning',reason:'wall'});
  const obstacle={id:'o',name:'obstacle',levelId:level.id,x:6,y:2,width:1,depth:.7} as Obstacle;
  expect(previewFloorReferenceAlignment(source,reference,'x-center',{...c,obstacles:[obstacle]})).toMatchObject({status:'warning',reason:'obstacle'});
  const outside={...reference,x:99};expect(previewFloorReferenceAlignment(source,outside,'x-center',context([source,outside]))).toMatchObject({status:'warning',reason:'outside'});
  const aligned={...reference,x:source.x};expect(previewFloorReferenceAlignment(source,aligned,'x-center',context([source,aligned]))).toMatchObject({status:'unchanged'});
  for(const g of [{...source,locked:true},{...source,placementMode:'surface' as const},{...source,levelId:'other'}])expect(previewFloorReferenceAlignment(g,reference,'x-center',context([g,reference]))).toEqual({status:'invalid'});
  expect(previewFloorReferenceAlignment(source,reference,'x-center',context([source,reference,reference]))).toEqual({status:'invalid'});
 });
 it('rejects stale immutable document, selection/multi, floor and interaction transition even when returning to same ID',()=>{
  const selection:EntitySelection={type:'fixture',id:'source'};const selections=[selection];const s:ReferenceAlignmentOwnership={document:{},selection,selections,levelId:level.id,levelGeneration:1,modeGeneration:1,editing:true,topologyPending:false,editTab:true};
  expect(referenceAlignmentStillCurrent(s,s,'source')).toBe(true);
  for(const patch of [{document:{}},{selection:{...selection}},{selections:[selection]},{levelGeneration:2},{modeGeneration:2},{levelId:'other'},{editing:false},{topologyPending:true},{editTab:false},{selections:[selection,{type:'fixture',id:'ref'} as const]}])expect(referenceAlignmentStillCurrent(s,{...s,...patch},'source')).toBe(false);
  expect(referenceAlignmentStillCurrent(s,s,'other')).toBe(false);
 });
});
