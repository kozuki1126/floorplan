import * as THREE from 'three';
import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
type FloorTrial=typeof SAR_ES90_TRIAL;
type Lod='near'|'mid'|'far';
/** Numeric tolerance only for Float32 raw materials/rendered bounds; fixture dimensions exact. Need existing independent mesh/topology receipt AND authenticated bytes. */
export function assertSarEs90TrialRoles(c:FloorTrial,root:THREE.Group,lod:Lod):void{
 const spec=c.lods[lod];if(!spec)throw Error('unknown trial LOD');
 const remain=new Map(spec.roles.map(r=>[r.name+":"+r.tri,r]));if(remain.size!==spec.draws)throw Error('trial role list');
 root.traverse(o=>{
  if(o instanceof THREE.Light)throw Error('trial static unlit');
  if(!(o instanceof THREE.Mesh))return;
  const m=o.material;
  if(Array.isArray(m)||!(m instanceof THREE.MeshStandardMaterial)||m instanceof THREE.MeshPhysicalMaterial||o instanceof THREE.SkinnedMesh||o instanceof THREE.InstancedMesh)throw Error('trial material class');
  const tri=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3,q=remain.get(m.name+':'+tri);
  if(!q||tri!==q.tri||!q.rgb.every((x,i)=>Math.abs(x-m.color.toArray()[i])<1e-6)||Math.abs(m.roughness-q.rough)>1e-6||Math.abs(m.metalness-q.metal)>1e-6||m.vertexColors||o.geometry.getAttribute('color')||m.emissive.getHex()!==0||m.transparent!==(q.blend==='BLEND')||Math.abs(m.opacity-q.alpha)>1e-6||m.side!==THREE.DoubleSide||m.depthWrite===(q.blend==='BLEND')||!m.depthTest||!m.colorWrite||m.alphaTest!==0||m.alphaHash||m.forceSinglePass||m.blending!==THREE.NormalBlending||Object.values(m).some(v=>v instanceof THREE.Texture))throw Error('trial exact material role');
  remain.delete(m.name+':'+tri);
 });
 if(remain.size)throw Error('trial role set incomplete');
}
