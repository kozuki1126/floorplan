import {it,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {parseDocument} from './src/lib/storage';
import {buildOpeningPlanGeometry} from './src/lib/openingGeometry2D';
import {deriveExteriorOpeningPlans2D} from './src/lib/storefrontPlan2D';
import {addAuthoredWalls} from './src/components/ThreePreview';
import {COMMERCIAL_GLAZED_SLIDING_PRESENTATION_V1 as STYLE,applyOpeningPresentationPatchV1} from './src/lib/openingPresentationStyleV1';
const H=(b:string)=>createHash('sha256').update(b).digest('hex');
const source='/tmp/cafe-asset-lane/east34.floorplan.json';
const id='opening-fictional-cafe-morning-light-entry';
const roles=['left-stile','right-stile','top-rail','bottom-rail','glass-plane','pull-face-positive','pull-face-negative'];
const box=(n:THREE.Object3D)=>new THREE.Box3().setFromObject(n);
const bounds=(b:THREE.Box3)=>[b.min.toArray(),b.max.toArray()];
const eps=1e-6;
it('actual physical source addAuthoredWalls: original East34 authored opening and exact bounded visual meshes',()=>{
 const raw=readFileSync(source,'utf8');expect(H(raw)).toBe('a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
 const doc=parseDocument(raw);if(!doc)throw Error('native source HOLD');const entry=doc.openings.find(o=>o.id===id)!;
 expect(entry).toMatchObject({kind:'door',operation:'sliding',width:1.6,height:2.1,sillHeight:0,offset:5.05,handing:'left',leafCount:2});expect(Object.hasOwn(entry,'presentationStyle')).toBe(false);
 const selected=applyOpeningPresentationPatchV1(entry,{presentationStyle:STYLE});const cleared=applyOpeningPresentationPatchV1(selected,{presentationStyle:undefined});expect(cleared).toEqual(entry);expect(Object.hasOwn(cleared,'presentationStyle')).toBe(false);
 const wall=doc.walls.find(w=>w.id===entry.hostWallId)!;const input0=buildOpeningPlanGeometry(wall,entry);expect(buildOpeningPlanGeometry(wall,selected)).toEqual(input0);
 const plan=(o:typeof entry)=>deriveExteriorOpeningPlans2D({project:doc.project,zones:doc.zones,walls:doc.walls,openings:doc.openings.map(x=>x.id===id?o:x),levelId:doc.levels[0]!.id}).find(p=>p.opening.id===id);
 const p0=plan(entry),p1=plan(selected);expect(p0?.source).toBe('authored');expect(p1?.source).toBe('authored');expect(p1?.opening.presentationStyle).toBe(STYLE);expect(p1?.gap).toEqual(p0?.gap);expect(p1?.geometry).toEqual(p0?.geometry);
 const build=(o:typeof entry)=>{const root=new THREE.Group();addAuthoredWalls(root,[wall],[o],doc.materials,doc.project,false,true,true,false);root.updateMatrixWorld(true);const leaves:THREE.Object3D[]=[],other:unknown[]=[];root.traverse(n=>{if(n.userData.openingDoorLeaf===true)leaves.push(n);if(n instanceof THREE.Mesh&&!n.userData.openingDoorLeaf&&!n.userData.openingPresentationRole)other.push({name:n.name,bounds:bounds(box(n)),userData:n.userData});});return {root,leaves,other};};
 const old=build(entry),next=build(selected),back=build(cleared);expect(old.leaves).toHaveLength(2);expect(next.leaves).toHaveLength(2);expect(back.leaves).toHaveLength(2);expect(next.other).toEqual(old.other);expect(back.other).toEqual(old.other);
 const geometry=[];
 for(let index=0;index<2;index++){
  const a=old.leaves[index]!,b=next.leaves[index]!,c=back.leaves[index]!;expect(a instanceof THREE.Mesh).toBe(true);expect(c instanceof THREE.Mesh).toBe(true);expect(b instanceof THREE.Group).toBe(true);expect(b.position.toArray()).toEqual(a.position.toArray());expect(c.position.toArray()).toEqual(a.position.toArray());expect(c.userData).toEqual(a.userData);expect(Object.hasOwn(a.userData,'openingPresentationStyle')).toBe(false);expect(bounds(box(c))).toEqual(bounds(box(a)));expect(b.userData).toMatchObject({openingDoorLeaf:true,leafIndex:index,sliding:true,openingPresentationStyle:STYLE,openingPresentationStatus:'reference-visible',presentationReferenceOnly:true,physicalSpecificationVerified:false});
  const ab=box(a),bb=box(b);expect(ab.min.distanceTo(bb.min)).toBeLessThan(eps);expect(ab.max.distanceTo(bb.max)).toBeLessThan(eps);
  expect(b.children.map(n=>n.userData.openingPresentationRole)).toEqual(roles);const meshes=[];
  for(const child of b.children){expect(child instanceof THREE.Mesh).toBe(true);const m=child as THREE.Mesh;const cb=box(m);for(const ax of ['x','y','z']as const){expect(cb.min[ax]).toBeGreaterThanOrEqual(ab.min[ax]-eps);expect(cb.max[ax]).toBeLessThanOrEqual(ab.max[ax]+eps);}expect(m.userData).toMatchObject({presentationReferenceOnly:true,physicalSpecificationVerified:false});
   if(m.userData.openingPresentationRole==='glass-plane'){expect(m.geometry.type).toBe('PlaneGeometry');expect(m.material instanceof THREE.MeshPhysicalMaterial).toBe(true);const mat=m.material as THREE.MeshPhysicalMaterial;expect(mat.transmission).toBe(.82);expect(mat.thickness).toBe(0);expect(mat.transparent).toBe(true);}
   else expect(m.geometry.type).toBe('BoxGeometry');
   meshes.push({role:m.userData.openingPresentationRole,geometry:m.geometry.type,worldBounds:bounds(cb),localPosition:m.position.toArray()});
  }
  geometry.push({leaf:index,legacyBox:bounds(ab),referenceBox:bounds(bb),position:b.position.toArray(),meshes});
 }
 expect(readFileSync(source,'utf8')).toBe(raw);
 writeFileSync('geometry.json',JSON.stringify({terminal:'EAST34_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY',sourceSHA256:H(raw),id,sourceNominalM:[entry.width,entry.height,entry.sillHeight],authoredExteriorGapExact:true,closedOpeningPlanGeometryExact:true,legacyAbsentAndClearedExact:true,nonLeafMeshesExact:old.other.length,geometry,physicalSpecificationVerified:false,collisionSimulationActual:false,glbActual:false,blenderActual:false,browserActual:false,fullWorkerActual:false},null,2)+'\n',{flag:'wx'});
},120000);
