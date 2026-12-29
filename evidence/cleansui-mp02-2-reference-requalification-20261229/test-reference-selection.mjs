import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {selectMp02Reference} from './reference-selection.mjs';
if(!globalThis.crypto) Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const dir='/tmp/mp02-2-reference';
const e={descriptor:await readFile(dir+'/reference.json'),archive:await readFile('/workspace/scratch/ccdb7c42ce26/floorplan-restored/assets/pilots/cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip'),raw:await readFile(dir+'/reverify-v002.json'),east34:await readFile('/tmp/cafe-asset-lane/east34.floorplan.json')};
for(const k of ['near','mid','far'])e[k]=await readFile(dir+'/run-v002/mp02-2-'+k+'.glb');
const req={schema:'mp02-2-isolated-selection-v1',sku:'MP02-2',function:'activated-carbon-chlorine-reduction',sourceDigest:'61e54a9972fc18cbf6c279675b93dbbc38ef9c5cc6d360f35610b75030e76b47',selectedStore:'East34'};
const run=(q=req,f=e)=>selectMp02Reference(JSON.stringify(q,null,2)+'\n',f);
let tests=0;
const a=await run();assert.equal(a.ok,true);assert.equal(a.nativeComparison.matchingSkuCount,0);assert.deepEqual(a.sourceWdhMm,[160,null,300]);assert.equal(a.nativeComparison.physicalFit,null);assert.equal(a.visual,'HOLD');tests++;
for(const k of Object.keys(e)){
 const b={...e,[k]:e[k].subarray(1)};assert.equal((await run(req,b)).ok,false);tests++;
 const c={...e,[k]:Buffer.from(e[k])};c[k][0]^=1;assert.equal((await run(req,c)).ok,false);tests++;
}
for(const q of [{sku:'NFX-OS'},{sku:'MP02-5'},{function:'water-softening'},{sourceDigest:'x'},{selectedStore:'MUGI'},{placement:true}]){
 assert.equal((await run({...req,...q})).ok,false);tests++;
}
assert.equal((await selectMp02Reference(JSON.stringify(req),e)).ok,false);tests++;
assert.equal((await run(req,{...e,source:true})).ok,false);tests++;
for(const k of ['nativeAdmission','placement','registration','renderAdmission','budgetContribution','requirementFulfillment','physicalAdmission','serviceClearanceAdmission'])assert.equal(a[k],false);
console.log(JSON.stringify({status:'PASS_REFERENCE_SELECTION_ONLY',tests,selection:a},null,2));
