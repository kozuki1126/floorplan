/** Disposable CPU geometry, no WebGL or normal scene. Copy only into isolated test src/lib. */
import {it,expect}from 'vitest';import * as THREE from 'three';
import {readFileSync,writeFileSync}from 'node:fs';import {resolve}from 'node:path';import {createHash}from 'node:crypto';
import {deriveTenantInteriorFloorReference}from './tenantConceptInteriorFloorReference';
import type {TenantInteriorPassageInput}from './tenantConceptInteriorPassage';
it('actual CPU floor geometry from same exact authored M5 open-front source, shared edge and separate plane',()=>{
 const root=process.env.TENANT_FLOOR_SOURCE_ROOT,out=process.env.TENANT_FLOOR_PROOF_OUT;if(!root||!out)throw Error('explicit roots required');
 const data=readFileSync(resolve(root,'catalog-adopted-m5-interior-passage-actual-current/actual-proof/actual-interior-passage.json'));expect(createHash('sha256').update(data).digest('hex')).toBe('659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4');
 const authored=JSON.parse(data.toString())as {input:TenantInteriorPassageInput};const i=authored.input,before=JSON.stringify(i);
 const r=deriveTenantInteriorFloorReference({context:i.source.project.tenantContext,levels:i.source.levels,layouts:i.source.project.tenantFrontageLayouts,edgeId:i.edgeId,frontEntranceId:i.frontEntranceId,commonAreaId:'common'});expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
 const m=r.manifest,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.float32VerticesM.flat(),3));g.setIndex(m.triangles.flat());g.computeBoundingBox();g.computeVertexNormals();const mat=new THREE.MeshBasicMaterial({color:0x67756d,side:THREE.FrontSide}),mesh=new THREE.Mesh(g,mat);mesh.updateMatrixWorld(true);
 try{
  const ray=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x,m.floorHeightM+2,z),new THREE.Vector3(0,-1,0),0,4).intersectObject(mesh).map(h=>h.point.toArray());
  const witness={interior:ray(5.2,10.5),common:ray(5.2,13),outside:ray(8.1,9),deepInside:ray(4,2)};
  expect(witness.interior.length).toBeGreaterThan(0);expect(witness.deepInside.length).toBeGreaterThan(0);expect(witness.common).toHaveLength(0);expect(witness.outside).toHaveLength(0);expect(witness.interior[0]![1]).toBeCloseTo(m.floorHeightM,6);expect(JSON.stringify(i)).toBe(before);
  writeFileSync(resolve(out,'actual-interior-floor.json'),JSON.stringify({scope:'CPU reference plane geometry and local ray only, no walking surface/actual flooring',sourceSHA256:createHash('sha256').update(data).digest('hex'),input:i,manifest:m,actual:{threeRevision:THREE.REVISION,positions:Array.from(g.getAttribute('position').array),indices:Array.from(g.index!.array),normals:Array.from(g.getAttribute('normal').array),witness}},null,2)+'\n',{flag:'wx'});
 }finally{g.dispose();mat.dispose();}
});
