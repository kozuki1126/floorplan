import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {partitionPhysicalFloorV1,FLOOR_TOP_TRIANGLE_INDICES_V1,MAX_FLOOR_PARTITION_CELLS_V1} from './physicalFloorPartitionV1';
import type {FloorFinishRegionV1,FloorFinishRegionsV1,MaterialDefinition} from '../types';
const polygon=(x:number,y:number,w:number,d:number)=>[{xMm:x,yMm:y},{xMm:x+w,yMm:y},{xMm:x+w,yMm:y+d},{xMm:x,yMm:y+d}];
const source=makeDocument({...createDefaultProject('cafe'),frontage:9,depth:11.5,shellPolygon:undefined,footprint:undefined,floorFinish:'oak'},[],[],[]);
const levelId=source.levels[0].id, footprintRegionId=source.project.footprint!.base.regions[0].id;
const makeRow=(id:string,polygonMm:FloorFinishRegionV1['polygonMm'],material:FloorFinishRegionV1['material']={kind:'procedural',preset:'dark-tile'}):FloorFinishRegionV1=>({id,levelId,footprintRegionId,polygonMm,material,origin:{kind:'manual'}});
const kitchen=makeRow('kitchen',polygon(0,0,9000,3250));
const context=(regions:FloorFinishRegionV1[])=>({...source,project:{...source.project,floorFinishRegionsV1:{schemaVersion:1,coordinateUnit:'mm',regions} satisfies FloorFinishRegionsV1}});
const result=(ctx:ReturnType<typeof context>)=>{
 const r=partitionPhysicalFloorV1(ctx);if(r.status!=='ready')throw Error(JSON.stringify(r));return r;
};
describe('F1a exact conforming physical top partition',()=>{
 it('legacy absence returns sentinel and does not inspect/rewrite project or allocate physical plan',()=>{
   const snapshot=JSON.stringify(source);
   expect(partitionPhysicalFloorV1(source)).toEqual({status:'legacy'});
   expect(partitionPhysicalFloorV1({...source,project:{...source.project,footprint:undefined}})).toEqual({status:'legacy'});
   expect(JSON.stringify(source)).toBe(snapshot);
 });
 it('explicit cafe physical kitchen 29.25m² + untouched oak 74.25m², conforming shared edge',()=>{
   const input=context([kitchen]),before=JSON.stringify(input);
   const r=result(input);
   expect(r.levelId).toBe(levelId);expect(r.footprintRegionId).toBe(footprintRegionId);
   expect(r.areaDeciMm2).toBe('10350000000');expect(r.areaM2).toBe(103.5);
   expect(r.owners).toEqual([
    {owner:{kind:'global-fallback',ownerKey:'global',material:{kind:'procedural',preset:'oak'}},areaDeciMm2:'7425000000',areaM2:74.25},
    {owner:{kind:'authored',ownerKey:'authored:kitchen',regionId:'kitchen',material:{kind:'procedural',preset:'dark-tile'}},areaDeciMm2:'2925000000',areaM2:29.25},
   ]);
   expect(r.cells.map(c=>[c.ownerKey,c.bounds])).toEqual([
     ['authored:kitchen',{minX:0,minY:0,maxX:90000,maxY:32500}],
     ['global',{minX:0,minY:32500,maxX:90000,maxY:115000}],
   ]);
   const a=r.cells[0],b=r.cells[1];expect(a.corners[3]).toEqual(b.corners[0]);expect(a.corners[2]).toEqual(b.corners[1]);
   for(const c of r.cells){
    for(let i=0;i<FLOOR_TOP_TRIANGLE_INDICES_V1.length;i+=3){
     const [p,q,s]=FLOOR_TOP_TRIANGLE_INDICES_V1.slice(i,i+3).map(k=>c.corners[k]);
     expect((q.y-p.y)*(s.x-p.x)-(q.x-p.x)*(s.y-p.y)).toBeGreaterThan(0);
    }
   }
   expect(JSON.stringify(input)).toBe(before);
 });
 it('odd 0.1mm coordinates, exact area equality with global fallback, no rounding',()=>{
   const row=makeRow('odd',[{xMm:.1,yMm:1000.3},{xMm:123.5,yMm:1000.3},{xMm:123.5,yMm:1568.1},{xMm:.1,yMm:1568.1}]);
   const r=result(context([row]));
   expect(r.owners[1].areaDeciMm2).toBe('7006652');expect(r.owners[1].areaM2).toBe(.07006652);
   expect(r.cells.find(c=>c.ownerKey==='authored:odd')?.bounds).toEqual({minX:1,minY:10003,maxX:1235,maxY:15681});
   expect(r.cells.reduce((s,c)=>s+BigInt(c.areaDeciMm2),0n)).toBe(BigInt(r.areaDeciMm2));
   expect(r.cells.length).toBe(9);
 });
 it('adjacent or identical material owners keep distinct source IDs, no double count',()=>{
   const a=makeRow('a',polygon(100,100,100,100)),b=makeRow('b',polygon(200,100,100,100));
   const r=result(context([a,b]));
   expect(r.owners.map(o=>[o.owner.ownerKey,o.areaDeciMm2])).toEqual([['global','10348000000'],['authored:a','1000000'],['authored:b','1000000']]);
   expect(r.cells.find(c=>c.ownerKey==='authored:a')?.bounds.maxX).toBe(r.cells.find(c=>c.ownerKey==='authored:b')?.bounds.minX);
 });
 it('registered material reference stays exact and distinct from global preset, no name inference',()=>{
   const material:MaterialDefinition={id:'floor-source',name:'reference',category:'floor',baseColor:'#112233',roughness:.7,metalness:0,opacity:1,textureScale:2};
   const row=makeRow('reference',polygon(0,0,2000,1000),{kind:'registered-floor',materialId:material.id});
   const r=result({...context([row]),materials:[...source.materials,material]});
   expect(r.owners[1].owner).toEqual({kind:'authored',ownerKey:'authored:reference',regionId:'reference',material:{kind:'registered-floor',materialId:'floor-source'}});
 });
 it('full assigned floor leaves exact zero fallback, no fallback top cells',()=>{
   const r=result(context([makeRow('all',polygon(0,0,9000,11500))]));
   expect(r.owners[0].areaDeciMm2).toBe('0');expect(r.cells.map(c=>c.ownerKey)).toEqual(['authored:all']);
 });
 it('overlap, duplicate IDs, off-grid, outside and missing material fail closed only',()=>{
   const invalid=[
    context([kitchen,makeRow('overlap',polygon(0,100,100,100))]),
    context([kitchen,kitchen]),
    context([makeRow('offgrid',polygon(.01,0,100,100))]),
    context([makeRow('outside',polygon(-.1,0,100,100))]),
    context([makeRow('unknown',polygon(0,0,100,100),{kind:'registered-floor',materialId:'missing'})]),
   ];
   for(const input of invalid){const before=JSON.stringify(input);const r=partitionPhysicalFloorV1(input);expect(r.status).toBe('hold');expect(Object.hasOwn(r,'cells')).toBe(false);expect(JSON.stringify(input)).toBe(before);}
 });
 it('complexity budget deterministic HOLD, no silent simplification',()=>{
   const rows=Array.from({length:40},(_,i)=>makeRow('r'+i,polygon(100+i*100,100+i*100,20,20)));
   expect((rows.length*2+1)**2).toBeGreaterThan(MAX_FLOOR_PARTITION_CELLS_V1);
   expect(partitionPhysicalFloorV1(context(rows))).toEqual({status:'hold',issue:'partition-cell-budget'});
 });
});
