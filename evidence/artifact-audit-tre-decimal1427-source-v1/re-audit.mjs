import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {auditGlbArtifact as original} from '/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/candidate-private/src/lib/artifactAudit.ts';
import {auditGlbArtifact as candidate} from './src/lib/artifactAudit.ts';
const BASE='/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/raw-v4-diagnostic/glb-A0/';
const input=readFileSync(BASE+'diagnostic-only-candidate.glb'),prior=JSON.parse(readFileSync(BASE+'diagnostic-only-audit.json','utf8'));
const H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(input.length,68188);assert.equal(H(input),'5c7f3bec1fe791c6c65804eff770aaf0b192928b6bd644e1a50937560a487b20');
const opts={requireReachableMesh:true,requireSemanticNodes:true};
const a=await original(input,opts),b=await candidate(input,opts);assert.deepEqual(a,prior.audit);assert.equal(a.ok,false);assert.equal(a.issues.length,5);assert(a.issues.every(i=>i.code==='GLB_SEMANTIC_INTEGER_INVALID'));
assert.equal(b.ok,true);assert.equal(b.issues.length,0);assert.equal(b.sha256,a.sha256);assert.equal(b.details.semanticSha256,a.details.semanticSha256);
assert.equal(b.details.integerMillimetreValueCount,14);assert.equal(b.details.sourceReferenceDecimalMillimetreValueCount,5);
assert.deepEqual({...b.details,integerMillimetreValueCount:19,sourceReferenceDecimalMillimetreValueCount:undefined},{...a.details,sourceReferenceDecimalMillimetreValueCount:undefined});
assert.equal(H(readFileSync(BASE+'diagnostic-only-candidate.glb')),a.sha256);
const result={terminal:'PASS_ACTUAL_TRE90_DECIMAL_REFERENCE_SCHEMA_ONLY',originalExactHistoricalHold:true,originalAudit:a,candidateAudit:b,unchangedRawArtifactSha:true,unchangedSemanticDigest:true,sourceGeometryUnchanged:true,rendererAdmission:false,physicalAdmission:false,sourceAuditAuthentication:false};
writeFileSync(new URL('./actual-reaudit.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(result.terminal, b.sha256,b.details.semanticSha256, b.details.integerMillimetreValueCount,b.details.sourceReferenceDecimalMillimetreValueCount)
