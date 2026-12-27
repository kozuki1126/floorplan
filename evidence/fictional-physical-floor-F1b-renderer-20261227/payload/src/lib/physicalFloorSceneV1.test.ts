import * as THREE from 'three';
import {describe,it,expect,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {DEFAULT_VIEW_SETTINGS} from '../data/architecture';
import {makeDocument} from './storage';
import {partitionPhysicalFloorV1} from './physicalFloorPartitionV1';
import {assertPhysicalFloorPartitionSceneV1,assertPartitionedShellFloorV1,createPartitionedShellFloorV1} from './physicalFloorSceneV1';
import {createDetailedExportScene,createPolygonSlabGeometry,sceneGeometrySignature} from '../components/ThreePreview';
import {interpolateFloorUvAtWorldPointV1,effectiveFloorTextureUvV1} from './physicalFloorWorldUvV1';
import type {FloorUvTriangleV1} from './physicalFloorWorldUvV1';
import type {FloorFinish,FloorFinishRegionsV1,Zone} from '../types';

const original=makeDocument({...createDefaultProject('cafe'),frontage:9,depth:11.5,shellPolygon:undefined,footprint:undefined,floorFinish:'oak'},[],[],[]);
const level=original.levels[0],region=original.project.footprint!.base.regions[0];
const zone:Zone={id:'kitchen',levelId:level.id,name:'kitchen',kind:'kitchen',x:0,y:0,width:9,depth:3.25,color:'#aabbcc',locked:false,required:false,notes:''};
const polygonMm=[{xMm:0,yMm:0},{xMm:9000,yMm:0},{xMm:9000,yMm:3250},{xMm:0,yMm:3250}];
const assignment:FloorFinishRegionsV1={schemaVersion:1,coordinateUnit:'mm',regions:[{id:'floor-kitchen',levelId:level.id,footprintRegionId:region.id,polygonMm,origin:{kind:'zone-copy',zoneId:zone.id,snapshotPolygonMm:polygonMm},material:{kind:'procedural',preset:'dark-tile'}}]};
const authored={...original,zones:[zone],project:{...original.project,floorFinishRegionsV1:assignment}};
const partition=partitionPhysicalFloorV1(authored);
if(partition.status!=='ready')throw Error('expected valid F1a fixture');
function material(finish:FloorFinish|undefined,width=9,depth=11.5){
 const repeat=finish==='dark-tile'?1.2:1.8;
 const texture=()=>{
  const t=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(width/repeat,depth/repeat);t.needsUpdate=true;return t;
 };
 return new THREE.MeshStandardMaterial({map:texture(),normalMap:texture(),roughnessMap:texture()});
}
function shell(g:THREE.BufferGeometry,positionY=-.08){
 const mesh=new THREE.Mesh(g,material('oak'));mesh.name='Shell_Floor';mesh.position.y=positionY;
 mesh.receiveShadow=true;mesh.castShadow=true;
 mesh.userData={footprintSetId:original.project.footprint!.base.id,footprintRegionId:region.id,footprintSlab:true,verticalFloorPenetrationIds:[],verticalFloorPenetrationConnectionIds:[]};
 return mesh;
}
const indexArray=(g:THREE.BufferGeometry)=>Array.from({length:g.index?.count??g.getAttribute('position').count},(_,i)=>g.index?g.index.getX(i):i);
const topTriangles=(mesh:THREE.Mesh)=>{
 const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),idx=indexArray(g),out:FloorUvTriangleV1[]=[];
 for(let i=0;i<idx.length;i+=3){
  const ids=idx.slice(i,i+3);
  if(ids.every(k=>n.getY(k)>.999999))out.push(ids.map(k=>({point:{x:p.getX(k),z:p.getZ(k)},uv:{u:uv.getX(k),v:uv.getY(k)}})) as unknown as FloorUvTriangleV1);
 }
 return out;
};
const bodies=(g:THREE.Group)=>g.children.filter(c=>c.userData.physicalFloorBodyV1===true) as THREE.Mesh[];
const tops=(g:THREE.Group)=>g.children.filter(c=>c.userData.physicalFloorTopV1===true) as THREE.Mesh[];
describe('F1b physical top partition scene, no ambient renderer',()=>{
 it.each([false,true])('replaces original top only, preserves exact body attributes/triangle order (%s nonindexed)',nonindexed=>{
   const g=nonindexed?createPolygonSlabGeometry(region.outer.points,.16,original.project):new THREE.BoxGeometry(9,.16,11.5);
   const old=shell(g,nonindexed?0:-.08),idx=indexArray(g),normal=g.getAttribute('normal');
   const nonTop:number[]=[];for(let i=0;i<idx.length;i+=3){const tri=idx.slice(i,i+3);if(!tri.every(k=>normal.getY(k)>.999999))nonTop.push(...tri);}
   const oldTop=topTriangles(old);expect(oldTop).toHaveLength(2);
   const floor=createPartitionedShellFloorV1(old,partition,original.project,()=>material('dark-tile'));
   const [body]=bodies(floor);expect(body.material).toBe(old.material);expect(indexArray(body.geometry)).toEqual(nonTop);
   for(const name of ['position','normal','uv'])expect(Array.from(body.geometry.getAttribute(name).array)).toEqual(Array.from(g.getAttribute(name).array));
   expect(indexArray(g)).toEqual(idx);expect(old.children).toHaveLength(0);
   expect(topTriangles(body)).toHaveLength(0);expect(floor.position.toArray()).toEqual(old.position.toArray());
   const fallback=tops(floor).find(m=>m.userData.physicalFloorOwnerKey==='global')!,finished=tops(floor).find(m=>m.userData.physicalFloorFinishRegionId==='floor-kitchen')!;
   expect(fallback.material).toBe(old.material);expect(fallback.userData.physicalFloorAreaDeciMm2).toBe('7425000000');expect(finished.userData.physicalFloorAreaDeciMm2).toBe('2925000000');
   expect(finished.userData.selectableType).toBeUndefined();expect(finished.name).not.toMatch(/^Zone_/);
   expect(topTriangles(fallback)).toHaveLength(2);expect(topTriangles(finished)).toHaveLength(2);
   for(const point of [{x:-3.3,z:-.4},{x:1.2,z:.7},{x:-.7,z:4.1}]){
    const a=interpolateFloorUvAtWorldPointV1(oldTop,point)!,b=interpolateFloorUvAtWorldPointV1(topTriangles(fallback),point)!;
    expect(b.u).toBeCloseTo(a.u,6);expect(b.v).toBeCloseTo(a.v,6);
   }
   const tileTri=topTriangles(finished),x={x:-3.2,z:-5.2},a=interpolateFloorUvAtWorldPointV1(tileTri,x)!,b=interpolateFloorUvAtWorldPointV1(tileTri,{x:x.x+1.2,z:x.z})!,c=interpolateFloorUvAtWorldPointV1(tileTri,{x:x.x,z:x.z+1.2})!;
   const t={scale:{u:9/1.2,v:11.5/1.2}},ea=effectiveFloorTextureUvV1(a,t)!,eb=effectiveFloorTextureUvV1(b,t)!,ec=effectiveFloorTextureUvV1(c,t)!;
   expect(eb.u-ea.u).toBeCloseTo(1,5);expect(eb.v-ea.v).toBeCloseTo(0,5);expect(ec.u-ea.u).toBeCloseTo(0,5);expect(ec.v-ea.v).toBeCloseTo(-1,5);
   expect(()=>assertPartitionedShellFloorV1(floor,partition,original.project)).not.toThrow();
   // Explicit negative: double layer cannot pass geometry/owner gate.
   floor.add(finished.clone());expect(()=>assertPartitionedShellFloorV1(floor,partition,original.project)).toThrow();
 });
 it('wrong UV and unknown material HOLD without changing original slab',()=>{
   const old=shell(new THREE.BoxGeometry(9,.16,11.5)),before=indexArray(old.geometry);
   const floor=createPartitionedShellFloorV1(old,partition,original.project,()=>material('dark-tile'));
   const fallback=tops(floor).find(m=>m.userData.physicalFloorOwnerKey==='global')!;
   fallback.geometry.getAttribute('uv').setY(0,.5);
   expect(()=>assertPartitionedShellFloorV1(floor,partition,original.project)).toThrow('UV');
   const wrong={...partition,owners:partition.owners.map(r=>r.owner.kind==='authored'?{...r,owner:{...r.owner,material:{kind:'procedural' as const,preset:'oak' as const}}}:r)};
   const factory=vi.fn(()=>material('dark-tile'));
   expect(()=>createPartitionedShellFloorV1(old,wrong,original.project,factory)).toThrow('未対応');
   expect(factory).not.toHaveBeenCalled();expect(indexArray(old.geometry)).toEqual(before);
   expect(()=>createPartitionedShellFloorV1(old,partition,original.project,()=>new THREE.MeshStandardMaterial())).toThrow('1.2m');
   expect(indexArray(old.geometry)).toEqual(before);
 });
 it('legacy JSON signature unchanged if absent, explicit source rebuild identity distinct',()=>{
   const s=(project:typeof original.project)=>sceneGeometrySignature(project,original.levels,[],[],[],[],[],original.materials,DEFAULT_VIEW_SETTINGS);
   expect(s({...original.project,floorFinishRegionsV1:undefined})).toBe(s(original.project));
   expect(s(authored.project)).not.toBe(s(original.project));
 });
 it('actual detailed scene builder preserves physical owner in ordinary and CG, removes only planning leaves',async()=>{
   const make=(cg:boolean)=>createDetailedExportScene({
    project:authored.project,levels:authored.levels,activeLevelId:level.id,zones:[zone],fixtures:[],fixtureTypes:[],obstacles:[],walls:[],openings:[],ceilings:[],materials:authored.materials,assets:[],
    viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showGrid:false,showShadows:false},...(cg?{cgOptions:{ceilingPolicy:'include-registered' as const}}:{}),
    loadGltfScene:async()=>new THREE.Group(),floorMaterialFactory:material,
   });
   const normal=await make(false),cg=await make(true);
   try{
    for(const result of [normal,cg]){
     expect(()=>assertPhysicalFloorPartitionSceneV1(result.root,partition,authored.project)).not.toThrow();
     const floor=result.root.getObjectByName('Shell_Floor') as THREE.Group;
     expect(floor).toBeInstanceOf(THREE.Group);expect(tops(floor).map(m=>m.userData.physicalFloorOwnerKey)).toEqual(['global','authored:floor-kitchen']);
    }
    expect(cg.cgEvidence?.removedPlanningRows).toEqual([{zoneId:'kitchen',role:'kind-surface'},{zoneId:'kitchen',role:'tint'}]);
    expect(normal.root.getObjectByName('Zone_Surface_kitchen')).toBeDefined();expect(cg.root.getObjectByName('Zone_Surface_kitchen')).toBeUndefined();
   }finally{normal.dispose();cg.dispose();}
 });
});
