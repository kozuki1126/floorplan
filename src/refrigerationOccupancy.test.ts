import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from './data/fixtureAssets';
import {createDefaultProject} from './data/templates';
import type {Fixture,Level,Point,StoreProject,Zone} from './types';
import {findFreeFixturePlacement,planExactFloorFixtureCenter,planExactFloorFixtureHeading,planPreciseFloorFixtureHeading,type FixturePlacementContext} from './lib/fixtureAutoPlacement';
import {strictRefrigerationNominal} from './lib/fixturePlacement';
import {fixturePolygon,polygonInsideProjectFootprint,polygonInsidePolygon,zonePolygon} from './lib/geometry';
import {fixtureSpecificationAudit} from './lib/fixtureSpecificationAudit';
import {makeDocument,parseDocument} from './lib/storage';
import {decideNewFixturePlacement,historyReducer,historyStateFromDocument} from './App';

const cases=[
 {id:'hoshizaki-rts90std-front459',oldId:'hoshizaki-rts120std',w:.9,d:.459,h:.8,nominal:.45,section:.455,delta:-4,oldDepth:.45,oldWidth:1.2,oldModel:'RTS-120STD',wrongModel:'RTS-120STD'},
 {id:'hoshizaki-hrf120bt3-handle683',oldId:'hoshizaki-hr75bt3',w:1.2,d:.683,h:1.91,nominal:.65,section:.67,delta:-13,oldDepth:.65,oldWidth:.75,oldModel:'HR-75BT3',wrongModel:'HR-120BT'},
] as const;
const LEVELS:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false}];
type C=typeof cases[number];
function fixture(c:C):Fixture {
 // The unrotated top-left is exactly on the 50mm auto-place grid.
 return {...createFixtureFromPreset(findAssetPreset(c.id)!,2,2),id:'new fixture',x:2,y:2,rotation:0,phase:'new'};
}
function center(f:Fixture):Point{return{x:f.x+f.width/2,y:f.y+f.depth/2};}
function span(w:number,d:number,rotation:number){
 const t=rotation*Math.PI/180,C=Math.abs(Math.cos(t)),S=Math.abs(Math.sin(t));
 return{x:w*C+d*S,y:w*S+d*C};
}
function rect(center:Point,w:number,d:number):Point[]{
 return [{x:center.x-w/2,y:center.y-d/2},{x:center.x+w/2,y:center.y-d/2},{x:center.x+w/2,y:center.y+d/2},{x:center.x-w/2,y:center.y+d/2}];
}
function context(f:Fixture,w:number,d:number,extra:Partial<FixturePlacementContext>={}):FixturePlacementContext{
 const project:StoreProject={...createDefaultProject('retail'),frontage:5,depth:5,footprint:undefined,shellPolygon:rect(center(f),w,d)};
 return {project,levelId:f.levelId,levels:LEVELS,fixtures:[],walls:[],obstacles:[],verticalConnections:[],clearance:0,gridStep:.05,maxCandidates:64,...extra};
}
function exact(f:Fixture,ctx:FixturePlacementContext){return planExactFloorFixtureCenter(f,center(f),ctx);}
function auto(f:Fixture,ctx:FixturePlacementContext){return findFreeFixturePlacement(f,center(f),ctx);}
function serializedState(f:Fixture,ctx:FixturePlacementContext){
 const doc=makeDocument(ctx.project,[],[f],[],{levels:[...ctx.levels]});
 return historyStateFromDocument(doc);
}
describe('Closed authored occupancy, not catalog nominal body or real clearance',()=>{
 it.each(cases)('rejects D section nominal+ clearance but occupied shortage: $id',c=>{
  const f=fixture(c),ctx=context(f,Math.max(c.w,c.oldWidth)+.1,c.section);
  expect(strictRefrigerationNominal(f)).toBe(true);
  expect((c.section-c.nominal)*1000).toBeCloseTo(c.id.includes('rts90')?5:20,7);
  expect((c.section-c.d)*1000).toBeCloseTo(c.delta,7);
  const snapshot=JSON.stringify({f,ctx});
  expect(exact(f,ctx)).toEqual({ok:false,reason:'outside'});
  const result=auto(f,ctx);
  expect(result).toMatchObject({found:false,scope:'fallback',clearance:{usedPerFixtureM:null}});
  expect(decideNewFixturePlacement('floor',result)).toMatchObject({accepted:false});
  expect(JSON.stringify({f,ctx})).toBe(snapshot);
 });
 it.each(cases)('accepts occupied plus positive margin, rejects short width: $id',c=>{
  const f=fixture(c),good=context(f,c.w+.01,c.d+.01),bad=context(f,c.w-.004,c.d+.01);
  const result=exact(f,good);
  expect(result).toMatchObject({ok:true,fixture:{width:c.w,depth:c.d,height:c.h,assetPresetId:c.id,model:f.model}});
  const p=auto(f,good);expect(p).toMatchObject({found:true,scope:'plan'});
  expect(decideNewFixturePlacement('floor',p)).toEqual({accepted:true});
  expect(polygonInsideProjectFootprint(fixturePolygon({...f,x:p.x,y:p.y,rotation:p.rotation}),good.project,f.levelId,1e-6)).toBe(true);
  expect(exact(f,bad)).toEqual({ok:false,reason:'outside'});
  expect(auto(f,bad)).toMatchObject({found:false,scope:'fallback'});
 });
 it.each(cases)('uses projected 90 and 37.125 deg occupancy, exact heading remains pure: $id',c=>{
  const f=fixture(c);
  for(const angle of [90,37.125]){
   const g={...f,rotation:angle};
   const occupied=span(c.w,c.d,angle),body=span(c.w,c.nominal,angle);
   // For 90deg the shortage is in X; for arbitrary 37.125 both spans
   // include the projection. Make the boundary 1mm wider than nominal X,
   // but narrower than the occupied X: 9*sin(37.125)>1mm.
   const fail=context(g,body.x+.001,occupied.y+.01),
     pass=context(g,occupied.x+.01,occupied.y+.01);
   const snapshot=JSON.stringify({g,fail,pass});
   expect(exact(g,fail)).toEqual({ok:false,reason:'outside'});
   expect(auto(g,fail)).toMatchObject({found:false,scope:'fallback'});
   expect(exact(g,pass)).toMatchObject({ok:true,fixture:{rotation:angle,width:c.w,depth:c.d}});
   expect(auto(g,pass)).toMatchObject({found:true,scope:'plan'});
   const heading=angle===90?planExactFloorFixtureHeading:planPreciseFloorFixtureHeading;
   expect(heading(f,angle,fail)).toEqual({ok:false,reason:'outside'});
   expect(heading(f,angle,pass)).toMatchObject({ok:true,fixture:{rotation:angle,x:f.x,y:f.y,width:c.w,depth:c.d}});
   expect(JSON.stringify({g,fail,pass})).toBe(snapshot);
  }
 });
 it.each(cases)('keeps preferred zone semantics: never stamps a short zone fit, may search outside: $id',c=>{
  const f=fixture(c),s=center(f),zone:Zone={id:'short zone',name:'short zone',kind:'sales',levelId:f.levelId,x:s.x-(c.w+.2)/2,y:s.y-c.section/2,width:c.w+.2,depth:c.section,color:'#bbbbbb',locked:false,required:false,notes:''};
  const ctx=context(f,3,3,{hostZone:zone});
  const p=auto(f,ctx);expect(p).toMatchObject({found:true,scope:'plan'});
  const poly=fixturePolygon({...f,x:p.x,y:p.y,rotation:p.rotation});
  expect(polygonInsidePolygon(poly,zonePolygon(zone),1e-6)).toBe(false);
  expect(polygonInsideProjectFootprint(poly,ctx.project,f.levelId,1e-6)).toBe(true);
 });
 it.each(cases)('legacy and explicit adjusted dimensions may fit, but identity/delta remain separate: $id',c=>{
  const f=fixture(c),ctx=context(f,Math.max(c.w,c.oldWidth)+.1,c.section);
  const legacy:Fixture={...createFixtureFromPreset(findAssetPreset(c.oldId)!,2,2),id:'legacy',x:center(f).x-c.oldWidth/2,y:center(f).y-c.oldDepth/2,rotation:0,phase:'new'};
  expect(legacy).toMatchObject({model:c.oldModel,width:c.oldWidth,depth:c.oldDepth});
  expect(strictRefrigerationNominal(legacy)).toBe(false);
  expect(planExactFloorFixtureCenter(legacy,center(f),ctx)).toMatchObject({ok:true,fixture:{assetPresetId:c.oldId,model:c.oldModel,depth:c.oldDepth}});
  expect(fixtureSpecificationAudit(legacy)).toMatchObject({referencePresetId:c.oldId,dimensionStatus:'match',identityStatus:'match'});
  // Preserve the old presets' established 5mm auto-search tolerance, explicitly
  // separate from exact movement (documented regression, not installation approval).
  const oldGrid={...legacy,x:2,y:2};
  const oldSmall=context(oldGrid,c.oldWidth+.01,c.oldDepth-.004);
  expect(exact(oldGrid,oldSmall)).toEqual({ok:false,reason:'outside'});
  expect(auto(oldGrid,oldSmall)).toMatchObject({found:true,scope:'plan'});
  const adjusted:Fixture={...f,depth:c.section,adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'区画合わせ（既製品改変参考）'}};
  expect(planExactFloorFixtureCenter(adjusted,center(f),ctx)).toMatchObject({ok:true,fixture:{depth:c.section,assetPresetId:c.id,adjustment:adjusted.adjustment}});
  expect(strictRefrigerationNominal(adjusted)).toBe(false);
  const audit=fixtureSpecificationAudit(adjusted);
  expect(audit).toMatchObject({referencePresetId:c.id,dimensionStatus:'changed',identityStatus:'match',adjustmentStatus:'authored-adjustment'});
  expect(audit.dimensions.find(d=>d.axis==='depth')).toMatchObject({registeredMm:Math.round(c.d*1000),authoredMm:Math.round(c.section*1000),deltaMm:c.delta});
  const renamed={...f,model:c.wrongModel};
  expect(strictRefrigerationNominal(renamed)).toBe(false);
  expect(fixtureSpecificationAudit(renamed)).toMatchObject({dimensionStatus:'match',identityStatus:'unconfirmed'});
  expect(exact(renamed,ctx)).toEqual({ok:false,reason:'outside'}); // same geometry, never bypass with identity mismatch.
 });
 it.each(cases)('rejected decision creates no commit; successful pose then real reducer Undo restores JSON: $id',c=>{
  const f=fixture(c),fail=context(f,c.w+.1,c.section),good=context(f,3,3);
  const initial=serializedState(f,good);
  const history={past:[],future:[],present:initial,lastKey:null,lastTime:0};
  const original=JSON.stringify(history);
  const rejection=auto(f,fail),rejected=decideNewFixturePlacement('floor',rejection);
  expect(rejected).toMatchObject({accepted:false});
  // Same application branch as App: rejection returns before dispatch.
  const unchanged=rejected.accepted?historyReducer(history,{type:'commit',next:{...initial,fixtures:[...initial.fixtures,f]}}):history;
  expect(unchanged).toBe(history);expect(JSON.stringify(unchanged)).toBe(original);
  expect(historyReducer(unchanged,{type:'undo'})).toBe(unchanged);
  const moving=planPreciseFloorFixtureHeading(f,37.125,good);
  expect(moving.ok).toBe(true);
  if(!moving.ok)throw Error('unexpected placement rejection');
  const committed=historyReducer(history,{type:'commit',next:{...initial,fixtures:[moving.fixture]}});
  expect(committed.past).toHaveLength(1);expect(committed.present.fixtures[0].rotation).toBe(37.125);
  const undone=historyReducer(committed,{type:'undo'});
  expect(undone.present).toBe(initial);
  expect(JSON.stringify(undone.present)).toBe(JSON.stringify(initial));
  const redo=historyReducer(undone,{type:'redo'});
  expect(redo.present).toBe(committed.present);
  const doc=makeDocument(undone.present.project,undone.present.zones,undone.present.fixtures,undone.present.obstacles,{levels:undone.present.levels});
  const loaded=parseDocument(JSON.stringify(doc))!;
  expect(loaded.fixtures[0]).toMatchObject({id:f.id,assetPresetId:c.id,model:f.model,width:c.w,depth:c.d,height:c.h,x:f.x,y:f.y,rotation:f.rotation});
  expect(strictRefrigerationNominal(loaded.fixtures[0])).toBe(true);
 });
});
