import {ids,metadata,openLease,copyLod,verifyRoleGlb,closeLease} from './reference-equipment-v3.mjs';
import {verifyDecoded,disposeReferenceScene} from './decoded-equipment-v3.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import fs from 'node:fs';
const paths=['/tmp/opticon-m10-ledger-candidate/postcommit-transport.zip','/tmp/mbk4m-ledger-candidate/postcommit-transport.zip'];
const scope={owner:{},present:{},levelId:'floor',enabled:true,mode:'viewing',replacementEpoch:0,levelGeneration:0,modeGeneration:0,selectionGeneration:0};
for(const [i,id]of ids.entries()){
 const r=await openLease(id,new Uint8Array(fs.readFileSync(paths[i])),scope,()=>scope);console.log(id,r.ok,r.reason??'');
 if(r.ok){for(const lod of ['near','mid','far']){
  const bytes=copyLod(r.lease,lod,()=>scope),gltf=await new Promise((ok,no)=>new GLTFLoader().parse(bytes,'',ok,no));console.log(lod,verifyDecoded(id,lod,gltf),gltf.scene.children.map(o=>({name:o.name,assoc:gltf.parser.associations.get(o),p:o.position.toArray(),userData:o.userData})));disposeReferenceScene(gltf.scene);
 }closeLease(r.lease);}
}
