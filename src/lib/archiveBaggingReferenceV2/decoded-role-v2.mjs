/** Decoded scene verification, separately from raw source. Three r185 parser
 * association is intentional: auto-generated mesh suffix names are not identity. */
import * as THREE from 'three';
import {metadata} from './reference-v2.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifyDecoded(id,lod,gltf){
 try{
  const p=metadata(id),spec=p?.lods[lod];if(!spec||!gltf?.parser?.associations)return false;
  const {scene,parser}=gltf,a=parser.associations;
  if(scene.children.length!==1)return false;
  const root=scene.children[0];if(root.name!==p.assetRootId||a.get(root)?.nodes!==spec.roles.length||root.userData.assetId!==p.assetRootId||root.userData.model!==p.sku||root.userData.lod!==lod||root.children.length!==spec.roles.length)return false;
  scene.updateMatrixWorld(true);let tri=0,draw=0;
  for(const [i,r]of spec.roles.entries()){
   const obj=root.children[i],assoc=a.get(obj);if(assoc?.nodes!==i||assoc?.meshes!==i||obj.userData.referenceRole!==r.node)return false;
   const ms=r.primitives.length===1?[obj]:obj.children;
   if(ms.length!==r.primitives.length||r.primitives.length>1&&obj.isMesh)return false;
   for(const [k,q]of ms.entries()){
    const x=a.get(q),m=r.primitives[k];if(!q.isMesh||q.children.length||Array.isArray(q.material)||q.material.name!==m.material||x?.meshes!==i||x?.primitives!==k||a.get(q.material)?.materials===undefined||parser.json.materials[a.get(q.material).materials].name!==m.material)return false;
    const pc=q.geometry.getAttribute('position').count,ic=q.geometry.index?.count;if(!pc||ic!==m.triangles*3)return false;
    tri+=ic/3;draw++;
   }
  }
  let seen=0;scene.traverse(o=>{if(o.isMesh)seen++});if(seen!==draw)return false;
  const b=new THREE.Box3().setFromObject(scene,true);
  return tri===spec.triangles&&draw===spec.draws&&same([b.min.toArray(),b.max.toArray()],spec.glbWorldBoundsM);
 }catch{return false}
}
export function disposeReferenceScene(scene){
 const geo=new Set(),mat=new Set();scene.traverse(o=>{if(o.isMesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mat.add(m)}});
 geo.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());scene.clear();
}
