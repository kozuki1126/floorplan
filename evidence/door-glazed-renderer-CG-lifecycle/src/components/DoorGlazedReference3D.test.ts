import {describe,expect,it} from 'vitest';
import * as THREE from 'three';
import {addAuthoredWalls} from './ThreePreview';
import {createDefaultProject} from '../data/templates';
import {DEFAULT_MATERIALS} from '../data/architecture';
import {buildOpeningPlanGeometry} from '../lib/openingGeometry2D';
import type {DoorLeafAppearanceV1,Opening,Wall} from '../types';
const project={...createDefaultProject('cafe'),frontage:9,depth:11.5};
const wall:Wall={id:'wall-e01',name:'仮定ファサード壁',levelId:'level_ground',start:{x:0,y:11.5},end:{x:9,y:11.5},thickness:.16,height:2.8,baseOffset:0,phase:'new',locked:false};
const e01:Opening={id:'opening-e01',name:'E01',kind:'door',hostWallId:wall.id,offset:5.05,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'sliding',leafCount:2,locked:false};
const extWindow:Opening={...e01,id:'non-target-window',name:'窓',kind:'window',offset:2,width:1.8,height:1.2,sillHeight:.9,operation:'fixed',leafCount:undefined};
const otherDoor:Opening={...e01,id:'non-target-door',name:'扉',offset:7.5,width:.8,operation:'swing-in',leafCount:1};
const appearance=(kind:DoorLeafAppearanceV1['kind']):DoorLeafAppearanceV1=>({schemaVersion:1,kind,basis:'authored-design-reference'});
const build=(door:Opening,pbr=false,showOpenings=true,materials=DEFAULT_MATERIALS)=>{
 const root=new THREE.Group();addAuthoredWalls(root,[wall],[door,extWindow,otherDoor],materials,project,false,true,showOpenings,pbr);root.updateMatrixWorld(true);return root;
};
const portal=(root:THREE.Object3D,id=e01.id)=>{let found:THREE.Object3D|undefined;root.traverse(o=>{if(o.userData.selectableType==='opening'&&o.userData.selectableId===id)found??=o;});if(!found)throw Error('missing portal');return found;};
const leaves=(root:THREE.Object3D)=>{const out:THREE.Object3D[]=[];portal(root).traverse(o=>{if(o.userData.openingDoorLeaf===true)out.push(o);});return out;};
function materialSignature(material:THREE.Material){
 const m=material as THREE.MeshStandardMaterial;
 return {type:m.type,color:m.color?.getHexString(),roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,envMapIntensity:m.envMapIntensity,transmission:(m as THREE.MeshPhysicalMaterial).transmission,userData:m.userData};
}
function signature(o:THREE.Object3D,omitTargetLeaves=false):unknown{
 if(omitTargetLeaves&&o.userData.openingDoorLeaf&&o.parent&&(()=>{let p:THREE.Object3D|null=o.parent;while(p){if(p.userData.selectableId===e01.id)return true;p=p.parent;}return false;})())return {targetLeaf:o.name,position:o.position.toArray(),rotation:o.rotation.toArray(),userData:o.userData};
 if(o instanceof THREE.Mesh){
  const attrs=Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,v])=>[k,Array.from(v.array)]));
  return {name:o.name,type:o.type,pos:o.position.toArray(),rot:o.rotation.toArray(),data:o.userData,castShadow:o.castShadow,receiveShadow:o.receiveShadow,geometry:{type:o.geometry.type,attrs,index:o.geometry.index?Array.from(o.geometry.index.array):null},material:Array.isArray(o.material)?o.material.map(materialSignature):materialSignature(o.material),children:o.children.map(c=>signature(c,omitTargetLeaves))};
 }
 return {name:o.name,type:o.type,pos:o.position.toArray(),rot:o.rotation.toArray(),data:o.userData,children:o.children.map(c=>signature(c,omitTargetLeaves))};
}
function disposal(root:THREE.Object3D){const mats=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});for(const m of mats)m.dispose();}
const bbox=(o:THREE.Object3D)=>new THREE.Box3().setFromObject(o);
describe('explicit authored glazed door visual reference only',()=>{
 it('legacy absent and explicit opaque path exact, authored glazed only replaces E01 leaves; source/ordinary opening plan unchanged',()=>{
  const glazed={...e01,leafAppearance:appearance('glazed-frame')},before=JSON.stringify(glazed);
  const a=build(e01),opaque=build({...e01,leafAppearance:appearance('opaque')}),b=build(glazed);
  try{
   expect(signature(opaque)).toEqual(signature(a));expect(signature(b,true)).toEqual(signature(a,true));
   expect(JSON.stringify(glazed)).toBe(before);expect(buildOpeningPlanGeometry(wall,glazed)).toEqual(buildOpeningPlanGeometry(wall,e01));
   expect(leaves(a)).toHaveLength(2);expect(leaves(b)).toHaveLength(2);
   for(let i=0;i<2;i++){
    const x=leaves(a)[i],y=leaves(b)[i];expect(x instanceof THREE.Mesh).toBe(true);expect(y instanceof THREE.Group).toBe(true);
    expect(y.name).toBe(x.name);expect(y.position.toArray()).toEqual(x.position.toArray());expect(y.rotation.toArray()).toEqual(x.rotation.toArray());expect(y.userData).toEqual(x.userData);
    const ab=bbox(x),bb=bbox(y);for(const k of ['x','y','z']as const){expect(bb.min[k]).toBeCloseTo(ab.min[k],6);expect(bb.max[k]).toBeCloseTo(ab.max[k],6);}
    expect(y.children.map(c=>c.userData.doorLeafGlazedReferenceRole)).toEqual(['stile-left','stile-right','rail-top','rail-bottom','pane']);
    expect(y.children.every(c=>!c.userData.openingDoorLeaf)).toBe(true);
    for(const c of y.children.slice(0,4)){expect(c.castShadow).toBe(true);expect((c as THREE.Mesh).material).toBe((y.children[0] as THREE.Mesh).material);}
    const p=y.children[4]as THREE.Mesh<THREE.BoxGeometry,THREE.MeshStandardMaterial>;
    expect(p.geometry.parameters.width).toBeCloseTo(.70272,7);expect(p.geometry.parameters.height).toBeCloseTo(1.9025,7);expect(p.geometry.parameters.depth).toBe(.008);expect(p.position.y).toBeCloseTo(.0125,7);
    expect(p.material.color.getHexString()).toBe('bfe8ee');expect(p.material.transparent).toBe(true);expect(p.material.opacity).toBe(.28);expect(p.material.depthWrite).toBe(false);expect(p.castShadow).toBe(false);
   }
  }finally{disposal(a);disposal(opaque);disposal(b);}
 });
 it.each([['sliding',1],['swing-in',1],['swing-out',2],['fixed',2]]as const)('preserves %s leaf count %s centers, marker and exact bounds', (operation,leafCount)=>{
  const original={...e01,operation,leafCount},a=build(original),b=build({...original,leafAppearance:appearance('glazed-frame')});
  try{
   expect(leaves(a)).toHaveLength(leafCount);expect(leaves(b)).toHaveLength(leafCount);
   for(let i=0;i<leafCount;i++){const x=leaves(a)[i],y=leaves(b)[i];expect(y.name).toBe(x.name);expect(y.position.toArray()).toEqual(x.position.toArray());expect(y.userData).toEqual(x.userData);const ab=bbox(x),bb=bbox(y);for(const k of ['x','y','z']as const){expect(bb.min[k]).toBeCloseTo(ab.min[k],6);expect(bb.max[k]).toBeCloseTo(ab.max[k],6);}}
   expect(signature(b,true)).toEqual(signature(a,true));
  }finally{disposal(a);disposal(b);}
 });
 it('an invalid live wall height cannot be silently claimed as glazed or cause a new reference exception',()=>{
  const root=new THREE.Group(),badWall={...wall,height:.01};
  try{
   addAuthoredWalls(root,[badWall],[{...e01,leafAppearance:appearance('glazed-frame')}],DEFAULT_MATERIALS,project,false,true,true,false);
   expect(leaves(root)).toHaveLength(2);
   expect(leaves(root).every(leaf=>leaf instanceof THREE.Mesh&&leaf.userData.doorLeafGlazedReferenceStatus==='unsupported-envelope')).toBe(true);
  }finally{disposal(root);}
 });
 it('small valid native opening retains bounded positive frame/pane and enhanced source glass visual proxy; no opening layer geometry when off',()=>{
  const small={...e01,width:.2,height:.2,leafAppearance:appearance('glazed-frame')},a=build(small,true),off=build(small,false,false);
  try{
   for(const leaf of leaves(a)){
    expect(leaf.children).toHaveLength(5);
    for(const c of leaf.children){const p=(c as THREE.Mesh<THREE.BoxGeometry>).geometry.parameters;expect([p.width,p.height,p.depth].every(v=>v>0&&Number.isFinite(v))).toBe(true);}
    const pane=leaf.children[4]as THREE.Mesh<THREE.BoxGeometry,THREE.MeshPhysicalMaterial>;expect(pane.material instanceof THREE.MeshPhysicalMaterial).toBe(true);expect(pane.material.transmission).toBeGreaterThan(0);expect(pane.material.depthWrite).toBe(false);
   }
   let count=0;off.traverse(o=>{if(o.userData.openingDoorLeaf)count++;});expect(count).toBe(0);
  }finally{disposal(a);disposal(off);}
 });
});
