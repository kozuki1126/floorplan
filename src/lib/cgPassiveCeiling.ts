import * as THREE from 'three';
import type { Ceiling,MaterialDefinition } from '../types';

const passivePolicy='passive-registered-white' as const;
const whiteMaterialId='mat_ceiling_white';
const knownViewportFill=new THREE.Color('#d4cbbb');
const proof=new WeakMap<THREE.Mesh,{ceiling:Ceiling;definition:MaterialDefinition;material:THREE.MeshStandardMaterial}>();
export type PassiveCeilingEvidence={policy:typeof passivePolicy;changedCeilingIds:string[];untouchedCeilingIds:string[]};
const isTarget=(ceiling:Ceiling,definition:MaterialDefinition|undefined):definition is MaterialDefinition=>
  ceiling.materialId===whiteMaterialId&&definition?.id===whiteMaterialId&&definition.category==='ceiling';

/** Called solely by the registered ceiling mesh producer after its cutaway clone is made. Metadata alone is not provenance. */
export function markRegisteredWhiteCeilingFill(mesh:THREE.Mesh,ceiling:Ceiling,definition:MaterialDefinition|undefined):void{
  if(!isTarget(ceiling,definition)||!(mesh.material instanceof THREE.MeshStandardMaterial)||mesh.material instanceof THREE.MeshPhysicalMaterial)return;
  proof.set(mesh,{ceiling,definition,material:mesh.material});
}

/** Explicit CG-only detached artifact. No unknown emitter, authored texture, mesh or source data is edited. */
export function suppressRegisteredWhiteCeilingFill(root:THREE.Group,ceilings:readonly Ceiling[],definitions:readonly MaterialDefinition[]):PassiveCeilingEvidence{
  const expected=ceilings.filter(c=>isTarget(c,definitions.find(d=>d.id===c.materialId)));
  if(!expected.length)throw new Error('CG用GLBの標準白天井・補助発光除去の対象がありません');
  const targets=new Map<Ceiling,{mesh:THREE.Mesh;material:THREE.MeshStandardMaterial}>();
  const owners=new Map<THREE.Material,number>();
  root.traverse(node=>{
    if(!(node instanceof THREE.Mesh))return;
    for(const material of Array.isArray(node.material)?node.material:[node.material])owners.set(material,(owners.get(material)??0)+1);
    const id=node.userData.selectableId;
    if(node.userData.selectableType!=='ceiling'||!expected.some(c=>c.id===id))return;
    const witness=proof.get(node);
    if(!witness||!expected.includes(witness.ceiling)||witness.ceiling.id!==id||definitions.find(d=>d.id===witness.ceiling.materialId)!==witness.definition||node.userData.ceilingCutaway!==true||node.material!==witness.material||
      witness.material.userData.materialDefinitionId!==whiteMaterialId||!witness.material.emissive.equals(knownViewportFill)||witness.material.emissiveIntensity!==1||witness.material.emissiveMap!==null||targets.has(witness.ceiling))
      throw new Error('CG用GLBの標準白天井・補助発光の原本識別が一致しません');
    targets.set(witness.ceiling,{mesh:node,material:witness.material});
  });
  if(targets.size!==expected.length||[...targets.values()].some(t=>owners.get(t.material)!==1))
    throw new Error('CG用GLBの標準白天井・補助発光の原本識別が不足しています');
  // All admission checks finish before the first edit. Clone keeps every map and non-emissive field.
  for(const {mesh,material} of targets.values()){
    const detached=material.clone();
    detached.emissive.setRGB(0,0,0);
    // Black RGB times the default intensity1 is exactly zero radiance.
    // GLTFExporter r185 emits a strength extension for every non-default intensity,
    // even black; keep the canonical no-emission representation and no extension.
    detached.emissiveIntensity=1;
    mesh.material=detached;
    material.dispose();
  }
  return {policy:passivePolicy,changedCeilingIds:expected.map(c=>c.id),untouchedCeilingIds:ceilings.filter(c=>!expected.includes(c)).map(c=>c.id)};
}
