import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {inspectGeneratedArchiveReference,listGeneratedArchiveReferences} from './archive-reference-catalog.mjs';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const root='/workspace/scratch/ccdb7c42ce26/floorplan-restored/assets/pilots/';
const config={
 BL031:['/tmp/tsr-b090xb-resume','reference-descriptor.json','reverify-raw.json','run-v001/tsr-b090xb-','sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip','a8f96f8ba1353c928fd0045d260371ee96a591a0456e497c508bbd9c5b8afa15'],
 BL032:['/tmp/mp02-2-reference','reference.json','reverify-v002.json','run-v002/mp02-2-','cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip','61e54a9972fc18cbf6c279675b93dbbc38ef9c5cc6d360f35610b75030e76b47']
};
let tests=0;
const rows=listGeneratedArchiveReferences();
assert.equal(rows.length,2);assert(rows.every(x=>x.proofStatus==='unverified-in-current-session'&&!x.modelDownloadEnabled&&!x.registration));assert(Object.isFrozen(rows)&&rows.every(Object.isFrozen));tests++;
const results=[];const inputs=[];
for(const row of rows){
 const [d,desc,raw,model,archive,sha]=config[row.reservation];
 const e={descriptor:await readFile(d+'/'+desc),raw:await readFile(d+'/'+raw),archive:await readFile(root+archive)};
 for(const k of ['near','mid','far'])e[k]=await readFile(d+'/'+model+k+'.glb');
 const q={schema:'generated-archive-reference-selection-v1',reservation:row.reservation,archiveReferenceId:row.archiveReferenceId,sku:row.sku,function:row.function,descriptorSHA256:sha};
 inputs.push({q,e});
 const run=(v=q,f=e)=>inspectGeneratedArchiveReference(JSON.stringify(v,null,2)+'\n',f);
 const a=await run();assert(a.ok);assert(Object.isFrozen(a)&&Object.isFrozen(a.sourceWdhMm));assert.equal(a.visual,'HOLD');assert.equal(a.nativeAssetPresetId,null);assert.equal(a.actualPlacement,null);assert.equal(a.actualInstalledEnvelope,null);
 for(const k of ['nativeAdmission','placement','renderAdmission','registration','requirementFulfillment','budgetContribution','installation','operation','serviceClearanceAdmission','modelDownloadEnabled'])assert.equal(a[k],false);
 results.push(a);tests++;
 for(const k of Object.keys(e)){
  const changed=Buffer.from(e[k]);changed[0]^=1;
  assert.equal((await run(q,{...e,[k]:changed})).ok,false);tests++;
  assert.equal((await run(q,{...e,[k]:e[k].subarray(1)})).ok,false);tests++;
 }
 for(const err of [{reservation:'FOS'},{sku:'NFX-OS'},{function:'water-softening'},{archiveReferenceId:'other'},{descriptorSHA256:'wrong'},{nativeAssetPresetId:'x'},{registration:true}]){
  assert.equal((await run({...q,...err})).ok,false);tests++;
 }
 assert.equal((await inspectGeneratedArchiveReference(JSON.stringify(q),e)).ok,false);tests++;
 assert.equal((await run(q,{...e,source:true})).ok,false);tests++;
}
for(const [i,x] of inputs.entries()){const other=inputs[1-i];assert.equal((await inspectGeneratedArchiveReference(JSON.stringify(x.q,null,2)+'\n',other.e)).ok,false);tests++;}
assert.deepEqual(results[0].sourceWdhMm,[900,493,1000]);assert.deepEqual(results[1].sourceWdhMm,[160,null,300]);assert.deepEqual(results[1].modelWdhMm,[160,160,300]);tests++;
console.log(JSON.stringify({status:'PASS_SHARED_ISOLATED_REFERENCE_METADATA_ONLY',tests,results},null,2));
