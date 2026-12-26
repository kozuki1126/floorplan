/** Disposable CPU source export, no renderer/window/webgl. */
import {it,expect} from 'vitest';
import * as THREE from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {deriveTenantFrontageGeometry} from './src/lib/tenantFrontageGeometry';
import {prepareTenantDepthAuthoredCeilingScene} from './src/lib/tenantDepthAuthoredCeilingScene';
import {deriveTenantProvisionalLightVisibility} from './src/lib/tenantProvisionalLightVisibility';
import {tenantProvisionalLightSourcePin,type TenantProvisionalLightDraft} from './src/lib/tenantProvisionalLightAdmission';
import type {TenantDepthAuthoredCeilingSource} from './src/lib/tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './src/lib/tenantDepthConceptAdmission';
const sha=(x:Buffer)=>createHash('sha256').update(x).digest('hex');
it('freeze exact full M10 CPU source before any light-render request',async()=>{
 const docs=resolve(process.env.LIGHT_DOCS!),out=resolve(process.env.LIGHT_OUTPUT!),root=process.cwd(),input=readFileSync(join(docs,'m10-A-pair.json'));
 expect(sha(input)).toBe('37403ad3b724d9d1215e4c2f455176d6d8be8d70c04b0bbd3b5b36706b89f2ac');
 const source=JSON.parse(input.toString())as TenantDepthAuthoredCeilingSource,snapshot=JSON.stringify(source);
 const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);
 const aspect=16/9,pin=tenantProvisionalLightSourcePin(source,m.master,selection,aspect);if(!pin)throw Error('pin');
 const draft:TenantProvisionalLightDraft={enabled:true,kind:'provisional-virtual-spot-reference',sourcePin:pin,ceilingId:'authored-ceiling',fixtureIds:['authored-bl007','authored-bl004'],emitter:{x:5300,z:10000,fl:2150},aim:{x:5300,z:10900,fl:650},rangeMm:2250,halfAngleDeg:20,relativeIntensity:35,colorHex:'#fff5e9'};
 const pins=[['authored-bl007','storeexpress-61-830-2-1-white-cutaway-h900-reference-v0.1.0-far.glb','7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1'],['authored-bl004','storeexpress-61-26-5-1-white-board-single-v0.1.0-far.glb','f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba']]as const;
 const raw=pins.map(([fixtureId,name,hash])=>{const b=readFileSync(join(root,'src/assets/builtin',name));expect(sha(b)).toBe(hash);return {fixtureId,buffer:Uint8Array.from(b).buffer};});
 const vis=await deriveTenantProvisionalLightVisibility(source,m.master,selection,aspect,draft,raw);if(!vis.ok||vis.status!=='geometry-reference-ready')throw Error('CPU visibility source HOLD');
 const p=await prepareTenantDepthAuthoredCeilingScene({source,master:m.master,selection,aspect,choice:{ceilingId:draft.ceilingId,fixtureIds:draft.fixtureIds}},()=>snapshot===JSON.stringify(source),new AbortController().signal);if(!p.ok)throw Error(p.reason);const owned=p.owned.take();if(!owned)throw Error('owned');
 const c=owned.candidate;
 try{
  c.scene.updateMatrixWorld(true);c.camera.updateMatrixWorld(true);
  expect(c.expectedDraws).toBe(17);expect(c.expectedTriangles).toBe(896);expect(c.textureCount).toBe(0);expect(c.root.children).toHaveLength(17);
  const rows=c.root.children.map(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||!o.geometry.index)throw Error('source mesh');const g=o.geometry,mat=o.material;if(!(mat instanceof THREE.MeshBasicMaterial||mat instanceof THREE.MeshStandardMaterial)||o.castShadow||o.receiveShadow||!mat.depthWrite||!mat.depthTest||mat.transparent||mat.opacity!==1||Object.values(mat).some(v=>v instanceof THREE.Texture))throw Error('source material');
   return {role:String(o.userData.role),sourceSha256:o.userData.sourceSha256??null,positions:Array.from(g.getAttribute('position').array),indices:Array.from(g.index.array),normals:g.getAttribute('normal')?Array.from(g.getAttribute('normal').array):null,matrixWorld:o.matrixWorld.toArray(),material:mat.type,color:mat.color.toArray(),side:mat.side,polygonOffset:mat.polygonOffset,renderOrder:o.renderOrder,castShadow:o.castShadow,receiveShadow:o.receiveShadow};});
  expect(rows.map(r=>r.role)).toEqual(c.expectedRoleIds);expect(rows.reduce((n,r)=>n+r.indices.length/3,0)).toBe(896);expect(rows.filter(r=>r.material==='MeshStandardMaterial')).toHaveLength(8);expect(JSON.stringify(source)).toBe(snapshot);
  writeFileSync(join(out,'screen-source.json'),JSON.stringify({scope:'CPU allocated source only; no render or lighting',inputSHA:sha(input),width:960,height:540,rowCount:17,triangleCount:896,threeRevision:THREE.REVISION,camera:{eye:c.camera.position.toArray(),matrixWorld:c.camera.matrixWorld.toArray(),projection:c.camera.projectionMatrix.toArray(),near:c.camera.near,far:c.camera.far},lig:{emitter:vis.manifest.light.emitterWorldM,aim:vis.manifest.light.aimWorldM,rangeMm:draft.rangeMm,halfAngleDeg:draft.halfAngleDeg,relativeIntensity:draft.relativeIntensity,colorHex:draft.colorHex,coneBounds:vis.manifest.light.coneBoundsConservativeM},rows,sourceUnchanged:JSON.stringify(source)===snapshot,rendererAllocated:false,lightAllocated:false},null,2)+'\n');
 }finally{c.dispose();}
});
