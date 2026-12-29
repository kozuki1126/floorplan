/** Source-only decoded geometry verification. No renderer/webgl/browser. */
import * as THREE from 'three';
import {metadata} from './reference-equipment-v3.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const identityQuat=[0,0,0,1],identityScale=[1,1,1];
export function verifyDecoded(id,lod,gltf){
 try{
  const p=metadata(id),g=p?.lods[lod];if(!g||!gltf?.parser?.associations)return false;
  const {scene,parser}=gltf,a=parser.associations,h=p.profile==='hierarchical-exact-extras-v1';
  const close=(x,y)=>same(x,y);
  let children;
  if(h){
   if(scene.children.length!==1)return false;
   const root=scene.children[0];if(root.name!==p.assetRootId||a.get(root)?.nodes!==5||root.userData.assetId!==p.assetRootId||root.userData.model!==p.sku||root.userData.lod!==lod||root.userData.nativeAdmission!==false||root.userData.physicalSupport!==false||root.userData.functionalOptics!==false||root.children.length!==5||!root.position.equals(new THREE.Vector3())||!same(root.quaternion.toArray(),identityQuat)||!same(root.scale.toArray(),identityScale))return false;
   children=root.children;
  }else{
   if(p.profile!=='flat-exact-translations-v1'||scene.children.length!==5)return false;
   children=scene.children;
  }
  scene.updateMatrixWorld(true);let tri=0,draw=0;
  for(const [i,r]of g.roles.entries()){
   const obj=children[i],assoc=a.get(obj);
   if(assoc?.nodes!==i||assoc?.meshes!==i||assoc?.primitives!==0||!obj.isMesh||obj.children.length||Array.isArray(obj.material)||obj.material.name!==r.material||a.get(obj.material)?.materials===undefined||parser.json.materials[a.get(obj.material).materials].name!==r.material)return false;
   if(obj.name!==r.node.name||!same(obj.position.toArray(),r.node.translation??[0,0,0])||!same(obj.quaternion.toArray(),identityQuat)||!same(obj.scale.toArray(),identityScale))return false;
   if(h&&obj.userData.referenceRole!==r.node.name)return false;
   const pos=obj.geometry.getAttribute('position'),normal=obj.geometry.getAttribute('normal'),index=obj.geometry.index,uv=obj.geometry.getAttribute('uv');if(r.uvCount?(h||!uv||uv.count!==r.uvCount):!!uv)return false;if(uv)for(let k=0;k<uv.count;k++)if(!Number.isFinite(uv.getX(k))||!Number.isFinite(uv.getY(k)))return false;if(!pos||!normal||!index||index.count!==r.triangles*3||normal.count!==pos.count)return false;
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let k=0;k<pos.count;k++)for(let x=0;x<3;x++){const f=pos.getComponent(k,x);if(!Number.isFinite(f)||!Number.isFinite(normal.getComponent(k,x)))return false;lo[x]=Math.min(lo[x],f);hi[x]=Math.max(hi[x],f)}
   if(!same([lo,hi],r.localBoundsM))return false;
   for(let k=0;k<index.count;k++)if(index.getX(k)<0||index.getX(k)>=pos.count)return false;
   tri+=index.count/3;draw++;
  }
  let seen=0;scene.traverse(o=>{if(o.isMesh)seen++});if(seen!==draw)return false;
  const b=new THREE.Box3().setFromObject(scene,true);
  return tri===g.triangles&&draw===g.draws&&close([b.min.toArray(),b.max.toArray()],g.glbWorldBoundsM);
 }catch{return false}
}
export function disposeReferenceScene(scene){
 const geo=new Set(),mat=new Set();scene.traverse(o=>{if(o.isMesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mat.add(m)}});
 geo.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());scene.clear();
}
