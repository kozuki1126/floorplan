import { describe,it,expect } from 'vitest';
import { createDefaultProject } from '../data/templates';
import { makeDocument,parseDocument } from './storage';
import { floorFinishRegionAreaM2,floorFinishZoneCopyState,inspectFloorFinishRegionsV1 } from './floorFinishRegionsV1';
import type { FloorFinishRegionsV1,FloorFinishRegionV1,Zone } from '../types';

const polygon=(x:number,y:number,w:number,d:number)=>[{xMm:x,yMm:y},{xMm:x+w,yMm:y},{xMm:x+w,yMm:y+d},{xMm:x,yMm:y+d}];
const base=makeDocument({...createDefaultProject('cafe'),frontage:9,depth:11.5,shellPolygon:undefined,footprint:undefined,floorFinish:'oak'},[],[],[]);
const zone:Zone={id:'kitchen',levelId:base.levels[0].id,name:'厨房',kind:'kitchen',x:0,y:0,width:9,depth:3.25,color:'#c76f5c',locked:false,required:false,notes:''};
const row:FloorFinishRegionV1={id:'finish-kitchen',levelId:base.levels[0].id,footprintRegionId:base.project.footprint!.base.regions[0].id,polygonMm:polygon(0,0,9000,3250),material:{kind:'procedural',preset:'dark-tile'},origin:{kind:'zone-copy',zoneId:zone.id,snapshotPolygonMm:polygon(0,0,9000,3250)}};
const assignment:FloorFinishRegionsV1={schemaVersion:1,coordinateUnit:'mm',regions:[row]};
const context={project:base.project,levels:base.levels,materials:base.materials,verticalConnections:[],obstacles:[]};
const doc=(raw:unknown)=>JSON.stringify({...base,zones:[zone],project:{...base.project,floorFinishRegionsV1:raw}});
describe('explicit physical floor master F0',()=>{
 it('preserves legacy absence and unchanged global floor',()=>{
   expect(inspectFloorFinishRegionsV1(undefined,context)).toEqual({ok:true});
   const parsed=parseDocument(JSON.stringify(base))!;
   expect(Object.hasOwn(parsed.project,'floorFinishRegionsV1')).toBe(false);
   expect(parsed.project.floorFinish).toBe('oak');
 });
 it('persists exact authored geometry and source, no planning-zone mutation',()=>{
   const parsed=parseDocument(doc(assignment))!;
   expect(parsed.project.floorFinishRegionsV1).toEqual(assignment);
   expect(parsed.project.floorFinish).toBe('oak');
   expect(parsed.zones[0]).toMatchObject(zone);
   expect(floorFinishRegionAreaM2(row)).toBe(29.25);
   expect(floorFinishZoneCopyState(row,[zone])).toBe('matches-snapshot');
   expect(floorFinishZoneCopyState(row,[{...zone,x:1}])).toBe('changed-or-missing');
   expect(floorFinishZoneCopyState(row,[])).toBe('changed-or-missing');
   const changed=makeDocument(parsed.project,[{...zone,x:1}],[],[],{levels:parsed.levels,materials:parsed.materials});
   expect(changed.project.floorFinishRegionsV1).toEqual(assignment);
   expect(parseDocument(JSON.stringify(changed))?.project.floorFinishRegionsV1).toEqual(assignment);
 });
 it('admits independent manual rectangle, exact shared edge, decimal mm',()=>{
   const other:FloorFinishRegionV1={...row,id:'manual',polygonMm:polygon(0.1,3250,100,10.1),origin:{kind:'manual'}};
   expect(inspectFloorFinishRegionsV1({...assignment,regions:[row,other]},context).ok).toBe(true);
   expect(floorFinishZoneCopyState(other,[])).toBe('manual');
 });
 it.each([
  {...assignment,schemaVersion:2}, {...assignment,regions:[]}, null, {...assignment,coordinateUnit:'m'},
  {...assignment,regions:[{...row,polygonMm:polygon(-0.1,0,9000,3250)}]},
  {...assignment,regions:[{...row,polygonMm:polygon(0.01,0,9000,3250)}]},
  {...assignment,regions:[{...row,polygonMm:[row.polygonMm[0],row.polygonMm[2],row.polygonMm[1],row.polygonMm[3]]}]},
  {...assignment,regions:[row,{...row,id:'overlapping'}]}, {...assignment,regions:[row,row]},
  {...assignment,regions:[{...row,levelId:'missing'}]},
  {...assignment,regions:[{...row,footprintRegionId:'missing'}]},
  {...assignment,regions:[{...row,material:{kind:'procedural',preset:'kitchen'}}]},
  {...assignment,regions:[{...row,material:{kind:'registered-floor',materialId:'missing'}}]},
  {...assignment,regions:[{...row,origin:{kind:'zone-copy',zoneId:'kitchen',snapshotPolygonMm:[]}}]},
 ].map(raw => [raw]))('rejects malformed/unsupported native assignments without silently dropping them',raw=>{
   expect(parseDocument(doc(raw))).toBeNull();
 });
 it('rejects legacy downgrade and complex/unsupported geometry; save refuses invalid assignment',()=>{
   expect(parseDocument(JSON.stringify({...JSON.parse(doc(assignment)),version:3}))).toBeNull();
   expect(inspectFloorFinishRegionsV1(assignment,{...context,levels:[...base.levels,{...base.levels[0],id:'upper'}]}).ok).toBe(false);
   expect(()=>makeDocument({...base.project,floorFinishRegionsV1:{...assignment,regions:[row,row]}},[],[],[])).toThrow('Invalid physical floor finish regions');
 });
 it('registered material requires exact existing floor id, not inferred name or category',()=>{
   const material={id:'real-floor',name:'sample',category:'floor' as const,baseColor:'#555555',roughness:0.5,metalness:0,opacity:1,textureScale:1};
   const a={...assignment,regions:[{...row,material:{kind:'registered-floor',materialId:material.id}}]};
   expect(inspectFloorFinishRegionsV1(a,{...context,materials:[material]}).ok).toBe(true);
   expect(inspectFloorFinishRegionsV1(a,{...context,materials:[{...material,category:'wall'}]}).ok).toBe(false);
 });
});
