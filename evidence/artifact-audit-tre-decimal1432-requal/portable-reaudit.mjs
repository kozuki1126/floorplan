import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [oldSrc,newSrc,origGlb,origReceipt,outPath]=process.argv.slice(2);assert.equal(process.argv.length,7);
const original=(await import(pathToFileURL(oldSrc).href)).auditGlbArtifact;
const candidate=(await import(pathToFileURL(newSrc).href)).auditGlbArtifact;
const input=readFileSync(origGlb),prior=JSON.parse(readFileSync(origReceipt,'utf8'));
const H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(readFileSync(oldSrc)),'25964f80d895b9151ef4d7eacd8c690f496addb9bb294ad8c0120641cdd52c72');assert.equal(H(readFileSync(newSrc)),'e4d4c31029005bc979dec8356467b6b52914724ea393010dc9885b8d678b78ea');assert.equal(H(readFileSync(origReceipt)),'3253f79fb548eb2552210c040b2e74eaf77addae0787e8a272631e627e0f3b55');assert.equal(input.length,68188);assert.equal(H(input),'5c7f3bec1fe791c6c65804eff770aaf0b192928b6bd644e1a50937560a487b20');
const opts={requireReachableMesh:true,requireSemanticNodes:true};
const a=await original(input,opts),b=await candidate(input,opts);assert.deepEqual(a,prior.audit);assert.equal(a.ok,false);assert.equal(a.issues.length,5);assert(a.issues.every(i=>i.code==='GLB_SEMANTIC_INTEGER_INVALID'));
assert.equal(b.ok,true);assert.equal(b.issues.length,0);assert.equal(b.sha256,a.sha256);assert.equal(b.details.semanticSha256,a.details.semanticSha256);
assert.equal(b.details.integerMillimetreValueCount,14);assert.equal(b.details.sourceReferenceDecimalMillimetreValueCount,5);
assert.deepEqual({...b.details,integerMillimetreValueCount:19,sourceReferenceDecimalMillimetreValueCount:undefined},{...a.details,sourceReferenceDecimalMillimetreValueCount:undefined});
assert.equal(H(readFileSync(origGlb)),a.sha256);
const result={terminal:'PASS_ACTUAL_TRE90_DECIMAL_REFERENCE_SCHEMA_ONLY',originalExactHistoricalHold:true,originalAudit:a,candidateAudit:b,unchangedRawArtifactSha:true,unchangedSemanticDigest:true,sourceGeometryUnchanged:true,rendererAdmission:false,physicalAdmission:false,sourceAuditAuthentication:false};
writeFileSync(outPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(result.terminal, b.sha256,b.details.semanticSha256, b.details.integerMillimetreValueCount,b.details.sourceReferenceDecimalMillimetreValueCount)
