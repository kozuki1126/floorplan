import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {auditThreeShaderLease} from './threeShaderLeaseAdapter';

type FakeProperties={programs?:Map<string,unknown>;uniforms?:unknown;environment?:unknown;envMap?:unknown};
function setup(){
 const properties=new Map<THREE.Material,FakeProperties>();
 const renderer={properties:{has:(m:THREE.Material)=>properties.has(m),get:(m:THREE.Material)=>properties.get(m)}} as unknown as THREE.WebGLRenderer;
 const outgoing=new THREE.Group(),incoming=new THREE.Group();
 const add=(m:THREE.Material,programs:Array<{id:number;cacheKey:string;usedTimes:number}>,extra:FakeProperties={},root=outgoing,name='NativeRoot')=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),m);mesh.name=name;root.add(mesh);
  properties.set(m,{programs:new Map(programs.map(p=>[p.cacheKey,p])),...extra});return mesh;
 };
 const prog=(id:number,usedTimes=1,key='key-'+id)=>({id,cacheKey:key,usedTimes});
 return {renderer,outgoing,incoming,add,prog,properties,audit:()=>auditThreeShaderLease(renderer,[outgoing],[incoming])};
}
describe('read-only Three r185 shader ownership observation',()=>{
 it('recognizes exact disappearing programs and selects one material owner per key, not scene roots',()=>{
  const s=setup(),m1=new THREE.MeshBasicMaterial(),m2=new THREE.MeshStandardMaterial(),m3=new THREE.MeshBasicMaterial();
  s.add(m1,[s.prog(1,2)]);s.add(m2,[s.prog(1,2)]);s.add(m3,[s.prog(2,1)]);
  const a=s.audit();expect(a.observation.status).toBe('eligible');expect(a.observation.requiredPrograms.map(p=>p.id)).toEqual([1,2]);
  expect(a.plan?.materials.length).toBe(2);expect([...(a.plan?.programIds??[])].sort()).toEqual([1,2]);expect(a.observation.selection?.textureBytes).toBe(0);
  expect(s.properties.get(m1)?.programs?.size).toBe(1);expect(s.outgoing.children).toHaveLength(3);
 });
 it('does not retain a program still held by another owner, nor imported/shared owners',()=>{
  const s=setup(),ordinary=new THREE.MeshBasicMaterial(),imported=new THREE.MeshBasicMaterial(),shared=new THREE.MeshBasicMaterial();
  shared.userData.sharedResource=true;
  s.add(ordinary,[s.prog(1,2)]);s.add(imported,[s.prog(2,1)],{},s.outgoing,'Imported_Test');s.add(shared,[s.prog(3,1)]);
  const a=s.audit();expect(a.observation.reason).toBe('no-disappearing-core-programs');expect(a.plan).toBeNull();
  expect(a.observation.rejectedOwners).toMatchObject({imported:1,'shared-or-still-owned':1});
 });
 it('skips unknown callbacks, corrupt program map, impossible refcounts, unbounded sources',()=>{
  const a=setup(),custom=new THREE.MeshStandardMaterial();custom.onBeforeCompile=()=>{};a.add(custom,[a.prog(1)]);expect(a.audit().plan).toBeNull();
  const b=setup();b.add(new THREE.MeshBasicMaterial(),[{id:1,cacheKey:'bad',usedTimes:0}]);expect(b.audit().observation.reason).toBe('unknown-program-properties');
  const c=setup();c.add(new THREE.MeshBasicMaterial(),[c.prog(1,1)]);c.add(new THREE.MeshBasicMaterial(),[c.prog(1,1)]);expect(c.audit().observation.reason).toBe('inconsistent-refcount');
  const d=setup();d.add(new THREE.MeshBasicMaterial(),[d.prog(1)],{uniforms:{map:{value:new THREE.Texture()}}});expect(d.audit().observation.reason).toBe('incomplete-exact-cover');
 });
 it('deduplicates texture CPU data source referenced by two distinct selected materials and uniform maps',()=>{
  const s=setup(),tex=new THREE.DataTexture(new Uint8Array(16),2,2),clone=tex.clone();
  const m1=new THREE.MeshBasicMaterial({map:tex}),m2=new THREE.MeshStandardMaterial({map:clone});
  s.add(m1,[s.prog(1)],{uniforms:{map:{value:tex}}});s.add(m2,[s.prog(2)],{uniforms:{map:{value:clone}}});
  const a=s.audit();expect(a.observation.status).toBe('eligible');expect(a.observation.selection?.textureBytes).toBe(16);
 });
 it('rejects aggregate texture cost over cap and unknown source instead of retaining partial coverage',()=>{
  const s=setup(),tex=new THREE.Texture({width:3000,height:3000} as HTMLCanvasElement),m=new THREE.MeshStandardMaterial({map:tex});
  s.add(m,[s.prog(1)]);expect(s.audit().plan).toBeNull();
  expect(s.audit().observation.reason).toBe('cap-or-cover-selection-rejected');
 });
});
