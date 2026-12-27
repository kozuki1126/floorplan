import { describe,expect,it } from 'vitest';
import { historyReducer,historyStateFromDocument } from '../App';
import { createDefaultProject } from '../data/templates';
import { makeDocument,parseDocument } from './storage';
import { inspectPhysicalFloorLifecycleTransition as inspect,validatePhysicalFloorLifecycleState,stageFloorGeometryDraft,finishFloorGeometryDraft } from './physicalFloorLifecycle';
import { floorFinishZoneCopyState } from './floorFinishRegionsV1';
import type { FloorFinishRegionsV1,FloorFinishRegionV1,MaterialDefinition,Zone } from '../types';

const polygon=(x:number,y:number,w:number,d:number)=>[{xMm:x,yMm:y},{xMm:x+w,yMm:y},{xMm:x+w,yMm:y+d},{xMm:x,yMm:y+d}];
const original=makeDocument({...createDefaultProject('cafe'),frontage:9,depth:11.5,shellPolygon:undefined,footprint:undefined,floorFinish:'oak'},[],[],[]);
const level=original.levels[0];
const zone:Zone={id:'kitchen',levelId:level.id,name:'厨房',kind:'kitchen',x:0,y:0,width:9,depth:3.25,color:'#c76f5c',locked:false,required:false,notes:''};
const row:FloorFinishRegionV1={id:'finish-kitchen',levelId:level.id,footprintRegionId:original.project.footprint!.base.regions[0].id,polygonMm:polygon(0,0,9000,3250),material:{kind:'procedural',preset:'dark-tile'},origin:{kind:'zone-copy',zoneId:zone.id,snapshotPolygonMm:polygon(0,0,9000,3250)}};
const assignment:FloorFinishRegionsV1={schemaVersion:1,coordinateUnit:'mm',regions:[row]};
const authored=makeDocument({...original.project,floorFinishRegionsV1:assignment},[zone],[],[],{levels:original.levels,materials:original.materials});
const state=historyStateFromDocument(authored);
type History=Parameters<typeof historyReducer>[0];
const initial:History={past:[],present:state,future:[],lastKey:null,lastTime:0};
const material:MaterialDefinition={id:'registered-floor',name:'明示床',category:'floor',baseColor:'#555555',roughness:.6,metalness:0,opacity:1,textureScale:2};
const regRow:FloorFinishRegionV1={...row,material:{kind:'registered-floor',materialId:material.id}};
const registered={...state,materials:[...state.materials,material],project:{...state.project,floorFinishRegionsV1:{...assignment,regions:[regRow]}}};
const withWidth=(width:number)=>{
  const fp=state.project.footprint!;
  const region=fp.base.regions[0];
  return {...state,project:{...state.project,frontage:width,footprint:{...fp,base:{...fp.base,regions:[{...region,outer:{...region.outer,points:region.outer.points.map(p=>({...p,x:p.x===9?width:p.x}))}}]}}}};
};
describe('physical floor lifecycle reducer admission',()=>{
 it('global fallback can change while exact authored assignment and zone data persist; Undo/Redo exact',()=>{
   const next={...state,project:{...state.project,floorFinish:'concrete' as const}};
   expect(inspect(state,next).ok).toBe(true);
   const changed=historyReducer(initial,{type:'commit',next});
   expect(changed.present.project.floorFinish).toBe('concrete');
   expect(changed.present.project.floorFinishRegionsV1).toEqual(assignment);
   expect(historyReducer(changed,{type:'undo'}).present).toBe(state);
   expect(historyReducer(historyReducer(changed,{type:'undo'}),{type:'redo'}).present).toBe(changed.present);
   const saved=makeDocument(changed.present.project,changed.present.zones,changed.present.fixtures,changed.present.obstacles,{levels:changed.present.levels,materials:changed.present.materials});
   expect(parseDocument(JSON.stringify(saved))?.project.floorFinishRegionsV1).toEqual(assignment);
 });
 it('compatible expansion allowed, 1mm clipping rejected exactly for commit and transient',()=>{
   expect(inspect(state,withWidth(10)).ok).toBe(true);
   expect(inspect(state,withWidth(8.999)).ok).toBe(false);
   const grown=historyReducer(initial,{type:'commit',next:withWidth(10)});
   expect(grown.present.project.frontage).toBe(10);
   expect(grown.present.project.floorFinishRegionsV1).toEqual(assignment);
   expect(historyReducer(initial,{type:'commit',next:withWidth(8.999)})).toBe(initial);
   expect(historyReducer(initial,{type:'transient',next:withWidth(8.999)})).toBe(initial);
   expect(historyReducer(initial,{type:'commitFrom',base:state,next:withWidth(8.999)})).toBe(initial);
 });
 it('generic deletion/addition or changed frozen polygon cannot enter history',()=>{
   const removed={...state,project:{...state.project,floorFinishRegionsV1:undefined}};
   const modified={...state,project:{...state.project,floorFinishRegionsV1:{...assignment,regions:[{...row,polygonMm:polygon(0,0,9000,3000)}]}}};
   expect(historyReducer(initial,{type:'commit',next:removed})).toBe(initial);
   expect(historyReducer(initial,{type:'transient',next:modified})).toBe(initial);
   const legacy=historyStateFromDocument(original);
   const prev={...initial,present:legacy};
   expect(historyReducer(prev,{type:'commit',next:state})).toBe(prev);
 });
 it('site/level/shaft changes invalid, non-floor fixture or zone planning changes do not move floor',()=>{
   const extraLevel={...level,id:'upper'};
   expect(historyReducer(initial,{type:'commit',next:{...state,levels:[level,extraLevel]}})).toBe(initial);
   const shaft={id:'shaft',name:'shaft',kind:'shaft' as const,levelId:level.id,x:2,y:2,width:1,depth:1,locked:false};
   expect(historyReducer(initial,{type:'commit',next:{...state,obstacles:[shaft]}})).toBe(initial);
   const movedZone={...zone,x:.1};
   const moved=historyReducer(initial,{type:'commit',next:{...state,zones:[movedZone]}});
   expect(moved.present.project.floorFinishRegionsV1).toEqual(assignment);
   expect(floorFinishZoneCopyState(row,moved.present.zones)).toBe('changed-or-missing');
   const deleted=historyReducer(initial,{type:'commit',next:{...state,zones:[]}});
   expect(deleted.present.project.floorFinishRegionsV1).toEqual(assignment);
 });
 it('referenced registered material identity retained, unrelated material change permitted',()=>{
   const reg={...initial,present:registered};
   expect(validatePhysicalFloorLifecycleState(registered).ok).toBe(true);
   expect(historyReducer(reg,{type:'commit',next:{...registered,materials:registered.materials.filter(m=>m.id!==material.id)}})).toBe(reg);
   const change={...registered,materials:registered.materials.map(m=>m.id===material.id?{...m,roughness:.2}:m)};
   expect(historyReducer(reg,{type:'commit',next:change})).toBe(reg);
   const unrelated={...registered,materials:[...registered.materials,{...material,id:'other'}]};
   expect(historyReducer(reg,{type:'commit',next:unrelated}).present.materials).toEqual(unrelated.materials);
 });
 it('locked floor geometry cannot change, unlock-only remains allowed',()=>{
   const locked={...state,levels:[{...level,locked:true}]};
   const h={...initial,present:locked};
   const grow={...withWidth(10),levels:locked.levels};
   expect(historyReducer(h,{type:'commit',next:grow})).toBe(h);
   const unlock=historyReducer(h,{type:'commit',next:{...locked,levels:[{...level,locked:false}]}});
   expect(unlock.present.levels[0].locked).toBe(false);
   expect(unlock.present.project.floorFinishRegionsV1).toEqual(assignment);
 });
 it('guarded commit receipt reports actual reducer outcome and stale CAS',()=>{
   const bad=historyReducer(initial,{type:'commitFloorLifecycle',expectedHistory:initial,requestId:1,next:withWidth(8.999)});
   expect(bad.present).toBe(state); expect(bad.past).toBe(initial.past);expect(bad.floorLifecycleReceipt).toEqual({requestId:1,ok:false});
   const stale=historyReducer(bad,{type:'commitFloorLifecycle',expectedHistory:initial,requestId:2,next:withWidth(10)});
   expect(stale.present).toBe(state);expect(stale.floorLifecycleReceipt).toEqual({requestId:2,ok:false});
   const ok=historyReducer(stale,{type:'commitFloorLifecycle',expectedHistory:stale,requestId:3,next:withWidth(10)});
   expect(ok.floorLifecycleReceipt).toEqual({requestId:3,ok:true});
   expect(ok.present.project.frontage).toBe(10);
 });
 it('explicit whole document replacement admits valid source; corrupt source/undo rejected',()=>{
   const legacy=historyStateFromDocument(original);
   const prev={...initial,present:legacy};
   const loaded=historyReducer(prev,{type:'reset',next:state,reason:'confirmed-document-import'});
   expect(loaded.present).toBe(state);
   const invalid=withWidth(8.999);
   expect(historyReducer(loaded,{type:'reset',next:invalid,reason:'confirmed-document-import'})).toBe(loaded);
   const corrupt={...loaded,past:[invalid]};
   expect(historyReducer(corrupt,{type:'undo'})).toBe(corrupt);
   const restored=historyReducer(loaded,{type:'restoreSnapshot',next:legacy,reason:'confirmed-snapshot-restore'});
   expect(restored.present).toBe(legacy);
   expect(historyReducer(restored,{type:'undo'}).present).toBe(state);
 });
 it('deferred shell preview valid then invalid/cancelled never publishes or commits last valid geometry',()=>{
   const valid=stageFloorGeometryDraft(null,state,state,initial,withWidth(10).project)!;
   expect(finishFloorGeometryDraft(valid,state,state,initial,true).status).toBe('ready');
   const rejected=stageFloorGeometryDraft(valid,state,state,initial,undefined)!;
   expect(finishFloorGeometryDraft(rejected,state,state,initial,true).status).toBe('rejected');
   const cancelled=stageFloorGeometryDraft(valid,state,state,initial,undefined,true)!;
   expect(finishFloorGeometryDraft(cancelled,state,state,initial,true).status).toBe('cancelled');
   expect(finishFloorGeometryDraft(valid,state,state,{...initial},true).status).toBe('stale');
   expect(initial.present).toBe(state); expect(initial.past).toEqual([]);
 });
});
