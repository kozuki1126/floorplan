import {it,expect}from 'vitest';
import * as THREE from 'three';
import {writeFileSync}from 'node:fs';
import {resolve}from 'node:path';
import {candidateFixture}from './tenantConceptInteriorPassage.test';
import {deriveTenantConceptInteriorPassage}from './tenantConceptInteriorPassage';
it('disposable Three CPU actual mesh and local negative aperture ray witness, not physical sightline',()=>{
 const out=process.env.TENANT_INTERIOR_PROOF_OUT;if(!out)throw Error('explicit output path required');
 const input=candidateFixture(),before=JSON.stringify(input),r=deriveTenantConceptInteriorPassage(input);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
 const m=r.manifest,mat=new THREE.MeshBasicMaterial({color:m.materialSource.baseColor,side:THREE.FrontSide});
 const meshes=m.solids.map(s=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.float32VerticesM.flat(),3));g.setIndex([...s.indices]);g.computeVertexNormals();const x=new THREE.Mesh(g,mat);x.name=s.role;x.updateMatrixWorld(true);return x;});
 try{
  const ray=(x:number,fl:number)=>new THREE.Raycaster(new THREE.Vector3(x,1.2345+fl,10),new THREE.Vector3(0,0,-1),0,3).intersectObjects(meshes).map(h=>({role:h.object.name,distance:h.distance,xyz:h.point.toArray()}));
  const opening=ray(5.2,1.2),lintel=ray(5.2,2.35),jamb=ray(2,1.2);
  expect(opening).toHaveLength(0);expect(lintel[0]?.role).toBe('lintel-wall');expect(jamb[0]?.role).toBe('left-jamb-wall');expect(lintel[0]?.distance).toBeCloseTo(.94,5);expect(jamb[0]?.distance).toBeCloseTo(.94,5);
  const count=meshes.reduce((n,x)=>n+(x.geometry.index?.count??0)/3,0);expect(count).toBe(36);expect(JSON.stringify(input)).toBe(before);
  writeFileSync(resolve(out,'actual-interior-passage.json'),JSON.stringify({scope:'isolated CPU authored wall negative ray only, no physical LOS/door/installation or WebGL',input,manifest:m,actual:{threeRevision:THREE.REVISION,count,opening,lintel,jamb,vertices:meshes.map(x=>({role:x.name,positions:Array.from(x.geometry.getAttribute('position').array),indices:Array.from(x.geometry.index!.array)}))}},null,2)+'\n',{flag:'wx'});
 }finally{meshes.forEach(x=>x.geometry.dispose());mat.dispose();}
});
